import {isRehearsal,organizer,seriesPage,page} from './client.mjs?v=4-schedule';
import {sampleSeriesId,exampleSeries,nextDate,maxActivities} from './series-model.mjs';
import {localTime} from './time.mjs';
const el=id=>document.getElementById(id),form=el('series-form'),fields=form.elements;
let groups=[],holes=[],selected=null;
const labels={draft:'Draft',upcoming:'Locked',live:'Open',closed:'Final'};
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
 const info=document.createElement('p');info.className='subtle';info.textContent=data.status?(labels[data.status]??'')+' · '+data.attempts+' attempts':'';
 if(data.id&&data.status!=='draft'&&data.status!=='upcoming'){
  const link=document.createElement('a');link.className='button secondary action';link.textContent='Activity leaderboard';link.href=page(data.id,{view:'board'});link.target='_blank';link.rel='noopener';row.append(info,link);
 }else if(data.status&&data.status!=='draft')row.append(info);
 if(!selected?.published)row.append(remove);
 el('series-rows').append(row);indexRows();
}
function show(group){
 selected=group;
 const sample=exampleSeries(Date.now());
 fields.name.value=group?.name??'New multi-activity event';
 fields.zone.value=group?.zone??sample.zone;
 fields.closeLocal.value=group?localTime(group.closes,group.zone):sample.closeLocal;
 el('series-editor').hidden=false;
 el('series-rows').replaceChildren();
 const list=group?.activities.map(a=>({...a,openLocal:localTime(a.opens,group.zone),name:a.activityName}))??sample.activities;
 list.forEach(addRow);
 const published=Boolean(group?.published);
 for(const control of form.querySelectorAll('input,select'))control.disabled=published;
 el('series-edit-actions').hidden=published;
 el('publish-series').hidden=!group||published;
 el('series-select').value=group?.id??'';
 el('series-name').textContent=group?.name??'New multi-activity draft';
 el('series-summary').textContent=list.length+' activities · one leaderboard per activity';
 el('series-status').textContent=labels[group?.status??'draft'];
 el('series-player').hidden=!published;el('series-clock').hidden=!published;
 if(!published)return;
 el('series-player').href=seriesPage(group.id);
 const labelsForClock={before:'Before opening',final:'Final'};
 const day=group.clockMode.match(/^day-(\d+)$/)?.[1];
 el('series-clock-status').textContent=group.clockMode==='schedule'?'Clock · Following the real schedule':'Rehearsal clock · Paused at '+(day?'Day '+day:labelsForClock[group.clockMode]);
 el('series-stages').replaceChildren(...[['before','Before opening'],...list.map((a,i)=>['day-'+(i+1),'Day '+(i+1)]),['final','Final'],['schedule','Use schedule']].map(([mode,label])=>{
  const button=document.createElement('button');button.type='button';button.textContent=label;
  button.setAttribute('aria-pressed',String(group.clockMode===mode));
  button.onclick=run(async()=>{await organizer('series-clock',{id:group.id,mode});await load(group.id);notice('Rehearsal set to '+label.toLowerCase()+'.');});return button;
 }));
}
async function load(id){
 ({series:groups,holes}=await organizer('series-list'));
 el('new-series').hidden=el('series-picker').hidden=false;
 el('series-select').replaceChildren(new Option('New draft',''),...groups.map(g=>new Option(g.name,g.id)));
 show(groups.find(g=>g.id===id)??groups[0]??null);
}
el('new-series').onclick=()=>{show(null);notice('New multi-activity draft.');fields.name.focus();};
el('series-select').onchange=()=>show(groups.find(g=>g.id===el('series-select').value)??null);
el('add-activity').onclick=()=>{
 const rows=el('series-rows').children,last=rows[rows.length-1].querySelector('[name=openLocal]').value;
 const day=last?nextDate(last.slice(0,10),1):exampleSeries(Date.now()).activities[0].openLocal.slice(0,10);
 addRow({hole:holes[rows.length%holes.length].number,openLocal:day+'T09:00'});
 if(fields.closeLocal.value<=day+'T09:00')fields.closeLocal.value=day+'T20:00';
};
form.onsubmit=run(async()=>{
 const activities=[...el('series-rows').children].map(row=>Object.fromEntries([...row.querySelectorAll('input,select')].map(c=>[c.name==='activityName'?'name':c.name,c.value])));
 const result=await organizer('series-save',{id:selected?.id,name:fields.name.value,zone:fields.zone.value,closeLocal:fields.closeLocal.value,activities});
 await load(result.id);notice('Draft saved.');
});
el('publish-series').onclick=run(async()=>{const result=await organizer('series-publish',{id:selected.id});await load(result.id);notice('Test event published.');});
if(isRehearsal)load(new URLSearchParams(location.search).get('series')??sampleSeriesId).catch(err=>notice(err.message));
else notice('Multi-activity events are currently available in the Pages rehearsal.');
