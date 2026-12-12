import assert from 'node:assert/strict';
import {once} from 'node:events';
import {pathToFileURL} from 'node:url';
import {eventServer} from '../daily-challenge/events/server.mjs';

const dep=process.env.TIP_PLAYWRIGHT_MODULE;
const {chromium}=await import(dep?pathToFileURL(dep).href:'playwright');
const server=eventServer({serveFiles:true});
server.listen(0,'127.0.0.1');await once(server,'listening');
const base='http://127.0.0.1:'+server.address().port+'/daily-challenge/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
const start=new Date('2026-12-12T17:00:00Z');
const errors=[],requests=[];
try{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 const admin=await context.newPage(),home=await context.newPage();
 for(const p of [admin,home]){
  await p.clock.install({time:start});
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{
   if(r.method()!=='GET'||r.url().includes('theirishpar.com'))requests.push(r.url());
  });
 }
 await home.goto(base);await admin.goto(base+'admin/?rehearsal=1#daily-setup');
 const panel=admin.locator('#homepage-notice-admin'),slot=home.locator('#homepage-notice-slot');
 await panel.getByRole('heading',{name:'Homepage Notice'}).waitFor();
 assert.equal(await slot.isVisible(),false);
 assert.equal(await panel.locator('#home-notice-state').textContent(),'Off');
 await panel.getByRole('heading',{name:'12 Days of TIPmas',exact:true}).waitFor();
 await panel.getByLabel('Preview as').selectOption('open');
 await panel.getByText('Now open',{exact:true}).waitFor();
 await panel.getByText('Play TIPmas',{exact:true}).waitFor();
 await panel.getByLabel('Preview as').selectOption('after');
 await panel.getByText('Event ended',{exact:true}).waitFor();
 await panel.getByLabel('Preview as').selectOption('now');
 await panel.getByLabel('Headline').fill('Springhaven holiday challenge');
 await panel.getByRole('button',{name:'Save draft'}).click();
 assert.equal(await slot.isVisible(),false);
 await admin.reload();assert.equal(await panel.getByLabel('Headline').inputValue(),'Springhaven holiday challenge');
 await panel.getByRole('button',{name:'Publish / schedule'}).click();
 await slot.getByRole('heading',{name:'Springhaven holiday challenge'}).waitFor();
 assert.match(await slot.getByRole('link',{name:'View TIPmas'}).getAttribute('href'),/\/events\/series.html\?series=ser-/);
 assert.equal(await slot.locator('img.tipmas-promo-crest').evaluate(img=>img.complete&&img.naturalWidth>0),true);
 await panel.getByLabel('Headline').fill('Changed draft only');
 await panel.getByRole('button',{name:'Save draft'}).click();
 await slot.getByRole('heading',{name:'Springhaven holiday challenge'}).waitFor();
 await panel.getByRole('button',{name:'Hide notice'}).click();await slot.waitFor({state:'hidden'});
 await panel.getByLabel('Template').selectOption('classic');
 await panel.getByLabel('Headline').fill('Scheduled course notice');
 await panel.getByLabel('Destination').selectOption('none');
 await panel.getByLabel('Show from (ET)').fill('2026-12-12T12:01');
 await panel.getByLabel('Hide at (ET)').fill('2026-12-12T12:02');
 await panel.getByRole('button',{name:'Publish / schedule'}).click();
 await panel.getByText('Notice scheduled for this browser.',{exact:true}).waitFor();
 assert.equal(await slot.isVisible(),false);
 await home.clock.runFor(61000);await slot.getByRole('heading',{name:'Scheduled course notice'}).waitFor();
 assert.equal(await slot.getByRole('link').count(),0);assert.equal(await slot.locator('img').count(),0);
 assert.ok(await home.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await home.clock.runFor(60000);await slot.waitFor({state:'hidden'});
 assert.equal(await home.getByRole('heading',{name:'Daily Challenge',exact:true}).isVisible(),true);
 const other=await browser.newPage();await other.goto(base);
 assert.equal(await other.locator('#homepage-notice-slot').isVisible(),false);
 const rehearsal=await admin.evaluate(async()=>{
  const {organizer}=await import('../events/client.mjs');
  const d=await organizer('save',{name:'No. 6 notice test',zone:'America/New_York',openLocal:'2026-12-12T12:00',closeLocal:'2026-12-12T14:00',
   hole:6,tee:'forward',pin:'middle',mph:0,angle:0,speed:1,firmness:'neutral'});
  return organizer('publish',{id:d.id});
 });
 await admin.reload();
 await panel.getByText('No. 6 notice test (rehearsal)',{exact:true}).waitFor({state:'attached'});
 await panel.getByLabel('Destination').selectOption('event:'+rehearsal.id);
 await panel.getByLabel('Headline').fill('Play today’s test event');
 await panel.getByLabel('Show from (ET)').fill('');
 await panel.getByLabel('Hide at (ET)').fill('');
 await panel.getByRole('button',{name:'Publish / schedule'}).click();
 await slot.getByRole('heading',{name:'Play today’s test event'}).waitFor();
 assert.match(await slot.getByRole('link',{name:'Play event'}).getAttribute('href'),new RegExp('event='+rehearsal.id));
 await panel.getByRole('button',{name:'Hide notice'}).click();await slot.waitFor({state:'hidden'});
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 console.log('PASS Homepage Notice draft, same-browser publish/hide, scheduled start and expiry, original crest and countdown, classic notice, and isolated browser storage.');
}finally{await browser.close();server.close();await once(server,'close');}
