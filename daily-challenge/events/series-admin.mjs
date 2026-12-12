import qrCode from './vendor/qrcode.mjs';
import {isRehearsal,isSharedEvents,organizer,seriesPage,page,shareSeries,distance} from './client.mjs?v=54-activities';
import {exampleSeries,nextDate,maxActivities} from './series-model.mjs?v=11-event-management';
import {openLandingPreview} from './landing-preview.mjs?v=10-cover';
import {coverPicker} from './cover-editor.mjs?v=54-activities';
import {localTime} from './time.mjs';
import {button,cards,eventLabels,statusClass,timing,eventTime,confirmDelete,statusFilter} from './event-cards.mjs?v=11-event-management';
import {displayStatus,organizeDetail} from './organizer-workspace.mjs?v=54-activities';
import {listHostedTipmas,isHostedTipmasEvent,hostedTipmasURL,hostedTipmasRecap,hostedTipmasCSV,usesOrganizerSession,handleOrganizerSignIn} from './hosted-tipmas-admin.mjs?v=54-activities';
import {tipmasKpis,tipmasColumns,tipmasShotNote,copyTipmasRecap,sampleTipmasSchedule,sampleTipmasReport,sampleTipmasCsv} from './recap-model.mjs?v=54-activities';
import {tipmasWeatherSeriesId} from './tipmas-pilot.mjs?v=49-tipmas-unlock';
const el=id=>document.getElementById(id),form=el('series-form'),fields=form.elements;
let groups=[],holes=[],selected=null,mode='list',version=0;
const query=new URLSearchParams(location.search);
const sampleMode=isRehearsal&&query.get('sampleRecap')==='1'&&query.get('series')===tipmasWeatherSeriesId;
const returnLink=new URL('admin.html',location.href);
const from=query.get('from');
if(from==='multi'||from==='single')returnLink.searchParams.set('tab',from);
for(const key of ['q','status','rehearsal'])if(query.has(key))returnLink.searchParams.set(key,query.get(key));
let renderDetail=()=>{},scoreLinks=[],mainBoards=[];
const statusInput=el('status-filter'),filter=statusFilter(statusInput,()=>load().catch(err=>notice(err.message)));
el('back-series').textContent='Back to Events';
el((from==='all'?'all':'multi')+'-tab').setAttribute('aria-current','page');

const notice=msg=>{el('series-notice').textContent=msg;el('series-notice').hidden=!msg;};
const run=fn=>async e=>{e?.preventDefault();try{await fn(e);}catch(err){notice(err.message);}};
function field(label,control,name,value){
 const wrapper=document.createElement('label');wrapper.textContent=label;control.name=name;control.value=value??'';wrapper.append(control);return wrapper;
}
function input(type,required=false,maxLength){
 const control=document.createElement('input');control.type=type;control.required=required;if(maxLength)control.maxLength=maxLength;return control;
}
function indexRows(){
 const rows=[...el('series-rows').children];
 rows.forEach((row,i)=>{
  row.querySelector('legend').textContent='Day '+(i+1);
  const remove=row.querySelector('[data-remove]');if(remove)remove.disabled=Boolean(selected?.published)||rows.length<=2;
 });
 el('add-activity').disabled=Boolean(selected?.published)||rows.length>=maxActivities;
}
function addRow(data={}){
 const row=document.createElement('fieldset');row.className='series-row';if(data.id)row.dataset.id=data.id;
 const legend=document.createElement('legend'),grid=document.createElement('div');grid.className='grid';row.append(legend,grid);
 const select=document.createElement('select');select.replaceChildren(...holes.map(h=>new Option(h.label,h.number)));
 const limit=input('number');limit.min=1;limit.max=100;limit.placeholder='Unlimited';
 grid.append(field('Activity title (optional)',input('text',false,46),'activityName',data.name),
  field('Par 3',select,'hole',data.hole??6),
  field('Unlocks',input('datetime-local',true),'openLocal',data.openLocal),
  field('Attempts per player',limit,'maxAttempts',data.maxAttempts));
 const remove=document.createElement('button');remove.type='button';remove.className='button secondary';remove.dataset.remove='';remove.textContent='Remove activity';
 remove.onclick=()=>{row.remove();indexRows();};
 row.append(remove);
 el('series-rows').append(row);indexRows();
}
function show(view){
 mode=view;++version;
 el('detail-nav').hidden=el('detail-content').hidden=true;
 el('series-cards').hidden=el('event-filter').hidden=view!=='list';
 el('series-links').hidden=el('series-recap').hidden=true;el('new-series').hidden=view!=='list';
 el('series-back').hidden=view==='list';
 el('series-picker').hidden=view!=='detail';el('series-editor').hidden=view!=='edit';
}
function edit(group){
 selected=group;show('edit');
 const sample=exampleSeries(Date.now());
 fields.name.value=group?.name??'';
 coverPicker(el('cover-choice'),group?.cover,{allowUpload:!isSharedEvents});
 fields.publicTitle.value=group?.publicTitle??'';fields.welcome.value=group?.welcome??'';
 fields.zone.value=group?.zone??sample.zone;
 fields.closeLocal.value=group?localTime(group.closes,group.zone):sample.closeLocal;
 el('series-rows').replaceChildren();
 const activityList=group?.activities.map(a=>({...a,openLocal:localTime(a.opens,group.zone),name:a.activityName}))??sample.activities;
 activityList.forEach(addRow);
 el('save-series').textContent=group?.published?'Save changes':'Save draft';
 fields.name.focus();
}
function describe(group){
 const next=group.status==='live'?group.activities.find(a=>a.status==='upcoming'):null;
 return group.activities.length+' activities · '+(group.pilot&&!group.hostedTipmas&&!group.sampleStage?'Pages rehearsal':next?'Next unlock '+eventTime(next.opens,group.zone):timing(group));
}
async function detail(group,panel){
 selected=group;show('detail');const current=version;scoreLinks=[];mainBoards=[];
 el('series-name').textContent=group.name;
 el('series-summary').textContent=describe(group);
 el('series-status').textContent=eventLabels[displayStatus(group)];
 el('series-status').className=statusClass(displayStatus(group));
 el('series-player').hidden=el('series-share-quick').hidden=true;
 el('series-player').href=seriesPage(group.id);
 el('publish-series').hidden=group.published;
 el('edit-series').hidden=!group.editable;
 el('duplicate-series').hidden=Boolean(group.pilot);
 const share=el('series-links'),result=el('series-recap');
 share.dataset.unavailable=result.dataset.unavailable='true';
 renderDetail=organizeDetail(el('detail-nav'),el('detail-content'),{
  event:()=>({...selected,type:'multi'}),activities:()=>selected.activities.map(a=>({...a,name:'Day '+a.dayNumber+' · '+a.activityName})),share,results:result,
  activityBoard:a=>resultBoard(a,group.id).href,board:()=>scoreLinks,settings:()=>[group.pilot?'First tee shot counts for the tournament. Replays are for personal bests.':'Each activity has its own attempt limit and leaderboard.',
   group.editable?'Event setup can be edited before play starts.':'Competition setup is locked.',
   group.archived?'Archived from the organizer list. Player links and results are retained.':''],
  onSettings:()=>group.status==='closed'&&!group.pilot?[button(group.archived?'Restore':'Archive',run(async()=>{
   await organizer(group.archived?'series-restore':'series-archive',{id:group.id});await load(group.id);
   notice(group.archived?'Event restored.':'Event archived. Results and player links were retained.');
  }))]:[]
 });
 if(!group.published)return;
 const directBoard=seriesPage(group.id);directBoard.searchParams.set('view','board');
 const [player,board]=group.hostedTipmas?[hostedTipmasURL(group.id),hostedTipmasURL(group.id,{view:'tournament'})]:group.pilot?[seriesPage(group.id),directBoard]:await Promise.all([shareSeries(group.id),shareSeries(group.id,{view:'board'})]);
 if(version!==current)return;
 el('series-player').hidden=el('series-share-quick').hidden=false;el('series-player').href=el('series-player-link').href=player;el('series-board').href=board;
 el('series-qr-url').textContent=player.href;
 let code=null;
 for(const level of ['M','L']){
  try{const qr=qrCode(0,level);qr.addData(player.href);qr.make();code=qr.createDataURL(6,24);break;}catch{/* Offer the standard link if a large setup does not fit in a QR. */}
 }
 el('series-qr').hidden=el('series-download-qr').hidden=!code;
 if(code){el('series-qr').src=code;el('series-download-qr').href=code;}
 el('series-qr-help').textContent=isSharedEvents?'One link for all activities. The leaderboard is shared across devices.':code?'One link for all activities. It carries the setup, not scores. After editing, share the updated link or QR.':'This event setup is too large for a QR. Use the player link.';
 if((group.cover??'').startsWith('local:'))el('series-qr-help').textContent+=' The uploaded cover is only visible in this browser.';
 if(group.hostedTipmas)el('series-qr-help').textContent='One link for all days. Future holes stay wrapped until their scheduled release and each player’s reveal.';
 else if(group.pilot)el('series-qr-help').textContent='This link opens the built-in Pages rehearsal. It does not point to the live TIPmas event.';
 delete share.dataset.unavailable;
 mainBoards=[['Clubhouse board',board.href]];
 if(group.pilot&&!group.hostedTipmas){const tournament=seriesPage(group.id);tournament.searchParams.set('view','tournament');
  mainBoards.unshift(['Tournament standings',tournament.href]);}
 refreshBoardLinks(group.activities);
 if(panel)renderDetail.open(panel==='share'?'Share':panel);
 await recap(group.id);
 if(version===current){delete result.dataset.unavailable;renderDetail();}

}
async function remove(group){
 if(!confirmDelete(group.name,group.activities.reduce((n,a)=>n+a.attempts,0)))return;
 try{await organizer('series-delete',{id:group.id});await load();notice('Event deleted.');}catch(err){notice(err.message);}
}
async function load(id,panel){
 if(isHostedTipmasEvent(id)){
  groups=await listHostedTipmas();
 }else{
  ({series:groups,holes}=await organizer('series-list'));
 }
 let chosen=groups.find(g=>g.id===id);
 if(chosen){
  if(sampleMode){
   chosen=sampleTipmasSchedule({...chosen,name:'TIPmas · Sample Recap'},query.get('activityStage'));
   notice('Pages sample only. Scores and locks are illustrative. Player links open the separate weather rehearsal.');
  }
  await detail(chosen,panel==='activities'?'Activities':sampleMode?'Results & Recap':panel);return;
 }
 selected=null;show('list');
 cards(el('series-cards'),filter(groups),{describe,view:e=>detail(e).catch(err=>notice(err.message)),edit,remove,publish:publishCard,filtered:Boolean(statusInput.value)});
}
el('series-share-quick').onclick=()=>renderDetail.open('Share');
el('new-series').onclick=()=>{notice('');edit(null);};
el('back-series').onclick=()=>location.assign(returnLink);
el('edit-series').onclick=()=>edit(selected);
el('duplicate-series').onclick=run(async()=>{
 const copy=await organizer('series-duplicate',{id:selected.id});
 await load(copy.id);notice('Draft copied. No players or attempts were carried over.');edit(copy);
});
el('add-activity').onclick=()=>{
 const rows=el('series-rows').children,last=rows[rows.length-1].querySelector('[name=openLocal]').value;
 const day=last?nextDate(last.slice(0,10),1):exampleSeries(Date.now()).activities[0].openLocal.slice(0,10);
 addRow({hole:holes[rows.length%holes.length].number,openLocal:day+'T09:00'});
 if(fields.closeLocal.value<=day+'T09:00')fields.closeLocal.value=day+'T20:00';
};
function formData(){
 const activities=[...el('series-rows').children].map(row=>({id:row.dataset.id??null,...Object.fromEntries([...row.querySelectorAll('input,select')].map(c=>[c.name==='activityName'?'name':c.name,c.value]))}));
 return {id:selected?.id,name:fields.name.value,publicTitle:fields.publicTitle.value,welcome:fields.welcome.value,cover:fields.cover.value,zone:fields.zone.value,closeLocal:fields.closeLocal.value,activities};
}
el('preview-landing').onclick=run(()=>{if(form.reportValidity())openLandingPreview(formData(),'series');});
form.onsubmit=run(async()=>{
 const wasPublished=selected?.published;
 const result=await organizer('series-save',formData());
 await load(result.id);notice(wasPublished?'Scheduled event updated.':'Draft saved.');
});
el('publish-series').onclick=run(async()=>{const result=await organizer('series-publish',{id:selected.id});await load(result.id);notice(isSharedEvents?'Event published.':'Test event published.');});
const publishCard=async group=>{
 try{const published=await organizer('series-publish',{id:group.id});await load();notice(group.name+' published'+(published.status==='upcoming'?' and scheduled.':'.'));}
 catch(err){notice(err.message);}
};
const leaderLabel=a=>a.leaders.length?a.leaders.filter(r=>r.rank===1).map(r=>r.name).join(', ')+' · '+(a.leaders[0].ace?'ACE':a.leaders[0].penalty?'no in-play shot':distance(a.leaders[0].mm)):'No ranked shots';
const boardAvailable=a=>a.status==='live'||a.status==='closed';
const resultBoard=(a,id)=>isHostedTipmasEvent(id)?hostedTipmasURL(id,{view:'board',day:a.dayNumber,returnDay:a.dayNumber}):page(a.id,{view:'board',series:id});
function refreshBoardLinks(activities){
 scoreLinks=[...mainBoards,...activities.filter(boardAvailable).map(a=>['Day '+a.dayNumber+' leaderboard',resultBoard(a,selected.id).href])];
}
async function recap(id){
 const current=version,hosted=isHostedTipmasEvent(id);
 const full=hosted||sampleMode;
 const r=await (sampleMode?sampleTipmasReport(selected):hosted?hostedTipmasRecap(id):organizer('series-recap',{id}));
 if(mode!=='detail'||version!==current||selected?.id!==id)return;
 const metrics=full?tipmasKpis(r.activities.length).map(([label,key])=>[label,r.totals[key]]):
  [['Activities',r.activities.length],['Player entries',r.totals.players],['Attempts',r.totals.attempts],[selected.pilot?'Official aces':'Aces',r.totals.aces]];
 const columns=full?tipmasColumns:[['Entries','players'],['Attempts','attempts'],[selected.pilot?'Official aces':'Aces','aces']];
 el('series-stats-help').textContent=full?tipmasShotNote(r.totals):'Player entries are counted per activity. Each activity has its own leaderboard.';
 el('series-recap-columns').replaceChildren(...['Activity',...columns.map(([label])=>label),'Activity leader',hosted?'Public leaderboard':'Leaderboard'].map(label=>{
  const th=document.createElement('th');th.scope='col';th.textContent=label;return th;
 }));
 el('series-stats').replaceChildren(...metrics.map(([label,n])=>{
  const card=document.createElement('div'),term=document.createElement('span'),value=document.createElement('strong');
  term.textContent=label;value.textContent=n;card.append(term,value);return card;
 }));
 el('series-entries').replaceChildren(...r.activities.map(a=>{
  const row=document.createElement('tr');
  for(const v of ['Day '+a.dayNumber+' · '+a.name,...columns.map(([,key])=>a[key]),leaderLabel(a)])row.insertCell().textContent=v;
  const board=row.insertCell();
  if(boardAvailable(a)){
   const link=document.createElement('a');link.className='button secondary action';link.textContent='Day '+a.dayNumber+' leaderboard';
   link.href=resultBoard(a,id);link.target='_blank';link.rel='noopener';board.append(link);
  }else board.textContent='Locked';
  return row;
 }));
 refreshBoardLinks(r.activities);
 if(!sampleMode){
  const status=r.status??(r.activities.every(a=>a.status==='closed')?'closed':r.activities.some(a=>a.status==='live')?'live':selected.status);
  selected={...selected,status,activities:selected.activities.map(a=>({...a,status:r.activities.find(row=>row.id===a.id)?.status??a.status}))};
  el('series-status').textContent=eventLabels[status];el('series-status').className=statusClass(status);el('series-summary').textContent=describe(selected);
 }
 return r;
}
el('series-refresh').onclick=run(async()=>{
 notice('Refreshing results…');
 if(await recap(selected.id)){renderDetail();notice(sampleMode?'Sample results refreshed. No live data.':'Results refreshed.');}
});
el('series-link-copy').onclick=run(async()=>{await navigator.clipboard.writeText(el('series-player-link').href);notice('Player link copied.');});
el('series-export').onclick=run(async()=>{const id=selected.id,hosted=isHostedTipmasEvent(id);const {csv}=await (sampleMode?{csv:sampleTipmasCsv(sampleTipmasReport(selected))}:hosted?hostedTipmasCSV(id):organizer('series-csv',{id}));const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));link.download=sampleMode?'tipmas-sample-results.csv':hosted?'tipmas-results.csv':'multi-event-results.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);});
el('series-copy').onclick=run(async()=>{
 const id=selected.id,name=selected.name,r=await recap(id);if(!r)return;
 const lines=r.activities.map(a=>'Day '+a.dayNumber+' · '+a.name+' · '+a.attempts+' attempts · '+leaderLabel(a));
 await navigator.clipboard.writeText((sampleMode||isHostedTipmasEvent(id))?copyTipmasRecap(name,r,leaderLabel):[(isRehearsal?'Rehearsal only — ':'')+name,r.totals.attempts+' attempts across '+r.activities.length+' activities · '+r.totals.aces+' aces',...lines].join('\n'));
 notice('Recap copied.');
});
if(isRehearsal||isSharedEvents){
 if(isSharedEvents){
  el('publish-series').textContent='Publish event';
  el('series-note-mode').textContent='Shared results · separate from TIPmas and Daily Challenge';
 }
 const id=query.get('series')??undefined;
 if(isSharedEvents&&!usesOrganizerSession&&!sessionStorage.getItem('tip-event-admin'))location.replace(returnLink);
 else if(!id&&!query.has('action')){
  returnLink.searchParams.set('tab','multi');location.replace(returnLink);
 }else load(id,query.get('action')).then(()=>{
  if(query.get('action')==='add')edit(null);
  if(query.get('action')==='edit'&&selected?.editable)edit(selected);
 }).catch(err=>{if(!handleOrganizerSignIn(err))notice(err.message);});
 if(!sampleMode)setInterval(()=>{if(mode==='detail'&&selected?.published&&!document.hidden)
  recap(selected.id).then(r=>{if(r)renderDetail.refresh(['Overview','Activities','Leaderboards']);}).catch(err=>notice(err.message));
 },15000);
 window.addEventListener('storage',e=>{if(e.key==='tip-events-pages-rehearsal:v1'&&mode==='detail'&&selected?.published)recap(selected.id).catch(err=>notice(err.message));});
}else notice('Multi-activity events are currently available in the Pages rehearsal.');

if(isRehearsal)setInterval(()=>{if(mode==='list'&&!el('series-cards').hidden&&!el('series-cards').contains(document.activeElement))load().catch(err=>notice(err.message));},15000);
