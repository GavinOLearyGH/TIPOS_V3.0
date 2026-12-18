import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {dayKey,dailySetup,newCompetition,restoreCompetitionRound,applyCompetitionShot,totalScore} from '../daily-challenge/course/releases/0.3.0-8fab16d21f/core/competition.mjs';
import {createConnectedCourse} from '../daily-challenge/course/releases/0.3.0-8fab16d21f/course/connected-view.mjs';
import {holeByNumber} from '../daily-challenge/course/releases/0.3.0-8fab16d21f/course/catalog.mjs';
import {newBall} from '../daily-challenge/course/releases/0.3.0-8fab16d21f/core/physics.mjs';
import {roundModes,roundHoles} from '../daily-challenge/course/releases/0.3.0-8fab16d21f/core/series.mjs';

const base='b33b0586a36b228752ec94ce980bf945d4f8e3f7',build='0.3.0-8fab16d21f';
const pages='https://gavinolearygh.github.io/TIPOS_V3.0/daily-challenge/',shared='https://tipdaily-phase4.invalid/TIPOS_V3.0/daily-challenge/';
const day=dayKey(),yesterday=new Date(Date.parse(day+'T00:00Z')-86400000).toISOString().slice(0,10);
const weather={day,sky:'clear',temperature:61,mph:7,gust:12,from:225,recentPrecipMm:0,source:'NWS'};
const sizes=[[320,568],[375,667],[390,844],[430,932],[390,600],[667,375]];
const modes=['ace','three','nine','eighteen'],longName='AReallyLongPlayerNameWithoutSpaces';
const htmlPaths=['daily-challenge/index.html','daily-challenge/course/play.html','daily-challenge/course/releases/'+build+'/course/play.html'];
const legacyHTML=Object.fromEntries(htmlPaths.map(path=>[path,execFileSync('git',['show',base+':'+path],{encoding:'utf8'})]));
const key=(kind,date=day)=>'irish-par-'+kind+':'+date;
const playURL=session=>pages+'course/releases/'+build+'/course/play.html?'+new URLSearchParams({theme:'springhaven',hole:String(session.hole),...(session.kind==='ace'?{ace:day}:{official:day,mode:session.kind})});
function boardFor(kind,date){
 const past=date===yesterday,p=roundModes[kind]?.par;
 const names=past?['YesterdayLongUnbrokenPlayerName','Yesterday Co-Winner','Yesterday Third','Yesterday Fourth']:[longName,'Another Test Golfer','Third Player','Historical penalty'];
 const leaders=kind==='ace'?
  [{name:names[0],ace:true,mm:0,device:'mobile'},{name:names[1],ace:true,mm:0,device:'computer'},{name:names[2],ace:false,mm:1100},{name:names[3],ace:false,mm:102030,device:'mobile'}]:
  [{name:names[3],total:p,tieValid:false,tieMM:null,device:'mobile'},{name:names[1],total:p-1,tieValid:true,tieMM:305,device:'computer'},{name:names[0],total:p-1,tieValid:true,tieMM:305,device:'mobile'},{name:names[2],total:p,tieValid:true,tieMM:102030}];
 return {day:date,leaders,total:leaders.length,attempts:6,counts:[2,0,1,0,1],distribution:kind==='ace'?[]:[{total:p-1,count:2},{total:p,count:2}],setup:dailySetup(date,kind,{...weather,day:date})};
}
async function setup(browser,request,width,height,{api,seed={},legacy=false,desktop=false}={}){
 const c=await browser.newContext({viewport:{width,height},isMobile:!desktop,hasTouch:!desktop,deviceScaleFactor:1,serviceWorkers:'block',acceptDownloads:true});
 await c.addInitScript(()=>sessionStorage.setItem('tipdaily-pages-layout:v1','desktop'));
 const errors=[],forbidden=[];let closing=false;
 await c.addInitScript(({seed})=>{
   localStorage.setItem('irish-par-hub-guide','true');localStorage.setItem('irish-par-home-install-dismissed','true');
   for(const [key,value] of Object.entries(seed))if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(value));
   // Capture the native share payload locally without ever contacting a recipient.
   Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true});
   Object.defineProperty(navigator,'share',{configurable:true,value:async payload=>{window.__qaShare={title:payload.title,text:payload.text,files:payload.files?.map(f=>({name:f.name,type:f.type,size:f.size}))};}});
 },{seed});
 await c.route('**/*',async route=>{
  try{
   const req=route.request(),url=new URL(req.url());
   if(req.method()!=='GET'){forbidden.push(req.method()+' '+url.href);return await route.abort();}
   if(url.hostname==='raw.githubusercontent.com'&&url.pathname.startsWith('/GavinOLearyGH/TIPOS_V3.0/springhaven-weather/'))return await route.fulfill({status:200,json:weather});
   if(![new URL(pages).origin,new URL(shared).origin].includes(url.origin)||!url.pathname.startsWith('/TIPOS_V3.0/'))return await route.abort();
   if(url.pathname.includes('/api/')){
    if(url.origin===new URL(shared).origin&&api)return await api(route,url);
    forbidden.push(url.href);return await route.abort();
   }
   const path=url.pathname.slice('/TIPOS_V3.0/'.length),file=path.endsWith('/')?path+'index.html':path;
   if(legacy&&legacyHTML[file])return await route.fulfill({status:200,contentType:'text/html',body:legacyHTML[file]});
   return await route.fulfill({response:await request.get('http://127.0.0.1:4173/'+path+url.search)});
  }catch(error){if(!closing)throw error;}
 });
 const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
 return {p,c,forbidden,errors,close:async()=>{closing=true;await c.close();}};
}
const readyHome=async p=>{await expect(p.locator('#build-version')).toContainText(build);await expect(p.locator('#winners-list')).toHaveAttribute('aria-busy','false');};
const noOverflow=async p=>expect(await p.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(await p.evaluate(()=>document.documentElement.clientWidth)+1);
const target=async locator=>expect((await locator.boundingBox()).height).toBeGreaterThanOrEqual(48);
const cellOverflow=async p=>{for(const v of await p.locator('#board-head th,#board-rows td').evaluateAll(es=>es.map(e=>({scroll:e.scrollWidth,client:e.clientWidth,text:e.textContent}))))expect(v.scroll,v.text).toBeLessThanOrEqual(v.client+1);};
const screenshot=async(p,loc,info,name)=>{await loc.scrollIntoViewIfNeeded();await p.screenshot({path:info.outputPath(name+'.png')});};
for(const [width,height] of sizes){
 test('standings today/yesterday, exact ties, long names, loading/error '+width+'x'+height,async({browser,request},info)=>{
  let stage='cold',release;const gate=new Promise(r=>release=r);
  const api=async(route,url)=>{
   const kind=url.pathname.split('/').at(-1),date=url.searchParams.get('day')??day;
   if(stage==='cold'){await gate;if(kind==='nine')return await route.fulfill({status:503,json:{error:'QA offline'}});if(kind==='three')return await route.fulfill({status:200,json:{...boardFor(kind,date),leaders:[],total:0,distribution:[]}});}
   return await route.fulfill({status:200,json:boardFor(kind,date)});
  };
  const {p,forbidden,close}=await setup(browser,request,width,height,{api});
  try{
   await p.goto(shared,{waitUntil:'domcontentloaded'});
   await expect(p.locator('#winners-list')).toHaveAttribute('aria-busy','true');
   await expect(p.locator('#board-empty')).toContainText('Loading standings');
   await screenshot(p,p.locator('#leaderboard-results'),info,'loading');
   release();await readyHome(p);
   await p.locator('#tab-three').click();await expect(p.locator('#board-empty')).toContainText('No scores yet');
   await p.locator('#tab-nine').click();await expect(p.locator('#board-empty')).toContainText('Standings unavailable');
   await screenshot(p,p.locator('#leaderboard-results'),info,'unavailable');
   stage='ready';await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
   await expect(p.locator('#board-rows tr')).toHaveCount(4);
   await expect(p.locator('#winners-list')).toContainText(longName);
   await expect(p.locator('#winners-list')).toContainText('Another Test Golfer');await noOverflow(p);
   await screenshot(p,p.locator('.winners-card'),info,'today-leaders');
   for(const date of ['today','yesterday']){
    if(date==='yesterday'){await p.locator('#summary-yesterday').click();await expect(p.locator('#winners-list')).toContainText('YesterdayLongUnbrokenPlayerName');await p.locator('#jump-standings').click();await expect(p.locator('#board-yesterday')).toHaveAttribute('aria-pressed','true');}
    for(const kind of modes){
     await p.locator('#tab-'+kind).click();await expect(p.locator('#board-rows tr')).toHaveCount(4);
     await expect(p.locator('#board-rows')).toContainText(date==='today'?longName:'YesterdayLongUnbrokenPlayerName');
     expect(await p.locator('#board-rows tr td:first-child').allTextContents()).toEqual(['1','1','3','4']);
     const icons=p.locator('#board-rows .device-badge');await expect(icons).toHaveCount(3);
     await expect(p.locator('#board-rows [data-device="mobile"]')).toHaveCount(2);
     await expect(p.locator('#board-rows [data-device="computer"]')).toHaveCount(1);
     await expect(p.locator('#board-rows [data-device="mobile"]').first()).toHaveAttribute('aria-label','Played on a phone or tablet');
     if(kind==='ace'){await expect(p.locator('#board-head')).toContainText('Result');await expect(p.locator('#board-rows')).toContainText('Hole in one');}
     else{await expect(p.locator('#board-head')).toContainText('tee shot');await expect(p.locator('#board-rows tr').last()).toContainText('Penalty');await expect(p.locator('#board-rows')).toContainText((roundModes[kind].par-1)+' (-1)');await expect(p.locator('#tie-rule')).toContainText('Exact ties share rank');}
     await target(p.locator('#tab-'+kind));await target(p.locator('#board-'+date));await cellOverflow(p);await noOverflow(p);
     if(date==='today')await screenshot(p,p.locator('#leaderboard-results'),info,'standings-'+kind);
    }
   }
   await p.locator('#board-today').click();await expect(p.locator('#board-rows')).toContainText(longName);
   expect(forbidden).toEqual([]);
  }finally{release();await close();}
 });
}
function positioned(session,stroke,offset=.13,penalty=0){
 const s=structuredClone(session),{pin}=restoreCompetitionRound(s).settings,course=createConnectedCourse(s.hole);
 s.state.ball=newBall({x:pin.x-offset,z:pin.z},course.ground);s.state.teed=false;s.state.strokes=stroke;s.state.penalties=penalty;
 return s;
}
function tapIn(session,stroke,penalty=0){
 const before=positioned(session,stroke,.13,penalty);
 const shot={hole:before.hole,club:'Putter',power:.08,heading:0,position:0,releaseTick:before.state.windTick};
 const after=applyCompetitionShot(before,shot);
 expect(after.results.length).toBe(before.results.length+1);
 return {before,shot,after};
}
function completeFixture(kind){
 let session=newCompetition(day,build,'phase4-qa-'+kind,kind,weather);
 if(kind==='ace'){
  const {ball}=restoreCompetitionRound(session).state,pin=restoreCompetitionRound(session).settings.pin;
  const heading=Math.atan2(pin.z-ball.z,pin.x-ball.x);
  for(const club of ['9 Iron','PW','7 Iron','8 Iron','SW'])for(const power of [.5,.7,.85,1]){
   const completed=applyCompetitionShot(session,{hole:session.hole,club,power,heading,position:0,releaseTick:0});
   if(completed.outcome==='in-play')return completed;
  }
  throw Error('No in-play shot fixture');
 }
 let first=true;while(session.status!=='completed'){
  session=tapIn(session,holeByNumber(session.hole).par-1,first?1:0).after;first=false;
 }
 return session;
}
for(const kind of modes){
 test('real completed '+kind+' result and local posting at every phone size',async({browser,request},info)=>{
  const session=completeFixture(kind),{p,forbidden,close}=await setup(browser,request,320,568,{seed:{[key(kind)]:session,'springhaven-player-name':'QA Previous Name'}});
  try{
   await p.goto(playURL(session));await expect(p.locator('#complete')).toBeVisible({timeout:55000});
   await expect(p.locator('#render-error')).toBeHidden();await expect(p.locator('#result-kind')).toHaveText('OFFICIAL RESULT');
   for(const [width,height] of sizes){
    await p.setViewportSize({width,height});const result=p.locator('#complete');
    if(kind==='ace')await expect(p.locator('#complete-detail')).toContainText('ft to the pin');
    else{
     await expect(p.locator('#complete-title')).toHaveText('Round complete');
     await expect(p.locator('#complete-detail')).toHaveText(totalScore(session)+' strokes · Par '+roundModes[kind].par);
     await expect(p.locator('#round-score')).toHaveText('E');
     await expect(p.locator('#series-card tbody tr')).toHaveCount(kind==='eighteen'?21:roundHoles(session).length);
     await expect(p.locator('#series-card')).toContainText('Includes 1 penalty');
     if(kind==='eighteen'){await expect(p.locator('#series-card .card-subtotal th')).toHaveText(['Out','In','Total']);}
    }
    await target(p.locator('#close-result'));await target(p.locator('#publish-official'));await target(p.locator('#official-name'));
    await expect(p.locator('#official-name')).toHaveValue('QA Previous Name');
    await noOverflow(p);
    const fits=await result.evaluate(el=>({client:el.clientWidth,scroll:el.scrollWidth}));expect(fits.scroll).toBeLessThanOrEqual(fits.client+1);
    await result.evaluate(e=>e.scrollTop=0);
    await p.screenshot({path:info.outputPath('result-'+kind+'-'+width+'x'+height+'.png')});
   }
   await p.setViewportSize({width:320,height:568});await p.locator('#official-name').fill('TooLongForOfficialName12345');await p.locator('#publish-official').click();
   await expect(p.locator('#official-post-status')).toContainText('up to 18 characters');
   await p.locator('#official-name').fill('QA Mobile Golfer');await p.locator('#publish-official').click();await expect(p.locator('#official-post-status')).toContainText('preview leaderboard');
   const saved=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key(kind));expect(saved).toEqual({...session,name:'QA Mobile Golfer'});
   await p.locator('#share-challenge').click();expect(await p.evaluate(()=>window.__qaShare.text)).toContain('gavinolearygh.github.io');
   await p.locator('#official-board').click();await readyHome(p);await expect(p.locator('#tab-'+kind)).toHaveAttribute('aria-pressed','true');
   await expect(p.locator('#board-rows')).toContainText('QA Mobile Golfer');expect(forbidden).toEqual([]);
  }finally{await close();}
 });
}
// Node and Chromium can differ by a few ULPs in trigonometry. Compare the full
// recovered record, allowing only sub-picounit rounding on non-integer physics fields.
function expectRecoveredRecord(actual,expected){
 if(typeof expected==='number'&&!Number.isInteger(expected)){
  expect(typeof actual).toBe('number');expect(actual).toBeCloseTo(expected,12);return;
 }
 if(expected!==null&&typeof expected==='object'){
  expect(Array.isArray(actual)).toBe(Array.isArray(expected));
  expect(Object.keys(actual).sort()).toEqual(Object.keys(expected).sort());
  for(const field of Object.keys(expected))expectRecoveredRecord(actual[field],expected[field]);
  return;
 }
 expect(actual).toBe(expected);
}
function earnedFixture(kind){
 if(kind==='ace'){
  const session=newCompetition(day,build,'phase4-achievement-ace','ace',weather);
  for(const offset of [1.05,1.2,1.4,1.6])for(const power of [.23,.22,.24,.2,.25,.21,.26,.18,.28,.16,.3,.14,.32,.34,.36,.38,.4])for(const heading of [.125,0,-.125,.05,-.05,.1,-.1,.15,-.15,.175,-.175,.2,-.2,.25,-.25,.3,-.3]){
   const before=positioned(session,0,offset),shot={hole:before.hole,club:'Putter',power,heading,position:0,releaseTick:before.state.windTick};
   const after=applyCompetitionShot(before,shot);if(after.ace)return {before,shot,after};
  }
  throw Error('No isolated one-shot hole-out fixture');
 }
 let session=newCompetition(day,build,'phase4-achievement-'+kind,'nine',weather);
 session=tapIn(session,holeByNumber(session.hole).par-1).after;
 expect(session.hole).toBe(2);expect(holeByNumber(2).par).toBe(5);
 return tapIn(session,kind==='eagle'?2:1);
}
for(const kind of ['ace','eagle','albatross']){
 test('earned '+kind+' card, real recovery trigger, artwork and share at every phone size',async({browser,request},info)=>{
  const {before,shot,after}=earnedFixture(kind),label=kind[0].toUpperCase()+kind.slice(1);
  const pending='irish-par-'+before.kind+'-pending:'+day;
  const {p,forbidden,close}=await setup(browser,request,320,568,{seed:{[key(before.kind)]:before,[pending]:{id:before.id,revision:before.revision,shot},'springhaven-player-name':'QA Card Golfer'}});
  try{
   await p.goto(playURL(before));const dialog=p.getByRole('dialog',{name:label+' Card'});
   await expect(dialog).toBeVisible({timeout:55000});await expect(p.locator('#share-ace-card')).toBeEnabled();
   const card=await p.evaluate(()=>JSON.parse(localStorage.getItem('springhaven-last-ace-card:v1')).card);
   expect(card.kind??'ace').toBe(kind);expect(card.demo).toBeUndefined();expect(card.name).toBe('QA Card Golfer');
   expect(await p.evaluate(k=>localStorage.getItem(k),pending)).toBeNull();
   expectRecoveredRecord(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key(before.kind)),after);
   const pixels=await p.locator('#ace-card-image').evaluate(e=>({width:e.width,height:e.height,png:e.toDataURL()}));expect([pixels.width,pixels.height]).toEqual([900,1125]);
   for(const [width,height] of sizes){
    await p.setViewportSize({width,height});await target(p.locator('#close-ace-card'));await target(p.locator('#ace-card-name'));await target(p.locator('#share-ace-card'));await target(p.locator('#save-ace-card'));
    expect(await p.locator('#ace-card-image').evaluate(e=>e.toDataURL())).toBe(pixels.png);
    await noOverflow(p);const fits=await dialog.evaluate(e=>({client:e.clientWidth,scroll:e.scrollWidth}));expect(fits.scroll).toBeLessThanOrEqual(fits.client+1);
    await dialog.evaluate(e=>e.scrollTop=0);await p.screenshot({path:info.outputPath('earned-'+kind+'-'+width+'x'+height+'.png')});
   }
   await p.setViewportSize({width:320,height:568});await p.locator('#ace-card-name').fill('A Long Achievement Card Name');await expect(p.locator('#share-ace-card')).toBeEnabled();
   await expect(p.locator('#ace-card-summary')).toContainText('A Long Achievement Card Name');
   await p.locator('#share-ace-card').click();const share=await p.evaluate(()=>window.__qaShare);expect(share.files[0].type).toBe('image/png');expect(share.files[0].name).toMatch(new RegExp('springhaven-'+kind+'-hole-'));
   const downloaded=p.waitForEvent('download');await p.locator('#save-ace-card').click();const png=await downloaded;expect(png.suggestedFilename()).toBe(share.files[0].name);
   const bytes=readFileSync(await png.path());expect(bytes.subarray(1,4).toString()).toBe('PNG');expect([bytes.readUInt32BE(16),bytes.readUInt32BE(20)]).toEqual([900,1125]);
   await p.locator('#close-ace-card').click();await expect(dialog).toBeHidden();
   await expect(p.locator('#complete')).toBeVisible();await p.locator('#result-ace-card').click();await expect(dialog).toBeVisible();
   expect(forbidden).toEqual([]);
  }finally{await close();}
 });
}
test('TGN verified replay, daily scorecard, achievement badges and unchanged event distinction at all widths',async({browser,request},info)=>{
 const {p,forbidden,close}=await setup(browser,request,320,568);
 try{
  await p.goto(pages+'?tgn=demo#tgn');await expect(p.locator('#tipsn-source')).toContainText('verified replay');
  const replay=p.locator('#tipsn-feed > li').filter({hasText:'Replay example'}),albatross=p.locator('#tipsn-feed > li').filter({hasText:'Sample Taylor'}),round=p.locator('#tipsn-feed > li').filter({hasText:'Round of the Day'});
  await replay.locator('summary').click();await expect(replay.locator('.tgn-shot-details')).toContainText('19.4 ft');await expect(replay.locator('.tgn-details-icon')).toHaveCount(1);
  await albatross.locator('summary').click();await expect(albatross.locator('.tgn-shot-details')).toContainText('3 Wood');
  await round.locator('summary').click();await expect(round.locator('.tgn-round-scorecard caption')).toHaveText(['Front nine','Back nine']);
  await expect(round.locator('.tgn-scorecard-total')).toContainText('Total 67 · Par 70');
  const before=await p.locator('#tipsn-feed>li').evaluateAll(es=>es.map(e=>e.textContent));
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});await noOverflow(p);await target(replay.locator('summary'));
   expect(await p.locator('#tipsn-feed>li').evaluateAll(es=>es.map(e=>e.textContent))).toEqual(before);
   const shield=await replay.locator('.tgn-details-icon').evaluate(e=>getComputedStyle(e,'::before').maskImage);
   expect(shield).toContain('svg');await screenshot(p,replay,info,'verified-'+width+'x'+height);
   await screenshot(p,round,info,'tgn-scorecard-'+width+'x'+height);
  }
  await p.goto(pages+'?tgn=tipmas#tgn');await expect(p.locator('#tipsn-source')).toContainText('TIPmas rehearsal');
  await p.locator('#tipsn-period [data-period="0"]').click();const story=p.locator('.tgn-event-news').filter({hasText:'Day 3'});
  await expect(story.locator('[data-achievement="ace"]')).toHaveText('Ace');await story.locator('summary').click();await expect(story.getByRole('link',{name:'View Day 3 leaderboard'})).toHaveAttribute('href',/view=board&day=3/);
  expect(forbidden).toEqual([]);
 }finally{await close();}
});
for(const [width,height] of [[768,1024],[1363,936]]){
 test('desktop standings and result geometry unchanged '+width+'x'+height,async({browser,request},info)=>{
  const session=completeFixture('three'),measure=async legacy=>{
   const {p,forbidden,close}=await setup(browser,request,width,height,{legacy,desktop:true,seed:{[key('three')]:session}});
   const shape=selectors=>p.evaluate(selectors=>Object.fromEntries(selectors.map(s=>{const e=document.querySelector(s),r=e.getBoundingClientRect(),c=getComputedStyle(e);return [s,[r.x+scrollX,r.y+scrollY,r.width,r.height,c.fontSize,c.backgroundColor,c.color,c.borderRadius]];})),selectors);
   try{
    await p.goto(pages+'?winners=sample&board=three&tgn=demo#leaderboards');await readyHome(p);
    await p.locator('#board-yesterday').click();await expect(p.locator('#board-rows tr')).toHaveCount(2);
    await p.evaluate(async()=>{await document.fonts.ready;await Promise.all(document.getAnimations().filter(a=>Number.isFinite(a.effect?.getTiming().iterations)).map(a=>a.finished.catch(()=>{})));});
    const home=await shape(['.challenge-card','.winners-card','#leaderboard-results','#board-head th','#board-rows td','#board-distribution','#tie-rule']);
    await p.goto(playURL(session));await expect(p.locator('#complete')).toBeVisible({timeout:55000});
    const result=await shape(['#stage','#scene','#complete','#complete-title','.result-summary','#series-card table','#publish-official']);
    expect(forbidden).toEqual([]);return {home,result};
   }finally{await close();}
  };
  expect(await measure(false)).toEqual(await measure(true));
 });
}
