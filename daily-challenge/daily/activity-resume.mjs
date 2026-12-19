import {dayKey,dailyLineup,restoreCompetitionRound} from '../course/releases/0.3.0-8fab16d21f/core/competition.mjs';
import {buildId} from '../course/releases/0.3.0-8fab16d21f/core/build-info.mjs';
import {challengeKey,officialURL} from '../course/releases/0.3.0-8fab16d21f/core/daily-client.mjs';
import {publishActivity,readProductActivity,clearActivity} from '../../vendor/tipcore-activity-1.1.0/status-v1.mjs';
const ID='tipdaily', kinds=['three','nine','eighteen'], labels={three:'Play 3 round',nine:'Play 9 round',eighteen:'Play 18 round'};
const versions={three:'three-v1',nine:'nine-v1',eighteen:'eighteen-v1'};
const root='/TIPOS_V3.0/daily-challenge/';
export function previewActivityPage(location){
 return location.protocol==='https:'&&location.hostname==='gavinolearygh.github.io'&&
 [root,root+'index.html',root+'course/releases/'+buildId+'/course/play.html'].includes(location.pathname)&&
 !new URLSearchParams(location.search).has('event');
}
export function dailyExpiry(now=Date.now()){
 const day=dayKey(new Date(now)),next=Date.parse(day+'T00:00:00Z')+86400000;
 return [4,5].map(h=>next+h*3600000).find(t=>dayKey(new Date(t-1))===day&&dayKey(new Date(t))!==day);
}
const int=n=>Number.isSafeInteger(n)&&n>=0;
export function dailyCandidate(storage,kind,now=Date.now()){
 try{
  if(!kinds.includes(kind))return null;
  const day=dayKey(new Date(now)),key=challengeKey(kind,day),raw=storage.getItem(key),s=JSON.parse(raw);
  if(!s||s.kind!==kind||s.day!==day||s.build!==buildId||s.version!==versions[kind]||s.status!=='in-progress'||
    !/^[a-f0-9]{32}$/.test(s.id)||s.holeId||s.name||!s.setup||!Array.isArray(s.holes)||!Array.isArray(s.results)||!Array.isArray(s.shots)||
    !int(s.revision)||s.revision!==s.shots.length||JSON.stringify(s.holes)!==JSON.stringify(dailyLineup(day,kind))||
    s.results.length>=s.holes.length||s.hole!==s.holes[s.results.length]||
    !s.results.every((r,i)=>r?.hole===s.holes[i]&&int(r.strokes)&&r.strokes>0&&int(r.penalties)&&r.penalties<=r.strokes)||
    !s.state||s.state.complete!==false||typeof s.state.teed!=='boolean'||!int(s.state.strokes)||!int(s.state.penalties)||!int(s.state.windTick)||
    !Array.isArray(s.state.history)||s.state.history.length>s.state.strokes||!s.state.ball||
    !['rest','holed'].includes(s.state.ball.mode)||!['x','y','z','vx','vy','vz'].every(k=>Number.isFinite(s.state.ball[k])))return null;
  // Exercise the original restore path; never regenerate or write the saved round.
  restoreCompetitionRound(s);
  const pending=JSON.parse(storage.getItem('irish-par-'+kind+'-pending:'+day));
  if(pending?.id===s.id&&pending.revision===s.revision&&(!pending.shot||pending.shot.hole!==s.hole||typeof pending.shot.club!=='string'||!['power','heading','position','releaseTick'].every(k=>Number.isFinite(pending.shot[k]))))return null;
  const expiresAt=dailyExpiry(now);if(!expiresAt)return null;
  return {resumeId:kind,sourceKey:key,raw,label:labels[kind],expiresAt,session:s};
 }catch{return null;}
}
export function syncDaily(storage,preferred,now=Date.now()){
 try{
  const old=readProductActivity(storage,ID,now),candidates=kinds.map(k=>dailyCandidate(storage,k,now)).filter(Boolean);
  const c=candidates.find(c=>c.resumeId===preferred)||candidates.find(c=>c.resumeId===old?.resumeId&&c.sourceKey===old.sourceKey)||candidates[0];
  if(!c){clearActivity(storage,ID);return null;}
  return publishActivity(storage,ID,c.sourceKey,c.raw,c.label,{resumeId:c.resumeId,expiresAt:c.expiresAt})?c:null;
 }catch{return null;}
}
export function dailyResume(storage,kind,source,now=Date.now()){
 const status=readProductActivity(storage,ID,now);
 if(status?.resumeId!==kind||status.sourceKey!==source)return null;
 return dailyCandidate(storage,kind,now);
}
export function previewHome(){
 if(!previewActivityPage(location))return;
 const params=new URLSearchParams(location.search);
 try{
  if(params.get('resume')==='1'){
   const c=dailyResume(localStorage,params.get('activity'),params.get('source'));
   if(c){const url=new URL(officialURL(c.session));url.searchParams.set('tipresume','1');url.searchParams.set('source',c.sourceKey);location.replace(url.href);return;}
   const url=new URL(location.href);for(const k of ['resume','activity','source'])url.searchParams.delete(k);history.replaceState(null,'',url.href);
  }
  syncDaily(localStorage);
  window.addEventListener('pageshow',()=>syncDaily(localStorage));document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncDaily(localStorage);});
 }catch{}
}
export function previewRoundResume(kind,day,source){
 if(!previewActivityPage(location))return null;
 try{const c=dailyResume(localStorage,kind,source);return c?.session.day===day?c.session:null;}catch{return null;}
}
export function advertiseDaily(kind){try{if(previewActivityPage(location))syncDaily(localStorage,kind);}catch{}}
