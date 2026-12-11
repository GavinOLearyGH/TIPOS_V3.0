import assert from 'node:assert/strict';
import {once} from 'node:events';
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
const qs=server?'rehearsal=1':'v=45';
const ready=()=>page.getByText('Ready. Pull back',{exact:false}).waitFor({timeout:25000});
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
 await page.goto(new URL('../course/play.html?hole=6&theme=springhaven&v=45',base).href);
 await ready();
 await inspectGreen();
 await page.goto(new URL('../course/play.html?hole=2&theme=springhaven&v=45',base).href);
 await ready();
 assert.equal(await page.getByRole('button',{name:'Green View',exact:true}).isVisible(),false);
 await page.getByRole('button',{name:'Flyover',exact:true}).waitFor();

 await page.goto(base+'series.html?series='+series.id+'&'+qs);
 const featured=page.locator('#featured-action');
 await featured.waitFor();
 await page.getByText(/Twelve par 3s. Chase an ace./).waitFor();
 assert.equal(await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(245, 242, 232)');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),320);
 await featured.click();
 await page.getByLabel('Leaderboard name').fill('First-shot tester');
 await page.getByRole('button',{name:'Play Pebble Beach No. 7',exact:true}).click();
 await ready();
 await page.getByText(/Tournament shot · Your first tee shot counts/).waitFor();
 await inspectGreen();

 const boardURL=base+'?event='+id+'&series='+series.id+'&view=board&'+qs;
 const eventURL=base+'?event='+id+'&series='+series.id+'&'+qs;
 async function save(attempt,power,heading){
  await page.goto(eventURL);
  return page.evaluate(async ({id,attempt,power,heading})=>{
   const {playAction,shotURL}=await import('./client.mjs?v=45-tipmas-first');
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
 await page.getByRole('button',{name:'Close Ace Card'}).click();
 await page.getByText('Personal best: Ace',{exact:true}).waitFor();
 await page.getByText('Tournament shot: Water · 1,500 ft penalty · Unchanged',{exact:true}).waitFor();
 await page.goto(boardURL);
 await page.getByRole('columnheader',{name:'Tournament shot'}).waitFor();
 await page.getByRole('cell',{name:'Water · 1,500 ft penalty',exact:true}).waitFor();
 await page.goto(eventURL);
 await page.getByText('Personal best · Ace',{exact:true}).waitFor();
 await page.getByText('Tournament shot · Water · 1,500 ft penalty',{exact:true}).waitFor();
 assert.deepEqual(errors,[]);
 console.log('Mobile Springhaven and TIPmas tee Green View, unchanged aim, first-shot penalty, replay Ace Card, and separate personal best verified.');
}finally{await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}
