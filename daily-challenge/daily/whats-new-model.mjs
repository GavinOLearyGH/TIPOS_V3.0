export const whatsNewKey='tip-whats-new-preview:v1';
export const maxHighlights=4;
export const messageDefaultTitle='A note from The Irish Par';
export const emptyUpdate=()=>({title:messageDefaultTitle,intro:'',highlights:[{title:'',detail:''},{title:'',detail:''}]});
export function readUpdates(storage){
 try{
  const state=JSON.parse(storage.getItem(whatsNewKey));
  return {draft:state?.draft??emptyUpdate(),published:state?.published??null,hidden:state?.hidden===true};
 }catch{return {draft:emptyUpdate(),published:null,hidden:false};}
}
export function saveUpdates(storage,state){storage.setItem(whatsNewKey,JSON.stringify(state));}
const plain=(value,max)=>String(value??'').trim().slice(0,max);
export function cleanUpdate(draft){
 const title=plain(draft.title,80),intro=plain(draft.intro,320);
 const highlights=(draft.highlights??[]).map(row=>({title:plain(row.title,75),detail:plain(row.detail,320)}))
  .filter(row=>row.title||row.detail);
 return {title,intro,highlights};
}
export function normalizeUpdate(draft){
 const content=cleanUpdate(draft);
 if(!content.title)throw Error('Enter a headline before publishing.');
 if(!content.intro&&!content.highlights.length)throw Error('Add an introduction or at least one highlight before publishing.');
 if(content.highlights.length>maxHighlights)throw Error('Use up to four highlights.');
 return content;
}
