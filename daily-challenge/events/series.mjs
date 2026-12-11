import {isRehearsal,organizer,page,distance,resultLabel,personalBestLabel,importSeriesLink,playerFor,activityPlayer,activityPlayState,shotURL,seriesPage} from './client.mjs?v=48-tipmas-standings';
import {tipmasSeriesId,tipmasWeatherSeriesId} from './tipmas-pilot.mjs?v=46-tipmas-green';
import {tipmasWeatherReadout} from './tipmas-weather.mjs?v=46-tipmas-green';
import {renderLeaderboard} from '../ui/leaderboard.mjs?v=16-board';
import {landingPreview} from './landing-preview.mjs?v=10-cover';
import {coverArt,catalogArt,showArt} from './event-art.mjs?v=46-tipmas-green';
import {sampleSeriesId} from './series-model.mjs?v=10-cover';
import {attemptsCopy,eventTime} from './guest-copy.mjs?v=10-cover';
const el=id=>document.getElementById(id);
const params=new URLSearchParams(location.search),id=params.get('series')??sampleSeriesId;
const boardOnly=params.get('view')==='board',overallOnly=params.get('view')==='tournament';
const design=landingPreview('series');
const statusLabels={upcoming:'Locked',live:'Open',closed:'Final'};
const text=(tag,value,cls)=>{const node=document.createElement(tag);node.textContent=value;if(cls)node.className=cls;return node;};
function link(label,url,classes){const a=text('a',label,classes);a.href=url;return a;}
function viewURL(view,id){
 const url=seriesPage(id);
 url.searchParams.set('view',view);
 return url;
}
function showBoardNavigation(series,overall){
 el('series-board-nav').hidden=false;
 el('tournament-back').href=seriesPage(series.id);
 for(const [target,view,current] of [['leaderboard-overall','tournament',overall],['leaderboard-by-day','board',!overall]]){
  const a=el(target);
  a.href=viewURL(view,series.id);
  if(current)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 }
 el('masthead').textContent='TIPmas Leaderboard';
 document.title='TIPmas Leaderboard · The Irish Par';
}
async function renderTournament(series){
 const {overall,inProgress,mine,total,required,final,holesWithoutDistance}=await organizer('series-tournament',{id:series.id,player:playerFor(series.id)});
 el('tournament-ranked-title').textContent=final?'Final standings':'Provisional standings';
 el('tournament-progress-title').textContent=final?'Did not qualify':'In progress';
 el('tournament-progress-note').textContent=final?'Final rank requires an official tee shot on all '+total+' holes.':
  'Rank requires an official tee shot on every unlocked hole. Averages below cover only the holes each player has posted.';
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
 el('tournament-progress').textContent='My TIPmas progress · '+mine.played+' of '+total+' played · '+mine.scored+' of '+total+' scored';
 const next=series.status==='live'&&series.activities.find(a=>a.status==='live'&&mine.stillToScore.includes(a.dayNumber));
 const nextLink=el('tournament-next');
 nextLink.hidden=!next;
 if(next){
  nextLink.href=page(next.id,{series:series.id});
  nextLink.textContent='Play Day '+next.dayNumber+' to post your tournament shot · '+next.activityName;
 }
 const empty=el('tournament-empty');
 empty.textContent=overall.length?'':final?'No players posted an official tee shot on all '+total+' holes.':
  required?'No provisional ranks yet. Post your first tee shot on every unlocked hole to qualify.':'Provisional standings begin when the first hole opens.';
 empty.hidden=Boolean(overall.length);
 el('tournament-preview-note').textContent=(series.weatherPreview?'Weather rehearsal':'Calm rehearsal')+' · Results are saved in this browser.';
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
 try{
  const series=design??await organizer('series-view',{id,...(boardOnly?{player:playerFor(id)}:{})});
  const overall=Boolean(series.pilot&&overallOnly);
  document.body.classList.toggle('tipmas-series',Boolean(series.pilot));
  el('series-hero').hidden=overall;
  el('tournament-view').hidden=!overall;
  el('activities').hidden=overall;
  if(series.pilot&&(overall||boardOnly))showBoardNavigation(series,overall);
  if(overall){
   try{await renderTournament(series);}
   catch(err){el('tournament-empty').textContent=err.message;el('tournament-empty').hidden=false;}
   return;
  }
  el('series-title').textContent=series.pilot?'12 Days of TIPmas':series.publicTitle??series.name;
  el('series-state').textContent={upcoming:'COMING SOON',live:'OPEN FOR PLAY',closed:'FINAL RESULTS'}[series.status];
  const live=series.status==='live',closed=series.status==='closed';
  el('series-intro').textContent=boardOnly?'Your first tee shot sets your rank. Personal Best includes retries and does not affect rank.':closed?'This event has ended. See the final results for each hole below.':
   'Play virtual par 3s right on your phone. Enter your name, take your tee shots, and see how close you get to the pin. Holes unlock on a schedule and stay playable until the event closes.';
  el('series-welcome').textContent=series.welcome??'';
  el('series-welcome').hidden=boardOnly||closed||!series.welcome;
  el('series-credit').hidden=boardOnly;
  const cover=el('series-cover');
  if(series.pilot&&!boardOnly){
   const crest=el('tipmas-crest');
   crest.querySelector('img').src=new URL('./images/tipmas-crest.webp',import.meta.url).href;
   crest.hidden=false;
  }
  cover.classList.toggle('event-banner',boardOnly||live||closed);
  showArt(cover,series.pilot?null:coverArt(series.cover));
  const open=series.activities.filter(a=>a.status==='live');
  let days=[];
  if(series.pilot&&!boardOnly){
   el('series-intro').textContent='Twelve par 3s. Chase an ace. Your first tee shot on each hole counts for the tournament. Take unlimited tries for a personal best.';
   const {completed,total,days:playedDays}=await organizer('series-progress',{id,player:playerFor(id)});
   days=playedDays;
   el('tipmas-progress').textContent='My TIPmas progress · '+completed+' of '+total;
   el('tipmas-progress').hidden=false;
  }
  el('window').textContent=series.pilot?(series.weatherPreview?'Weather rehearsal':'Calm rehearsal')+' · '+open.length+' holes open':
   series.status==='upcoming'?'First hole opens '+eventTime(series.opens,series.zone):
   closed?'Event closed '+eventTime(series.closes,series.zone):'Play until '+eventTime(series.closes,series.zone);
  const players=new Map();
  if(!boardOnly&&!design){
   const loaded=await Promise.allSettled(open.map(async a=>activityPlayer(a.id)));
   open.forEach((a,i)=>{if(loaded[i].status==='fulfilled')players.set(a.id,loaded[i].value);});
  }
  const playStates=new Map(open.map(a=>[a.id,activityPlayState(a.id,players.get(a.id))]));
  const playable=open.filter(a=>playStates.get(a.id));
  // An all-open rehearsal follows the next unfinished hole. Use the
  // latest released activity if there is a staggered release.
  const allOpenPreview=series.pilot&&series.activities.every(a=>a.opens===series.opens);
  const suggested=allOpenPreview?(playable.find(a=>!days.includes(a.dayNumber))??playable.at(-1)):playable.at(-1);
  const latest=suggested?.dayNumber;
  const featured=el('featured-action'),note=el('featured-note'),tournament=el('tournament-action');
  tournament.hidden=!series.pilot||boardOnly||Boolean(design);
  if(!tournament.hidden)tournament.href=viewURL('tournament',series.id);
  if(series.pilot){
   const modeNote=series.weatherPreview?'Weather scores stay in this browser, separate from calm and Springhaven scores.':'Pages rehearsal · No scores go to Springhaven.';
   el('series-note').replaceChildren(modeNote,' ',link(series.weatherPreview?'Open calm rehearsal':'Try weather rehearsal',
    seriesPage(series.weatherPreview?tipmasSeriesId:tipmasWeatherSeriesId),''));
  }
  featured.hidden=boardOnly||(!closed&&!open.length);note.hidden=boardOnly||!live||!suggested;
  if(!boardOnly&&suggested){
   if(design){featured.removeAttribute('href');featured.setAttribute('aria-disabled','true');}
   else featured.href=page(suggested.id,{series:id});
   const action=playStates.get(suggested.id);
   featured.textContent=action.kind==='resume'?'Resume Day '+suggested.dayNumber:
    'Play Day '+suggested.dayNumber+(action.kind==='again'?' again':'');
   note.textContent=series.pilot?(open.every(a=>days.includes(a.dayNumber))?'All preview holes complete. Play any of them again.':
     (days.length?'Next up · ':'Start with ')+(suggested.holeLabel||'Hole '+suggested.hole)+'.'):
     'Start with '+(suggested.holeLabel||'Hole '+suggested.hole)+'. '+attemptsCopy(suggested.maxAttempts)+'.';
  }else if(!boardOnly&&(closed||open.length)){
   featured.href='#activities';featured.textContent=closed?'View final results':'View leaderboards';
  }
  const displayDays=boardOnly&&series.pilot?[...series.activities].sort((a,b)=>{
   const lockedA=a.status==='upcoming',lockedB=b.status==='upcoming';
   return Number(lockedA)-Number(lockedB)||(lockedA?a.dayNumber-b.dayNumber:b.opens-a.opens||b.dayNumber-a.dayNumber);
  }):series.activities;
  el('activities').replaceChildren(...displayDays.map(a=>{
   const card=document.createElement('article');card.className='card activity-card'+(latest===a.dayNumber?' activity-latest':'');
   const header=document.createElement('div');header.className='card-head';
   header.append(text('p','Day '+a.dayNumber+(series.pilot?(days.includes(a.dayNumber)?' · Complete':!allOpenPreview&&latest===a.dayNumber?' · Today’s Reveal':''):(latest===a.dayNumber?' · Latest unlock':'')),'eyebrow'+(series.pilot&&!allOpenPreview&&latest===a.dayNumber?' reveal-label':'')),text('span',statusLabels[a.status],'tag '+(a.status==='live'?'visible-tag':'neutral')));
   card.append(header);
   if(a.status==='upcoming'){
    card.append(text('h3','Hole reveal coming soon'),text('p','Unlocks '+eventTime(a.opens,series.zone),'subtle'));
    return card;
   }
   const holeLabel=a.holeLabel||'Hole '+a.hole;
   const info=[...(a.activityName===holeLabel?[]:[holeLabel]),'Par 3',...(a.pinLabel?[a.pinLabel]:[]),a.maxAttempts===null?'Unlimited attempts':a.maxAttempts+' attempts per player'];
   card.append(text('h3',a.activityName),text('p',info.join(' · '),'subtle'));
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
     page(a.id,{view:'board',series:id,...(boardOnly?{from:'clubhouse'}:{})}),'button secondary action');
    button.setAttribute('aria-label','Day '+a.dayNumber+(final?' results':' leaderboard'));
    actions.append(button);
   }
   if(actions.childElementCount)card.append(actions);
   if(!boardOnly&&catalogArt({id:a.holeId})){
    const art=text('figure','','event-art activity-art');showArt(art,catalogArt({id:a.holeId}));card.append(art);
   }
   return card;
  }));
 }catch(err){el('series-note').textContent=err.message;el('featured-action').hidden=true;el('tournament-action').hidden=true;el('featured-note').hidden=true;}
}
if(boardOnly){
 el('masthead').textContent='Clubhouse Leaderboard';
 document.querySelector('.event-footer').hidden=true;
}
if(design){
 el('series-note').textContent='Design preview only. No play or scores.';
 await render();
}else if(isRehearsal){
 await importSeriesLink(id);
 await render();
 window.addEventListener('storage',e=>{if(e.key==='tip-events-pages-rehearsal:v1')render();});
 setInterval(render,15000);
}else el('series-note').textContent='Multi-activity events are currently available in the Pages rehearsal.';
