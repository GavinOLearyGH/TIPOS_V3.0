import {shareCover} from './event-art.mjs?v=10-cover';
import {guestTitle,multiTitle,exampleSeriesTitle} from './guest-copy.mjs?v=10-cover';
import {sampleSeriesId,seriesKey,seriesDraft,exampleSeries} from './series-model.mjs?v=11-event-management';
import {eventBuild,holes,eventDraft,clean,bad,key} from './definition.mjs?v=10-cover';
import {localTime} from './time.mjs';
import {makeTipmasPilot,makeTipmasWeatherPilot,makeTipmasUnlockPilot,courseForActivity,tipmasSeriesId,tipmasWeatherSeriesId,tipmasUnlockSeriesId,unlockStorageKey,unlockStartDay,unlockRehearsalTime,tipmasTotal} from './tipmas-pilot.mjs?v=49-tipmas-unlock';
import {rankingShots,tipmasStandings,firstShotFormat,tournamentResult,personalBestShot,compareOfficialDay} from './tipmas-standings.mjs?v=48-tipmas-standings';
import {newEventAceCompetition,applyCompetitionShot} from '../core/competition.mjs?v=12-tipmas';

export const sampleNo6Id='evt-'+'6'.padStart(36,'0');
export const stateKey='tip-events-pages-rehearsal:v1';
const eventKey=/^evt-[a-f0-9]{36}$/;
const stages=['schedule','upcoming','live','closed'];
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(18)),b=>b.toString(16).padStart(2,'0')).join('');
const compare=(a,b)=>Number(b.ace)-Number(a.ace)||a.mm-b.mm;
const best=shots=>shots.reduce((pick,s)=>s.mm!==null&&(!pick||compare(s,pick)<0)?s:pick,null);
const exportOutcome=row=>row.penalty?(row.outcome==='water'?'Water':'Out of play'):row.ace?'Ace':'In play';
const exportDistance=row=>row.mm===null?'':(row.mm/304.8).toFixed(1);
const asCSV=x=>{const s=String(x??'');return '"'+(/^[=+@\-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"';};
function publishRecord(event,now){
 const status=!event.published?'draft':event.closed||now>=event.closes?'closed':now<event.opens?'upcoming':'live';
 return {...event,status,serverTime:now,rehearsal:true};
}
function newRec(event){return {event,players:{},shots:{}};}
function scorecard(rec,pin,viewer){
 const firstOnly=pin===undefined&&firstShotFormat(rec.event);
 const players=Object.entries(rec.players).map(([id,p])=>{
  const shots=rankingShots(rec,Object.values(rec.shots[id]??{}),pin);
  const top=firstOnly?tournamentResult(shots.find(s=>s.session?.status==='completed')):best(shots);
  const pb=firstOnly?personalBestShot(shots):null;
  return {id,name:p.name,hidden:Boolean(p.hidden),...(firstOnly?{personalBestMm:pb?.mm??null,personalBestAce:Boolean(pb?.ace)}:{}),attempts:shots.length,aces:firstOnly?Number(Boolean(top?.ace)):shots.filter(s=>s.ace).length,best:top?.mm??null,ace:Boolean(top?.ace),
   ...(top?.penalty?{penalty:true,outcome:top.outcome}:{})};
 });
 const order=firstOnly?compareOfficialDay:compare;
 const ranked=players.filter(p=>!p.hidden&&(p.best!==null||p.penalty)).map(p=>({id:p.id,name:p.name,mm:p.best,ace:p.ace,attempts:p.attempts,...(firstOnly?{personalBestMm:p.personalBestMm,personalBestAce:p.personalBestAce}:{}),...(p.penalty?{penalty:true,outcome:p.outcome}:{})})).sort(order);
 let rank=0;
 let myStanding=null;
 const leaders=ranked.map(({id,...row},i)=>{
  if(!i||order(ranked[i-1],row)!==0)rank=i+1;
  if(id===viewer)myStanding={rank,shown:i<3};
  return {...row,rank};
 });
 return {leaders,...(viewer?{myStanding}:{}),entries:players,players:players.filter(p=>p.attempts).length,attempts:players.reduce((n,p)=>n+p.attempts,0),aces:players.reduce((n,p)=>n+p.aces,0)};
}
function sessionFor(event,id){
 const c=event.challenges[0];
 return newEventAceCompetition({day:event.day,build:eventBuild,id,hole:c.hole,setup:c.setup,eventCourse:courseForActivity(c)??undefined});
}
function seed(clock){
 const zone='America/New_York',day=localTime(clock(),zone).slice(0,10);
 const event=eventDraft({name:'Springhaven No. 6 Hole-in-One Challenge',publicTitle:'Springhaven No. 6 Hole-in-One Challenge',brand:'The Springhaven Club',hole:6,tee:'forward',pin:'middle',
  zone,openLocal:day+'T09:00',closeLocal:day+'T17:00',mph:0,angle:0,speed:1,firmness:'neutral'},null,token);
 return {[sampleNo6Id]:newRec({...event,id:sampleNo6Id,published:true})};
}
export function openRehearsal({storage=localStorage,clock=Date.now,unlock=false,shared=false}={}){
 const storageKey=unlock?unlockStorageKey:stateKey;
 function newUnlockState(){
  const {series,events}=makeTipmasUnlockPilot(eventBuild);
  return {series:{[series.id]:series},events:Object.fromEntries(events.map(event=>[event.id,newRec(event)])),
   day:unlockStartDay,revealed:Array.from({length:unlockStartDay},(_,i)=>i+1)};
 }
 const nowFor=state=>unlock?unlockRehearsalTime(state.day):clock();
 // The calendar releases a hole for ranking eligibility. Opening its
 // card is a separate browser-local action that reveals the details.
 const visible=(event,state)=>!unlock||state.revealed.includes(event.dayNumber);
 const load=()=>{
  let data;try{data=JSON.parse(storage.getItem(storageKey));}catch{}
  if(shared)return data??{events:{},series:{}};
  if(unlock){
   if(!data?.series?.[tipmasUnlockSeriesId]||!Array.isArray(data.revealed)||!Number.isInteger(data.day)){
    data=newUnlockState();save(data);
   }
   return data;
  }
  if(!data?.events)data={events:seed(clock)};
  if(!data.series?.[sampleSeriesId]&&!data.deleted?.[sampleSeriesId]){
   const {series,events}=seriesDraft(exampleSeries(clock()),null,token,sampleSeriesId);
   data.series={...data.series,[sampleSeriesId]:{...series,published:true}};
   for(const event of events)data.events[event.id]=newRec({...event,published:true});
   save(data);
  }
  data.series??={};
  let added=false;
  for(const makePreview of [makeTipmasPilot,makeTipmasWeatherPilot]){
   const {series,events}=makePreview(eventBuild);
   if(data.series[series.id]?.activities.join(',')!==series.activities.join(',')||events.some(e=>!data.events[e.id])){
    // A weather setup has its own series and activity IDs. Never replace an
    // existing activity's setup, player names, attempts, or results.
    data.series[series.id]=series;
    for(const event of events)data.events[event.id]??=newRec(event);
    added=true;
   }
   const savedSeries=data.series[series.id];
   if(savedSeries.scoringFormat!==series.scoringFormat){savedSeries.scoringFormat=series.scoringFormat;added=true;}
   for(const event of events){
    const old=data.events[event.id]?.event,seed=event.challenges[0].setup.windSeed;
    if(old?.pilot&&old.scoringFormat!==event.scoringFormat){old.scoringFormat=event.scoringFormat;added=true;}
    const versions=seed.endsWith('-v3')?['v1','v2']:seed.endsWith('-v2')?['v1']:[];
    const oldSetup=old?.challenges[0]?.setup,revision=event.challenges[0].setup.terrainRevision;
    const revisedTerrain=revision&&oldSetup?.windSeed===seed&&
     (!oldSetup.terrainRevision||revision==='pacific-v3'&&oldSetup.terrainRevision==='pacific-v2');
    const c=event.challenges[0],newPin=c.archivedPin&&oldSetup?.pin===c.archivedPin;
    if(old?.pilot&&(newPin||revisedTerrain||versions.some(v=>oldSetup?.windSeed===seed.replace(/v[23]$/,v)))){
     // Existing shots keep their exact scores and original setup. Only
     // new attempts use the revised terrain and its current setup version.
     old.challenges=event.challenges;
     added=true;
    }
   }
  }
  if(added)save(data);
  return data;
 };
 const save=data=>storage.setItem(storageKey,JSON.stringify(data));
 const hasScores=rec=>Object.values(rec?.shots??{}).some(shots=>Object.keys(shots).length>0);
 const editable=(event,attempts,now)=>!event.published||(!event.closed&&now<event.opens&&!attempts);
 function eventView(event,state){
  const series=event.seriesId?state.series[event.seriesId]:null;
  if(!series)return {...publishRecord(event,nowFor(state)),...(shared?{shared:true,rehearsal:false}:{})};
  return {...publishRecord(event,nowFor(state)),...(shared?{shared:true,rehearsal:false}:{}),seriesName:seriesTitle(series),seriesCover:seriesCover(series)};
 }
 const seriesTitle=series=>series.publicTitle||(series.id===sampleSeriesId?exampleSeriesTitle:multiTitle);
 const isCatalogPilot=series=>series.pilot&&(series.id===tipmasSeriesId||series.id===tipmasWeatherSeriesId);
 const seriesCover=series=>series.cover??(series.id===sampleSeriesId?'tipmas':'');
 function seriesView(series,state,admin=false,viewer){
  const now=nowFor(state);
  const activities=series.activities.map(id=>{
   const rec=state.events[id],e=eventView(rec.event,state),base={dayNumber:e.dayNumber,opens:e.opens,status:e.status};
   if(!admin&&e.status==='upcoming')return base;
   if(!admin&&!visible(e,state))return {...base,status:'ready'};
   const {leaders,attempts,myStanding}=scorecard(rec,undefined,viewer);
   return {...base,id,activityName:e.activityName,hole:e.challenges[0].hole,holeId:e.challenges[0].holeId??holes.find(h=>h.number===e.challenges[0].hole)?.id,holeLabel:e.challenges[0].label,...(e.challenges[0].pinLabel?{pinLabel:e.challenges[0].pinLabel}:{}),...(admin?{challenge:e.challenges[0],closes:e.closes}:e.weatherPreview?{setup:e.challenges[0].setup}:{}),maxAttempts:e.maxAttempts,attempts,leader:leaders[0]??null,top:leaders.slice(0,3),...(myStanding?{myStanding}:{})};
  });
  return {...series,cover:seriesCover(series),...(shared?{shared:true}:{}),...(unlock?{rehearsalDay:state.day}:{}),...(!admin?{name:seriesTitle(series),publicTitle:seriesTitle(series)}:{}),activities,editable:!series.imported&&!series.archived&&editable(series,activities.some(a=>a.attempts),now),serverTime:now,status:!series.published?'draft':now<series.opens?'upcoming':now>=series.closes?'closed':'live'};
 }
 function seriesAction(data){
  const state=load(),old=seriesKey.test(data.id)?state.series[data.id]:null;
  if(data.action==='series-list'){
   return {series:Object.values(state.series).filter(g=>!g.imported||isCatalogPilot(g)).reverse().map(g=>seriesView(g,state,true)),holes};
  }
  if(data.action==='series-save'){
   if(data.id&&(!old||old.imported))throw bad('Event not found.');
   if(old&&(old.archived||!editable(old,old.activities.some(id=>hasScores(state.events[id])),clock())))throw bad('Only drafts and events that have not started can be edited.',409);
   const {series,events}=seriesDraft(data,old?{...old,published:false}:null,token);
   const keep=new Set(events.map(e=>e.id));
   if(old?.published&&(old.activities.length!==events.length||old.activities.some((id,i)=>id!==events[i].id)))throw bad('Published activity IDs and order must stay the same.',409);
   for(const id of old?.activities??[])if(!keep.has(id))delete state.events[id];
   for(const event of events){
    const existing=state.events[event.id],previous=existing?.event.challenges[0],next=event.challenges[0];
    if(previous){next.id=previous.id;next.setup.windSeed=previous.setup.windSeed;}
    state.events[event.id]={...(existing??newRec(event)),event:{...event,published:old?.published??false}};
   }
   series.published=old?.published??false;
   state.series[series.id]=series;save(state);return seriesView(series,state,true);
  }
  if(!old)throw bad('Event not found in this browser.');
  if(data.action==='series-view'){
   if(!old.published)throw bad('This event has not been published.');
   return seriesView(old,state,false,old.pilot&&key.test(data.player)?data.player:undefined);
  }
  if(unlock&&old.id===tipmasUnlockSeriesId){
   if(data.action==='series-rehearsal-reset'){
    const reset=newUnlockState();
    save(reset);return {day:reset.day};
   }
   if(data.action==='series-rehearsal-advance'){
    state.day=Math.min(tipmasTotal,state.day+1);
    save(state);return {day:state.day};
   }
   if(data.action==='series-unlock'){
    const rec=state.events[old.activities[data.day-1]],event=rec?.event;
    if(!Number.isInteger(data.day)||!event||event.opens>nowFor(state))throw bad('This day is still locked.',409);
    if(!visible(event,state)){state.revealed.push(data.day);save(state);}
    return {day:data.day};
   }
  }
  if(data.action==='series-tournament'&&old.pilot&&old.published){
   if(!key.test(data.player))throw bad('Invalid player.');
   const now=nowFor(state);
   const released=old.activities.map(id=>state.events[id]).filter(({event})=>event.published&&event.opens<=now);
   return tipmasStandings(released,old.totalActivities,data.player,{final:now>=old.closes});
  }
  if(data.action==='series-progress'&&old.pilot){
   if(!key.test(data.player))throw bad('Invalid player.');
   const days=old.activities.flatMap(id=>{
    const rec=state.events[id];
    return Object.values(rec.shots[data.player]??{}).some(s=>s.session.status==='completed')?[rec.event.dayNumber]:[];
   });
   return {completed:days.length,total:old.totalActivities,days};
  }
  if(old.imported&&!(isCatalogPilot(old)&&['series-recap','series-csv'].includes(data.action)))throw bad('This shared copy is not an organizer event.',404);
  if(data.action==='series-share'){
   if(!old.published)throw bad('Publish the event before sharing.');
   return [3,seriesTitle(old),old.zone,localTime(old.closes,old.zone),old.activities.map(id=>{
    const e=state.events[id].event;
    return [id.slice(4),e.challenges[0].hole,e.activityName,localTime(e.opens,old.zone),e.maxAttempts];
   }),old.welcome??'',shareCover(seriesCover(old))];
  }
  if(data.action==='series-recap'||data.action==='series-csv'){
   const activities=old.activities.map(id=>{
    const rec=state.events[id], e=rec.event;
    return {id,hole:e.challenges[0].hole,dayNumber:e.dayNumber,name:e.activityName,status:eventView(e,state).status,...scorecard(rec)};
   });
   if(data.action==='series-csv'){
    const rows=activities.flatMap(a=>[
     [a.dayNumber,a.name,a.hole,'','','','',a.attempts,'Activity total'],
     ...a.leaders.map(r=>[a.dayNumber,a.name,a.hole,r.rank,r.name,exportOutcome(r),exportDistance(r),r.attempts,'Leaderboard entry'])]);
    return {csv:[['Day','Activity','Hole','Rank','Player','Result','Distance (ft)','Attempts','Row type'],...rows].map(row=>row.map(asCSV).join(',')).join('\r\n')};
   }
   const totals=Object.fromEntries(['players','attempts','aces'].map(k=>[k,activities.reduce((n,a)=>n+a[k],0)]));
   return {activities,totals};
  }
  if(data.action==='series-duplicate'){
   const id='ser-'+token(),activities=old.activities.map((source,i)=>{
    const event=state.events[source].event,child='evt-'+token(),c=event.challenges[0],challenge='hole-'+token();
    state.events[child]=newRec({...event,id:child,seriesId:id,dayNumber:i+1,published:false,closed:false,
     challenges:[{...c,id:challenge,setup:{...c.setup,windSeed:challenge}}]});
    return child;
   });
   const copy={...old,id,activities,name:old.name.slice(0,62)+' · Copy',published:false,archived:false};
   state.series[id]=copy;save(state);return seriesView(copy,state,true);
  }
  if(data.action==='series-archive'||data.action==='series-restore'){
   if(!old.published||clock()<old.closes)throw bad('Only completed events can be archived.',409);
   old.archived=data.action==='series-archive';save(state);return seriesView(old,state,true);
  }
  if(data.action==='series-publish'){
   if(old.published||old.closes<=clock())throw bad('Choose a future closing time before publishing this draft.',409);
   old.published=true;
   for(const id of old.activities)state.events[id].event.published=true;
  }else if(data.action==='series-delete'){
   if(old.published||old.activities.some(id=>hasScores(state.events[id])))throw bad('Only drafts without attempts can be deleted.',409);
   state.deleted??={};state.deleted[old.id]=true;
   for(const id of old.activities){state.deleted[id]=true;delete state.events[id];}
   delete state.series[old.id];save(state);return {deleted:true};
  }else throw bad('Unknown multi-activity action.');
  save(state);return seriesView(old,state,true);
 }
 function organizer(data){
  if(data.action?.startsWith('series-'))return seriesAction(data);
  const state=load(),records=state.events;
  const rec=eventKey.test(data.id)?records[data.id]:null,old=rec?.event;
  if(data.action==='list'){return {events:Object.values(records).filter(r=>!r.event.imported&&!r.event.seriesId).reverse().map(r=>({...publishRecord(r.event,clock()),...(shared?{shared:true,rehearsal:false}:{}),editable:!r.event.archived&&editable(r.event,hasScores(r),clock()),attempts:scorecard(r).attempts})),holes};}
  const put=event=>{if(!records[event.id])records[event.id]=newRec(event);else records[event.id].event=event;save(state);return publishRecord(event,clock());};
  if(old?.seriesId&&!['entries','moderate','csv'].includes(data.action))throw bad('Manage this activity from its multi-activity event.');
  if(data.action==='save'){
   if(data.id&&!old)throw bad('Event not found.',404);
   if(old?.imported||old?.archived||old&&!editable(old,hasScores(rec),clock()))throw bad('Only drafts and events that have not started can be edited.',409);
   return put({...eventDraft(data,old?{...old,published:false}:null,token),published:old?.published??false});
  }
  if(!old||old.imported)throw bad('Event not found in this organizer workspace.',404);
  switch(data.action){
   case 'duplicate':{
    const id='evt-'+token(),challengeId='hole-'+token(),c=old.challenges[0],mock=data.mockCharity===true;
    return put({...old,id,name:mock?'Springhaven Charity Hole-in-One':clean(old.name.slice(0,62)+' · Copy',70),
     publicTitle:mock?'':old.publicTitle,welcome:mock?'':old.welcome,brand:mock?'Mock charity outing':old.brand,logo:mock?'':old.logo,maxAttempts:mock?3:old.maxAttempts,
     published:false,closed:false,archived:false,stage:'schedule',challenges:[{...c,id:challengeId,setup:{...c.setup,windSeed:challengeId}}]});
   }
   case 'publish':
    if(old.published||old.closes<=clock())throw bad('Choose a future closing time before publishing this draft.',409);
    return put({...old,published:true});
   case 'archive':
   case 'restore':
    if(!old.published||(!old.closed&&clock()<old.closes))throw bad('Only completed events can be archived.',409);
    return put({...old,archived:data.action==='archive'});
   case 'delete':
    if(old.published||hasScores(rec))throw bad('Only drafts without attempts can be deleted.',409);
    state.deleted??={};state.deleted[old.id]=true;
    delete records[old.id];save(state);return {deleted:true};
   case 'preview':return {event:publishRecord(old,clock()),session:sessionFor(old,key.test(data.attempt)?data.attempt:token())};
   case 'entries':return scorecard(rec);
   case 'moderate':{
    if(!key.test(data.player)||!Object.hasOwn(rec.players,data.player))throw bad('Player not found.',404);
    rec.players[data.player].hidden=data.hidden===true;save(state);return scorecard(rec);
   }
   case 'csv':return {csv:[['Rank','Player','Result','Distance (ft)','Attempts'],...scorecard(rec).leaders.map(r=>[r.rank,r.name,exportOutcome(r),exportDistance(r),r.attempts])].map(row=>row.map(asCSV).join(',')).join('\r\n')};
   default:throw bad('Unknown organizer action.',404);
  }
 }
 function player(id,action,data){
  const state=load(),rec=eventKey.test(id)?state.events[id]:null;
  if(!rec?.event.published)throw bad('This event link is not available. Ask the organizer for its player link.',404);
  const raw=eventView(rec.event,state);
  if(unlock&&(raw.status==='upcoming'||!visible(raw,state)))
   throw bad('This day is still wrapped. Go back to TIPmas to see when you can unlock it.',409);
  const event={...raw,name:guestTitle(raw),publicTitle:guestTitle(raw)};
  if(action==='board'){
   if(event.seriesId&&event.status==='upcoming')throw bad('This activity is locked. Return to the event to see its unlock time.',409);
   const retired=event.challenges[0].archivedPin,archive=Boolean(retired&&data?.archive===true);
   const {entries,...results}=scorecard(rec,archive?retired:undefined);
   const archivedAttempts=retired?(archive?results.attempts:scorecard(rec,retired).attempts):0;
   return {...event,...results,...(retired?{archivedAttempts,viewingArchivedPin:archive}:{})};
  }
  if(!key.test(data.player))throw bad('Join the event first.');
  let p=rec.players[data.player];
  const shots=rec.shots[data.player]??{};
  const siblingName=()=>event.pilot?state.series[event.seriesId].activities
   .map(id=>state.events[id]?.players[data.player]?.name).find(Boolean)??null:null;
  const summary=()=>{
   const results=Object.values(shots),attempts=results.length,remaining=event.maxAttempts===null?null:Math.max(0,event.maxAttempts-attempts);
   const publicResult=s=>s?{ace:s.ace,mm:s.mm,outcome:s.outcome}:null;
   const current=rankingShots(rec,results),first=current.find(s=>s.session?.status==='completed');
   return {attempts,remaining,best:publicResult(firstShotFormat(event)?personalBestShot(current):best(current)),last:publicResult(current.at(-1)),name:rec.players[data.player]?.name??siblingName(),
    ...(firstShotFormat(event)?{tournamentShot:tournamentResult(first),tournamentAttempt:Boolean(first&&first.attempt===data.attempt)}:{})};
  };
  if(action==='player')return summary();
  if(p&&key.test(data.attempt)&&shots[data.attempt]&&['shot','start'].includes(action)){
   const result=shots[data.attempt];return {...summary(),result,...(action==='start'?{event,session:result.session}:{})};
  }
  if(event.status!=='live')throw bad('This event is not open for scoring.',409);
  if(action==='join'){
   const name=clean(data.name,28);if(!name)throw bad('Enter a display name.');
   if(!p){rec.players[data.player]={name,hidden:false};save(state);}return summary();
  }
  if(!p&&action==='start'&&key.test(data.attempt)){
   const name=siblingName();
   if(name){p=rec.players[data.player]={name,hidden:false};save(state);}
  }
  if(!p||!key.test(data.attempt))throw bad('Join the event before taking a shot.');
  const before=summary();if(before.remaining===0)throw bad('All event attempts have been used.',409);
  if(action==='start')return {event,session:sessionFor(event,data.attempt),...before};
  if(action==='shot'){
   const shot=data.shot??{},input={hole:shot.hole,club:shot.club,power:shot.power,heading:shot.heading,position:shot.position,releaseTick:shot.releaseTick,shotType:shot.shotType??''};
   const session=applyCompetitionShot(sessionFor(event,data.attempt),input,courseForActivity(event.challenges[0])??undefined);
   const result={attempt:data.attempt,ace:session.ace,mm:session.mm,outcome:session.outcome,session};
   shots[data.attempt]=result;rec.shots[data.player]=shots;save(state);
   return {...summary(),result};
  }
  throw bad('Unknown player action.',404);
 }
 function importSnapshot(id,hash){
  if(shared||unlock||!eventKey.test(id)||!hash?.startsWith('#r=')||hash.length>1800)return;
  const hasStore=Boolean(storage.getItem(stateKey)),state=load(),existing=state.events[id];
  if(state.deleted?.[id]||existing?.event.pilot)return;
  if(existing&&!existing.event.imported&&(id!==sampleNo6Id||hasStore))return;
  try{
   const list=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(hash.slice(3).replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))));
   if(!Array.isArray(list)||!((list[0]===1&&list.length===16)||(list[0]===2&&list.length===17)||(list[0]===3&&list.length===18)))return;
   const [version,title,brand,zone,openLocal,closeLocal,maxAttempts,hole,tee,pin,mph,angle,speed,firmness,stage,closed,welcome,cover]=list;
   const publicTitle=version>=2?title:'';
   if(!stages.includes(stage)||typeof closed!=='boolean')return;
   const event=eventDraft({name:publicTitle||'Shared Hole-in-One Challenge',publicTitle,welcome,cover:shareCover(cover),brand,zone,openLocal,closeLocal,maxAttempts,hole,tee,pin,mph,angle,speed,firmness},null,token);
   const imported={...event,id,closed,imported:true,published:true};
   state.events[id]=existing?.event.imported?{...existing,event:imported}:newRec(imported);
   save(state);
  }catch{/* Invalid or outdated share links do not create events. */}
 }
 function importSeries(id,value){
  if(shared||unlock||!seriesKey.test(id)||!Array.isArray(value)||!((value[0]===1&&value.length===5)||(value[0]===2&&value.length===6)||(value[0]===3&&value.length===7)))return;
  const hasStore=Boolean(storage.getItem(stateKey)),state=load();
  if(state.deleted?.[id]||state.series[id]?.pilot)return;
  const existing=state.series[id];
  // Organizer events and their scores always take precedence over a shared copy.
  if(existing&&!existing.imported&&(id!==sampleSeriesId||hasStore))return;
  const [version,title,zone,closeLocal,rows,welcome,cover]=value;
  const publicTitle=version>=2?title:'';
  if(!Array.isArray(rows)||rows.length<2||rows.length>12)return;
  if(rows.some(r=>!Array.isArray(r)||r.length!==5||!key.test(r[0])))return;
  const ids=rows.map(r=>'evt-'+r[0]);
  if(new Set(ids).size!==ids.length||ids.some(k=>state.deleted?.[k]||
     (state.events[k]&&state.events[k].event.seriesId!==id)))return;
  if(existing&&!existing.imported&&existing.activities.some(k=>hasScores(state.events[k])))return;
  const input={name:publicTitle||multiTitle,publicTitle,welcome,cover:shareCover(cover),zone,closeLocal,activities:rows.map(([,hole,name,openLocal,maxAttempts])=>({hole,name,openLocal,maxAttempts}))};
  const {series,events}=seriesDraft(input,null,token,id);
  const keep=new Set(ids);
  for(const k of existing?.activities??[])if(!keep.has(k))delete state.events[k];
  for(const [i,e] of events.entries()){
   const k=ids[i];
   state.events[k]={...(state.events[k]??newRec(e)),event:{...e,id:k,published:true,imported:true}};
  }
  state.series[id]={...series,activities:ids,published:true,imported:true};
  save(state);
 }
 return {organizer,player,importSnapshot,importSeries};
}
// Portable test links carry the published setup only, never players or scores.
// The existing browser copy takes precedence when another tab opens the link.
export function snapshot(event){
 const c=event.challenges[0],s=c.setup;
 const fields=[3,guestTitle(event),event.brand,event.zone,localTime(event.opens,event.zone),localTime(event.closes,event.zone),event.maxAttempts,
  c.hole,s.tee,s.pin,Number(s.mph),Number(s.windAngle),Number(s.speed),s.weather.eventTurf,'schedule',Boolean(event.closed),event.welcome??'',shareCover(event.cover)];
 const bytes=new TextEncoder().encode(JSON.stringify(fields));
 return 'r='+btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
