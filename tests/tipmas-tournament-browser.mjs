import assert from 'node:assert/strict';
import {once} from 'node:events';
import {pathToFileURL} from 'node:url';
import {eventServer} from '../daily-challenge/events/server.mjs';
import {makeTipmasWeatherPilot,pebbleActivityId,tipmasSeriesId,tipmasWeatherSeriesId} from '../daily-challenge/events/tipmas-pilot.mjs';

const pkg=process.env.TIP_PLAYWRIGHT_MODULE?pathToFileURL(process.env.TIP_PLAYWRIGHT_MODULE).href:'playwright';
const {chromium}=await import(pkg);
const server=process.env.TIP_PAGES_BASE?null:eventServer({serveFiles:true});
if(server){server.listen(0,'127.0.0.1');await once(server,'listening');}
const base=process.env.TIP_PAGES_BASE??'http://127.0.0.1:'+server.address().port+'/daily-challenge/events/';
const proxy=!server&&process.env.TIP_TEST_PROXY?{server:process.env.TIP_TEST_PROXY}:undefined;
const browser=await chromium.launch({headless:true,proxy,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
const url=base+'series.html?series='+tipmasWeatherSeriesId+(server?'&rehearsal=1':'&v=54');
const {events}=makeTipmasWeatherPilot('tournament-browser');
const errors=[];
try{
 const ctx=await browser.newContext({viewport:{width:320,height:568},isMobile:true,hasTouch:true,ignoreHTTPSErrors:!server});
 const page=await ctx.newPage();
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);
 await page.getByRole('heading',{name:'12 Days of TIPmas',exact:true}).waitFor();
 await page.getByText('My TIPmas progress · 0 of 12',{exact:true}).waitFor();
 await page.getByText('Weather rehearsal · 12 holes open',{exact:true}).waitFor();
 await page.getByText('12 World Famous Par 3s. Chase the Ace.',{exact:true}).waitFor();
 await page.getByText('Your first tee shot on each hole counts for the tournament. Take unlimited tries for a personal best.',{exact:true}).waitFor();
 assert.equal(await page.getByText('Twelve par 3s. Chase an ace.',{exact:false}).count(),0);
 assert.equal(await page.locator('#series-cover img').count(),0);
 assert.equal(await page.locator('#tipmas-crest').isVisible(),false);
 assert.equal(await page.locator('#activities .activity-card img').count(),12);
 const featured=page.locator('#featured-action'),tournament=page.getByRole('link',{name:'Tournament Leaderboard',exact:true});
 assert.equal(await featured.innerText(),'Play Day 1');
 const [playBox,boardBox]=await Promise.all([featured.boundingBox(),tournament.boundingBox()]);
 assert.ok(playBox.height>=44&&boardBox.height>=44);
 assert.ok(playBox.y+playBox.height<=568&&boardBox.y+boardBox.height<=568);
 assert.equal(playBox.y,boardBox.y);
 assert.ok(playBox.x+playBox.width<boardBox.x);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),320);
 assert.equal(await page.getByRole('link',{name:'Play Day 12',exact:true}).isVisible(),true);
 for(const width of [375,600,1280]){
  await page.setViewportSize({width,height:668});
  const crest=page.locator('#tipmas-crest'),title=page.locator('#series-title');
  await crest.waitFor({state:'visible'});
  assert.equal(await crest.locator('img').evaluate(async img=>{await img.decode();return img.naturalWidth;}),400);
  const [badge,heading,play,board]=await Promise.all([crest.boundingBox(),title.boundingBox(),featured.boundingBox(),tournament.boundingBox()]);
  assert.ok(badge.x>heading.x&&badge.y<=heading.y);
  assert.ok(heading.height<parseFloat(await title.evaluate(el=>getComputedStyle(el).lineHeight))*1.5,'Title stays on one line at '+width+'px');
  assert.ok(badge.y+badge.height<=play.y&&play.y+play.height<=668&&play.y===board.y);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
 }
 await page.setViewportSize({width:320,height:568});
 const pillColors=el=>{const style=getComputedStyle(el);return [style.backgroundColor,style.color,style.borderRadius];};
 const openPill=await page.locator('#activities .tag.visible-tag').first().evaluate(pillColors);
 await tournament.click();
 await page.getByRole('heading',{name:'Tournament Standings',exact:true}).waitFor();
 await page.getByText('No provisional ranks yet. Post your first tee shot on every unlocked hole to qualify.',{exact:true}).waitFor();
 const summary=page.locator('#tournament-card');
 const views=summary.getByRole('navigation',{name:'TIPmas leaderboard views'});
 const overallTab=views.getByRole('link',{name:'Overall',exact:true});
 const byDayTab=views.getByRole('link',{name:'By Day',exact:true});
 const back=summary.getByRole('link',{name:'Back to TIPmas',exact:true});
 const backPill=back.locator('.tournament-back-pill');
 assert.deepEqual(await backPill.evaluate(pillColors),openPill);

 const rules=summary.locator('#tournament-rules');
 const firstRule=summary.getByText(/Only your first tee shot on each hole counts/);
 assert.equal(await overallTab.getAttribute('aria-current'),'page');
 assert.equal(await firstRule.isVisible(),false);
 assert.equal(await summary.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 255, 255)');
 for(const width of [320,375,1280]){
  await page.setViewportSize({width,height:668});
  const [card,goBack,title,overall,byDay]=await Promise.all([
   summary.boundingBox(),back.boundingBox(),summary.getByRole('heading').boundingBox(),overallTab.boundingBox(),byDayTab.boundingBox()]);
  assert.ok(goBack.x>card.x+card.width/2&&goBack.y<title.y&&goBack.height>=44);
  assert.equal(overall.y,byDay.y);
  assert.ok(overall.height>=44&&byDay.height>=44&&Math.abs(overall.width-byDay.width)<1);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
 }
 await page.setViewportSize({width:320,height:568});
 await rules.getByText('How scoring works',{exact:true}).click();
 await firstRule.waitFor();
 const persistent=await summary.elementHandle();
 await byDayTab.click();
 await page.locator('#activities .activity-card').first().getByRole('heading',{name:'Pebble Beach No. 7'}).waitFor();
 assert.equal(await byDayTab.getAttribute('aria-current'),'page');
 assert.equal(await summary.evaluate((element,original)=>element===original,persistent),true);
 assert.equal(await firstRule.isVisible(),true,'The shared scoring disclosure stays in place');
 await page.goBack();
 await page.getByText('No provisional ranks yet. Post your first tee shot on every unlocked hole to qualify.',{exact:true}).waitFor();
 assert.equal(await overallTab.getAttribute('aria-current'),'page');
 await page.goForward();
 await page.locator('#activities .activity-card').first().getByRole('heading',{name:'Pebble Beach No. 7'}).waitFor();
 await rules.getByText('How scoring works',{exact:true}).click();
 if(process.env.TIP_TOURNAMENT_SCREEN)await page.screenshot({path:process.env.TIP_TOURNAMENT_SCREEN});
 assert.equal(await page.locator('#tipmas-crest img').getAttribute('src'),null);
 assert.equal(await page.locator('#series-rules').isVisible(),false);
 await page.locator('#activities .activity-card').first().getByRole('heading',{name:'Pebble Beach No. 7'}).waitFor();
 await page.getByRole('link',{name:'Day 1 leaderboard',exact:true}).click();
 await page.getByRole('heading',{name:'Pebble Beach No. 7',exact:true}).waitFor();
 assert.deepEqual(await page.getByRole('columnheader').allTextContents(),['Rank','Player','Tournament Shot','Personal Best']);
 await page.getByRole('link',{name:'Overall',exact:true}).click();
 await page.getByRole('link',{name:'Back to TIPmas',exact:true}).click();
 await page.getByText('My TIPmas progress · 0 of 12',{exact:true}).waitFor();

 const old=await page.evaluate(async ({first,last,calm})=>{
  const {playAction,playerFor}=await import('./client.mjs?v=48-tipmas-standings');
  const {aceKey,dayKey}=await import('../core/daily-client.mjs');
  await playAction(calm,'join',{name:'Calm Golfer'});
  await playAction(calm,'shot',{attempt:'c'.repeat(36),shot:{hole:7,club:'GW',power:1,heading:0,position:0,releaseTick:0}});
  const dailyKey=aceKey(dayKey()),dailyValue=JSON.stringify({status:'completed',name:'Springhaven Golfer',mm:137});
  localStorage.setItem(dailyKey,dailyValue);
  await playAction(first,'join',{name:'Weather Golfer'});
  await playAction(first,'shot',{attempt:'1'.repeat(36),shot:{hole:7,club:'PW',power:.93,heading:.05,position:0,releaseTick:0}});
  // Seed previously recorded middle days, then use real shot validation for
  // the finishing water miss and the personal retry.
  const key='tip-events-pages-rehearsal:v1',state=JSON.parse(localStorage.getItem(key)),p=playerFor(first);
  const season=state.series[state.events[first].event.seriesId];
  for(const event of season.activities.slice(1,-1)){
   const row=state.events[event];
   row.players[p]={name:'Weather Golfer'};
   row.shots[p]={['2'.repeat(36)]:{mm:3000,ace:false,outcome:'in-play',session:{status:'completed',setup:{pin:row.event.challenges[0].setup.pin}}}};
  }
  localStorage.setItem(key,JSON.stringify(state));
  await playAction(last,'join',{name:'Weather Golfer'});
  const lost=(await playAction(last,'shot',{attempt:'3'.repeat(36),shot:{hole:17,club:'8 Iron',power:.5,heading:0,position:0,releaseTick:0}})).result;
  return {dailyKey,dailyValue,calmRecord:state.events[calm],lost:lost.outcome};
 },{first:events[0].id,last:events[11].id,calm:pebbleActivityId});
 assert.equal(old.lost,'water');
 await page.reload();
 await page.getByText('My TIPmas progress · 12 of 12',{exact:true}).waitFor();
 assert.equal(await featured.innerText(),'Play Day 12 again');
 await tournament.click();
 await page.getByText('My TIPmas progress · 12 of 12 played · 12 of 12 scored',{exact:true}).waitFor();
 const beforeRetry=await page.locator('#tournament-ranked tbody tr td').allTextContents();
 assert.match(beforeRetry[2],/1 miss/);
 assert.equal(await page.locator('#tournament-next').isVisible(),false);
 const retry=await page.evaluate(async last=>{
  const {playAction}=await import('./client.mjs?v=48-tipmas-standings');
  return (await playAction(last,'shot',{attempt:'4'.repeat(36),shot:{hole:17,club:'8 Iron',power:.975,heading:-.07,position:.12,releaseTick:0}})).result.mm;
 },events[11].id);
 assert.ok(Number.isFinite(retry));
 await page.reload();
 await page.getByText('My TIPmas progress · 12 of 12 played · 12 of 12 scored',{exact:true}).waitFor();
 await page.getByRole('heading',{name:'Provisional standings'}).waitFor();
 await page.getByText(/Overall leader · Weather Golfer · 0 aces · .* average/).waitFor();
 const rows=page.locator('#tournament-ranked tbody tr');
 assert.deepEqual((await rows.locator('td').allTextContents()).slice(0,4),['1','Weather Golfer','12/121 miss','0']);
 const afterRetry=await rows.locator('td').allTextContents();
 assert.deepEqual(afterRetry.slice(0,4),beforeRetry.slice(0,4));
 assert.equal(afterRetry.at(-1),beforeRetry.at(-1));
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),320);
 const unchanged=await page.evaluate(({daily,calm})=>({
  daily:localStorage.getItem(daily),
  calm:JSON.parse(localStorage.getItem('tip-events-pages-rehearsal:v1')).events[calm]
 }),{daily:old.dailyKey,calm:pebbleActivityId});
 assert.deepEqual(unchanged,{daily:old.dailyValue,calm:old.calmRecord});
 // A rehearsal has no countdown, but a closed event should label its
 // final champion and suppress replay links on the overall board.
 await page.evaluate(id=>{
  const k='tip-events-pages-rehearsal:v1',s=JSON.parse(localStorage.getItem(k)),closes=Date.now()-1000;
  s.series[id].closes=closes;
  for(const ev of s.series[id].activities)s.events[ev].event.closes=closes;
  localStorage.setItem(k,JSON.stringify(s));
 },tipmasWeatherSeriesId);
 await page.reload();
 await page.getByRole('heading',{name:'Final standings'}).waitFor();
 await page.getByText(/TIPmas Champion · Weather Golfer · 0 aces · .* average/).waitFor();
 assert.equal(await page.locator('#tournament-next').isVisible(),false);
 assert.deepEqual(errors,[]);
 console.log('Responsive TIPmas crest, above-the-fold actions, Overall and By Day navigation, 12/12 finisher with a first-shot penalty, unranked replay, named champion, and unchanged calm/Springhaven scores verified.');
}finally{await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}
