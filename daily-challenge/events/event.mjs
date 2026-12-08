import {configured,distance,publicEvent,playAction,shotURL} from './client.mjs';
import {pilotEvent} from './config.mjs';
const el=id=>document.getElementById(id);
const qs=new URLSearchParams(location.search),id=qs.get('event')||pilotEvent,screen=qs.get('view')==='board';
const sample=qs.get('preview')==='1'||(!id&&!configured());
let event=null,player=null;
const displayTime=(ms,zone)=>new Intl.DateTimeFormat('en-US',{dateStyle:'medium',timeStyle:'short',timeZone:zone}).format(ms);
const set=(id,value)=>el(id).textContent=value;
function render(){
 const challenge=event.challenges[0],s=challenge.setup;
 set('title',event.name);set('state',({upcoming:'COMING SOON',live:'LIVE · ONE SHOT PER ATTEMPT',closed:'FINAL RESULTS'})[event.status]);
 set('meta',challenge.label+' · Par 3 · '+(s.mph==='0'?'Calm wind':s.mph+' mph steady wind')+' · '+(event.maxAttempts??'Unlimited')+' ranked attempts');
 set('window',displayTime(event.opens,event.zone)+' to '+displayTime(event.closes,event.zone)+' · '+event.zone);
 if(event.brand||event.logo){
  el('brand').replaceChildren();
  if(event.logo){const img=document.createElement('img');img.src=event.logo;img.alt='';img.className='brand-logo';img.referrerPolicy='no-referrer';el('brand').append(img);}
  if(event.brand)el('brand').append(event.brand);
  el('brand').hidden=false;
 }
 set('message',event.status==='upcoming'?'Scoring opens at the scheduled time.':event.status==='closed'?'Scoring is closed. Standings remain available.':!screen&&player?.remaining===0?'All ranked attempts used.':'');
 el('join').hidden=screen||event.status!=='live'||Boolean(player?.name);
 el('play').hidden=screen||event.status!=='live'||!player?.name||player.remaining===0;
 el('play').href=shotURL(id);
 set('stats',event.players+' players · '+event.attempts+' attempts · '+event.aces+' aces');
 el('leaders').replaceChildren(...event.leaders.map(r=>{
  const row=document.createElement('tr');
  for(const v of [r.rank,r.name,r.ace?'ACE':distance(r.mm)]){const cell=row.insertCell();cell.textContent=v;}
  return row;
 }));
 set('empty',event.leaders.length?'':'No ranked shots yet.');
}
async function refresh(){
 if(!id)return;
 try{
  event=await publicEvent(id);
  if(!screen&&event.status==='live')player=await playAction(id,'player');
  render();
 }catch(err){set('message',err.message);}
}
if(screen){document.querySelector('main').classList.add('screen');document.querySelector('footer').hidden=true;}
if(sample){
 set('state','GITHUB PAGES · UNRANKED PREVIEW');
 set('message','Try the Hole 6 player flow here. Ranked scoring, QR and shared standings are tested against a separate local service.');
 set('empty','Preview shots do not post or count toward any leaderboard.');
 el('preview').href=shotURL('no6-preview',{demo:'1'});el('preview').hidden=false;
}else if(id){
 el('refresh').hidden=false;el('refresh').onclick=refresh;
 refresh();setInterval(refresh,screen?8000:15000);
}else{
 set('message','Open the organizer page to create a test event or scan an event QR code.');
}
el('join').onsubmit=async e=>{
 e.preventDefault();el('join').querySelector('button').disabled=true;
 try{player=await playAction(id,'join',{name:new FormData(e.target).get('name')});location.href=shotURL(id).href;}
 catch(err){set('message',err.message);el('join').querySelector('button').disabled=false;}
};
