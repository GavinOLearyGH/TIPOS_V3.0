import {toInstant} from '../events/time.mjs';
export const noticeKey='tip-homepage-notice-preview:v1';
export const east='America/New_York';
const preset={label:'',title:'12 Days of TIPmas',message:'',button:'View TIPmas',buttonOpen:'Play TIPmas',theme:'tipmas',
 destination:'tipmas',url:'',showFrom:'',hideAt:'2027-01-06T00:00',countdown:true};
export const noticeDefaults=()=>({...preset});
export const tipmasPath='events/series.html?series=ser-000000000000000000000000000000002912';
export const tipmasSchedule={opens:Date.UTC(2026,11,25,5),closes:Date.UTC(2027,0,6,5)};
export const previewHost=host=>host.endsWith('.github.io')||['localhost','127.0.0.1','[::1]'].includes(host);
export function readNotice(storage){
 try{
  const r=JSON.parse(storage.getItem(noticeKey));
  return {draft:{...noticeDefaults(),...r?.draft},published:r?.published??null};
 }catch{return {draft:noticeDefaults(),published:null};}
}
export function writeNotice(storage,value){storage.setItem(noticeKey,JSON.stringify(value));}
export function safeNoticeURL(value,base){
 if(!value)return '';
 try{
  const url=new URL(value,base);
  if(url.username||url.password||url.protocol!=='https:'&&(url.protocol!=='http:'||url.origin!==new URL(base).origin))return '';
  return url.href;
 }catch{return '';}
}
export function buildNotice(draft,{base,findEvent=()=>null}){
 const limit=(v,n)=>String(v??'').trim().slice(0,n);
 const title=limit(draft.title,75),label=limit(draft.label,28),message=limit(draft.message,140);
 const button=limit(draft.button,28),buttonOpen=limit(draft.buttonOpen,28);
 if(!title)throw Error('Enter a headline before publishing.');
 const start=draft.showFrom?toInstant(draft.showFrom,east):null,end=draft.hideAt?toInstant(draft.hideAt,east):null;
 if(start!==null&&end!==null&&end<=start)throw Error('Hide at must be after Show from.');
 let event,url='';
 if(draft.destination==='tipmas'){event=tipmasSchedule;url=new URL(tipmasPath,base).href;}
 else if(draft.destination==='link'){
  url=safeNoticeURL(draft.url,base);if(!url)throw Error('Enter a valid HTTPS or relative link.');
 }else if(draft.destination?.startsWith('event:')){
  event=findEvent(draft.destination.slice(6));if(!event)throw Error('Choose an available published rehearsal event.');
  url=safeNoticeURL(event.url,base);
 }
 if(url&&!button)throw Error('Enter a button label for this destination.');
 const schedule=draft.countdown&&event&&Number.isFinite(event.opens)&&Number.isFinite(event.closes)&&event.opens<event.closes
  ?{opens:event.opens,closes:event.closes}:null;
 return {title,label,message,button,buttonOpen,tipmas:draft.destination==='tipmas',theme:draft.theme==='tipmas'?'tipmas':'classic',url,start,end,schedule};
}
export function noticeState(published,now){
 if(!published)return 'Off';
 if(Number.isFinite(published.end)&&now>=published.end)return 'Expired';
 if(Number.isFinite(published.start)&&now<published.start)return 'Scheduled';
 return 'Showing';
}
