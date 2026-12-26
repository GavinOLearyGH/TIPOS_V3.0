// Consumer only. No credit on a visit, install, launch, or Resume.
import {createIndexedDBStore,nextMidnightET,dayMs} from "../vendor/tipcore-0.6.0/daily-touch/1.1.0/index.mjs";
const dayShort=new Intl.DateTimeFormat("en-US",{weekday:"short",timeZone:"UTC"});
const dayLong=new Intl.DateTimeFormat("en-US",{weekday:"long",month:"long",day:"numeric",year:"numeric",timeZone:"UTC"});
export function dailyTouchView(snapshot){
 if(snapshot?.status!=="available"||!snapshot.summary){
  return {status:snapshot?.status==="partial"?"partial":"unavailable",
   message:snapshot?.status==="partial"?"Local activity history is incomplete.":"Local activity history is unavailable right now.",summary:null};
 }
 const s=snapshot.summary;
 return {status:"available",message:(s.today.touched?"You've touched golf today.":"No local activity recorded today.")+" "+s.currentStreak+" day streak.",summary:s};
}
export function mountDailyTouch({store=createIndexedDBStore(),clock=Date.now}={}){
 const card=document.getElementById("daily-touch"),get=id=>document.getElementById("daily-touch-"+id);
 if(!card)return;
 const status=get("status"),streak=get("streak"),week=get("week"),current=get("current");
 let generation=0,timer,lastWeek="";
 const setText=(element,value)=>{if(element.textContent!==value)element.textContent=value;};
 function render(snapshot){
  const v=dailyTouchView(snapshot),s=v.summary;
  card.dataset.state=v.status;setText(status,v.message);
  streak.hidden=!s;week.hidden=!s;
  if(!s){week.replaceChildren();lastWeek="";setText(current,"");return;}
  // A real empty local history is zero. Partial/unavailable data has no count.
  setText(current,String(s.currentStreak));
  const key=s.lastSevenDays.map(d=>d.date+":"+d.touched+":"+(d.date===s.today.date)).join("|");
  if(key!==lastWeek){
   lastWeek=key;
   week.replaceChildren(...s.lastSevenDays.map(d=>{
    const item=document.createElement("li"),label=document.createElement("span"),accessible=document.createElement("span");
    const date=new Date(dayMs(d.date)),today=d.date===s.today.date;
    item.className="daily-touch__day"+(d.touched?" is-touched":"")+(today?" is-today":"");
    if(today)item.setAttribute("aria-current","date");
    label.textContent=dayShort.format(date);label.setAttribute("aria-hidden","true");
    accessible.className="daily-touch__sr";accessible.textContent=dayLong.format(date)+(today?", today":"")+(d.touched?": activity recorded":": no local activity recorded");
    item.append(label,accessible);return item;
   }));
  }
 }
 async function refresh(){
  const token=++generation;clearTimeout(timer);
  try{
   const now=clock();
   // Re-read at the actual next ET midnight, including DST, and after a background return.
   timer=setTimeout(refresh,Math.max(1,Math.min(2147483647,nextMidnightET(now)-now)));
   const snapshot=await store.read({now});
   if(token===generation)render(snapshot);
  }catch{if(token===generation)render({status:"unavailable",summary:null});}
 }
 window.addEventListener("pageshow",refresh);window.addEventListener("focus",refresh);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh()});
 refresh();
}
