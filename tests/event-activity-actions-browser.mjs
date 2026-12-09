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
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader']});
const url=base+'series.html?series='+tipmasSeriesId+(server?'&rehearsal=1':'&v=25');
try{
 const context=await browser.newContext({viewport:{width:320,height:568},isMobile:true,hasTouch:true});
 const page=await context.newPage();
 await page.goto(url);
 const card=day=>page.locator('.activity-card').filter({hasText:{1:'Pebble Beach No. 7',2:'Riviera No. 6',3:'Merion East No. 13',4:'Royal Melbourne West No. 5',5:'Royal Troon No. 8',6:'TPC Scottsdale No. 16',7:'Augusta National No. 12',8:'Lahinch No. 5',9:'North Berwick No. 15',10:'Royal Portrush No. 16',11:'Cypress Point No. 16',12:'TPC Sawgrass No. 17'}[day]});
 const primary=day=>card(day).locator('.activity-actions .primary');
 const board=day=>card(day).getByRole('link',{name:'Day '+day+' leaderboard',exact:true});
 await board(12).waitFor();
 for(const day of [1,2,3,4,5,6,7,8,9,10,11,12]){
  assert.equal(await primary(day).textContent(),'Play');
  assert.equal(await board(day).textContent(),'Leaderboard');
  const box=await primary(day).boundingBox();
  assert.ok(box.height>=44);
  assert.ok(box.x>=0&&box.x+box.width<=320);
 }
 await page.evaluate(async id=>{
  const {playAction}=await import('./client.mjs');
  await playAction(id,'join',{name:'Action Card Tester'});
  const attempt='8'.repeat(36),session=(await playAction(id,'start',{attempt})).session;
  await playAction(id,'shot',{attempt,shot:{hole:session.hole,club:'3 Wood',power:1,heading:0,position:0,releaseTick:0}});
 },cypressActivityId);
 await page.reload();
 await page.getByText('My TIPmas progress · 1 of 12').waitFor();
 await page.locator('#featured-action').and(page.getByRole('link',{name:'Play Day 1',exact:true})).waitFor();
 assert.equal(await primary(1).textContent(),'Play');
 assert.equal(await board(1).isVisible(),true);
 assert.equal(new URL(await primary(1).getAttribute('href')).searchParams.get('event'),pebbleActivityId);
 assert.equal(await primary(2).textContent(),'Play');
 assert.equal(await board(2).isVisible(),true);
 assert.equal(new URL(await primary(2).getAttribute('href')).searchParams.get('event'),rivieraActivityId);
 assert.equal(await primary(3).textContent(),'Play');
 assert.equal(await board(3).isVisible(),true);
 assert.equal(new URL(await primary(3).getAttribute('href')).searchParams.get('event'),merionActivityId);
 assert.equal(await primary(4).textContent(),'Play');
 assert.equal(await board(4).isVisible(),true);
 assert.equal(new URL(await primary(4).getAttribute('href')).searchParams.get('event'),sandbeltActivityId);
 assert.equal(await primary(5).textContent(),'Play');
 assert.equal(await board(5).isVisible(),true);
 assert.equal(new URL(await primary(5).getAttribute('href')).searchParams.get('event'),postageStampActivityId);
 assert.equal(await primary(6).textContent(),'Play');
 assert.equal(await board(6).isVisible(),true);
 assert.equal(new URL(await primary(6).getAttribute('href')).searchParams.get('event'),coliseumActivityId);
 assert.equal(await primary(7).textContent(),'Play');
 assert.equal(await board(7).isVisible(),true);
 assert.equal(new URL(await primary(7).getAttribute('href')).searchParams.get('event'),goldenBellActivityId);
 assert.equal(await primary(8).textContent(),'Play');
 assert.equal(await board(8).isVisible(),true);
 assert.equal(new URL(await primary(8).getAttribute('href')).searchParams.get('event'),dellActivityId);
 assert.equal(await primary(9).textContent(),'Play');
 assert.equal(await board(9).isVisible(),true);
 assert.equal(await primary(10).textContent(),'Play');
 assert.equal(new URL(await primary(10).getAttribute('href')).searchParams.get('event'),portrushActivityId);
 assert.equal(await board(10).isVisible(),true);
 assert.equal(new URL(await primary(9).getAttribute('href')).searchParams.get('event'),redanActivityId);
 assert.equal(await primary(12).textContent(),'Play');
 assert.equal(await board(12).isVisible(),true);
 assert.equal(await primary(11).textContent(),'Play again');
 assert.equal(new URL(await primary(11).getAttribute('href')).searchParams.get('new'),'1');
 assert.equal(new URL(await primary(12).getAttribute('href')).searchParams.get('event'),sawgrassActivityId);
 await page.evaluate(id=>{
  // In this isolated browser, simulate a one-attempt organizer activity.
  const data=JSON.parse(localStorage.getItem('tip-events-pages-rehearsal:v1'));
  data.events[id].event.maxAttempts=1;
  localStorage.setItem('tip-events-pages-rehearsal:v1',JSON.stringify(data));
 },cypressActivityId);
 await page.reload();await board(11).waitFor();
 assert.equal(await primary(11).count(),0);
 assert.equal(await board(11).isVisible(),true);
 await page.goto(url+'&view=board');await board(12).waitFor();
 assert.equal(await page.locator('.activity-actions .primary').count(),0);
 console.log('Small mobile cards: Play on all twelve open days, including featured Day 1; Play again after a shot; leaderboard only at the attempt cap and in clubhouse view.');
}finally{await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}
