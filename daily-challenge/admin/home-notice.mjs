import {noticeKey,noticeDefaults,readNotice,writeNotice,buildNotice,noticeState,east} from '../daily/home-notice-model.mjs?v=2';
import {makeNoticeCard} from '../daily/home-notice-card.mjs?v=2';
import {gameRoot} from '../core/navigation.mjs';
import {organizer,isRehearsal,seriesPage,page} from '../events/client.mjs?v=54-activities';
import {localTime} from '../events/time.mjs';

export function mountHomeNotice(panel){
 if(!panel)return;
 const el=id=>panel.querySelector('#'+id),form=el('home-notice-form'),f=form.elements;
 const base=gameRoot(location.href),events=new Map();
 let saved=readNotice(localStorage),timer,preview;
 const draft=()=>({...Object.fromEntries(new FormData(form)),countdown:f.countdown.checked});
 const say=message=>el('home-notice-feedback').textContent=message;
 const datetime=ms=>new Intl.DateTimeFormat('en-US',{timeZone:east,month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(ms);
 const build=d=>buildNotice(d,{base,findEvent:id=>events.get(id)});
 function status(){
  clearTimeout(timer);
  const p=saved.published,now=Date.now(),state=noticeState(p,now);
  el('home-notice-state').textContent=state;
  el('home-notice-hide').disabled=!p;
  el('home-notice-published').textContent=p?
   (p.title+' · '+(p.start===null?'Starts immediately':'Starts '+datetime(p.start))+' · '+(p.end===null?'No expiry':'Ends '+datetime(p.end))):
   'Nothing is published. The homepage stays unchanged.';
  const next=state==='Scheduled'?p.start:state==='Showing'?p?.end:null;
  if(Number.isFinite(next)&&next>now)timer=setTimeout(status,Math.min(2147483647,next-now));
 }
 function load(d){
  for(const [key,value] of Object.entries(d)){
   const field=f.namedItem(key);if(!field)continue;
   if(field.type==='checkbox')field.checked=Boolean(value);
   else if(field===f.destination&&value.startsWith('event:')&&![...field.options].some(o=>o.value===value))
    field.add(new Option('Saved rehearsal event (loading…)',value));
   if(field.type!=='checkbox')field.value=value;
  }
 }
 function render(){
  el('home-notice-link-field').hidden=f.destination.value!=='link';
  preview?.dispose();
  try{
   const d=draft();
   // The design remains visible when schedule or link fields are incomplete.
   let n;
   try{n=build(d);}catch{n=build({...d,title:d.title||'Your headline',destination:'none',showFrom:'',hideAt:''});}
   const box=el('home-notice-preview');
   preview=makeNoticeCard(n,{base,preview:true});
   const at=f.previewPhase.value,window=n.schedule;
   preview.update(window&&at!=='now'?(at==='before'?window.opens-86400000:at==='open'?window.opens:window.closes):Date.now());
   box.replaceChildren(preview.card);
  }catch{el('home-notice-preview').textContent='Add a headline to preview the card.';}
 }
 function persist(next,message){
  try{writeNotice(localStorage,next);saved=next;status();say(message);}
  catch{say('This browser could not save the event card. Check that browser storage is enabled.');}
 }
 form.oninput=render;
 f.previewPhase.onchange=render;
 f.destination.onchange=()=>{
  if(f.destination.value.startsWith('event:')){
   if(f.button.value==='View TIPmas'||!f.button.value)f.button.value='View event';
   if(f.buttonOpen.value==='Play TIPmas'||!f.buttonOpen.value)f.buttonOpen.value='Play event';
  }
  render();
 };
 form.onsubmit=e=>{
  e.preventDefault();
  try{
   const data=draft(),published=build(data);
   if(published.end!==null&&published.end<=Date.now())throw Error('Choose a Hide at time in the future, or clear it.');
   persist({draft:data,published},noticeState(published,Date.now())==='Scheduled'?'Event card scheduled for this browser.':'Event card published in this browser.');
  }catch(err){say(err.message);}
 };
 el('home-notice-save').onclick=()=>persist({...saved,draft:draft()},'Draft saved. The homepage version did not change.');
 el('home-notice-hide').onclick=()=>persist({draft:draft(),published:null},'Event card hidden from this browser’s homepage.');
 el('home-notice-preset').onclick=()=>{load(noticeDefaults());render();say('TIPmas template loaded into the editor. It is not published.');};
 el('home-notice-open').href=base.href;
 window.addEventListener('storage',e=>{if(e.key===noticeKey||e.key===null){saved=readNotice(localStorage);status();}});
 window.addEventListener('pageshow',status);
 load(saved.draft);status();render();
 if(isRehearsal)Promise.all([organizer('list'),organizer('series-list')]).then(([one,multi])=>{
  for(const e of [...one.events,...multi.series]){
   if(!e.published||e.pilot||e.archived)continue;
   events.set(e.id,{...e,url:e.id.startsWith('ser-')?seriesPage(e.id).href:page(e.id).href});
   const o=[...f.destination.options].find(opt=>opt.value==='event:'+e.id);
   if(o)o.textContent=e.name+' (rehearsal)';
   else f.destination.add(new Option(e.name+' (rehearsal)','event:'+e.id));
  }
  const stale=[...f.destination.options].filter(o=>o.value.startsWith('event:')&&!events.has(o.value.slice(6)));
  for(const opt of stale)opt.textContent='Unavailable rehearsal event';
  render();
 }).catch(()=>{/* A manual link or the built-in template still works. */});
}
