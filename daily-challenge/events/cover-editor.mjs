import {covers,coverKey,coverArt,showArt,hostedCover,saveCover} from './event-art.mjs?v=10-cover';

const limits='Choose a JPG, PNG, or WebP up to 10 MB.';
function imageAt(src){
 const img=new Image();img.referrerPolicy='no-referrer';img.src=src;
 return img.decode().then(()=>img);
}
async function crop(file){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024)throw Error(limits);
 const src=URL.createObjectURL(file);
 try{
  const image=await imageAt(src),w=image.naturalWidth,h=image.naturalHeight;
  const cw=Math.min(w,h*16/9),ch=Math.min(h,w*9/16);
  const canvas=document.createElement('canvas');canvas.width=960;canvas.height=540;
  canvas.getContext('2d').drawImage(image,(w-cw)/2,(h-ch)/2,cw,ch,0,0,960,540);
  return canvas.toDataURL('image/webp',.84);
 }finally{URL.revokeObjectURL(src);}
}

export function coverPicker(select,value='',{allowUpload=true}={}){
 const $=id=>document.getElementById(id);
 const target=select.form.elements.cover,file=$('cover-file'),url=$('cover-url'),status=$('cover-status'),apply=$('cover-apply'),preview=$('cover-preview');
 let revision=0,pending=null;
 select.replaceChildren(new Option('No cover image',''),...Object.entries(covers).map(([key,art])=>new Option(art.title,key)),...(allowUpload?[new Option('Upload image','upload')]:[]),new Option('Link a hosted image','hosted'));
 target.value=coverKey(value);
 select.value=hostedCover(target.value)?'hosted':target.value.startsWith('local:')?'upload':target.value;
 url.value=hostedCover(target.value);
 file.value='';
 const text=message=>status.textContent=message;
 const note=kind=>kind==='upload'?'Uploaded covers stay in this browser. Use a public image URL to share a custom cover by QR.':
  kind==='hosted'?'Paste a direct, public HTTPS image URL that guests can open without signing in.':'';
 function show(candidate){showArt(preview,candidate?coverArt(candidate):null);}
 function controls(){
  $('cover-upload').hidden=select.value!=='upload';
  $('cover-hosted').hidden=select.value!=='hosted';
  apply.hidden=!pending;apply.disabled=false;
 }
 controls();show(target.value);text(note(select.value));
 select.onchange=()=>{
  ++revision;pending=null;
  if(!['upload','hosted'].includes(select.value)){target.value=select.value;show(target.value);}
  else {file.value='';url.value=hostedCover(target.value);show(target.value);}
  controls();text(note(select.value)+(target.value&&['upload','hosted'].includes(select.value)?' Your current cover stays until you apply a replacement.':''));
 };
 async function stage(load){
  const current=++revision;pending=null;controls();show(target.value);text('Preparing cover preview…');
  try{
   const candidate=await load();
   if(current!==revision||select.onchange!==changeMode)return;
   pending=candidate;controls();
   showArt(preview,{url:candidate.url,alt:'Cover crop preview'});
   text('Preview of the wide crop. The live banner uses a shorter center crop. Select Use this cover to apply.');
  }catch(err){
   if(current===revision&&select.onchange===changeMode)text(err.message);
  }
 }
 const changeMode=select.onchange;
 file.onchange=()=>{
  const image=file.files[0];
  if(!image){++revision;pending=null;controls();show(target.value);text(note('upload'));return;}
  stage(async()=>{
   try{return {url:await crop(image),local:true};}
   catch{throw Error('Could not open that image. '+limits);}
  });
 };
 url.oninput=()=>{
  if(!url.value.trim()){++revision;pending=null;controls();show(target.value);text(note('hosted'));return;}
  stage(async()=>{
   const src=hostedCover(url.value);
   if(!src)throw Error('Enter a public HTTPS image URL (up to 320 characters).');
   try{await imageAt(src);}catch{throw Error('That link did not load an image. Try a direct public image URL.');}
   return {url:src};
  });
 };
 apply.onclick=async()=>{
  if(!pending)return;
  const candidate=pending,current=revision;apply.disabled=true;
  try{
   let key=candidate.url;
   if(candidate.local){
    key='local:'+Array.from(crypto.getRandomValues(new Uint8Array(18)),b=>b.toString(16).padStart(2,'0')).join('');
    await saveCover(key,candidate.url);
   }
   if(current!==revision||select.onchange!==changeMode)return;
   target.value=key;pending=null;controls();show(key);
   text('Cover selected. Save the event to keep this change.'+(candidate.local?' This upload stays in this browser.':''));
  }catch{
   if(current===revision&&select.onchange===changeMode){text('Could not save that image in this browser. Try a public image URL instead.');apply.disabled=false;}
  }
 };
}
