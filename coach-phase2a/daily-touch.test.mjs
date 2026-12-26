import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {coachCompletion,createMemoryStore,createEvent,validateEvent,participationDate,nextMidnightET} from './vendor/tipcore-0.6.0/daily-touch/1.1.0/index.mjs';
import {registry} from './vendor/tipcore-0.6.0/registry/products.generated.mjs';
const root=new URL('../',import.meta.url),pin=JSON.parse(readFileSync(new URL('coach-phase2a/vendor/tipcore-0.6.0/PIN.json',root)));
const completedAt='2026-12-26T05:00:00.000Z',now=Date.parse(completedAt);
const facts={directUserAction:true,newCompletion:true,persistedAndValidated:true,normalExperience:true,newEntry:true,notePresent:true,source:'coach-tell',entryType:'note',completionKey:'jrn_synthetic_1',completedAt,validDrill:false};
test('Pinned TIPCore V0.6.0 and registry bytes match the approved Clubhouse release manifest',()=>{
 assert.equal(pin.sourceCommit,'90742ca6af1aefd2ae278f22c191b10de22aaaf1');assert.equal(pin.dailyTouchVersion,'1.1.0');assert.equal(registry.registryVersion,'2.0.0');
 for(const f of pin.files)assert.equal(createHash('sha256').update(readFileSync(new URL(f.path,root))).digest('hex'),f.sha256,f.path);
 const sw=readFileSync(new URL('sw.js',root),'utf8');for(const f of pin.files)assert.ok(sw.includes('./'+f.path),f.path);
 const fixture=readFileSync(new URL('./qa/clubhouse-0.5.2/daily-touch.mjs',import.meta.url));
 const gitBlob=createHash('sha1').update('blob '+fixture.length+'\0').update(fixture).digest('hex');
 assert.equal(gitBlob,'265070697ad24fda6987dfab7d1741f4742b0755');
});
test('Only new validated direct notes and drill practice qualify; seven private-safe fields',async()=>{
 for(const entryType of ['note','round','practice','lesson']){
  const event=await coachCompletion({...facts,entryType},{now});
  assert.equal(event.activityType,'coaching-journal-entry');assert.equal(event.contractVersion,'1.1.0');assert.equal(event.productId,'tipcoach');assert.equal(event.pillarId,'tipos');
  assert.deepEqual(Object.keys(event).sort(),['activityType','completedAt','contractVersion','eventId','participationDate','pillarId','productId']);
  assert.ok(!JSON.stringify(event).includes(facts.completionKey));assert.ok(validateEvent(event,now));
 }
 const drill=await coachCompletion({...facts,source:'coach-drill',entryType:'practice',validDrill:true},{now});
 assert.equal(drill.activityType,'drill-completed');
 for(const change of [{entryType:'equipment'},{entryType:'tip7'},{entryType:'tip9'},{entryType:'session'},{source:'v2-import'},{source:'manual'},{source:'generated'},{source:'coach-drill',entryType:'practice',validDrill:false},{source:'coach-drill',entryType:'note',validDrill:true},...['directUserAction','newCompletion','persistedAndValidated','normalExperience','newEntry','notePresent'].map(key=>({[key]:false}))])assert.equal(await coachCompletion({...facts,...change},{now}),null,JSON.stringify(change));
});
test('Stable identity and timestamp: duplicates or conflicting retries never overwrite',async()=>{
 const store=createMemoryStore(),event=await coachCompletion(facts,{now});
 assert.equal((await store.record(event,{now})).status,'recorded');
 assert.equal((await store.record(await coachCompletion(facts,{now}),{now})).status,'duplicate');
 const later=now+1000,retry=await coachCompletion({...facts,completedAt:new Date(later).toISOString()},{now:later});
 assert.equal(retry.eventId,event.eventId);assert.equal((await store.record(retry,{now:later})).status,'conflict');
 const pilot=await createEvent({productId:'tip7',activityType:'guided-session-completed',completionKey:'synthetic-pilot',completedAt},{now});
 assert.equal(pilot.contractVersion,'1.0.0');assert.equal((await store.record(pilot,{now})).status,'recorded');
 const {summary}=await store.read({now:later});assert.equal(summary.totalActivities,2);assert.equal(summary.totalParticipationDays,1);assert.equal(summary.currentStreak,1);
 assert.deepEqual(summary.today.productIds,['tipcoach','tip7']);
 assert.equal((await createMemoryStore().read({now})).summary.totalParticipationDays,0);
});
test('Eastern midnight and both DST changes use the shared civil calendar',()=>{
 for(const [before,after,day1,day2] of [
  ['2026-12-26T04:59:59.999Z','2026-12-26T05:00:00.000Z','2026-12-25','2026-12-26'],
  ['2026-03-08T04:59:59.999Z','2026-03-08T05:00:00.000Z','2026-03-07','2026-03-08'],
  ['2026-03-09T03:59:59.999Z','2026-03-09T04:00:00.000Z','2026-03-08','2026-03-09'],
  ['2026-11-01T03:59:59.999Z','2026-11-01T04:00:00.000Z','2026-10-31','2026-11-01'],
  ['2026-11-02T04:59:59.999Z','2026-11-02T05:00:00.000Z','2026-11-01','2026-11-02']
 ]){assert.equal(participationDate(Date.parse(before)),day1);assert.equal(participationDate(Date.parse(after)),day2);assert.equal(nextMidnightET(Date.parse(before)),Date.parse(after));}
});

test('Application save boundary: real state/journal logic, direct submit guard, readback and optional ledger failure',async()=>{
 const files=name=>readFileSync(new URL('./'+name,import.meta.url),'utf8');
 const strip=s=>s.replace(/import\s*\{[^}]+\}\s*from\s*['"][^'"]+['"]\s*;/g,'').replace(/\bexport\s+(?=(?:function|const)\b)/g,'');
 const disk=new Map();let failWrite=false,dropWrite=false;
 const localStorage={getItem:k=>disk.get(k)??null,setItem(k,v){if(failWrite)throw Error('quota');if(!dropWrite)disk.set(k,v);}};
 const state=new Function('localStorage',strip(files('state.js'))+'\nreturn {TIPState,STORAGE_KEY,LEGACY_KEY,createDefaultState}')(localStorage);
 const journal=new Function('TIPState',strip(files('journal.js'))+'\nreturn {getJournal,addJournalEntry,updateJournalEntry,deleteJournalEntry}')(state.TIPState);
 const original={...state.createDefaultState(),journal:[{id:'legacy_opaque',type:'note',source:'coach-tell',reflection:{text:'old'}}],tip7:{completed:[1]},tip9:{practices:{a:9}},other:{exact:true}};
 disk.set(state.LEGACY_KEY,JSON.stringify(original));
 const el=()=>({innerHTML:'',hidden:false,textContent:'',listeners:{},dataset:{},addEventListener(k,v){this.listeners[k]=v;},querySelector(){return this.error??=(el());},focus(){},setAttribute(){}});
 const els=Object.fromEntries(['view','status','entryDialog','entryDialogBody','restoreFile'].map(k=>[k,el()]));
 const location={hash:'#/home'},store=createMemoryStore(),pending=[],received=[];let unavailable=false;
 const importDailyTouch=()=>({then(fn){const p=Promise.resolve().then(()=>fn({coachCompletion:async facts=>{received.push(facts);return coachCompletion(facts);},createIndexedDBStore:()=>unavailable?{record:async()=>{throw Error('unavailable')}}:store}));pending.push(p.catch(()=>{}));return p;}});
 const app=strip(files('app.js')).replace("import('./vendor/tipcore-0.6.0/daily-touch/1.1.0/index.mjs')",'importDailyTouch()');
 const bindings={...state,...journal,document:{getElementById:k=>els[k]},location,window:{addEventListener(){},scrollTo(){}},getFavorites:()=>[],getDrill:id=>id==='valid'?{id:'valid',title:'Test drill',dimension:'Swing'}:null,renderAskCard:()=>'',renderDrillResults:()=>'',setTimeout:()=>0,clearTimeout:()=>{},importDailyTouch,FormData:class{constructor(form){this.values=form.values;}get(k){return this.values[k]??null;}getAll(){return[];}}};
 const api=new Function(...Object.keys(bindings),app+'\nreturn {save}')( ...Object.values(bindings));
 const submit=(type='note',note='x',drillId='',date='2020-01-01T12:00')=>{location.hash='#/tell/'+drillId;const form=Object.assign(el(),{id:'tellForm',dataset:{drillId},values:{type,note,createdAt:date}});const fire=()=>els.view.listeners.submit({target:form,preventDefault(){}});return {form,fire};};
 const flush=async()=>{await Promise.all(pending);return (await store.read()).summary.totalActivities;};
 assert.equal(await flush(),0);
 const first=submit();first.fire();first.fire();assert.equal(await flush(),1);assert.equal(journal.getJournal().length,2);assert.equal(received[0].completionKey,journal.getJournal().find(e=>e.id!=='legacy_opaque').id);assert.ok(Date.parse(received[0].completedAt)>Date.parse('2020-01-01'));
 for(const type of ['round','practice','lesson'])submit(type).fire();
 submit('practice','completed','valid').fire();assert.equal(await flush(),5);assert.equal(received.at(-1).source,'coach-drill');assert.equal(received.at(-1).validDrill,true);
 for(const [type,note,id] of [['equipment','equipment',''],['equipment','equipment','valid'],['note','   ',''],['practice','invalid','invalid']])submit(type,note,id).fire();
 assert.equal(await flush(),5);
 const before=journal.getJournal().length;failWrite=true;const retry=submit();retry.fire();assert.equal(journal.getJournal().length,before);assert.equal(await flush(),5);failWrite=false;retry.fire();assert.equal(await flush(),6);
 dropWrite=true;submit().fire();assert.equal(await flush(),6);dropWrite=false;
 unavailable=true;submit('note','ledger failure').fire();assert.equal(await flush(),6);assert.ok(journal.getJournal().some(e=>e.reflection.text==='ledger failure'));unavailable=false;
 const existing=journal.getJournal().find(e=>e.id==='legacy_opaque');api.save(submit('note','edit').form,existing);journal.addJournalEntry({type:'note',source:'coach-tell',note:'generated'});assert.equal(await flush(),6);
 assert.equal(disk.get(state.LEGACY_KEY),JSON.stringify(original));assert.deepEqual(state.TIPState.get().tip7,original.tip7);assert.deepEqual(state.TIPState.get().tip9,original.tip9);assert.deepEqual(state.TIPState.get().other,original.other);
});
