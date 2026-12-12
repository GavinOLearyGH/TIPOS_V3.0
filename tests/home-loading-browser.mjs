import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {dayKey,dailySetup} from '../daily-challenge/core/competition.mjs';

const dep=process.env.TIP_PLAYWRIGHT_MODULE;
const {chromium}=await import(dep?pathToFileURL(dep).href:'playwright');
const root=process.env.TIP_STATIC_HOME_ROOT??fileURLToPath(new URL('../daily-challenge/',import.meta.url));
const prefix=process.env.TIP_STATIC_HOME_ROOT?'DailyChallenge':'daily-challenge';
const contentType={html:'text/html',mjs:'text/javascript',js:'text/javascript',css:'text/css',json:'application/json'};
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname.split('/').slice(2).join('/')||'index.html';
 try{
  const data=await readFile(join(root,path));
  res.writeHead(200,{'Content-Type':contentType[path.split('.').at(-1)]??'application/octet-stream'}).end(data);
 }catch{res.writeHead(404).end();}
});
server.listen(0,'127.0.0.1');await once(server,'listening');
const base='http://127.0.0.1:'+server.address().port+'/'+prefix+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
const errors=[],day=dayKey();
const gate=()=>{let release;const wait=new Promise(resolve=>{release=resolve;});return {wait,release};};
const scripts=gate(),boards=gate(),optional=gate();
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 page.on('pageerror',error=>errors.push(error.message));
 await page.route(/\/daily\/home\.mjs\?/,async route=>{await scripts.wait;await route.continue();});
 await page.route(/\/daily\/(homepage-publishing|whats-new)\.mjs\?/,async route=>{await optional.wait;await route.abort();});
 const forecast={day,sky:'clear',temperature:61,mph:9,gust:16,from:225,recentPrecipMm:0,source:'NWS'};
 let requests=0;
 await page.route(/\/api\/(ace|three|nine|eighteen)$/,async route=>{
  requests++;
  await boards.wait;
  const kind=new URL(route.request().url()).pathname.split('/').at(-1);
  if(kind==='nine')return route.fulfill({status:503,json:{error:'Test outage'}});
  const leaders=kind==='ace'?[{name:'Test Leader',mm:1100}]:[];
  return route.fulfill({json:{day,leaders,total:leaders.length,distribution:[],
   ...(kind==='eighteen'?{setup:dailySetup(day,'eighteen',forecast)}:{})}});
 });
 await page.goto(base,{waitUntil:'commit'});
 const summary=page.locator('#winners-list'),conditions=page.locator('#conditions-summary');
 const expectLoading=async()=>{
  assert.equal(await summary.getAttribute('aria-busy'),'true');
  assert.deepEqual(await summary.locator('dd').allTextContents(),Array(4).fill('Loading standings…'));
  for(const kind of ['ace','three','nine','eighteen'])assert.equal(await page.locator('#'+kind+'-leader').textContent(),'Loading standings…');
  assert.equal(await page.getByText('No scores yet',{exact:true}).count(),0);
 };
 await summary.locator('dd').first().waitFor({state:'attached'});
 await expectLoading();
 assert.equal(await conditions.textContent(),'Loading playing conditions…');
 scripts.release();
 await page.waitForFunction(()=>document.querySelector('#winners-list dd')?.dataset.key==='Loading standings…');
 assert.equal(await page.locator('#board-count').textContent(),'');
 await expectLoading();
 boards.release();
 await page.locator('#ace-leader').getByText('Test Leader',{exact:true}).waitFor();
 assert.equal(requests,4);
 assert.equal(await page.locator('#three-leader').textContent(),'No scores yet');
 assert.equal(await page.locator('#nine-leader').textContent(),'Standings unavailable');
 assert.match(await conditions.textContent(),/61°F/);
 assert.equal(await summary.getAttribute('aria-busy'),'false');
 await page.locator('#tab-nine').click();
 assert.match(await page.locator('#board-empty').textContent(),/Standings unavailable/);
 assert.equal(await page.locator('#board-count').textContent(),'');
 optional.release();
 assert.deepEqual(errors,[]);
 console.log('PASS cold HTML and delayed standings, confirmed empty board, failed board, weather, and no dependency on optional homepage publishing.');
}finally{
 scripts.release();boards.release();optional.release();
 await browser.close();server.close();await once(server,'close');
}
