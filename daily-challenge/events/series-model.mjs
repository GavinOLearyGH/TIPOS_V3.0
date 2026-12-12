import {eventDraft,holes,clean,bad} from './definition.mjs?v=10-cover';
import {coverKey} from './event-art.mjs?v=10-cover';
import {localTime} from './time.mjs';

export const sampleSeriesId='ser-'+'12'.padStart(36,'0');
export const seriesKey=/^ser-[a-f0-9]{36}$/;
export const maxActivities=12;
export function nextDate(day,n){
 const date=new Date(day+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+n);return date.toISOString().slice(0,10);
}
export function exampleSeries(now){
 const zone='America/New_York',day=localTime(now,zone).slice(0,10),tomorrow=nextDate(day,1);
 return {name:'TIPmas · Two-Day Rehearsal',publicTitle:'TIPmas Two-Hole Challenge',cover:'tipmas',zone,closeLocal:tomorrow+'T20:00',
  activities:[{hole:6,openLocal:day+'T09:00'},{hole:9,openLocal:tomorrow+'T09:00'}]};
}
export function seriesDraft(input,old,token,id=old?.id??'ser-'+token()){
 if(old?.published)throw bad('Published activities are locked.');
 const zone=clean(input.zone,80),name=clean(input.name,70),rows=input.activities;
 if(!name)throw bad('Enter an event name.');
 if(!Array.isArray(rows)||rows.length<2||rows.length>maxActivities)throw bad('Choose between 2 and 12 activities.');
 const explicitIds=old&&rows.some(row=>Object.hasOwn(row,'id'));
 if(explicitIds){
  const ids=rows.map(row=>row.id).filter(Boolean);
  if(new Set(ids).size!==ids.length||ids.some(id=>!old.activities.includes(id)))throw bad('One or more activity IDs do not belong to this event.');
 }
 const events=rows.map((row,i)=>{
  const hole=holes.find(h=>h.number===Number(row.hole));if(!hole)throw bad('Choose a par 3 for every activity.');
  const tee=hole.tees.find(t=>t.id===(hole.number===6?'forward':'dixon'))??hole.tees[0];
  const number=i+1,label=clean(row.name,46)||hole.label;
  const child=eventDraft({name:'Day '+number+' · '+label,hole:hole.number,tee:tee.id,pin:hole.pins.includes('middle')?'middle':hole.pins[0],
   openLocal:row.openLocal,closeLocal:input.closeLocal,zone,maxAttempts:row.maxAttempts??'',mph:0,angle:0,speed:1,firmness:'neutral'},null,token,{multiDay:true});
  return {...child,id:(explicitIds?row.id:old?.activities[i])??child.id,seriesId:id,dayNumber:number,activityName:label};
 });
 if(events.some((e,i)=>i>0&&e.opens<=events[i-1].opens))throw bad('Set each activity to open after the previous one.');
 return {series:{id,name,publicTitle:clean(input.publicTitle,70),cover:coverKey(input.cover),welcome:clean(input.welcome,160),zone,activities:events.map(e=>e.id),opens:events[0].opens,closes:events[0].closes,published:false},events};
}
