import {scoringOrigin} from './config.mjs';
import {tipmasPlayerScope} from './tipmas-pilot.mjs?v=46-tipmas-green';
import {tipmasMissFeet} from './tipmas-standings.mjs?v=46-tipmas-green';
import {gameRoot} from '../core/navigation.mjs';
export const eventRoot=()=>new URL('events/',gameRoot(location.href));
export const page=(id='',params={})=>{const url=eventRoot();if(id)url.searchParams.set('event',id);if(local()&&isRehearsal)url.searchParams.set('rehearsal','1');for(const [k,v] of Object.entries(params))url.searchParams.set(k,v);return url;};
const local=()=>['localhost','127.0.0.1','[::1]'].includes(location.hostname)||location.hostname.endsWith('.local')||/^192\.168\.\d{1,3}\.\d{1,3}$/.test(location.hostname)||/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(location.hostname);
const switchMode=new URLSearchParams(location.search).get('rehearsal');
if(local()&&switchMode!==null)sessionStorage.setItem('tip-event-mode',switchMode);
export const isRehearsal=!scoringOrigin&&(location.hostname.endsWith('.github.io')||(local()&&sessionStorage.getItem('tip-event-mode')==='1'));
let adapter;
async function rehearsal(){return (adapter??=import('./rehearsal.mjs?v=46-tipmas-green').then(m=>({...m.openRehearsal(),snapshot:m.snapshot})));}
export async function importEventLink(id){if(isRehearsal)(await rehearsal()).importSnapshot(id,location.hash);}
export async function sharePage(event,params={}){const url=page(event.id,params);if(isRehearsal&&!event.seriesId)url.hash=(await rehearsal()).snapshot(event);return url;}
export const configured=()=>Boolean(scoringOrigin||local()||isRehearsal);
export function randomKey(){
 return Array.from(crypto.getRandomValues(new Uint8Array(18)),n=>n.toString(16).padStart(2,'0')).join('');
}
export async function api(path,body,key){
 if(isRehearsal){
  const localAPI=await rehearsal();
  if(path==='admin')return localAPI.organizer(body);
  const [,event,action]=path.split('/');
  return localAPI.player(event,action,body);
 }
 if(!configured())throw Error('Shared test scoring is not connected to this preview yet.');
 const url=new URL('/event-api/'+path,scoringOrigin||location.origin);
 const headers=body?{'Content-Type':'application/json'}:{};
 if(key)headers.Authorization='Bearer '+key;
 let response;try{response=await fetch(url,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined,cache:'no-store',signal:AbortSignal.timeout(12000)});}
 catch{throw Error('Could not reach isolated scoring. Check the connection and try again.');}
 const result=await response.json().catch(()=>null);
 if(!response.ok||!result)throw Error(result?.error??'Test scoring is unavailable.');
 return result;
}
export const publicEvent=(id,archive=false)=>api('events/'+id+'/board',archive&&isRehearsal?{archive:true}:undefined);
export const organizer=(action,data={},key=sessionStorage.getItem('tip-event-admin'))=>api('admin',{action,...data},key);
const playerStorageKey=id=>'tip-event-player:'+tipmasPlayerScope(id);
export function playerFor(id){
 const k=playerStorageKey(id);let token=localStorage.getItem(k);
 if(!/^[a-f0-9]{36}$/.test(token)){token=randomKey();localStorage.setItem(k,token);}
 return token;
}
export function playAction(id,action,body={}){return api('events/'+id+'/'+action,{...body,player:playerFor(id)});}
// Read the visitor's own activity state without assigning identities on view.
export function activityPlayer(id){
 const player=localStorage.getItem(playerStorageKey(id));
 return /^[a-f0-9]{36}$/.test(player)?api('events/'+id+'/player',{player}):null;
}
export function activityPlayState(id,player){
 const attempt=sessionStorage.getItem('tip-event-attempt:'+id);
 const pending=Boolean(player?.name&&attempt&&localStorage.getItem('tip-event-pending:'+id+':'+attempt));
 if(pending)return {kind:'resume',text:'Resume',params:{}};
 if(player?.remaining===0)return null;
 if(player?.attempts>0)return {kind:'again',text:'Play again',params:{new:'1'}};
 return {kind:'play',text:'Play',params:{}};
}
export function shotURL(id,params={}){
 const url=new URL('play.html',eventRoot());url.searchParams.set('event',id);url.searchParams.set('theme',tipmasPlayerScope(id)!==id?'tipmas':'springhaven');if(local()&&isRehearsal)url.searchParams.set('rehearsal','1');
 for(const [k,v] of Object.entries(params))url.searchParams.set(k,v);
 return url;
}
export const distance=mm=>mm==null?'—':mm>0&&mm<15.24?'<0.1 ft':(mm/304.8).toFixed(1)+' ft';
export const personalBestLabel=row=>row.personalBestAce?'ACE':distance(row.personalBestMm);
export function resultLabel(result){return !result?'—':result.penalty?(result.outcome==='water'?'Water':'Out of play')+' · '+tipmasMissFeet.toLocaleString('en-US')+' ft penalty':result.ace?'Ace':result.outcome==='water'?'Water · not ranked':result.outcome==='out'?'Out of play · not ranked':distance(result.mm);}
export function seriesPage(id,admin=false){
 const url=new URL(admin?'series-admin.html':'series.html',eventRoot());
 if(id)url.searchParams.set('series',id);
 if(local()&&isRehearsal)url.searchParams.set('rehearsal','1');
 return url;
}

export async function shareSeries(id,params={}){
 const url=seriesPage(id);
 for(const [k,v] of Object.entries(params))url.searchParams.set(k,v);
 if(isRehearsal){const {packSeries}=await import('./share-series.mjs');url.hash=await packSeries(await organizer('series-share',{id}));}
 return url;
}
export async function importSeriesLink(id){
 if(!isRehearsal||!location.hash)return;
 try{
  const {unpackSeries}=await import('./share-series.mjs');
  const setup=await unpackSeries(location.hash);
  if(setup)(await rehearsal()).importSeries(id,setup);
 }catch{/* Invalid or stale setup does not replace the organizer's copy. */}
}
