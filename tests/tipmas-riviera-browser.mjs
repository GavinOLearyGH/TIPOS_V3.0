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
const {events}=makeTipmasWeatherPilot('test'),id=events[1].id;
const ctx=await browser.newContext({viewport:{width:375,height:790},isMobile:true,hasTouch:true,ignoreHTTPSErrors:!server});
const page=await ctx.newPage(),errors=[];
page.on('pageerror',e=>errors.push(e.message));
const snap=()=>page.evaluate(()=>localStorage.getItem('tip-events-pages-rehearsal:v1'));
const finish=page.getByRole('button',{name:'Play out the hole'});
async function shot(key,power,heading){
 const link=await page.evaluate(async ({id,key,power,heading})=>{
  const {playAction,shotURL}=await import('./client.mjs?v=45-tipmas-first');
  await playAction(id,'join',{name:'Riviera Preview'});
  await playAction(id,'shot',{attempt:key,shot:{hole:6,club:'3 Wood',power,heading,position:.12,releaseTick:0}});
  sessionStorage.setItem('tip-event-attempt:'+id,key);
  return shotURL(id).href;
 },{id,key:key.repeat(36),power,heading});
 await page.goto(link);
 await page.getByRole('heading',{name:'Your tee shot',exact:true}).waitFor();
}
try{
 const eventURL=base+'?event='+id+'&series='+tipmasWeatherSeriesId+(server?'&rehearsal=1':'&v=31');
 await page.goto(eventURL);
 await page.getByRole('heading',{name:'Day 2 · Riviera No. 6'}).waitFor();
 const image=page.locator('#event-art img');
 assert.match(await image.getAttribute('src'),/riviera-6\.webp\?v=3$/);
 assert.equal(await image.evaluate(async img=>{await img.decode();return img.naturalWidth;}),960);
 await page.getByLabel('Leaderboard name').fill('Riviera Preview');
 await page.getByRole('button',{name:'Play Riviera No. 6'}).click();
 await page.getByText('Ready. Pull back',{exact:false}).waitFor({timeout:20000});
 await page.getByText(/Championship tee · 199 yd · back left pin/).waitFor();
 await page.locator('#ball-ring').waitFor();
 assert.equal(await page.locator('#wind-text').textContent(),'5 mph');
 const ball=await page.locator('#ball-ring').boundingBox(),scene=await page.locator('#scene').boundingBox();
 assert.ok(ball.x>=scene.x&&ball.y>=scene.y&&ball.x+ball.width<=scene.x+scene.width&&ball.y+ball.height<=scene.y+scene.height);
 if(process.env.TIP_RIVIERA_SCREEN)await page.screenshot({path:process.env.TIP_RIVIERA_SCREEN});
 await shot('1',.90,-.03);
 const firstRanked=(await page.locator("#series-card").getByText(/^Tournament shot: .* · Recorded$/).innerText()).replace(/^Tournament shot: | · Recorded$/g,"");
 const beforeRight=await snap();
 await finish.click();
 await page.getByText('Bunker in your line · Putt around or carry it with a wedge',{exact:true}).waitFor();
 assert.equal(await page.locator('#club').inputValue(),'Putter');
 await page.locator('#club').selectOption('LW');
 assert.equal(await page.locator('#club').inputValue(),'LW');
 assert.equal(await snap(),beforeRight);
 await shot('2',.93,-.05);
 await finish.click();
 assert.equal(await page.locator('#lie').innerText(),'Bunker');
 assert.equal(await page.locator('#club').inputValue(),'SW');
 await shot('3',.94,-.09);
 assert.equal(await page.locator('#complete-detail').innerText(),'0.6 ft');
 const beforePutt=await snap();
 await finish.click();
 await page.getByText(/Play-out · Only your tee shot counts/).waitFor();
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
 assert.equal(await snap(),beforePutt);
 const board=await page.getByRole('link',{name:'View leaderboard'}).getAttribute('href');
 await page.getByRole('link',{name:'Continue to Day 3'}).click();
 await page.getByRole('heading',{name:'Day 3 · Merion East No. 13',exact:true}).waitFor();
 await page.goto(board);
 await page.getByRole('cell',{name:firstRanked,exact:true}).waitFor();
 await page.getByText(/3 attempts/).waitFor();
 assert.deepEqual(errors,[]);
 console.log('Riviera mobile tee and art, both green routes, playable sand lie, a real browser birdie, unchanged ranked tee score and Day 3 navigation verified.');
}finally{await browser.close();if(server)await new Promise(r=>server.close(r));}
