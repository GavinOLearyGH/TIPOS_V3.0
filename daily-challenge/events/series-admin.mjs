import qrCode from './vendor/qrcode.mjs';
import {isRehearsal,organizer,seriesPage,page,shareSeries,distance} from './client.mjs?v=48-tipmas-standings';
import {exampleSeries,nextDate,maxActivities} from './series-model.mjs?v=10-cover';
import {openLandingPreview} from './landing-preview.mjs?v=10-cover';
import {coverPicker} from './cover-editor.mjs?v=10-cover';
import {localTime} from './time.mjs';
import {cards,eventLabels,statusClass,timing,eventTime,confirmDelete,statusFilter} from './event-cards.mjs?v=10-cover';
const el=id=>document.getElementById(id),form=el('series-form'),fields=form.elements;
let groups=[],holes=[],selected=null,mode='list',version=0;
const query=new URLSearchParams(location.search),fromAll=query.get('from')==='all';
const statusInput=el('status-filter'),filter=statusFilter(statusInput,()=>load().catch(err=>notice(err.message)));
if(fromAll)el('back-series').textContent='Back to All';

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
  const remove=row.querySelector('[data-remove]');if(remove)remove.disabled=rows.length<=2;
 });
 el('add-activity').disabled=rows.length>=maxActivities;
}
function addRow(data={}){
 const row=document.createElement('fieldset');row.className='series-row';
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
 el('series-cards').hidden=el('event-filter').hidden=view!=='list';
 el('series-links').hidden=el('series-recap').hidden=true;el('new-series').hidden=view!=='list';
 el('series-back').hidden=view==='list';
 el('series-picker').hidden=view!=='detail';el('series-editor').hidden=view!=='edit';
}
function edit(group){
 selected=group;show('edit');
 const sample=exampleSeries(Date.now());
 fields.name.value=group?.name??'';
 coverPicker(el('cover-choice'),group?.cover);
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
 return group.activities.length+' activities · '+(next?'Next unlock '+eventTime(next.opens,group.zone):timing(group));
}
async function detail(group){
 selected=group;show('detail');const current=version;
 el('series-name').textContent=group.name;
 el('series-summary').textContent=describe(group);
 el('series-status').textContent=eventLabels[group.status];
 el('series-status').className=statusClass(group.status);
 el('series-player').hidden=!group.published;
 el('series-player').href=seriesPage(group.id);
 el('publish-series').hidden=group.published;
 el('edit-series').hidden=!group.editable;
 if(!group.published)return;
 const [player,board]=await Promise.all([shareSeries(group.id),shareSeries(group.id,{view:'board'})]);
 if(version!==current)return;
 el('series-player').href=el('series-player-link').href=player;el('series-board').href=board;
 el('series-qr-url').textContent=player.href;
 let code=null;
 for(const level of ['M','L']){
  try{const qr=qrCode(0,level);qr.addData(player.href);qr.make();code=qr.createDataURL(6,24);break;}catch{/* Offer the standard link if a large setup does not fit in a QR. */}
 }
 el('series-qr').hidden=el('series-download-qr').hidden=!code;
 if(code){el('series-qr').src=code;el('series-download-qr').href=code;}
 el('series-qr-help').textContent=code?'One link for all activities. It carries the setup, not scores. After editing, share the updated link or QR.':'This event setup is too large for a QR. Use the player link.';
 if((group.cover??'').startsWith('local:'))el('series-qr-help').textContent+=' The uploaded cover is only visible in this browser.';
 el('series-links').hidden=false;
 await recap(group.id);

}
async function remove(group){
 if(!confirmDelete(group.name,group.activities.reduce((n,a)=>n+a.attempts,0)))return;
 try{await organizer('series-delete',{id:group.id});await load();notice('Event deleted.');}catch(err){notice(err.message);}
}
async function load(id){
 ({series:groups,holes}=await organizer('series-list'));
 const chosen=groups.find(g=>g.id===id);
 if(chosen){await detail(chosen);return;}
 selected=null;show('list');
 cards(el('series-cards'),filter(groups),{describe,view:e=>detail(e).catch(err=>notice(err.message)),edit,remove,publish:publishCard,filtered:Boolean(statusInput.value)});
}
el('new-series').onclick=()=>{notice('');edit(null);};
el('back-series').onclick=run(async()=>{if(fromAll){location.href=el('all-tab').href;return;}notice('');await load();});
el('edit-series').onclick=()=>edit(selected);
el('add-activity').onclick=()=>{
 const rows=el('series-rows').children,last=rows[rows.length-1].querySelector('[name=openLocal]').value;
 const day=last?nextDate(last.slice(0,10),1):exampleSeries(Date.now()).activities[0].openLocal.slice(0,10);
 addRow({hole:holes[rows.length%holes.length].number,openLocal:day+'T09:00'});
 if(fields.closeLocal.value<=day+'T09:00')fields.closeLocal.value=day+'T20:00';
};
function formData(){
 const activities=[...el('series-rows').children].map(row=>Object.fromEntries([...row.querySelectorAll('input,select')].map(c=>[c.name==='activityName'?'name':c.name,c.value])));
 return {id:selected?.id,name:fields.name.value,publicTitle:fields.publicTitle.value,welcome:fields.welcome.value,cover:fields.cover.value,zone:fields.zone.value,closeLocal:fields.closeLocal.value,activities};
}
el('preview-landing').onclick=run(()=>{if(form.reportValidity())openLandingPreview(formData(),'series');});
form.onsubmit=run(async()=>{
 const wasPublished=selected?.published;
 const result=await organizer('series-save',formData());
 await load(result.id);notice(wasPublished?'Scheduled event updated.':'Draft saved.');
});
el('publish-series').onclick=run(async()=>{const result=await organizer('series-publish',{id:selected.id});await load(result.id);notice('Test event published.');});
const publishCard=async group=>{
 try{const published=await organizer('series-publish',{id:group.id});await load();notice(group.name+' published'+(published.status==='upcoming'?' and scheduled.':'.'));}
 catch(err){notice(err.message);}
};
const leaderLabel=a=>a.leaders.length?a.leaders.filter(r=>r.rank===1).map(r=>r.name).join(', ')+' · '+(a.leaders[0].ace?'ACE':distance(a.leaders[0].mm)):'No ranked shots';
async function recap(id){
 const r=await organizer('series-recap',{id});
 if(mode!=='detail'||selected?.id!==id)return;
 el('series-stats').replaceChildren(...[['Activities',r.activities.length],['Player entries',r.totals.players],['Attempts',r.totals.attempts],['Aces',r.totals.aces]].map(([label,n])=>{
  const card=document.createElement('div'),term=document.createElement('span'),value=document.createElement('strong');
  term.textContent=label;value.textContent=n;card.append(term,value);return card;
 }));
 el('series-entries').replaceChildren(...r.activities.map(a=>{
  const row=document.createElement('tr');
  for(const v of ['Day '+a.dayNumber+' · '+a.name,a.players,a.attempts,a.aces,leaderLabel(a)])row.insertCell().textContent=v;
  const board=row.insertCell();
  if(a.status==='live'||a.status==='closed'){
   const link=document.createElement('a');link.className='button secondary action';link.textContent='Day '+a.dayNumber+' leaderboard';
   link.href=page(a.id,{view:'board',series:id});link.target='_blank';link.rel='noopener';board.append(link);
  }else board.textContent='Locked';
  return row;
 }));
 el('series-recap').hidden=false;return r;
}
el('series-link-copy').onclick=run(async()=>{await navigator.clipboard.writeText(el('series-player-link').href);notice('Player link copied.');});
el('series-export').onclick=run(async()=>{const {csv}=await organizer('series-csv',{id:selected.id});const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));link.download='multi-event-results.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);});
el('series-copy').onclick=run(async()=>{
 const id=selected.id,name=selected.name,r=await recap(id);if(!r)return;
 const lines=r.activities.map(a=>'Day '+a.dayNumber+' · '+a.name+' · '+a.attempts+' attempts · '+leaderLabel(a));
 await navigator.clipboard.writeText(['Rehearsal only — '+name,r.totals.attempts+' attempts across '+r.activities.length+' activities · '+r.totals.aces+' aces',...lines].join('\n'));
 notice('Recap copied.');
});
if(isRehearsal){
 const id=query.get('series')??undefined;
 load(id).then(()=>{
  if(query.get('action')==='add')edit(null);
  if(query.get('action')==='edit'&&selected?.editable)edit(selected);
 }).catch(err=>notice(err.message));
 window.addEventListener('storage',e=>{if(e.key==='tip-events-pages-rehearsal:v1'&&mode==='detail'&&selected?.published)recap(selected.id).catch(err=>notice(err.message));});
}else notice('Multi-activity events are currently available in the Pages rehearsal.');

if(isRehearsal)setInterval(()=>{if(mode==='list'&&!el('series-cards').hidden&&!el('series-cards').contains(document.activeElement))load().catch(err=>notice(err.message));},15000);
