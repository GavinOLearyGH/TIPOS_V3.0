import qrCode from './vendor/qrcode.mjs';
import {configured,isRehearsal,organizer,sharePage,shotURL,distance,seriesPage} from './client.mjs?v=48-tipmas-standings';
import {openLandingPreview} from './landing-preview.mjs?v=10-cover';
import {coverPicker} from './cover-editor.mjs?v=10-cover';
import {localTime} from './time.mjs';
import {cards,eventLabels,statusClass,timing,eventTime,confirmDelete,statusFilter} from './event-cards.mjs?v=10-cover';
const el=id=>document.getElementById(id),form=el('form'),f=form.elements;
let events=[],holes=[],selected=null,entries=null,renderVersion=0,mode='list';
const allView=isRehearsal&&new URLSearchParams(location.search).get('tab')==='all';
const statusInput=el('status-filter');
const filter=statusFilter(statusInput,()=>list().catch(err=>notice(err.message)));
function multiLink(e,action){
 const url=seriesPage(e?.id,true);
 url.searchParams.set('from','all');
 if(statusInput.value)url.searchParams.set('status',statusInput.value);
 if(action)url.searchParams.set('action',action);
 return url;
}
const notice=msg=>{el('notice').textContent=msg;el('notice').hidden=!msg;};
const run=fn=>async e=>{e?.preventDefault();try{await fn(e);}catch(err){notice(err.message);}};
const options=(input,values)=>input.replaceChildren(...values.map(([v,name])=>new Option(name,v)));
function conditions(hole,tee,pin){
 const h=holes.find(item=>item.number===Number(hole))??holes[0];if(!h)return;
 f.hole.value=h.number;options(f.tee,h.tees.map(t=>[t.id,t.name+' · '+t.yards+' yd']));
 options(f.pin,h.pins.map(p=>[p,p.replace(/([A-Z])/g,' $1')]));
 if([...f.tee.options].some(o=>o.value===tee))f.tee.value=tee;
 if([...f.pin.options].some(o=>o.value===pin))f.pin.value=pin;
}
f.hole.onchange=()=>conditions(f.hole.value);
function show(view){
 mode=view;++renderVersion;
 el('event-cards').hidden=el('event-filter').hidden=view!=='list';
 el('new').hidden=view!=='list';
 el('back-row').hidden=view==='list';
 el('editor').hidden=view!=='edit';
 el('workspace').hidden=view!=='detail';
 el('links').hidden=el('results').hidden=true;
}
function edit(e){
 selected=e;show('edit');form.reset();coverPicker(el('cover-choice'),e?.cover);
 const c=e?.challenges[0],s=c?.setup;
 const day=localTime(Date.now(),'America/New_York').slice(0,10);
 for(const [k,value] of Object.entries({name:e?.name??'',publicTitle:e?.publicTitle??'',welcome:e?.welcome??'',brand:e?.brand??'',logo:e?.logo??'',zone:e?.zone??'America/New_York',
  openLocal:e?localTime(e.opens,e.zone):day+'T09:00',closeLocal:e?localTime(e.closes,e.zone):day+'T17:00',
  maxAttempts:e?.maxAttempts??'',mph:s?.mph??0,angle:s?.windAngle??0,speed:String(s?.speed??1).replace(/^0\./,'.'),firmness:s?.weather?.eventTurf??'neutral'}))f[k].value=value;
 conditions(c?.hole??6,s?.tee??'forward',s?.pin??'middle');
 el('setup-state').textContent=e?.published?'Scheduled':'Draft';
 el('save').textContent=e?.published?'Save changes':'Save draft';
 f.name.focus();
}
async function detail(e){
 selected=e;show('detail');const version=renderVersion;
 const c=e.challenges[0];
 el('selected-title').textContent=e.name;
 el('selected-summary').textContent=c.label+' · '+(e.maxAttempts===null?'Unlimited attempts':e.maxAttempts+' attempts per player')+' · '+timing(e);
 el('selected-state').textContent=eventLabels[e.status];
 el('selected-state').className=statusClass(e.status);
 el('detail-edit').hidden=!e.editable;
 el('publish').hidden=e.published;
 el('charity').hidden=!(isRehearsal&&c.hole===6);
 if(!e.published)return;
 const [u,board]=await Promise.all([sharePage(e),sharePage(e,{view:'board'})]);
 if(version!==renderVersion)return;
 el('player-link').href=u;el('board-link').href=board;
 const qr=qrCode(0,'M');qr.addData(u.href);qr.make();const code=qr.createDataURL(6,24);
 el('qr').src=code;el('download-qr').href=code;el('qr-url').textContent=u.href;
 el('qr-help').textContent=isRehearsal?'The QR opens a copy of this setup. After editing, share the updated link or QR. Scores stay in the browser that recorded them.':'Scan to open the player page.';
 if((e.cover??'').startsWith('local:'))el('qr-help').textContent+=' The uploaded cover is only visible in this browser.';
 el('links').hidden=el('results').hidden=false;
 await results(e.id);
}
const remove=async e=>{
 if(!confirmDelete(e.name,e.type==='multi'?e.activities.reduce((n,a)=>n+a.attempts,0):e.attempts))return;
 try{await organizer(e.type==='multi'?'series-delete':'delete',{id:e.id});await list();notice('Event deleted.');}catch(err){notice(err.message);}
};
const publishCard=async e=>{
 try{const published=await organizer(e.type==='multi'?'series-publish':'publish',{id:e.id});await list();notice(e.name+' published'+(published.status==='upcoming'?' and scheduled.':'.'));}
 catch(err){notice(err.message);}
};
const describe=e=>{
 if(e.type==='multi'){
  const next=e.status==='live'?e.activities.find(a=>a.status==='upcoming'):null;
  return e.activities.length+' activities · '+(next?'Next unlock '+eventTime(next.opens,e.zone):timing(e));
 }
 return e.challenges[0].label+' · '+timing(e);
};
async function list(id){
 ({events,holes}=await organizer('list'));el('login').hidden=true;
 options(f.hole,holes.map(h=>[h.number,h.label]));
 const chosen=events.find(e=>e.id===id);
 if(chosen){await detail(chosen);return;}
 const combined=allView?[...events.map(e=>({...e,type:'single'})),...(await organizer('series-list')).series.map(e=>({...e,type:'multi'}))].sort((a,b)=>b.opens-a.opens):events;
 selected=null;show('list');
 cards(el('event-cards'),filter(combined),{describe,view:e=>e.type==='multi'?location.assign(multiLink(e)):detail(e).catch(err=>notice(err.message)),
  edit:e=>e.type==='multi'?location.assign(multiLink(e,'edit')):edit(e),remove:isRehearsal?remove:null,publish:publishCard,typeLabel:allView,filtered:Boolean(statusInput.value)});
}
const countLine=e=>e.players+' players · '+e.attempts+' attempts · '+e.aces+' aces';
async function results(id=selected?.id){
 const data=await organizer('entries',{id});
 if(mode!=='detail'||selected?.id!==id)return;
 entries=data;
 const closest=entries.leaders.find(row=>!row.ace);
 el('stats').replaceChildren(...[['Players',entries.players],['Attempts',entries.attempts],['Aces',entries.aces],['Closest non-ace',distance(closest?.mm)]].map(([label,value])=>{
  const card=document.createElement('div'),term=document.createElement('span'),number=document.createElement('strong');
  term.textContent=label;number.textContent=value;card.append(term,number);return card;
 }));
 el('stats').setAttribute('aria-label',countLine(entries));
 el('no-entries').hidden=entries.attempts>0;
 el('entries').replaceChildren(...entries.entries.map(entry=>{
  const row=document.createElement('tr');
  for(const v of [entry.name,entry.attempts,entry.best===0?'ACE':distance(entry.best)])row.insertCell().textContent=v;
  const button=document.createElement('button');button.className='button secondary';button.textContent=entry.hidden?'Restore':'Hide';
  button.setAttribute('aria-label',button.textContent+' '+entry.name);
  button.onclick=run(async()=>{await organizer('moderate',{id,player:entry.id,hidden:!entry.hidden});await results(id);notice(entry.hidden?'Entry restored.':'Entry hidden from public standings.');});
  row.insertCell().append(button);return row;
 }));
}
el('login').onsubmit=run(async e=>{const key=new FormData(e.target).get('key');await organizer('list',{},key);sessionStorage.setItem('tip-event-admin',key);e.target.reset();await list();notice('Connected to isolated test scoring.');});
el('new').onclick=()=>{
 notice('');
 if(!allView){edit(null);return;}
 el('add-multi').href=multiLink(null,'add');el('event-type-dialog').showModal();
};
el('add-single').onclick=()=>{el('event-type-dialog').close();edit(null);};
el('back').onclick=run(async()=>{notice('');await list();});
el('detail-edit').onclick=()=>edit(selected);
el('preview-landing').onclick=run(()=>{if(form.reportValidity())openLandingPreview(Object.fromEntries(new FormData(form)),'single');});
form.onsubmit=run(async()=>{const wasPublished=selected?.published;const e=await organizer('save',{id:selected?.id,...Object.fromEntries(new FormData(form))});await list(e.id);notice(wasPublished?'Scheduled event updated.':'Draft saved.');});
el('publish').onclick=run(async()=>{await organizer('publish',{id:selected.id});await list(selected.id);notice('Test event published.');});
async function duplicate(mockCharity=false){
 const copy=await organizer('duplicate',{id:selected.id,mockCharity});await list(copy.id);
 notice(mockCharity?'Charity draft created with three attempts. No players or shots were copied.':'Copied settings into a new draft. No players or shots were copied.');edit(copy);
}
el('duplicate').onclick=run(()=>duplicate());
el('charity').onclick=run(()=>duplicate(true));
el('preview').onclick=()=>location.href=shotURL(selected.id,{preview:'1'}).href;
el('link-copy').onclick=run(async()=>{await navigator.clipboard.writeText(el('player-link').href);notice('Player link copied.');});
el('export').onclick=run(async()=>{const {csv}=await organizer('csv',{id:selected.id});const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download='hole-in-one-results.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);});
el('copy').onclick=run(async()=>{await results();const winner=entries.leaders[0];await navigator.clipboard.writeText((isRehearsal?'Rehearsal only — ':'')+selected.name+' — '+countLine(entries)+(winner?' · '+winner.name+' led the board.':''));notice('Recap copied.');});
const initialId=new URLSearchParams(location.search).get('event')??undefined;
el('all-tab').hidden=!isRehearsal;
if(allView){
 el('single-tab').removeAttribute('aria-current');el('all-tab').setAttribute('aria-current','page');
 el('back').textContent='Back to All';
 el('event-cards').setAttribute('aria-label','All events');
}
if(isRehearsal){
 el('workspace-info').textContent=allView?'Manage single and multi-events together. Status follows the saved schedule.':'Manage your one-day challenges. Status follows the saved schedule. Drafts and scores stay in this browser.';
 list(initialId).catch(err=>notice(err.message));
 // Player and board links open in another tab. Refresh results without losing edits.
 window.addEventListener('storage',e=>{if(e.key==='tip-events-pages-rehearsal:v1'&&mode==='detail'&&selected?.published)results().catch(err=>notice(err.message));});
}else if(!configured())notice('Open this organizer against the separate test service.');
else if(sessionStorage.getItem('tip-event-admin'))list(initialId).catch(err=>{notice(err.message);el('login').hidden=false;});
else el('login').hidden=false;

if(configured())setInterval(()=>{if(mode==='list'&&!el('event-cards').hidden&&!el('event-cards').contains(document.activeElement))list().catch(err=>notice(err.message));},15000);
