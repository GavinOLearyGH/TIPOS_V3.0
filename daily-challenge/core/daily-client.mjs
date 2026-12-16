import {themedURL} from './club-theme.mjs';
import {gameRoot} from './navigation.mjs';
import {dayKey,dailyConditions,sharedConditionsStart,newCompetition,applyCompetitionShot,totalScore} from './competition.mjs';
import {loadPreviewWeather,validDailyWeather} from './daily-weather.mjs';
import {roundModes} from './series.mjs';
import {buildId} from './build-info.mjs';
import {recordedPlayDevice} from './play-device.mjs';
import {normalizeDisplayName} from './display-name.mjs';
export {dayKey,totalScore};
export const aceKey=day=>'irish-par-ace:'+day;
export const threeKey=day=>'irish-par-three:'+day;
export const nineKey=day=>'irish-par-nine:'+day;
export const eighteenKey=day=>'irish-par-eighteen:'+day;
const keys={ace:aceKey,three:threeKey,nine:nineKey,eighteen:eighteenKey};
export function challengeKey(kind,day){
 if(!Object.hasOwn(keys,kind))throw Error('Unknown daily challenge');
 return keys[kind](day);
}
export const sessionKey=session=>challengeKey(session.kind,session.day);
export function read(key){try{return JSON.parse(localStorage.getItem(key));}catch{return null;}}
export function write(key,value){localStorage.setItem(key,JSON.stringify(value));}
export function randomId(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');}
export function playerId(){let id=read('springhaven-player-id');if(!/^[a-f0-9]{32}$/.test(id)){id=randomId();write('springhaven-player-id',id);}return id;}
export function appRoot(){return gameRoot(location.href);}
export function localOnly(){return location.protocol==='file:'||location.hostname.endsWith('.github.io');}
const weatherSnapshots=new Map();
function readWeatherSnapshot(key,day){
 const record=read(key);
 return record?.weather===null||validDailyWeather(record?.weather,day)?record:null;
}
export function challengeWeather(day){
 if(!location.hostname.endsWith('.github.io'))return Promise.resolve(null);
 if(day<sharedConditionsStart)return loadPreviewWeather(day);
 const key='irish-par-springhaven-weather:'+day;
 if(!weatherSnapshots.has(day)){
  const saved=readWeatherSnapshot(key,day);
  const pending=saved?Promise.resolve(saved.weather):loadPreviewWeather(day).then(weather=>{
   const existing=readWeatherSnapshot(key,day);
   if(existing)return existing.weather;
   try{write(key,{weather});}catch{/* The snapshot is still held on this page. */}
   return weather;
  }).catch(error=>{weatherSnapshots.delete(day);throw error;});
  weatherSnapshots.set(day,pending);
 }
 return weatherSnapshots.get(day);
}
function validPracticeSetup(setup){
 return Boolean(setup&&['.8','.9','0.8','0.9','1','1.1','1.24','1.34'].includes(String(setup.speed))&&
     Number.isFinite(Number(setup.windAngle))&&Number.isFinite(Number(setup.mph))&&
     typeof setup.windSeed==='string'&&setup.windSeed);
}
const previewPinRequests=new Map();
async function previewPinSheet(day){
 if(!location.hostname.endsWith('.github.io'))return null;
 if(!previewPinRequests.has(day)){
  const request=(async()=>{
   const url='https://raw.githubusercontent.com/GavinOLearyGH/TIPOS_V3.0/springhaven-weather/pins/'+day+'.json';
   const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(5000)});
   if(!response.ok)return null;
   const sheet=await response.json();
   if(sheet?.day!==day||sheet.id!=='springhaven-pins-v1:'+day||
      !Array.from({length:18},(_,index)=>sheet.pins?.[index+1]).every(pin=>
       typeof pin?.id==='string'&&typeof pin.label==='string'&&Number.isFinite(pin.x)&&Number.isFinite(pin.z)))return null;
   return sheet;
  })().catch(()=>null);
  previewPinRequests.set(day,request);
 }
 return previewPinRequests.get(day);
}
export async function practiceConditions(day=dayKey()){
 if(localOnly()){
  const saved=read(eighteenKey(day))?.setup;
  if(validPracticeSetup(saved)&&saved.pinSheet?.day===day)return saved;
  const [weather,pinSheet]=await Promise.all([challengeWeather(day).catch(()=>null),previewPinSheet(day)]);
  return {...dailyConditions(day,weather),...(pinSheet&&{pinSheet})};
 }
 const key='irish-par-practice-setup-v2:'+day,saved=read(key);
 if(validPracticeSetup(saved)&&saved.pinSheet?.day===day)return saved;
 const {setup}=await fetchDailyBoard('eighteen',day);
 if(!validPracticeSetup(setup))throw Error('Official playing conditions unavailable');
 const {tee,pin,cup,...conditions}=setup;
 if(conditions.pinSheet?.day===day){try{write(key,conditions);}catch{/* Continue without browser storage. */}}
 return conditions;
}
export async function fetchDailyBoard(kind,day=dayKey()){
 if(!Object.hasOwn(keys,kind))throw Error('Unknown daily challenge');
 const url=new URL('api/'+kind,appRoot());
 if(day!==dayKey())url.searchParams.set('day',day);
 const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(6000)});
 if(!response.ok)throw Error('Standings unavailable');
 const board=await response.json();
 if(board.day!==day||!Array.isArray(board.leaders))throw Error('Unexpected standings date');
 return board;
}
async function request(action,data={},kind='three'){
 const response=await fetch(new URL('api/'+(kind??'three'),appRoot()),{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({action,player:playerId(),...data}),signal:AbortSignal.timeout(15000)});
 const result=await response.json().catch(()=>null);
 if(!response.ok||!result)throw Error(result?.error||'Shared scoring could not be reached');
 return result;
}
export async function startOfficial(kind='three'){
 const day=dayKey(),key=challengeKey(kind,day);let session=read(key);
 if(localOnly()){if(!session){const old=kind==='ace'?read('irish-par-official:'+day):null;
 const [weather,pinSheet]=old?[null,null]:await Promise.all([challengeWeather(day),previewPinSheet(day)]);
 session=newCompetition(day,buildId,randomId(),kind,weather,pinSheet);
 if(old)session={...session,...old,kind:'ace',legacy:true,status:'completed',state:{...session.state,complete:true}};
 write(key,session);}}
 else{session=await request('start',{day,build:buildId,id:session?.id??randomId()},kind);write(key,session);}
 return session;
}
export async function submitOfficialShot(session,{device,...shot}){
 if(session.day!==dayKey())throw Error('This daily challenge has closed. Your saved round is retained. Return to Daily Challenge to play today.');
 const preview=localOnly();
 const next=preview?applyCompetitionShot(session,shot):await request('shot',{day:session.day,id:session.id,revision:session.revision,shot},session.kind);
 const firstDevice=recordedPlayDevice(device);
 if(preview&&session.revision===0&&firstDevice)next.device=firstDevice;
 write(sessionKey(session),next);return next;
}
export async function publishThree(session,name){
 if(session.day!==dayKey())throw Error('This daily challenge has closed');
 if(session.status!=='completed')throw Error('Complete '+(roundModes[session.kind]?'all '+roundModes[session.kind].holeCount+' holes':'your official shot')+' first');
 if(session.name)return session;
 name=normalizeDisplayName(name);
 const next=localOnly()?{...session,name}:await request('publish',{day:session.day,id:session.id,name},session.kind);
 write(sessionKey(next),next);return next;
}
export function officialURL(session){const url=new URL('course/releases/'+session.build+'/course/play.html',appRoot());url.searchParams.set(session.kind==='ace'?'ace':'official',session.day);if(session.kind==='nine'||session.kind==='eighteen')url.searchParams.set('mode',session.kind);url.searchParams.set('hole',session.hole);return themedURL(url).href;}
export function streak(day=dayKey()){
 const completed=date=>Boolean(read('irish-par-official:'+date)||Object.values(keys).some(key=>read(key(date))?.status==='completed'));
 const previous=date=>new Date(Date.parse(date+'T00:00:00Z')-86400000).toISOString().slice(0,10);
 let count=0;for(let date=completed(day)?day:previous(day);completed(date);date=previous(date))count++;return count;
}
