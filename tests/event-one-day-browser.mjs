// Run with Playwright installed. CHROMIUM_PATH may point to system Chromium.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {pathToFileURL} from 'node:url';
const dependency=process.env.TIP_PLAYWRIGHT_MODULE?pathToFileURL(process.env.TIP_PLAYWRIGHT_MODULE).href:'playwright';
const {chromium}=await import(dependency);
import {makeScoring} from '../daily-challenge/events/scoring.mjs';
import {eventServer} from '../daily-challenge/events/server.mjs';

const secret='browser-standalone-test-key';
const scoring=makeScoring({clock:()=>Date.parse('2026-12-08T18:00:00Z'),adminToken:secret});
const e=scoring.admin('save',{name:'Springhaven No. 6 test',hole:6,tee:'forward',pin:'middle',zone:'America/New_York',
 openLocal:'2026-12-08T09:00',closeLocal:'2026-12-08T17:00',mph:0,angle:0,speed:1,firmness:'neutral'});
scoring.admin('publish',{id:e.id});
const server=eventServer({scoring,serveFiles:true});server.listen(0,'127.0.0.1');await once(server,'listening');
const url='http://127.0.0.1:'+server.address().port+'/daily-challenge/events/';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader']});
const pageErrors=[];
try{
 const phone=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const page=await phone.newPage();page.on('pageerror',err=>pageErrors.push(err.message));
 await page.goto(url+'admin.html');await page.getByLabel('Organizer key').fill(secret);await page.getByRole('button',{name:'Connect'}).click();
 await page.getByRole('button',{name:'View Event',exact:true}).click();
 await page.getByRole('button',{name:'Share',exact:true}).click();
 await page.getByRole('heading',{name:'Player links & QR'}).waitFor();
 assert.match(await page.locator('#qr').getAttribute('src'),/^data:image\/gif;base64,/);
 const playerURL=await page.getByRole('link',{name:'Player link'}).getAttribute('href');
 assert.equal(playerURL,url+'?event='+e.id);
 const second=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const viewer=await second.newPage();viewer.on('pageerror',err=>pageErrors.push(err.message));
 await viewer.goto(await page.getByRole('link',{name:'Clubhouse board'}).getAttribute('href'));
 await viewer.getByText('No ranked shots yet.').waitFor();
 const play=await phone.newPage();play.on('pageerror',err=>pageErrors.push(err.message));
 await play.goto(playerURL);await play.getByLabel('Leaderboard name').fill('Phone One');
 await play.getByRole('button',{name:'Play Hole 6'}).click();
 await play.waitForURL(/\/events\/play.html/);
 await play.getByText('Ready. Pull back').waitFor({timeout:25000});
 const ids=await play.evaluate(id=>({player:localStorage.getItem('tip-event-player:'+id),attempt:sessionStorage.getItem('tip-event-attempt:'+id)}),e.id);
 // Give the browser an actual replayed ace to recover, not a synthetic result.
 const result=scoring.action(e.id,'shot',{...ids,shot:{hole:6,club:'4 Iron',power:.69,heading:-.027930008897867023,position:0,releaseTick:0}});
 assert.equal(result.result.ace,true);
 await play.reload();
 await play.getByRole('dialog',{name:'Ace Card'}).waitFor({timeout:25000});
 assert.equal(await play.getByLabel('Name on card').inputValue(),'Phone One');
 await play.getByLabel('Name on card').fill('');
 await play.getByRole('button',{name:'Close Ace Card'}).click();
 await play.getByText('Hole in one!',{exact:true}).waitFor();
 await viewer.getByRole('button',{name:'Refresh'}).click();
 await viewer.getByRole('cell',{name:'Phone One'}).waitFor();
 await page.getByRole('button',{name:'Duplicate as draft'}).click();
 await page.getByText('Copied settings into a new draft.',{exact:false}).waitFor();
 await page.getByLabel('Event name').fill('Charity three-shot test');
 await page.getByLabel('Attempt limit (per browser)').fill('3');
 await page.getByRole('button',{name:'Save draft'}).click();await page.getByText('Draft saved.').waitFor();
 await page.getByRole('button',{name:'Publish test event'}).click();
 await page.getByText('Test event published.').waitFor();
 await page.getByRole('button',{name:'Share',exact:true}).click();
 assert.notEqual(await page.getByRole('link',{name:'Player link'}).getAttribute('href'),playerURL);
 await page.getByRole('button',{name:'Results & Recap',exact:true}).click();
 await page.locator('#stats[aria-label="0 players · 0 attempts · 0 aces"]').waitFor();
 const demo=await second.newPage();demo.on('pageerror',err=>pageErrors.push(err.message));
 await demo.goto(url+'?preview=1');await demo.getByRole('link',{name:'Try the hole unranked'}).click();
 await demo.getByText('Ready. Pull back').waitFor({timeout:25000});
 assert.deepEqual(pageErrors,[]);
 console.log('Browser verified: organizer, QR/player URL, mobile game, two profiles, replayed ace result, shared board and clean charity duplicate.');
}finally{await browser.close();server.close();await once(server,'close');scoring.close();}
