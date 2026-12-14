import {tipmasPromoState} from './tipmas-promo.mjs?v=60-tipmas-snow';
import {safeNoticeURL} from './home-notice-model.mjs?v=2';
const make=(tag,kind,text='')=>{
 const el=document.createElement(tag);if(kind)el.className=kind;el.textContent=text;return el;
};
export function makeNoticeCard(notice,{base,preview=false}){
 const card=make('section','tipmas-promo'+(notice.theme==='tipmas'?'':' notice-classic'));
 card.setAttribute('aria-label','Homepage notice');
 const copy=make('div','tipmas-promo-copy'),label=make('p','tipmas-promo-eyebrow'),title=make('h2','tipmas-promo-title',notice.title);
 const message=make('p','tipmas-promo-opening',notice.message),status=make('p','tipmas-promo-opening notice-timing');
 message.hidden=!notice.message;
 copy.append(label,title,message,status);card.append(copy);
 if(notice.theme==='tipmas'){
  const art=make('div','tipmas-promo-art'),snow=make('span','tipmas-promo-snow'),crest=make('img','tipmas-promo-crest');
  art.setAttribute('aria-hidden','true');for(let i=0;i<6;i++)snow.append(make('i'));
  crest.src=new URL('events/images/tipmas-crest.webp',base).href;crest.width=400;crest.height=436;crest.alt='';crest.loading='lazy';
  art.append(snow,crest);card.append(art);
 }
 const href=safeNoticeURL(notice.url,base),link=href?make(preview?'span':'a','button tipmas-promo-link'):null;
 if(link){if(!preview)link.href=href;card.append(link);}
 const update=now=>{
  const s=notice.schedule&&tipmasPromoState(now,notice.schedule.opens,notice.schedule.closes);
  label.textContent=notice.label||(s?.eyebrow==='TIPmas'&&!notice.tipmas?'Event':s?.eyebrow)||'';label.hidden=!label.textContent;
  status.textContent=s?.caption??'';status.hidden=!s;
  if(link)link.textContent=s?.button==='Play TIPmas'&&notice.buttonOpen?notice.buttonOpen:notice.button;
  return s?.wait??null;
 };
 let observer;
 if(notice.theme==='tipmas'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  if(preview)card.classList.add('is-snowing');
  else if('IntersectionObserver' in window){
   observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){card.classList.add('is-snowing');observer.disconnect();}},{threshold:.25});
   observer.observe(card);
  }
 }
 return {card,update,dispose:()=>observer?.disconnect()};
}
