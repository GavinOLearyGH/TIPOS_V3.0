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
  "coach-phase2a/drills.js",
  "coach-phase2a/drill-view.js",
  "coach-phase2a/developed-drills.js",
  "coach-phase2a/pilot-drills.js",
  "coach-phase2a/swing-originals.js",
  "coach-phase2a/swing-families-01-04.js",
  "coach-phase2a/swing-families-05-08.js",
  "coach-phase2a/swing-families-09-12.js",
  "coach-phase2a/swing-search-metadata.js",
  "coach-phase2a/skill-originals.js",
  "coach-phase2a/skill-families-01-03.js",
  "coach-phase2a/skill-families-04-06.js",
  "coach-phase2a/skill-families-07-09.js",
  "coach-phase2a/skill-families-10-12.js",
  "coach-phase2a/skill-families-13-15.js",
  "coach-phase2a/skill-families-16-18.js",
  "coach-phase2a/skill-search-metadata.js",
  "coach-phase2a/stretch-originals.js",
  "coach-phase2a/stretch-tip7-movements.js",
  "coach-phase2a/stretch-families-01-03.js",
  "coach-phase2a/stretch-families-04-07.js",
  "coach-phase2a/stretch-search-metadata.js",
  "coach-phase2a/strength-originals.js",
  "coach-phase2a/strength-tip7-movements.js",
  "coach-phase2a/strength-families-01-04.js",
  "coach-phase2a/strength-families-05-08.js",
  "coach-phase2a/strength-search-metadata.js",
  "coach-phase2a/drill-search-metadata.js",
  "coach-phase2a/ask-guidance.js",
  "coach-phase2a/coaching-experience.js",
  "coach-phase2a/phase4d-handoffs.js",
  "js/coach/library.js",
  "js/coach/library-search-signals.js",
  "js/coach/legacy-library-data.js",
  "js/tip7/tip7-data.js",
  "coach-phase2a/app.js",
  "coach-phase2a/register.js",
  "coach-phase2a/tip-shell-v1.1.css",
  "coach-phase2a/product-nav.js",
  "sw.js",
  "tipos-v3-legacy.html"
];
const files=Object.fromEntries(paths.map(path=>[path,readFileSync(new URL('../'+path,import.meta.url),'utf8')]));
const runTests=function(files,fileExists){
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
    source=source.replace(/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]\s*;/g,(_,names,relative)=>{
      const parts=path.split('/');parts.pop();for(const piece of relative.split('/')){if(piece==='..')parts.pop();else if(piece!=='.')parts.push(piece);}
      const child=loadModule(parts.join('/'));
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
  const drills=loadModule('coach-phase2a/drills.js');
  const drillView=loadModule('coach-phase2a/drill-view.js');
  const developed=loadModule('coach-phase2a/developed-drills.js');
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
  const nav=['home','golfer','favorites'].map(n=>Object.assign(mkEl(),{dataset:{nav:n}}));
  const doc={getElementById:id=>els[id],querySelectorAll:()=>nav};
  const loc={hash:'#/home'},win={addEventListener(k,cb){this[k]=cb},scrollTo(){}};
  const app=files['coach-phase2a/app.js'].replace(/import\s*\{([^}]+)\}\s*from\s*['"]\.\/([^'"]+)['"]\s*;/g,'');
  const bind={...moduleCache['coach-phase2a/state.js'],...journal,...v2,...drills,...drillView,...developed,...loadModule('coach-phase2a/coaching-experience.js'),topics:topics.topics,document:doc,location:loc,window:win,setTimeout:()=>1,clearTimeout:()=>{},confirm:()=>true,FormData:class{constructor(form){this.data=form.values}get(k){return this.data[k]??null}getAll(k){return this.data[k]??[]}}};
  const api=new Function(...Object.keys(bind),app+'\nreturn {render,currentRoute,payload,entryCard,entryIsArchive}')( ...Object.values(bind));
  assert(els.view.innerHTML.includes('<h1>Ask TIP</h1>')&&els.view.innerHTML.includes('class="tip-card explore-entry"')&&!els.view.innerHTML.includes('Tell Coach'),'Home makes Ask TIP primary, Explore secondary');
  for(const route of ['tell','ask','explore','golfer','settings','tip','journal','ask/swing','explore/stretch','invalid']){
    loc.hash='#/'+route;api.render();assert(els.view.innerHTML.length>100,'Route renders: '+route);
  }
  const navBefore=[storage.getItem(STORAGE_KEY),storage.getItem(LEGACY_KEY)];
  assert(!files['index.html'].includes('class="bottom-nav"')&&!files['coach-phase2a/coach.css'].includes('.bottom-nav'),'Footer removed from shell and styles');
  for(const route of ['home','ask','explore','explore/saved','golfer','settings','favorites','drill/v2%3ASW-021/favorites','drill/v2%3ASK-001/golfer','tell/v2%3ASW-021/favorites','tell//golfer']){
    loc.hash='#/'+route;api.render();assert(els.view.innerHTML.length>100,'Contextual route renders: '+route);
    assert(!els.view.innerHTML.includes('Primary navigation'),'No footer on '+route);
  }
  for(const [route,active] of [['explore','explore'],['explore/saved','explore/saved'],['favorites','explore/saved']]){
    loc.hash='#/'+route;api.render();
    assert(els.view.innerHTML.includes('<h1>Explore</h1>')&&els.view.innerHTML.includes('href="#/'+active+'" aria-current="page"')&&els.view.innerHTML.includes('aria-label="Explore drills"')&&(els.view.innerHTML.match(/aria-current="page"/g)||[]).length===1,'Explore tab and backwards-compatible active state: '+route);
  }
  loc.hash='#/golfer';api.render();
  assert(els.view.innerHTML.includes('Add note')&&els.view.innerHTML.includes('#/settings')&&els.view.innerHTML.includes('Settings &amp; backups'),'My Golf keeps Note and Settings access');
  loc.hash='#/favorites';api.render();
  assert(els.view.innerHTML.includes('Saved drills')&&els.view.innerHTML.includes('No saved drills yet')&&els.view.innerHTML.includes('#/explore'),'Saved drill empty state links to catalog');
  assert(JSON.stringify(navBefore)===JSON.stringify([storage.getItem(STORAGE_KEY),storage.getItem(LEGACY_KEY)]),'Navigation never writes saved data');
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
  assert(shell.every(path=>path==='./'||fileExists(path.slice(2))),'Service worker precache paths exist');
  assert(!files['sw.js'].includes("caches.match(event.request)")&&files['sw.js'].includes('!allowed.has(url.pathname)'),'SW only handles explicit Coach paths');
  assert(files['sw.js'].includes("k===OLD_CACHE||k.startsWith('tip-coach-phase2a-')"),'SW restricts cache deletion');
  assert(files['index.html'].includes('M3 2.5 Q7.5 5.2 12 2.5')&&!files['index.html'].includes('./js/app.js'),'Approved crest and no legacy engine import');
  assert(files['tipos-v3-legacy.html'].includes('./js/app.js'),'Legacy shell retained');
  assert(drills.DRILLS.length===477&&new Set(drills.DRILLS.map(x=>x.id)).size===477,'Full original 477 unique-ID catalog');
  assert(JSON.stringify(drills.countByDimension)===JSON.stringify({Swing:102,Skill:183,Stretch:93,Strength:99}),'All four dimension counts preserved');
  for(const [query,dimension,expected] of [
    ['I keep slicing my driver to the right','Swing','Driver Start Line'],
    ['I hit my irons fat and thin','Swing','Brush After Ball'],
    ['I keep three-putting from twenty feet','Skill','Lag Ladder'],
    ['I miss short putts','Skill','Gate Putting Narrow'],
    ['My swing feels rushed','Swing','Rope Swing Drill'],
    ['My hips feel stiff','Stretch','90/90 Hips'],
    ['I drove well but I miss short putts','Skill','Gate Putting Narrow']
  ]){
    const rows=drills.searchDrills({query,issue:true});
    assert(rows.length>0&&rows.length<100&&rows.slice(0,5).some(x=>x.title===expected)&&rows[0].dimension===dimension&&(query.includes('driver')?rows.slice(0,5).every(x=>['Swing','Skill'].includes(x.dimension)):rows.slice(0,5).every(x=>x.dimension===dimension)),'Relevant bounded matches: '+query);
  }
  assert(drills.searchDrills({query:'fat',issue:true}).every(x=>x.dimension==='Swing'),'Fat does not match fatigue');
  assert(drills.searchDrills({query:'Brush After Ball'})[0].id==='v2:SW-021','Exact drill title ranks first');
  assert(drills.searchDrills({query:'zzzzunlikely',issue:true}).length===0,'Unrecognized issue returns no matches');
  assert(drills.searchDrills({query:'I need help',issue:true}).length===0,'Stopwords alone do not match catalog');
  assert(drills.searchDrills({dimension:'Skill',location:'green',maxMinutes:'5'}).every(x=>x.dimension==='Skill'&&x.duration<=5&&x.locations.some(l=>/green/i.test(l))),'Dimension location and duration combined');
  const oldBytes=storage.getItem(LEGACY_KEY),beforeFavorites=TIPState.get();
  assert(drills.toggleFavorite(TIPState,'v2:SW-021')===true,'Save original drill ID to Coach snapshot');
  assert(drills.getFavorites(TIPState.get()).includes('v2:SW-021'),'Saved drill persists');
  assert(JSON.stringify(TIPState.get().journal)===JSON.stringify(beforeFavorites.journal)&&JSON.stringify(TIPState.get().tip7)===JSON.stringify(beforeFavorites.tip7)&&storage.getItem(LEGACY_KEY)===oldBytes,'Favourites do not alter historical journal or original state');
  const favBackup=TIPState.exportSnapshot();drills.toggleFavorite(TIPState,'v2:SW-021');TIPState.restoreSnapshot(favBackup);
  assert(drills.getFavorites(TIPState.get()).includes('v2:SW-021'),'Favourites included in export and restore');
  assert(drills.toggleFavorite(TIPState,'v2:SW-021')===false&&drills.getFavorites(TIPState.get()).length===0,'Remove favourite');
  const detail=drillView.renderDrillDetail('v2:SW-021','ask',[]);
  assert(detail.includes('Brush After Ball')&&detail.includes('What to do')&&detail.includes('Success criteria')&&detail.includes('Add note'),'Original drill detail and reflection link');
  assert(drillView.renderDrillResults({query:'I have knee pain',dimension:'All',location:'',maxMinutes:'',limit:24},[],'ask').includes('Start with professional advice'),'Pain issue does not recommend exercises');
  for(const route of ['ask/topics','explore/topics','favorites','drill/v2%3ASW-021/ask','tell/v2%3ASW-021']){
    loc.hash='#/'+route;api.render();assert(els.view.innerHTML.length>100,'New drill route renders: '+route);
  }
  const manifest=JSON.parse(files['manifest.json']);
  assert(manifest.name==='TIPCoach — The Irish Par'&&manifest.short_name==='TIPCoach','Canonical manifest name');
  assert(manifest.id==='./'&&manifest.scope==='./'&&manifest.start_url==='./#/home','Manifest installed identity/routes retained');
  assert(manifest.icons.every(icon=>fileExists(icon.src.slice(2))),'Manifest icon assets exist');
  assert(files['index.html'].includes('<title>TIPCoach | The Irish Par</title>')&&files['index.html'].includes('data-tip-design-version="1.1.0"'),'Canonical browser title and design version');
  assert(files['index.html'].includes('aria-controls="tip-product-navigation"')&&files['index.html'].includes('aria-current="page"'),'Product menu disclosure and current item');
  assert(files['index.html'].includes('identity/favicon.ico')&&files['index.html'].includes('apple-touch-icon.png'),'Master favicon and Apple icon declared');
  assert(files['coach-phase2a/tip-shell-v1.1.css'].includes('--tip-header-height:64px')&&files['coach-phase2a/tip-shell-v1.1.css'].includes('--tip-header-gutter:16px'),'V1.1 geometry tokens');
  assert(files['coach-phase2a/product-nav.js'].includes('dirtyForms')&&files['coach-phase2a/product-nav.js'].includes('event.preventDefault()'),'Unsaved reflection protection in product disclosure');
  const guidance=loadModule('coach-phase2a/ask-guidance.js');
  loc.hash='#/home';api.render();
  assert(els.view.innerHTML.indexOf('id="askTipForm"')<els.view.innerHTML.indexOf('class="tip-card explore-entry"'),'Ask TIP is first; Explore follows');
  assert(els.view.innerHTML.includes('href="#/golfer"')&&els.view.innerHTML.includes('Notes &amp; history')&&!els.view.innerHTML.includes('Tell Coach')&&!els.view.innerHTML.includes('Share your experience')&&!els.view.innerHTML.includes('>Add note<'),'Journal kept accessible without a homepage journaling prompt');
  assert((els.view.innerHTML.match(/<textarea /g)||[]).length===1&&!els.view.innerHTML.includes('name="dimension"'),'One question field, no initial filters');
  const askStorage=storage.getItem(STORAGE_KEY);
  els.view.listeners.submit({target:{id:'askTipForm',values:{query:'I hit my irons fat'}},preventDefault(){}});
  assert(els.view.innerHTML.includes('TIP Says')&&els.view.innerHTML.includes('Your next step')&&els.view.innerHTML.includes('Recommended drills')&&els.view.innerHTML.includes('Brush After Ball'),'Homepage submits directly to guidance and real drill matches');
  assert((els.view.innerHTML.match(/class="drill-row"/g)||[]).length===3,'Three initial drill recommendations');
  assert(els.view.innerHTML.includes('/home"')&&els.view.innerHTML.includes('See more related drills'),'Home drill return route and full result expansion');
  assert(storage.getItem(STORAGE_KEY)===askStorage&&storage.getItem(LEGACY_KEY)===raw,'Asking does not write to Journal or legacy state');
  for(const [q,term] of [['I hit my irons fat','low point'],['I keep slicing','clubface'],['I keep three-putting','distance'],['I miss short putts','direction'],['My swing feels rushed','rhythm'],['Improve my putting','pace']]){
    const answer=guidance.getAskGuidance(q,drills.searchDrills({query:q,issue:true}));
    assert(answer.kind==='issue'&&(answer.body+' '+answer.focus).toLowerCase().includes(term)&&answer.focus.length>10,'Curated answer and next step: '+q);
  }
  const unknown=drillView.renderDrillResults({query:'zzzzunlikely',dimension:'All',location:'',maxMinutes:'',limit:3},[],'ask');
  assert(unknown.includes('specific answer')&&!unknown.includes('class="drill-row"'),'Unknown question asks for clarification, no invented drill');
  assert(!drillView.renderDrillResults({query:'???',dimension:'All',location:'',maxMinutes:'',limit:3},[],'ask').includes('class="drill-row"'),'Punctuation-only question returns no drills');
  const safety=drillView.renderDrillResults({query:'I have knee pain',dimension:'All',location:'',maxMinutes:'',limit:3},[],'ask');
  assert(safety.includes('Start with professional advice')&&!safety.includes('class="drill-row"'),'Pain route provides no exercise recommendations');
  assert(guidance.getAskGuidance('How can I make better decisions on the course?').kind==='topic','Existing curated general questions answer directly');
  assert(files['index.html'].includes('viewport-fit=contain')&&files['index.html'].includes('name="apple-mobile-web-app-status-bar-style" content="default"'),'Safe non-edge-to-edge viewport and nontranslucent standalone status bar');
  assert(files['coach-phase2a/coach.css'].includes('padding-block-start:var(--coach-header-safe-top)'),'Safe-area padding outside V1.1 header row');
  assert(shell.includes('./coach-phase2a/ask-guidance.js'),'Curated answers cached offline');
  // 3C pilot and complete 3D.1 Swing library; no catalog/storage mutation.
  const pilotIds=["v2:SW-021","v2:SW-022","v2:SW-024","v2:SW-015","v2:SW-018","v2:SW-026","v2:SW-027","v2:SW-025","v2:SW-003","v2:SW-006","v2:SW-011","v2:SWX-12-01","v2:SK-001","v2:SK-004","v2:SK-009","v2:SK-012","v2:SK-016","v2:SK-041","v2:SK-027","v2:SK-045","v2:SK-047","v2:SK-061","v2:SK-053","v2:SK-070","v2:MB-005","v2:MB-002","v3:movement:ankle-rocks","v2:ST-001","v2:ST-010","v2:ST-004"];
  const swingIds=drills.DRILLS.filter(x=>x.dimension==='Swing').map(x=>x.id);
  const skillIds=drills.DRILLS.filter(x=>x.dimension==='Skill').map(x=>x.id);
  const stretchIds=drills.DRILLS.filter(x=>x.dimension==='Stretch').map(x=>x.id);
  const strengthIds=drills.DRILLS.filter(x=>x.dimension==='Strength').map(x=>x.id);
  const allDeveloped=[...new Set([...pilotIds,...swingIds,...skillIds,...stretchIds,...strengthIds])];
  assert(swingIds.length===102&&Object.keys(developed.DEVELOPED_DRILLS).sort().join('|')===allDeveloped.slice().sort().join('|'),'Exactly 477 developed original IDs across all four dimensions');
  assert(developed.getDevelopedDrill('constructor')===null&&developed.getDevelopedDrill('not-a-drill')===null,'Unknown IDs cannot resolve overlay');
  const catalogBefore=JSON.stringify(drills.DRILLS),coachBefore=storage.getItem(STORAGE_KEY),legacyBefore=storage.getItem(LEGACY_KEY);
  for(const [id,expectedDose,expectedGoal] of [['v2:SW-021',9,'6 of 9'],['v2:SK-001',15,'12 of 15']]){
    const original=drills.getDrill(id),draft=developed.getDevelopedDrill(id);
    assert(draft.id===id&&draft.status==='Developed preview'&&draft.revision==='3B.2','Stable ID and honest review status: '+id);
    assert((original.dose.balls??original.dose.putts)===expectedDose&&original.dose.sets===3&&draft.successTarget===expectedGoal,'Original dose and coherent pilot scoring: '+id);
    assert(['summary','purpose','location','duration','recommendation','cue','successTarget','successLabel','easier','harder','transfer','safety','journalPrompt'].every(k=>typeof draft[k]==='string'&&draft[k].trim().length>0)&&['equipment','practice','setup','execution','notice','success','reset'].every(k=>Array.isArray(draft[k])&&draft[k].length>=2),'Content fields populated: '+id);
    assert(draft.setup.every(s=>s.title&&s.text)&&draft.execution.every(s=>s.title&&s.text)&&draft.setup.length===3&&draft.execution.length===4,'Explicit numbered setup and execution: '+id);
    const html=drillView.renderDrillDetail(id,'home',[id]);
    for(const label of ['Why this drill?','Practice plan','What you need','Before you start','Set up','What to do','TIP Says','Success criteria','What to notice','If it goes wrong','Adjust the practice','Take it to the course','How did it go?']){
      assert(html.includes(label),'Developed section '+label+' for '+id);
    }
    assert(html.includes('Professional review pending.')&&html.includes(expectedGoal)&&html.includes('aria-pressed="true"')&&html.includes('#/tell/'+encodeURIComponent(id))&&html.includes('#/home'),'Preview, original ID reflection and favorite navigation: '+id);
    assert(html.indexOf('Before you start')<html.indexOf('Set up')&&html.indexOf('Set up')<html.indexOf('What to do'),'Safety before setup and execution: '+id);
    loc.hash='#/tell/'+encodeURIComponent(id);api.render();
    assert(els.view.innerHTML.includes(draft.journalPrompt.replaceAll('&','&amp;')),'New prompt is presentation only: '+id);
  }
  assert(drills.DRILLS.filter(x=>developed.getDevelopedDrill(x.id)).length===477,'Every catalog entry has a developed overlay');
  const unknownHtml=drillView.renderDrillDetail('not-a-drill','explore',[]);
  assert(unknownHtml.includes('Drill unavailable')&&!unknownHtml.includes('data-content-revision'),'Unknown ID still safe; all valid IDs developed');
  assert(JSON.stringify(drills.DRILLS)===catalogBefore&&drills.DRILLS.length===477,'All 477 underlying records unchanged by rendering');
  assert(storage.getItem(STORAGE_KEY)===coachBefore&&storage.getItem(LEGACY_KEY)===legacyBefore,'Pilot detail and forms do not write any storage');
  const gate=drillView.renderDrillDetail('v2:SK-001','ask',[]);
  assert(gate.includes('a gate for the ball, not the putter head')&&gate.includes('finish separately')&&gate.includes('12 of 15'),'Ball gate resolves original ambiguity and separates start from finish');
  const brush=drillView.renderDrillDetail('v2:SW-021','explore',[]);
  assert(brush.includes('three sets of three balls')&&brush.includes('first visible turf contact')&&brush.includes('6 of 9'),'Brush setup, evidence and recorded dose');
  for(const [q,id] of [['I hit my irons fat','v2:SW-021'],['I miss short putts','v2:SK-001']]){
    const ranked=drills.searchDrills({query:q,issue:true});
    assert(ranked[0].id===id,'Original recommendation remains in place: '+q);
    const html=drillView.renderDrillResults({query:q,dimension:'All',location:'',maxMinutes:'',limit:3},[],'ask');
    assert(html.includes('Updated instructions · Preview')&&html.includes('#/drill/'+encodeURIComponent(id)+'/ask'),'Pilot preview discoverable from Ask: '+q);
  }
  assert(shell.includes('./coach-phase2a/developed-drills.js')&&shell.includes('./coach-phase2a/pilot-drills.js'),'All pilot overlays cached offline');

  // All 30 are individually authored, include the same sections and preserve original route IDs.
  const pilotDimensions={Swing:0,Skill:0,Stretch:0,Strength:0};
  const pilotSummaries=new Set(),pilotPrompts=new Set(),pilotCues=new Set();
  for(const id of pilotIds){
    const item=drills.getDrill(id),d=developed.getDevelopedDrill(id);
    assert(item&&d&&d.id===id&&d.status==='Developed preview'&&['3B.2','3C.1'].includes(d.revision),'Original pilot identity and accurate status: '+id);
    pilotDimensions[item.dimension]++;
    for(const [set,value] of [[pilotSummaries,d.summary],[pilotPrompts,d.journalPrompt],[pilotCues,d.cue]])set.add(value);
    assert(['location','duration','summary','recommendation','purpose','cue','successTarget','successLabel','easier','harder','transfer','safety','journalPrompt'].every(key=>typeof d[key]==='string'&&d[key].trim().length>0)&&['practice','equipment','setup','execution','success','notice','reset'].every(key=>Array.isArray(d[key])&&d[key].length>0)&&d.setup.length===3&&d.execution.length===4&&d.reset.length>=2&&[...d.setup,...d.execution,...d.reset].every(x=>x.title&&x.text),'Complete drill-specific sections: '+id);
    const html=drillView.renderDrillDetail(id,'favorites',[id]);
    assert(html.includes('data-content-revision=')&&html.includes('Professional review pending.')&&html.includes('How did it go?')&&html.includes('Add note')&&html.includes('aria-pressed="true"')&&html.includes('#/tell/'+encodeURIComponent(id)+'/favorites')&&html.includes('#/favorites'),'Developed render and stable saved/note routes: '+id);
    const dose=item.dose;
    const fact=label=>d.practice.find(x=>x.label===label)?.value||'';
    if(dose.balls)assert(fact('Balls')===String(dose.balls),'Original ball dose: '+id);
    if(dose.putts)assert(fact('Putts')===String(dose.putts),'Original putt dose: '+id);
    if(dose.totalMinutes)assert(d.duration===dose.totalMinutes+' min','Original time dose: '+id);
    if(dose.seconds)assert(d.duration===dose.seconds+' sec','Original movement duration: '+id);
    if(dose.repsPerSide)assert(fact('Reps')===dose.repsPerSide+' per side'&&fact('Sets')===String(dose.sets),'Original movement reps and sets: '+id);
    if(dose.reps&&!dose.repsPerSide)assert(fact('Reps')===dose.reps+' per set'&&fact('Sets')===String(dose.sets),'Original strength reps and sets: '+id);
    if(dose.restSeconds)assert(fact('Rest')===dose.restSeconds+' sec','Original strength rest dose: '+id);
  }
  assert(JSON.stringify(pilotDimensions)===JSON.stringify({Swing:12,Skill:12,Stretch:3,Strength:3}),'Pilot distribution across four dimensions');
  assert(pilotSummaries.size===30&&pilotPrompts.size===30&&pilotCues.size===30,'Distinct summaries, note prompts and coaching cues');
  assert(JSON.stringify(drills.DRILLS)===catalogBefore&&storage.getItem(STORAGE_KEY)===coachBefore&&storage.getItem(LEGACY_KEY)===legacyBefore,'All 30 pilot reads leave original catalog and both storage snapshots unchanged');

  // Phase 3D.1: independently match all original Swing IDs and preserve quantifiable doses.
  const searchMeta=loadModule('coach-phase2a/swing-search-metadata.js');
  assert(Object.keys(searchMeta.SWING_SEARCH_METADATA).sort().join('|')===swingIds.slice().sort().join('|'),'Exact metadata coverage for all 102 Swing IDs');
  assert(searchMeta.getSwingSearchMetadata('constructor')===null&&searchMeta.getSwingSearchMetadata('v2:SK-001')===null,'Metadata lookup excludes non-Swing and unknown IDs');
  const newIds=swingIds.filter(id=>!pilotIds.includes(id));
  assert(newIds.length===90&&newIds.filter(id=>id.includes('SWX')).length===71,'90 new records: 19 individual and 71 family variants');
  const summarySet=new Set(),cueSet=new Set(),promptSet=new Set(),taskSet=new Set(),families={};
  for(const id of swingIds){
    const item=drills.getDrill(id),d=developed.getDevelopedDrill(id),m=searchMeta.getSwingSearchMetadata(id);
    const fact=label=>d.practice.find(x=>x.label===label)?.value||'';
    assert(d.id===id&&m.id===id&&m.sourceId===id&&m.title===item.title&&m.originalTitle===item.title&&m.dimension==='Swing'&&m.skill===item.skill&&JSON.stringify(item.dose)===JSON.stringify(m.originalDose),'Stable drill metadata identity and original dose: '+id);
    assert(m.metadataRevision==='3D.1'&&m.contentRevision===d.revision&&m.professionalReview==='pending'&&m.status==='Developed preview'&&m.observableGoal===d.successLabel&&m.successTarget===d.successTarget&&m.context.durationMinutes===item.duration,'Honest revision and observable goal: '+id);
    assert(m.symptomPhrases.length>=2&&m.symptomPhrases.every(v=>typeof v==='string'&&v.trim())&&m.recommendedWhen&&m.avoidWhen&&m.topic&&m.practiceFormat&&m.progression&&m.clubTypes.length>0&&m.context.ballPractice==='designated range'&&m.context.homePolicy,'Complete structured recommendation metadata: '+id);
    assert(fact('Balls')===String(item.dose.balls)&&d.duration===item.dose.totalMinutes+' min','Ball and duration dose preserved: '+id);
    if(newIds.includes(id)){
      assert(d.revision==='3D.1'&&d.status==='Developed preview'&&d.setup.length===3&&d.execution.length===4&&d.reset.length>=2&&d.equipment.length>=1&&d.notice.length>=2&&d.success.length>=3&&['purpose','summary','recommendation','cue','successTarget','successLabel','easier','harder','transfer','safety','journalPrompt'].every(k=>typeof d[k]==='string'&&d[k].trim()),'Detailed coaching fields: '+id);
      assert(fact('Sets')===item.dose.sets+' × '+item.dose.repsPerSet,'Set and rep dose preserved: '+id);
      const goal=d.successTarget.match(/^(\d+) of (\d+)$/);assert(goal&&+goal[1]<=+goal[2]&&+goal[2]===item.dose.balls,'Coherent success denominator: '+id);
      summarySet.add(d.summary);cueSet.add(d.cue);promptSet.add(d.journalPrompt);taskSet.add(d.execution[1].text+'|'+d.execution[2].text);
    }
    if(m.familyId)(families[m.familyId]??=new Set()).add(m.practiceFormat);
    const html=drillView.renderDrillDetail(id,'favorites',[id]);
    for(const required of ['data-content-revision=','Professional review pending.','Set up','What to do','Success criteria','How did it go?','Add note','aria-pressed="true"','#/tell/'+encodeURIComponent(id)+'/favorites'])assert(html.includes(required),'Section/route '+required+': '+id);
    loc.hash='#/tell/'+encodeURIComponent(id)+'/favorites';api.render();
    assert(els.view.innerHTML.includes(d.journalPrompt.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll("'",'&#39;')),'Specific note prompt and original ID: '+id);
  }
  assert(summarySet.size===90&&promptSet.size===90&&taskSet.size===90,'Distinct summaries, prompts and actual practice tasks for all 90');
  assert(cueSet.size>=85,'Specific coaching cues distinct across almost all new Swing tasks');
  assert(Object.keys(families).length===12&&Object.values(families).every(x=>x.size===6&&['baseline','feedback','constraint','variation','transfer','pressure'].every(k=>x.has(k))),'12 complete distinct six-format practice families');
  assert(JSON.stringify(drills.DRILLS)===catalogBefore&&storage.getItem(STORAGE_KEY)===coachBefore&&storage.getItem(LEGACY_KEY)===legacyBefore,'All Swing catalog detail/metadata reads preserve original catalog and both storage snapshots');
  assert(files['coach-phase2a/drills.js'].includes('drill-search-metadata')&&files['coach-phase2a/drills.js'].includes('metadataMatch'),'Unified Swing metadata is now consumed by ranking');
  assert(["./coach-phase2a/swing-originals.js","./coach-phase2a/swing-families-01-04.js","./coach-phase2a/swing-families-05-08.js","./coach-phase2a/swing-families-09-12.js","./coach-phase2a/swing-search-metadata.js"].every(p=>shell.includes(p)),'All Swing content and metadata modules cached for offline use');

  // Phase 3D.2: all Skill originals and six formats per family.
  const skillMeta=loadModule('coach-phase2a/skill-search-metadata.js');
  const newSkill=skillIds.filter(id=>!pilotIds.includes(id));
  assert(skillIds.length===183&&newSkill.length===171&&newSkill.filter(id=>id.includes('SKX')).length===108,'183 Skill IDs: 12 existing plus 63 original and 108 family drafts');
  assert(Object.keys(skillMeta.SKILL_SEARCH_METADATA).sort().join('|')===skillIds.slice().sort().join('|'),'Exact structured metadata coverage for 183 Skill IDs');
  assert(skillMeta.getSkillSearchMetadata('constructor')===null&&skillMeta.getSkillSearchMetadata('v2:SW-021')===null,'Skill metadata excludes non-Skill and unknown IDs');
  const skillSummary=new Set(),skillTasks=new Set(),skillNotes=new Set(),skillFamilies={};
  for(const id of skillIds){
    const item=drills.getDrill(id),d=developed.getDevelopedDrill(id),m=skillMeta.getSkillSearchMetadata(id);
    assert(d.id===id&&m.id===id&&m.sourceId===id&&m.title===item.title&&m.originalTitle===item.title&&m.skill===item.skill&&m.dimension==='Skill'&&JSON.stringify(m.originalDose)===JSON.stringify(item.dose),'Original ID, title, skill and dose: '+id);
    assert(m.metadataRevision==='3D.2'&&m.contentRevision===d.revision&&m.professionalReview==='pending'&&m.observableGoal===d.successLabel&&m.successTarget===d.successTarget&&m.context.durationMinutes===item.duration,'Review and observable target aligned: '+id);
    assert(m.symptomPhrases.length>=2&&m.avoidWhen&&m.recommendedWhen&&m.clubTypes.length&&m.context.ballPractice&&m.context.homePolicy&&m.context.surface&&m.topic&&m.practiceFormat&&m.progression,'Structured search context populated: '+id);
    const fact=label=>d.practice.find(p=>p.label===label)?.value;
    const dose=item.dose;
    for(const [k,l] of [['balls','Balls'],['putts','Putts'],['attempts','Attempts'],['holes','Holes']])if(dose[k])assert(fact(l)===String(dose[k]),'Prescribed '+l+' preserved: '+id);
    assert(d.duration===dose.totalMinutes+' min','Original duration preserved: '+id);
    if(newSkill.includes(id)){
      assert(d.revision==='3D.2'&&d.status==='Developed preview'&&d.setup.length===3&&d.execution.length===4&&d.reset.length>=2&&d.equipment.length>=3&&d.notice.length>=2&&d.success.length>=3&&['purpose','summary','recommendation','cue','successTarget','successLabel','easier','harder','transfer','safety','journalPrompt'].every(k=>d[k]?.trim()),'Complete new coaching sections: '+id);
      skillSummary.add(d.summary);skillTasks.add(d.execution[1].text+'|'+d.execution[2].text);skillNotes.add(d.journalPrompt);
      if(dose.attempts){assert(d.successTarget.endsWith(' of '+dose.attempts),'Attempt score denominator: '+id);const sets=dose.attempts===8?'3 (2 + 3 + 3)':dose.attempts===10?'3 (3 + 3 + 4)':dose.sets+' × '+dose.repsPerSet;assert(fact('Sets')===sets,'Display set grouping sums to original attempt count: '+id)}
      if(m.familyId)(skillFamilies[m.familyId]??=new Set()).add(m.practiceFormat);
    }
    const html=drillView.renderDrillDetail(id,'favorites',[id]);
    for(const required of ['data-content-revision=','Professional review pending.','Before you start','Set up','What to do','Success criteria','How did it go?','Add note','aria-pressed="true"','#/tell/'+encodeURIComponent(id)+'/favorites'])assert(html.includes(required),'Skill detail/route '+required+': '+id);
    loc.hash='#/tell/'+encodeURIComponent(id)+'/favorites';api.render();
    assert(els.view.innerHTML.includes(d.journalPrompt.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll("'","&#39;")),'Drill note prompt and saved ID: '+id);
  }
  assert(skillSummary.size===171&&skillTasks.size===171&&skillNotes.size===171,'171 distinct coaching summaries, tasks and prompts');
  assert(Object.keys(skillFamilies).length===18&&Object.values(skillFamilies).every(x=>x.size===6&&['baseline','feedback','constraint','variation','transfer','pressure'].every(k=>x.has(k))),'All 18 six-format practice families complete');
  assert(JSON.stringify(drills.DRILLS)===catalogBefore&&storage.getItem(STORAGE_KEY)===coachBefore&&storage.getItem(LEGACY_KEY)===legacyBefore,'All Skill detail/metadata reads preserve original catalog and both storage snapshots');
  assert(drills.searchDrills({query:'my downhill putts go too far',issue:true})[0].title==='Downhill Lag','Skill symptom metadata recognises specific downhill pace issue');
  assert(["./coach-phase2a/skill-originals.js","./coach-phase2a/skill-families-01-03.js","./coach-phase2a/skill-families-04-06.js","./coach-phase2a/skill-families-07-09.js","./coach-phase2a/skill-families-10-12.js","./coach-phase2a/skill-families-13-15.js","./coach-phase2a/skill-families-16-18.js","./coach-phase2a/skill-search-metadata.js"].every(p=>shell.includes(p)),'All new Skill modules precached offline');

  // 3D.3: full immutable Stretch inventory, no-ball mobility metadata and safe instructions.
  const stretchMeta=loadModule('coach-phase2a/stretch-search-metadata.js');
  const newStretch=stretchIds.filter(id=>!pilotIds.includes(id));
  assert(stretchIds.length===93&&newStretch.length===90&&newStretch.filter(id=>id.includes('STX')).length===42&&newStretch.filter(id=>id.startsWith('v3:movement:')).length===17&&newStretch.filter(id=>id.startsWith('v2:MB-')).length===31,'93 Stretch IDs: three unchanged pilots, 31 named, 17 TIP7 and 42 family variants');
  assert(Object.keys(stretchMeta.STRETCH_SEARCH_METADATA).sort().join('|')===stretchIds.slice().sort().join('|'),'Exact metadata coverage for all 93 original Stretch IDs');
  assert(stretchMeta.getStretchSearchMetadata('constructor')===null&&stretchMeta.getStretchSearchMetadata('v2:SK-001')===null,'No non-Stretch metadata or inherited properties');
  const stretchSummary=new Set(),stretchTasks=new Set(),stretchPrompt=new Set(),stretchFam={};
  for(const id of stretchIds){
    const item=drills.getDrill(id),d=developed.getDevelopedDrill(id),m=stretchMeta.getStretchSearchMetadata(id),dose=item.dose;
    assert(item.id===d.id&&m.id===id&&m.sourceId===id&&m.title===item.title&&m.originalTitle===item.title&&m.skill===item.skill&&m.dimension==='Stretch'&&JSON.stringify(m.originalDose)===JSON.stringify(dose),'Original identity and raw dose: '+id);
    assert(m.metadataRevision==='3D.3'&&m.contentRevision===d.revision&&m.professionalReview.startsWith('pending')&&m.observableGoal===d.successLabel&&m.successTarget===d.successTarget&&m.context.durationMinutes===item.duration,'Metadata revision and duration align: '+id);
    assert(m.symptomPhrases.length>=2&&m.avoidWhen.includes('pain')&&m.avoidWhen.includes('injury')&&m.recommendedWhen&&m.context.ballPractice==='none'&&m.context.ballRequired===false&&!m.clubTypes.length&&m.context.homePolicy&&m.context.medicalScope&&m.context.intensity&&m.context.position&&m.equipment.length,'No-ball context with explicit exclusions: '+id);
    const fact=label=>d.practice.find(p=>p.label===label)?.value;
    assert(d.duration===(dose.seconds?dose.seconds+' sec':dose.totalMinutes+' min'),'Original movement duration: '+id);
    if(newStretch.includes(id)){
      assert(d.revision==='3D.3'&&d.status==='Developed preview'&&d.setup.length===3&&d.execution.length===4&&d.reset.length>=2&&d.equipment.length>=2&&d.notice.length>=2&&d.success.length>=3&&['purpose','summary','recommendation','cue','successTarget','successLabel','easier','harder','transfer','safety','journalPrompt'].every(k=>d[k]?.trim()),'Complete specific movement instructions: '+id);
      assert(d.safety.includes('Stop for pain')&&d.safety.includes('dizziness')&&d.safety.includes('qualified healthcare professional')&&d.safety.includes('without bouncing or forcing'),'Conservative movement safety: '+id);
      if(dose.seconds)assert(fact('Time')===dose.seconds+' sec total','Timed TIP7 dose: '+id);
      if(dose.cycles)assert(fact('Cycles')===String(dose.cycles),'Cycle count preserved: '+id);
      if(dose.rounds)assert(fact('Rounds')===String(dose.rounds)&&fact('Move')===dose.workSeconds+' sec'&&fact('Rest')===dose.restSeconds+' sec','Round, work and rest dose: '+id);
      if(dose.repsPerSide){const expected=id==='v2:MB-004'?dose.repsPerSide+' per position':['v2:MB-013','v2:MB-023'].includes(id)?dose.repsPerSide+' both arms together':dose.repsPerSide+' per side';assert(fact('Sets')===String(dose.sets)&&fact('Reps')===expected,'Prescribed sets and repetitions displayed: '+id);}
      stretchSummary.add(d.summary);stretchTasks.add(d.execution[0].text+'|'+d.execution[1].text);stretchPrompt.add(d.journalPrompt);
      if(m.familyId)(stretchFam[m.familyId]??=new Set()).add(m.practiceFormat);
    }
    const html=drillView.renderDrillDetail(id,'favorites',[id]);
    for(const required of ['data-content-revision=','Professional review pending.','Before you start','Set up','What to do','Success criteria','How did it go?','Add note','aria-pressed="true"','#/tell/'+encodeURIComponent(id)+'/favorites'])assert(html.includes(required),'Stretch detail/route '+required+': '+id);
    loc.hash='#/tell/'+encodeURIComponent(id)+'/favorites';api.render();
    assert(els.view.innerHTML.includes(d.journalPrompt.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll("'","&#39;")),'Stretch note uses original ID and prompt: '+id);
  }
  assert(stretchSummary.size===90&&stretchTasks.size===90&&stretchPrompt.size===90,'90 distinct specific summaries, movement tasks and prompts');
  assert(Object.keys(stretchFam).length===7&&Object.values(stretchFam).every(x=>x.size===6&&['supported mobility','controlled rotation','breathing mobility','standing warm-up','golf-posture transfer','readiness observation'].every(k=>x.has(k))),'All seven complete six-format movement families');
  assert(JSON.stringify(drills.DRILLS)===catalogBefore&&storage.getItem(STORAGE_KEY)===coachBefore&&storage.getItem(LEGACY_KEY)===legacyBefore,'All Stretch reads preserve original catalog and both storage snapshots');
  assert(drills.searchDrills({query:'gentle spine mobility at home',issue:true})[0].title==='Cat Cow','Stretch symptom and home context are consumed');
  assert(["./coach-phase2a/stretch-originals.js","./coach-phase2a/stretch-tip7-movements.js","./coach-phase2a/stretch-families-01-03.js","./coach-phase2a/stretch-families-04-07.js","./coach-phase2a/stretch-search-metadata.js"].every(p=>shell.includes(p)),'All Stretch overlays and metadata cached offline');

  // Phase 3D.4: full Strength inventory, original dose and coached power boundaries.
  const strengthMeta=loadModule('coach-phase2a/strength-search-metadata.js');
  const unifiedMeta=loadModule('coach-phase2a/drill-search-metadata.js');
  const newStrength=strengthIds.filter(id=>!pilotIds.includes(id));
  assert(strengthIds.length===99&&newStrength.length===96&&newStrength.filter(id=>id.includes('SRX')).length===48&&newStrength.filter(id=>id.startsWith('v3:movement:')).length===19&&newStrength.filter(id=>id.startsWith('v2:ST-')).length===29,'99 Strength IDs: 3 prior pilots, 29 named originals, 19 TIP7, 48 family variants');
  assert(Object.keys(strengthMeta.STRENGTH_SEARCH_METADATA).sort().join('|')===strengthIds.slice().sort().join('|'),'Exact metadata coverage for all 99 original Strength IDs');
  assert(strengthMeta.getStrengthSearchMetadata('constructor')===null&&strengthMeta.getStrengthSearchMetadata('v2:SK-001')===null,'No non-Strength metadata or inherited properties');
  assert(Object.keys(unifiedMeta.DRILL_SEARCH_METADATA).sort().join('|')===drills.DRILLS.map(x=>x.id).sort().join('|')&&Object.keys(unifiedMeta.DRILL_SEARCH_METADATA).length===477,'Unified metadata covers every original catalog ID exactly once');
  assert(unifiedMeta.getDrillSearchMetadata('not-a-drill')===null&&unifiedMeta.getDrillSearchMetadata('constructor')===null,'Unified metadata safely rejects unknown IDs');
  for(const item of drills.DRILLS){const m=unifiedMeta.getDrillSearchMetadata(item.id),d=developed.getDevelopedDrill(item.id);assert(m.id===item.id&&d.id===item.id&&m.dimension===item.dimension&&m.originalTitle===item.title&&JSON.stringify(m.originalDose)===JSON.stringify(item.dose)&&m.contentRevision===d.revision,'All-catalog immutable source and metadata match: '+item.id);}
  const strengthSummary=new Set(),strengthTasks=new Set(),strengthNotes=new Set(),strengthFam={};
  for(const id of strengthIds){
    const item=drills.getDrill(id),d=developed.getDevelopedDrill(id),m=strengthMeta.getStrengthSearchMetadata(id),dose=item.dose;
    assert(item.id===d.id&&m.id===id&&m.sourceId===id&&m.title===item.title&&m.originalTitle===item.title&&m.skill===item.skill&&m.dimension==='Strength'&&JSON.stringify(m.originalDose)===JSON.stringify(dose),'Strength immutable ID and raw dose: '+id);
    assert(m.metadataRevision==='3D.4'&&m.contentRevision===d.revision&&m.professionalReview.startsWith('pending')&&m.observableGoal===d.successLabel&&m.successTarget===d.successTarget&&m.context.durationMinutes===item.duration,'Strength metadata revision, duration and scoring: '+id);
    assert(m.symptomPhrases.length>=2&&m.avoidWhen.includes('pain')&&m.avoidWhen.includes('injury')&&m.recommendedWhen&&m.context.ballPractice==='none in preview'&&m.context.ballRequired===false&&!m.clubTypes.length&&m.context.homePolicy&&m.context.medicalScope&&m.context.intensity&&m.context.position&&m.equipment.length,'Strength no-ball context, equipment and health exclusions: '+id);
    const fact=label=>d.practice.find(p=>p.label===label)?.value;
    assert(d.duration===(dose.seconds?dose.seconds+' sec':dose.totalMinutes+' min'),'Original duration: '+id);
    if(newStrength.includes(id)){
      assert(d.revision==='3D.4'&&d.status==='Developed preview'&&d.setup.length===3&&d.execution.length===4&&d.reset.length>=2&&d.equipment.length>=2&&d.notice.length>=2&&d.success.length>=3&&['purpose','summary','recommendation','cue','successTarget','successLabel','easier','harder','transfer','safety','journalPrompt'].every(k=>d[k]?.trim()),'Complete specific strength practice fields: '+id);
      assert(d.safety.includes('Stop for pain')&&d.safety.includes('dizziness')&&d.safety.includes('qualified healthcare advice')&&d.safety.includes('do not train to failure'),'Conservative strength safety: '+id);
      if(dose.seconds)assert(fact('Time')===dose.seconds+' sec total','TIP7 timed dose: '+id);
      if(dose.sets)assert(fact('Sets')===String(dose.sets)&&fact('Rest')===dose.restSeconds+' sec','Exact sets and rest: '+id);
      if(dose.repsPerSide)assert(fact('Reps')===dose.repsPerSide+' per side','Per-side reps: '+id);
      if(dose.holdSeconds)assert(fact('Hold').startsWith(dose.holdSeconds+' sec'),'Hold duration: '+id);
      if(typeof dose.reps==='number')assert(fact('Reps').startsWith(String(dose.reps)+' '),'Original total rep count: '+id);
      if(m.context.originalAdvanced)assert(m.context.supervisionRequired&&d.safety.includes('not self-directed')&&d.purpose.includes('preparation'),'Advanced exercise gated by supervised progression: '+id);
      if(id.includes('SRX')&&id.endsWith('-04'))assert(fact('Original format')==='3 explosive (coach-led only)'&&fact('Reps')==='3 controlled preparation reps','Original explosive dose distinguished from safe preview: '+id);
      strengthSummary.add(d.summary);strengthTasks.add(d.execution[0].text+'|'+d.execution[1].text);strengthNotes.add(d.journalPrompt);
      if(m.familyId)(strengthFam[m.familyId]??=new Set()).add(m.practiceFormat);
    }
    const html=drillView.renderDrillDetail(id,'favorites',[id]);
    for(const required of ['data-content-revision=','Professional review pending.','Before you start','Set up','What to do','Success criteria','How did it go?','Add note','aria-pressed="true"','#/tell/'+encodeURIComponent(id)+'/favorites'])assert(html.includes(required),'Strength detail and note route '+required+': '+id);
    loc.hash='#/tell/'+encodeURIComponent(id)+'/favorites';api.render();
    assert(els.view.innerHTML.includes(d.journalPrompt.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll("'","&#39;")),'Strength note prompt retains route ID: '+id);
  }
  assert(strengthSummary.size===96&&strengthTasks.size===96&&strengthNotes.size===96,'96 distinct new summaries, movement tasks and prompts');
  assert(Object.keys(strengthFam).length===8&&Object.values(strengthFam).every(x=>x.size===6&&['isometric foundation','controlled strength','unilateral variation','power preparation','carry or capacity','golf transfer pairing'].every(k=>x.has(k))),'Eight complete six-format strength families');
  assert(JSON.stringify(drills.DRILLS)===catalogBefore&&storage.getItem(STORAGE_KEY)===coachBefore&&storage.getItem(LEGACY_KEY)===legacyBefore,'All 477 catalog detail and metadata reads preserve original catalog and storage snapshots');
  assert(drills.searchDrills({query:'controlled core strength at home without weights in five minutes',issue:true})[0].title==='Dead Bug','Strength metadata and context are consumed');
  assert(["./coach-phase2a/strength-originals.js","./coach-phase2a/strength-tip7-movements.js","./coach-phase2a/strength-families-01-04.js","./coach-phase2a/strength-families-05-08.js","./coach-phase2a/strength-search-metadata.js","./coach-phase2a/drill-search-metadata.js"].every(p=>shell.includes(p)),'All Strength and unified metadata modules cached offline');

  // 4B — independently specified golfer-language and context regression scenarios.
  const cases=[["I hit my irons fat and thin","Swing",["Brush After Ball","Tee Forward Drill"]],["I hit behind the ball","Swing",["Tee Forward Drill","Brush After Ball"]],["I miss short putts","Skill",["Gate Putting Narrow","3ft Circle"]],["I keep three-putting","Skill",["Lag Ladder","Leave Inside 3ft"]],["My downhill putts go too far","Skill",["Downhill Lag"]],["I keep slicing my driver to the right","Swing",["Driver Start Line"]],["Why am I slicing?","Swing",["Barrier Drill","Start Line Gate"]],["I hit the toe of my driver","Swing",["Driver Contact Drill"]],["I cannot find the middle of the club","Swing",["Strike Ladder","Heel/Toe Spray"]],["I yank the club down","Swing",["Pause at Top"]],["My swing feels rushed","Swing",["Rope Swing Drill","Tempo Ladder"]],["My chips roll too far","Skill",["Landing Spot Towel Basic","High Soft Chip"]],["I pitch the ball heavy","Skill",["Tee Peg Pitch"]],["I push my putts","Skill",["Gate Putting Narrow","Chalk Line Drill"]],["I misread breaks","Skill",["High/Low Read Drill","Green Reading — Random Target Test"]],["I get stuck behind trees","Skill",["Punch Out Drill","Recovery & Trouble — Landing or Start Window"]],["I miss short putts on the practice green","Skill",["Gate Putting Narrow"]],["I drove well but I miss short putts","Skill",["Gate Putting Narrow"]],["I no longer slice but I miss short putts","Skill",["Gate Putting Narrow"]],["My hips feel stiff","Stretch",["90/90 Hips","90/90 Hip Switches"]],["I want upper back extension","Stretch",["Foam Roller Ext"]],["I want gentle spine mobility at home","Stretch",["Cat Cow"]],["I want controlled core strength at home without weights in five minutes","Strength",["Dead Bug","Side Plank"]],["I want stronger legs for golf","Strength",["Bodyweight Squat","Lower-Body Strength — Controlled Strength"]],["I want more grip strength","Strength",["Plate Pinch","Grip & Forearm Capacity — Controlled Strength","Towel Wringing"]],["I want better rotational power","Strength",["Rotational Power — Controlled Strength"]],["I have 5 mins at home to improve my balance","Strength",["Balance Reach","Golf Posture Balance"]],["I want max speed","Swing",["Tempo Ladder","Speed Without Chaos — Baseline Rehearsal"]],["I want no equipment core strength at home","Strength",["Dead Bug","Forearm Plank"]],["I don't know my normal wedge flight","Swing",["Trajectory Control — Baseline Rehearsal"]],["I want to strengthen the side of my hips","Strength",["Band Walks","Glute & Hip Strength — Controlled Strength"]],["I want a short split squat rotation","Strength",["Split Squat + Rotation","Split Squat with Rotation"]],["I want an easy push-up","Strength",["Wall Push-Up"]]];
  for(const [query,dimension,titles] of cases){
    const rows=drills.searchDrills({query,issue:true});
    assert(rows.length>0&&rows.length<=36&&rows[0].dimension===dimension&&rows.slice(0,3).some(x=>titles.includes(x.title)),'4B relevant top-three: '+query);
    assert(new Set(rows.map(x=>x.id)).size===rows.length&&rows.every(x=>unifiedMeta.getDrillSearchMetadata(x.id)),'4B stable original IDs and no duplicate rows: '+query);
    assert(JSON.stringify(rows.map(x=>x.id))===JSON.stringify(drills.searchDrills({query,issue:true}).map(x=>x.id)),'4B deterministic rank: '+query);
    const html=drillView.renderDrillResults({query,dimension:'All',location:'',maxMinutes:'',limit:3},[],'ask');
    assert(html.includes('Start here')&&html.includes('Practice goal:')&&html.includes('#/drill/'+encodeURIComponent(rows[0].id)+'/ask'),'4B primary recommendation and original practice link: '+query);
  }
  for(const query of ['my knee hurts','recent surgery','I feel numbness','I have pain and want more strength','my shoulder is sore','I have dizziness','I need rehab','I have swelling']){
    assert(guidance.askSafety(query)&&drills.searchDrills({query,issue:true}).length===0,'4B safety prevents recommendation: '+query);
    assert(drillView.renderDrillResults({query,dimension:'All',location:'',maxMinutes:'',limit:3},[],'ask').includes('Start with professional advice'),'4B safety shown in user journey: '+query);
  }
  for(const query of ['zzzzunlikely','I need dinner recipes','What is the weather tomorrow','I need help','fatigue','???','I no longer slice']){
    assert(drills.searchDrills({query,issue:true}).length===0,'4B unknown or negated query has no false positives: '+query);
  }
  const contextFor=q=>drills.searchDrills({query:q,issue:true}).map(x=>unifiedMeta.getDrillSearchMetadata(x.id));
  const home=contextFor('I want controlled core strength at home without weights in five minutes');
  assert(home.length>0&&home.every(m=>m.dimension==='Strength'&&m.context.locationsAvailable.includes('Home')&&m.context.durationMinutes<=5&&!m.context.originalAdvanced&&!m.context.supervisionRequired),'4B home, duration and unsupervised strength constraints respected');
  const mat=contextFor('I hit irons fat on a mat');
  assert(mat.length>0&&mat.every(m=>!m.context.grassRequired&&m.dimension==='Swing')&&!mat.some(m=>m.id==='v2:SW-021'),'4B grass-only drills excluded from a mat request');
  assert(contextFor('I have five minutes at home for my slice').length===0&&contextFor('I want no-ball putting practice at home').length===0,'4B no unsafe home ball-practice suggestions');
  assert(contextFor('I want better rotational power').every(m=>!m.context.originalAdvanced&&!m.context.supervisionRequired),'4B supervised power variants remain browseable but are not automatically suggested');
  const driver=contextFor('I keep slicing my driver to the right');
  assert(driver.length&&driver.every(m=>m.clubTypes.includes('driver')),'4B explicit driver context excludes iron-only drills');
  const both=drills.searchDrills({query:'I slice and three-putt',issue:true}).slice(0,5);
  assert(both.some(x=>x.dimension==='Swing')&&both.some(x=>x.dimension==='Skill'),'4B multiple problems retain both relevant dimensions');
  const filter=drills.searchDrills({query:'I miss short putts',issue:true,dimension:'Skill',location:'green',maxMinutes:'5'});
  assert(filter.length&&filter.every(x=>unifiedMeta.getDrillSearchMetadata(x.id).context.durationMinutes<=5&&x.dimension==='Skill'),'4B explicit refinements constrain metadata ranking');
  const savedOnly=drills.searchDrills({query:'I miss short putts',favorites:['v2:SK-001']});
  assert(savedOnly.length===1&&savedOnly[0].id==='v2:SK-001','4B metadata search retains saved-only filter');
  assert(drills.searchDrills().length===477&&drills.DRILLS.length===477,'4B all 477 catalog items still discoverable');
  for(const item of drills.DRILLS)assert(drills.searchDrills({query:item.title}).slice(0,2).some(x=>x.id===item.id),'4B exact catalog title discoverable: '+item.id);
  // Metadata-derived coverage check, deliberately not an independent relevance benchmark.
  let eligible=0;
  for(const item of drills.DRILLS){
    const m=unifiedMeta.getDrillSearchMetadata(item.id);
    if(m.context.originalAdvanced||m.context.supervisionRequired)continue;
    eligible++;
    const rows=drills.searchDrills({query:m.symptomPhrases[0],issue:true});
    assert(rows.slice(0,3).some(r=>r.dimension===item.dimension),'4B metadata symptom coverage, correct dimension within top three: '+item.id);
  }
  assert(eligible===454,'4B 454 self-directed metadata records checked and 23 supervised records remain manual-only');
  assert(storage.getItem(STORAGE_KEY)===coachBefore&&storage.getItem(LEGACY_KEY)===legacyBefore&&JSON.stringify(drills.DRILLS)===catalogBefore,'4B all search and answer scenarios preserve catalog and both storage snapshots');
  // Phase 4C: original ranker, one actionable recommendation, optional refinement.
  const coaching=loadModule('coach-phase2a/coaching-experience.js'), coachingBefore=storage.getItem(STORAGE_KEY);
  const askState=query=>({query,dimension:'All',location:'',maxMinutes:'',limit:3});
  const scenarios=[
    ['I struggle with putting','putting',[['pace','Long Putt Random'],['short','Gate Putting Narrow'],['read','High/Low Read Drill']]],
    ['I am inconsistent with my irons','irons',[['ground','Brush After Ball'],['face','Heel/Toe Spray'],['line','Start Line Window Approach'],['distance','Approach Distance Control — Landing or Start Window']]],
    ['My driver goes right','driver',[['straight','Driver Start Line'],['curve','Driver Start Line'],['strike','Driver Contact Drill']]]
  ];
  for(const [query,id,choices] of scenarios){
    const state=askState(query),question=coaching.getClarification(query);
    assert(question?.id===id,'4C broad question gets one clarification: '+query);
    const unresolved=drillView.renderDrillResults(state,[],'ask');
    assert(unresolved.includes('One quick question')&&!unresolved.includes('class="drill-row"')&&unresolved.includes('Not sure — show me a starting point'),'4C clarification offers optional skip without guessing: '+id);
    for(const [choice,title] of choices){
      const s={...state,clarification:choice},resolved=coaching.coachingQuery(s),rows=drills.searchDrills({query:resolved.query,issue:true}),html=drillView.renderDrillResults(s,[],'ask','home');
      assert(!resolved.needsAnswer&&resolved.query.startsWith(query)&&rows[0]?.title===title,'4C selected symptom produces expected first drill: '+id+'/'+choice);
      assert(html.includes('Your focus:')&&html.includes('Why this drill?')&&html.includes('Your next step')&&html.includes('Practice goal:')&&html.includes('View drill')&&html.includes('#/drill/'+encodeURIComponent(rows[0].id)+'/home'),'4C selected drill guidance and original link: '+id+'/'+choice);
      assert((html.match(/class="primary-practice"/g)||[]).length===1,'4C only one primary recommendation: '+id+'/'+choice);
    }
    const skipped=coaching.coachingQuery({...state,clarification:'skip'});
    assert(!skipped.needsAnswer&&skipped.query===query,'4C golfer may skip without invented symptom: '+id);
    assert(coaching.coachingQuery({...state,clarification:'invalid'}).needsAnswer,'4C invalid choice does not refine: '+id);
  }
  for(const query of ['I hit my irons fat','I slice my driver','I keep three-putting','I miss short putts','Gate Putting Narrow','I have knee pain and struggle with putting','How can I make better decisions on the course?','I drove well but I miss short putts','I want core strength at home']){
    assert(!coaching.getClarification(query),'4C specific/safety/topic query does not prompt: '+query);
  }
  const limited=drillView.renderDrillResults({...askState('I struggle with putting at home in five minutes'),clarification:'short'},[],'ask');
  assert(limited.includes('At home')&&limited.includes('5 min or less')&&!limited.includes('class="drill-row"'),'4C clarification preserves home/time restrictions');
  for(const item of drills.DRILLS){const detail=coaching.recommendationDetails(item),d=developed.getDevelopedDrill(item.id);assert(detail.why===d.purpose&&detail.action===d.execution[0].text&&detail.goal===unifiedMeta.getDrillSearchMetadata(item.id).observableGoal,'4C recommendation derived from existing developed content: '+item.id);}
  loc.hash='#/home';api.render();els.view.listeners.submit({target:{id:'askTipForm',values:{query:'I struggle with putting'}},preventDefault(){}});
  assert(els.view.innerHTML.includes('One quick question'),'4C broad Ask submission triggers prompt on homepage');
  const click=(action,choice)=>els.view.listeners.click({target:{closest:()=>({dataset:{action,choice}})}});
  click('clarify-ask','short');
  assert(els.view.innerHTML.includes('Gate Putting Narrow')&&els.view.innerHTML.includes('Your focus:')&&els.view.innerHTML.includes('>I struggle with putting</textarea>'),'4C explicit choice retains original text and updates result');
  click('change-clarification');
  assert(els.view.innerHTML.includes('One quick question'),'4C user can change clarification');
  click('clarify-ask','skip');
  assert(els.view.innerHTML.includes('Starting with a general observation')&&els.view.innerHTML.includes('primary-practice'),'4C skip yields first practice without invented symptoms');
  els.view.listeners.submit({target:{id:'askTipForm',values:{query:'I hit my irons fat'}},preventDefault(){}});
  assert(els.view.innerHTML.includes('Brush After Ball')&&!els.view.innerHTML.includes('Starting with a general observation'),'4C new question resets clarification');
  assert(storage.getItem(STORAGE_KEY)===coachingBefore&&storage.getItem(LEGACY_KEY)===legacyBefore,'4C complete clarification journey does not change existing data');
  assert(shell.includes('./coach-phase2a/coaching-experience.js'),'4C coaching module cached offline');
  // 4D: curated links are ID-based and never transmit a question or local data.
  const bridge=loadModule('coach-phase2a/phase4d-handoffs.js');
  const bridgeStorage=[storage.getItem(STORAGE_KEY),storage.getItem(LEGACY_KEY)];
  for(const [id,target] of Object.entries(bridge.PRACTICE_MAP)){const item=drills.getDrill(id);assert(!!item&&!!bridge.PRACTICE_TARGETS[target],'4D mapping uses original ID and known target: '+id);}
  for(const [id,movement] of Object.entries(bridge.MOVEMENT_MAP)){assert(!!drills.getDrill(id)&&movement.days.length>0&&movement.days.every(x=>x>=1&&x<=7),'4D movement/day mapping: '+id);}
  const handoff=(id,q='',filters={})=>bridge.getHandoff(drills.getDrill(id),drills.getAskContext(q,filters));
  const examples=[
   ['v2:SW-021','I hit irons fat','TIP9','SW03','range'],
   ['v2:SK-001','I miss short putts','TIP9','SK01','green'],
   ['v2:SK-009','I keep three-putting','TIP9','SK02','green'],
   ['v2:MB-001','I want gentle spine mobility at home','TIP7','cat-cow',null],
   ['v2:ST-001','I want controlled core strength at home without weights','TIP7','dead-bug',null],
  ];
  for(const [id,q,product,target,context] of examples){
   const link=handoff(id,q);assert(link?.product===product&&link.href.includes('#coach='+target)&&(!context||link.href.endsWith('&context='+context)),'4D targeted handoff: '+q);
   assert(!link.href.includes(q)&&link.href.startsWith('https://gavinolearygh.github.io/'),'4D link carries only static identifiers: '+id);
   const html=drillView.renderDrillDetail(id,'home',[],drills.getAskContext(q));
   assert(html.includes('tipos-handoff')&&html.includes(link.name),'4D detail links relevant practice: '+id);
  }
  for(const [id,q] of [['v2:SW-021','I hit my irons fat on a mat'],['v2:SK-001','I miss short putts at home'],['v2:SK-001','I miss short putts with five minutes'],['v2:SK-001','I miss short putts without balls'],['v2:ST-001','I want core strength at home in five minutes'],['v2:SW-026','My driver goes right'],['v2:ST-017','I want more grip strength']])assert(!handoff(id,q),'4D no misleading or incompatible handoff: '+q);
  for(const item of drills.DRILLS){const m=unifiedMeta.getDrillSearchMetadata(item.id),link=bridge.getHandoff(item);if(m.context.originalAdvanced||m.context.supervisionRequired)assert(!link,'4D supervised/advanced drill not bridged: '+item.id);}
  const primaryPutting=drillView.renderDrillResults(askState('I miss short putts'),[],'ask','home');
  assert(primaryPutting.includes('Open TIP9 practice')&&primaryPutting.includes('SK01&amp;context=green')&&(primaryPutting.match(/class="tipos-handoff"/g)||[]).length===1,'4D single targeted handoff follows primary recommendation');
  const safetyHandoff=drillView.renderDrillResults(askState('I have knee pain'),[],'ask');
  assert(!safetyHandoff.includes('tipos-handoff'),'4D no referral on safety route');
  assert(JSON.stringify(bridgeStorage)===JSON.stringify([storage.getItem(STORAGE_KEY),storage.getItem(LEGACY_KEY)]),'4D no storage writes');
  assert(shell.includes('./coach-phase2a/phase4d-handoffs.js'),'4D offline cache includes bridge contract');
  return passed;
};
const passed=runTests(files,path=>existsSync(new URL('../'+path,import.meta.url)));
console.log(passed.map(label=>'PASS '+label).join('\n'));
console.log(passed.length+' checks passed');

 // Navigation is validated against the pinned Master Product Registry in the Phase 4 integrity test.
