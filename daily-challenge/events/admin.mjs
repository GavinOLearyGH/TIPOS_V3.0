import qrCode from './vendor/qrcode.mjs';
import {configured,isRehearsal,isSharedEvents,organizer,sharePage,shotURL,distance,seriesPage} from './client.mjs?v=54-activities';
import {openLandingPreview} from './landing-preview.mjs?v=10-cover';
import {coverPicker} from './cover-editor.mjs?v=54-activities';
import {localTime} from './time.mjs';
import {button,cards,eventLabels,statusClass,timing,eventTime,confirmDelete,statusFilter} from './event-cards.mjs?v=11-event-management';
import {displayStatus,sortEvents,organizeDetail} from './organizer-workspace.mjs?v=54-activities';
import {listHostedTipmas,usesOrganizerSession,handleOrganizerSignIn} from './hosted-tipmas-admin.mjs?v=54-activities';
import {tipmasWeatherSeriesId} from './tipmas-pilot.mjs?v=49-tipmas-unlock';
const el=id=>document.getElementById(id),form=el('form'),f=form.elements;
let events=[],holes=[],selected=null,entries=null,renderVersion=0,mode='list';
const query=new URLSearchParams(location.search);
const fullManager=isRehearsal||isSharedEvents;
const tab=fullManager&&['single','multi'].includes(query.get('tab'))?query.get('tab'):fullManager?'all':'single';
let inventory=[],renderDetail=()=>{};
const search=el('event-search');
search.value=query.get('q')??'';
const statusInput=el('status-filter');
const filter=statusFilter(statusInput,()=>paintList());
function multiLink(e,action){
 const url=seriesPage(e?.id,true);
 url.searchParams.set('from',tab);
 if(search.value.trim())url.searchParams.set('q',search.value.trim());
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
 el('event-cards').hidden=el('event-filter').hidden=el('status-counts').hidden=view!=='list';
 el('sample-recap-prompt').hidden=!isRehearsal||view!=='list';
 el('detail-nav').hidden=el('detail-content').hidden=true;
 el('new').hidden=view!=='list';
 el('back-row').hidden=view==='list';
 el('editor').hidden=view!=='edit';
 el('workspace').hidden=view!=='detail';
 el('links').hidden=el('results').hidden=true;
}
function edit(e){
 selected=e;show('edit');form.reset();coverPicker(el('cover-choice'),e?.cover,{allowUpload:!isSharedEvents});
 const c=e?.challenges[0],s=c?.setup;
 const day=localTime(Date.now(),'America/New_York').slice(0,10);
 for(const [k,value] of Object.entries({name:e?.name??'',publicTitle:e?.publicTitle??'',welcome:e?.welcome??'',brand:e?.brand??'',logo:e?.logo??'',zone:e?.zone??'America/New_York',
  openLocal:e?localTime(e.opens,e.zone):day+'T09:00',closeLocal:e?localTime(e.closes,e.zone):day+'T17:00',
  maxAttempts:e?.maxAttempts??'',mph:s?.mph??0,angle:s?.windAngle??0,speed:String(s?.speed??1).replace(/^0\./,'.'),firmness:s?.weather?.eventTurf??'neutral'}))f[k].value=value;
 conditions(c?.hole??6,s?.tee??'forward',s?.pin??'middle');
 el('setup-state').textContent=eventLabels[e?.status??'draft'];
 el('save').textContent=e?.published?'Save changes':'Save draft';
 f.name.focus();
}
async function detail(e,panel){
 selected=e;entries=null;show('detail');const version=renderVersion;
 const c=e.challenges[0];
 el('selected-title').textContent=e.name;
 el('selected-summary').textContent=c.label+' · '+(e.maxAttempts==null?'Unlimited attempts':e.maxAttempts+' attempts per player')+' · '+timing(e);
 el('selected-state').textContent=eventLabels[displayStatus(e)];
 el('selected-state').className=statusClass(displayStatus(e));
 el('detail-edit').hidden=!e.editable;
 el('publish').hidden=e.published;
 el('charity').hidden=!(isRehearsal&&c.hole===6);
 el('preview').hidden=e.published;el('open-player').hidden=el('share-quick').hidden=true;
 const share=el('links'),result=el('results');
 share.dataset.unavailable=result.dataset.unavailable='true';
 renderDetail=organizeDetail(el('detail-nav'),el('detail-content'),{
  event:()=>({...selected,type:'single'}),activities:()=>[{name:c.label,opens:selected.opens,closes:selected.closes,status:selected.status,challenge:c,maxAttempts:selected.maxAttempts}],share,results:result,
  activityBoard:()=>share.dataset.unavailable?null:el('board-link').href,
  board:()=>share.dataset.unavailable?[]:[['Event leaderboard',el('board-link').href]],
  settings:()=>[e.maxAttempts==null?'Unlimited attempts':'Attempt limit '+e.maxAttempts,
   e.editable?'Event setup can be edited before play starts.':'Competition setup is locked.',
   e.archived?'Archived from the organizer list. Player links and results are retained.':''],
  onSettings:()=>fullManager&&selected.status==='closed'?[button(selected.archived?'Restore':'Archive',()=>archiveEvent(selected,true))]:[]
 });
 if(!e.published)return;
 const [u,board]=await Promise.all([sharePage(e),sharePage(e,{view:'board'})]);
 if(version!==renderVersion)return;
 el('player-link').href=el('open-player').href=u;el('board-link').href=board;el('open-player').hidden=el('share-quick').hidden=false;
 const qr=qrCode(0,'M');qr.addData(u.href);qr.make();const code=qr.createDataURL(6,24);
 el('qr').src=code;el('download-qr').href=code;el('qr-url').textContent=u.href;
 el('qr-help').textContent=isRehearsal?'The QR opens a copy of this setup. After editing, share the updated link or QR. Scores stay in the browser that recorded them.':'Scan to open the player page.';
 if((e.cover??'').startsWith('local:'))el('qr-help').textContent+=' The uploaded cover is only visible in this browser.';
 delete share.dataset.unavailable;renderDetail();
 if(panel==='share')renderDetail.open('Share');
 await results(e.id);
 if(version===renderVersion){delete result.dataset.unavailable;renderDetail();}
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
  return e.activities.length+' activities · '+(e.pilot&&!e.hostedTipmas?'Pages rehearsal':next?'Next unlock '+eventTime(next.opens,e.zone):timing(e));
 }
 return e.challenges[0].label+' · '+timing(e);
};
function copyCard(e){
 return run(async()=>{
  const draft=await organizer(e.type==='multi'?'series-duplicate':'duplicate',{id:e.id});
  if(e.type==='multi'){location.assign(multiLink(draft,'edit'));return;}
  await list(draft.id);notice('Draft copied. No players or attempts were carried over.');edit(draft);
 })();
}
function archiveEvent(e,stay=false){
 return run(async()=>{
  await organizer((e.type==='multi'?'series-':'')+(e.archived?'restore':'archive'),{id:e.id});
  await list(stay?e.id:undefined);notice(e.archived?'Event restored.':'Event archived. Results and player links were retained.');
 })();
}
function paintList(){
 const text=search.value.trim().toLowerCase();
 const typed=inventory.filter(e=>tab==='all'||e.type===tab);
 el('status-counts').replaceChildren(...['live','upcoming','draft','closed'].map(status=>{
  const box=document.createElement('div'),label=document.createElement('span'),count=document.createElement('strong');
  label.textContent=eventLabels[status];count.textContent=typed.filter(e=>displayStatus(e)===status).length;
  box.append(label,count);return box;
 }));
 const matching=filter(typed).filter(e=>!text||[e.name,e.publicTitle,e.welcome,...(e.type==='multi'?e.activities.flatMap(a=>[a.activityName,a.holeLabel]):e.challenges.map(c=>c.label))].some(part=>part?.toLowerCase().includes(text)));
 cards(el('event-cards'),sortEvents(matching),{describe,view:e=>e.type==='multi'?location.assign(multiLink(e)):run(()=>detail(e))(),
  edit:e=>e.type==='multi'?location.assign(multiLink(e,'edit')):edit(e),remove:fullManager?remove:null,publish:publishCard,
  duplicate:copyCard,archive:fullManager?archiveEvent:undefined,share:e=>e.type==='multi'?location.assign(multiLink(e,'share')):run(()=>detail(e,'share'))(),
  typeLabel:true,filtered:Boolean(statusInput.value||text)});
}
function syncSearchLinks(){
 for(const a of document.querySelectorAll('nav[aria-label="Event types"] a')){
  const link=new URL(a.href);if(search.value.trim())link.searchParams.set('q',search.value.trim());else link.searchParams.delete('q');a.href=link;
 }
}
search.oninput=()=>{
 const url=new URL(location.href);if(search.value.trim())url.searchParams.set('q',search.value.trim());else url.searchParams.delete('q');
 history.replaceState(history.state,'',url);syncSearchLinks();paintList();
};
syncSearchLinks();
async function list(id){
 ({events,holes}=await organizer('list'));el('login').hidden=true;
 options(f.hole,holes.map(h=>[h.number,h.label]));
 const chosen=events.find(e=>e.id===id);
 if(chosen){await detail({...chosen,type:'single'});return;}
 const [custom,hosted]=fullManager?await Promise.all([organizer('series-list'),listHostedTipmas()]):[{series:[]},[]];
 inventory=[...events.map(e=>({...e,type:'single'})),...[...hosted,...custom.series].map(e=>({...e,type:'multi'}))];
 selected=null;show('list');paintList();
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
el('login').onsubmit=run(async e=>{const key=new FormData(e.target).get('key');await organizer('list',{},key);sessionStorage.setItem('tip-event-admin',key);e.target.reset();await list();notice(isSharedEvents?'Connected to shared event scoring.':'Connected to isolated test scoring.');});
el('new').onclick=()=>{
 notice('');
 if(tab==='single'){edit(null);return;}
 if(tab==='multi'){location.assign(multiLink(null,'add'));return;}
 el('add-multi').href=multiLink(null,'add');el('event-type-dialog').showModal();
};
el('add-single').onclick=()=>{el('event-type-dialog').close();edit(null);};
el('back').onclick=run(async()=>{notice('');await list();});
el('share-quick').onclick=()=>renderDetail.open('Share');
el('detail-edit').onclick=()=>edit(selected);
el('preview-landing').onclick=run(()=>{if(form.reportValidity())openLandingPreview(Object.fromEntries(new FormData(form)),'single');});
form.onsubmit=run(async()=>{const wasPublished=selected?.published;const e=await organizer('save',{id:selected?.id,...Object.fromEntries(new FormData(form))});await list(e.id);notice(wasPublished?'Scheduled event updated.':'Draft saved.');});
el('publish').onclick=run(async()=>{await organizer('publish',{id:selected.id});await list(selected.id);notice(isSharedEvents?'Event published.':'Test event published.');});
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
const initialId=query.get('event')??undefined;
el('all-tab').hidden=el('multi-tab').hidden=!fullManager;
if(isSharedEvents){
 el('workspace-info').textContent='Manage shared events. Scores are saved on this server and stay separate from TIPmas and Daily Challenge.';
 el('publish').textContent='Publish event';
 f.maxAttempts.parentElement.firstChild.textContent='Attempt limit (per player)';
}
el(tab+'-tab').setAttribute('aria-current','page');
if(isRehearsal){
 const sample=seriesPage(tipmasWeatherSeriesId,true);sample.searchParams.set('sampleRecap','1');
 el('sample-recap-link').href=sample;
 el('workspace-info').textContent='Manage single and multi-activity events. Drafts and scores stay in this browser and do not affect the live site.';
 list(initialId).catch(err=>notice(err.message));
 // Player and board links open in another tab. Refresh results without losing edits.
 window.addEventListener('storage',e=>{if(e.key==='tip-events-pages-rehearsal:v1'&&mode==='detail'&&selected?.published)results().catch(err=>notice(err.message));});
}else if(!configured())notice('Open this organizer against the separate test service.');
else if(usesOrganizerSession)list(initialId).catch(err=>{if(!handleOrganizerSignIn(err))notice(err.message);});
else if(sessionStorage.getItem('tip-event-admin'))list(initialId).catch(err=>{notice(err.message);el('login').hidden=false;});
else el('login').hidden=false;

if(fullManager)setInterval(()=>{
 if(mode!=='detail'||!selected?.published||document.hidden)return;
 const id=selected.id,version=renderVersion;
 Promise.all([organizer('list'),results(id)]).then(([data])=>{
  if(mode!=='detail'||renderVersion!==version||selected?.id!==id)return;
  const updated=data.events.find(e=>e.id===id);if(!updated)return;
  selected={...updated,type:'single'};
  el('selected-summary').textContent=describe(selected);
  el('selected-state').textContent=eventLabels[displayStatus(selected)];
  el('selected-state').className=statusClass(displayStatus(selected));
  el('detail-edit').hidden=!selected.editable;
  renderDetail.refresh(['Overview','Activities','Leaderboards','Settings']);
 }).catch(err=>notice(err.message));
},15000);
if(configured())setInterval(()=>{if(mode==='list'&&!el('event-cards').hidden&&!el('event-cards').contains(document.activeElement))list().catch(err=>notice(err.message));},15000);
