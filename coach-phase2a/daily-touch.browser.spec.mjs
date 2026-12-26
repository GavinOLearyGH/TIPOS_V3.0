import {test,expect,devices,webkit} from '@playwright/test';
import {readFileSync} from 'node:fs';
const core='/coach-phase2a/vendor/tipcore-0.6.0/daily-touch/1.1.0/index.mjs';
const stateKey='TIP_COACH_PHASE2A_STATE';
const seed={version:'3.0',journal:[{id:'historic',type:'note',source:'coach-tell',createdAt:'2025-01-01T00:00:00.000Z',reflection:{text:'Synthetic history'},title:'History'}],tip7:{completed:[1]},tip9:{practices:{synthetic:9}},coachDrillFavorites:['v2:SK-001'],unknown:{preserve:true}};
const journal=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key))?.journal??[],stateKey);
const ledger=page=>page.evaluate(async core=>{
 const {createIndexedDBStore,DATABASE_NAME,EVENT_STORE}=await import(core);
 const snapshot=await createIndexedDBStore().read();
 if(snapshot.status!=='available')return {snapshot,events:[]};
 const events=await new Promise((resolve,reject)=>{
  const open=indexedDB.open(DATABASE_NAME,1);open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{const db=open.result,request=db.transaction(EVENT_STORE,'readonly').objectStore(EVENT_STORE).getAll();request.onsuccess=()=>{db.close();resolve(request.result)};request.onerror=()=>{db.close();reject(request.error)};};
 });
 return {snapshot,events};
},core);
const count=async(page,n)=>await expect.poll(async()=>(await ledger(page)).events.length).toBe(n);
async function tell(page,{type='note',note='Synthetic reflection',date,drill,submit=true}={}){
 await page.goto(drill?'/#/tell/'+encodeURIComponent(drill)+'/explore':'/#/tell');
 await page.locator('#tellForm textarea').fill(note);
 if(type||date){await page.locator('#tellForm > details > summary').click();await page.locator('#tellForm select[name=type]').selectOption(type);if(date)await page.locator('#tellForm input[name=createdAt]').fill(date);}
 if(submit){await page.getByRole('button',{name:'Save to My Golf'}).click();await expect(page.getByRole('heading',{name:'My Golf',exact:true})).toBeVisible();}
}
test('Both qualifying paths, all four Tell categories, opaque stable identity, actual UTC save date',async({page})=>{
 await page.clock.setFixedTime(new Date('2026-12-26T05:00:00.500Z'));
 await page.goto('/#/home');await page.evaluate(seed=>localStorage.setItem('TIP_V3_STATE',JSON.stringify(seed)),seed);
 for(const [i,type] of ['note','round','practice','lesson'].entries()){
  await tell(page,{type,note:'x',date:'2023-01-01T12:00'});
  await count(page,i+1);
 }
 await tell(page,{type:'practice',note:'Synthetic completed drill',drill:'v2:SW-021',date:'2022-03-11T12:00'});
 await count(page,5);
 const {events,snapshot}=await ledger(page),entries=await journal(page);
 expect(events.filter(e=>e.activityType==='coaching-journal-entry')).toHaveLength(4);
 expect(events.filter(e=>e.activityType==='drill-completed')).toHaveLength(1);
 expect(entries[0].activity.drillId).toBe('v2:SW-021');
 expect(entries[0].createdAt.startsWith('2022-03-11')).toBe(true);
 for(const event of events){
  expect(event).toMatchObject({productId:'tipcoach',pillarId:'tipos',contractVersion:'1.1.0',participationDate:'2026-12-26',completedAt:'2026-12-26T05:00:00.500Z'});
  expect(Object.keys(event).sort()).toEqual(['activityType','completedAt','contractVersion','eventId','participationDate','pillarId','productId']);
  expect(event.eventId).toMatch(/^tipcoach:[a-f0-9]{64}$/);
  for(const entry of entries)expect(JSON.stringify(event)).not.toContain(entry.id);
  expect(JSON.stringify(event)).not.toContain('v2:SW-021');
  expect(JSON.stringify(event)).not.toContain('Synthetic');
 }
 expect(snapshot.summary.totalParticipationDays).toBe(1);
 const saved=await page.evaluate(key=>({legacy:JSON.parse(localStorage.getItem('TIP_V3_STATE')),coach:JSON.parse(localStorage.getItem(key))}),stateKey);
 expect(saved.legacy).toEqual(seed);expect(saved.coach.tip7).toEqual(seed.tip7);expect(saved.coach.tip9).toEqual(seed.tip9);expect(saved.coach.unknown).toEqual(seed.unknown);expect(saved.coach.coachDrillFavorites).toEqual(seed.coachDrillFavorites);
 expect(saved.coach.journal.find(e=>e.id==='historic')).toEqual(seed.journal[0]);
 await expect(page.locator('#daily-touch')).toHaveCount(0);
});
test('No credit on visits, browsing, Ask, saved drills, reading, handoffs, history, equipment, blanks, edits/deletes, import/restore or generated entries',async({page})=>{
 await page.goto('/#/home');await page.evaluate(seed=>localStorage.setItem('TIP_V3_STATE',JSON.stringify(seed)),seed);
 await page.reload();await page.locator('#askTipQuery').fill('I hit my irons fat');await page.getByRole('button',{name:'Ask TIP',exact:true}).click();
 await page.locator('.drill-row').first().click();await expect(page.getByRole('heading',{name:'Brush After Ball',exact:true})).toBeVisible();
 await page.getByRole('button',{name:/Save drill/}).click();
 await page.route('https://gavinolearygh.github.io/TIP9_v0.1/**',route=>route.fulfill({contentType:'text/html',body:'<h1>Synthetic TIP9 launch</h1>'}));
 await page.getByRole('link',{name:/Open TIP9 practice/}).click();await expect(page.getByRole('heading',{name:'Synthetic TIP9 launch'})).toBeVisible();await page.goBack();
 await page.goto('/#/home');await page.locator('#askTipQuery').fill('I want controlled core strength at home without weights');await page.getByRole('button',{name:'Ask TIP',exact:true}).click();
 await page.route('https://gavinolearygh.github.io/TIP7_v0.1/**',route=>route.fulfill({contentType:'text/html',body:'<h1>Synthetic TIP7 launch</h1>'}));
 await page.getByRole('link',{name:/View TIP7 Foundation/}).click();await expect(page.getByRole('heading',{name:'Synthetic TIP7 launch'})).toBeVisible();
 await page.goto('/#/explore');await expect(page.getByText('477 matches',{exact:true})).toBeVisible();
 await page.goto('/#/golfer');await expect(page.locator('#view').getByText('Synthetic history',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Edit'}).click();await page.getByRole('dialog').getByRole('textbox',{name:'Note',exact:true}).fill('Edited history');await page.getByRole('button',{name:'Save changes'}).click();
 page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Delete'}).click();
 await tell(page,{type:'equipment',note:'Synthetic equipment'});
 await tell(page,{type:'equipment',note:'Synthetic equipment on drill',drill:'v2:SW-021'});
 await tell(page,{type:'practice',note:'Synthetic unknown drill',drill:'invalid-drill'});
 await tell(page,{note:'  ',submit:false});await page.getByRole('button',{name:'Save to My Golf'}).click();await expect(page.locator('#tellForm [data-form-error]')).toContainText('Enter a note');
 await page.evaluate(async()=>{const {addJournalEntry}=await import('/coach-phase2a/journal.js');addJournalEntry({type:'note',source:'coach-tell',note:'Synthetic generated'});localStorage.setItem('tip_os_notebook',JSON.stringify([{id:'import',text:'Synthetic imported'}]));});
 await page.goto('/#/settings');page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Import legacy V2 history'}).click();await expect(page.locator('#view').getByText('Synthetic imported',{exact:true})).toBeVisible();
 await page.goto('/#/settings');page.once('dialog',d=>d.accept());await page.locator('#restoreFile').setInputFiles({name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(seed))});await expect(page.locator('#view').getByText('Synthetic history',{exact:true})).toBeVisible();
 await page.reload();await count(page,0);expect(await journal(page)).toEqual(seed.journal);
});
test('Repeated submit callbacks produce one entry/event; failed save can be retried',async({page})=>{
 await tell(page,{note:'Synthetic retry',submit:false});
 await page.evaluate(()=>{const f=document.querySelector('#tellForm');f.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));f.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));});
 await expect(page.getByRole('heading',{name:'My Golf',exact:true})).toBeVisible();await count(page,1);expect(await journal(page)).toHaveLength(1);
 await tell(page,{note:'Synthetic quota failure',submit:false});
 await page.evaluate(key=>{const original=Storage.prototype.setItem;window.restoreWrite=()=>Storage.prototype.setItem=original;Storage.prototype.setItem=function(k,v){if(k===key)throw Error('Synthetic quota');return original.call(this,k,v);};},stateKey);
 await page.getByRole('button',{name:'Save to My Golf'}).click();await expect(page.locator('#tellForm [data-form-error]')).toContainText('Synthetic quota');await expect(page.locator('#tellForm textarea')).toHaveValue('Synthetic quota failure');await count(page,1);
 await page.evaluate(()=>window.restoreWrite());await page.getByRole('button',{name:'Save to My Golf'}).click();await count(page,2);expect(await journal(page)).toHaveLength(2);
});
test('Missing committed readback yields no credit; optional ledger failure leaves note safe',async({page})=>{
 await tell(page,{note:'Synthetic no readback',submit:false});
 await page.evaluate(key=>{const get=Storage.prototype.getItem,set=Storage.prototype.setItem;let skip=false;Storage.prototype.setItem=function(k,v){const result=set.call(this,k,v);if(k===key)skip=true;return result;};Storage.prototype.getItem=function(k){if(k===key&&skip){skip=false;return null;}return get.call(this,k);};},stateKey);
 await page.getByRole('button',{name:'Save to My Golf'}).click();await expect(page.getByText('Synthetic no readback')).toBeVisible();await count(page,0);expect(await journal(page)).toHaveLength(1);
 await page.reload();await tell(page,{note:'Synthetic ledger failure',submit:false});
 await page.evaluate(()=>{const original=IDBFactory.prototype.open;window.restoreLedger=()=>IDBFactory.prototype.open=original;IDBFactory.prototype.open=function(){window.syntheticLedgerAttempted=true;throw Error('Synthetic unavailable ledger');};});
 await page.getByRole('button',{name:'Save to My Golf'}).click();await expect(page.getByText('Synthetic ledger failure')).toBeVisible();
 // Wait for the optional attempt to reach the unavailable store, then inspect after restoring it.
 await page.waitForFunction(()=>window.syntheticLedgerAttempted===true);
 await page.evaluate(()=>window.restoreLedger());await count(page,0);expect(await journal(page)).toHaveLength(2);
 await page.reload();await expect(page.getByText('Synthetic ledger failure')).toBeVisible();await count(page,0);
});
async function clubFixture(page){
 await page.route('**/TIPClubhouse/**',async route=>{
  const pathname=new URL(route.request().url()).pathname;
  if(pathname==='/TIPClubhouse/')return route.fulfill({contentType:'text/html',body:'<!doctype html><html><body><section id="daily-touch"><p id="daily-touch-status"></p><div id="daily-touch-streak"><span id="daily-touch-current"></span></div><ul id="daily-touch-week"></ul></section><script type="module">import {mountDailyTouch} from "./components/daily-touch.mjs";mountDailyTouch();</script></body></html>'});
  if(pathname==='/TIPClubhouse/components/daily-touch.mjs')return route.fulfill({contentType:'text/javascript',body:readFileSync(new URL('./qa/clubhouse-0.5.2/daily-touch.mjs',import.meta.url),'utf8')});
  if(pathname.startsWith('/TIPClubhouse/vendor/tipcore-0.6.0/'))return route.fulfill({contentType:'text/javascript',body:readFileSync(new URL('./'+pathname.slice('/TIPClubhouse/'.length),import.meta.url),'utf8')});
  return route.abort();
 });
 await page.goto('/TIPClubhouse/');
}
test('Actual pinned Clubhouse 0.5.2 reader recognizes Coach plus v1 pilot as one touch; isolated contexts stay independent',async({page,browser})=>{
 await tell(page,{note:'Synthetic compact-card touch'});await count(page,1);
 await page.evaluate(async core=>{const {createEvent,createIndexedDBStore}=await import(core);const completedAt=new Date().toISOString();await createIndexedDBStore().record(await createEvent({productId:'tip7',activityType:'guided-session-completed',completionKey:'synthetic-pilot',completedAt}));},core);
 await count(page,2);await clubFixture(page);
 await expect(page.locator('#daily-touch')).toHaveAttribute('data-state','available');
 await expect(page.locator('#daily-touch-status')).toContainText("You've touched golf today.");
 await expect(page.locator('#daily-touch-current')).toHaveText('1');await expect(page.locator('.daily-touch__day.is-touched')).toHaveCount(1);
 const other=await browser.newContext({baseURL:'http://127.0.0.1:4173'});try{const separate=await other.newPage();await clubFixture(separate);await expect(separate.locator('#daily-touch-status')).toContainText('No local activity recorded today.');await expect(separate.locator('#daily-touch-current')).toHaveText('0');}finally{await other.close();}
});
test('Offline Coach shell includes approved Daily Touch modules',async({browser})=>{
 const context=await browser.newContext({baseURL:'http://127.0.0.1:4173',serviceWorkers:'allow'});try{
 const page=await context.newPage();await page.goto('http://127.0.0.1:4173/#/home');await page.evaluate(()=>navigator.serviceWorker.ready);await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await context.setOffline(true);await tell(page,{note:'Synthetic offline reflection'});await count(page,1);expect(await journal(page)).toHaveLength(1);
 }finally{await context.close();}
});

test('iPhone-sized WebKit: save just before/after ET midnight and recognize both days in the Clubhouse reader',async()=>{
 const browser=await webkit.launch();const context=await browser.newContext({...devices['iPhone 13'],baseURL:'http://127.0.0.1:4173',serviceWorkers:'block'});
 try{const page=await context.newPage();
  await page.clock.setFixedTime(new Date('2026-03-09T03:59:59.999Z'));
  await tell(page,{note:'Synthetic before DST midnight'});await count(page,1);
  await page.clock.setFixedTime(new Date('2026-03-09T04:00:00.000Z'));
  await tell(page,{type:'practice',drill:'v2:SK-001',note:'Synthetic after DST midnight'});await count(page,2);
  const {events,snapshot}=await ledger(page);expect(events.map(e=>e.participationDate).sort()).toEqual(['2026-03-08','2026-03-09']);expect(snapshot.summary.currentStreak).toBe(2);
  await clubFixture(page);await expect(page.locator('#daily-touch-current')).toHaveText('2');await expect(page.locator('.daily-touch__day.is-touched')).toHaveCount(2);
 }finally{await context.close();await browser.close();}
});
