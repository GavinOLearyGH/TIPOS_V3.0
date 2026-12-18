import {noticeKey,readNotice,noticeState,previewHost} from './home-notice-model.mjs?v=2';
import {makeNoticeCard} from './home-notice-card.mjs?v=2';
import {gameRoot} from '../core/navigation.mjs';
import {ordinaryEventNotice} from '../events/ordinary-event-presentation.mjs?v=1';
const slot=document.getElementById('homepage-notice-slot');
if(slot&&previewHost(location.hostname)){
 let timer,instance,current;
 const base=gameRoot(location.href);
 function refresh(){
  clearTimeout(timer);
  const {published}=readNotice(localStorage),now=Date.now(),state=noticeState(published,now);
  if(state==='Showing'){
   const key=JSON.stringify(published);
   if(current!==key){
    instance?.dispose();instance=makeNoticeCard(published,{base});current=key;
    if(ordinaryEventNotice(published,base))instance.card.classList.add('tipdaily-standard-event-notice');
    slot.replaceChildren(instance.card);slot.hidden=false;
   }
   const tick=instance.update(now),end=published.end;
   const next=Math.min(tick??Infinity,Number.isFinite(end)?end-now:Infinity);
   if(Number.isFinite(next))timer=setTimeout(refresh,Math.min(2147483647,Math.max(1,next)));
  }else{
   if(instance){instance.dispose();instance=null;current=null;slot.replaceChildren();}
   slot.hidden=true;
   if(state==='Scheduled')timer=setTimeout(refresh,Math.min(2147483647,Math.max(1,published.start-now)));
  }
 }
 window.addEventListener('storage',e=>{if(e.key===noticeKey||e.key===null)refresh();});
 window.addEventListener('pageshow',refresh);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
 refresh();
}
