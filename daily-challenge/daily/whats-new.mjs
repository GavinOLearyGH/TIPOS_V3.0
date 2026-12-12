import {previewHost} from './home-notice-model.mjs?v=2';
import {readUpdates,whatsNewKey} from './whats-new-model.mjs?v=2';

export function updateContent(head,intro,list,content){
 head.textContent=content.title;
 intro.textContent=content.intro??'';
 intro.hidden=!intro.textContent;
 list.replaceChildren(...(content.highlights??[]).map(row=>{
  const li=document.createElement('li');
  if(row.title){
   const title=document.createElement('strong');
   title.textContent=row.title.trim();
   if(row.detail&&!/[.!?]$/.test(title.textContent))title.append('.');
   li.append(title);
  }
  if(row.detail){
   if(row.title)li.append(' ');
   const description=document.createElement('span');description.className='whats-new-copy';
   description.textContent=row.detail;li.append(description);
  }
  return li;
 }));
 list.hidden=!list.childElementCount;
}

export function mountWhatsNew(panel,{readDismissed,writeDismissed,onDismiss}){
 const head=panel.querySelector('h2'),intro=panel.querySelector('.whats-new-intro'),list=panel.querySelector('ul');
 const original={title:head.textContent,items:[...list.childNodes].map(el=>el.cloneNode(true)),revision:panel.dataset.release};
 const rehearsal=previewHost(location.hostname),dismissed=new Set();
 const dismissKey=id=>'irish-par-whats-new:'+id;
 let allowed=false,state={},current=null,revision=original.revision;
 function render(){
  if(rehearsal)state=readUpdates(localStorage);
  const p=state.published;
  const next=p?JSON.stringify(p):'builtin';
  if(next!==current){
   revision=p?.revision??original.revision;
   if(p)updateContent(head,intro,list,p);
   else{
    head.textContent=original.title;intro.textContent='';intro.hidden=true;
    list.replaceChildren(...original.items.map(el=>el.cloneNode(true)));
    list.hidden=!list.childElementCount;
   }
   panel.dataset.release=revision;
   current=next;
  }
  panel.hidden=!allowed||state.hidden||dismissed.has(revision)||Boolean(readDismissed(dismissKey(revision)));
 }
 panel.querySelector('#dismiss-whats-new').onclick=()=>{
  dismissed.add(revision);
  try{writeDismissed(dismissKey(revision),true);}catch{/* Dismiss for this visit if storage is unavailable. */}
  render();onDismiss?.();
 };
 if(rehearsal){
  window.addEventListener('storage',e=>{
   if(e.key===null||e.key===whatsNewKey||e.key===dismissKey(revision))render();
  });
  window.addEventListener('pageshow',render);
 }
 return value=>{allowed=value;render();};
}
