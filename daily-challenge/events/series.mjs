import {isRehearsal,isSharedEvents,organizer,page,publicEvent,distance,resultLabel,personalBestLabel,importSeriesLink,playerFor,activityPlayer,activityPlayState,shotURL,seriesPage,resetUnlockRehearsal} from './client.mjs?v=51-shared-events';
import {tipmasSeriesId,tipmasWeatherSeriesId,tipmasUnlockSeriesId,tipmasTotal,unlockStorageKey,unlockRehearsalTime} from './tipmas-pilot.mjs?v=49-tipmas-unlock';
import {tipmasWeatherReadout} from './tipmas-weather.mjs?v=46-tipmas-green';
import {tipmasDayId as dayId,tipmasEventURL,tipmasBoardURL} from './tipmas-board-route.mjs?v=53-tipmas-navigation';
import {closestResult,renderLeaderboard} from '../ui/leaderboard.mjs?v=16-board';
import {landingPreview} from './landing-preview.mjs?v=10-cover';
import {coverArt,catalogArt,showArt} from './event-art.mjs?v=46-tipmas-green';
import {sampleSeriesId} from './series-model.mjs?v=10-cover';
import {attemptsCopy,eventTime} from './guest-copy.mjs?v=10-cover';
import {ordinaryEventPresentation} from './ordinary-event-presentation.mjs?v=1';
import {mountOrdinaryEventHeader} from './ordinary-event-header.mjs?v=1';
const el=id=>document.getElementById(id);
const params=new URLSearchParams(location.search),id=params.get('series')??sampleSeriesId;
let renderVersion=0,dayNavKey="",shownDayKey="";
// Keep the homepage preview at the pre-launch state without touching rehearsal scores.
const launchPreview=id==='ser-'+'2912'.padStart(36,'0');
const launchSeries=launchPreview?{
 id,pilot:true,status:'upcoming',opens:unlockRehearsalTime(1),closes:unlockRehearsalTime(tipmasTotal+1),zone:'America/New_York',
 activities:Array.from({length:tipmasTotal},(_,i)=>({dayNumber:i+1,opens:unlockRehearsalTime(i+1),status:'upcoming'}))
}:null;
const design=landingPreview('series');
const statusLabels={upcoming:'Locked',ready:'Ready to unlock',live:'Open',closed:'Final'};
const text=(tag,value,cls)=>{const node=document.createElement(tag);node.textContent=value;if(cls)node.className=cls;return node;};
function link(label,url,classes){const a=text('a',label,classes);a.href=url;return a;}
async function rehearsalAction(work,button,disabled=()=>false){
 button.disabled=true;
 const status=el('unlock-message');
 status.hidden=true;
 try{await work();}
 catch(err){status.textContent=err.message;status.hidden=false;}
 finally{button.disabled=disabled();}
}
function openDay(day,button,{featured=false}={}){
 return rehearsalAction(async()=>{
  await organizer('series-unlock',{id,day});
  await render();
  const card=el(dayId(day));
  card?.classList.add('just-unwrapped');
  if(featured)el('featured-action').focus({preventScroll:true});
  else{
   card?.querySelector('h3')?.focus({preventScroll:true});
   card?.scrollIntoView({block:'nearest'});
  }
 },button);
}
function showBoardNavigation(series,overall,returnDay){
 el('tournament-back').href=tipmasEventURL(series.id,returnDay);
 for(const [target,view,current] of [['leaderboard-overall','tournament',overall],['leaderboard-by-day','board',!overall]]){
  const a=el(target);
  a.href=tipmasBoardURL(series.id,{view,returnDay});
  if(current)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 }
 el('masthead').textContent='TIPmas Leaderboard';
 document.title='TIPmas Leaderboard · The Irish Par';
}
async function renderDayBoard(series,day,archive,returnDay,version){
 const released=series.activities.filter(a=>a.id&&['live','closed'].includes(a.status)).sort((a,b)=>a.dayNumber-b.dayNumber);
 const selected=released.find(a=>a.dayNumber===day),nav=el('event-board-days');
 const navKey=JSON.stringify([day,returnDay,released.map(a=>[a.dayNumber,a.activityName])]);
 el('all-days').href=tipmasBoardURL(series.id,{returnDay});
 if(navKey!==dayNavKey){
  const tabs=released.map(a=>{
   const tab=link('Day '+a.dayNumber,tipmasBoardURL(series.id,{day:a.dayNumber,returnDay}));
   tab.setAttribute('aria-label',tab.textContent+' · '+a.activityName);
   tab.dataset.boardLink='';
   if(a===selected)tab.setAttribute('aria-current','page');
   return tab;
  });
  nav.replaceChildren(...tabs);
  nav.hidden=!tabs.length;
  const current=nav.querySelector('[aria-current="page"]');
  if(current)nav.scrollLeft=current.offsetLeft-(nav.clientWidth-current.clientWidth)/2;
  dayNavKey=navKey;
 }
 const heading=el('board-title'),stats=el('stats'),pinNav=el('pin-board-nav'),panel=el('day-board-panel'),message=el('day-board-message');
 const key=JSON.stringify([selected?.id,day,archive]);
 if(key!==shownDayKey){
  heading.textContent='Day '+day;
  stats.hidden=true;pinNav.hidden=true;panel.hidden=true;message.hidden=true;
  shownDayKey=key;
 }
 if(!selected){
  message.textContent=series.activities.some(a=>a.dayNumber===day)?
   'This day is still wrapped. Go back to TIPmas to see when you can unlock it.':'This TIPmas day is not available.';
  message.hidden=false;
  return;
 }
 try{
  const board=await publicEvent(selected.id,archive);
  if(version!==renderVersion)return;
  const challenge=board.challenges[0],archived=board.viewingArchivedPin;
  const first=board.scoringFormat==='first-shot'&&!archived;
  heading.textContent=selected.activityName;
  stats.textContent=[...(challenge.pinLabel?[archived?'Archived · '+(challenge.archivedPinLabel??'Center pin'):challenge.pinLabel]:[]),
   first?'First tee shot per player':'Best shot per player',board.attempts+(board.attempts===1?' attempt':' attempts'),
   'Saved in this browser',...(board.weatherPreview?['Weather rehearsal']:[])].join(' · ');
  stats.hidden=false;
  pinNav.hidden=!(board.archivedAttempts||archived);
  const pinLink=el('pin-board-link');
  pinLink.href=tipmasBoardURL(series.id,{day,returnDay,pin:archived?null:'archived'});
  pinLink.textContent=archived?'Back to the Sunday pin standings':challenge.archivedPinLabel?'View archived scores':'View archived center-pin scores';
  panel.classList.toggle('tipmas-first-board',first);
  renderLeaderboard(panel.querySelector('thead'),panel.querySelector('tbody'),
   ['Rank','Player',...(first?['Tournament Shot','Personal Best']:['Result'])],
   board.leaders.map(row=>({...row,results:[row.penalty?resultLabel(row):closestResult(row),...(first?[personalBestLabel(row)]:[])]})));
  panel.hidden=false;
  message.textContent='No ranked shots yet.';
  message.hidden=board.leaders.length>0;
 }catch(err){
  if(version!==renderVersion)return;
  heading.textContent='Day '+day;
  stats.hidden=true;pinNav.hidden=true;panel.hidden=true;
  message.textContent=err.message;message.hidden=false;
 }
}
async function renderTournament(series,showOverall,showCatchUp,version){
 const {overall,inProgress,mine,total,required,final,holesWithoutDistance}=launchPreview?
  {overall:[],inProgress:[],mine:{played:0,scored:0},total:tipmasTotal,required:0,final:false,holesWithoutDistance:0}:
  await organizer('series-tournament',{id:series.id,player:playerFor(series.id)});
 if(version!==renderVersion)return;
 el('tournament-ranked-title').textContent=final?'Final standings':'Provisional standings';
 el('tournament-progress-title').textContent=final?'Did not qualify':'In progress';
 el('tournament-progress-note').textContent=final?'Final rank requires an official tee shot on all '+total+' holes.':
  'Rank requires an official tee shot on every released hole. Averages below cover only the holes each player has posted.';
 const unmeasured=el('tournament-unmeasured');
 unmeasured.hidden=!holesWithoutDistance;
 unmeasured.textContent=holesWithoutDistance===1?'One hole has no valid official shots and is left out of everyone’s average.':
  holesWithoutDistance+' holes have no valid official shots and are left out of everyone’s average.';
 const leaders=overall.filter(row=>row.rank===1);
 const lead=el('tournament-leader');
 lead.hidden=!leaders.length;
 if(leaders.length){
  const label=final?(leaders.length===1?'TIPmas Champion':'TIPmas Co-champions'):
    leaders.length===1?'Overall leader':'Tied for the lead';
  const {aces,averageMm}=leaders[0];
  lead.textContent=label+' · '+leaders.map(p=>p.name).join(', ')+' · '+aces+(aces===1?' ace':' aces')+
   (averageMm===null?'':' · '+distance(averageMm)+' average');
 }
 el('tournament-progress').hidden=launchPreview;
 el('tournament-progress').textContent=launchPreview?'':'My TIPmas progress · '+mine.played+' of '+total+' played · '+mine.scored+' of '+total+' scored';
 const next=showCatchUp&&series.status==='live'&&series.activities.find(a=>['live','ready'].includes(a.status)&&mine.stillToScore.includes(a.dayNumber));
 const nextLink=el('tournament-next');
 nextLink.hidden=!next;
 if(next){
  nextLink.href=next.status==='ready'?tipmasEventURL(series.id,next.dayNumber):page(next.id,{series:series.id});
  nextLink.textContent=next.status==='ready'?'Go to Day '+next.dayNumber+' to unlock it':'Play Day '+next.dayNumber+' · '+next.activityName;
 }
 const empty=el('tournament-empty');
 empty.textContent=overall.length?'':final?'No players posted an official tee shot on all '+total+' holes.':
  required?'No provisional ranks yet. Post your first tee shot on every '+(series.unlockPreview?'released':'unlocked')+' hole to qualify.':'Provisional standings begin when the first hole opens.';
 empty.hidden=Boolean(overall.length);
 if(!showOverall)return;
 const columns=['Rank','Player','Played','Aces','Tournament Avg.'];
 for(const [target,rows] of [['tournament-ranked',overall],['tournament-in-progress',inProgress]]){
  const panel=el(target);
  panel.hidden=!rows.length;
  renderLeaderboard(panel.querySelector('thead'),panel.querySelector('tbody'),columns,rows.map(r=>{
   const played=text('span',r.played+'/'+total);
   if(r.misses)played.append(text('small',r.misses+(r.misses===1?' miss':' misses'),'tournament-scored'));
   if(r.scored!==r.played)played.append(text('small',r.scored+' scored','tournament-scored'));
   return {...r,rank:r.rank??'—',results:[played,r.aces,distance(r.averageMm)]};
  }));
 }
}
async function render(){
 const version=++renderVersion,query=new URLSearchParams(location.search),view=query.get('view'),boardOnly=view==='board';
 const day=Number(query.get('day')),archive=['center','archived'].includes(query.get('pin'));
 try{
  const series=launchSeries??design??await organizer('series-view',{id,...(boardOnly?{player:playerFor(id)}:{})});
  if(version!==renderVersion)return;
  const overall=Boolean(series.pilot&&view==='tournament'),unlock=Boolean(series.unlockPreview);
  const standings=Boolean(series.pilot&&(overall||boardOnly));
  const onlyActivities=boardOnly&&!standings;
  const dayDetails=standings&&boardOnly&&Number.isSafeInteger(day)&&day>0;
  const returnNumber=Number(query.get('returnDay'));
  const returnDay=series.activities.find(a=>a.dayNumber===returnNumber)?.dayNumber;
  el('unlock-controls').hidden=!unlock;
  if(unlock){
   el('unlock-clock').textContent='Simulated Day '+series.rehearsalDay+' of '+series.totalActivities+' · Advances only this rehearsal.';
   el('unlock-advance').dataset.lastDay=String(series.rehearsalDay>=series.totalActivities);
   el('unlock-advance').disabled=el('unlock-advance').dataset.lastDay==='true';
  }
  el('jump-to-today').hidden=!(unlock&&boardOnly&&!dayDetails&&series.rehearsalDay>2);
  if(!el('jump-to-today').hidden)el('jump-to-today').href='#'+dayId(series.rehearsalDay);
  document.body.classList.toggle('tipmas-series',Boolean(series.pilot));
  document.body.classList.toggle('tipdaily-standard-event',!launchPreview&&ordinaryEventPresentation(series));
  mountOrdinaryEventHeader();
  el('series-hero').hidden=standings;
  el('tournament-card').hidden=!standings;
  el('tournament-view').hidden=!overall;
  el('activities').hidden=overall||dayDetails;
  el('day-board').hidden=!dayDetails;
  el('tournament-preview-note').hidden=launchPreview||!standings;
  document.querySelector('.event-footer').hidden=onlyActivities;
  if(standings){
   showBoardNavigation(series,overall,returnDay);
   el('tournament-preview-note').textContent=(unlock?'Unlock Rehearsal':series.weatherPreview?'Weather rehearsal':'Calm rehearsal')+' · Results are saved in this browser.';
   try{await renderTournament(series,overall,!dayDetails,version);}
   catch(err){
    if(version!==renderVersion)return;
    const status=el(overall?'tournament-empty':'tournament-progress');
    status.textContent=err.message;
    status.hidden=false;
   }
   if(version!==renderVersion||overall)return;
   if(dayDetails){await renderDayBoard(series,day,archive,returnDay,version);return;}
  }else if(onlyActivities)el('masthead').textContent='Clubhouse Leaderboard';
  el('series-title').textContent=series.pilot?'12 Days of TIPmas':series.publicTitle??series.name;
  el('series-state').textContent={upcoming:'COMING SOON',live:'OPEN FOR PLAY',closed:'FINAL RESULTS'}[series.status];
  const live=series.status==='live',closed=series.status==='closed';
  el('series-intro').textContent=boardOnly?'Your first tee shot sets your rank. Personal Best includes retries and does not affect rank.':
   series.pilot?'Twelve iconic par 3s. A new hole unlocks each day.':closed?'This event has ended. See the final results for each hole below.':
   'Play virtual par 3s right on your phone. Enter your name, take your tee shots, and see how close you get to the pin. Holes unlock on a schedule and stay playable until the event closes.';
  el('series-rules').hidden=boardOnly||!series.pilot;
  el('series-welcome').textContent=series.welcome??'';
  el('series-welcome').hidden=boardOnly||closed||!series.welcome;
  el('series-credit').hidden=launchPreview||boardOnly;
  const cover=el('series-cover');
  if(series.pilot&&!boardOnly){
   const crest=el('tipmas-crest');
   crest.querySelector('img').src=new URL('./images/tipmas-crest.webp',import.meta.url).href;
   crest.hidden=false;
  }
  cover.classList.toggle('event-banner',boardOnly||live||closed);
  showArt(cover,series.pilot?null:coverArt(series.cover));
  const open=series.activities.filter(a=>a.status==='live');
  const today=unlock?series.activities.find(a=>a.dayNumber===series.rehearsalDay):null;
  let days=[];
  if(series.pilot&&!boardOnly&&!launchPreview){
   const {completed,total,days:playedDays}=await organizer('series-progress',{id,player:playerFor(id)});
   if(version!==renderVersion)return;
   days=playedDays;
   el('tipmas-progress').textContent='My TIPmas progress · '+completed+' of '+total;
   el('tipmas-progress').hidden=false;
  }
  const openingDate=launchPreview?new Intl.DateTimeFormat('en-US',{timeZone:series.zone,month:'long',day:'numeric'}).format(series.opens):'';
  el('window').textContent=launchPreview?'First hole unlocks '+openingDate+' at midnight Eastern':
   series.pilot?(unlock?'Unlock Rehearsal':series.weatherPreview?'Weather rehearsal':'Calm rehearsal')+' · '+open.length+' holes open':
   series.status==='upcoming'?'First hole opens '+eventTime(series.opens,series.zone):
   closed?'Event closed '+eventTime(series.closes,series.zone):'Play until '+eventTime(series.closes,series.zone);
  const players=new Map();
  if(!boardOnly&&!design&&!launchPreview){
   const loaded=await Promise.allSettled(open.map(async a=>activityPlayer(a.id)));
   if(version!==renderVersion)return;
   open.forEach((a,i)=>{if(loaded[i].status==='fulfilled')players.set(a.id,loaded[i].value);});
  }
  const playStates=new Map(open.map(a=>[a.id,activityPlayState(a.id,players.get(a.id))]));
  const playable=open.filter(a=>playStates.get(a.id));
  // An all-open rehearsal follows the next unfinished hole. Use the
  // latest released activity if there is a staggered release.
  const allOpenPreview=series.pilot&&!unlock&&series.activities.every(a=>a.opens===series.opens);
  const suggested=unlock?playable.find(a=>a.dayNumber===today?.dayNumber):
   allOpenPreview?(playable.find(a=>!days.includes(a.dayNumber))??playable.at(-1)):playable.at(-1);
  const latest=today?.dayNumber??suggested?.dayNumber;
  const featured=el('featured-action'),featuredUnlock=el('featured-unlock'),note=el('featured-note'),tournament=el('tournament-action');
  tournament.hidden=!series.pilot||boardOnly||Boolean(design);
  if(!tournament.hidden)tournament.href=tipmasBoardURL(series.id,{view:'tournament'});
  el('series-note').hidden=launchPreview;
  if(series.pilot&&!launchPreview){
   const modeNote=unlock?'This rehearsal has its own scores. Reset wraps the holes again and clears only these scores.':
    series.weatherPreview?'Weather scores stay in this browser, separate from calm and Springhaven scores.':'Pages rehearsal · No scores go to Springhaven.';
   el('series-note').replaceChildren(modeNote,' ',link(unlock?'Back to weather rehearsal':series.weatherPreview?'Open calm rehearsal':'Try weather rehearsal',
    seriesPage(unlock||!series.weatherPreview?tipmasWeatherSeriesId:tipmasSeriesId),''));
   if(!unlock)el('series-note').append(' · ',link('Open Unlock Rehearsal',seriesPage(tipmasUnlockSeriesId),''));
  }
  const readyToday=!boardOnly&&today?.status==='ready';
  featured.hidden=boardOnly||readyToday||(!closed&&!open.length);
  featuredUnlock.hidden=!readyToday;
  note.hidden=boardOnly||!live||!suggested;
  if(readyToday){
   featuredUnlock.textContent='Unlock Day '+today.dayNumber;
   featuredUnlock.onclick=()=>openDay(today.dayNumber,featuredUnlock,{featured:true});
  }else if(!boardOnly&&suggested){
   if(design){featured.removeAttribute('href');featured.setAttribute('aria-disabled','true');}
   else featured.href=page(suggested.id,{series:id});
   const action=playStates.get(suggested.id);
   featured.textContent=action.kind==='resume'?'Resume Day '+suggested.dayNumber:
    'Play Day '+suggested.dayNumber+(action.kind==='again'?' again':'');
   const featuredNote=unlock?suggested.activityName:
    series.pilot?(open.every(a=>days.includes(a.dayNumber))?'All preview holes complete. Play any of them again.':
     (days.length?'Continue with Day ':'Start with Day ')+suggested.dayNumber+'.'):
     'Start with '+(suggested.holeLabel||'Hole '+suggested.hole)+'. '+attemptsCopy(suggested.maxAttempts)+'.';
   if(note.textContent!==featuredNote)note.textContent=featuredNote;
  }else if(!boardOnly&&(closed||open.length)){
   featured.href='#activities';featured.textContent=closed?'View final results':'View leaderboards';
  }
  const displayDays=[...series.activities].sort((a,b)=>a.dayNumber-b.dayNumber);
  el('activities').replaceChildren(...displayDays.map(a=>{
   const locked=a.status==='upcoming',wrapped=locked||a.status==='ready';
   const card=document.createElement('article');card.className='card activity-card'+(latest===a.dayNumber?' activity-latest':'')+
    (wrapped?' wrapped-activity':'')+(locked?' activity-locked':'');
   if(series.pilot)card.id=dayId(a.dayNumber);
   const header=document.createElement('div');header.className='card-head';
   const qualifier=days.includes(a.dayNumber)?' · Complete':unlock&&latest===a.dayNumber?' · Today':
    !series.pilot&&latest===a.dayNumber?' · Latest unlock':'';
   header.append(text('p','Day '+a.dayNumber+qualifier,'eyebrow'),text('span',statusLabels[a.status],'tag '+(['live','ready'].includes(a.status)?'visible-tag':'neutral')));
   card.append(header);
   if(wrapped){
    const heading=text('h3',a.status==='ready'?'Your hole is ready':'Hole reveal coming soon');
    card.append(heading);
    if(locked)card.append(text('p','Unlocks '+eventTime(a.opens,series.zone),'subtle'));
    else{
     const actions=text('div','','actions activity-actions');
     const button=text('button','Unlock Day '+a.dayNumber,'button primary action');
     button.type='button';
     button.onclick=()=>openDay(a.dayNumber,button);
     actions.append(button);card.append(actions);
    }
    return card;
   }
   const holeLabel=a.holeLabel||'Hole '+a.hole;
   const info=[...(a.activityName===holeLabel?[]:[holeLabel]),'Par 3',...(a.pinLabel?[a.pinLabel]:[]),a.maxAttempts===null?'Unlimited attempts':a.maxAttempts+' attempts per player'];
   const heading=text('h3',a.activityName);
   if(unlock)heading.tabIndex=-1;
   card.append(heading,text('p',info.join(' · '),'subtle'));
   if(!boardOnly&&series.weatherPreview&&a.setup){
    const {sky,wind,turf}=tipmasWeatherReadout(a.setup);
    card.append(text('p',[sky,wind,turf].join(' · '),'subtle pilot-conditions'));
   }
   const personal=players.get(a.id);
   if(!boardOnly&&series.scoringFormat==='first-shot'&&personal?.tournamentShot){
    const scores=text('div','','tipmas-shot-summary');
    scores.append(text('p','Tournament shot · '+resultLabel(personal.tournamentShot)),
     text('p','Personal best · '+resultLabel(personal.best)));
    card.append(scores);
   }
   if(boardOnly&&a.top?.length){
    const table=document.createElement('table');
    table.setAttribute('aria-label','Day '+a.dayNumber+' top standings');
    renderLeaderboard(table.createTHead(),table.createTBody(),['Rank','Player',...(series.scoringFormat==='first-shot'?['Tournament Shot','Personal Best']:['Best shot'])],
     a.top.map(r=>({...r,results:[r.penalty?resultLabel(r):r.ace?'ACE':distance(r.mm),...(series.scoringFormat==='first-shot'?[personalBestLabel(r)]:[])]})));
    card.append(table);
    if(a.myStanding&&!a.myStanding.shown)card.append(text('p','Your rank · #'+a.myStanding.rank,'subtle'));
   }else card.append(text('p',a.leader?'Leader · '+a.leader.name+' · '+(a.leader.penalty?resultLabel(a.leader):a.leader.ace?'ACE':distance(a.leader.mm)):a.attempts?'No qualifying shots yet.':'No shots yet.','subtle'));
   const actions=document.createElement('div');actions.className='actions activity-actions';
   const play=playStates.get(a.id);
   if(a.status==='live'&&!boardOnly&&!design&&play){
    // Keep play on the card even if this day is also featured above.
    const href=players.get(a.id)?.name?shotURL(a.id,play.params):page(a.id,{series:id});
    const button=link(play.text,href,'button primary action');
    button.setAttribute('aria-label',play.kind==='resume'?'Resume Day '+a.dayNumber:
     'Play Day '+a.dayNumber+(play.kind==='again'?' again':''));
    actions.append(button);
   }
   if(!design){
    const final=a.status==='closed',button=link(final?'Results':'Leaderboard',
     series.pilot?tipmasBoardURL(series.id,{day:a.dayNumber,returnDay:boardOnly?returnDay:a.dayNumber}):
      page(a.id,{view:'board',series:id,...(boardOnly?{from:'clubhouse'}:{})}),'button secondary action');
    if(boardOnly&&series.pilot)button.dataset.boardLink='';
    button.setAttribute('aria-label','Day '+a.dayNumber+(final?' results':' leaderboard'));
    actions.append(button);
   }
   if(actions.childElementCount)card.append(actions);
   if(!boardOnly&&catalogArt({id:a.holeId})){
    const art=text('figure','','event-art activity-art');showArt(art,catalogArt({id:a.holeId}));card.append(art);
   }
   return card;
  }));
 }catch(err){
  if(version!==renderVersion)return;
  el('series-note').textContent=err.message;el('featured-action').hidden=true;el('featured-unlock').hidden=true;el('tournament-action').hidden=true;el('featured-note').hidden=true;
 }
}
document.querySelector('main').addEventListener('click',async e=>{
 const tab=e.target.closest('#series-board-nav a[href],a[data-board-link][href]');
 if(!tab||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 e.preventDefault();
 if(tab.href===location.href)return;
 history.pushState(null,'',tab.href);
 const fromList=Boolean(tab.closest('#activities'));
 const fromDay=Boolean(tab.closest('#day-board'));
 await render();
 if(fromList){
  el('board-title').focus({preventScroll:true});
  el('tournament-card').scrollIntoView({block:'start'});
 }else if(fromDay&&!tab.isConnected){
  el('event-board-days').querySelector('[aria-current="page"]')?.focus({preventScroll:true});
 }else if(fromDay&&el('day-board').hidden)el('leaderboard-by-day').focus({preventScroll:true});
});
window.addEventListener('popstate',()=>{if(launchPreview||(isRehearsal&&!design))render();});
if(launchPreview){
 document.title='12 Days of TIPmas · The Irish Par';
 document.querySelector('.preview-badge').lastChild.textContent=' Pre-launch preview';
 const rehearsalLink=el('launch-rehearsal');
 rehearsalLink.href=seriesPage(tipmasWeatherSeriesId);
 rehearsalLink.hidden=false;
 await render();
}else if(design){
 el('series-note').textContent='Design preview only. No play or scores.';
 await render();
}else if(isRehearsal){
 await importSeriesLink(id);
 await render();
 if(location.hash.startsWith('#tipmas-day-'))document.getElementById(location.hash.slice(1))?.scrollIntoView();
 if(id===tipmasUnlockSeriesId){
  el('unlock-advance').onclick=()=>rehearsalAction(async()=>{
   await organizer('series-rehearsal-advance',{id});await render();
  },el('unlock-advance'),()=>el('unlock-advance').dataset.lastDay==='true');
  el('unlock-reset').onclick=()=>rehearsalAction(async()=>{await resetUnlockRehearsal();await render();},el('unlock-reset'));
 }
 window.addEventListener('storage',e=>{if(e.key===(id===tipmasUnlockSeriesId?unlockStorageKey:'tip-events-pages-rehearsal:v1'))render();});
 setInterval(render,15000);
}else if(isSharedEvents){
 el('series-note').textContent='Event results are shared across devices.';
 await render();
 setInterval(()=>{if(!document.hidden)render();},15000);
 window.addEventListener('focus',render);
}else el('series-note').textContent='Multi-activity events are currently available in the Pages rehearsal.';
