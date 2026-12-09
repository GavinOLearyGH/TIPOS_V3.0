import assert from 'node:assert/strict';
import {once} from 'node:events';
import {pathToFileURL} from 'node:url';
import {eventServer} from '../daily-challenge/events/server.mjs';
import {tipmasSeriesId,cypressActivityId,sawgrassActivityId} from '../daily-challenge/events/tipmas-pilot.mjs';

const pkg=process.env.TIP_PLAYWRIGHT_MODULE?pathToFileURL(process.env.TIP_PLAYWRIGHT_MODULE).href:'playwright';
const {chromium}=await import(pkg);
const server=process.env.TIP_PAGES_BASE?null:eventServer({serveFiles:true});
if(server){server.listen(0,'127.0.0.1');await once(server,'listening');}
const base=process.env.TIP_PAGES_BASE??'http://127.0.0.1:'+server.address().port+'/daily-challenge/events/';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader']});
const url=base+'series.html?series='+tipmasSeriesId+(server?'&rehearsal=1':'');
const errors=[];
try{
 const ctx=await browser.newContext({viewport:{width:360,height:760},isMobile:true,hasTouch:true});
 const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);
 await page.getByText('My TIPmas progress · 0 of 12').waitFor();
 const cypressCard=page.locator('.activity-card').filter({hasText:'Cypress Point No. 16'});
 const sawgrassCard=page.locator('.activity-card').filter({hasText:'TPC Sawgrass No. 17'});
 const play11=cypressCard.getByRole('link',{name:'Play Day 11',exact:true});
 const box=await page.locator('#featured-action').boundingBox();assert.ok(box.y+box.height<760);
 assert.equal(await sawgrassCard.getByRole('link',{name:'Play Day 12',exact:true}).isVisible(),true);
 for(const [card,day] of [[cypressCard,11],[sawgrassCard,12]]){
  assert.equal(await card.getByRole('link',{name:'Play Day '+day,exact:true}).textContent(),'Play');
  assert.equal(await card.getByRole('link',{name:'Day '+day+' leaderboard',exact:true}).textContent(),'Leaderboard');
 }
 assert.equal(await page.getByText('Locked',{exact:true}).count(),0);
 const dailyRecord=await page.evaluate(async()=>{
  const d=await import('../core/daily-client.mjs'),day=d.dayKey();
  const date=new Date(Date.parse(day+'T00:00:00Z')-86400000).toISOString().slice(0,10);
  const key=d.eighteenKey(date),value=JSON.stringify({status:'completed'});
  localStorage.setItem(key,value);
  return {day,key,value};
 });
 await play11.click();
 await page.locator('#conditions-details summary').click();
 await page.getByText('Walker Cup tee · 233 yd',{exact:true}).waitFor();
 await page.getByLabel('Leaderboard name').fill('TIPmas Two-Day Tester');
 await page.getByRole('button',{name:'Play Cypress Point No. 16'}).click();
 await page.getByText('Ready. Pull back',{exact:false}).waitFor({timeout:30000});
 assert.match(await page.locator('#hole-title').textContent(),/Pacific Carry/);
 if(process.env.TIP_CYPRESS_SCREEN){
  await page.locator('#flyover').click();await page.waitForTimeout(2300);
  await page.screenshot({path:process.env.TIP_CYPRESS_SCREEN});
  await page.getByRole('button',{name:'Back to shot',exact:true}).click();
 }
 async function swing(club){
  if(!(await page.evaluate(()=>Boolean(window.__tipClockInstalled)))){
   await page.clock.install({time:new Date()});
   await page.clock.pauseAt(new Date(Date.now()+500));
   await page.evaluate(()=>window.__tipClockInstalled=true);
  }
  await page.locator('#club').selectOption(club);
  await page.locator('#scene').focus();
  await page.keyboard.down('Space');
  await page.clock.runFor(1710);
  await page.keyboard.up('Space');
  await page.clock.resume();
  await page.getByText('REHEARSAL RESULT',{exact:true}).waitFor({timeout:45000});
 }
 await swing('3 Wood');
 const cypressShot=await page.evaluate(id=>{
  const rec=JSON.parse(localStorage.getItem('tip-events-pages-rehearsal:v1')).events[id];
  const shot=Object.values(Object.values(rec.shots)[0])[0];
  return {outcome:shot.outcome,mm:shot.mm,input:shot.session.shots[0]};
 },cypressActivityId);
 assert.equal(cypressShot.outcome,'in-play',JSON.stringify(cypressShot));
 // The user's reported state: Day 11 complete, Day 12 also featured.
 const atOne=await ctx.newPage();await atOne.goto(url);
 await atOne.getByText('My TIPmas progress · 1 of 12').waitFor();
 await atOne.locator('#featured-action').and(atOne.getByRole('link',{name:'Play Day 12',exact:true})).waitFor();
 const sawgrassAtOne=atOne.locator('.activity-card').filter({hasText:'TPC Sawgrass No. 17'});
 const cypressAtOne=atOne.locator('.activity-card').filter({hasText:'Cypress Point No. 16'});
 assert.equal(await sawgrassAtOne.getByRole('link',{name:'Play Day 12',exact:true}).isVisible(),true);
 assert.equal(await cypressAtOne.getByRole('link',{name:'Play Day 11 again',exact:true}).textContent(),'Play again');
 assert.equal(await cypressAtOne.getByRole('link',{name:'Day 11 leaderboard',exact:true}).isVisible(),true);
 const direct=await sawgrassAtOne.getByRole('link',{name:'Play Day 12',exact:true}).getAttribute('href');
 assert.ok(new URL(direct).pathname.endsWith('/events/play.html'));
 await atOne.close();
 await page.bringToFront();
 await page.getByRole('link',{name:'Continue to Day 12',exact:true}).click();
 await page.getByText('Playing as TIPmas Two-Day Tester',{exact:true}).waitFor();
 await page.getByRole('link',{name:'Play Sawgrass No. 17',exact:true}).click();
 await page.getByText('Ready. Pull back',{exact:false}).waitFor({timeout:30000});
 assert.match(await page.locator('#hole-title').textContent(),/Island Green/);
 await swing('8 Iron');
 const sawgrassShot=await page.evaluate(id=>{
  const rec=JSON.parse(localStorage.getItem('tip-events-pages-rehearsal:v1')).events[id];
  const shot=Object.values(Object.values(rec.shots)[0])[0];
  return {outcome:shot.outcome,mm:shot.mm,input:shot.session.shots[0]};
 },sawgrassActivityId);
 assert.equal(sawgrassShot.outcome,'in-play',JSON.stringify(sawgrassShot));
 await page.getByRole('link',{name:'View leaderboard',exact:true}).click();
 await page.getByRole('heading',{name:'Day 12 leaderboard',exact:true}).waitFor();
 await page.getByRole('cell',{name:'TIPmas Two-Day Tester',exact:true}).waitFor();
 await page.goto(url);
 await page.getByText('My TIPmas progress · 2 of 12').waitFor();
 assert.equal(await page.getByText(/Day (11|12) · Complete/).count(),2);
 const retry=sawgrassCard.getByRole('link',{name:'Play Day 12 again',exact:true});
 assert.equal(await retry.textContent(),'Play again');
 assert.equal(new URL(await retry.getAttribute('href')).searchParams.get('new'),'1');
 assert.equal(await cypressCard.getByRole('link',{name:'Play Day 11 again',exact:true}).textContent(),'Play again');
 await page.getByRole('link',{name:'Day 11 leaderboard',exact:true}).click();
 await page.getByRole('heading',{name:'Day 11 leaderboard',exact:true}).waitFor();
 await page.getByRole('cell',{name:'TIPmas Two-Day Tester',exact:true}).waitFor();
 const saved=await page.evaluate(async ({cypress,sawgrass,day,key,value})=>{
  const {streak}=await import('../core/daily-client.mjs');
  const recs=JSON.parse(localStorage.getItem('tip-events-pages-rehearsal:v1')).events;
  const entry=id=>Object.entries(recs[id].shots);
  return {streak:streak(day),dailyUnchanged:localStorage.getItem(key)===value,oneEach:[cypress,sawgrass].every(id=>entry(id).length===1&&Object.keys(entry(id)[0][1]).length===1),samePlayer:entry(cypress)[0][0]===entry(sawgrass)[0][0]};
 },{cypress:cypressActivityId,sawgrass:sawgrassActivityId,...dailyRecord});
 assert.deepEqual(saved,{streak:1,dailyUnchanged:true,oneEach:true,samePlayer:true});
 assert.deepEqual(errors,[]);
 console.log('Mobile Cypress 11 → Sawgrass 12 through real shots, same player name, separate boards, 2/12 and unchanged Springhaven streak verified.');
}finally{await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}
