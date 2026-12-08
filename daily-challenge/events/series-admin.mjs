import {isRehearsal,organizer,seriesPage,page} from './client.mjs?v=5-manager';
import {exampleSeries,nextDate,maxActivities} from './series-model.mjs';
import {localTime} from './time.mjs';
import {cards,eventLabels,statusClass,timing,eventTime,confirmDelete} from './event-cards.mjs';
const el=id=>document.getElementById(id),form=el('series-form'),fields=form.elements;
let groups=[],holes=[],selected=null,mode='list';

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
 mode=view;
 el('series-cards').hidden=view!=='list';el('new-series').hidden=view!=='list';
 el('series-back').hidden=view==='list';
 el('series-picker').hidden=view!=='detail';el('series-editor').hidden=view!=='edit';
}
function edit(group){
 selected=group;show('edit');
 const sample=exampleSeries(Date.now());
 fields.name.value=group?.name??'';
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
function detail(group){
 selected=group;show('detail');
 el('series-name').textContent=group.name;
 el('series-summary').textContent=describe(group);
 el('series-status').textContent=eventLabels[group.status];
 el('series-status').className=statusClass(group.status);
 el('series-player').hidden=!group.published;
 el('series-player').href=seriesPage(group.id);
 el('publish-series').hidden=group.published;
 el('edit-series').hidden=!group.editable;
 el('series-results').replaceChildren(...group.activities.map(a=>{
  const row=document.createElement('article'),title=document.createElement('h4'),info=document.createElement('p');
  title.textContent='Day '+a.dayNumber+' · '+a.activityName;
  info.className='subtle';info.textContent=eventTime(a.opens,group.zone)+' · '+eventLabels[a.status]+' · '+a.attempts+' attempts';
  row.append(title,info);
  if(a.status==='live'||a.status==='closed'){
   const link=document.createElement('a');link.className='button secondary action';link.textContent='Day '+a.dayNumber+' leaderboard';
   link.href=page(a.id,{view:'board',series:group.id});link.target='_blank';link.rel='noopener';row.append(link);
  }
  return row;
 }));
}
async function remove(group){
 if(!confirmDelete(group.name,group.activities.reduce((n,a)=>n+a.attempts,0)))return;
 try{await organizer('series-delete',{id:group.id});await load();notice('Event deleted.');}catch(err){notice(err.message);}
}
async function load(id){
 ({series:groups,holes}=await organizer('series-list'));
 const chosen=groups.find(g=>g.id===id);
 if(chosen){detail(chosen);return;}
 selected=null;show('list');
 cards(el('series-cards'),groups,{describe,view:detail,edit,remove});
}
el('new-series').onclick=()=>{notice('');edit(null);};
el('back-series').onclick=run(async()=>{notice('');await load();});
el('edit-series').onclick=()=>edit(selected);
el('add-activity').onclick=()=>{
 const rows=el('series-rows').children,last=rows[rows.length-1].querySelector('[name=openLocal]').value;
 const day=last?nextDate(last.slice(0,10),1):exampleSeries(Date.now()).activities[0].openLocal.slice(0,10);
 addRow({hole:holes[rows.length%holes.length].number,openLocal:day+'T09:00'});
 if(fields.closeLocal.value<=day+'T09:00')fields.closeLocal.value=day+'T20:00';
};
form.onsubmit=run(async()=>{
 const activities=[...el('series-rows').children].map(row=>Object.fromEntries([...row.querySelectorAll('input,select')].map(c=>[c.name==='activityName'?'name':c.name,c.value])));
 const wasPublished=selected?.published;
 const result=await organizer('series-save',{id:selected?.id,name:fields.name.value,zone:fields.zone.value,closeLocal:fields.closeLocal.value,activities});
 await load(result.id);notice(wasPublished?'Scheduled event updated.':'Draft saved.');
});
el('publish-series').onclick=run(async()=>{const result=await organizer('series-publish',{id:selected.id});await load(result.id);notice('Test event published.');});
if(isRehearsal)load(new URLSearchParams(location.search).get('series')??undefined).catch(err=>notice(err.message));
else notice('Multi-activity events are currently available in the Pages rehearsal.');

if(isRehearsal)setInterval(()=>{if(mode==='list'&&!el('series-cards').hidden&&!el('series-cards').contains(document.activeElement))load().catch(err=>notice(err.message));},15000);
