// Read only. Custom event mutations never go to the hosted TIPmas API.
import * as config from './config.mjs';
import {gameRoot} from '../core/navigation.mjs';

const hostedId=/^ser-[a-f0-9]{36}$/.test(config.hostedTipmasSeries??'')?config.hostedTipmasSeries:null;
export const isHostedTipmasEvent=id=>Boolean(hostedId&&id===hostedId);
export const usesOrganizerSession=config.hostedOrganizerSession===true;
const root=()=>gameRoot(location.href);

async function tipmasAdmin(action,id){
 if(!hostedId||!['series-list','series-recap','series-csv'].includes(action)||id&&id!==hostedId)throw Error('Unsupported TIPmas organizer request.');
 const response=await fetch(new URL('admin/api/events',root()),{
  method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',cache:'no-store',
  body:JSON.stringify({action,...(id&&{id})}),signal:AbortSignal.timeout(12000)
 });
 const result=await response.json().catch(()=>null);
 if(!response.ok||!result)throw Object.assign(Error(result?.error??'Live TIPmas reporting is unavailable.'),{status:response.status});
 return result;
}
export async function listHostedTipmas(){
 if(!hostedId)return [];
 return (await tipmasAdmin('series-list')).series.filter(e=>e.id===hostedId)
  .map(e=>({...e,pilot:true,hostedTipmas:true,shared:true,editable:false,deletable:false}));
}
export const hostedTipmasRecap=id=>tipmasAdmin('series-recap',id);
export const hostedTipmasCSV=id=>tipmasAdmin('series-csv',id);

// Match the current public player, tournament and per-day URLs exactly.
export function hostedTipmasURL(id,params={}){
 if(!isHostedTipmasEvent(id))throw Error('Unrecognized hosted event.');
 const url=new URL('tipmas-build/events/series.html',root());
 url.searchParams.set('series',id);
 for(const [key,value] of Object.entries(params))url.searchParams.set(key,value);
 return url;
}

export function handleOrganizerSignIn(err){
 if(!usesOrganizerSession||err.status!==401)return false;
 location.assign(new URL('admin/',root()));return true;
}
