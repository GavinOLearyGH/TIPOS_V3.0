import assert from 'node:assert/strict';
import {once} from 'node:events';
import {pathToFileURL} from 'node:url';
import {eventServer} from '../daily-challenge/events/server.mjs';
import {tipmasSeriesId,dellActivityId,redanActivityId,portrushActivityId,cypressActivityId,sawgrassActivityId} from '../daily-challenge/events/tipmas-pilot.mjs';

const pkg=process.env.TIP_PLAYWRIGHT_MODULE?pathToFileURL(process.env.TIP_PLAYWRIGHT_MODULE).href:'playwright';
const {chromium}=await import(pkg);
const server=process.env.TIP_PAGES_BASE?null:eventServer({serveFiles:true});
if(server){server.listen(0,'127.0.0.1');await once(server,'listening');}
const base=process.env.TIP_PAGES_BASE??'http://127.0.0.1:'+server.address().port+'/daily-challenge/events/';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader']});
const url=base+'series.html?series='+tipmasSeriesId+(server?'&rehearsal=1':'&v=18');
const errors=[];
try{
 const ctx=await browser.newContext({viewport:{width:360,height:760},isMobile:true,hasTouch:true});
 const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);
 await page.getByText('My TIPmas progress · 0 of 12').waitFor();
 const dellCard=page.locator('.activity-card').filter({hasText:'Lahinch No. 5'});
 const redanCard=page.locator('.activity-card').filter({hasText:'North Berwick No. 15'});
 const portrushCard=page.locator('.activity-card').filter({hasText:'Royal Portrush No. 16'});
 const cypressCard=page.locator('.activity-card').filter({hasText:'Cypress Point No. 16'});
 const sawgrassCard=page.locator('.activity-card').filter({hasText:'TPC Sawgrass No. 17'});
 const play8=dellCard.getByRole('link',{name:'Play Day 8',exact:true});
 const box=await page.locator('#featured-action').boundingBox();assert.ok(box.y+box.height<760);
 assert.equal(await sawgrassCard.getByRole('link',{name:'Play Day 12',exact:true}).isVisible(),true);
 for(const [card,day] of [[dellCard,8],[redanCard,9],[portrushCard,10],[cypressCard,11],[sawgrassCard,12]]){
  assert.equal(await card.getByRole('link',{name:'Play Day '+day,exact:true}).textContent(),'Play');
  assert.equal(await card.getByRole('link',{name:'Day '+day+' leaderboard',exact:true}).textContent(),'Leaderboard');
 }
 assert.equal(await page.getByText('Locked',{exact:true}).count(),0);
 const dailyRecord=await page.evaluate(async()=>{
  const d=await import('../core/daily-client.mjs'),day=d.dayKey();
  const date=new Date(Date.parse(day+'T00:00:00Z')-86400000).toISOString().slice(0,10);
  const key=d.eighteenKey(date),value=JSON.stringify({status:'completed'});
  localStorage.setItem(key,value);
  sessionStorage.setItem('irish-par-theme-choice','springhaven');
  return {day,key,value};
 });
 async function assertTheme(){
  assert.equal(await page.locator('html').getAttribute('data-event-theme'),'tipmas');
  assert.equal(await page.locator('meta[name="theme-color"]').getAttribute('content'),'#152746');
  assert.equal(await page.locator('header').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(21, 39, 70)');
  assert.equal(await page.locator('.hud-status').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(21, 39, 70, 0.93)');
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('irish-par-theme-choice')),'springhaven');
 }
 async function swing(club,aimRight=0){
  if(!(await page.evaluate(()=>Boolean(window.__tipClockInstalled)))){
   await page.clock.install({time:new Date()});
   await page.clock.pauseAt(new Date(Date.now()+500));
   await page.evaluate(()=>window.__tipClockInstalled=true);
  }
  await page.locator('#club').selectOption(club);
  await page.locator('#scene').focus();
  for(let i=0;i<aimRight;i++)await page.keyboard.press('ArrowRight');
  await page.keyboard.down('Space');
  await page.clock.runFor(1710);
  await page.keyboard.up('Space');
  await page.clock.resume();
  await page.getByText('REHEARSAL RESULT',{exact:true}).waitFor({timeout:45000});
 }
 await dellCard.locator('img').scrollIntoViewIfNeeded();
 await page.waitForFunction(()=>[...document.querySelectorAll('#activities img')].some(img=>img.src.endsWith('/lahinch-5.webp')&&img.naturalWidth>0));
 await play8.click();
 await page.locator('#conditions-details summary').click();
 await page.getByText('Blue tee · 154 yd',{exact:true}).waitFor();
 await page.getByLabel('Leaderboard name').fill('TIPmas Five-Day Tester');
 await page.getByRole('button',{name:'Play Lahinch No. 5'}).click();
 await page.getByText('Ready. Pull back',{exact:false}).waitFor({timeout:30000});
 await page.getByText('Aim over the white stone',{exact:true}).waitFor();
 assert.match(await page.locator('#hole-title').textContent(),/The Dell/);
 await assertTheme();
 if(process.env.TIP_DELL_SCREEN)await page.screenshot({path:process.env.TIP_DELL_SCREEN});
 await swing('7 Iron');
 await page.getByRole('link',{name:'Continue to Day 9',exact:true}).click();
 await page.getByText('Playing as TIPmas Five-Day Tester',{exact:true}).waitFor();
 await page.locator('#conditions-details summary').click();
 await page.getByText('Medal tee · 189 yd',{exact:true}).waitFor();
 await page.getByText('Back left',{exact:true}).waitFor();
 await page.getByRole('link',{name:'Play North Berwick No. 15'}).click();
 await page.getByText('Ready. Pull back',{exact:false}).waitFor({timeout:30000});
 assert.match(await page.locator('#hole-title').textContent(),/Redan/);
 await assertTheme();
 if(process.env.TIP_REDAN_SCREEN)await page.screenshot({path:process.env.TIP_REDAN_SCREEN});
 await swing('4 Iron',14);
 await page.getByRole('link',{name:'Continue to Day 10',exact:true}).click();
 await page.getByText('Playing as TIPmas Five-Day Tester',{exact:true}).waitFor();
 await page.locator('#conditions-details summary').click();
 await page.getByText('Open tee · 236 yd',{exact:true}).waitFor();
 await page.getByRole('link',{name:'Play Royal Portrush No. 16'}).click();
 await page.getByText('Ready. Pull back',{exact:false}).waitFor({timeout:30000});
 assert.match(await page.locator('#hole-title').textContent(),/Calamity Corner/);
 await assertTheme();
 if(process.env.TIP_PORTRUSH_SCREEN)await page.screenshot({path:process.env.TIP_PORTRUSH_SCREEN});
 await swing('Driver');
 const resultColor=await page.locator('#complete').evaluate(el=>getComputedStyle(el).backgroundColor);
 assert.equal(resultColor,'rgb(255, 255, 255)');
 await page.getByRole('link',{name:'Continue to Day 11',exact:true}).click();
 await page.getByText('Playing as TIPmas Five-Day Tester',{exact:true}).waitFor();
 await page.locator('#conditions-details summary').click();
 await page.getByText('Walker Cup tee · 233 yd',{exact:true}).waitFor();
 await page.getByRole('link',{name:'Play Cypress Point No. 16'}).click();
 await page.getByText('Ready. Pull back',{exact:false}).waitFor({timeout:30000});
 assert.match(await page.locator('#hole-title').textContent(),/Pacific Carry/);
 await assertTheme();
 await swing('3 Wood');
 const cypressShot=await page.evaluate(id=>{
  const rec=JSON.parse(localStorage.getItem('tip-events-pages-rehearsal:v1')).events[id];
  const shot=Object.values(Object.values(rec.shots)[0])[0];
  return {outcome:shot.outcome,mm:shot.mm,input:shot.session.shots[0]};
 },cypressActivityId);
 assert.equal(cypressShot.outcome,'in-play',JSON.stringify(cypressShot));
 // Day 12 remains playable on its card when it also becomes featured.
 const atOne=await ctx.newPage();await atOne.goto(url);
 await atOne.getByText('My TIPmas progress · 4 of 12').waitFor();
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
 await page.getByText('Playing as TIPmas Five-Day Tester',{exact:true}).waitFor();
 await page.getByRole('link',{name:'Play Sawgrass No. 17',exact:true}).click();
 await page.getByText('Ready. Pull back',{exact:false}).waitFor({timeout:30000});
 assert.match(await page.locator('#hole-title').textContent(),/Island Green/);
 await assertTheme();
 await swing('8 Iron');
 const sawgrassShot=await page.evaluate(id=>{
  const rec=JSON.parse(localStorage.getItem('tip-events-pages-rehearsal:v1')).events[id];
  const shot=Object.values(Object.values(rec.shots)[0])[0];
  return {outcome:shot.outcome,mm:shot.mm,input:shot.session.shots[0]};
 },sawgrassActivityId);
 assert.equal(sawgrassShot.outcome,'in-play',JSON.stringify(sawgrassShot));
 await page.getByRole('link',{name:'View leaderboard',exact:true}).click();
 await page.getByRole('heading',{name:'TPC Sawgrass No. 17',exact:true}).waitFor();
 await page.getByRole('cell',{name:'TIPmas Five-Day Tester',exact:true}).waitFor();
 await page.goto(url);
 await page.getByText('My TIPmas progress · 5 of 12').waitFor();
 assert.equal(await page.getByText(/Day (8|9|10|11|12) · Complete/).count(),5);
 const retry=sawgrassCard.getByRole('link',{name:'Play Day 12 again',exact:true});
 assert.equal(await retry.textContent(),'Play again');
 assert.equal(new URL(await retry.getAttribute('href')).searchParams.get('new'),'1');
 assert.equal(await cypressCard.getByRole('link',{name:'Play Day 11 again',exact:true}).textContent(),'Play again');
 await page.getByRole('link',{name:'Day 11 leaderboard',exact:true}).click();
 await page.getByRole('heading',{name:'Cypress Point No. 16',exact:true}).waitFor();
 await page.getByRole('cell',{name:'TIPmas Five-Day Tester',exact:true}).waitFor();
 await page.goto(url);
 await page.getByRole('link',{name:'Day 10 leaderboard',exact:true}).click();
 await page.getByRole('heading',{name:'Royal Portrush No. 16',exact:true}).waitFor();
 await page.getByRole('cell',{name:'TIPmas Five-Day Tester',exact:true}).waitFor();
 await page.getByRole('navigation',{name:'Choose TIPmas day'}).getByRole('link',{name:/^Day 9 ·/}).click();
 await page.getByRole('heading',{name:'North Berwick No. 15',exact:true}).waitFor();
 await page.getByRole('cell',{name:'TIPmas Five-Day Tester',exact:true}).waitFor();
 assert.equal(await page.locator('#event-board-days [aria-current=page]').textContent(),'Day 9');
 await page.getByRole('navigation',{name:'Choose TIPmas day'}).getByRole('link',{name:/^Day 8 ·/}).click();
 await page.getByRole('heading',{name:'Lahinch No. 5',exact:true}).waitFor();
 await page.getByRole('cell',{name:'TIPmas Five-Day Tester',exact:true}).waitFor();
 assert.equal(await page.locator('#event-board-days [aria-current=page]').textContent(),'Day 8');
 const saved=await page.evaluate(async ({dell,redan,portrush,cypress,sawgrass,day,key,value})=>{
  const {streak}=await import('../core/daily-client.mjs');
  const recs=JSON.parse(localStorage.getItem('tip-events-pages-rehearsal:v1')).events;
  const entry=id=>Object.entries(recs[id].shots);
  return {streak:streak(day),dailyUnchanged:localStorage.getItem(key)===value,oneEach:[dell,redan,portrush,cypress,sawgrass].every(id=>entry(id).length===1&&Object.keys(entry(id)[0][1]).length===1),samePlayer:[redan,portrush,cypress,sawgrass].every(id=>entry(id)[0][0]===entry(dell)[0][0])};
 },{dell:dellActivityId,redan:redanActivityId,portrush:portrushActivityId,cypress:cypressActivityId,sawgrass:sawgrassActivityId,...dailyRecord});
 assert.deepEqual(saved,{streak:1,dailyUnchanged:true,oneEach:true,samePlayer:true});
 assert.deepEqual(errors,[]);
 console.log('Mobile Day 8 → 9 → 10 → 11 → 12 through five shots, shared leaderboard, 5/12 and unchanged Springhaven streak verified.');
}finally{await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}
