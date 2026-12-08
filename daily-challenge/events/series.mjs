import {isRehearsal,organizer,seriesPage,page,distance,importSeriesLink} from './client.mjs?v=6-parity';
import {sampleSeriesId} from './series-model.mjs';
const el=id=>document.getElementById(id);
const params=new URLSearchParams(location.search),id=params.get('series')??sampleSeriesId,boardOnly=params.get('view')==='board';
const when=(ms,tz)=>new Intl.DateTimeFormat('en-US',{timeZone:tz,month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(ms);
const statusLabels={upcoming:'Locked',live:'Open',closed:'Final'};
const text=(tag,value,cls)=>{const node=document.createElement(tag);node.textContent=value;if(cls)node.className=cls;return node;};
function link(label,url,classes){const a=text('a',label,classes);a.href=url;return a;}
async function render(){
 try{
  const series=await organizer('series-view',{id});
  el('series-title').textContent=series.name;
  if(series.imported)el('series-admin-link').hidden=true;
  el('series-state').textContent={upcoming:'COMING SOON',live:'OPEN FOR PLAY',closed:'FINAL RESULTS'}[series.status];
  el('window').textContent=series.status==='upcoming'?'First unlock '+when(series.opens,series.zone):
   series.status==='closed'?'Event closed '+when(series.closes,series.zone):'Play through '+when(series.closes,series.zone);
  const latest=series.activities.filter(a=>a.status==='live').at(-1)?.dayNumber;
  el('activities').replaceChildren(...series.activities.map(a=>{
   const card=document.createElement('article');card.className='card activity-card'+(latest===a.dayNumber?' activity-latest':'');
   const header=document.createElement('div');header.className='card-head';
   header.append(text('p','Day '+a.dayNumber+(latest===a.dayNumber?' · Latest unlock':''),'eyebrow'),text('span',statusLabels[a.status],'tag '+(a.status==='live'?'visible-tag':'neutral')));
   card.append(header);
   if(a.status==='upcoming'){
    card.append(text('h3','Hole reveal coming soon'),text('p','Unlocks '+when(a.opens,series.zone),'subtle'));
    return card;
   }
   card.append(text('h3',a.activityName),text('p','Springhaven No. '+a.hole+' · Par 3 · '+(a.maxAttempts===null?'Unlimited attempts':a.maxAttempts+' attempts per player'),'subtle'));
   card.append(text('p',a.leader?'Leader · '+a.leader.name+' · '+(a.leader.ace?'ACE':distance(a.leader.mm)):a.attempts?'No qualifying shots yet.':'No shots yet.','subtle'));
   const actions=document.createElement('div');actions.className='actions';
   if(a.status==='live'&&!boardOnly)actions.append(link('Play Day '+a.dayNumber,page(a.id,{series:id}),'button primary action'));
   actions.append(link(a.status==='closed'?'Day '+a.dayNumber+' results':'Day '+a.dayNumber+' leaderboard',page(a.id,{view:'board',series:id}),'button secondary action'));
   card.append(actions);return card;
  }));
 }catch(err){el('series-note').textContent=err.message;}
}
el('series-admin-link').href=seriesPage(id,true);
if(isRehearsal){
 if(boardOnly)document.querySelector('.event-footer').hidden=true;
 await importSeriesLink(id);
 await render();
 window.addEventListener('storage',e=>{if(e.key==='tip-events-pages-rehearsal:v1')render();});
 setInterval(render,15000);
}else el('series-note').textContent='Multi-activity events are currently available in the Pages rehearsal.';
