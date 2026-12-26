
import {TIPState,STORAGE_KEY,LEGACY_KEY} from './state.js';
import {getJournal,addJournalEntry,updateJournalEntry,deleteJournalEntry} from './journal.js';
import {detectV2Data,importV2FromThisDevice} from './import-v2.js';
import {topics} from './topics.js';
import {getDrill,getFavorites,toggleFavorite,getAskContext} from './drills.js';
import {getDevelopedDrill} from './developed-drills.js';
import {getClarification,coachingQuery} from './coaching-experience.js';
import {renderDrills,renderDrillResults,renderDrillDetail,renderAskCard} from './drill-view.js';

const view=document.getElementById('view');
const status=document.getElementById('status');
const dialog=document.getElementById('entryDialog');
const dialogBody=document.getElementById('entryDialogBody');
const restoreFile=document.getElementById('restoreFile');
const labels={note:'Note',round:'Round',practice:'Practice',lesson:'Lesson',equipment:'Equipment',tip7:'TIP7',tip9:'TIP9',session:'Session'};
const types=['note','round','practice','lesson','equipment'];
const metricLabels={score:'Score',fairways:'Fairways',gir:'Greens in regulation',putts:'Putts',upDowns:'Up & downs',penalties:'Penalties',duration:'Minutes',balls:'Balls / reps'};
const focusLabels={contact:'Contact',tempo:'Tempo',teeControl:'Tee control',approachPlay:'Approach play',puttingPace:'Putting pace',puttingStartLine:'Putting start line',shortGame:'Short game',routine:'Routine',wedgeDistance:'Wedge distance',startDirection:'Start direction',lowPoint:'Low point',equipment:'Equipment'};
const focusKeys=Object.keys(focusLabels);
const esc=(v='')=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeArray=v=>Array.isArray(v)?v:[];
let timer;
let storageError='';
const freshSearch=()=>({query:'',dimension:'All',location:'',maxMinutes:'',limit:24});
const freshAsk=()=>({...freshSearch(),limit:3,clarification:''});
const searchState={ask:freshAsk(),explore:freshSearch(),favorites:freshSearch()};
function savedDrills(){try{return getFavorites(TIPState.get())}catch{return []}}
function drillSource(source){return ['home','ask','explore','favorites','golfer'].includes(source)?source:'explore'}
function decode(value){try{return decodeURIComponent(value||'')}catch{return ''}}
function refreshDrillResults(mode){const area=document.getElementById('drillResults');if(area)area.innerHTML=renderDrillResults(searchState[mode],savedDrills(),mode,currentRoute().route==='home'?'home':mode);}
function searchFromReflection(text){searchState.ask={...freshAsk(),query:String(text||'').trim().slice(0,300)};go('ask');}
function flash(message){clearTimeout(timer);status.textContent=message;status.hidden=false;timer=setTimeout(()=>{status.hidden=true},5000)}
function back(route,label='Back'){return '<a class="back" href="#/'+route+'">← '+label+'</a>'}
function intro(title,copy){return '<section class="intro"><h1>'+title+'</h1>'+(copy?'<p class="subtitle">'+copy+'</p>':'')+'</section>'}
function go(route){const hash='#/'+route;if(location.hash===hash)render();else location.hash=hash}
function currentRoute(){const [raw='',param='',source='']=location.hash.replace(/^#\/?/,'').split('/');return {route:raw==='tip'?'home':raw==='journal'?'golfer':raw==='explore'&&param==='saved'?'favorites':['home','tell','ask','explore','golfer','settings','drill','favorites'].includes(raw)?raw:'home',param:decode(param),source:drillSource(source)}}
function renderHome(){
  return intro('Ask TIP','')+
    renderAskCard(searchState.ask,true)+'<div id="drillResults" '+(!searchState.ask.query.trim()?'hidden':'')+'>'+renderDrillResults(searchState.ask,savedDrills(),'ask','home')+'</div>'+
    '<a class="tip-card explore-entry" href="#/explore"><span><strong>Explore</strong><small>477 drills · Stretch, Strength, Swing &amp; Skill</small></span><span class="chevron" aria-hidden="true">›</span></a>'+
    '<div class="home-links"><a href="#/ask/topics">Common golf questions</a><a href="#/golfer">My Golf <small>· Notes &amp; history</small></a></div>';
}
function showAskAnswer(){
  render();
  const answer=document.getElementById('askAnswerHeading');
  if(answer){answer.focus({preventScroll:true});answer.scrollIntoView({block:'nearest',behavior:'auto'});}
}
function localDate(iso){const d=new Date(iso||Date.now());return Number.isFinite(d.getTime())?new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,16):''}
function entryIsArchive(e){return !e.id||!types.includes(e.type)||['tip7','tip9','session'].includes(e.type)||['tip7','tip9','tip-session'].includes(e.source)}
function reflectionForm(entry=null,drill=null){
  const edit=!!entry;
  const text=entry?.reflection?.text??entry?.note??'';
  const selected=types.includes(entry?.type)?entry.type:drill?'practice':'note';
  return '<form id="'+(edit?'editForm':'tellForm')+'" data-entry-id="'+esc(entry?.id)+'" data-drill-id="'+esc(drill?.id)+'">'+
    '<label>'+ (edit?'Note':'What would you like Coach to remember?')+'<textarea class="tip-input" name="note" rows="3" maxlength="4000" '+(edit?'':'required')+' placeholder="'+esc(getDevelopedDrill(drill?.id)?.journalPrompt||drill?.journalPrompt||'For example: drove it well today, but struggled with short putts.')+'">'+esc(text)+'</textarea></label>'+
    '<details '+(edit?'open':'')+'><summary>Optional details</summary><div class="details-content">'+
    '<label>Type<select class="tip-input" name="type">'+types.map(t=>'<option value="'+t+'" '+(selected===t?'selected':'')+'>'+labels[t]+'</option>').join('')+'</select></label>'+
    '<label>Title<input class="tip-input" name="title" maxlength="120" value="'+esc(entry?.title??drill?.title??'')+'" placeholder="Optional"></label>'+
    '<label>Date & time<input class="tip-input" type="datetime-local" name="createdAt" value="'+esc(edit?localDate(entry.createdAt):'')+'"></label>'+
    '<details '+(edit&&Object.keys(entry.metrics||{}).length?'open':'')+'><summary>Round or practice metrics</summary><div class="metric-grid">'+Object.entries(metricLabels).map(([k,v])=>'<label>'+v+'<input class="tip-input" type="number" inputmode="decimal" step="any" min="0" name="metric_'+k+'" value="'+esc(entry?.metrics?.[k]??'')+'"></label>').join('')+'</div></details>'+
    '<details><summary>Focus topics</summary><div class="chip-list">'+focusKeys.map(k=>'<label class="chip"><input type="checkbox" name="topics" value="'+k+'" '+(safeArray(entry?.topics).includes(k)?'checked':'')+'>'+focusLabels[k]+'</label>').join('')+'</div></details>'+
    '</div></details><p class="error" role="alert" data-form-error hidden></p><button class="tip-button tip-button--primary" type="submit">'+(edit?'Save changes':'Save to My Golf')+'</button>'+
    (!edit?'<p class="info">Your note is saved in this browser. You can edit it or back it up from My Golf.</p>':'')+'</form>';
}
function renderTell(id,source='explore'){const drill=getDrill(id);return (drill?'<a class="back" href="#/drill/'+encodeURIComponent(drill.id)+'/'+source+'">← Back to drill</a>':back(source==='golfer'?'golfer':'home',source==='golfer'?'My Golf':'Ask TIP'))+intro('Add note',drill?esc(drill.title):'A sentence is enough. What went well, or what would you like to remember?')+'<section class="tip-card">'+reflectionForm(null,drill)+'</section>'}
function renderTopics(mode,id){
  const ask=mode==='ask'; const topic=topics.find(t=>t.id===id);
  if(topic)return back(mode+'/topics',ask?'Questions':'Explore topics')+intro(esc(ask?topic.question:topic.title),esc(topic.dimension))+'<article class="tip-card"><h2>Consider this</h2><p>'+esc(topic.body)+'</p><h2>Your next step</h2><p>'+esc(topic.step)+'</p>'+(topic.link?'<a class="tip-button tip-button--secondary" href="'+topic.link+'">'+esc(topic.linkLabel)+' ↗</a><p class="info">Opens the independent product. Progress is not shared.</p>':'')+'<a class="arrow-link" href="#/tell">Add note <span aria-hidden="true">→</span></a></article><p class="review-note">General educational preview. Content is pending professional review and does not replace individual golf, fitness or medical advice.</p>';
  return back(ask?'home':mode,ask?'Ask TIP':'Explore')+intro(ask?'Common golf questions':'Golf development topics',ask?'Choose a question to find a starting point.':'Discover ways to understand and develop your game.')+
    '<section class="tip-card">'+topics.map(t=>'<a class="list-row" href="#/'+mode+'/'+t.id+'"><span><small>'+esc(t.dimension)+'</small><strong>'+esc(ask?t.question:t.title)+'</strong>'+(ask?'':'<small>'+esc(t.summary)+'</small>')+'</span><span class="chevron" aria-hidden="true">›</span></a>').join('')+'</section><p class="review-note">General educational material · Professional review pending.</p>';
}
function prettyDate(v){const d=new Date(v);return Number.isFinite(d.getTime())?d.toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'}):'Date not recorded'}
function metricsLine(e){
  const m=Object.entries(e.metrics||{}).map(([k,v])=>(metricLabels[k]||k)+': '+String(v));
  if(e.type==='tip7'&&e.result?.day!=null)m.unshift('Day '+e.result.day);
  if(e.type==='tip9'&&e.result?.score!=null)m.unshift('Score: '+e.result.score+'/9');
  if(e.type==='session'&&e.result?.completedBlocks!=null)m.unshift(e.result.completedBlocks+' activities');
  return m.join(' · ');
}
function entryCard(e){
  const archive=entryIsArchive(e);const note=e.reflection?.text??e.note??'';
  const tags=safeArray(e.topics).map(t=>focusLabels[t]||t);
  return '<article class="tip-card"><div class="entry-meta"><span>'+esc(labels[e.type]||e.type||'Entry')+(archive?' · Historical':e.source==='v2-import'?' · V2 import':'')+'</span><time>'+esc(prettyDate(e.createdAt))+'</time></div><h3>'+esc(e.title||'Note')+'</h3>'+
    (note?'<p class="entry-note">'+esc(note)+'</p>':'')+(metricsLine(e)?'<p class="muted">'+esc(metricsLine(e))+'</p>':'')+(tags.length?'<p class="topic-tag">'+esc(tags.join(' · '))+'</p>':'')+
    (e.activity?.kind==='drill'&&getDrill(e.activity.drillId)?'<a class="arrow-link" href="#/drill/'+encodeURIComponent(e.activity.drillId)+'/golfer">View practiced drill <span aria-hidden="true">→</span></a>':'')+
    (note&&e.id?'<button type="button" class="small-button find-drills" data-action="find-entry-drills" data-id="'+esc(e.id)+'">Find related drills</button>':'')+
    (archive?'<details><summary>Historical record details</summary><p class="entry-note muted">'+esc(JSON.stringify(e,null,2))+'</p></details>':'<div class="entry-actions"><button class="small-button" data-action="edit" data-id="'+esc(e.id)+'">Edit</button><button class="small-button danger" data-action="delete" data-id="'+esc(e.id)+'">Delete</button></div>')+'</article>';
}
function renderJournal(){
  const entries=getJournal();
  return back('home','Ask TIP')+intro('My Golf','Your notes, rounds and practice history.')+'<a class="tip-button tip-button--primary" href="#/tell//golfer">Add note</a><a class="arrow-link" href="#/settings">Settings &amp; backups <span aria-hidden="true">→</span></a>'+
    (entries.length?'<p class="muted">'+entries.length+' '+(entries.length===1?'entry':'entries')+'</p><div class="cards">'+entries.map(entryCard).join('')+'</div>':'<section class="tip-card"><h2>No notes yet</h2><p class="muted">A few words after a round, practice or lesson are enough.</p></section>');
}
function settingsButton(action,title,description){return '<div class="tip-card"><h3>'+title+'</h3><p class="muted">'+description+'</p><button class="tip-button tip-button--secondary" data-action="'+action+'">'+title+'</button></div>'}
function renderSettings(){return back('golfer','My Golf')+intro('Settings','Manage your Coach data and understand this preview.')+
  '<section class="tip-card"><h2>About TIPCoach</h2><p>Ask TIP and explore the drill library. A personal golf companion from The Irish Par, within TIPTraining — Build the Player.</p><p class="info">Phase 4E · Guided practice connections · Complete four-dimension library · 477 developed drill instructions; professional review pending. Curated guidance, optional clarification and metadata-based drill discovery, not conversational AI or a substitute for a qualified professional. Journal entries are not automatically analysed.</p><p class="info">Notes are stored in this browser. TIP7 and TIP9 links open related existing practices. Progress remains separate; no account or server sync.</p></section>'+
  settingsButton('export','Export My Golf','Download the complete current V3-compatible snapshot, including historical TIP7/TIP9 activity, memory and other preserved fields.')+
  settingsButton('restore','Restore a backup','Replace the Coach copy with a valid V3 JSON backup. Export your current copy first.')+
  settingsButton('legacy-export','Export original V3 data','Download the original legacy V3 snapshot, if available on this browser. Coach never writes to it.')+
  settingsButton('raw-export','Export raw Coach data','Recovery option if a stored Coach snapshot cannot be read.')+
  settingsButton('import-v2','Import legacy V2 history','Add available V2 records from this browser without replacing existing Journal entries.')+
  '<p class="review-note">TIPCoach · Phase 4E · TIP Design System 1.1.0</p>';
}
function render(){
  const {route,param,source}=currentRoute();
  storageError='';
  try{TIPState.get()}catch(e){storageError=e.message||'Unable to read local data.'}
  if(storageError&&['tell','golfer'].includes(route)){view.innerHTML=back('home','Ask TIP')+intro('My Golf data needs attention','')+'<section class="tip-card"><p class="error">'+esc(storageError)+'</p><a class="tip-button tip-button--secondary" href="#/settings">Open recovery options</a></section>'}
  else{view.innerHTML=({home:renderHome,tell:()=>renderTell(param,source),ask:()=>param?renderTopics('ask',param):back('home','Ask TIP')+renderDrills(searchState.ask,savedDrills(),'ask'),explore:()=>param?renderTopics('explore',param):back('home','Ask TIP')+renderDrills(searchState.explore,savedDrills(),'explore'),favorites:()=>back('home','Ask TIP')+renderDrills(searchState.favorites,savedDrills(),'favorites'),drill:()=>renderDrillDetail(param,source,savedDrills(),['home','ask'].includes(source)?getAskContext(coachingQuery(searchState.ask).query,searchState.ask):undefined),golfer:renderJournal,settings:renderSettings}[route])()}
  view.focus({preventScroll:true});window.scrollTo(0,0);
}
function formError(form,message){const el=form.querySelector('[data-form-error]');el.textContent=message;el.hidden=false}
function payload(form,existing){
  const data=new FormData(form);
  const note=String(data.get('note')||'').trim();
  if(!existing&&!note)throw new Error('Enter a note before saving.');
  const type=String(data.get('type')||'note');
  if(!types.includes(type))throw new Error('Choose a valid entry type.');
  const metrics={...(existing?.metrics||{})};
  for(const k of Object.keys(metricLabels)){
    const v=data.get('metric_'+k);
    if(v===''||v==null){delete metrics[k];continue}
    const n=Number(v);if(!Number.isFinite(n)||n<0)throw new Error('Check the numeric details.');metrics[k]=n;
  }
  const selected=safeArray(data.getAll('topics')).filter(k=>focusKeys.includes(k));
  const allTopics=[...safeArray(existing?.topics).filter(k=>!focusKeys.includes(k)),...selected];
  const inputDate=String(data.get('createdAt')||'');
  const createdAt=inputDate&&inputDate!==localDate(existing?.createdAt)?new Date(inputDate).toISOString():existing?.createdAt||(inputDate?new Date(inputDate).toISOString():new Date().toISOString());
  return {type,title:String(data.get('title')||'').trim()||labels[type],createdAt,metrics,topics:allTopics,
    dimensions:existing?.dimensions??(type==='practice'||type==='round'?['skill']:[]),
    reflection:{...(existing?.reflection||{}),text:note}};
}
// Only this new, direct Tell submit path can attest a Daily Touch. Imports, restores,
// edits, favourites and all read-only routes retain their existing behaviour.
const savedTellForms=new WeakSet();
function recordNewJournalTouch(entry,drillId,selectedType){
  try{
    const completedAt=new Date().toISOString();
    // Confirm the exact newly returned entry was committed, not merely constructed.
    const matches=TIPState.get().journal.filter(item=>item.id===entry.id);
    if(matches.length!==1||JSON.stringify(matches[0])!==JSON.stringify(entry))return;
    if(!entry.reflection?.text?.trim()||selectedType==='equipment')return;
    const validDrill=!!drillId&&!!getDrill(drillId)&&entry.activity?.kind==='drill'&&entry.activity.drillId===drillId;
    if(drillId&&!validDrill)return;
    if(entry.source==='coach-drill'&&(!validDrill||entry.type!=='practice'))return;
    if(entry.source==='coach-tell'&&!['note','round','practice','lesson'].includes(entry.type))return;
    const facts=Object.freeze({
      directUserAction:true,newCompletion:true,persistedAndValidated:true,normalExperience:true,
      newEntry:true,notePresent:true,source:entry.source,entryType:entry.type,validDrill,
      completionKey:entry.id,completedAt
    });
    // Load the optional pinned ledger only after successful persistence. It never
    // holds up journal navigation, nor receives note text, metrics or drill identity.
    void import('./vendor/tipcore-0.6.0/daily-touch/1.1.0/index.mjs').then(async ({coachCompletion,createIndexedDBStore})=>{
      const event=await coachCompletion(facts);
      if(event)await createIndexedDBStore().record(event);
    }).catch(()=>{});
  }catch{/* Optional bookkeeping must never interrupt the saved journal. */}
}
function save(form,existing=null){
  const p=payload(form,existing);
  if(existing)return updateJournalEntry(existing.id,p);
  const drillId=form.dataset.drillId||currentRoute().param;
  const drill=getDrill(drillId);
  const entry=drill
    ?addJournalEntry({...p,type:'practice',title:p.title==='Note'?drill.title:p.title,source:'coach-drill',dimensions:[drill.dimension.toLowerCase()],activity:{kind:'drill',drillId:drill.id}})
    :addJournalEntry({...p,source:'coach-tell'});
  // The generated journal ID is stable and the UTC instant is the actual save,
  // independent of the user's optional historical journal date.
  recordNewJournalTouch(entry,drillId,p.type);
  return entry;
}
function download(raw,filename){if(raw===null)throw new Error('No saved snapshot was found on this browser.');const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);flash('Backup download started.')}
function entryById(id){return getJournal().find(e=>e.id===id)}
view.addEventListener('submit',event=>{
  if(event.target.id==='askTipForm'){
    event.preventDefault();const form=event.target,data=new FormData(form);
    const query=String(data.get('query')||'').trim().slice(0,300);
    if(!query){const field=form.querySelector('textarea');field.value='';field.reportValidity();return;}
    searchState.ask={...freshAsk(),query,dimension:String(data.get('dimension')||'All'),location:String(data.get('location')||''),maxMinutes:String(data.get('maxMinutes')||'')};
    showAskAnswer();return;
  }
  if(event.target.id==='drillSearchForm'){
    event.preventDefault();const form=event.target,mode=form.dataset.mode;if(!searchState[mode])return;
    const data=new FormData(form);
    searchState[mode]={query:String(data.get('query')||'').slice(0,300),dimension:String(data.get('dimension')||'All'),location:String(data.get('location')||''),maxMinutes:String(data.get('maxMinutes')||''),limit:24};
    render();return;
  }
  if(event.target.id!=='tellForm')return;event.preventDefault();
  if(savedTellForms.has(event.target))return;
  try{save(event.target);savedTellForms.add(event.target);go('golfer');flash('Note saved to My Golf.')}catch(e){formError(event.target,e.message||'Unable to save. Your text is still here.')}
});
view.addEventListener('click',event=>{
  const button=event.target.closest('[data-action]');if(!button)return;
  try{const id=button.dataset.id;const action=button.dataset.action;
    if(action==='find-entry-drills'){const entry=entryById(id);if(entry)searchFromReflection(entry.reflection?.text??entry.note??'');return;}
    if(action==='favorite-drill'){const added=toggleFavorite(TIPState,id);render();flash(added?'Drill saved.':'Drill removed from saved drills.');return;}
    if(action==='example-query'){searchState.ask={...freshAsk(),query:button.dataset.query||''};showAskAnswer();return;}
    if(action==='clarify-ask'||action==='change-clarification'){
      const {route,param}=currentRoute();if(route!=='home'&&(route!=='ask'||param))return;
      const question=getClarification(searchState.ask.query);if(!question)return;
      const choice=action==='change-clarification'?'':button.dataset.choice;
      if(choice!==''&&choice!=='skip'&&!question.choices.some(c=>c.id===choice))return;
      searchState.ask={...searchState.ask,clarification:choice,limit:3};showAskAnswer();return;
    }
    if(action==='clear-drills'){const {route}=currentRoute();if(searchState[route]){searchState[route]=freshSearch();render();}return;}
    if(action==='more-drills'){const {route}=currentRoute();const mode=route==='home'?'ask':route;if(searchState[mode]){searchState[mode].limit+=mode==='ask'?12:24;refreshDrillResults(mode);const next=document.querySelectorAll('.drill-row')[Math.max(0,searchState[mode].limit-(mode==='ask'?12:24))];if(next)next.focus({preventScroll:true});}return;}
    if(action==='edit'){const e=entryById(id);if(!e||entryIsArchive(e))return;dialogBody.innerHTML='<div class="dialog-head"><h2 id="edit-heading">Edit note</h2><button class="small-button" data-close aria-label="Close dialog">×</button></div>'+reflectionForm(e);dialog.showModal();}
    if(action==='delete'){const e=entryById(id);if(e&&!entryIsArchive(e)&&confirm('Delete this entry from the Coach Journal?')){deleteJournalEntry(id);render();flash('Entry deleted from Coach.');}}
    if(action==='export')download(TIPState.exportSnapshot(),'tip-coach-golfer.json');
    if(action==='legacy-export')download(TIPState.exportRaw(LEGACY_KEY),'tipos-v3-original.json');
    if(action==='raw-export')download(TIPState.exportRaw(STORAGE_KEY),'tip-coach-raw.json');
    if(action==='restore')restoreFile.click();
    if(action==='import-v2'){const found=detectV2Data();if(!found.available){flash('No legacy V2 data was found on this browser.');return}if(confirm('Import available V2 history into Coach? Existing entries will be kept.')){const result=importV2FromThisDevice();go('golfer');flash(result.imported+' V2 entries imported.');}}
  }catch(e){flash(e.message||'Could not complete that action.')}
});
dialog.addEventListener('click',event=>{if(event.target===dialog||event.target.closest('[data-close]'))dialog.close()});
dialog.addEventListener('submit',event=>{if(event.target.id!=='editForm')return;event.preventDefault();try{const entry=entryById(event.target.dataset.entryId);if(!entry||entryIsArchive(entry))throw new Error('This record cannot be edited.');save(event.target,entry);dialog.close();render();flash('Note updated.')}catch(e){formError(event.target,e.message||'Could not save changes.')}});
restoreFile.addEventListener('change',async()=>{
  const file=restoreFile.files?.[0];if(!file)return;
  try{const raw=await file.text();if(confirm('Replace the current Coach data with this backup? Your original legacy V3 data will not be changed.')){TIPState.restoreSnapshot(raw);go('golfer');flash('Backup restored to Coach.');}}
  catch(e){flash(e.message||'Could not restore the backup.')}finally{restoreFile.value=''}
});
window.addEventListener('hashchange',render);
if(!location.hash)location.hash='#/home';
render();
