// Run from the repository root on Node 24. Optional MariaDB uses a disposable loopback socket.
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {once} from 'node:events';
import {mkdtemp,readFile,realpath,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {eventServer} from '../daily-challenge/events/server.mjs';
import {makeSharedEvents} from '../daily-challenge/events/shared/service.mjs';
import {openCustomEventSQLite,openCustomEventMaria,provisionCustomEventMaria} from '../daily-challenge/events/shared/store.mjs';
import {sharedEventHTTP} from '../daily-challenge/events/shared/http.mjs';
import {sampleNo6Id} from '../daily-challenge/events/rehearsal.mjs';
import {tipmasSeriesId} from '../daily-challenge/events/tipmas-pilot.mjs';
const asModule=pathname=>pathToFileURL(pathname).href;
const {chromium}=await import(process.env.TIP_PLAYWRIGHT_MODULE?asModule(process.env.TIP_PLAYWRIGHT_MODULE):'playwright');
const temp=await mkdtemp(join(tmpdir(),'tip-custom-shared-')),secret=randomBytes(24).toString('hex');
const fixtureTables=['tip_event_series','tip_event_activity','tip_event_player','tip_event_attempt','tip_event_official','tip_event_reveal','tip_event_unranked_stroke',
 'scores','daily_attempts','three_attempts','nine_attempts','eighteen_attempts','ace_rounds'];
let store,server,browser,fixture,sqlite=join(temp,'custom.sqlite'),origin,port=0;
let now=Date.parse('2026-12-12T18:00:00Z');
const start=async()=>{
 store=fixture?fixture.open():openCustomEventSQLite(sqlite);
 const handler=sharedEventHTTP(makeSharedEvents({store,adminToken:secret,clock:()=>now}));
 server=eventServer({serveFiles:true,shared:handler});
 server.listen(port,'127.0.0.1');await once(server,'listening');
 port=server.address().port;origin='http://127.0.0.1:'+port;
};
const stop=async()=>{
 if(server){server.close();await once(server,'close');server=null;}
 if(store){await store.close();store=null;}
};
async function maria(){
 const socketPath=process.env.TIP_CUSTOM_MARIA_SOCKET;
 const port=Number(process.env.TIP_CUSTOM_MARIA_PORT||0),dataDir=process.env.TIP_CUSTOM_MARIA_DATADIR;
 if(!socketPath&&!port)return null;
 if(!dataDir||(!socketPath&&(!Number.isInteger(port)||port<1024||port>65535)))throw Error('Use a disposable loopback MariaDB instance with a known datadir.');
 const target=socketPath?{socketPath}:{host:'127.0.0.1',port};
 const password=process.env.TIP_CUSTOM_MARIA_PASSWORD_FILE?(await readFile(process.env.TIP_CUSTOM_MARIA_PASSWORD_FILE,'utf8')).trim():undefined;
 const mysql=(await import(process.env.TIP_MYSQL_MODULE?asModule(process.env.TIP_MYSQL_MODULE):'mysql2/promise')).default;
 const db=await mysql.createConnection({...target,password,user:process.env.TIP_CUSTOM_MARIA_USER||'root'});
 const token=randomBytes(5).toString('hex'),database='tip_shared_test_'+token,user='tip_shared_'+token,pass=randomBytes(16).toString('hex');
 let ownDb=false,ownUser=false;
 const close=async()=>{
  try{
   if(ownUser)await db.query(`DROP USER '${user}'@'localhost'`);
   if(ownDb)await db.query('DROP DATABASE '+database);
  }finally{await db.end();}
 };
 try{
  const [[info]]=await db.query('SELECT VERSION() version, @@datadir datadir');
  assert.match(info.version,/MariaDB/);assert.equal(await realpath(info.datadir),await realpath(dataDir));
  await db.query('CREATE DATABASE '+database);ownDb=true;await db.changeUser({database});
  for(const t of fixtureTables){
   await db.query('CREATE TABLE '+t+' (id INT PRIMARY KEY, sentinel VARCHAR(40)) ENGINE=InnoDB');
   await db.execute('INSERT INTO '+t+' VALUES (?,?)',[1,t]);
  }
  await provisionCustomEventMaria(db);await provisionCustomEventMaria(db);
  await db.query(`CREATE USER '${user}'@'localhost' IDENTIFIED BY '${pass}'`);ownUser=true;
  for(const t of ['tip_custom_event_state','tip_custom_event_route'])
   await db.query(`GRANT SELECT,INSERT,UPDATE,DELETE ON ${database}.${t} TO '${user}'@'localhost'`);
  const pool=()=>mysql.createPool({...target,user,password:pass,database,connectionLimit:6});
  const access=pool();
  try{for(const t of ['tip_event_series','scores'])await assert.rejects(access.query('SELECT * FROM '+t),{code:'ER_TABLEACCESS_DENIED_ERROR'});}
  finally{await access.end();}
  const snapshot=async()=>Promise.all(fixtureTables.map(async t=>{
   const [[ddl]]=await db.query('SHOW CREATE TABLE '+t);
   const [rows]=await db.query('SELECT * FROM '+t);return {ddl,rows};
  }));
  const before=await snapshot();
  return {open:()=>openCustomEventMaria(pool()),verify:async()=>assert.deepEqual(await snapshot(),before),close,label:info.version};
 }catch(err){await close();throw err;}
}

const iso='America/New_York';
const shot={hole:6,club:'4 Iron',power:.69,heading:-.027930008897867023,position:0,releaseTick:0};
const attempt=()=>randomBytes(18).toString('hex');
const opts={viewport:{width:390,height:844},isMobile:true,hasTouch:true};
const cards=page=>name=>page.locator('.event-card').filter({has:page.getByRole('heading',{name,exact:true})});
const button=page=>name=>page.getByRole('button',{name,exact:true});
const routes=[],errors=[];
try{
 fixture=await maria();await start();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 const organizer=await browser.newPage({viewport:{width:1200,height:900}});
 const phone1=await browser.newPage(opts),phone2=await browser.newPage(opts);
 for(const page of [organizer,phone1,phone2]){
  page.on('pageerror',err=>errors.push(err.message));
  page.on('request',req=>{const u=new URL(req.url());if(req.method()!=='GET'||u.pathname.includes('/api/'))routes.push(u);});
 }
 const api=async(route,data,token)=>{
  const res=await fetch(origin+'/daily-challenge/api/custom-events/'+route,{method:data?'POST':'GET',
   headers:{Origin:origin,...(data?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},body:data?JSON.stringify(data):undefined});
  return {status:res.status,body:await res.json()};
 };
 const admin=(action,data={})=>api('admin',{action,...data},secret);
 assert.equal((await api('admin',{action:'list'})).status,401);
 assert.equal((await api('admin',{action:'save'},'wrong key')).status,401);
 assert.equal((await api('series',{id:tipmasSeriesId})).status,404);
 assert.equal((await api('events/'+sampleNo6Id+'/board')).status,404);
 assert.equal((await fetch(origin+'/daily-challenge/events/shared/store.mjs')).status,404);
 await organizer.goto(origin+'/daily-challenge/events/admin.html');
 await organizer.getByLabel('Organizer key').fill(secret);await button(organizer)('Connect').click();
 await organizer.getByText('Connected to shared event scoring.').waitFor();
 assert.equal(await organizer.getByRole('link',{name:'All Events',exact:true}).getAttribute('aria-current'),'page');
 await organizer.getByRole('link',{name:'Single-Activity',exact:true}).click();
 const makeSingle=async(name)=>{
  await button(organizer)('Add Event').click();await organizer.getByLabel('Event name (organizer only)').fill(name);
  await organizer.getByLabel('Public title (optional)').fill(name);
  await organizer.locator('[name=hole]').selectOption('6');
  await organizer.locator('[name=tee]').selectOption('forward');
  await organizer.locator('[name=pin]').selectOption('middle');
  await organizer.locator('[name=openLocal]').fill('2026-12-12T12:00');
  await organizer.locator('[name=closeLocal]').fill('2026-12-12T14:00');
  await button(organizer)('Save draft').click();await organizer.getByText('Draft saved.').waitFor();
  await button(organizer)('Back to Events').click();
  const card=cards(organizer)(name);
  await card.getByRole('button',{name:'Publish',exact:true}).click();await card.getByText('Live',{exact:true}).waitFor();
  await card.getByRole('button',{name:'Share',exact:true}).click();
  const link=organizer.getByRole('link',{name:'Player link',exact:true});await link.waitFor();
  const url=new URL(await link.getAttribute('href'));
  assert.equal(url.hash,'');assert.equal(url.origin,origin);
  const qr=organizer.getByRole('link',{name:'Save QR',exact:true});
  assert.match(await qr.getAttribute('href'),/^data:image\/gif;base64,/);
  await button(organizer)('Back to Events').click();return url;
 };
 const a=await makeSingle('Springhaven No. 6 Event A'),b=await makeSingle('Springhaven No. 6 Event B');
 const [aid,bid]=[a,b].map(url=>url.searchParams.get('event'));assert.notEqual(aid,bid);
 const play=async(phone,url,name,power)=>{
  await phone.goto(url.href);
  await phone.getByLabel('Leaderboard name').fill(name);
  await button(phone)('Play Hole 6').click();await phone.waitForURL(/\/events\/play.html/);
  await phone.getByText('Ready. Pull back',{exact:false}).waitFor();
  // Reproduce an actual shot via the same client API as the mobile swing UI.
  const reply=await phone.evaluate(async ({id,shot,attempt})=>{
   const {playAction}=await import('./client.mjs');
   return playAction(id,'shot',{attempt,shot});
  },{id:url.searchParams.get('event'),shot:{...shot,power},attempt:attempt()});
  assert.equal(reply.attempts,1);assert.ok(Number.isFinite(reply.result.mm));
  return reply.result;
 };
 await Promise.all([play(phone1,a,'Phone 1 A',.69),play(phone2,a,'Phone 2 A',.706)]);
 assert.equal((await api('events/'+bid+'/board')).body.attempts,0);
 await Promise.all([play(phone1,b,'Phone 1 B',.706),play(phone2,b,'Phone 2 B',.69)]);
 const board=async(phone,url,names)=>{
  const route=new URL(url);route.searchParams.set('view','board');await phone.goto(route.href);
  for(const name of names)await phone.getByRole('cell',{name,exact:true}).waitFor();
  for(const name of ['Phone 1 A','Phone 2 A','Phone 1 B','Phone 2 B'].filter(n=>!names.includes(n)))
   assert.equal(await phone.getByRole('cell',{name,exact:true}).count(),0);
 };
 for(const phone of [phone1,phone2]){
  await board(phone,a,['Phone 1 A','Phone 2 A']);await board(phone,b,['Phone 1 B','Phone 2 B']);
 }
 assert.deepEqual((await api('events/'+aid+'/board')).body.leaders.map(r=>r.name),['Phone 1 A','Phone 2 A']);
 assert.deepEqual((await api('events/'+bid+'/board')).body.leaders.map(r=>r.name),['Phone 2 B','Phone 1 B']);
 // Also exercise the multi-event route and per-activity isolation.
 const series=await admin('series-save',{name:'Two-activity staging event',publicTitle:'Two-activity staging event',zone:iso,closeLocal:'2026-12-12T16:00',
  activities:[{hole:6,openLocal:'2026-12-12T12:00'},{hole:6,openLocal:'2026-12-12T13:05'}]});
 assert.equal(series.status,200,JSON.stringify(series.body));
 assert.equal((await api('series',{id:series.body.id})).status,400);
 const [day1,day2]=series.body.activities.map(e=>e.id);
 assert.equal((await admin('series-publish',{id:series.body.id})).status,200);
 const seriesUrl=new URL(origin+'/daily-challenge/events/series.html');seriesUrl.searchParams.set('series',series.body.id);
 await phone1.goto(seriesUrl.href);await phone1.getByRole('link',{name:'Play Day 1',exact:true}).first().waitFor();
 assert.equal(await phone1.getByRole('link',{name:'Play Day 2',exact:true}).count(),0);
 assert.equal((await api('events/'+day2+'/board')).status,409);
 const activityPage=new URL(a);activityPage.searchParams.set('event',day1);activityPage.searchParams.set('series',series.body.id);
 await play(phone1,activityPage,'Series Player',.69);
 now=Date.parse('2026-12-12T18:06:00Z');await phone2.goto(seriesUrl.href);
 await phone2.getByRole('link',{name:'Play Day 2',exact:true}).first().waitFor();
 assert.equal((await api('events/'+day2+'/board')).body.attempts,0);
 assert.deepEqual((await admin('series-recap',{id:series.body.id})).body.activities.map(d=>d.attempts),[1,0]);
 // Restart the HTTP service and reopen its DB before reading one board on each phone.
 await stop();await start();
 await board(phone1,a,['Phone 1 A','Phone 2 A']);await board(phone2,b,['Phone 1 B','Phone 2 B']);
 const fresh=await browser.newPage(opts);await board(fresh,a,['Phone 1 A','Phone 2 A']);
 assert.equal((await api('events/'+day1+'/board')).body.attempts,1);
 assert.deepEqual(errors,[]);
 assert.ok(routes.length>0&&routes.every(u=>u.origin===origin&&u.pathname.startsWith('/daily-challenge/api/custom-events/')));
 await fixture?.verify();
 console.log('PASS '+(fixture?.label??'SQLite')+' · two independent phone profiles, four real scored shots, two isolated shared boards, multi-activity unlock and separate board, restart, unauthorized admin rejection'+(fixture?' and unchanged TIPmas/Daily fixture tables.':'.'));
}finally{
 await browser?.close();await stop();await fixture?.close();await rm(temp,{recursive:true,force:true});
}
