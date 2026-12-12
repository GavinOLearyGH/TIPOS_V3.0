import {statusClass} from './event-cards.mjs?v=11-event-management';
import {courseForActivity} from './tipmas-pilot.mjs?v=49-tipmas-unlock';
import {createConnectedCourse} from '../course/connected-view.mjs';
import {greenStimp} from '../core/physics.mjs';
import {greenSurfaceLabel} from '../core/daily-weather.mjs';
import {tipmasWeatherReadout} from './tipmas-weather.mjs?v=46-tipmas-green';

const make=(tag,copy='',cls='')=>{
 const el=document.createElement(tag);el.textContent=copy;if(cls)el.className=cls;return el;
};
const labels={upcoming:'Locked',live:'Open',closed:'Closed',draft:'Draft'};
const stages=[['before','Before unlock'],['after','After unlock'],['closed','At close']];
const dateTime=(value,zone)=>new Intl.DateTimeFormat('en-US',{
 weekday:'short',month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short',timeZone:zone
}).format(value);
function time(value,zone){
 const el=make('time',dateTime(value,zone));el.dateTime=new Date(value).toISOString();return el;
}
function dateLine(label,value,zone){
 const el=make('p','','subtle');el.append(make('strong',label+' '),time(value,zone));return el;
}
const nameOf=value=>value?String(value).replace(/[-_]/g,' ').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase()):'Not configured';

function setupFields(event,a){
 const challenge=a.challenge??{hole:a.hole,holeId:a.holeId,pinLabel:a.pinLabel,setup:a.setup};
 const s=challenge.setup;
 const limit=event.scoringFormat==='first-shot'||event.pilot?'First tee shot counts · Unlimited replays':
  a.maxAttempts==null&&event.maxAttempts==null?'Unlimited attempts':(a.maxAttempts??event.maxAttempts)+' per player';
 if(!s)return [['Attempt rule',limit]];
 // Use the same tee-to-pin geometry as the player screen, not the generic scorecard yardage.
 let tee,pin;
 try{
  const course=courseForActivity(challenge)??(Number.isInteger(challenge.hole)?createConnectedCourse(challenge.hole):null);
  tee=course?.tees.find(t=>t.id===s.tee);pin=course?.pins.find(p=>p.id===s.pin);
 }catch{/* Still show configured tee and pin labels if the preview has no course geometry. */}
 const yards=tee&&pin?Math.round(Math.hypot(tee.x-pin.x,tee.z-pin.z)/.9144):tee?.yards;
 const mph=Number(s.mph??s.weather?.mph),speed=Number(s.speed);
 const weather=s.weather?.sky&&(s.windLabel||event.weatherPreview&&mph===0)?tipmasWeatherReadout(s):null;
 const wind=weather?.wind??(Number.isFinite(mph)?mph===0?'Calm':mph+' mph'+(Number.isFinite(Number(s.windAngle))?' · '+s.windAngle+'° relative to course':''):'Not set');
 const turf=weather?.turf??[
  s.weather?greenSurfaceLabel(s.weather):null,Number.isFinite(speed)?'Stimp '+greenStimp(speed):null
 ].filter(Boolean).join(' · ');
 return [['Tee',tee?.name??nameOf(s.tee)],['Yardage',Number.isFinite(yards)?yards+' yd':'Not available'],
  ['Pin',challenge.pinLabel??pin?.name??nameOf(s.pin)],
  ...(weather?.sky?[['Sky',weather.sky]]:[]),['Wind',wind],['Green conditions',turf||'Not set'],['Attempt rule',limit]];
}

export function activityWorkspace(event,activities,{boardURL=()=>null,expanded=new Set()}={}){
 const rows=[...activities].sort((a,b)=>(a.dayNumber??0)-(b.dayNumber??0)||a.opens-b.opens);
 const timed=event.hostedTipmas||event.sampleStage||!event.pilot;
 const zone=event.zone;
 const open=rows.filter(a=>a.status==='live').length;
 const next=rows.filter(a=>a.status==='upcoming').sort((a,b)=>a.opens-b.opens)[0];
 const heading=make('h3','Activities');
 const summary=make('dl','','activity-schedule-summary');
 const metric=(label,parts)=>{
  const item=make('div');const value=make('dd');value.append(...parts);item.append(make('dt',label),value);return item;
 };
 summary.append(metric('Open now',[open+' of '+rows.length]),
  metric('Next unlock',next&&Number.isFinite(next.opens)&&timed?[time(next.opens,zone),make('small',next.name)]:[event.published?'No upcoming unlocks':'Not published']),
  metric('Event closes',timed&&Number.isFinite(event.closes)?[time(event.closes,zone)]:['No timed close in this rehearsal']));
 const nodes=[heading];
 if(event.sampleStage){
  const preview=make('nav','','activity-preview-stages');preview.setAttribute('aria-label','Sample schedule stage');
  for(const [id,label] of stages){
   const url=new URL(location.href);url.searchParams.set('activityStage',id);url.searchParams.set('action','activities');
   const link=make('a',label,'button secondary action');link.href=url.href;
   if(id===event.sampleStage)link.setAttribute('aria-current','page');
   preview.append(link);
  }
  nodes.push(make('p','Sample schedule only. Changing the stage does not affect live TIPmas.','subtle'),preview);
 }
 nodes.push(summary);
 if(event.pilot)nodes.push(make('p',timed?'Open means available on the event schedule. During play, each player reveals the unlocked hole individually.':'This rehearsal is all open and does not follow the live unlock calendar.','subtle'));
 const list=make('ol','','organizer-activities activity-schedule');
 for(const [index,a] of rows.entries()){
  const key=a.id??String(a.dayNumber??index);
  const li=make('li');const header=make('div','','activity-schedule-head');
  header.append(make('h4',a.name),make('span',labels[a.status]??'Not available',statusClass(a.status)));
  li.append(header);
  if(timed&&Number.isFinite(a.opens))
   li.append(dateLine(a.status==='draft'?'Planned unlock':a.status==='upcoming'?'Unlocks':'Opened',a.opens,zone));
  const closes=a.closes??event.closes;
  if(timed&&Number.isFinite(closes))
   li.append(dateLine(a.status==='closed'?'Play ended':a.status==='live'?'Plays until':'Closes',closes,zone));
  const link=(a.status==='live'||a.status==='closed')?boardURL(a):null;
  const actions=make('div','','activity-board');
  if(link){
   const node=make('a',a.status==='closed'?'Final results':'View leaderboard','button secondary action');
   node.href=link;node.target='_blank';node.rel='noopener';actions.append(node);
  }else actions.append(make('span',a.status==='upcoming'?'Public leaderboard locked':a.status==='draft'?'Publish to make a public leaderboard':'Public leaderboard not available','subtle'));
  li.append(actions);
  const details=make('details','','activity-playing-setup');details.open=expanded.has(key);
  details.dataset.activityKey=key;
  details.append(make('summary','Playing setup'));
  const fill=()=>{
   if(!details.open||details.querySelector('dl'))return;
   const stats=make('dl');
   for(const [label,value] of setupFields(event,a)){
    const row=make('div');row.append(make('dt',label),make('dd',value));stats.append(row);
   }
   details.append(stats);
   if(!a.setup&&!a.challenge?.setup)details.append(make('p','This organizer response did not include tee, pin, or conditions.','subtle'));
  };
  fill();details.addEventListener('toggle',fill);
  li.append(details);list.append(li);
 }
 nodes.push(list);return nodes;
}
