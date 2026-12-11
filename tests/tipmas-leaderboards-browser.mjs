import assert from 'node:assert/strict';
import {once} from 'node:events';
import {pathToFileURL} from 'node:url';
import {eventServer} from '../daily-challenge/events/server.mjs';
import {tipmasSeriesId,pebbleActivityId,rivieraActivityId,merionActivityId,sandbeltActivityId,postageStampActivityId,coliseumActivityId,goldenBellActivityId,dellActivityId,redanActivityId,portrushActivityId,cypressActivityId,sawgrassActivityId} from '../daily-challenge/events/tipmas-pilot.mjs';

const pkg=process.env.TIP_PLAYWRIGHT_MODULE?pathToFileURL(process.env.TIP_PLAYWRIGHT_MODULE).href:'playwright';
const {chromium}=await import(pkg);
const server=process.env.TIP_PAGES_BASE?null:eventServer({serveFiles:true});
if(server){server.listen(0,'127.0.0.1');await once(server,'listening');}
const base=process.env.TIP_PAGES_BASE??'http://127.0.0.1:'+server.address().port+'/daily-challenge/events/';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
const seriesURL=base+'series.html?series='+tipmasSeriesId+(server?'&rehearsal=1':'&v=25');
const courseNames=['Pebble Beach No. 7','Riviera No. 6','Merion East No. 13','Royal Melbourne West No. 5','Royal Troon No. 8','TPC Scottsdale No. 16','Augusta National No. 12','Lahinch No. 5','North Berwick No. 15','Royal Portrush No. 16','Cypress Point No. 16','TPC Sawgrass No. 17'];
const errors=[];
try{
 const ctx=await browser.newContext({viewport:{width:320,height:568},isMobile:true,hasTouch:true});
 const page=await ctx.newPage();
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(seriesURL);
 await page.getByText('My TIPmas progress · 0 of 12').waitFor();
 const state=await page.evaluate(async ({portrush,cypress})=>{
  const {playAction}=await import('./client.mjs?v=48-tipmas-standings');
  const {aceKey,dayKey}=await import('../core/daily-client.mjs');
  const submit=async (event,attempt,hole,club,power)=>playAction(event,'shot',{
   attempt:attempt.repeat(36),shot:{hole,club,power,heading:0,position:0,releaseTick:0}
  });
  await playAction(portrush,'join',{name:'Gav'});
  const first=(await submit(portrush,'a',16,'Driver',1)).result.mm;
  await submit(portrush,'b',16,'Driver',.88);
  await playAction(cypress,'join',{name:'Cypress Tester'});
  await submit(cypress,'c',16,'3 Wood',1);
  const dailyKey=aceKey(dayKey()),dailyValue=JSON.stringify({
   status:'completed',outcome:'in-play',name:'Springhaven Tester',mm:883.92,ace:false,device:'mobile',hole:6
  });
  localStorage.setItem(dailyKey,dailyValue);
  return {first,dailyKey,dailyValue,rehearsal:localStorage.getItem('tip-events-pages-rehearsal:v1')};
 },{portrush:portrushActivityId,cypress:cypressActivityId});
 await page.getByRole('link',{name:'Day 10 leaderboard',exact:true}).click();
 const nav=page.getByRole('navigation',{name:'Choose TIPmas day'});
 async function verifyBoard(i){
  await page.getByRole('heading',{name:courseNames[i],exact:true}).waitFor();
  await nav.waitFor();
  assert.equal(await nav.locator('[aria-current=page]').innerText(),'Day '+(i+1));
  assert.equal(new URL(page.url()).searchParams.get('event'),[pebbleActivityId,rivieraActivityId,merionActivityId,sandbeltActivityId,postageStampActivityId,coliseumActivityId,goldenBellActivityId,dellActivityId,redanActivityId,portrushActivityId,cypressActivityId,sawgrassActivityId][i]);
 }
 await verifyBoard(9);
 await page.getByRole('heading',{name:'TIPmas Leaderboard',exact:true}).waitFor();
 assert.deepEqual(await page.getByRole('columnheader').allTextContents(),['Rank','Player','Tournament Shot','Personal Best']);
 assert.equal(await page.locator('#activity-hero').isVisible(),false);
 assert.equal(await page.locator('#refresh').isVisible(),false);
 assert.equal(await page.getByRole('row').count(),2);
 await page.getByText('First tee shot per player · 2 attempts · Saved in this browser',{exact:true}).waitFor();
 assert.equal(await page.locator('#leaders td:nth-last-child(2)').innerText(),(state.first/304.8).toFixed(1)+' ft');
 assert.equal(await page.locator('.device-badge').count(),0,'do not infer a TIPmas device');
 assert.equal(await page.locator('#leaders td:last-child').evaluate(e=>getComputedStyle(e).textAlign),'right');
 const metrics=async locator=>locator.evaluate(el=>{const s=getComputedStyle(el);return [s.fontSize,s.padding,s.borderBottomStyle]});
 const tableMetrics=await metrics(page.locator('#leaders td:last-child'));
 const tabs=await nav.getByRole('link').all();
 assert.equal(tabs.length,12);
 const yPositions=await Promise.all(tabs.map(async tab=>(await tab.boundingBox()).y));
 assert.equal(new Set(yPositions).size,1,'keep the day selector to one scrollable row at 320px');
 const inside=await page.locator('#leaders tr').boundingBox();
 assert.ok(inside.y+inside.height<495,'scores should appear above the fold');
 for(const tab of await nav.getByRole('link').all())assert.ok((await tab.boundingBox()).height>=44);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),320);
 if(process.env.TIP_BOARD_SCREEN)await page.screenshot({path:process.env.TIP_BOARD_SCREEN});
 await nav.getByRole('link',{name:/^Day 1 ·/}).click();
 await verifyBoard(0);
 await page.getByText('No ranked shots yet.',{exact:true}).waitFor();
 await nav.getByRole('link',{name:/^Day 2 ·/}).click();
 await verifyBoard(1);
 await page.getByText('No ranked shots yet.',{exact:true}).waitFor();
 await nav.getByRole('link',{name:/^Day 3 ·/}).click();
 await verifyBoard(2);
 await page.getByText('No ranked shots yet.',{exact:true}).waitFor();
 await nav.getByRole('link',{name:/^Day 4 ·/}).click();
 await verifyBoard(3);
 await page.getByText('No ranked shots yet.',{exact:true}).waitFor();
 await nav.getByRole('link',{name:/^Day 5 ·/}).click();
 await verifyBoard(4);
 await page.getByText('No ranked shots yet.',{exact:true}).waitFor();
 await nav.getByRole('link',{name:/^Day 6 ·/}).click();
 await verifyBoard(5);
 await page.getByText('No ranked shots yet.',{exact:true}).waitFor();
 await nav.getByRole('link',{name:/^Day 7 ·/}).click();
 await verifyBoard(6);
 await page.getByText('No ranked shots yet.',{exact:true}).waitFor();
 await nav.getByRole('link',{name:/^Day 8 ·/}).click();
 await verifyBoard(7);
 await page.getByText('No ranked shots yet.',{exact:true}).waitFor();
 await nav.getByRole('link',{name:/^Day 9 ·/}).click();
 await verifyBoard(8);
 await page.getByText('No ranked shots yet.',{exact:true}).waitFor();
 await nav.getByRole('link',{name:/^Day 11/}).click();
 await verifyBoard(10);
 await page.getByRole('cell',{name:'Cypress Tester',exact:true}).waitFor();
 assert.equal(await page.getByRole('cell',{name:'Gav',exact:true}).count(),0);
 await nav.getByRole('link',{name:/^Day 12/}).click();
 await verifyBoard(11);
 const autoScrolled=await nav.evaluate(el=>el.scrollLeft>0);
 assert.equal(autoScrolled,true,'Day 12 should scroll into view on arrival');
 await page.getByText('No ranked shots yet.',{exact:true}).waitFor();
 await page.goBack();
 await verifyBoard(10);
 await page.goto(base+'?event='+portrushActivityId+'&view=board');
 await verifyBoard(9);
 await page.getByRole('link',{name:'Back to event activities',exact:true}).click();
 await page.getByText('My TIPmas progress · 2 of 12').waitFor();
 assert.equal(await page.evaluate(()=>localStorage.getItem('tip-events-pages-rehearsal:v1')),state.rehearsal);

 const home=new URL('../?theme=springhaven&v=16#leaderboards',base);
 await page.goto(home.href);
 await page.locator('#board-rows .device-badge[data-device=mobile]').waitFor({timeout:25000});
 assert.deepEqual(await page.locator('#leaderboards [scope=col]').allTextContents(),['Rank','Player','Result']);
 assert.equal(await page.locator('#board-rows td:last-child').innerText(),'2.9 ft');
 assert.deepEqual(await metrics(page.locator('#board-rows td:last-child')),tableMetrics);
 await page.locator('#tab-eighteen').click();
 assert.deepEqual((await page.locator('#leaderboards [scope=col]').allTextContents()).slice(0,3),['Rank','Player','Strokes']);
 assert.equal(await page.evaluate(key=>localStorage.getItem(key),state.dailyKey),state.dailyValue);
 assert.deepEqual(errors,[]);
 console.log('320 px shared leaderboard styles, legacy links, day selection and browser Back, separate first-shot scores and existing Springhaven data verified.');
}finally{await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}
