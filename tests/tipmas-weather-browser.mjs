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
const browser=await chromium.launch({headless:true,proxy,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),
 args:['--no-sandbox','--enable-unsafe-swiftshader']});
const url=id=>base+'series.html?series='+id+(server?'&rehearsal=1':'&v=53');
const errors=[];
const weather=makeTipmasWeatherPilot('browser');
try{
 const context=await browser.newContext({viewport:{width:360,height:760},isMobile:true,hasTouch:true,ignoreHTTPSErrors:!server});
 const page=await context.newPage();
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url(tipmasSeriesId));
 await page.getByText('My TIPmas progress · 0 of 12',{exact:true}).waitFor();
 const original=await page.evaluate(async ({dayOne,calm})=>{
  const {playAction}=await import('./client.mjs?v=29-pebble');
  const {aceKey,dayKey}=await import('../core/daily-client.mjs');
  await playAction(dayOne,'join',{name:'Calm Browser Golfer'});
  await playAction(dayOne,'shot',{attempt:'c'.repeat(36),shot:{hole:7,club:'GW',power:1,heading:0,position:0,releaseTick:0}});
  const dailyKey=aceKey(dayKey()),dailyValue=JSON.stringify({status:'completed',name:'Springhaven Browser Golfer',mm:109});
  localStorage.setItem(dailyKey,dailyValue);
  sessionStorage.setItem('irish-par-theme-choice','springhaven');
  const calmRecord=JSON.parse(localStorage.getItem('tip-events-pages-rehearsal:v1')).events[dayOne];
  return {dailyKey,dailyValue,calmRecord,calmToken:localStorage.getItem('tip-event-player:'+calm)};
 },{dayOne:pebbleActivityId,calm:tipmasSeriesId});
 await page.getByRole('link',{name:'Try weather rehearsal',exact:true}).click();
 await page.getByRole('heading',{name:'12 Days of TIPmas',exact:true}).waitFor();
 await page.getByText('My TIPmas progress · 0 of 12',{exact:true}).waitFor();
 assert.notEqual(await page.evaluate(id=>localStorage.getItem('tip-event-player:'+id),tipmasWeatherSeriesId),original.calmToken);
 const featured=page.locator('#featured-action');
 const box=await featured.boundingBox();
 assert.ok(box&&box.y+box.height<760,'the first shot stays visible on a small phone');
 for(const ev of weather.events){
  const card=page.locator('.activity-card').filter({has:page.getByRole('heading',{name:ev.activityName,exact:true})});
  const play=card.getByRole('link',{name:'Play Day '+ev.dayNumber,exact:true});
  assert.equal(await play.isVisible(),true);
  assert.equal(new URL(await play.getAttribute('href')).searchParams.get('event'),ev.id);
  const condition=await card.locator('.pilot-conditions').innerText();
  assert.match(condition,/Stimp (10|11|12)/);
 }
 await page.getByText('Overcast · 57°F · 6 mph left to right · Gusts to 9 mph · Normal · Stimp 11',{exact:true}).waitFor();
 await page.getByText('Partly cloudy · 55°F · 4 mph right to left · Receptive · Stimp 10',{exact:true}).waitFor();
 await featured.click();
 await page.locator('#conditions-details summary').click();
 await page.getByText('Partly cloudy · 60°F',{exact:true}).waitFor();
 await page.getByText('6 mph quartering headwind from the right',{exact:true}).waitFor();
 await page.getByLabel('Leaderboard name').fill('Weather Browser Golfer');
 await page.getByRole('button',{name:'Play Pebble Beach No. 7'}).click();
 await page.getByText('Ready. Pull back',{exact:false}).waitFor({timeout:30000});
 await page.locator('#series-status').getByText(/Tournament shot/).waitFor();
 await page.locator('#wind-text').getByText(/6 mph/).waitFor();
 assert.equal(await page.locator('html').getAttribute('data-event-theme'),'tipmas');
 await page.clock.install({time:new Date()});
 await page.clock.pauseAt(new Date(Date.now()+500));
 await page.locator('#club').selectOption('GW');
 await page.locator('#scene').focus();
 await page.keyboard.down('Space');
 await page.clock.runFor(1710);
 await page.keyboard.up('Space');
 await page.clock.resume();
 await page.getByText('REHEARSAL RESULT',{exact:true}).waitFor({timeout:45000});
 const aceCard=page.getByRole('dialog',{name:'Ace Card'});
 if(await aceCard.isVisible())await aceCard.getByRole('button',{name:'Close Ace Card'}).click();
 const boardURL=await page.getByRole('link',{name:'View leaderboard',exact:true}).getAttribute('href');
 await page.getByRole('link',{name:'Continue to Day 2',exact:true}).click();
 await page.getByText('Playing as Weather Browser Golfer',{exact:true}).waitFor();
 assert.equal(new URL(page.url()).searchParams.get('event'),weather.events[1].id);
 await page.goto(boardURL);
 assert.equal(new URL(page.url()).searchParams.get('day'),'1');
 assert.equal(new URL(page.url()).searchParams.get('view'),'board');
 await page.getByRole('heading',{name:'Tournament Standings',exact:true}).waitFor();
 await page.getByRole('heading',{name:'TIPmas Leaderboard',exact:true}).waitFor();
 await page.getByRole('cell',{name:'Weather Browser Golfer',exact:true}).waitFor();
 assert.equal(await page.getByRole('cell',{name:'Calm Browser Golfer',exact:true}).count(),0);
 assert.deepEqual(await page.getByRole('columnheader').allTextContents(),['Rank','Player','Tournament Shot','Personal Best']);
 const nav=page.getByRole('navigation',{name:'Choose TIPmas day'});
 assert.equal(await nav.getByRole('link').count(),12);
 assert.equal(await nav.locator('[aria-current=page]').textContent(),'Day 1');
 await page.getByRole('link',{name:'Back to TIPmas',exact:true}).click();
 await page.getByText('My TIPmas progress · 1 of 12',{exact:true}).waitFor();
 // Direct link to the Day 5 pre-play screen, even with a remembered name.
 const gustURL=new URL(base);
 gustURL.search=new URLSearchParams({event:weather.events[4].id,series:tipmasWeatherSeriesId,...(server?{rehearsal:'1'}:{})});
 await page.goto(gustURL.href);
 await page.locator('#conditions-details summary').click();
 await page.getByText('6 mph left to right · Gusts to 9 mph',{exact:true}).waitFor();
 await page.getByRole('link',{name:'Play Royal Troon No. 8',exact:true}).click();
 await page.getByText('Ready. Pull back',{exact:false}).waitFor({timeout:30000});
 const wind=page.locator('#wind-text');
 await wind.getByText(/\d+ mph/).waitFor();
 // The HUD uses the sampled wind, not the static base-speed label.
 const initial=await wind.innerText();
 await page.waitForFunction(old=>{
  const label=document.getElementById('wind-text')?.textContent??'';
  return /\d+ mph/.test(label)&&label!==old;
 },initial);
 await page.getByRole('link',{name:'Back to event',exact:true}).click();
 await page.getByText('My TIPmas progress · 1 of 12',{exact:true}).waitFor();
 await page.getByRole('link',{name:'Open calm rehearsal',exact:true}).click();
 await page.getByText('My TIPmas progress · 1 of 12',{exact:true}).waitFor();
 await page.getByRole('link',{name:'Day 1 leaderboard',exact:true}).click();
 await page.getByRole('heading',{name:'TIPmas Leaderboard',exact:true}).waitFor();
 await page.getByRole('cell',{name:'Calm Browser Golfer',exact:true}).waitFor();
 assert.equal(await page.getByRole('cell',{name:'Weather Browser Golfer',exact:true}).count(),0);
 const unchanged=await page.evaluate(({dayOne,dailyKey})=>({
  daily:localStorage.getItem(dailyKey),
  calm:JSON.parse(localStorage.getItem('tip-events-pages-rehearsal:v1')).events[dayOne],
  theme:sessionStorage.getItem('irish-par-theme-choice')
 }),{dayOne:pebbleActivityId,dailyKey:original.dailyKey});
 assert.deepEqual(unchanged,{daily:original.dailyValue,calm:original.calmRecord,theme:'springhaven'});
 assert.deepEqual(errors,[]);
 console.log('Mobile weather setup, all 12 open, steady and changing wind HUDs, real shot, Day 2 handoff, separate leaderboards and unchanged Springhaven verified.');
}finally{await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}
