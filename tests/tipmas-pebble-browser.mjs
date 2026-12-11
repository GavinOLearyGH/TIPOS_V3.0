import assert from 'node:assert/strict';
import {once} from 'node:events';
import {pathToFileURL} from 'node:url';
import {eventServer} from '../daily-challenge/events/server.mjs';
import {makeTipmasWeatherPilot,tipmasWeatherSeriesId} from '../daily-challenge/events/tipmas-pilot.mjs';

const {chromium}=await import(process.env.TIP_PLAYWRIGHT_MODULE?pathToFileURL(process.env.TIP_PLAYWRIGHT_MODULE).href:'playwright');
const server=process.env.TIP_PAGES_BASE?null:eventServer({serveFiles:true});
if(server){server.listen(0,'127.0.0.1');await once(server,'listening');}
const base=process.env.TIP_PAGES_BASE??'http://127.0.0.1:'+server.address().port+'/daily-challenge/events/';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,
 proxy:!server&&process.env.TIP_TEST_PROXY?{server:process.env.TIP_TEST_PROXY}:undefined,args:['--no-sandbox','--enable-unsafe-swiftshader']});
const {events}=makeTipmasWeatherPilot('test'),first=events[0].id;
const ctx=await browser.newContext({viewport:{width:390,height:780},isMobile:true,hasTouch:true,ignoreHTTPSErrors:!server});
const page=await ctx.newPage(),errors=[];
page.on('pageerror',err=>errors.push(err.message));
const finish=page.getByRole('button',{name:'Play out the hole'});
const savedState=()=>page.evaluate(()=>localStorage.getItem('tip-events-pages-rehearsal:v1'));
async function recordedShot(attempt,power,heading){
 const {url,outcome}=await page.evaluate(async ({id,attempt,power,heading})=>{
  const {playAction,shotURL}=await import('./client.mjs?v=45-tipmas-first');
  await playAction(id,'join',{name:'Pebble Preview'});
  const {result}=await playAction(id,'shot',{attempt,shot:{hole:7,club:'PW',power,heading,position:0,releaseTick:0}});
  sessionStorage.setItem('tip-event-attempt:'+id,attempt);
  return {url:shotURL(id).href,outcome:result.ace?'ace':result.outcome};
 },{id:first,attempt,power,heading});
 await page.goto(url);
 return outcome;
}
try{
 await page.goto(base+'series.html?series='+tipmasWeatherSeriesId+(server?'&rehearsal=1':'&v=29'));
 await page.locator('#featured-action').click();
 await page.getByRole('heading',{name:'Day 1 · Pebble Beach No. 7'}).waitFor();
 const art=page.locator('#event-art img');
 assert.match(await art.getAttribute('src'),/pebble-beach-7\.webp\?v=2$/);
 assert.equal(await page.locator('#event-hole-art img').count(),0);
 assert.equal(await page.locator('img[src*="tipmas-cover"]').count(),0);
 assert.equal(await art.evaluate(async img=>{await img.decode();return img.naturalWidth;}),960);
 await page.locator('#conditions-details summary').click();
 await page.getByText('6 mph quartering headwind from the right',{exact:true}).waitFor();
 assert.equal(await recordedShot('1'.repeat(36),.93,.05),'in-play');
 await page.getByText('REHEARSAL RESULT',{exact:true}).waitFor();
 const firstRanked=(await page.locator("#series-card").getByText(/^Tournament shot: .* · Recorded$/).innerText()).replace(/^Tournament shot: | · Recorded$/g,"");
 assert.equal(await page.locator('#complete-detail').innerText(),'2.0 ft');
 await page.getByRole('link',{name:'Continue to Day 2'}).waitFor();
 const before=await savedState();
 await finish.click();
 await page.getByText(/Play-out · Only your tee shot counts/).waitFor();
 await page.getByText('1 stroke',{exact:true}).waitFor();
 assert.equal(await page.locator('#lie').innerText(),'Green');
 assert.equal(await page.locator('#club').inputValue(),'Putter');
 await page.clock.install({time:new Date()});
 await page.clock.pauseAt(new Date(Date.now()+300));
 await page.locator('#scene').focus();
 await page.keyboard.down('Space');
 await page.clock.runFor(399);
 await page.keyboard.up('Space');
 await page.clock.resume();
 await page.getByText('PERSONAL PLAY-OUT',{exact:true}).waitFor({timeout:14000});
 await page.getByRole('heading',{name:'Birdie',exact:true}).waitFor();
 await page.getByText('2 strokes · Not ranked',{exact:true}).waitFor();
 await page.getByText('Tournament shot: '+firstRanked+' · Unchanged',{exact:true}).waitFor();
 await page.getByText('Personal best: 2.0 ft',{exact:true}).waitFor();
 assert.equal(await savedState(),before);
 assert.equal(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('tip-event-pending:')).length),0);
 const boardURL=await page.getByRole('link',{name:'View leaderboard'}).getAttribute('href');
 await page.getByRole('link',{name:'Continue to Day 2'}).click();
 await page.getByRole('heading',{name:'Day 2 · Riviera No. 6'}).waitFor();
 assert.equal(await page.locator('img[src*="tipmas-cover"]').count(),0);
 await page.goto(boardURL);
 await page.getByRole('cell',{name:firstRanked,exact:true}).waitFor();
 assert.equal(await page.locator('img[src*="tipmas-cover"]').count(),0);
 assert.equal(await recordedShot('2'.repeat(36),.932,.045),'ace');
 await page.getByRole('heading',{name:'Hole in one!',exact:true}).waitFor();
 assert.equal(await finish.isVisible(),false);
 assert.deepEqual(errors,[]);
 console.log('Mobile Day 1 and Day 2 covers removed, revised art/wind loaded, actual putt for birdie, tee score unchanged, Day 2 navigation and ace gate verified.');
}finally{await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}
