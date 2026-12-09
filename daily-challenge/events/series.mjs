import {isRehearsal,organizer,page,distance,importSeriesLink,playerFor,activityPlayer,activityPlayState,shotURL,seriesPage} from './client.mjs?v=26-weather';
import {tipmasActivity,tipmasSeriesId,tipmasWeatherSeriesId} from './tipmas-pilot.mjs?v=26-weather';
import {tipmasWeatherReadout} from './tipmas-weather.mjs?v=26-weather';
import {renderLeaderboard} from '../ui/leaderboard.mjs?v=16-board';
import {landingPreview} from './landing-preview.mjs?v=10-cover';
import {coverArt,catalogArt,showArt} from './event-art.mjs?v=25-pebble';
import {sampleSeriesId} from './series-model.mjs?v=10-cover';
import {attemptsCopy,eventTime} from './guest-copy.mjs?v=10-cover';
const el=id=>document.getElementById(id);
const params=new URLSearchParams(location.search),id=params.get('series')??sampleSeriesId,boardOnly=params.get('view')==='board';
const design=landingPreview('series');
const statusLabels={upcoming:'Locked',live:'Open',closed:'Final'};
const text=(tag,value,cls)=>{const node=document.createElement(tag);node.textContent=value;if(cls)node.className=cls;return node;};
function link(label,url,classes){const a=text('a',label,classes);a.href=url;return a;}
async function render(){
 try{
  const series=design??await organizer('series-view',{id});
  el('series-title').textContent=series.publicTitle??series.name;
  el('series-state').textContent={upcoming:'COMING SOON',live:'OPEN FOR PLAY',closed:'FINAL RESULTS'}[series.status];
  const live=series.status==='live',closed=series.status==='closed';
  el('series-intro').textContent=boardOnly?'Closest-to-the-pin standings by hole.':closed?'This event has ended. See the final results for each hole below.':
   'Play virtual par 3s right on your phone. Enter your name, take your tee shots, and see how close you get to the pin. Holes unlock on a schedule and stay playable until the event closes.';
  el('series-welcome').textContent=series.welcome??'';
  el('series-welcome').hidden=boardOnly||closed||!series.welcome;
  el('series-credit').hidden=boardOnly;
  const cover=el('series-cover');
  cover.classList.toggle('event-banner',boardOnly||live||closed);
  showArt(cover,coverArt(series.cover));
  const open=series.activities.filter(a=>a.status==='live');
  let days=[];
  if(series.pilot){
   if(!boardOnly)el('series-intro').textContent=series.weatherPreview?'Try the locked weather on any of the twelve holes. Wind, sky and turf vary by venue.':'Play the preview holes in order or jump straight to any open day.';
   const {completed,total,days:playedDays}=await organizer('series-progress',{id,player:playerFor(id)});
   days=playedDays;
   el('tipmas-progress').textContent=(series.weatherPreview?'My weather rehearsal progress':'My TIPmas progress')+' · '+completed+' of '+total;
   el('tipmas-progress').hidden=boardOnly;
  }
  el('window').textContent=series.weatherPreview?open.length+' holes open · Play in any order':series.pilot?open.map(a=>'Day '+a.dayNumber+' · '+(tipmasActivity(a.id)?.shortLabel??a.activityName)).join('  /  '):series.status==='upcoming'?'First hole opens '+eventTime(series.opens,series.zone):
   closed?'Event closed '+eventTime(series.closes,series.zone):'Play until '+eventTime(series.closes,series.zone);
  const players=new Map();
  if(!boardOnly&&!design){
   const loaded=await Promise.allSettled(open.map(async a=>activityPlayer(a.id)));
   open.forEach((a,i)=>{if(loaded[i].status==='fulfilled')players.set(a.id,loaded[i].value);});
  }
  const playStates=new Map(open.map(a=>[a.id,activityPlayState(a.id,players.get(a.id))]));
  const playable=open.filter(a=>playStates.get(a.id));
  const suggested=series.pilot?(playable.find(a=>!days.includes(a.dayNumber))??playable[0]):playable.at(-1);
  const latest=suggested?.dayNumber;
  const featured=el('featured-action'),note=el('featured-note');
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
  el('activities').replaceChildren(...series.activities.map(a=>{
   const card=document.createElement('article');card.className='card activity-card'+(latest===a.dayNumber?' activity-latest':'');
   const header=document.createElement('div');header.className='card-head';
   header.append(text('p','Day '+a.dayNumber+(series.pilot?(days.includes(a.dayNumber)?' · Complete':''):(latest===a.dayNumber?' · Latest unlock':'')),'eyebrow'),text('span',statusLabels[a.status],'tag '+(a.status==='live'?'visible-tag':'neutral')));
   card.append(header);
   if(a.status==='upcoming'){
    card.append(text('h3','Hole reveal coming soon'),text('p','Unlocks '+eventTime(a.opens,series.zone),'subtle'));
    return card;
   }
   const holeLabel=a.holeLabel||'Hole '+a.hole;
   const info=[...(a.activityName===holeLabel?[]:[holeLabel]),'Par 3',a.maxAttempts===null?'Unlimited attempts':a.maxAttempts+' attempts per player'];
   card.append(text('h3',a.activityName),text('p',info.join(' · '),'subtle'));
   if(!boardOnly&&series.weatherPreview&&a.setup){
    const {sky,wind,turf}=tipmasWeatherReadout(a.setup);
    card.append(text('p',[sky,wind,turf].join(' · '),'subtle pilot-conditions'));
   }
   if(boardOnly&&a.top?.length){
    const table=document.createElement('table');
    table.setAttribute('aria-label','Day '+a.dayNumber+' top standings');
    renderLeaderboard(table.createTHead(),table.createTBody(),['Rank','Player','Best shot'],
     a.top.map(r=>({...r,results:[r.ace?'ACE':distance(r.mm)]})));
    card.append(table);
   }else card.append(text('p',a.leader?'Leader · '+a.leader.name+' · '+(a.leader.ace?'ACE':distance(a.leader.mm)):a.attempts?'No qualifying shots yet.':'No shots yet.','subtle'));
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
 }catch(err){el('series-note').textContent=err.message;el('featured-action').hidden=true;el('featured-note').hidden=true;}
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
