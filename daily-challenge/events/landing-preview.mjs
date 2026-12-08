import {eventDraft} from './definition.mjs?v=10-cover';
import {seriesDraft} from './series-model.mjs?v=10-cover';
import {guestTitle,multiTitle} from './guest-copy.mjs?v=8-neutral';
const key='tip-event-landing-preview:v1';
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(18)),b=>b.toString(16).padStart(2,'0')).join('');
export function openLandingPreview(input,kind){
 let data,file;
 if(kind==='series'){
  const {series,events}=seriesDraft(input,null,token);
  data={...series,publicTitle:series.publicTitle||multiTitle,status:'live',activities:events.map((e,i)=>({
   id:e.id,dayNumber:e.dayNumber,opens:e.opens,status:i===0?'live':'upcoming',
   ...(i===0?{activityName:e.activityName,hole:e.challenges[0].hole,holeId:e.challenges[0].holeId,holeLabel:e.challenges[0].label,maxAttempts:e.maxAttempts,attempts:0}:{})
  }))};file='series.html';
 }else{
  const event=eventDraft(input,null,token);
  data={...event,name:guestTitle(event),status:'live',leaders:[],players:0,attempts:0,aces:0};file='./';
 }
 const url=new URL(file,location.href);url.searchParams.set('landing-preview',kind);
 const tab=window.open('','_blank');
 if(!tab)throw Error('Allow pop-ups to see the player page preview.');
 tab.sessionStorage.setItem(key,JSON.stringify({kind,data}));
 tab.opener=null;
 tab.location.replace(url.href);
}
export function landingPreview(kind){
 if(new URLSearchParams(location.search).get('landing-preview')!==kind)return null;
 try{const item=JSON.parse(sessionStorage.getItem(key));return item?.kind===kind?item.data:null;}catch{return null;}
}
