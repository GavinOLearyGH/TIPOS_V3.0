import {scoringOrigin} from './config.mjs';
import {gameRoot} from '../core/navigation.mjs';
export const eventRoot=()=>new URL('events/',gameRoot(location.href));
export const page=(id='',params={})=>{const url=eventRoot();if(id)url.searchParams.set('event',id);for(const [k,v] of Object.entries(params))url.searchParams.set(k,v);return url;};
const local=()=>['localhost','127.0.0.1','[::1]'].includes(location.hostname)||location.hostname.endsWith('.local')||/^192\.168\.\d{1,3}\.\d{1,3}$/.test(location.hostname)||/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(location.hostname);
export const configured=()=>Boolean(scoringOrigin||local());
export function randomKey(){
 return Array.from(crypto.getRandomValues(new Uint8Array(18)),n=>n.toString(16).padStart(2,'0')).join('');
}
export async function api(path,body,key){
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
export const publicEvent=id=>api('events/'+id+'/board');
export const organizer=(action,data={},key=sessionStorage.getItem('tip-event-admin'))=>api('admin',{action,...data},key);
export function playerFor(id){
 const k='tip-event-player:'+id;let token=localStorage.getItem(k);
 if(!/^[a-f0-9]{36}$/.test(token)){token=randomKey();localStorage.setItem(k,token);}
 return token;
}
export function playAction(id,action,body={}){return api('events/'+id+'/'+action,{...body,player:playerFor(id)});}
export function shotURL(id,params={}){
 const url=new URL('play.html',eventRoot());url.searchParams.set('event',id);url.searchParams.set('theme','springhaven');
 for(const [k,v] of Object.entries(params))url.searchParams.set(k,v);
 return url;
}
export const distance=mm=>mm===null||mm===undefined?'—':(mm/304.8).toFixed(1)+' ft';
export function resultLabel(result){return !result?'—':result.ace?'Ace':result.outcome==='water'?'Water · not ranked':result.outcome==='out'?'Out of play · not ranked':distance(result.mm);}
