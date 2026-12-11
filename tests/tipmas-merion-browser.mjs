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
const {events}=makeTipmasWeatherPilot('test'),id=events[2].id;
const ctx=await browser.newContext({viewport:{width:375,height:790},isMobile:true,hasTouch:true,ignoreHTTPSErrors:!server});
const page=await ctx.newPage(),errors=[];
page.on('pageerror',e=>errors.push(e.message));
const snap=()=>page.evaluate(()=>localStorage.getItem('tip-events-pages-rehearsal:v1'));
const finish=page.getByRole('button',{name:'Play out the hole'});
async function recordedShot(seed,club,power){
 const link=await page.evaluate(async ({id,seed,club,power})=>{
  const {playAction,shotURL}=await import('./client.mjs?v=45-tipmas-first');
  await playAction(id,'join',{name:'Merion Preview'});
  await playAction(id,'shot',{attempt:seed,shot:{hole:13,club,power,heading:0,position:0,releaseTick:0}});
  sessionStorage.setItem('tip-event-attempt:'+id,seed);
  return shotURL(id).href;
 },{id,seed:seed.repeat(36),club,power});
 await page.goto(link);
 await page.getByRole('heading',{name:'Your tee shot',exact:true}).waitFor();
}
try{
 const url=base+'?event='+id+'&series='+tipmasWeatherSeriesId+(server?'&rehearsal=1':'&v=32');
 await page.goto(url);
 await page.getByRole('heading',{name:'Day 3 · Merion East No. 13',exact:true}).waitFor();
 const art=page.locator('#event-art img');
 assert.match(await art.getAttribute('src'),/merion-east-13\.webp\?v=2$/);
 assert.equal(await art.evaluate(async img=>{await img.decode();return img.naturalWidth;}),960);
 await page.getByLabel('Leaderboard name').fill('Merion Preview');
 await page.getByRole('button',{name:'Play Merion East No. 13'}).click();
 await page.getByText('Ready. Pull back',{exact:false}).waitFor({timeout:20000});
 await page.getByText(/U.S. Open tee · 115 yd · center pin/).waitFor();
 await page.getByText('Carry the front bunker',{exact:true}).waitFor();
 await page.locator('#ball-ring').waitFor();
 const [ball,scene]=await Promise.all([page.locator('#ball-ring').boundingBox(),page.locator('#scene').boundingBox()]);
 assert.ok(ball.y>=scene.y&&ball.y+ball.height<=scene.y+scene.height);
 await recordedShot('1','GW',1);
 const firstRanked=(await page.locator("#series-card").getByText(/^Tournament shot: .* · Recorded$/).innerText()).replace(/^Tournament shot: | · Recorded$/g,"");
 await finish.click();
 assert.equal(await page.locator('#lie').innerText(),'Bunker');
 assert.equal(await page.locator('#club').inputValue(),'SW');
 await recordedShot('2','9 Iron',.938);
 assert.equal(await page.locator('#complete-detail').innerText(),'0.6 ft');
 const before=await snap();
 await finish.click();
 assert.equal(await page.locator('#club').inputValue(),'Putter');
 await page.clock.install({time:new Date()});
 await page.clock.pauseAt(new Date(Date.now()+300));
 await page.locator('#scene').focus();
 await page.keyboard.down('Space');
 await page.clock.runFor(154);
 await page.keyboard.up('Space');
 await page.clock.resume();
 await page.getByRole('heading',{name:'Birdie',exact:true}).waitFor({timeout:14000});
 await page.getByText('2 strokes · Not ranked',{exact:true}).waitFor();
 await page.getByText('Tournament shot: '+firstRanked+' · Unchanged',{exact:true}).waitFor();
 await page.getByText('Personal best: 0.6 ft',{exact:true}).waitFor();
 assert.equal(await snap(),before);
 const board=await page.getByRole('link',{name:'View leaderboard'}).getAttribute('href');
 await page.getByRole('link',{name:'Continue to Day 4'}).click();
 await page.getByRole('heading',{name:/^Day 4 ·/}).waitFor();
 await page.goto(board);
 await page.getByRole('cell',{name:firstRanked,exact:true}).waitFor();
 await page.getByText(/2 attempts/).waitFor();
 assert.deepEqual(errors,[]);
 console.log('Merion phone tee view and new art, saved bunker lie, personal birdie, unchanged leaderboard and Day 4 handoff verified.');
}finally{await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}
