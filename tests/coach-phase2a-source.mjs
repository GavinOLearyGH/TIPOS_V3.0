// Source-level regression suite for the isolated Coach preview. Run: node tests/coach-phase2a-source.mjs
import { readFileSync, existsSync } from 'node:fs';
const paths=[
  "coach-phase2a/design.css",
  "index.html",
  "coach-phase2a/crest.svg",
  "manifest.json",
  "coach-phase2a/coach.css",
  "coach-phase2a/state.js",
  "coach-phase2a/journal.js",
  "coach-phase2a/import-v2.js",
  "coach-phase2a/topics.js",
  "coach-phase2a/app.js",
  "coach-phase2a/register.js",
  "coach-phase2a/tip-shell-v1.1.css",
  "coach-phase2a/product-nav.js",
  "sw.js",
  "tipos-v3-legacy.html"
];
const files=Object.fromEntries(paths.map(path=>[path,readFileSync(new URL('../'+path,import.meta.url),'utf8')]));
const runTests=function(files){
  const assert=(v,m)=>{if(!v)throw new Error(m);passed.push(m)},passed=[];
  const clone=v=>JSON.parse(JSON.stringify(v));
  const data=new Map();
  let failWrite=false;
  const storage={getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>{if(failWrite)throw Error('quota');data.set(k,v)}};
  const moduleCache={};
  function loadModule(path){
    if(moduleCache[path])return moduleCache[path];
    let source=files[path],bindings={localStorage:storage,structuredClone:clone};
    if(!source)throw Error('missing '+path);
    source=source.replace(/import\s*\{([^}]+)\}\s*from\s*['"]\.\/([^'"]+)['"]\s*;/g,(_,names,relative)=>{
      const child=loadModule('coach-phase2a/'+relative);
      for(const name of names.split(',').map(s=>s.trim()))bindings[name]=child[name];
      return '';
    });
    const exports=[...source.matchAll(/export\s+(?:const|function|class)\s+(\w+)/g)].map(m=>m[1]);
    source=source.replace(/\bexport\s+(?=(?:const|function|class)\b)/g,'');
    const mod=new Function(...Object.keys(bindings),source+'\nreturn {'+exports.join(',')+'}')( ...Object.values(bindings));
    moduleCache[path]=mod; return mod;
  }
  const {TIPState,STORAGE_KEY,LEGACY_KEY,createDefaultState,createStore}=loadModule('coach-phase2a/state.js');
  const journal=loadModule('coach-phase2a/journal.js');
  const v2=loadModule('coach-phase2a/import-v2.js');
  const topics=loadModule('coach-phase2a/topics.js');
  assert(TIPState.get().journal.length===0,'Fresh state empty');
  assert(data.size===0,'Fresh read does not write');
  const old={...createDefaultState(),future:{opaque:[1,2]},journal:[{id:'arch',type:'tip7',title:'Day One',createdAt:'2026-01-01T12:00:00Z',activity:{durationSeconds:480},reflection:{text:'Historical'},extra:{unknown:true}},{id:'manual',type:'round',title:'Old round',createdAt:'2026-01-01T12:00:00Z',source:'v2-import',reflection:{text:'old',extra:'keep'},metrics:{score:80,unknown:42},topics:['oldTopic'],custom:['retain']}],tip7:{completed:[1,2],custom:'preserve'},tip9:{practices:{abc:{score:9}}}};
  const raw=JSON.stringify(old,null,4);
  storage.setItem(LEGACY_KEY,raw);
  storage.setItem('tip7_v02','other product');
  assert(JSON.stringify(TIPState.get())===JSON.stringify(old),'Read original V3 snapshot losslessly');
  assert(!data.has(STORAGE_KEY),'No premature migration write');
  const added=journal.addJournalEntry({title:'Reflection',type:'note',note:'new note',source:'coach-tell'});
  assert(journal.getJournal().some(e=>e.id===added.id&&e.reflection.text==='new note'),'Tell persisted');
  assert(data.get(LEGACY_KEY)===raw,'Original V3 bytes unchanged after write');
  assert(data.get('tip7_v02')==='other product','Independent product key unchanged');
  const migrated=TIPState.get();
  assert(JSON.stringify(migrated.tip7)===JSON.stringify(old.tip7)&&JSON.stringify(migrated.tip9)===JSON.stringify(old.tip9)&&JSON.stringify(migrated.future)===JSON.stringify(old.future),'Embedded progress and unknown snapshot fields preserved');
  assert(JSON.stringify(migrated.journal.find(e=>e.id==='arch'))===JSON.stringify(old.journal[0]),'Historical entry exact preservation');
  journal.updateJournalEntry('manual',{title:'Updated',reflection:{text:'updated',extra:'keep'}});
  const edited=TIPState.get().journal.find(e=>e.id==='manual');
  assert(edited.source==='v2-import'&&edited.custom[0]==='retain'&&edited.metrics.unknown===42&&edited.reflection.extra==='keep','Edit retains historical metadata');
  const backup=TIPState.exportSnapshot();
  journal.deleteJournalEntry(added.id);
  assert(!journal.getJournalEntry(added.id),'Delete removes Coach note');
  assert(TIPState.restoreSnapshot(backup).journal.some(e=>e.id===added.id),'Backup restore returns deleted note');
  assert(JSON.stringify(TIPState.get())===JSON.stringify(JSON.parse(backup)),'Restore exact full snapshot');
  const before=data.get(STORAGE_KEY);
  let rejected=false;try{TIPState.restoreSnapshot('{invalid')}catch(e){rejected=true}
  assert(rejected&&data.get(STORAGE_KEY)===before,'Invalid JSON rejected without change');
  rejected=false;try{TIPState.restoreSnapshot(JSON.stringify({version:'9',journal:[]}))}catch(e){rejected=true}
  assert(rejected&&data.get(STORAGE_KEY)===before,'Unsupported version rejected without change');
  failWrite=true;rejected=false;try{journal.addJournalEntry({note:'fail'})}catch(e){rejected=true}failWrite=false;
  assert(rejected&&data.get(STORAGE_KEY)===before,'Storage failure does not overwrite state');
  assert(createStore(storage).get().journal.length===TIPState.get().journal.length,'Reload/new store reads Coach copy');
  storage.setItem('tip_genesis_rounds',JSON.stringify([{id:'r1',createdAt:'2025-01-01',course:'Imported',score:91,note:'V2 round'}]));
  assert(v2.detectV2Data().available,'V2 detection');
  assert(v2.importV2FromThisDevice().imported===1,'V2 import adds entry');
  assert(v2.importV2FromThisDevice().imported===0,'V2 import idempotent');
  assert(data.get(LEGACY_KEY)===raw,'V2 import leaves original unchanged');
  storage.setItem(STORAGE_KEY,'{malformed');
  rejected=false;try{TIPState.get()}catch(e){rejected=true}
  assert(rejected&&data.get(STORAGE_KEY)==='{malformed','Malformed state blocked without overwriting');
  assert(TIPState.exportRaw(STORAGE_KEY)==='{malformed','Raw recovery retains original malformed bytes');
  TIPState.restoreSnapshot(backup);
  assert(data.get(LEGACY_KEY)===raw,'Recovery leaves original untouched');
  assert(topics.topics.length===8&&new Set(topics.topics.map(t=>t.id)).size===8,'Eight unique curated topics');
  const disk=new Map();
  const mkEl=()=>({innerHTML:'',textContent:'',hidden:false,dataset:{},listeners:{},setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},focus(){},addEventListener(k,cb){this.listeners[k]=cb},querySelector(){return mkEl()},showModal(){this.open=true},close(){this.open=false}});
  const els=Object.fromEntries(['view','status','entryDialog','entryDialogBody','restoreFile'].map(n=>[n,mkEl()]));
  const nav=['home','golfer','settings'].map(n=>Object.assign(mkEl(),{dataset:{nav:n}}));
  const doc={getElementById:id=>els[id],querySelectorAll:()=>nav};
  const loc={hash:'#/home'},win={addEventListener(k,cb){this[k]=cb},scrollTo(){}};
  const app=files['coach-phase2a/app.js'].replace(/import\s*\{([^}]+)\}\s*from\s*['"]\.\/([^'"]+)['"]\s*;/g,'');
  const bind={...moduleCache['coach-phase2a/state.js'],...journal,...v2,topics:topics.topics,document:doc,location:loc,window:win,setTimeout:()=>1,clearTimeout:()=>{},confirm:()=>true,FormData:class{constructor(form){this.data=form.values}get(k){return this.data[k]??null}getAll(k){return this.data[k]??[]}}};
  const api=new Function(...Object.keys(bind),app+'\nreturn {render,currentRoute,payload,entryCard,entryIsArchive}')( ...Object.values(bind));
  assert(els.view.innerHTML.includes('Tell Coach')&&els.view.innerHTML.includes('Ask Coach')&&els.view.innerHTML.includes('Explore'),'Home renders three standalone actions');
  for(const route of ['tell','ask','explore','golfer','settings','tip','journal','ask/swing','explore/stretch','invalid']){
    loc.hash='#/'+route;api.render();assert(els.view.innerHTML.length>100,'Route renders: '+route);
  }
  assert(api.entryIsArchive(old.journal[0]),'Archived training entries read-only');
  assert(!api.entryCard({type:'note',title:'<img onerror=x>',reflection:{text:'<script>bad</script>'},id:'x'}).includes('<script>'),'Journal output escapes HTML');
  const form={values:{note:'New round reflection',type:'round',title:'Test',metric_score:'82',topics:['contact']}};
  const p=api.payload(form,null);
  assert(p.reflection.text==='New round reflection'&&p.metrics.score===82&&p.topics[0]==='contact','Structured optional reflection payload');
  rejected=false;try{api.payload({values:{note:'  ',type:'note'}},null)}catch(e){rejected=true}
  assert(rejected,'Whitespace-only reflection rejected');
  const editPayload=api.payload({values:{note:'Edit',type:'round',title:'Edit',metric_score:'80',topics:[]}},old.journal[1]);
  assert(editPayload.metrics.unknown===42&&editPayload.topics.includes('oldTopic')&&editPayload.reflection.extra==='keep','Form preserves unknown details during edit');
  const shell=files['sw.js'].match(/const SHELL=\[(.*?)\];/)[1].match(/'([^']+)'/g).map(x=>x.slice(1,-1));
  assert(shell.every(path=>path==='./'||existsSync(new URL('../'+path.slice(2),import.meta.url))),'Service worker precache paths exist');
  assert(!files['sw.js'].includes("caches.match(event.request)")&&files['sw.js'].includes('!allowed.has(url.pathname)'),'SW only handles explicit Coach paths');
  assert(files['sw.js'].includes("k===OLD_CACHE||k.startsWith('tip-coach-phase2a-')"),'SW restricts cache deletion');
  assert(files['index.html'].includes('M3 2.5 Q7.5 5.2 12 2.5')&&!files['index.html'].includes('./js/app.js'),'Approved crest and no legacy engine import');
  assert(files['tipos-v3-legacy.html'].includes('./js/app.js'),'Legacy shell retained');
  const manifest=JSON.parse(files['manifest.json']);
  assert(manifest.name==='TIPCoach — The Irish Par'&&manifest.short_name==='TIPCoach','Canonical manifest name');
  assert(manifest.id==='./'&&manifest.scope==='./'&&manifest.start_url==='./#/home','Manifest installed identity/routes retained');
  assert(manifest.icons.every(icon=>existsSync(new URL('../'+icon.src.slice(2),import.meta.url))),'Manifest icon assets exist');
  assert(files['index.html'].includes('<title>TIPCoach | The Irish Par</title>')&&files['index.html'].includes('data-tip-design-version="1.1.0"'),'Canonical browser title and design version');
  assert(files['index.html'].includes('aria-controls="tip-product-navigation"')&&files['index.html'].includes('aria-current="page"'),'Product menu disclosure and current item');
  assert(files['index.html'].includes('identity/favicon.ico')&&files['index.html'].includes('apple-touch-icon.png'),'Master favicon and Apple icon declared');
  assert(files['coach-phase2a/tip-shell-v1.1.css'].includes('--tip-header-height:64px')&&files['coach-phase2a/tip-shell-v1.1.css'].includes('--tip-header-gutter:16px'),'V1.1 geometry tokens');
  assert(files['coach-phase2a/product-nav.js'].includes('dirtyForms')&&files['coach-phase2a/product-nav.js'].includes('event.preventDefault()'),'Unsaved reflection protection in product disclosure');
  return passed;
};
const passed=runTests(files);
console.log(passed.map(label=>'PASS '+label).join('\n'));
console.log(passed.length+' checks passed');
