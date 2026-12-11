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
const {events}=makeTipmasWeatherPilot('test'),id=events[7].id;
const ctx=await browser.newContext({viewport:{width:375,height:790},isMobile:true,hasTouch:true,ignoreHTTPSErrors:!server});
const page=await ctx.newPage(),errors=[];
page.on('pageerror',e=>errors.push(e.message));
const snap=()=>page.evaluate(()=>localStorage.getItem('tip-events-pages-rehearsal:v1'));
const finish=page.getByRole('button',{name:'Play out the hole',exact:true});
const scene=page.locator('#scene');
const redraw=()=>page.evaluate(()=>new Promise(resolve=>{
 let frames=0;
 const tick=()=>++frames>=8?resolve():requestAnimationFrame(tick);
 requestAnimationFrame(tick);
}));
const map=()=>page.locator('#map').evaluate(canvas=>canvas.toDataURL());
async function recordedShot(key,club,power,heading=0){
 const link=await page.evaluate(async ({id,key,club,power,heading})=>{
  const {playAction,shotURL}=await import('./client.mjs?v=45-tipmas-first');
  await playAction(id,'shot',{attempt:key,shot:{hole:5,club,power,heading,position:0,releaseTick:0}});
  sessionStorage.setItem('tip-event-attempt:'+id,key);
  return shotURL(id).href;
 },{id,key:key.repeat(36),club,power,heading});
 await page.goto(link);
 await page.getByRole('heading',{name:'Your tee shot',exact:true}).waitFor();
}
try{
 await page.goto(base+'?event='+id+'&series='+tipmasWeatherSeriesId+(server?'&rehearsal=1':'&v=38'));
 await page.getByRole('heading',{name:'Day 8 · Lahinch No. 5',exact:true}).waitFor();
 const art=page.locator('#event-art img');
 assert.match(await art.getAttribute('src'),/lahinch-5\.webp\?v=2$/);
 assert.equal(await art.evaluate(async img=>{await img.decode();return img.naturalWidth;}),960);
 await page.getByLabel('Leaderboard name').fill('Dell Preview');
 await page.getByRole('button',{name:'Play Lahinch No. 5'}).click();
 await page.getByText('Ready. Pull back',{exact:false}).waitFor({timeout:20000});
 await page.getByText(/Blue tee · 154 yd · center pin/).waitFor();
 await page.getByText('Aim over the white stone',{exact:true}).waitFor();
 const stone=page.locator('#aim-ring.stone-cue');
 await stone.waitFor();
 const stoneBox=await stone.boundingBox(),sceneBox=await scene.boundingBox();
 assert.ok(Math.abs(stoneBox.x+stoneBox.width/2-sceneBox.x-sceneBox.width/2)<3);
 const face=page.getByRole('button',{name:'Face stone',exact:true});
 await redraw();
 const opening=await map();
 await face.click();
 await redraw();
 assert.equal(await map(),opening);
 await scene.focus();
 for(let i=0;i<50;i++)await page.keyboard.press('ArrowLeft');
 await redraw();
 assert.notEqual(await map(),opening);
 await stone.waitFor({state:'hidden'});
 await face.click();
 await stone.waitFor();
 await redraw();
 assert.equal(await map(),opening);

 await recordedShot('1','9 Iron',1);
 const firstRanked=(await page.locator("#series-card").getByText(/^Tournament shot: .* · Recorded$/).innerText()).replace(/^Tournament shot: | · Recorded$/g,"");
 await finish.click();
 assert.equal(await page.locator('#lie').innerText(),'Rough');
 await page.getByRole('button',{name:'Face pin',exact:true}).waitFor();
 await recordedShot('2','7 Iron',1);
 assert.equal(await page.locator('#complete-detail').innerText(),'4.8 ft');
 const before=await snap();
 await finish.click();
 assert.equal(await page.locator('#club').inputValue(),'Putter');
 await page.clock.install({time:new Date()});
 await page.clock.pauseAt(new Date(Date.now()+300));
 await scene.focus();
 await page.keyboard.down('Space');
 await page.clock.runFor(540);
 await page.keyboard.up('Space');
 await page.clock.resume();
 await page.getByRole('heading',{name:'Birdie',exact:true}).waitFor({timeout:14000});
 await page.getByText('2 strokes · Not ranked',{exact:true}).waitFor();
 await page.getByText('Tournament shot: '+firstRanked+' · Unchanged',{exact:true}).waitFor();
 await page.getByText('Personal best: 4.8 ft',{exact:true}).waitFor();
 assert.equal(await snap(),before);
 const board=await page.getByRole('link',{name:'View leaderboard'}).getAttribute('href');
 await page.getByRole('link',{name:'Continue to Day 9'}).click();
 await page.getByRole('heading',{name:'Day 9 · North Berwick No. 15',exact:true}).waitFor();
 await page.goto(board);
 await page.getByRole('cell',{name:firstRanked,exact:true}).waitFor();
 await page.getByText(/2 attempts/).waitFor();
 assert.deepEqual(errors,[]);
 console.log('The Dell phone start, white stone aim, short lie, personal birdie, original ranking, next day and updated art verified.');
}finally{await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}
