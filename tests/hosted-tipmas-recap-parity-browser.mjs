// Run with a disposable HTTPS keypair and the extracted cPanel app as fixtures.
import assert from 'node:assert/strict';
import {createServer} from 'node:https';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {randomBytes,scryptSync} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {eventServer} from '../daily-challenge/events/server.mjs';
import {makeSharedEvents} from '../daily-challenge/events/shared/service.mjs';
import {openCustomEventSQLite} from '../daily-challenge/events/shared/store.mjs';
import {enrichHostedTipmasAdmin} from '../daily-challenge/events/shared/hosted-tipmas-metadata.mjs';
import {sharedEventHTTP} from '../daily-challenge/events/shared/http.mjs';

const fixture=process.env.TIP_TEST_CPANEL_SOURCE,key=process.env.TIP_TEST_TLS_KEY,cert=process.env.TIP_TEST_TLS_CERT;
if(!fixture||!key||!cert)throw Error('Set TIP_TEST_CPANEL_SOURCE, TIP_TEST_TLS_KEY and TIP_TEST_TLS_CERT.');
const from=path=>pathToFileURL(path).href;
const engine=join(fixture,'generated/tipmas-engine/events');
const {createAdmin}=await import(from(join(fixture,'admin-server.js')));
const {tipmasCalendar}=await import(from(join(fixture,'tipmas-host.mjs')));
const {eventDraft}=await import(from(join(engine,'definition.mjs')));
const {tipmasOperations}=await import(from(join(engine,'tipmas-store.mjs')));
const {makeTipmasService}=await import(from(join(engine,'tipmas-service.mjs')));
const {chromium}=await import(process.env.TIP_PLAYWRIGHT_MODULE?from(process.env.TIP_PLAYWRIGHT_MODULE):'playwright');

const mount='/DailyChallenge',database=new DatabaseSync(':memory:');
database.exec('PRAGMA foreign_keys=ON');
for(const file of ['01-tipmas-mariadb.sql','02-tipmas-unranked-strokes.sql']){
 // Use the production schema constraints with SQLite equivalents for types/DDL.
 const sql=(await readFile(join(engine,'migrations',file),'utf8'))
  .replaceAll(' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4','').replaceAll(' CHARACTER SET ascii COLLATE ascii_bin','')
  .replaceAll(/UNIQUE KEY [a-z_]+ /g,'UNIQUE ')
  .replace('seq BIGINT UNSIGNED NOT NULL AUTO_INCREMENT','seq INTEGER PRIMARY KEY AUTOINCREMENT')
  .replace(' PRIMARY KEY (seq),\n','').replace("ENUM('practice','play-out')","TEXT");
 database.exec(sql);
}
const adapter={run:(q,...v)=>database.prepare(q).run(...v),get:(q,...v)=>database.prepare(q).get(...v),all:(q,...v)=>database.prepare(q).all(...v)};
const tx=tipmasOperations(adapter),store={...tx,async atomic(work){
 database.exec('BEGIN');
 try{const out=await work(tx);database.exec('COMMIT');return out;}
 catch(e){database.exec('ROLLBACK');throw e;}
},close:()=>database.close()};
const {series,events:calendar}=tipmasCalendar();
const setup=eventDraft({name:'Recap test setup',zone:series.zone,hole:6,tee:'forward',pin:'middle',mph:0,angle:0,speed:1,firmness:'neutral',
 openLocal:'2026-12-25T00:00',closeLocal:'2026-12-25T23:59'},null,()=>randomBytes(18).toString('hex')).challenges;
const events=calendar.map(e=>({...e,challenges:setup}));
let now=series.opens-1;
const tipmas=await makeTipmasService({series,events,clock:()=>now,store});
const sharedStore=openCustomEventSQLite(':memory:');
const shared=makeSharedEvents({store:sharedStore,clock:()=>now,adminToken:randomBytes(24).toString('hex')});
const staticFiles=eventServer({serveFiles:true}).listeners('request')[0];
const calls=[];
let origin,admin,customHTTP,browser;
const server=createServer({key:await readFile(key),cert:await readFile(cert)},async(req,res)=>{
 const url=new URL(req.url,origin);
 const path=url.pathname.slice(mount.length);
 if(path.startsWith('/admin/api/')){
  if(path==='/admin/api/custom-events')return customHTTP(req,res,'admin');
  return admin.handle(req,res,path,url,'2026-12-12');
 }
 if(path.startsWith('/api/custom-events/'))return customHTTP(req,res,path.slice('/api/custom-events/'.length));
 if(path==='/admin/'){res.end('Staging sign-in');return;}
 if(path==='/events/config.mjs'){
  res.writeHead(200,{'Content-Type':'text/javascript','Cache-Control':'no-store'});
  res.end(`export const scoringOrigin='',pilotEvent='',sharedEvents=true,hostedOrganizerSession=true,hostedTipmasSeries=${JSON.stringify(series.id)};`);return;
 }
 req.url='/daily-challenge'+path+url.search;
 return staticFiles(req,res);
});
const action=(action,data)=>tipmas.action({action,...data});
const token=()=>randomBytes(18).toString('hex');
const shot={hole:6,club:'4 Iron',power:.69,heading:-.027930008897867023,position:0,releaseTick:0};
const player=token();
const unlock=(p,day)=>action('series-unlock',{id:series.id,player:p,day});
const hit=(p,day,power,attempt=token())=>action('shot',{id:events[day-1].id,player:p,attempt,shot:{...shot,power}});
const ui=page=>({button:name=>page.getByRole('button',{name,exact:true}),link:name=>page.getByRole('link',{name,exact:true})});
try{
 server.listen(0,'127.0.0.1');await once(server,'listening');origin='https://127.0.0.1:'+server.address().port;
 const password=token(),salt=randomBytes(16),username='staging';
 admin=createAdmin(null,{origin,mount,env:{TIP_ADMIN_MODERATION:'1',TIP_ADMIN_USER:username,
  TIP_ADMIN_PASSWORD_HASH:salt.toString('hex')+':'+scryptSync(password,salt,32).toString('hex'),TIP_ADMIN_SESSION_KEY:randomBytes(32).toString('hex')},
  eventAdmin:enrichHostedTipmasAdmin(body=>{calls.push(body.action);return tipmas.admin(body);},{series,events})});
 customHTTP=sharedEventHTTP(shared,{origin,authorize:admin.signedIn});
 const custom=await shared.admin('save',{name:'Separate custom event',hole:6,tee:'forward',pin:'middle',zone:series.zone,
  openLocal:'2026-12-25T08:00',closeLocal:'2026-12-25T16:00',mph:0,angle:0,speed:1,firmness:'neutral'});
 assert.ok(custom.id);
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width:1100,height:820},acceptDownloads:true,permissions:['clipboard-read','clipboard-write']});
 const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
 const {button,link}=ui(page);
 const api=(suffix,body)=>page.evaluate(async ({suffix,body})=>{
  const response=await fetch('/DailyChallenge/admin/api/'+suffix,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  return {status:response.status,body:await response.json()};
 },{suffix,body});
 await page.goto(origin+mount+'/admin/');
 assert.equal((await api('events',{action:'series-list'})).status,401);
 assert.equal((await api('custom-events',{action:'list'})).status,401);
 assert.equal((await api('sign-in',{username,password})).status,200);
 await page.goto(origin+mount+'/events/admin.html');
 await page.getByRole('heading',{name:'Separate custom event',exact:true}).waitFor();
 const live=page.locator('.event-card').filter({has:page.getByRole('heading',{name:'12 Days of TIPmas',exact:true})});
 await live.getByText('Scheduled',{exact:true}).waitFor();assert.equal(await live.getByRole('button',{name:'Edit'}).count(),0);
 await live.getByRole('button',{name:'View Event'}).click();
 await button('Share / QR').click();
 const playerURL=origin+mount+'/tipmas-build/events/series.html?series='+series.id;
 assert.equal(await link('Player link').getAttribute('href'),playerURL);
 assert.equal(await link('Clubhouse board').getAttribute('href'),playerURL+'&view=tournament');
 assert.match(await page.locator('#series-qr').getAttribute('src'),/^data:image\/gif;base64,/);
 await button('Results & Recap').click();
 const rows=page.locator('#series-entries tr');
 await rows.last().waitFor();
 const metric=label=>page.locator('#series-stats > div').filter({has:page.getByText(label,{exact:true})}).locator('strong');
 assert.equal(await rows.getByText('Locked',{exact:true}).count(),12);
 assert.equal(await metric('Tee Shots Hit').textContent(),'0');
 await button('Activities').click();
 const activity=page.locator('.activity-schedule > li');
 const summary=page.locator('.activity-schedule-summary');
 assert.match(await summary.textContent(),/Open now0 of 12/);
 assert.match(await summary.textContent(),/Next unlock.*Dec 25.*12:00 AM EST/);
 assert.match(await summary.textContent(),/Event closes.*Jan 6.*12:00 AM EST/);
 await activity.first().getByText('Locked',{exact:true}).waitFor();
 assert.equal(await activity.first().locator('time').first().getAttribute('datetime'),new Date(series.opens).toISOString());
 assert.equal(await activity.first().getByRole('link').count(),0);
 await activity.first().getByText('Playing setup',{exact:true}).click();
 await activity.first().getByText('Yardage',{exact:true}).waitFor();
 await activity.first().getByText('First tee shot counts · Unlimited replays',{exact:true}).waitFor();
 assert.match(await activity.first().locator('details').textContent(),/Stimp 11/);
 await button('Results & Recap').click();
 const [first,second,third]=events;
 await assert.rejects(action('board',{id:first.id,player}),{status:409});
 now=first.opens;
 await button('Refresh results').click();await page.getByText('Results refreshed.',{exact:true}).waitFor();
 await button('Activities').click();
 assert.match(await summary.textContent(),/Open now1 of 12Next unlock.*Dec 26.*12:00 AM EST/);
 await activity.first().getByText('Open',{exact:true}).waitFor();
 await activity.nth(1).getByText('Locked',{exact:true}).waitFor();
 await button('Results & Recap').click();
 await assert.rejects(action('board',{id:first.id,player}),{status:409});
 await unlock(player,1);
 assert.equal((await action('board',{id:first.id,player})).attempts,0);
 await action('join',{id:first.id,player,name:'Par Proof'});
 const official=token();
 assert.equal((await hit(player,1,.5,official)).result.outcome,'water');
 assert.equal((await hit(player,1,.69)).result.ace,true);
 for(const kind of ['practice','practice','play-out'])
  await action('unranked-shot',{id:first.id,player,kind,attempt:official,strokeId:token()});
 now=second.opens+1;
 await unlock(player,2);
 await assert.rejects(action('board',{id:third.id,player}),{status:409});
 assert.ok((await hit(player,2,.706)).result.mm>0);
 await button('Refresh results').click();
 await page.getByText('Results refreshed.',{exact:true}).waitFor();
 assert.equal(await button('Results & Recap').getAttribute('aria-current'),'true');
 await metric('Total Shots').filter({hasText:/^6$/}).waitFor();
 const expected={'Players':1,'Tee Shots Hit':3,'Official Shots':2,'Total Shots':6,'Official Aces':0,'Replay Aces':1,'Completed All 12':0};
 for(const [label,value] of Object.entries(expected))assert.equal(await metric(label).textContent(),String(value));
 const notes='4 extra shots beyond the official first shots. Total Shots includes 2 practice and 1 play-out strokes. Penalty strokes aren’t counted.';
 assert.equal(await page.locator('#series-stats-help').textContent(),notes);
 assert.deepEqual((await rows.first().locator('td').allTextContents()).slice(1,7),['1','2','1','5','0','1']);
 assert.match(await rows.first().textContent(),/no in-play shot/);
 assert.equal(await rows.getByText('Locked',{exact:true}).count(),10);
 assert.equal(await link('Day 1 leaderboard').getAttribute('href'),playerURL+'&view=board&day=1&returnDay=1');
 await button('Leaderboards').click();
 await link('Day 2 leaderboard').waitFor();
 assert.equal(await link('Day 3 leaderboard').count(),0);
 await button('Activities').click();
 assert.match(await summary.textContent(),/Open now2 of 12/);
 await activity.first().getByText('Open',{exact:true}).waitFor();
 await activity.nth(2).getByText('Locked',{exact:true}).waitFor();
 assert.equal(await activity.first().getByRole('link',{name:'View leaderboard'}).getAttribute('href'),playerURL+'&view=board&day=1&returnDay=1');
 assert.equal(await activity.first().locator('details').getAttribute('open'),'');
 assert.match(await summary.textContent(),/Next unlock.*Dec 27.*12:00 AM EST/);
 await button('Results & Recap').click();
 await button('Copy recap').click();await page.getByText('Recap copied.').waitFor();
 const copied=await page.evaluate(()=>navigator.clipboard.readText());
 assert.match(copied,/Official Aces 0\nReplay Aces 1/);assert.ok(copied.includes(notes));
 const downloaded=page.waitForEvent('download');await button('Export results CSV').click();
 const csv=await downloaded;assert.equal(csv.suggestedFilename(),'tipmas-results.csv');
 assert.equal(await readFile(await csv.path(),'utf8'),(await tipmas.admin({action:'series-csv',id:series.id})).csv);
 // Complete all days with a second player to prove the completion KPI isn't a placeholder.
 const finisher=token();now=events.at(-1).opens+1;
 for(const e of events){
  await unlock(finisher,e.dayNumber);
  if(e.dayNumber===1)await action('join',{id:e.id,player:finisher,name:'Full Twelve'});
  assert.ok((await hit(finisher,e.dayNumber,.706)).result.mm>0);
 }
 await button('Refresh results').click();
 await metric('Completed All 12').getByText('1',{exact:true}).waitFor();
 assert.equal(await metric('Players').textContent(),'2');
 assert.equal(await metric('Official Shots').textContent(),'14');
 assert.equal(await rows.getByText('Locked',{exact:true}).count(),0);
 now=series.closes;
 await button('Refresh results').click();await page.getByText('Results refreshed.',{exact:true}).waitFor();
 await button('Activities').click();
 assert.match(await summary.textContent(),/Open now0 of 12Next unlockNo upcoming unlocks/);
 await activity.last().getByText('Closed',{exact:true}).waitFor();
 assert.equal(await activity.getByText('Closed',{exact:true}).count(),12);
 assert.equal(await activity.first().getByRole('link',{name:'Final results'}).getAttribute('href'),playerURL+'&view=board&day=1&returnDay=1');
 assert.deepEqual(errors,[]);
 assert.ok(calls.length&&calls.every(a=>['series-list','series-recap','series-csv'].includes(a)));
 console.log('PASS protected combined organizer, scheduled/live TIPmas, existing QR and board URLs, locked days, distinct players, official miss/replay ace, practice/play-out, refresh, full completion, clipboard and byte-identical live CSV.');
}finally{
 await browser?.close();server.close();await once(server,'close');await tipmas.close();sharedStore.close();
}
