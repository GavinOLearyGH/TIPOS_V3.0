import {buildId} from '../core/build-info.mjs';
import {playableHoles} from '../course/catalog.mjs';
import {createConnectedCourse} from '../course/connected-view.mjs';
import {coverKey} from './event-art.mjs?v=10-cover';
import {toInstant} from './time.mjs';
export const eventBuild=buildId+'-event-v1';
export const clean=(value,max)=>String(value??'').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim().replace(/\s+/g,' ').slice(0,max);
export const bad=(message,status=400)=>Object.assign(Error(message),{status});
export const key=/^[a-f0-9]{36}$/;
export function holeEventLabel(h){
 const label=clean(h.eventLabel,100)||clean(h.name,100);
 return (label||'Hole '+h.number).replace(/^The Springhaven Club - Hole /,'Springhaven No. ');
}
export const holes=playableHoles.filter(h=>h.par===3).map(h=>({number:h.number,id:h.id,label:holeEventLabel(h),tees:h.tees.map(t=>({id:t.id,name:t.name,yards:t.yards})),pins:createConnectedCourse(h.number).pins.map(p=>p.id)}));
export function eventDraft(input,old,token,{multiDay=false}={}){
  if(old?.published)throw bad('Published playing conditions are locked.',409);
  const name=clean(input.name,70),brand=clean(input.brand,60),logo=clean(input.logo,320),zone=clean(input.zone,80);
  if(!name)throw bad('Enter an event name.');
  if(logo){let valid=false;try{valid=new URL(logo).protocol==='https:';}catch{}if(!valid)throw bad('Use an HTTPS logo URL.');}
  let opens,closes;
  try{opens=toInstant(input.openLocal,zone);closes=toInstant(input.closeLocal,zone);}catch(err){throw bad(err.message);}
  if(closes<=opens||(!multiDay&&input.openLocal.slice(0,10)!==input.closeLocal.slice(0,10)))throw bad(multiDay?'Every activity needs to open before the event closes.':'Choose an opening and later closing time on the same local day.');
  const maxAttempts=input.maxAttempts===''||input.maxAttempts==null?null:Number(input.maxAttempts);
  if(maxAttempts!==null&&(!Number.isInteger(maxAttempts)||maxAttempts<1||maxAttempts>100))throw bad('Enter 1 to 100 attempts or leave it unlimited.');
  const hole=holes.find(h=>h.number===Number(input.hole));
  const mph=Number(input.mph),angle=Number(input.angle),speed=Number(input.speed),firmness=input.firmness;
  if(!hole||!hole.tees.some(t=>t.id===input.tee)||!hole.pins.includes(input.pin)||!Number.isFinite(mph)||mph<0||mph>25||
     !Number.isFinite(angle)||angle<0||angle>=360||![.8,.9,1,1.1,1.24,1.34].includes(speed)||!['soft','neutral','firm'].includes(firmness))throw bad('Invalid hole or playing conditions.');
  const id=old?.id??'evt-'+token(),challengeId=old?.challenges[0].id??'hole-'+token();
  const setup={tee:input.tee,pin:input.pin,mph:String(mph),speed:String(speed),windAngle:String(angle),windSeed:challengeId,
   windModel:'fixed',weather:{eventTurf:firmness,sky:'clear',temperature:62,mph,from:angle,gust:null,recentPrecipMm:firmness==='soft'?12:0}};
  const event={id,name,publicTitle:clean(input.publicTitle,70),cover:coverKey(input.cover),welcome:clean(input.welcome,160),brand,logo,zone,opens,closes,day:input.openLocal.slice(0,10),maxAttempts,published:false,closed:false,build:eventBuild,
   challenges:[{id:challengeId,hole:hole.number,holeId:hole.id,label:hole.label,setup}]};
  return event;
 }
