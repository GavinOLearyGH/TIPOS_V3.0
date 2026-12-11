import assert from 'node:assert/strict';
import {once} from 'node:events';
import {pathToFileURL} from 'node:url';
import {eventServer} from '../daily-challenge/events/server.mjs';
import {makeTipmasWeatherPilot,tipmasWeatherSeriesId} from '../daily-challenge/events/tipmas-pilot.mjs';

const {chromium}=await import(process.env.TIP_PLAYWRIGHT_MODULE?pathToFileURL(process.env.TIP_PLAYWRIGHT_MODULE).href:'playwright');
const server=process.env.TIP_PAGES_BASE?null:eventServer({serveFiles:true});
if(server){server.listen(0,'127.0.0.1');await once(server,'listening');}
const base=process.env.TIP_PAGES_BASE??'http://127.0.0.1:'+server.address().port+'/daily-challenge/events/';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,proxy:!server&&process.env.TIP_TEST_PROXY?{server:process.env.TIP_TEST_PROXY}:undefined,
 args:['--no-sandbox','--enable-unsafe-swiftshader']});
const {events}=makeTipmasWeatherPilot('test'),id=events[6].id;
const ctx=await browser.newContext({viewport:{width:375,height:790},isMobile:true,hasTouch:true,ignoreHTTPSErrors:!server});
const page=await ctx.newPage(),errors=[];
page.on('pageerror',e=>errors.push(e.message));
const snap=()=>page.evaluate(()=>localStorage.getItem('tip-events-pages-rehearsal:v1'));
const finish=page.getByRole('button',{name:'Play out the hole'});
async function simulateOlderBuild(){
 await page.evaluate(async id=>{
  const {playAction,playerFor}=await import('./client.mjs?v=45-tipmas-first');
  const {newEventAceCompetition,applyCompetitionShot}=await import('../core/competition.mjs');
  const {courseForActivity}=await import('./tipmas-pilot.mjs?v=45-tipmas-first');
  await playAction(id,'join',{name:'Golden Bell Preview'});
  const key='tip-events-pages-rehearsal:v1',data=JSON.parse(localStorage.getItem(key));
  const rec=data.events[id],event=rec.event,c=event.challenges[0],course=courseForActivity(c);
  c.setup.pin='center';delete c.pinLabel;delete c.archivedPin;
  const attempt='a'.repeat(36);
  const original=newEventAceCompetition({day:event.day,build:event.build,id:attempt,hole:12,setup:c.setup,eventCourse:course});
  const session=applyCompetitionShot(original,{hole:12,club:'5 Iron',power:.975,heading:.035,position:.12,releaseTick:7980},course);
  rec.shots[playerFor(id)]={[attempt]:{attempt,session,ace:session.ace,mm:session.mm,outcome:session.outcome}};
  localStorage.setItem(key,JSON.stringify(data));
 },id);
}
async function recordedShot(seed,club,power,heading){
 const link=await page.evaluate(async ({id,seed,club,power,heading})=>{
  const {playAction,shotURL}=await import('./client.mjs?v=45-tipmas-first');
  await playAction(id,'join',{name:'Golden Bell Preview'});
  await playAction(id,'shot',{attempt:seed,shot:{hole:12,club,power,heading,position:0,releaseTick:0}});
  sessionStorage.setItem('tip-event-attempt:'+id,seed);
  return shotURL(id).href;
 },{id,seed:seed.repeat(36),club,power,heading});
 await page.goto(link);
 await page.getByRole('heading',{name:'Your tee shot',exact:true}).waitFor();
}
try{
 const url=base+'?event='+id+'&series='+tipmasWeatherSeriesId+(server?'&rehearsal=1':'&v=36');
 await page.goto(url);
 await page.getByRole('heading',{name:'Day 7 · Augusta National No. 12',exact:true}).waitFor();
 const art=page.locator('#event-art img');
 assert.match(await art.getAttribute('src'),/augusta-national-12\.webp\?v=2$/);
 assert.equal(await art.evaluate(async img=>{await img.decode();return img.naturalWidth;}),960);
 await page.getByLabel('Leaderboard name').fill('Golden Bell Preview');
 await page.getByRole('button',{name:'Play Augusta National No. 12'}).click();
 await page.getByText('Ready. Pull back',{exact:false}).waitFor({timeout:20000});
 await page.getByText(/Masters tee · 168 yd · sunday · back right pin/).waitFor();
 await page.getByText('Carry Rae’s Creek',{exact:true}).waitFor();
 await page.locator('#ball-ring').waitFor();
 const [ball,scene]=await Promise.all([page.locator('#ball-ring').boundingBox(),page.locator('#scene').boundingBox()]);
 assert.ok(ball.y>=scene.y&&ball.y+ball.height<=scene.y+scene.height);
 // The minimap redraws at frame intervals, independently of the DOM labels.
 // Prove the opening aim and Face pin render the same line, then verify
 // this comparison can detect a real turn.
 const map=()=>page.locator('#map').evaluate(canvas=>canvas.toDataURL());
 const redraw=()=>page.evaluate(()=>new Promise(resolve=>{
  let frames=0;
  const tick=()=>++frames>=8?resolve():requestAnimationFrame(tick);
  requestAnimationFrame(tick);
 }));
 await redraw();
 const openingAim=await map();
 await page.getByRole('button',{name:'Face pin'}).click();
 await redraw();
 assert.equal((await map())===openingAim,true,'opening aim must already face the Sunday pin');
 await page.locator('#scene').focus();
 for(let i=0;i<8;i++)await page.keyboard.press('ArrowLeft');
 await redraw();
 assert.equal((await map())===openingAim,false,'turning must change the minimap aim line');
 await page.getByRole('button',{name:'Face pin'}).click();
 await redraw();
 assert.equal((await map())===openingAim,true,'Face pin must restore the opening aim');

 await simulateOlderBuild();
 await recordedShot('1','4 Iron',.91,.04);
 const firstRanked=(await page.locator("#series-card").getByText(/^Tournament shot: .* · Recorded$/).innerText()).replace(/^Tournament shot: | · Recorded$/g,"");
 await finish.click();
 assert.equal(await page.locator('#lie').innerText(),'Bunker');
 assert.equal(await page.locator('#club').inputValue(),'SW');
 await recordedShot('2','5 Iron',.9,Math.atan2(10.5,153.42));
 assert.equal(await page.locator('#complete-detail').innerText(),'Water · not ranked');
 await finish.click();
 assert.equal(await page.locator('#lie').innerText(),'Tee box');
 await page.getByText('2 strokes · 1 penalty',{exact:true}).waitFor();
 await recordedShot('3','5 Iron',.995,Math.atan2(10.5,153.42)+.02);
 assert.equal(await page.locator('#complete-detail').innerText(),'2.4 ft');
 const before=await snap();
 await finish.click();
 assert.equal(await page.locator('#club').inputValue(),'Putter');
 await page.clock.install({time:new Date()});
 await page.clock.pauseAt(new Date(Date.now()+300));
 await page.locator('#scene').focus();
 await page.keyboard.down('Space');
 await page.clock.runFor(243);
 await page.keyboard.up('Space');
 await page.clock.resume();
 await page.getByRole('heading',{name:'Birdie',exact:true}).waitFor({timeout:14000});
 await page.getByText('2 strokes · Not ranked',{exact:true}).waitFor();
 await page.getByText('Tournament shot: '+firstRanked+' · Unchanged',{exact:true}).waitFor();
 await page.getByText('Personal best: 2.4 ft',{exact:true}).waitFor();
 assert.equal(await snap(),before);
 const board=await page.getByRole('link',{name:'View leaderboard'}).getAttribute('href');
 await page.getByRole('link',{name:'Continue to Day 8'}).click();
 await page.getByRole('heading',{name:/^Day 8 ·/}).waitFor();
 await page.goto(board);
 await page.getByRole('cell',{name:firstRanked,exact:true}).waitFor();
 await page.getByText(/3 attempts/).waitFor();
 await page.getByRole('link',{name:'View archived center-pin scores'}).click();
 await page.getByText(/Archived · Center pin/).waitFor();
 await page.getByText(/1 attempt[ ·]/).waitFor();
 assert.equal(await page.getByRole('cell',{name:'2.4 ft',exact:true}).count(),0);
 await page.getByRole('link',{name:'Back to the Sunday pin standings'}).click();
 await page.getByRole('cell',{name:firstRanked,exact:true}).waitFor();
 assert.deepEqual(errors,[]);
 console.log('Golden Bell phone tee view and new art, saved bunker lie, personal birdie, unchanged leaderboard and Day 8 handoff verified.');
}finally{await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}
