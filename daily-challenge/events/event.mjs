import {configured,isRehearsal,distance,resultLabel,personalBestLabel,page,publicEvent,playAction,activityPlayState,shotURL,sharePage,importEventLink,seriesPage} from './client.mjs?v=51-shared-events';
import {pilotEvent} from './config.mjs';
import {tipmasBoardURL} from './tipmas-board-route.mjs?v=53-tipmas-navigation';
import {courseForActivity,tipmasActivity,tipmasPlayerScope,isUnlockRehearsal,unlockStorageKey} from './tipmas-pilot.mjs?v=49-tipmas-unlock';
import {tipmasWeatherReadout} from './tipmas-weather.mjs?v=46-tipmas-green';
import {createConnectedCourse} from '../course/connected-view.mjs';
import {holeByNumber} from '../course/catalog.mjs';
import {landingPreview} from './landing-preview.mjs?v=10-cover';
import {coverArt,catalogArt,showArt} from './event-art.mjs?v=46-tipmas-green';
import {renderLeaderboard} from '../ui/leaderboard.mjs?v=16-board';
import {greenStimp} from '../core/physics.mjs';
import {attemptsCopy,eventTime,guestTitle,virtualIntro} from './guest-copy.mjs?v=10-cover';
import {ordinaryEventPresentation} from './ordinary-event-presentation.mjs?v=1';
import {mountOrdinaryEventHeader} from './ordinary-event-header.mjs?v=1';
const el=id=>document.getElementById(id);
const qs=new URLSearchParams(location.search),screen=qs.get('view')==='board';
const sample=qs.get('preview')==='1'||(!qs.has('event')&&!configured());
const parentId=qs.get('series'),archive=screen&&['center','archived'].includes(qs.get('pin'));
const id=qs.get('event')||pilotEvent||(isRehearsal?(await import('./rehearsal.mjs')).sampleNo6Id:'');
const design=landingPreview('single');
const tipmas=tipmasActivity(id);
document.body.classList.toggle('tipmas-activity',Boolean(tipmas));
const legacyTipmasBoard=Boolean(screen&&isRehearsal&&tipmas&&!design);
const tipmasBoard=(archived=false)=>tipmasBoardURL(tipmasPlayerScope(id),{
 day:tipmas.dayNumber,pin:archived?'archived':null,returnDay:qs.get('from')==='clubhouse'?null:tipmas.dayNumber
});
if(legacyTipmasBoard)location.replace(tipmasBoard(archive));
let event=null,player=null,conditionKey=null;
const set=(id,value)=>el(id).textContent=value;
const firstShotBoard=()=>event.scoringFormat==='first-shot'&&!event.viewingArchivedPin;
function renderConditions(challenge){
 const key=JSON.stringify(challenge);
 if(key===conditionKey)return;
 conditionKey=key;
 const {setup:s}=challenge,c=courseForActivity(challenge)??createConnectedCourse(challenge.hole),tee=c.tees.find(t=>t.id===s.tee),pin=c.pins.find(p=>p.id===s.pin);
 const yards=tee&&pin?Math.round(Math.hypot(tee.x-pin.x,tee.z-pin.z)/.9144):tee?.yards;
 const detail=tipmas?.weatherPreview?tipmasWeatherReadout(s):null;
 const conditions=detail?[['Sky',detail.sky],['Wind',detail.wind],['Turf and green speed',detail.turf]]:
  [['Conditions',(+s.mph===0?'Calm':s.mph+' mph')+' · Stimp '+greenStimp(Number(s.speed))]];
 el('conditions').replaceChildren(...[['Hole',(challenge.label||'Hole '+challenge.hole)+' · Par 3'],['Tee',(tee?.name??s.tee)+(yards?' · '+yards+' yd':'')],['Pin',pin?.name??(s.pin==='sunday-right'?'Sunday right':s.pin.replace(/(^[a-z])|([A-Z])/g,(_,first,cap)=>first?first.toUpperCase():' '+cap))],...conditions].map(([title,value])=>{
  const cell=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');
  dt.textContent=title;dd.textContent=value;cell.append(dt,dd);return cell;
 }));
 el('conditions-details').hidden=false;
}
function renderRows(labels,result){
 el('standings').classList.toggle('tipmas-first-board',firstShotBoard());
 renderLeaderboard(el('event-board-head'),el('leaders'),labels,
  event.leaders.map(row=>({...row,results:[result(row),...(firstShotBoard()?[personalBestLabel(row)]:[])]})));
 set('empty',event.leaders.length?'':event.status==='upcoming'?'Standings will appear after play opens.':'No ranked shots yet.');
 el('empty').hidden=event.leaders.length>0;
}

function renderPinBoardLink(){
 const link=el('pin-board-link'),show=Boolean(event.archivedAttempts||event.viewingArchivedPin);
 el('pin-board-nav').hidden=!show;
 if(!show)return;
 const params={view:'board',series:event.seriesId};
 if(qs.get('from')==='clubhouse')params.from='clubhouse';
 if(!event.viewingArchivedPin)params.pin=event.challenges[0].archivedPin==='center'?'center':'archived';
 link.href=tipmas&&isRehearsal?tipmasBoard(!event.viewingArchivedPin):page(event.id,params);
 link.textContent=event.viewingArchivedPin?'Back to the Sunday pin standings':event.challenges[0].archivedPinLabel?'View archived scores':'View archived center-pin scores';
}
async function render(){
 document.body.classList.toggle('tipdaily-standard-event',!tipmas&&ordinaryEventPresentation(event));
 mountOrdinaryEventHeader();
 const challenge=event.challenges[0];
 if(event.seriesId){
  const back=seriesPage(event.seriesId);
  if(qs.get('from')==='clubhouse'){back.searchParams.set('view','board');set('series-back','Back to clubhouse leaderboard');}
  el('series-back').href=back;el('series-back').hidden=false;
 }
 set('title',guestTitle(event));set('state',({upcoming:'COMING SOON',live:'OPEN FOR PLAY',closed:'FINAL RESULTS'})[event.status]);
 set('welcome',event.welcome??'');
 el('welcome').hidden=Boolean(screen||event.status==='closed'||!event.welcome);
 set('meta',screen?'Closest-to-the-pin leaderboard.':event.status==='closed'?'This challenge has ended. See how players finished below.':
  virtualIntro+' '+(event.status==='live'?'Enter your name and '+attemptsCopy(event.maxAttempts).toLowerCase()+'. A hole-in-one tops the leaderboard. Otherwise, closest to the pin leads.':'When it opens, enter your name and '+attemptsCopy(event.maxAttempts).toLowerCase()+'.'));
 if(firstShotBoard()&&!screen&&event.status==='live')
  set('meta','Chase an ace. Your first tee shot counts for the tournament. Play again as often as you like for a personal best.');
 const personal=el('tipmas-shot-summary');
 personal.hidden=!(firstShotBoard()&&!screen&&player?.tournamentShot);
 if(!personal.hidden){
  personal.replaceChildren(...[['Tournament shot',player.tournamentShot],['Personal best',player.best]].map(([label,value])=>{
   const line=document.createElement('p');line.textContent=label+' · '+resultLabel(value);return line;
  }));
 }
 el('guest-credit').hidden=screen;
 el('final-results').hidden=screen||event.status!=='closed';
 set('window',event.pilot?(event.weatherPreview?'TIPmas weather rehearsal':'TIPmas rehearsal')+' · Day '+event.dayNumber+(challenge.pinLabel?' · '+challenge.pinLabel:''):event.status==='upcoming'?'Opens '+eventTime(event.opens,event.zone):event.status==='closed'?'Closed '+eventTime(event.closes,event.zone):'Play until '+eventTime(event.closes,event.zone));
 const cover=event.pilot?null:coverArt(event.seriesCover??event.cover),holeArt=catalogArt({id:challenge.holeId??holeByNumber(challenge.hole)?.id});
 const art=el('event-art');
 art.classList.toggle('event-banner',screen||event.status!=='upcoming'&&Boolean(cover));
 showArt(art,screen||event.status==='upcoming'?cover:cover??holeArt,screen||event.status==='upcoming'?null:holeArt);
 showArt(el('event-hole-art'),!screen&&event.status==='live'&&cover?holeArt:null);
 if(!screen&&event.status!=='closed')renderConditions(challenge);else el('conditions-details').hidden=true;
 if(event.brand||event.logo){
  el('brand').replaceChildren();
  if(event.logo){const img=document.createElement('img');img.src=event.logo;img.alt='';img.className='brand-logo';img.referrerPolicy='no-referrer';el('brand').append(img);}
  if(event.brand)el('brand').append(event.brand);
  el('brand').hidden=false;
 }else el('brand').hidden=true;
 const minutes=Math.max(1,Math.ceil((event.opens-(event.serverTime??Date.now()))/60000));
 const opensIn=minutes>=60?Math.floor(minutes/60)+' hr '+minutes%60+' min':minutes+' min';
 const action=activityPlayState(id,player);
 set('message',event.status==='upcoming'?'Opens in '+opensIn+'.':event.status==='closed'?'':!screen&&action?.kind==='resume'?'Finish saving your last shot.':!screen&&player?.remaining===0?'You’ve used all '+event.maxAttempts+' attempts.':!screen&&player?.name?'Playing as '+player.name+(player.remaining===null?'':' · '+player.remaining+' attempts left'):'');
 el('join').hidden=screen||event.status!=='live'||Boolean(player?.name);
 el('play').hidden=screen||event.status!=='live'||!player?.name||!action;
 if(action)el('play').href=shotURL(id,action.params);
 const startLabel=event.pilot?'Play '+challenge.label.replace(/^TPC /,''):'Play Hole '+challenge.hole;
 el('join').querySelector('button').textContent=startLabel;
 el('join').querySelector('button').disabled=Boolean(design);
 el('play').textContent=action?.kind==='resume'?'Resume shot':action?.kind==='again'?'Play again':startLabel;
 if(!screen&&!design){
  el('leaderboard-link').href=tipmas&&isRehearsal?tipmasBoard():await sharePage(event,{view:'board'});
  el('leaderboard-link').hidden=false;
 }
 set('board-title',event.pilot?'Day '+event.dayNumber+' leaderboard':event.status==='closed'?'Final standings':screen?'Clubhouse leaderboard':'Leaderboard');
 set('stats',event.players+' players · '+event.attempts+' attempts · '+event.aces+' aces');
 renderRows(['Rank','Player',...(firstShotBoard()?['Tournament Shot','Personal Best']:['Best shot'])],r=>r.penalty?resultLabel(r):r.ace?'ACE':distance(r.mm));
 renderPinBoardLink();
}
async function refresh(){
 if(!id)return;
 try{
  event=await publicEvent(id,archive);
  if(!screen&&event.status==='live')player=await playAction(id,'player');
  await render();
 }catch(err){
  if(isUnlockRehearsal(id)){
   // Reset in another tab can wrap an already viewed board again.
   document.title='TIPmas · The Irish Par';
   set('board-title','TIPmas Day');
   set('title','Event activity');set('stats','');set('window','');set('state','LOCKED');set('meta','');set('welcome','');
   for(const node of ['leaders','event-board-head','conditions','tipmas-shot-summary'])el(node).replaceChildren();
   for(const node of ['join','play','leaderboard-link','conditions-details','event-art','event-hole-art','pin-board-nav','tipmas-shot-summary'])el(node).hidden=true;
   conditionKey=null;
  }
  set('message',err.message);
 }
}
const backSeriesId=isUnlockRehearsal(id)?tipmasPlayerScope(id):parentId;
if(backSeriesId){set('title','Event activity');el('series-back').href=seriesPage(backSeriesId);el('series-back').hidden=false;}
if(screen&&!legacyTipmasBoard){
 document.querySelector('main').classList.add('screen');
 document.querySelector('footer').hidden=true;
 set('masthead','Clubhouse Leaderboard');
}
if(legacyTipmasBoard){
 // The replacement route checks release and reveal state before loading scores.
}else if(design){
 event=design;el('guest-name').disabled=true;
 set('preview-note','Design preview only. No play or scores.');el('preview-note').hidden=false;
 await render();
}else if(sample){
 document.body.classList.toggle('tipdaily-standard-event',!tipmas&&ordinaryEventPresentation({id}));
 mountOrdinaryEventHeader();
 set('state','UNRANKED COURSE PREVIEW');
 set('meta',virtualIntro);el('organizer-link').hidden=false;
 set('message','Take a shot on No. 6 without recording a score.');
 set('empty','Course preview only. Open a published rehearsal to test its leaderboard.');
 el('preview').href=shotURL('no6-preview',{demo:'1'});el('preview').hidden=false;
 if(id&&isRehearsal)try{renderConditions((await publicEvent(id)).challenges[0]);}catch{/* The unranked shot remains available. */}
}else if(id){
 await importEventLink(id);
 el('refresh').hidden=false;el('refresh').onclick=refresh;
 if(isRehearsal){
  set('preview-note','Rehearsal only. Scores stay in this browser and do not sync to other phones.');
  el('preview-note').hidden=false;
  window.addEventListener('storage',e=>{if(e.key===(isUnlockRehearsal(id)?unlockStorageKey:'tip-events-pages-rehearsal:v1'))refresh();});
 }
 await refresh();setInterval(refresh,screen?8000:15000);
}else{
 set('message','Open the organizer page to create a test event or scan an event QR code.');
}
el('join').onsubmit=async e=>{
 e.preventDefault();if(design)return;el('join').querySelector('button').disabled=true;
 try{player=await playAction(id,'join',{name:new FormData(e.target).get('name')});location.href=shotURL(id).href;}
 catch(err){set('message',err.message);el('join').querySelector('button').disabled=false;}
};
