import assert from 'node:assert/strict';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {eventServer} from '../daily-challenge/events/server.mjs';
import {makeTipmasWeatherPilot} from '../daily-challenge/events/tipmas-pilot.mjs';

const {chromium}=await import(process.env.TIP_PLAYWRIGHT_MODULE?pathToFileURL(process.env.TIP_PLAYWRIGHT_MODULE).href:'playwright');
const server=process.env.TIP_PAGES_BASE?null:eventServer({serveFiles:true});
if(server){server.listen(0,'127.0.0.1');await once(server,'listening');}
const base=process.env.TIP_PAGES_BASE??'http://127.0.0.1:'+server.address().port+'/daily-challenge/events/';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,
 proxy:!server&&process.env.TIP_TEST_PROXY?{server:process.env.TIP_TEST_PROXY}:undefined,args:['--no-sandbox','--enable-unsafe-swiftshader']});
const {series,events}=makeTipmasWeatherPilot('test'),id=events[0].id;
const ctx=await browser.newContext({viewport:{width:320,height:740},isMobile:true,hasTouch:true,ignoreHTTPSErrors:!server});
const page=await ctx.newPage(),errors=[];
page.on('pageerror',e=>errors.push(e.message));
const qs=server?'rehearsal=1':'v=47';
const ready=()=>page.getByText('Ready. Pull back',{exact:false}).waitFor({timeout:25000});
const geometry=()=>page.evaluate(()=>Object.fromEntries(['stage','scene','face-pin','flyover','tee-green-view',
 'club','power','expand-course','ball-ring','aim-ring'].map(id=>{
 const {x,y,width,height}=document.getElementById(id).getBoundingClientRect();
 return [id,[x,y,width,height]];
})));
const clubAppearance=()=>page.evaluate(()=>({
 eventTheme:document.documentElement.dataset.eventTheme??null,
 clubTheme:document.documentElement.dataset.clubTheme,
 header:getComputedStyle(document.querySelector('header')).background,
 hud:getComputedStyle(document.querySelector('.hud')).background,
 body:getComputedStyle(document.body).backgroundColor,
 choice:sessionStorage.getItem('irish-par-theme-choice'),
 theme:sessionStorage.getItem('irish-par-theme')
}));
const waitFrames=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
async function inspectGreen(){
 const green=page.getByRole('button',{name:'Green View',exact:true}),fly=page.getByRole('button',{name:'Flyover',exact:true});
 await green.waitFor();await fly.waitFor();
 const [g,f]=await Promise.all([green.boundingBox(),fly.boundingBox()]);
 assert.ok(g.width>=44&&g.height>=44&&g.x+g.width<=320&&g.y>=f.y+f.height);
 const map=()=>page.locator('#map').evaluate(c=>c.toDataURL());
 await page.locator('#scene').focus();
 await page.keyboard.press('ArrowLeft');
 await page.waitForTimeout(250);
 const before=await map(),club=await page.locator('#club').inputValue();
 await green.click();
 await page.getByText('Green View · Contours and landing area',{exact:true}).waitFor();
 const readings=page.locator('#putt-slope-markers .putt-slope:visible');
 const expected=['Front green','Middle green','Back green'];
 for(let i=0;i<3;i++){
  await readings.nth(i).waitFor();
  assert.match(await readings.nth(i).getAttribute('aria-label'),new RegExp('^'+expected[i]+' · [0-9.]+ degrees$'));
  assert.match(await readings.nth(i).locator('[id^="putt-degrees-"]').innerText(),/^[0-9.]+°$/);
 }
 assert.ok(await page.locator('#putt-slope-markers b:visible').count()>0);
 const boxes=await Promise.all(expected.map((_,i)=>readings.nth(i).boundingBox()));
 assert.ok(boxes.every((a,i)=>boxes.slice(i+1).every(b=>a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y)));
 assert.equal(await page.locator('#stage').evaluate(e=>e.classList.contains('reading-green')),true);
 assert.equal(await page.locator('#ball-ring').isVisible(),false);
 await page.getByRole('button',{name:'Back to shot',exact:true}).click();
 await fly.waitFor();
 assert.equal(await page.locator('#club').inputValue(),club);
 await page.waitForTimeout(250);
 assert.equal(await map(),before,'green inspection must preserve the chosen aim');
 assert.equal(await page.getByText('0 strokes',{exact:true}).isVisible(),true);
}
try{
 await page.goto(new URL('../course/play.html?hole=6&theme=springhaven&v=46',base).href);
 await ready();
 const regularSkin=await clubAppearance(),regularLayout=await geometry();
 assert.equal(regularSkin.eventTheme,null);
 assert.equal(regularSkin.clubTheme,'springhaven');
 await inspectGreen();
 await page.goto(new URL('../course/play.html?hole=2&theme=springhaven&v=46',base).href);
 await ready();
 assert.equal(await page.getByRole('button',{name:'Green View',exact:true}).isVisible(),false);
 await page.getByRole('button',{name:'Flyover',exact:true}).waitFor();

 await page.goto(base+'series.html?series='+series.id+'&'+qs);
 const featured=page.locator('#featured-action');
 await featured.waitFor();
 await page.getByText(/Twelve par 3s. Chase an ace./).waitFor();
 assert.equal(await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(245, 242, 232)');
 assert.equal(await page.locator('#series-hero').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(255, 255, 255)');
 assert.match(await page.locator('.player-top').evaluate(e=>getComputedStyle(e).backgroundImage),/rgb\(21, 59, 47\)/);
 assert.match(await page.locator('.player-top').evaluate(e=>getComputedStyle(e,'::before').backgroundImage),/radial-gradient/);
 assert.equal(await featured.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(33, 74, 57)');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),320);
 await featured.click();
 await page.getByLabel('Leaderboard name').fill('First-shot tester');
 await page.getByRole('button',{name:'Play Pebble Beach No. 7',exact:true}).click();
 await ready();
 await page.getByText(/Tournament shot · Your first tee shot counts/).waitFor();
 const theme=await page.evaluate(()=>{
  const header=document.querySelector('main > header');
  return {
   skin:document.documentElement.dataset.eventTheme,
   meta:document.querySelector('[name="theme-color"]').content,
   banner:getComputedStyle(header).backgroundImage,
   snow:getComputedStyle(header,'::before').backgroundImage,
   stageOverlay:getComputedStyle(document.querySelector('#stage'),'::before').backgroundImage,
   hud:getComputedStyle(document.querySelector('.hud-status')).backgroundColor,
   page:getComputedStyle(document.body).backgroundColor
  };
 });
 assert.equal(theme.skin,'tipmas');
 assert.equal(theme.meta,'#153b2f');
 assert.match(theme.banner,/rgb\(21, 59, 47\)/);
 assert.match(theme.snow,/radial-gradient/);
 assert.equal(theme.stageOverlay,'none');
 assert.match(theme.hud,/rgba\(21, 59, 47,/);
 assert.equal(theme.page,'rgb(255, 255, 255)');
 const eventSkin=await clubAppearance();
 assert.equal(eventSkin.choice,regularSkin.choice);
 assert.equal(eventSkin.theme,regularSkin.theme);
 if(process.env.TIP_BASELINE_PLAY_CSS){
  const old=await readFile(process.env.TIP_BASELINE_PLAY_CSS,'utf8');
  await waitFrames();
  const themed=await geometry();
  const original=await page.addStyleTag({content:old});
  await waitFrames();
  assert.deepEqual(await geometry(),themed,'the previous event skin had the same mobile tap targets and camera anchors');
  await original.evaluate(e=>e.remove());
 }
 await inspectGreen();

 const boardURL=base+'?event='+id+'&series='+series.id+'&view=board&'+qs;
 const eventURL=base+'?event='+id+'&series='+series.id+'&'+qs;
 async function save(attempt,power,heading){
  await page.goto(eventURL);
  return page.evaluate(async ({id,attempt,power,heading})=>{
   const {playAction,shotURL}=await import('./client.mjs?v=48-tipmas-standings');
   const response=await playAction(id,'shot',{attempt,shot:{hole:7,club:'PW',power,heading,position:0,releaseTick:0}});
   sessionStorage.setItem('tip-event-attempt:'+id,attempt);
   return {...response,url:shotURL(id).href};
  },{id,attempt:attempt.repeat(36),power,heading});
 }
 const miss=await save('1',.65,.125);
 assert.equal(miss.result.outcome,'water');
 assert.equal(miss.tournamentAttempt,true);
 const ace=await save('2',.932,.045);
 assert.equal(ace.result.ace,true);
 assert.equal(ace.tournamentAttempt,false);
 assert.deepEqual(ace.tournamentShot,miss.tournamentShot);
 assert.equal(ace.best.ace,true);
 await page.goto(ace.url);
 await page.getByRole('dialog',{name:'Ace Card'}).waitFor();
 assert.equal(await page.locator('#ace-card-name').inputValue(),'First-shot tester');
 assert.equal(await page.locator('#share-ace-card').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(33, 74, 57)');
 await page.getByRole('button',{name:'Close Ace Card'}).click();
 await page.getByText('Personal best: Ace',{exact:true}).waitFor();
 await page.getByText('Tournament shot: Water · Unchanged',{exact:true}).waitFor();
 await page.goto(boardURL);
 await page.getByRole('columnheader',{name:'Tournament Shot'}).waitFor();
 await page.getByRole('cell',{name:'Water',exact:true}).waitFor();
 await page.getByRole('cell',{name:'ACE',exact:true}).waitFor();
 await page.goto(base+'series.html?series='+series.id+'&view=tournament&'+qs);
 await page.getByRole('columnheader',{name:'Tournament Avg.',exact:true}).waitFor();
 assert.equal(await page.getByRole('columnheader',{name:'Personal Best',exact:true}).count(),0);
 await page.getByText('One hole has no valid official shots and is left out of everyone’s average.').waitFor();
 const cells=await page.locator('#tournament-in-progress tbody tr td').allTextContents();
 assert.deepEqual(cells.slice(-2),['0','—']);
 await page.goto(base+'series.html?series='+series.id+'&view=board&'+qs);
 const day1=page.locator('.activity-card').filter({hasText:'Pebble Beach No. 7'});
 await day1.getByRole('cell',{name:'ACE',exact:true}).waitFor();
 await day1.getByRole('cell',{name:'Water',exact:true}).waitFor();
 await page.goto(eventURL);
 await page.getByText('Personal best · Ace',{exact:true}).waitFor();
 await page.getByText('Tournament shot · Water',{exact:true}).waitFor();
 await page.goto(new URL('../course/play.html?hole=6&v=47',base).href);
 await ready();
 assert.deepEqual(await clubAppearance(),regularSkin);
 assert.deepEqual(await geometry(),regularLayout);
 assert.deepEqual(errors,[]);
 console.log('Mobile event skin and untouched Springhaven layout, tee Green View, unchanged aim, first-shot penalty, replay Ace Card, and separate personal best verified.');
}finally{await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}
