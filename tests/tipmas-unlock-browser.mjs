import assert from 'node:assert/strict';
import {once} from 'node:events';
import {pathToFileURL} from 'node:url';
import {eventServer} from '../daily-challenge/events/server.mjs';
import {unlockActivityIds,tipmasWeatherSeriesId,tipmasUnlockSeriesId} from '../daily-challenge/events/tipmas-pilot.mjs';

const pkg=process.env.TIP_PLAYWRIGHT_MODULE?pathToFileURL(process.env.TIP_PLAYWRIGHT_MODULE).href:'playwright';
const {chromium}=await import(pkg);
const server=process.env.TIP_PAGES_BASE?null:eventServer({serveFiles:true});
if(server){server.listen(0,'127.0.0.1');await once(server,'listening');}
const base=process.env.TIP_PAGES_BASE??'http://127.0.0.1:'+server.address().port+'/daily-challenge/events/';
const proxy=!server&&process.env.TIP_TEST_PROXY?{server:process.env.TIP_TEST_PROXY}:undefined;
const browser=await chromium.launch({headless:true,proxy,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
const errors=[],qs=server?'rehearsal=1':'v=53';
const weatherURL=base+'series.html?series='+tipmasWeatherSeriesId+'&'+qs;
const direct=base+'?event='+unlockActivityIds[2]+'&view=board&'+qs;
try{
 const ctx=await browser.newContext({viewport:{width:320,height:640},isMobile:true,hasTouch:true,ignoreHTTPSErrors:!server});
 const page=await ctx.newPage(),board=await ctx.newPage();
 for(const p of [page,board])p.on('pageerror',e=>errors.push(e.message));
 await page.goto(weatherURL);
 await page.getByText('Weather rehearsal · 12 holes open').waitFor();
 const original=await page.evaluate(()=>localStorage.getItem('tip-events-pages-rehearsal:v1'));
 await page.getByRole('link',{name:'Open Unlock Rehearsal'}).click();
 await page.getByRole('heading',{name:'Unlock Rehearsal'}).waitFor();
 assert.equal(new URL(page.url()).searchParams.get('series'),tipmasUnlockSeriesId);
 const cards=page.locator('#activities .activity-card');
 const card=n=>page.locator('#tipmas-day-'+n);
 const order=Array.from({length:12},(_,i)=>'tipmas-day-'+(i+1));
 async function anonymous(n){
  assert.equal(await card(n).locator('a,img').count(),0);
  assert.doesNotMatch(await card(n).innerText(),/Merion|Melbourne|Par 3|Stimp|No\. 13/);
 }
 await card(3).getByText('Locked',{exact:true}).waitFor();
 await card(3).getByText(/Unlocks Dec 27/).waitFor();
 assert.equal(await card(3).evaluate(el=>el.matches('.activity-locked')),true);
 assert.match(await card(3).evaluate(el=>getComputedStyle(el,'::after').backgroundImage),/data:image\/svg/);
 assert.deepEqual(await cards.evaluateAll(elements=>elements.map(e=>e.id)),order);
 await anonymous(3);
 await anonymous(4);
 await board.goto(direct);
 await board.getByText(/This day is still wrapped/).waitFor();
 assert.equal(await board.getByRole('link',{name:/^Day 3 ·/}).count(),0);
 assert.doesNotMatch(await board.locator('main').innerText(),/Merion/);

 await page.evaluate(async ids=>{
  const {playAction}=await import('./client.mjs?v=49-tipmas-unlock');
  for(let i=0;i<2;i++){
   await playAction(ids[i],'join',{name:'Unlock Tester'});
   await playAction(ids[i],'shot',{attempt:'3'.repeat(36),shot:{hole:i?6:7,club:i?'7 Iron':'PW',power:.9,heading:0,position:0,releaseTick:0}});
  }
 },unlockActivityIds);
 await page.reload();
 await page.getByText('My TIPmas progress · 2 of 12').waitFor();
 await page.getByRole('button',{name:'Advance one day'}).click();
 await page.getByText(/Simulated Day 3 of 12/).waitFor();
 await card(3).getByRole('button',{name:'Unlock Day 3'}).waitFor();
 await page.locator('#series-hero').getByRole('button',{name:'Unlock Day 3'}).waitFor();
 await anonymous(3);
 await anonymous(4);
 assert.doesNotMatch(await page.locator('#series-hero').innerText(),/Merion|Next up/);
 await board.reload();
 await board.getByText(/This day is still wrapped/).waitFor();
 assert.equal(await board.getByRole('link',{name:/^Day 3 ·/}).count(),0);

 await page.getByRole('link',{name:'Tournament Leaderboard'}).click();
 const catchup=page.getByRole('link',{name:'Go to Day 3 to unlock it'});
 await catchup.waitFor();
 assert.doesNotMatch(await page.locator('#tournament-card').innerText(),/Merion/);
 await page.getByRole('link',{name:'By Day',exact:true}).click();
 await card(3).getByRole('button',{name:'Unlock Day 3'}).waitFor();
 assert.deepEqual(await cards.evaluateAll(elements=>elements.map(e=>e.id)),order);
 await anonymous(3);
 await page.getByRole('link',{name:'Jump to today'}).click();
 await card(3).getByRole('button',{name:'Unlock Day 3'}).click();
 const revealed=card(3).getByRole('heading',{name:'Merion East No. 13'});
 await revealed.waitFor();
 assert.equal(await revealed.evaluate(el=>document.activeElement===el),true);
 await card(3).getByRole('link',{name:'Day 3 leaderboard'}).waitFor();
 await card(4).getByText('Locked',{exact:true}).waitFor();
 await anonymous(4);
 await page.reload();
 await revealed.waitFor();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),320);
 await board.reload();
 await board.getByRole('heading',{name:'Merion East No. 13',exact:true}).waitFor();
 assert.equal(await board.getByRole('navigation',{name:'Choose TIPmas day'}).getByRole('link').count(),3);
 await page.getByRole('link',{name:'Back to TIPmas'}).click();
 await card(3).getByRole('link',{name:'Play Day 3'}).click();
 try{await page.getByRole('heading',{name:/East Course No. 13/}).first().waitFor({timeout:10000});}
 catch(err){console.error(page.url(),(await page.locator('main').innerText()).slice(0,1800),errors);throw err;}
 await page.getByRole('link',{name:'Back to event'}).click();
 await card(3).getByRole('heading',{name:'Merion East No. 13'}).waitFor();
 await page.getByRole('button',{name:'Advance one day'}).click();
 const hero=page.locator('#series-hero'),heroUnlock=hero.getByRole('button',{name:'Unlock Day 4'});
 await heroUnlock.waitFor();
 assert.equal(await card(4).getByRole('button',{name:'Unlock Day 4'}).isVisible(),true);
 assert.equal(await hero.getByRole('link',{name:'Play Day 4'}).count(),0);
 assert.doesNotMatch(await hero.innerText(),/Melbourne/);
 const [unlockBox,tournamentBox]=await Promise.all([heroUnlock.boundingBox(),hero.getByRole('link',{name:'Tournament Leaderboard'}).boundingBox()]);
 assert.equal(unlockBox.y,tournamentBox.y);
 assert.ok(unlockBox.height>=44);
 const here=page.url();
 await heroUnlock.click();
 const heroPlay=hero.getByRole('link',{name:'Play Day 4'});
 await heroPlay.waitFor();
 assert.equal(page.url(),here,'The hero reveals in place');
 assert.equal(await heroPlay.evaluate(el=>el===document.activeElement),true);
 assert.match(await hero.innerText(),/Royal Melbourne West No\. 5/);
 await card(4).getByRole('heading',{name:'Royal Melbourne West No. 5'}).waitFor();
 assert.equal(await card(4).evaluate(el=>el.matches('.wrapped-activity')),false);
 await hero.getByText('My TIPmas progress · 2 of 12',{exact:true}).waitFor();
 await card(5).getByText('Locked',{exact:true}).waitFor();
 await anonymous(5);
 if(process.env.TIP_UNLOCK_SCREEN)await page.screenshot({path:process.env.TIP_UNLOCK_SCREEN,fullPage:true});
 await page.getByRole('button',{name:'Reset',exact:true}).click();
 await page.getByText(/Simulated Day 2 of 12/).waitFor();
 await page.getByText('My TIPmas progress · 0 of 12').waitFor();
 await card(3).getByText('Locked',{exact:true}).waitFor();
 await anonymous(3);
 await board.getByText(/This day is still wrapped/).waitFor();
 assert.equal(await board.getByRole('link',{name:/^Day 3 ·/}).count(),0);
 assert.doesNotMatch(await board.locator('main').innerText(),/Merion/);
 assert.equal(await page.evaluate(()=>localStorage.getItem('tip-events-pages-rehearsal:v1')),original);
 assert.deepEqual(errors,[]);
 console.log('320 px Unlock Rehearsal verified hero and day-card reveals, wrapped styling, unchanged progress, and isolated reset.');
}finally{await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}
