import {emptyUpdate,maxHighlights,normalizeUpdate,readUpdates,saveUpdates,whatsNewKey} from '../daily/whats-new-model.mjs?v=1';
import {updateContent} from '../daily/whats-new.mjs?v=1';
import {gameRoot} from '../core/navigation.mjs';

export function mountWhatsNewAdmin(panel){
 if(!panel)return;
 const el=id=>panel.querySelector('#'+id),form=el('whats-new-form'),f=form.elements,rows=el('whats-new-rows');
 const say=message=>el('whats-new-feedback').textContent=message;
 const headline=el('whats-new-preview-title'),intro=el('whats-new-preview-intro'),list=el('whats-new-preview-highlights');
 const base=gameRoot(location.href);
 el('whats-new-open').href=base.href;
 el('whats-new-history-preview').href=new URL('updates.html',base).href;
 let saved=readUpdates(localStorage),rowIndex=0;
 const draft=()=>({title:f.title.value,intro:f.intro.value,highlights:[...rows.children].map(row=>({
  title:row.querySelector('input').value,detail:row.querySelector('textarea').value
 }))});
 const render=()=>{
  const d=draft();
  updateContent(headline,intro,list,{...d,title:d.title.trim()||'What’s New',highlights:d.highlights.filter(row=>row.title.trim()||row.detail.trim())});
  el('whats-new-empty-preview').hidden=list.childElementCount>0;
 };
 const status=()=>{
  el('whats-new-publish-state').textContent=saved.hidden?'Hidden':saved.published?'Published':'Built-in update';
  el('whats-new-status-detail').textContent=saved.hidden?'The What’s New panel is hidden in this browser.':saved.published?
   'Current edition: '+saved.published.title+' · Editing it won’t reshow it after dismissal.':'The homepage still uses the built-in What’s New. Publishing a new edition replaces it only in this browser.';
  el('whats-new-edit').disabled=!saved.published||saved.hidden;
  el('whats-new-restore').hidden=!saved.hidden&&!saved.published;
  el('whats-new-hide').disabled=saved.hidden;
 };
 const write=(state,message)=>{
  try{saveUpdates(localStorage,state);saved=state;status();say(message);}
  catch{say('This browser could not save the update. Check that browser storage is enabled.');}
 };
 function numberRows(){
  el('whats-new-add').disabled=rows.childElementCount>=maxHighlights;
  [...rows.children].forEach((row,i)=>{
   row.querySelector('legend').textContent='Highlight '+(i+1);
   const remove=row.querySelector('button');remove.disabled=rows.childElementCount<=1;
   remove.setAttribute('aria-label','Remove highlight '+(i+1));
  });
 }
 function field(label,input,value,max,id){
  const wrap=document.createElement('label');
  wrap.textContent=label;input.maxLength=max;input.value=value??'';input.id=id;wrap.append(input);return wrap;
 }
 function add(row={},focus=false){
  const item=document.createElement('fieldset'),legend=document.createElement('legend'),index=++rowIndex;
  const title=document.createElement('input'),detail=document.createElement('textarea'),remove=document.createElement('button');
  detail.rows=3;remove.type='button';remove.className='button secondary';remove.textContent='Remove';
  remove.onclick=()=>{item.remove();numberRows();render();el('whats-new-add').focus();};
  item.append(legend,field('Highlight headline',title,row.title,75,'update-title-'+index),
   field('Highlight detail',detail,row.detail,320,'update-detail-'+index),remove);
  rows.append(item);numberRows();render();if(focus)title.focus();
 }
 const current=saved.draft;f.title.value=current.title;f.intro.value=current.intro;
 for(const row of current.highlights.slice(0,maxHighlights))add(row);
 if(!rows.childElementCount)add();
 el('whats-new-add').onclick=()=>{if(rows.childElementCount<maxHighlights)add({},true);};
 form.oninput=render;
 el('whats-new-save').onclick=()=>write({...saved,draft:draft()},'Draft saved. The homepage version did not change.');
 const publish=newEdition=>{
  try{
   if(!newEdition&&(!saved.published||saved.hidden))return;
   const data=draft(),content=normalizeUpdate(data),revision=newEdition?crypto.randomUUID():saved.published.revision;
   write({draft:data,published:{...content,revision},hidden:false},
    newEdition?'New edition published in this browser.':'Published edits saved without resetting dismissal.');
  }catch(err){say(err.message);}
 };
 form.onsubmit=e=>e.preventDefault();
 el('whats-new-publish').onclick=()=>publish(true);
 el('whats-new-edit').onclick=()=>publish(false);
 el('whats-new-hide').onclick=()=>write({...saved,draft:draft(),hidden:true},'What’s New hidden in this browser. Your draft is still saved.');
 el('whats-new-restore').onclick=()=>write({draft:draft(),published:null,hidden:false},'Restored the built-in What’s New. Its previous dismissal is unchanged.');
 window.addEventListener('storage',e=>{if(e.key===null||e.key===whatsNewKey){saved=readUpdates(localStorage);status();}});
 status();render();
}
