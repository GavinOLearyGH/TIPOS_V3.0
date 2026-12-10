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
const {events}=makeTipmasWeatherPilot('test'),id=events[9].id;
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
async function recordedShot(key,club,power,heading=0,releaseTick=7620){
 const link=await page.evaluate(async ({id,key,club,power,heading,releaseTick})=>{
  const {playAction,shotURL}=await import('./client.mjs?v=41-calamity');
  await playAction(id,'shot',{attempt:key,shot:{hole:16,club,power,heading,position:0,releaseTick}});
  sessionStorage.setItem('tip-event-attempt:'+id,key);
  return shotURL(id).href;
 },{id,key:key.repeat(36),club,power,heading,releaseTick});
 await page.goto(link);
 await page.getByRole('heading',{name:'Your tee shot',exact:true}).waitFor();
}
try{
 await page.goto(base+'?event='+id+'&series='+tipmasWeatherSeriesId+(server?'&rehearsal=1':'&v=41'));
 await page.getByRole('heading',{name:'Day 10 · Royal Portrush No. 16',exact:true}).waitFor();
 const art=page.locator('#event-art img');
 assert.match(await art.getAttribute('src'),/royal-portrush-16\.webp\?v=2$/);
 assert.equal(await art.evaluate(async img=>{await img.decode();return img.naturalWidth;}),960);
 await page.getByLabel('Leaderboard name').fill('Calamity Preview');
 await page.getByRole('button',{name:'Play Royal Portrush No. 16'}).click();
 await page.getByText('Ready. Pull back',{exact:false}).waitFor({timeout:20000});
 const scripts=await page.evaluate(()=>performance.getEntriesByType('resource').map(r=>r.name));
 assert.ok(scripts.some(url=>url.includes('/royal-portrush-16.mjs?v=2')));
 assert.ok(scripts.some(url=>url.includes('/renderer.mjs?v=40-redan-view')));
 await page.getByText(/Open tee · 236 yd · center pin/).waitFor();
 await page.getByText('Favor left · Short right drops',{exact:true}).waitFor();
 const [ball,view]=await Promise.all([page.locator('#ball-ring').boundingBox(),scene.boundingBox()]);
 assert.ok(ball.y>=view.y&&ball.y+ball.height<=view.y+view.height);
 await redraw();
 const opening=await map();
 const face=page.getByRole('button',{name:'Face pin',exact:true});
 await face.click();
 await redraw();
 assert.equal(await map(),opening);
 await scene.focus();
 for(let i=0;i<8;i++)await page.keyboard.press('ArrowLeft');
 await redraw();
 assert.notEqual(await map(),opening);
 await face.click();
 await redraw();
 assert.equal(await map(),opening);
 await recordedShot('1','Driver',1,.22);
 await finish.click();
 assert.equal(await page.locator('#lie').innerText(),'Rough');
 await page.getByText('Chasm lie · Play out toward higher ground',{exact:true}).waitFor();
 await page.getByText('1 stroke',{exact:true}).waitFor();
 await recordedShot('2','Driver',.978,.008);
 await finish.click();
 assert.equal(await page.locator('#lie').innerText(),'Surround');
 await page.getByText('Locke’s Hollow · Use a lofted pitch',{exact:true}).waitFor();
 await recordedShot('3','Driver',.986,.083);
 assert.equal(await page.locator('#complete-detail').innerText(),'6.5 ft');
 const before=await snap();
 await finish.click();
 assert.equal(await page.locator('#club').inputValue(),'Putter');
 await page.clock.install({time:new Date()});
 await page.clock.pauseAt(new Date(Date.now()+300));
 await scene.focus();
 await page.keyboard.down('Space');
 await page.clock.runFor(430);
 await page.keyboard.up('Space');
 await page.clock.resume();
 await page.getByRole('heading',{name:'Birdie',exact:true}).waitFor({timeout:14000});
 await page.getByText('2 strokes · Not ranked',{exact:true}).waitFor();
 await page.getByText('TIPmas tee shot: 6.5 ft · Unchanged',{exact:true}).waitFor();
 assert.equal(await snap(),before);
 const board=await page.getByRole('link',{name:'View leaderboard'}).getAttribute('href');
 await page.getByRole('link',{name:'Continue to Day 11'}).click();
 await page.getByRole('heading',{name:'Day 11 · Cypress Point No. 16',exact:true}).waitFor();
 await page.goto(board);
 await page.getByRole('cell',{name:'6.5 ft',exact:true}).waitFor();
 await page.getByText(/3 attempts/).waitFor();
 assert.deepEqual(errors,[]);
 console.log('Calamity Corner phone view, no-penalty chasm, Locke’s Hollow, personal birdie, ranked tee shot, and Day 11 verified.');
}finally{await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}
