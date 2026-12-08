import qrCode from './vendor/qrcode.mjs';
import {configured,organizer,page,shotURL,distance} from './client.mjs';
import {localTime} from './time.mjs';
const el=id=>document.getElementById(id),form=el('form'),f=form.elements;
let events=[],holes=[],selected=null,entries=null;
const notice=msg=>el('notice').textContent=msg;
const run=fn=>async e=>{e?.preventDefault();try{await fn(e);}catch(err){notice(err.message);}};
const options=(input,values)=>input.replaceChildren(...values.map(([v,name])=>new Option(name,v)));
function conditions(hole,tee,pin){
 const h=holes.find(item=>item.number===Number(hole))??holes[0];if(!h)return;
 f.hole.value=h.number;options(f.tee,h.tees.map(t=>[t.id,t.name+' · '+t.yards+' yd']));
 options(f.pin,h.pins.map(p=>[p,p]));
 if([...f.tee.options].some(o=>o.value===tee))f.tee.value=tee;
 if([...f.pin.options].some(o=>o.value===pin))f.pin.value=pin;
}
f.hole.onchange=()=>conditions(f.hole.value);
function edit(e){
 selected=e;el('editor').hidden=false;form.reset();
 const c=e?.challenges[0],s=c?.setup;
 const day=localTime(Date.now(),'America/New_York').slice(0,10);
 for(const [k,value] of Object.entries({name:e?.name??'Springhaven No. 6 · Hole-in-One Challenge',brand:e?.brand??'',logo:e?.logo??'',zone:e?.zone??'America/New_York',
  openLocal:e?localTime(e.opens,e.zone):day+'T09:00',closeLocal:e?localTime(e.closes,e.zone):day+'T23:59',
  maxAttempts:e?.maxAttempts??'',mph:s?.mph??0,angle:s?.windAngle??0,speed:String(s?.speed??1).replace(/^0\./,'.'),firmness:s?.weather?.eventTurf??'neutral'}))f[k].value=value;
 conditions(c?.hole??6,s?.tee??'forward',s?.pin??'middle');
 for(const input of form.querySelectorAll('input,select,button'))input.disabled=Boolean(e?.published);
 el('controls').hidden=!e;el('publish').hidden=Boolean(e?.published);
 el('close').hidden=!e?.published||e.status==='closed';
 el('links').hidden=el('results').hidden=!e?.published;
 if(e)el('events').value=e.id;
 if(e?.published){
  const u=page(e.id),board=page(e.id,{view:'board'});
  el('player-link').href=u;el('board-link').href=board;
  const qr=qrCode(0,'M');qr.addData(u.href);qr.make();const code=qr.createDataURL(5,20);
  el('qr').src=code;el('download-qr').href=code;el('qr-url').textContent=u.href;
 }
}
async function list(id=selected?.id){
 ({events,holes}=await organizer('list'));el('login').hidden=true;el('workspace').hidden=false;
 options(f.hole,holes.map(h=>[h.number,h.label]));
 options(el('events'),[['','Choose an event'],...events.map(e=>[e.id,e.name+' · '+e.status])]);
 const chosen=events.find(e=>e.id===id)??events[0]??null;edit(chosen);
 if(chosen?.published)await results(chosen.id);
}
async function results(id=selected?.id){
 entries=await organizer('entries',{id});
 if(selected?.id!==id)return;
 el('stats').textContent=entries.players+' players · '+entries.attempts+' attempts · '+entries.aces+' aces'+(entries.leaders.length?' · Best: '+(entries.leaders[0].ace?'ACE':distance(entries.leaders[0].mm)):'');
 el('entries').replaceChildren(...entries.entries.map(entry=>{
  const row=document.createElement('tr');
  for(const v of [entry.name,entry.attempts,entry.best===0?'ACE':distance(entry.best)])row.insertCell().textContent=v;
  const button=document.createElement('button');button.textContent=entry.hidden?'Restore':'Hide';
  button.onclick=run(async()=>{await organizer('moderate',{id,player:entry.id,hidden:!entry.hidden});await results(id);});
  row.insertCell().append(button);return row;
 }));
}
el('login').onsubmit=run(async e=>{const key=new FormData(e.target).get('key');await organizer('list',{},key);sessionStorage.setItem('tip-event-admin',key);e.target.reset();await list();notice('Connected to isolated test scoring.');});
el('new').onclick=()=>{edit(null);el('events').value='';notice('New event draft.');};
el('reload').onclick=run(()=>list());
el('events').onchange=run(async()=>{edit(events.find(e=>e.id===el('events').value)??null);if(selected?.published)await results();});
form.onsubmit=run(async()=>{const e=await organizer('save',{id:selected?.id,...Object.fromEntries(new FormData(form))});await list(e.id);notice('Draft saved.');});
el('publish').onclick=run(async()=>{await organizer('publish',{id:selected.id});await list();notice('Event published to the isolated test service.');});
el('duplicate').onclick=run(async()=>{const copy=await organizer('duplicate',{id:selected.id});await list(copy.id);notice('Copied settings into a new draft. No players or shots were copied.');});
el('close').onclick=run(async()=>{if(!confirm('Close ranked scoring now?'))return;await organizer('close',{id:selected.id});await list();notice('Final standings are available.');});
el('preview').onclick=()=>location.href=shotURL(selected.id,{preview:'1'}).href;
el('export').onclick=run(async()=>{const {csv}=await organizer('csv',{id:selected.id});const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download='hole-in-one-results.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);});
el('copy').onclick=run(async()=>{await results();const winner=entries.leaders[0];await navigator.clipboard.writeText(selected.name+' — '+el('stats').textContent+(winner?' · '+winner.name+' led the board.':''));notice('Recap copied.');});
if(!configured())notice('The Pages player preview is available. Event setup and shared scoring run on the separate local test service.');
else if(sessionStorage.getItem('tip-event-admin'))list().catch(err=>{notice(err.message);el('login').hidden=false;});
else el('login').hidden=false;
