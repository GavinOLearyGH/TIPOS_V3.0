
import {TIPState,STORAGE_KEY,LEGACY_KEY} from './state.js';
import {getJournal,addJournalEntry,updateJournalEntry,deleteJournalEntry} from './journal.js';
import {detectV2Data,importV2FromThisDevice} from './import-v2.js';
import {topics} from './topics.js';

const view=document.getElementById('view');
const status=document.getElementById('status');
const dialog=document.getElementById('entryDialog');
const dialogBody=document.getElementById('entryDialogBody');
const restoreFile=document.getElementById('restoreFile');
const labels={note:'Reflection',round:'Round',practice:'Practice',lesson:'Lesson',equipment:'Equipment',tip7:'TIP7',tip9:'TIP9',session:'Session'};
const types=['note','round','practice','lesson','equipment'];
const metricLabels={score:'Score',fairways:'Fairways',gir:'Greens in regulation',putts:'Putts',upDowns:'Up & downs',penalties:'Penalties',duration:'Minutes',balls:'Balls / reps'};
const focusLabels={contact:'Contact',tempo:'Tempo',teeControl:'Tee control',approachPlay:'Approach play',puttingPace:'Putting pace',puttingStartLine:'Putting start line',shortGame:'Short game',routine:'Routine',wedgeDistance:'Wedge distance',startDirection:'Start direction',lowPoint:'Low point',equipment:'Equipment'};
const focusKeys=Object.keys(focusLabels);
const esc=(v='')=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=(s)=>'<span class="action-symbol" aria-hidden="true">'+s+'</span>';
const safeArray=v=>Array.isArray(v)?v:[];
let timer;
let storageError='';
function flash(message){clearTimeout(timer);status.textContent=message;status.hidden=false;timer=setTimeout(()=>{status.hidden=true},5000)}
function back(route,label='Back'){return '<a class="back" href="#/'+route+'">← '+label+'</a>'}
function intro(title,copy){return '<section class="intro"><h1>'+title+'</h1>'+(copy?'<p class="subtitle">'+copy+'</p>':'')+'</section>'}
function go(route){const hash='#/'+route;if(location.hash===hash)render();else location.hash=hash}
function currentRoute(){const [raw='',param='']=location.hash.replace(/^#\/?/,'').split('/');return {route:raw==='tip'?'home':raw==='journal'?'golfer':['home','tell','ask','explore','golfer','settings'].includes(raw)?raw:'home',param}}
function actionCard(title,description,route,symbol,action,primary=false){return '<article class="tip-card action-card '+(primary?'primary':'')+'"><div class="card-title">'+icon(symbol)+'<h2>'+title+'</h2></div><p>'+description+'</p><a class="'+(primary?'tip-button tip-button--primary':'arrow-link')+'" href="#/'+route+'">'+action+(primary?'':'<span aria-hidden="true">→</span>')+'</a></article>'}
function renderHome(){
  return '<section class="intro"><div class="eyebrow">Tell · Ask · Explore</div><h1>Understand your game.<br>Find your next step.</h1><p class="subtitle">What’s on your mind about your golf?</p></section><div class="cards">'+
    actionCard('Tell Coach','Played today, practiced, or had a lesson? Share what happened.','tell','✎','Share your experience',true)+
    actionCard('Ask Coach','Find a starting point for common golf questions.','ask','?','Browse questions')+
    actionCard('Explore','Learn about the Four Dimensions, course decisions and equipment.','explore','◇','Explore topics')+'</div><p class="review-note">The Irish Par · Golf. Beyond the Course.</p>';
}
function localDate(iso){const d=new Date(iso||Date.now());return Number.isFinite(d.getTime())?new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,16):''}
function entryIsArchive(e){return !e.id||!types.includes(e.type)||['tip7','tip9','session'].includes(e.type)||['tip7','tip9','tip-session'].includes(e.source)}
function reflectionForm(entry=null){
  const edit=!!entry;
  const text=entry?.reflection?.text??entry?.note??'';
  const selected=types.includes(entry?.type)?entry.type:'note';
  return '<form id="'+(edit?'editForm':'tellForm')+'" data-entry-id="'+esc(entry?.id)+'">'+
    '<label>'+ (edit?'Reflection':'What would you like Coach to remember?')+'<textarea class="tip-input" name="note" rows="5" maxlength="4000" '+(edit?'':'required')+' placeholder="For example: drove it well today, but struggled with short putts.">'+esc(text)+'</textarea></label>'+
    '<details '+(edit?'open':'')+'><summary>Optional details</summary><div class="details-content">'+
    '<label>Type<select class="tip-input" name="type">'+types.map(t=>'<option value="'+t+'" '+(selected===t?'selected':'')+'>'+labels[t]+'</option>').join('')+'</select></label>'+
    '<label>Title<input class="tip-input" name="title" maxlength="120" value="'+esc(entry?.title??'')+'" placeholder="Optional"></label>'+
    '<label>Date & time<input class="tip-input" type="datetime-local" name="createdAt" value="'+esc(edit?localDate(entry.createdAt):'')+'"></label>'+
    '<details '+(edit&&Object.keys(entry.metrics||{}).length?'open':'')+'><summary>Round or practice metrics</summary><div class="metric-grid">'+Object.entries(metricLabels).map(([k,v])=>'<label>'+v+'<input class="tip-input" type="number" inputmode="decimal" step="any" min="0" name="metric_'+k+'" value="'+esc(entry?.metrics?.[k]??'')+'"></label>').join('')+'</div></details>'+
    '<details><summary>Focus topics</summary><div class="chip-list">'+focusKeys.map(k=>'<label class="chip"><input type="checkbox" name="topics" value="'+k+'" '+(safeArray(entry?.topics).includes(k)?'checked':'')+'>'+focusLabels[k]+'</label>').join('')+'</div></details>'+
    '</div></details><p class="error" role="alert" data-form-error hidden></p><button class="tip-button tip-button--primary" type="submit">'+(edit?'Save changes':'Save to My Golf')+'</button>'+
    (!edit?'<p class="info">Your reflection is stored in this browser. You can edit, delete or export it from My Golf and Settings.</p>':'')+'</form>';
}
function renderTell(){return back('home','Home')+intro('Tell Coach','A few words are enough. You don’t need to record every shot.')+'<section class="tip-card">'+reflectionForm()+'</section>'}
function renderTopics(mode,id){
  const ask=mode==='ask'; const topic=topics.find(t=>t.id===id);
  if(topic)return back(mode,ask?'Questions':'Explore topics')+intro(esc(ask?topic.question:topic.title),esc(topic.dimension))+'<article class="tip-card"><h2>Consider this</h2><p>'+esc(topic.body)+'</p><h2>Your next step</h2><p>'+esc(topic.step)+'</p>'+(topic.link?'<a class="tip-button tip-button--secondary" href="'+topic.link+'">'+esc(topic.linkLabel)+' ↗</a><p class="info">Opens the independent product. Progress is not shared.</p>':'')+'<a class="arrow-link" href="#/tell">Save a reflection <span aria-hidden="true">→</span></a></article><p class="review-note">General educational preview. Content is pending professional review and does not replace individual golf, fitness or medical advice.</p>';
  return back('home','Home')+intro(ask?'Ask Coach':'Explore',ask?'Choose a common question to find a starting point. Open-ended conversations are planned for Phase 2B.':'Discover ways to understand and develop your game.')+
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
  return '<article class="tip-card"><div class="entry-meta"><span>'+esc(labels[e.type]||e.type||'Entry')+(archive?' · Historical':e.source==='v2-import'?' · V2 import':'')+'</span><time>'+esc(prettyDate(e.createdAt))+'</time></div><h3>'+esc(e.title||'Reflection')+'</h3>'+
    (note?'<p class="entry-note">'+esc(note)+'</p>':'')+(metricsLine(e)?'<p class="muted">'+esc(metricsLine(e))+'</p>':'')+(tags.length?'<p class="topic-tag">'+esc(tags.join(' · '))+'</p>':'')+
    (archive?'<details><summary>Historical record details</summary><p class="entry-note muted">'+esc(JSON.stringify(e,null,2))+'</p></details>':'<div class="entry-actions"><button class="small-button" data-action="edit" data-id="'+esc(e.id)+'">Edit</button><button class="small-button danger" data-action="delete" data-id="'+esc(e.id)+'">Delete</button></div>')+'</article>';
}
function renderJournal(){
  const entries=getJournal();
  return intro('My Golf','Your personal Journal. Reflections and historical practice records stay together.')+'<a class="tip-button tip-button--primary" href="#/tell">Add a reflection</a>'+
    (entries.length?'<p class="muted">'+entries.length+' '+(entries.length===1?'entry':'entries')+'</p><div class="cards">'+entries.map(entryCard).join('')+'</div>':'<section class="tip-card"><h2>No reflections yet</h2><p class="muted">Add a thought after a round, practice or lesson whenever you have something worth remembering.</p></section>');
}
function settingsButton(action,title,description){return '<div class="tip-card"><h3>'+title+'</h3><p class="muted">'+description+'</p><button class="tip-button tip-button--secondary" data-action="'+action+'">'+title+'</button></div>'}
function renderSettings(){return intro('Settings','Manage your Coach data and understand this preview.')+
  '<section class="tip-card"><h2>About TIP Coach</h2><p>Tell, Ask and Explore. A personal golf companion from The Irish Par, within TIPOS — Build the Player.</p><p class="info">Phase 2A preview · Curated educational guidance, not a conversational AI or a substitute for a qualified professional.</p><p class="info">Reflections are stored in this browser. No account, server sync, or integration with independent TIP7/TIP9 progress.</p></section>'+
  settingsButton('export','Export My Golf','Download the complete current V3-compatible snapshot, including historical TIP7/TIP9 activity, memory and other preserved fields.')+
  settingsButton('restore','Restore a backup','Replace the Coach copy with a valid V3 JSON backup. Export your current copy first.')+
  settingsButton('legacy-export','Export original V3 data','Download the original TIPOS V3 snapshot, if available on this browser. Coach never writes to it.')+
  settingsButton('raw-export','Export raw Coach data','Recovery option if a stored Coach snapshot cannot be read.')+
  settingsButton('import-v2','Import TIPOS V2 history','Add available V2 records from this browser without replacing existing Journal entries.')+
  '<p class="review-note">TIP Coach · Phase 2A · TIP Design System 1.0.0</p>';
}
function render(){
  const {route,param}=currentRoute();
  document.querySelectorAll('[data-nav]').forEach(a=>{const active=a.dataset.nav===route||(a.dataset.nav==='home'&&['tell','ask','explore'].includes(route));if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  storageError='';
  try{TIPState.get()}catch(e){storageError=e.message||'Unable to read local data.'}
  if(storageError&&['tell','golfer'].includes(route)){view.innerHTML=intro('My Golf data needs attention','')+'<section class="tip-card"><p class="error">'+esc(storageError)+'</p><a class="tip-button tip-button--secondary" href="#/settings">Open recovery options</a></section>'}
  else{view.innerHTML=({home:renderHome,tell:renderTell,ask:()=>renderTopics('ask',param),explore:()=>renderTopics('explore',param),golfer:renderJournal,settings:renderSettings}[route])()}
  view.focus({preventScroll:true});window.scrollTo(0,0);
}
function formError(form,message){const el=form.querySelector('[data-form-error]');el.textContent=message;el.hidden=false}
function payload(form,existing){
  const data=new FormData(form);
  const note=String(data.get('note')||'').trim();
  if(!existing&&!note)throw new Error('Enter a reflection before saving.');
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
function save(form,existing=null){const p=payload(form,existing);if(existing)updateJournalEntry(existing.id,p);else addJournalEntry({...p,source:'coach-tell'});}
function download(raw,filename){if(raw===null)throw new Error('No saved snapshot was found on this browser.');const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);flash('Backup download started.')}
function entryById(id){return getJournal().find(e=>e.id===id)}
view.addEventListener('submit',event=>{
  if(event.target.id!=='tellForm')return;event.preventDefault();
  try{save(event.target);go('golfer');flash('Reflection saved to My Golf.')}catch(e){formError(event.target,e.message||'Unable to save. Your text is still here.')}
});
view.addEventListener('click',event=>{
  const button=event.target.closest('[data-action]');if(!button)return;
  try{const id=button.dataset.id;const action=button.dataset.action;
    if(action==='edit'){const e=entryById(id);if(!e||entryIsArchive(e))return;dialogBody.innerHTML='<div class="dialog-head"><h2 id="edit-heading">Edit reflection</h2><button class="small-button" data-close aria-label="Close dialog">×</button></div>'+reflectionForm(e);dialog.showModal();}
    if(action==='delete'){const e=entryById(id);if(e&&!entryIsArchive(e)&&confirm('Delete this entry from the Coach Journal?')){deleteJournalEntry(id);render();flash('Entry deleted from Coach.');}}
    if(action==='export')download(TIPState.exportSnapshot(),'tip-coach-golfer.json');
    if(action==='legacy-export')download(TIPState.exportRaw(LEGACY_KEY),'tipos-v3-original.json');
    if(action==='raw-export')download(TIPState.exportRaw(STORAGE_KEY),'tip-coach-raw.json');
    if(action==='restore')restoreFile.click();
    if(action==='import-v2'){const found=detectV2Data();if(!found.available){flash('No TIPOS V2 data was found on this browser.');return}if(confirm('Import available V2 history into Coach? Existing entries will be kept.')){const result=importV2FromThisDevice();go('golfer');flash(result.imported+' V2 entries imported.');}}
  }catch(e){flash(e.message||'Could not complete that action.')}
});
dialog.addEventListener('click',event=>{if(event.target===dialog||event.target.closest('[data-close]'))dialog.close()});
dialog.addEventListener('submit',event=>{if(event.target.id!=='editForm')return;event.preventDefault();try{const entry=entryById(event.target.dataset.entryId);if(!entry||entryIsArchive(entry))throw new Error('This record cannot be edited.');save(event.target,entry);dialog.close();render();flash('Reflection updated.')}catch(e){formError(event.target,e.message||'Could not save changes.')}});
restoreFile.addEventListener('change',async()=>{
  const file=restoreFile.files?.[0];if(!file)return;
  try{const raw=await file.text();if(confirm('Replace the current Coach data with this backup? Your original TIPOS V3 data will not be changed.')){TIPState.restoreSnapshot(raw);go('golfer');flash('Backup restored to Coach.');}}
  catch(e){flash(e.message||'Could not restore the backup.')}finally{restoreFile.value=''}
});
window.addEventListener('hashchange',render);
if(!location.hash)location.hash='#/home';
render();
