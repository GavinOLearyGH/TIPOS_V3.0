import {applyClubTheme} from '../course/releases/0.3.0-a78c860221/core/club-theme.mjs';
import {dailyAceHole,dailyAceSetup,dailySetup,dailyLineup,rankedThree,officialChipStart} from '../course/releases/0.3.0-a78c860221/core/competition.mjs';
import {buildId} from '../course/releases/0.3.0-a78c860221/core/build-info.mjs';
import {dayKey,read,write,challengeKey,aceKey,startOfficial,officialURL,localOnly,fetchDailyBoard,totalScore,streak,challengeWeather} from '../course/releases/0.3.0-a78c860221/core/daily-client.mjs';
import {newSeries,roundHoles,roundModes,roundTee,roundTieHole} from '../course/releases/0.3.0-a78c860221/core/series.mjs';
import {readChallengeInvite,describeChallenge} from '../course/releases/0.3.0-a78c860221/core/challenge-share.mjs';
import {weatherSummary} from '../course/releases/0.3.0-a78c860221/core/daily-weather.mjs';
import {refreshParentWorker} from '../course/releases/0.3.0-a78c860221/core/updates.mjs';
import {greenSurfaceLabel} from '../course/releases/0.3.0-a78c860221/core/daily-weather.mjs';
import {greenSpeedLabel} from '../course/releases/0.3.0-a78c860221/core/physics.mjs';
import {recordedPlayDevice} from '../course/releases/0.3.0-a78c860221/core/play-device.mjs';
import {closestResult as nameOf,playerLabel,renderLeaderboard} from '../ui/leaderboard.mjs?v=16-board';
import {resultReactionKey,readReaction} from './leaderboard-reaction-model.mjs?v=1';
import {mountLeaderboardReactions} from './leaderboard-reactions.mjs?v=1';
import {demoBoard} from './leaderboard-reaction-demo.mjs?v=1';


applyClubTheme('springhaven');
const $=id=>document.getElementById(id),day=dayKey(),types=['ace',...Object.keys(roundModes)];
const yesterday=new Date(Date.parse(day+'T00:00:00Z')-86400000).toISOString().slice(0,10);
const displayDate=date=>new Date(date+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric',timeZone:'America/New_York'});
const aceBand=row=>row.ace?0:row.mm<914.4?1:row.mm<3048?2:row.mm<7620?3:4;
let boardPeriod='today',summaryPeriod='today',yesterdayBoards=null,yesterdaySample=false,loadingYesterday=false;
const params=new URLSearchParams(location.search),invitation=readChallengeInvite(params);
if(localOnly()&&day>=officialChipStart){
 $('whats-new-chip-availability').textContent='Use them in Practice or in ranked Play 3, Play 9, and Play 18.';
}
const requestedBoard=params.get('board');
const reactionsPreview=location.hostname.endsWith('.github.io')||['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const reactionsDemo=reactionsPreview&&params.get('reactions')==='demo';
const reactionsUI=reactionsPreview&&'showPopover' in HTMLElement.prototype?mountLeaderboardReactions():null;
let boardPainted=null;
function previewReaction(key){
 try{return readReaction(localStorage,key);}catch{return null;}
}
let selected=types.includes(requestedBoard)?requestedBoard:'ace',boards={},sources={},refreshing=false,weather=null;
let showAnnouncement=null;
const renderAnnouncement=()=>showAnnouncement?.(location.hostname.endsWith('.github.io')||sources.eighteen==='shared'||sources.eighteen==='stale'||['localhost','127.0.0.1','[::1]'].includes(location.hostname));
const waitingForScores=kind=>!localOnly()&&sources[kind]===undefined;
const emptyScore=kind=>waitingForScores(kind)?'Loading standings…':
 sources[kind]==='unavailable'?'Standings unavailable':'No scores yet';
const savedRound=(kind,date=day)=>read(challengeKey(kind,date));
const lineup=kind=>{const saved=savedRound(kind);return saved?roundHoles(saved):dailyLineup(day,kind);};
const conditions=kind=>savedRound(kind)?.setup??boards[kind]?.setup??dailySetup(day,kind,weather);
const tieHole=(kind,date=day)=>roundTieHole({kind,holes:date===day?lineup(kind):dailyLineup(date,kind)});
const teeNames={1896:'1896 (Black)',rawlins:'Rawlins (Blue)',butler:'Butler (Silver)',dixon:'Dixon (White)'};
// Saved official attempts continue to use the immutable build that started them.
const previousStimpBuilds=new Set(['0.3.0-e7a9388ce3','0.3.0-81839430dd','0.3.0-3acf0a7cf1']);
const previousStimp={.8:9,1:10,1.24:11};
function describeSetup(setup,savedBuild=buildId){
 const wind=Number(setup.mph)?setup.mph+' mph prevailing wind':'Calm';
 const tee=teeNames[setup.tee]??Object.entries(teeNames)
     .filter(([id])=>roundTee(id,6)===setup.tee).map(([,name])=>name).join(' / ');
 const stimp=setup.stimp??(previousStimpBuilds.has(savedBuild)?previousStimp[Number(setup.speed)]??NaN:NaN);
 return [tee,wind,greenSpeedLabel(setup.speed,stimp),setup.weather?greenSurfaceLabel(setup.weather):null].filter(Boolean).join(' · ');
}
refreshParentWorker();
$('today').setAttribute('datetime',day);
$('today').textContent=displayDate(day);
$('build-version').textContent='Build '+buildId;
$('practice-selection').href='./course/?build='+buildId;
$('practice-cross-country').href='./course/cross-country.html?build='+buildId;
const tieOf=score=>score.tieValid?(score.tieMM===0?'Ace':(score.tieMM/304.8).toFixed(1)+' ft'):'Penalty';
const scoreOf=(total,par)=>total+' ('+(total===par?'E':total>par?'+'+(total-par):total-par)+')';
function loadPreviewWinners(){
 const scenario=params.get('winners');
 if(!location.hostname.endsWith('.github.io')||!['sample','tie','empty'].includes(scenario))return;
 const sample={
  ace:[{name:'Alex',ace:false,mm:1220},{name:'Taylor',ace:false,mm:1524}],
  three:[{name:'Jordan',total:11,tieValid:true,tieMM:3000},{name:'Morgan',total:11,tieValid:true,tieMM:4000}],
  nine:[{name:'Casey',total:34,tieValid:true,tieMM:5000}],
  eighteen:[{name:'Casey',total:69,tieValid:true,tieMM:4200}]
 };
 if(scenario==='tie'){
  sample.three[1].tieMM=sample.three[0].tieMM;
  sample.nine=[];
 }
 yesterdaySample=true;yesterdayBoards={};
 for(const kind of types){
  const scores=scenario==='empty'?[]:sample[kind];
  const counts=[0,0,0,0,0],totals=new Map();
  for(const score of scores){
   if(kind==='ace')counts[aceBand(score)]++;
   else totals.set(score.total,(totals.get(score.total)??0)+1);
  }
  yesterdayBoards[kind]={leaders:scores,counts,total:scores.length,distribution:[...totals].map(([total,count])=>({total,count}))};
 }
 $('board-days').hidden=false;
}
function rankBoard(kind,rows){
 if(kind!=='ace')return rankedThree(rows);
 let rank=0,last;
 return rows.map((row,index)=>{
  if(!last||row.ace!==last.ace||row.mm!==last.mm)rank=index+1;
  last=row;
  return {...row,rank};
 });
}
function renderSummary(){
 const past=summaryPeriod==='yesterday',data=past?yesterdayBoards:boards;
 $('summary-yesterday').setAttribute('aria-pressed',String(past));
 $('summary-today').setAttribute('aria-pressed',String(!past));
 const source=$('winners-source');
 source.textContent=past?(yesterdaySample?'Sample results for this preview':loadingYesterday?'Loading yesterday’s results…':
     localOnly()?'Preview results saved on this browser':yesterdayBoards?'Shared results from yesterday':'Yesterday’s results unavailable'):
     localOnly()?'Preview results saved on this browser':'';
 source.hidden=!source.textContent;
 const rows=types.map(kind=>{
  const leaders=rankBoard(kind,data?.[kind]?.leaders??[]).filter(row=>row.rank===1);
  const [leader]=leaders;
  const row=document.createElement('div'),label=document.createElement('dt'),result=document.createElement('dd');
  label.textContent=kind==='ace'?'Hole-in-1':roundModes[kind].playLabel;
  const score=leader&&(kind==='ace'?nameOf(leader):scoreOf(leader.total,roundModes[kind].par));
  if(leader){
   leaders.forEach((entry,index)=>{
    if(index)result.append(document.createTextNode(' & '));
    result.append(playerLabel(entry));
   });
   result.append(document.createTextNode(' · '+score));
   result.dataset.key=JSON.stringify([score,...leaders.map(entry=>[entry.name,recordedPlayDevice(entry.device)])]);
  }else{
   result.textContent=past?(loadingYesterday&&!data?.[kind]?'Loading standings…':!data?.[kind]?'Results unavailable':'No scores yet'):emptyScore(kind);
   result.dataset.key=result.textContent;
  }
  row.append(label,result);
  return row;
 });
 const list=$('winners-list');
 list.setAttribute('aria-busy',String(past?loadingYesterday:types.some(waitingForScores)));
 const before=Array.from(list.children,row=>row.lastElementChild.dataset.key);
 if(rows.some((row,index)=>row.lastElementChild.dataset.key!==before[index]))list.replaceChildren(...rows);
}
function localRoundBoard(kind,date){
 const round=savedRound(kind,date);
 const attempts=Number(Boolean(round?.revision>0||round?.status==='completed'));
 if(!round?.name||round.status!=='completed')return {day:date,attempts,leaders:[],distribution:[],total:0};
 const total=totalScore(round);
 return {day:date,attempts,leaders:[{name:round.name,total,reactionId:round.id??'legacy-local',tieValid:round.tieValid,tieMM:round.tieMM,device:round.device}],distribution:[{total,count:1}],total:1};
}
function localBoards(date=day){
 const ace=read(aceKey(date))??read('irish-par-official:'+date),counts=[0,0,0,0,0];
 const aceRows=ace?.name&&ace.outcome==='in-play'?[ace]:[];for(const row of aceRows)counts[aceBand(row)]++;
 return {ace:{day:date,attempts:Number(Boolean(ace&&ace.status!=='in-progress')),leaders:aceRows.map(row=>({...row,reactionId:row.id??'legacy-local'})),counts,total:aceRows.length},
  ...Object.fromEntries(Object.keys(roundModes).map(kind=>[kind,localRoundBoard(kind,date)]))};
}
function personal(){
 const officialAce=read(aceKey(day)),legacyAce=read('irish-par-official:'+day);
 const ace=officialAce??legacyAce,count=streak(day);
 const aceHole=ace?(ace.hole??6):dailyAceHole(day);
 $('ace-lineup').textContent='Hole '+aceHole;
 const aceComplete=officialAce?officialAce.status==='completed':Boolean(legacyAce);
 const acePractice=$('practice-ace');
 acePractice.hidden=!aceComplete;
 $('warmup-ace').hidden=aceComplete;
 if(aceComplete)acePractice.href='./course/play.html?hole='+aceHole+'&practiceAce='+day+'&build='+buildId;
 else acePractice.removeAttribute('href');
 const pending=read('irish-par-ace-pending:'+day);
 const pendingSave=ace?.status==='in-progress'&&pending?.id===ace.id&&pending.revision===ace.revision;
 const playedToday=Boolean(legacyAce||ace?.status==='completed'||Object.keys(roundModes).some(kind=>savedRound(kind)?.status==='completed'));
 $('streak-count').textContent=count?count+'-day streak':'No streak yet';
 $('streak-status').textContent=playedToday?'Played today':count?'Play today to keep it':'Play today to start';
 $('streak').setAttribute('data-state',playedToday?'played':count?'at-risk':'new');
 $('ace-setup').textContent=aceComplete&&(!ace.setup||ace.legacy)?'Playing setup unavailable for this result':
     describeSetup(ace?.setup??dailyAceSetup(day,weather),ace?.build);
 $('ace-state').textContent=pendingSave?'Official shot awaiting save':ace?.status==='in-progress'?'Official shot ready · Resume today’s attempt':
     aceComplete?'Official result · '+(ace.outcome==='in-play'?nameOf(ace):ace.outcome==='water'?'Water':'Out of play'):'Not played today';
 $('play-ace').textContent=pendingSave?'Resume saving your shot':ace?.status==='in-progress'?'Resume official shot':ace?'Review today’s result':'Play 1';$('play-ace').href='./course/play.html?hole='+aceHole+'&ace='+day+'&build='+buildId;
 $('three-lineup').textContent='Holes '+lineup('three').join(' → ');
 for(const [kind,{par,playLabel}] of Object.entries(roundModes)){
  const round=savedRound(kind),setup=conditions(kind),complete=round?.status==='completed';
  $(kind+'-card-par').textContent='Par '+par;
  $('practice-'+kind).hidden=!complete;
  $('warmup-'+kind).hidden=complete||round?.revision>0;
  $(kind+'-setup').textContent=kind==='eighteen'&&!localOnly()&&!round&&!boards.eighteen?.setup?
      (sources.eighteen==='unavailable'?'Official playing conditions unavailable':'Waiting for official playing conditions…'):
      describeSetup(setup,round?.build);
  $(kind+'-state').textContent=complete?'Official result · '+scoreOf(totalScore(round),par):
      round?'Round in progress · Hole '+round.hole+' · '+totalScore(round)+' strokes':'Not played today';
  $('play-'+kind).textContent=complete?'Review today’s result':round?'Resume '+playLabel:playLabel;
 }
}
function render(){
 if(!localOnly()&&boards.eighteen?.setup?.weather?.day===day){
  $('today-conditions').hidden=false;
  $('conditions-summary').textContent=weatherSummary(boards.eighteen.setup.weather);
  $('conditions-source').textContent='Springhaven · National Weather Service forecast · Locked for today’s challenges';
 }else if(!localOnly()&&!waitingForScores('eighteen')){
  $('conditions-summary').textContent=sources.eighteen==='unavailable'?'Official playing conditions unavailable. The game will retry.':
   boards.eighteen?.setup?'Official setup loaded. Forecast unavailable.':'Official playing conditions unavailable.';
  $('conditions-source').textContent='';
 }
 renderAnnouncement();
 renderSummary();personal();for(const type of types){
  const board=boards[type],leader=board?.leaders?.[0];$(type+'-leader').replaceChildren(leader?playerLabel(leader):emptyScore(type));
  $(type+'-leader-detail').textContent=leader?(type==='ace'?nameOf(leader):scoreOf(leader.total,roundModes[type].par)+' · Hole '+tieHole(type)+': '+tieOf(leader)):'';
  $('tab-'+type).setAttribute('aria-pressed',String(selected===type));
 }
 const historical=boardPeriod==='yesterday',date=historical?yesterday:day;
 $('board-date').setAttribute('datetime',date);
 $('board-date').textContent=displayDate(date);
 $('board-yesterday').setAttribute('aria-pressed',String(historical));
 $('board-today').setAttribute('aria-pressed',String(!historical));
 const board=reactionsDemo?demoBoard(selected,date,historical):(historical?yesterdayBoards?.[selected]:boards[selected]),par=roundModes[selected]?.par;
 const closingHole=selected==='ace'?null:tieHole(selected,date);
 const pending=!reactionsDemo&&(historical?loadingYesterday&&!board:waitingForScores(selected));
 const unavailable=!reactionsDemo&&!historical&&sources[selected]==='unavailable'&&!board?.leaders?.length;
 $('board-source').textContent=reactionsDemo?'Sample standings · Reactions stay in this browser':pending?'':historical?(yesterdaySample?'Sample standings for this preview':loadingYesterday?'Loading yesterday’s standings…':
    !board?'Yesterday’s standings unavailable':localOnly()?'Local preview leaderboard · Saved on this browser':'Shared leaderboard · Yesterday’s official results'):sources[selected]==='shared'?'Shared leaderboard · Official first attempts':localOnly()?'Local preview leaderboard · Saved on this browser':sources[selected]==='stale'?'Showing last shared results · Refresh unavailable':unavailable?'Shared leaderboard unavailable':'Shared leaderboard unavailable · Showing this browser’s saved results';
 const posted=board?.total??0;
 if(Number.isInteger(board?.attempts)){
  const attempts=board.attempts;
  $('board-source').textContent+=' · '+attempts+(attempts===1?' attempt':' attempts')+' · '+posted+' posted';
 }
 $('tie-rule').hidden=selected==='ace';$('tie-rule').textContent='Lowest total score wins. Ties use the first tee shot on Hole '+closingHole+'. Closer wins. Penalty shots rank behind in-play shots. Exact ties share rank.';
 const rows=rankBoard(selected,board?.leaders??[]);
 const columns=selected==='ace'?['Rank','Player','Result']:['Rank','Player','Strokes','Hole '+closingHole+' tee shot'];
 const entries=rows.map(row=>({...row,
  key:reactionsUI?resultReactionKey({day:date,mode:selected,id:row.reactionId,demo:reactionsDemo}):null,
  results:selected==='ace'?[nameOf(row)]:[scoreOf(row.total,par),tieOf(row)]
 }));
 const hasReactions=entries.some(row=>row.key);
 const paintKey=JSON.stringify([date,selected,columns,entries.map(row=>[row.rank,row.name,row.device,row.results,row.key,row.reactionCount,previewReaction(row.key)])]);
 if(boardPainted!==paintKey){
  if(hasReactions)columns.push('React');
  reactionsUI?.close();
  renderLeaderboard($('board-head'),$('board-rows'),columns,entries.map(row=>({
   ...row,results:hasReactions?[...row.results,reactionsUI.control({key:row.key,name:row.name,counts:row.reactionCount})]:row.results
  })));
  $('board-rows').closest('table').classList.toggle('reaction-board',hasReactions);
  boardPainted=paintKey;
 }
 $('board-empty').textContent=historical?(board?'No scores were posted yesterday.':loadingYesterday?'Loading standings…':'Standings unavailable for this challenge.'):pending?'Loading standings…':unavailable?'Standings unavailable for this challenge.':'No scores yet. Be the first on today’s leaderboard.';
 $('board-empty').hidden=rows.length>0;
 $('board-count').textContent=pending||unavailable?'':(board?.total??0)+((board?.total??0)===1?' player':' players')+' · Posted results';
 $('distribution').hidden=pending||unavailable;
 const bands=selected==='ace'?['Ace','Inside 3 ft','3–under 10 ft','10–under 25 ft','25 ft or more']:['Under par','Even par','+1 to +3','+4 to +6','+7 or more'];
 const counts=selected==='ace'?(board?.counts??[0,0,0,0,0]):[0,0,0,0,0];
 if(selected!=='ace')for(const row of board?.distribution??[])counts[row.total<par?0:row.total===par?1:row.total<=par+3?2:row.total<=par+6?3:4]+=row.count;
 $('distribution').replaceChildren(...bands.map((label,index)=>{const row=document.createElement('div'),name=document.createElement('span'),meter=document.createElement('meter'),count=document.createElement('span');name.textContent=label;meter.max=Math.max(1,board?.total??0);meter.value=counts[index];meter.setAttribute('aria-label',label+': '+counts[index]);count.textContent=counts[index];row.append(name,meter,count);return row;}));
}
async function loadYesterday(){
 if(yesterdaySample||loadingYesterday)return;
 if(localOnly()){yesterdayBoards=localBoards(yesterday);render();return;}
 const missing=types.filter(kind=>!yesterdayBoards?.[kind]);
 if(!missing.length)return;
 loadingYesterday=true;
 render();
 const results=await Promise.allSettled(missing.map(kind=>fetchDailyBoard(kind,yesterday)));
 const available=results.flatMap((result,index)=>result.status==='fulfilled'?[[missing[index],result.value]]:[]);
 if(available.length)yesterdayBoards={...yesterdayBoards,...Object.fromEntries(available)};
 loadingYesterday=false;
 render();
}
async function refresh(){
 loadConditions();
 const local=localBoards();
 if(localOnly()){boards=local;render();return;}
 for(const type of types)if(!['shared','stale'].includes(sources[type]))boards[type]=local[type];
 render();
 if(refreshing)return;
 refreshing=true;
 try{
  await Promise.allSettled(types.map(async type=>{
   try{
    boards[type]=await fetchDailyBoard(type);sources[type]='shared';
   }catch{
    sources[type]=['shared','stale'].includes(sources[type])?'stale':'unavailable';
   }
  }));
 }finally{refreshing=false;render();}
}
let loadingWeather=false,weatherLoaded=false;
async function loadConditions(){
 if(!location.hostname.endsWith('.github.io')||loadingWeather||weatherLoaded)return;
 loadingWeather=true;
 $('today-conditions').hidden=false;
 $('conditions-summary').textContent='Loading Springhaven forecast…';
 try{
  weather=await challengeWeather(day);
  weatherLoaded=true;
  $('conditions-summary').textContent=weather?weatherSummary(weather):'Generated game conditions for today';
  $('conditions-source').textContent=weather?'Springhaven · National Weather Service 10 a.m. Eastern forecast · Locked for today’s challenges':'Springhaven · Daily forecast unavailable';
 }catch{
  $('conditions-summary').textContent='Springhaven forecast could not load. The game will retry.';
 }
 finally{loadingWeather=false;personal();}
}
async function playChallenge(kind,button,status){
 if(dayKey()!==day){location.reload();return;}
 if(kind==='ace'){location.href=$('play-ace').href;return;}
 button.disabled=true;
 try{location.href=officialURL(await startOfficial(kind));}
 catch(error){status.textContent=error.message;}finally{button.disabled=false;}
}
if(invitation&&invitation.day<=day){
 const {name,result}=describeChallenge(invitation),today=invitation.day===day;
 $('friend-title').textContent=name;
 $('friend-score').textContent=result;
 $('friend-prompt').textContent=today?'Can you beat it?':'This challenge has ended. Play today’s edition.';
 $('friend-status').textContent=today?'Today’s challenge ends at midnight Eastern.':'';
 const play=$('play-friend');
 play.onclick=()=>playChallenge(invitation.kind,play,$('friend-status'));
 $('friend-challenge').hidden=false;
}
function selectBoardDay(period){
 boardPeriod=period;
 if(period==='yesterday')loadYesterday();
 render();
}
for(const period of ['today','yesterday']){
 $('summary-'+period).onclick=()=>{
  summaryPeriod=period;
  if(period==='yesterday')loadYesterday();
  renderSummary();
 };
 $('board-'+period).onclick=()=>selectBoardDay(period);
}
$('jump-standings').onclick=()=>{
 selectBoardDay(summaryPeriod);
 $('leaderboards-title').focus({preventScroll:true});
};
for(const type of types)$('tab-'+type).onclick=()=>{selected=type;render();};
for(const kind of Object.keys(roundModes)){
 const button=$('play-'+kind);
 button.onclick=()=>playChallenge(kind,button,$('home-status'));
 $('practice-'+kind).onclick=()=>{
  if(dayKey()!==day||savedRound(kind)?.status!=='completed')return;
  const id=String(Date.now()),setup=conditions(kind),holes=lineup(kind);
  const series={...newSeries(id,setup,holes),practiceDay:day};
  try{
   sessionStorage.setItem('irish-par-series-'+id,JSON.stringify(series));
   location.href='./course/play.html?'+new URLSearchParams({hole:holes[0],series:id,...setup,build:buildId});
  }catch{$('home-status').textContent='Allow browser storage to start a practice round.';}
 };
}
const guide=$('guide'),replayGuide=$('replay-guide'),reduceGuideMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
guide.hidden=Boolean(read('irish-par-hub-guide'));
let guidePlayed=false,guideObserver;
function playGuide(){
 if(guide.hidden||reduceGuideMotion?.matches)return;
 guidePlayed=true;
 guideObserver?.disconnect();
 guide.classList.remove('is-playing');
 void guide.offsetWidth;
 guide.classList.add('is-playing');
}
function updateGuideMotion(){
 if(!replayGuide)return;
 replayGuide.hidden=Boolean(reduceGuideMotion?.matches);
 if(replayGuide.hidden)guide.classList.remove('is-playing');
}
updateGuideMotion();
reduceGuideMotion?.addEventListener?.('change',updateGuideMotion);
if(replayGuide&&typeof IntersectionObserver==='function'){
 guideObserver=new IntersectionObserver(entries=>{
  if(!guidePlayed&&entries.some(entry=>entry.isIntersecting&&entry.intersectionRatio>=.6))playGuide();
 },{threshold:.6});
 guideObserver.observe(guide.querySelector('.guide-steps'));
}
if(replayGuide)replayGuide.onclick=playGuide;
$('dismiss-guide').onclick=()=>{
 try{localStorage.setItem('irish-par-hub-guide','true');}catch{}
 guide.classList.remove('is-playing');
 guide.hidden=true;
 $('play-ace').focus({preventScroll:true});
};
$('how-play').onclick=()=>{
 guide.hidden=false;
 $('guide-title').focus({preventScroll:true});
 guide.scrollIntoView({block:'center'});
};
window.addEventListener('focus',()=>{if(dayKey()!==day)location.reload();else refresh();});window.addEventListener('storage',refresh);
window.addEventListener('pageshow',event=>{if(event.persisted){if(dayKey()!==day)location.reload();else refresh();}});
loadPreviewWinners();
$('board-days').hidden=false;
refresh();
void import('./whats-new.mjs?v=3').then(({mountWhatsNew})=>{
 showAnnouncement=mountWhatsNew($('whats-new'),{
  readDismissed:read,writeDismissed:write,onDismiss:()=>$('summary-today').focus({preventScroll:true})
 });
 renderAnnouncement();
}).catch(()=>{/* Optional publishing must not interrupt Daily Challenge. */});

setInterval(()=>{if(document.hidden)return;if(dayKey()!==day)location.reload();else refresh();},30000);

window.addEventListener('beforeinstallprompt',event=>event.preventDefault());

const installDismissalKey='irish-par-home-install-dismissed';
const standalone=window.matchMedia?.('(display-mode: standalone)');
let installDismissed=read(installDismissalKey)===true;
const updateInstallButton=()=>{
 $('home-cta').hidden=Boolean(installDismissed||standalone?.matches||globalThis.navigator?.standalone);
};
updateInstallButton();
standalone?.addEventListener('change',updateInstallButton);
$('home-install').onclick=()=>$('install-help').showModal();
$('dismiss-home-install').onclick=()=>{
 installDismissed=true;
 try{write(installDismissalKey,true);}catch{/* Still dismiss this visit if storage is unavailable. */}
 updateInstallButton();
 $('play-ace').focus({preventScroll:true});
};
