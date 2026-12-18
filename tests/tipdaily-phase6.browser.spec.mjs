import {test,expect} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {openRehearsal,stateKey,sampleNo6Id} from '../daily-challenge/events/rehearsal.mjs';
import {phase6Replacements} from './tipdaily-phase6-strip.mjs';

const baseline='dd39ba3a9dd252a707c97c95f709622d5edba10a';
const root='https://gavinolearygh.github.io/TIPOS_V3.0/daily-challenge/';
const sizes=[[320,568],[375,667],[390,844],[430,932],[390,600],[667,375]];
const time={upcoming:'2026-12-17T12:00:00Z',live:'2026-12-17T17:00:00Z',day2:'2026-12-18T17:00:00Z',closed:'2026-12-19T02:00:00Z'};
const longName='LongUnbrokenPlayerName123456';
const legacy=Object.fromEntries(Object.keys(phase6Replacements).map(p=>[p,execFileSync('git',['show',baseline+':'+p],{encoding:'utf8',maxBuffer:20*1024*1024})]));
const weather={day:'2026-12-17',sky:'clear',temperature:61,mph:7,gust:12,from:225,recentPrecipMm:0,source:'NWS'};
const noticeKey='tip-homepage-notice-preview:v1';
const player='a'.repeat(36);
function fixtures(){
 let now=Date.parse(time.upcoming);const mem=new Map(),storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
 const rehearsal=openRehearsal({storage,clock:()=>now});
 const organizer=(action,fields)=>rehearsal.organizer({action,...fields});
 const cover=root+'events/images/springhaven-6.webp';
 const base={name:'Springhaven Giving Day',publicTitle:'Springhaven Giving Day',brand:'The Springhaven Club',welcome:'Support our junior golfers.',cover,
   zone:'America/New_York',openLocal:'2026-12-17T09:00',closeLocal:'2026-12-17T17:00',hole:6,tee:'forward',pin:'middle',mph:0,angle:0,speed:1,firmness:'neutral',maxAttempts:2};
 const e=organizer('save',base);organizer('publish',{id:e.id});
 const series=organizer('series-save',{name:'Springhaven Two-Day Classic',publicTitle:'Springhaven Two-Day Classic',cover,welcome:'Two independent hole challenges.',
  zone:base.zone,closeLocal:'2026-12-18T20:00',activities:[{hole:6,openLocal:'2026-12-17T09:00',maxAttempts:1},{hole:9,openLocal:'2026-12-18T09:00',maxAttempts:2}]});
 organizer('series-publish',{id:series.id});
 now=Date.parse(time.live);
 // Generate fixture results with the unmodified real scoring engine, not mock DOM rows.
 const shot={hole:6,club:'4 Iron',power:.69,heading:-.027930008897867023,position:0,releaseTick:0};
 for(const id of [e.id,series.activities[0].id]){
   rehearsal.player(id,'join',{player,name:longName});
   rehearsal.player(id,'shot',{player,attempt:'1'.padStart(36,'0'),shot});
   rehearsal.player(id,'join',{player:'b'.repeat(36),name:'Second Player'});
   rehearsal.player(id,'shot',{player:'b'.repeat(36),attempt:'2'.padStart(36,'0'),shot:{...shot,power:.706}});
 }
 return {id:e.id,series:series.id,child:series.activities[0].id,child2:series.activities[1].id,
   board:rehearsal.player(e.id,'board',{}),childBoard:rehearsal.player(series.activities[0].id,'board',{}),
   state:storage.getItem(stateKey)};
}
const fixture=fixtures();
function notice({seasonal=false}={}){
 return JSON.stringify({published:seasonal?{title:'12 Days of TIPmas',message:'Twelve par 3s. Chase an ace.',button:'View TIPmas',buttonOpen:'Play TIPmas',tipmas:true,theme:'tipmas',url:'events/series.html?series=ser-'+'2912'.padStart(36,'0'),start:null,end:null,schedule:{opens:Date.parse('2026-12-25T05:00Z'),closes:Date.parse('2027-01-06T05:00Z')}}:
 {title:'Springhaven Giving Day',label:'Special Event',message:'Support our junior golfers.',button:'View event',tipmas:false,theme:'classic',url:'events/?event='+fixture.id,start:null,end:null,schedule:{opens:Date.parse('2026-12-17T14:00Z'),closes:Date.parse('2026-12-17T22:00Z')}}});
}
async function open({browser,request,width,height,before=false,desktop=false,seasonal=false,clock=time.live,guest=false}){
 const c=await browser.newContext({viewport:{width,height},isMobile:!desktop,hasTouch:!desktop,deviceScaleFactor:1,serviceWorkers:'block',reducedMotion:'reduce'});
 await c.addInitScript(()=>sessionStorage.setItem('tipdaily-pages-layout:v1','desktop'));
 const errors=[],forbidden=[];let closing=false;
 await c.addInitScript(({state,stateKey,noticeKey,notice,player,event,child,guest})=>{
   localStorage.setItem('irish-par-hub-guide','true');localStorage.setItem('irish-par-home-install-dismissed','true');
   const rows={
    'irish-par-ace:2026-12-17':{name:'Today Test Golfer',mm:609.6,ace:false,hole:6,outcome:'in-play',status:'completed',device:'mobile'},
    'irish-par-ace:2026-12-16':{name:'Yesterday Test Golfer',mm:1219.2,ace:false,hole:9,outcome:'in-play',status:'completed',device:'computer'}
   };
   for(const [k,v] of Object.entries(rows))if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(v));
   if(!localStorage.getItem(stateKey))localStorage.setItem(stateKey,state);
   if(!localStorage.getItem(noticeKey))localStorage.setItem(noticeKey,notice);
   if(!guest){localStorage.setItem('tip-event-player:'+event,player);localStorage.setItem('tip-event-player:'+child,player);}
 },{state:fixture.state,stateKey,noticeKey,notice:notice({seasonal}),player,event:fixture.id,child:fixture.child,guest});
 await c.route('**/*',async route=>{
  try{
   const req=route.request(),u=new URL(req.url());
   if(req.method()!=='GET'){forbidden.push(req.method()+' '+u.href);return await route.abort();}
   if(u.hostname==='raw.githubusercontent.com'&&u.pathname.startsWith('/GavinOLearyGH/TIPOS_V3.0/springhaven-weather/'))return await route.fulfill({status:200,json:weather});
   if(u.origin!==new URL(root).origin||!u.pathname.startsWith('/TIPOS_V3.0/'))return await route.abort();
   if(u.pathname.includes('/api/')){forbidden.push(u.href);return await route.abort();}
   let path=u.pathname.slice('/TIPOS_V3.0/'.length);
   const file=path.endsWith('/')?path+'index.html':path;
   if(before&&legacy[file])return await route.fulfill({status:200,contentType:file.endsWith('.html')?'text/html':'application/javascript',body:legacy[file]});
   return await route.fulfill({response:await request.get('http://127.0.0.1:4173/'+path+u.search)});
  }catch(error){if(!closing)throw error;}
 });
 const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await p.clock.setFixedTime(new Date(clock));
 return {p,c,errors,forbidden,close:async()=>{closing=true;await c.close();}};
}
const noOverflow=async p=>expect(await p.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(await p.evaluate(()=>document.documentElement.clientWidth)+1);
const target=async loc=>expect((await loc.boundingBox()).height).toBeGreaterThanOrEqual(47.5);
const rows=async p=>p.locator('#leaders tr').evaluateAll(es=>es.map(e=>[...e.cells].map(c=>c.textContent.trim())));
const readyTgn=async p=>{await expect(p.locator('#tgn')).toBeVisible();await expect(p.locator('#tipsn-stats dd')).toHaveCount(6);};
const eventURL=(id,extras='')=>root+'events/?event='+id+extras;
const seriesURL=(id,extras='')=>root+'events/series.html?series='+id+extras;
const shotText=r=>r.ace?'ACE':r.mm>0&&r.mm<15.24?'<0.1 ft':(r.mm/304.8).toFixed(1)+' ft';
const screenshot=async(p,id,info,name)=>{
 if(id==='header.player-top')await p.evaluate(()=>scrollTo(0,0));else await p.locator(id).evaluate(e=>e.scrollIntoView({block:'start'}));await p.screenshot({path:info.outputPath(name+'.png'),animations:'disabled'});
};
async function layout(p,selectors){
 return await p.evaluate(selectors=>Object.fromEntries(selectors.map(s=>{
  const e=document.querySelector(s);if(!e)return [s,null];const c=getComputedStyle(e),r=e.getBoundingClientRect();return [s,[Math.round((r.x+scrollX)*10)/10,Math.round((r.y+scrollY)*10)/10,r.width,r.height,c.fontSize,c.color,c.backgroundColor,c.borderRadius,c.padding,c.display]];
 })),selectors);
}
async function styleOnly(loc){return await loc.evaluate(e=>{const c=getComputedStyle(e),r=e.getBoundingClientRect();return [r.width,r.height,c.fontSize,c.color,c.backgroundColor,c.borderRadius,c.padding,c.display];});}
for(const [width,height] of sizes){
 test('tgn filters, exact totals, Pin Watch, story and event links '+width+'x'+height,async({browser,request},info)=>{
  const snapshots=[];
  for(const before of [true,false]){
   const {p,forbidden,errors,close}=await open({browser,request,width,height,before});
   try{
    await p.goto(root+'?tgn=demo&pinwatch=demo#tgn');await readyTgn(p);
    await expect(p.locator('#tgn-numbers-title')).toHaveText('Game Totals');
    await expect(p.locator('#pin-watch-today')).toContainText('2.0 ft');await expect(p.locator('#pin-watch-mark')).toContainText('4.0 ft');
    await expect(p.locator('#pin-watch-mark')).toContainText('Yesterday Test Golfer');await expect(p.locator('#pin-watch-comparison')).toContainText('2.0 ft inside');
    const savedPin=await p.locator('#pin-watch').innerText(),periods=[];
    if(!before)await target(p.locator('#tipsn-period button').first());
    await screenshot(p,'#tgn',info,'tgn-'+width+'x'+height+'-'+(before?'before':'after'));
    const replay=p.locator('#tipsn-feed > li').filter({hasText:'Replay example'});
    await replay.locator('summary').click();await expect(replay.locator('.tgn-shot-details')).toContainText('19.4 ft');
    expect(await replay.locator('.tgn-details-icon').evaluate(e=>getComputedStyle(e,'::before').maskImage)).toContain('svg');
    const round=p.locator('#tipsn-feed>li').filter({hasText:'Round of the Day'});await round.locator('summary').click();
    await expect(round.locator('.tgn-scorecard-total')).toContainText('Total 67 · Par 70');
    await screenshot(p,'#tipsn-recent',info,'stories-'+width+'x'+height+'-'+(before?'before':'after'));
    for(const period of ['1','7','0']){
     const button=p.locator('#tipsn-period [data-period="'+period+'"]');await button.click();await expect(button).toHaveAttribute('aria-pressed','true');
     if(!before)await target(button);
     const values=await p.locator('#tipsn-stats dd').allTextContents();
     const expected=await p.evaluate(async period=>{const m=await import('./daily/tgn-preview-source.mjs?v=2');const {data,sample}=await m.loadTGNPreview('demo');const n=m.previewTotals(data,Number(period),sample);return ['shots','attempts','birdies','aces','eagles','albatrosses'].map(k=>Number.isFinite(n[k])?n[k].toLocaleString('en-US'):'—');},period);
     expect(values).toEqual(expected);
     expect(await p.locator('#pin-watch').innerText()).toEqual(savedPin);
     periods.push({values,feed:await p.locator('#tipsn-feed>li').allTextContents(),empty:await p.locator('#tipsn-empty').isVisible()});await noOverflow(p);
    }
    await p.locator('[data-pin-demo="ace"]').click();await expect(p.locator('#pin-watch-today')).toContainText('Ace');await expect(p.locator('#pin-watch-comparison')).toContainText('Ace beats');
    await p.locator('[data-pin-demo="reset"]').click();await expect(p.locator('#pin-watch-today')).toContainText('Today Test Golfer');
    await p.goto(root+'?tgn=events#tgn');await readyTgn(p);await p.locator('#tipsn-period [data-period="0"]').click();
    const story=p.locator('.tgn-event-news').filter({hasText:'Sample Morgan'}).first();await story.locator('summary').click();await expect(story.locator('.tgn-event-link')).toHaveAttribute('href',/event=evt-/);
    if(!before)await expect(story).toHaveClass(/tipdaily-standard-event-story/);
    const seasonal=p.locator('.tgn-event-news').filter({hasText:'Day 3'});await expect(seasonal).not.toHaveClass(/tipdaily-standard-event-story/);
    await noOverflow(p);
    const eventLink=await story.locator('a').getAttribute('href');
    snapshots.push({periods,eventLink,seasonal:await styleOnly(seasonal),pin:savedPin});
    expect(forbidden).toEqual([]);expect(errors).toEqual([]);
   }finally{await close();}
  }
  expect(snapshots[1]).toEqual(snapshots[0]);
 });
 test('single event upcoming, live, completed and isolated leaderboard '+width+'x'+height,async({browser,request},info)=>{
  const results=[];
  for(const before of [true,false]){
   const {p,forbidden,errors,close}=await open({browser,request,width,height,before,clock:time.upcoming});
   try{
    await p.goto(root);await expect(p.locator('#homepage-notice-slot .notice-classic')).toBeVisible();
    await expect(p.locator('#homepage-notice-slot a')).toHaveAttribute('href',new RegExp(fixture.id));
    await p.locator('#homepage-notice-slot a').click();await expect(p.locator('#state')).toHaveText('COMING SOON');
    await expect(p.locator('#join')).toBeHidden();await expect(p.locator('#play')).toBeHidden();await noOverflow(p);
    if(!before){await expect(p.locator('body')).toHaveClass(/tipdaily-has-event-header/);await expect(p.locator('.tipdaily-event-product-header')).toBeVisible();await target(p.locator('#tip-products-toggle'));}
    await screenshot(p,'header.player-top',info,'single-upcoming-'+width+'x'+height+'-'+(before?'before':'after'));
    await p.clock.setFixedTime(new Date(time.live));await p.reload();await expect(p.locator('#state')).toHaveText('OPEN FOR PLAY');
    await expect(p.locator('#play')).toHaveText('Play again');await expect(p.locator('#message')).toContainText('1 attempts left');
    await expect(p.locator('#event-art img')).toBeVisible();await p.locator('#conditions-details summary').click();await expect(p.locator('#conditions')).toContainText('Par 3');
    if(!before){await target(p.locator('#play'));await p.locator('#tip-products-toggle').click();await expect(p.locator('#tip-product-navigation')).toBeVisible();await expect(p.locator('#tip-product-navigation')).toContainText('TIPCoach');await p.locator('#tip-products-close').click();await expect(p.locator('#tip-product-navigation')).toBeHidden();}
    await noOverflow(p);await screenshot(p,'header.player-top',info,'single-live-'+width+'x'+height+'-'+(before?'before':'after'));
    const actual=await rows(p);expect(actual).toEqual(fixture.board.leaders.map(r=>[String(r.rank),r.name,shotText(r)]));
    if(!before){const col=await p.locator('#event-board-head th').first().evaluate(e=>({client:e.clientWidth,scroll:e.scrollWidth}));expect(col.scroll).toBeLessThanOrEqual(col.client+1);}
    const playHref=await p.locator('#play').getAttribute('href');expect(playHref).toContain('new=1');
    const link=await p.locator('#leaderboard-link').getAttribute('href');await p.locator('#leaderboard-link').click();
    await expect(p.locator('#masthead')).toHaveText('Clubhouse Leaderboard');await expect(p.locator('#play')).toBeHidden();await expect.poll(()=>rows(p)).toEqual(actual);await noOverflow(p);
    await screenshot(p,'#standings',info,'single-board-'+width+'x'+height+'-'+(before?'before':'after'));
    await p.clock.setFixedTime(new Date(time.closed));await p.goto(eventURL(fixture.id));await expect(p.locator('#state')).toHaveText('FINAL RESULTS');
    await expect(p.locator('#final-results')).toBeVisible();await expect(p.locator('#join')).toBeHidden();await expect(p.locator('#play')).toBeHidden();
    await p.locator('#final-results').click();await expect.poll(()=>rows(p)).toEqual(actual);await noOverflow(p);
    results.push({actual,playHref,link,stats:await p.locator('#stats').innerText()});expect(forbidden).toEqual([]);expect(errors).toEqual([]);
   }finally{await close();}
  }
  expect(results[1]).toEqual(results[0]);
 });
 test('multi activity unlock, independent board, navigation and final state '+width+'x'+height,async({browser,request},info)=>{
  const results=[];
  for(const before of [true,false]){
   const {p,forbidden,errors,close}=await open({browser,request,width,height,before,clock:time.upcoming});
   try{
    await p.goto(seriesURL(fixture.series));await expect(p.locator('#series-state')).toHaveText('COMING SOON');
    await expect(p.locator('.activity-locked')).toHaveCount(2);await expect(p.locator('#featured-action')).toBeHidden();await noOverflow(p);
    await p.clock.setFixedTime(new Date(time.live));await p.reload();await expect(p.locator('#series-state')).toHaveText('OPEN FOR PLAY');
    if(!before){await expect(p.locator('body')).toHaveClass(/tipdaily-has-event-header/);await expect(p.locator('.tipdaily-event-product-header')).toBeVisible();await target(p.locator('#tip-products-toggle'));}
    await expect(p.locator('.activity-locked')).toHaveCount(1);await expect(p.locator('#activities .activity-card')).toHaveCount(2);
    const first=p.locator('.activity-card').first();await expect(first).toContainText(longName);await expect(first.locator('.primary')).toHaveCount(0);
    await expect(p.locator('#featured-action')).toHaveText('View leaderboards');
    await expect(p.locator('#series-cover img')).toBeVisible();await noOverflow(p);await screenshot(p,'header.player-top',info,'multi-hero-'+width+'x'+height+'-'+(before?'before':'after'));
    await screenshot(p,'#activities',info,'multi-cards-'+width+'x'+height+'-'+(before?'before':'after'));
    await first.getByRole('link',{name:'Day 1 leaderboard'}).click();await expect(p.locator('#board-title')).toContainText('Clubhouse leaderboard');await expect.poll(()=>rows(p)).toEqual(fixture.childBoard.leaders.map(r=>[String(r.rank),r.name,shotText(r)]));
    await p.locator('#series-back').click();await expect(p.locator('#series-title')).toHaveText('Springhaven Two-Day Classic');
    await p.clock.setFixedTime(new Date(time.day2));await p.reload();await expect(p.locator('.activity-locked')).toHaveCount(0);
    const second=p.locator('.activity-card').nth(1);await expect(second.getByRole('link',{name:'Play Day 2'})).toBeVisible();if(!before)await target(second.getByRole('link',{name:'Play Day 2'}));
    const playHref=await second.getByRole('link',{name:'Play Day 2'}).getAttribute('href');expect(playHref).toContain(fixture.child2);
    await second.getByRole('link',{name:'Play Day 2'}).click();await expect(p.locator('#join')).toBeVisible();await expect(p.locator('#guest-name')).toBeEditable();
    if(!before)await target(p.locator('#join button'));
    await expect(p.locator('#empty')).toContainText('No ranked shots yet');
    if(width===390&&height===844){await p.locator('#guest-name').fill('Isolated QA Guest');await p.locator('#join button').click();await p.waitForURL(/events\/play\.html/);await p.goto(seriesURL(fixture.series));await expect(p.locator('#series-title')).toHaveText('Springhaven Two-Day Classic');}
    else await p.locator('#series-back').click();
    await p.clock.setFixedTime(new Date(time.closed));await p.reload();await expect(p.locator('#series-state')).toHaveText('FINAL RESULTS');
    await expect(p.locator('.activity-actions .primary')).toHaveCount(0);await expect(p.locator('#featured-action')).toHaveText('View final results');
    await p.getByRole('link',{name:'Day 2 results'}).click();await expect(p.locator('#empty')).toContainText('No ranked shots yet');
    await noOverflow(p);results.push({playHref,stats:await p.locator('#stats').innerText()});expect(forbidden).toEqual([]);expect(errors).toEqual([]);
   }finally{await close();}
  }
  expect(results[0]).toEqual(results[1]);
 });
}
test('protected mobile TIPmas launch, rehearsal, notice and story geometry',async({browser,request},info)=>{
 const results=[];
 for(const before of [true,false]){
  const {p,forbidden,errors,close}=await open({browser,request,width:390,height:844,before,seasonal:true});
  try{
   await p.goto(root+'?tgn=tipmas');await readyTgn(p);await expect(p.locator('.tipmas-promo')).toBeVisible();
   const promo=await layout(p,['.tipmas-promo','.tipmas-promo-crest','.tipmas-promo-link']);await p.locator('#tipsn-period [data-period="0"]').click();
   const story=p.locator('.tgn-event-news').filter({hasText:'Day 3'});await story.locator('summary').click();
   const seasonalStory=await styleOnly(story);const details=await styleOnly(story.locator('.tgn-shot-details'));
   await expect(story).not.toHaveClass(/tipdaily-standard-event-story/);
   await p.goto(seriesURL('ser-'+'2912'.padStart(36,'0')));await expect(p.locator('#series-title')).toHaveText('12 Days of TIPmas');await expect(p.locator('body')).not.toHaveClass(/tipdaily-standard-event/);await expect(p.locator('.tipdaily-event-product-header')).toHaveCount(0);
   const launch=await layout(p,['.player-top','#series-hero','#series-title','#tipmas-crest','.activity-card']);await screenshot(p,'header.player-top',info,'tipmas-launch-'+(before?'before':'after'));
   await p.goto(seriesURL('ser-'+'12'.padStart(36,'0')));await expect(p.locator('#series-title')).toHaveText('TIPmas Two-Hole Challenge');await expect(p.locator('body')).not.toHaveClass(/tipdaily-standard-event/);await expect(p.locator('.tipdaily-event-product-header')).toHaveCount(0);
   const sample=await layout(p,['.player-top','#series-hero','#series-title','#series-cover','.activity-card']);results.push({promo,seasonalStory,details,launch,sample});
   expect(forbidden).toEqual([]);expect(errors).toEqual([]);
  }finally{await close();}
 }
 expect(results[1]).toEqual(results[0]);
});
for(const [width,height] of [[768,1024],[1363,936]]){
 test('protected desktop unchanged '+width+'x'+height,async({browser,request},info)=>{
  const results=[];
  for(const before of [true,false]){
   const {p,forbidden,errors,close}=await open({browser,request,width,height,before,desktop:true});
   try{
    await p.goto(root+'?tgn=demo');await readyTgn(p);const home=await layout(p,['#tgn','#tipsn-period','#tipsn-stats','#pin-watch','.tgn-story','.notice-classic','.challenge-card']);
    await p.goto(eventURL(fixture.id));await expect(p.locator('#state')).toHaveText('OPEN FOR PLAY');const single=await layout(p,['.player-top','#activity-hero','#play','#standings','#event-art']);
    await p.goto(seriesURL(fixture.series));await expect(p.locator('#series-state')).toHaveText('OPEN FOR PLAY');const multi=await layout(p,['.player-top','#series-hero','#series-cover','.activity-card','#featured-action']);
    results.push({home,single,multi});expect(forbidden).toEqual([]);expect(errors).toEqual([]);
   }finally{await close();}
  }
  expect(results[0]).toEqual(results[1]);
 });
}
