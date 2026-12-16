import {windModel} from './wind.mjs';
import {dryGreenWeather} from './daily-weather.mjs';
import {createRound,fullBag} from './round.mjs';
import {createConnectedCourse,courseWindAngle} from '../course/connected-view.mjs';
import {stepTime,greenStimp} from './physics.mjs';
import {holeByNumber,playableHoles} from '../course/catalog.mjs';
import {roundHoles,roundTee,roundTieHole,roundModes} from './series.mjs';
import {isDriverOverdrive} from './execution.mjs';
import {chipProfile} from './short-game.mjs';
import {dailyPracticeCup} from './practice-pin.mjs';
export const competitionVersion='three-v1';
const courses=new Map();
const rotationStart='2026-11-24';
// Change the schedule at the start of a new Eastern challenge day.
const expandedRotationStart='2026-11-27';
const fullCourseRotationStart='2026-12-05';
export const sharedConditionsStart='2026-12-05';
// Pages adopts the rule on a new Eastern challenge day. A saved session's
// rules and immutable build, rather than the current date, govern its shots.
export const officialOverdriveStart='2026-12-05';
export const officialChipStart='2026-12-07';
export const officialTexasWedgeStart='2026-12-07';
const overdriveRule='overdrive-v1',chipRule='chip-shots-v1',texasWedgeRule='texas-wedge-v3';
function dailyRules(day,kind){
 const rules={};
 if(day>=officialOverdriveStart)rules.driverOverdrive=overdriveRule;
 if(day>=officialChipStart&&Object.hasOwn(roundModes,kind))rules.chipShots=chipRule;
 if(day>=officialTexasWedgeStart)rules.texasWedge=texasWedgeRule;
 return Object.keys(rules).length?{rules}:{};
}
export const competitionAllowsOverdrive=session=>session?.rules?.driverOverdrive===overdriveRule;
export const competitionAllowsChipShots=session=>Object.hasOwn(roundModes,session?.kind)&&session?.rules?.chipShots===chipRule;
export const competitionAllowsTexasWedge=session=>session?.rules?.texasWedge===texasWedgeRule;
const gameplayOptions=session=>({allowDriverOverdrive:competitionAllowsOverdrive(session),
 allowChipShots:competitionAllowsChipShots(session),allowTexasWedge:competitionAllowsTexasWedge(session)});
const fullCourse=Array.from({length:18},(_,index)=>index+1);
const frontNine=fullCourse.slice(0,9);
const versionFor=kind=>kind==='eighteen'?'eighteen-v1':kind==='nine'?'nine-v1':competitionVersion;
function shuffle(items,seed){
 const result=[...items];
 for(let index=result.length-1;index>0;index--){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const swap=seed%(index+1);
  [result[index],result[swap]]=[result[swap],result[index]];
 }
 return result;
}
const legacyLineups=shuffle([1,4,5,7].flatMap(four=>[2,8].flatMap(five=>[3,6,9].map(three=>[four,five,three]))),4169);
function rotationFor(numbers,seed){
 const holesOfPar=par=>playableHoles.filter(hole=>numbers.includes(hole.number)&&hole.par===par)
  .map(hole=>hole.number).sort((a,b)=>a-b);
 const parThrees=shuffle(holesOfPar(3),seed);
 const openingPairs=holesOfPar(4).flatMap(four=>holesOfPar(5).map(five=>[four,five]));
 // Interleave a shuffled set of opening pairs for each closing par 3.
 return {parThrees,pairsByClosingHole:parThrees.map(hole=>shuffle(openingPairs,4169+hole))};
}
const frontRotation=rotationFor(frontNine,4169),fullRotation=rotationFor(fullCourse,4170);
const daysSince=(day,start)=>Math.floor((Date.parse(day)-Date.parse(start))/86400000);
function scheduledRotation(day){
 return day>=fullCourseRotationStart?
  {rotation:fullRotation,index:daysSince(day,fullCourseRotationStart)}:
  {rotation:frontRotation,index:daysSince(day,expandedRotationStart)};
}
export function dailyLineup(day,kind='three'){
 if(kind==='eighteen')return [...fullCourse];
 if(kind==='nine')return [...frontNine];
 if(day<rotationStart)return [1,2,3];
 if(day<expandedRotationStart)return [...legacyLineups[daysSince(day,rotationStart)%legacyLineups.length]];
 const {rotation:{parThrees,pairsByClosingHole},index}=scheduledRotation(day);
 const slot=index%parThrees.length;
 const pairs=pairsByClosingHole[slot];
 const pairIndex=Math.floor(index/parThrees.length)%pairs.length;
 return [...pairs[pairIndex],parThrees[slot]];
}
export function dailyAceHole(day){
 if(day<expandedRotationStart)return 6;
 const {rotation:{parThrees},index}=scheduledRotation(day);
 return parThrees[(index+1)%parThrees.length];
}
function scheduledRound(number,setup,tick=0,gameplay={}){
 if(!courses.has(number))courses.set(number,createConnectedCourse(number));
 const course=courses.get(number);
 const pin=dailyPracticeCup(course,setup,setup.previewPinDay);
 const playingCourse=pin?{...course,pins:[...course.pins,pin]}:course;
 return createRound(playingCourse,{tee:roundTee(setup.tee,number),pin:pin?.id,greenSpeed:Number(setup.speed),windProfile:setup,windTick:tick,dailyWeather:setup.weather,...gameplay});
}
const formatter=new Intl.DateTimeFormat('en',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'});
export function dayKey(now=new Date()){
 const parts=Object.fromEntries(formatter.formatToParts(now).map(({type,value})=>[type,value]));return parts.year+'-'+parts.month+'-'+parts.day;
}
function withWeather(setup,day,weather){
 setup={...setup,stimp:greenStimp(setup.speed)};
 if(weather?.day!==day)return setup;
 const upperEnd=dryGreenWeather(weather)&&Math.floor(Date.parse(day)/86400000)%2!==0;
 const speed=upperEnd?{'.8':'.9','1':'1.1','1.24':'1.34'}[setup.speed]??setup.speed:setup.speed;
 return {...setup,speed,stimp:greenStimp(speed),windAngle:String(courseWindAngle(weather.from)),mph:String(Math.min(weather.mph,25)),
  windSeed:'springhaven:'+day,weather,...(weather.gust!==null?{gustMph:String(Math.min(weather.gust,25))}:{})};
}
function dailySeed(day){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(Date.parse(day)))throw Error('Invalid challenge day');
 let seed=2166136261;for(const c of day)seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0;
 return seed;
}
function baselineConditions(seed,windSeed){
 return {speed:['.8','1','1.24'][(seed>>>4)%3],windModel,windAngle:String((seed>>>8)%12*30),
  mph:String(4+(seed>>>12)%9),windSeed};
}
export function dailyConditions(day,weather){
 return withWeather(baselineConditions(dailySeed(day),'springhaven:'+day),day,weather);
}
export function dailySetup(day,kind='three',weather){
 const seed=dailySeed(day),fixedTee=kind==='nine'||kind==='eighteen';
 const tee=fixedTee?'rawlins':['1896','rawlins','butler','dixon'][seed%4];
 const conditions=day>=sharedConditionsStart?dailyConditions(day,weather):
  withWeather(baselineConditions(seed,(fixedTee?'nine-v1':competitionVersion)+':'+day),day,weather);
 return {tee,...conditions};
}
const copy=value=>JSON.parse(JSON.stringify(value));
function roundFor(session,tick=session.state.windTick,eventCourse){
 if(session.holeId&&eventCourse?.id!==session.holeId)throw Error('Event hole does not match the saved round');
 const gameplay=gameplayOptions(session);
 const round=session.kind==='ace'?aceRound(session.hole,session.setup,tick,gameplay,eventCourse):scheduledRound(session.hole,session.setup,tick,gameplay);
 Object.assign(round.state,copy(session.state),{windTick:tick});return round;
}
function validOfficialPower(session,{club,power,shotType}){
 if(!Number.isFinite(power)||power<.025||Math.abs(power*2000-Math.round(power*2000))>1e-6)return false;
 if(power<=1)return true;
 // The stored attempt, not the shot payload, authorizes extra power. Round
 // physics also checks the ball is at the actual tee, not just on tee turf.
 return competitionAllowsOverdrive(session)&&!shotType&&session.state.teed===true&&
  isDriverOverdrive(club,power,'teed')&&Math.abs(power*100-Math.round(power*100))<=1e-6;
}
function validOfficialShotType(session,shotType=''){
 if(shotType==='')return true;
 if(session.kind==='ace')return false;
 return competitionAllowsChipShots(session)?Boolean(chipProfile(shotType)):shotType==='run'||shotType==='soft';
}
export function newCompetition(day,build,id,kind='three',weather,pinSheet){
 if(kind==='ace')return newAceCompetition(day,build,id,weather,pinSheet);
 if(!Object.hasOwn(roundModes,kind))throw Error('Unknown competition');
 const setup=dailySetup(day,kind,weather),holes=dailyLineup(day,kind),hole=holes[0];
 if(pinSheet?.day===day)Object.assign(setup,{pinSheet,previewPinDay:day});
 const round=scheduledRound(hole,setup);
 return {kind,version:versionFor(kind),day,build,id,setup,...dailyRules(day,kind),holes,hole,state:copy(round.state),results:[],shots:[],revision:0,status:'in-progress',tieValid:false,tieMM:null};
}
export function totalScore(session){return session.results.reduce((sum,row)=>sum+row.strokes,0)+(session.status==='completed'?0:session.state.strokes);}
export function applyCompetitionShot(original,shot,eventCourse){
 if(original.kind==='ace')return applyAceShot(original,shot,eventCourse);
 if(!Object.hasOwn(roundModes,original.kind))throw Error('Unknown competition');
 const version=versionFor(original.kind);
 const holes=roundHoles(original),index=holes.indexOf(original.hole),final=index===holes.length-1;
 if(original.version!==version||original.status!=='in-progress'||index<0)throw Error('This official round is already complete');
 if(shot.hole!==original.hole||!fullBag.includes(shot.club)||!validOfficialPower(original,shot)||!validOfficialShotType(original,shot.shotType)||
  !Number.isFinite(shot.heading)||Math.abs(shot.heading)>Math.PI||
  !Number.isFinite(shot.position)||Math.abs(shot.position)>1||!Number.isSafeInteger(shot.releaseTick)||shot.releaseTick<original.state.windTick||
  shot.releaseTick>original.state.windTick+240*3600*6||original.shots.length>=60*holes.length)throw Error('Invalid official shot');
 const session=copy(original),round=roundFor(session,shot.releaseTick);
 if(!round.hit(shot.club,shot.power,shot.heading,shot.position,shot.shotType))throw Error('Shot could not start');
 let steps=0;while(['air','roll','drop'].includes(round.state.ball.mode)&&steps++<240*90)round.step();
 if(steps>=240*90)throw Error('Shot did not settle');
 const result=round.state.history.at(-1);
 if(session.hole===roundTieHole(session)&&session.state.strokes===0){
  session.tieValid=result.outcome==='rest'||result.outcome==='holed';
  session.tieMM=session.tieValid?(result.outcome==='holed'?0:Math.round(Math.hypot(result.to.x-round.settings.pin.x,result.to.z-round.settings.pin.z)*1000)):null;
 }
 session.shots.push({...shot});session.revision++;
 if(round.state.complete){
  session.results.push({hole:session.hole,strokes:round.state.strokes,penalties:round.state.penalties});
  if(final)session.status='completed';
  else{
   session.hole=holes[index+1];
   const next=scheduledRound(session.hole,session.setup,round.state.windTick,gameplayOptions(session));
   session.state=copy(next.state);return session;
  }
 }
 session.state=copy(round.state);return session;
}
export function restoreCompetitionRound(session,eventCourse){return roundFor(session,undefined,eventCourse);}
export function compareThree(a,b){return a.total-b.total||Number(b.tieValid)-Number(a.tieValid)||(a.tieValid?a.tieMM-b.tieMM:0);}
export function rankedThree(rows){let previous,rank=0;return [...rows].sort(compareThree).map((row,index)=>{if(!previous||compareThree(previous,row))rank=index+1;previous=row;return {...row,rank};});}

export function dailyAceSetup(day,weather){
 const index=((Math.floor(Date.parse(day+'T00:00:00Z')/86400000)%4)+4)%4;
 const options=[['forward','middle',0,0,1],['middle','back',3,6,1.24,189.16,34.66],['forward','back',7,8,1.24],['back','back',0,8,.8,197.15,36.05]];
 const [pondTee,pondPin,dir,mph,speed,x,z]=options[index],hole=dailyAceHole(day);
 const tee=hole===6?pondTee:['dixon','rawlins','butler','1896'][index];
 const pin=hole===6?pondPin:holeByNumber(hole).pins[0].id;
 const placement={tee,pin,...(hole===6&&x!==undefined?{cup:{x,z}}:{})};
 const conditions=day>=sharedConditionsStart?dailyConditions(day,weather):
  withWeather({speed:speed===.8?'.8':String(speed),windModel,windAngle:String(dir*45),mph:String(mph),windSeed:'ace-v2:'+day},day,weather);
 return {...placement,...conditions};
}
function newAceCompetition(day,build,id,weather,pinSheet){
 const hole=dailyAceHole(day),setup=dailyAceSetup(day,weather);
 if(pinSheet?.day===day){
  const cup=dailyPracticeCup(createConnectedCourse(hole),{pinSheet},day);
  if(cup)Object.assign(setup,{pinSheet,cup:{x:cup.x,z:cup.z,name:cup.name}});
 }
 const session={kind:'ace',version:'ace-v2',day,build,id,setup,...dailyRules(day,'ace'),hole,results:[],shots:[],revision:0,status:'in-progress',tieValid:false,tieMM:null};
 session.state=copy(aceRound(hole,setup).state);return session;
}
function aceRound(hole,setup,tick=0,gameplay={},eventCourse){
 const course=eventCourse?{...eventCourse}:createConnectedCourse(hole),pin=setup.cup?'daily':setup.pin;
 if(setup.cup)course.pins=[...course.pins,{id:'daily',...setup.cup}];
 return createRound(course,{tee:setup.tee,pin,greenSpeed:Number(setup.speed),windProfile:setup,windTick:tick,dailyWeather:setup.weather,...gameplay});
}
function applyAceShot(original,shot,eventCourse){
 if(original.holeId&&eventCourse?.id!==original.holeId)throw Error('Event hole does not match the saved round');
 if(original.version!=='ace-v2'||original.status!=='in-progress'||shot.hole!==original.hole)throw Error('This official shot is already complete');
 const session=copy(original),round=roundFor(session,shot.releaseTick,eventCourse);
 if(!fullBag.includes(shot.club)||!validOfficialPower(original,shot)||!validOfficialShotType(original,shot.shotType)||
 !Number.isFinite(shot.heading)||Math.abs(shot.heading)>Math.PI||!Number.isFinite(shot.position)||Math.abs(shot.position)>1||
 !Number.isSafeInteger(shot.releaseTick)||shot.releaseTick<original.state.windTick||shot.releaseTick>original.state.windTick+240*3600*6)throw Error('Invalid official shot');
 if(!round.hit(shot.club,shot.power,shot.heading,shot.position,shot.shotType))throw Error('Shot could not start');
 let count=0;while(['air','roll','drop'].includes(round.state.ball.mode)&&count++<21600)round.step();
 if(count>=21600)throw Error('Shot did not settle');
 const last=round.state.history.at(-1),ace=last.outcome==='holed',inPlay=ace||last.outcome==='rest';
 session.ace=ace;session.mm=inPlay?(ace?0:Math.round(Math.hypot(last.to.x-round.settings.pin.x,last.to.z-round.settings.pin.z)*1000)):null;
 session.outcome=inPlay?'in-play':last.outcome==='water'?'water':'out';session.status='completed';session.revision=1;session.shots=[{...shot}];
 session.state=copy(round.state);session.state.complete=true;return session;
}

// Events share Play 1's deterministic replay, but never its daily session storage.
export function newEventAceCompetition({day,build,id,hole,setup,eventCourse}){
 if(eventCourse&&eventCourse.number!==hole)throw Error('Invalid event hole');
 const session={...(eventCourse&&{holeId:eventCourse.id}),kind:'ace',version:'ace-v2',day,build,id,setup,...dailyRules(day,'ace'),hole,
  results:[],shots:[],revision:0,status:'in-progress',tieValid:false,tieMM:null};
 session.state=copy(aceRound(hole,setup,0,gameplayOptions(session),eventCourse).state);
 return session;
}
