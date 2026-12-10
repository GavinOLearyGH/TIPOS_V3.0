export const covers=Object.freeze({
 tipmas:{file:'tipmas-cover.webp',title:'TIPmas holiday cover',alt:'Illustrated golf ball on a tee in a snowy evergreen setting with golden holiday lights'}
});
const holeArt=Object.freeze({
 'pebble-beach-7':{file:'pebble-beach-7.webp?v=2',alt:'In-game recreation of Pebble Beach No. 7 with its steep downhill tee shot and bunker-ringed headland above Carmel Bay'},
 'riviera-6':{file:'riviera-6.webp?v=3',alt:'In-game recreation of Riviera No. 6 with a pot bunker in the middle of its two-tier green'},
 'merion-east-13':{file:'merion-east-13.webp?v=2',alt:'In-game recreation of Merion East No. 13 with its broad front bunker and orange wicker basket'},
 'royal-melbourne-west-5':{file:'royal-melbourne-west-5.webp?v=2',alt:'In-game recreation of Royal Melbourne West No. 5 with a raised green and Sandbelt bunkers on both sides'},
 'royal-troon-8':{file:'royal-troon-8.webp?v=2',alt:'The narrow Postage Stamp green at Royal Troon, guarded by five bunkers including the deep Coffin bunker'},
 'tpc-scottsdale-16':{file:'tpc-scottsdale-16.webp?v=2',alt:'The virtual Coliseum at TPC Scottsdale, with tournament grandstands enclosing the 16th green'},
 'augusta-national-12':{file:'augusta-national-12.webp?v=2',alt:'The virtual Golden Bell green with three bunkers, Rae’s Creek and the stone Hogan Bridge at Augusta National'},
 'lahinch-5':{file:'lahinch-5.webp?v=2',alt:'The in-game Dell green tucked between the dunes at Lahinch, with the white aiming stone on the near ridge'},
 'north-berwick-15':{file:'north-berwick-15.webp?v=2',alt:'The in-game North Berwick Redan green with a high right shoulder and deep front-left bunker'},
 'royal-portrush-16':{file:'royal-portrush-16.webp?v=2',alt:'In-game recreation of Calamity Corner at Royal Portrush, with a grassed ravine right of the green'},
 'cypress-point-16':{file:'cypress-point-16.webp?v=3',alt:'In-game recreation of Cypress Point No. 16 above the Pacific carry, with a bunkered clifftop green'},
 'tpc-sawgrass-17':{file:'tpc-sawgrass-17.webp?v=2',alt:'In-game recreation of Sawgrass No. 17 showing the island green, right-front bunker and grass causeway'},
 'springhaven-6':{file:'springhaven-6.webp',alt:'Virtual Springhaven No. 6 from above the tee, looking across the pond toward the green'},
 'springhaven-9':{file:'springhaven-9.webp',alt:'Virtual Springhaven No. 9 from above the tee, looking toward the elevated green and its bunkers'}
});
const localKey=/^local:[a-f0-9]{36}$/;
export function hostedCover(value){
 if(typeof value!=='string'||value.length>320)return '';
 try{
  const url=new URL(value.trim());
  if(url.protocol==='https:'&&!url.username&&!url.password&&!url.hash&&url.href.length<=320)return url.href;
 }catch{}
 return '';
}
export function coverKey(value){
 if(typeof value!=='string')return '';
 return Object.hasOwn(covers,value)||localKey.test(value)?value:hostedCover(value);
}
export const shareCover=value=>typeof value==='string'&&localKey.test(value)?'':coverKey(value);
export function coverArt(value){
 const key=coverKey(value);
 return covers[key]??(key?{...(localKey.test(key)?{local:key}:{url:key}),alt:'Event cover artwork'}:null);
}
// Use the catalog's stable course-specific ID, not the hole number.
export const catalogArt=hole=>holeArt[hole?.id]??null;
const rendered=new WeakMap();
export function showArt(container,art,fallback=null){
 const key=art?.local??art?.url??art?.file??null;
 if(rendered.has(container)&&rendered.get(container).key===key)return;
 const request={key};rendered.set(container,request);
 container.replaceChildren();container.hidden=true;
 if(!art)return;
 const fail=()=>{
  container.replaceChildren();container.hidden=true;
  if(fallback&&fallback.file!==art.file)display(new URL('images/'+fallback.file,import.meta.url).href,fallback);
 };
 const display=(url,image=art)=>{
  if(rendered.get(container)!==request)return;
  if(!url){fail();return;}
  const img=document.createElement('img');
  img.alt=image.alt;img.width=960;img.height=540;img.decoding='async';img.loading='lazy';img.referrerPolicy='no-referrer';
  img.onerror=()=>{
   if(rendered.get(container)!==request)return;
   if(image===art)fail();
   else{container.replaceChildren();container.hidden=true;}
  };
  img.src=url;container.replaceChildren(img);container.hidden=false;
 };
 if(art.local)loadCover(art.local).then(display,()=>display(null));
 else display(art.url??new URL('images/'+art.file,import.meta.url).href);
}
let database;
function coverDB(){
 return database??=new Promise((resolve,reject)=>{
  const open=indexedDB.open('tip-event-cover-images',1);
  open.onupgradeneeded=()=>open.result.createObjectStore('images');
  open.onsuccess=()=>resolve(open.result);open.onerror=()=>reject(open.error);
 });
}
export async function loadCover(key){
 const db=await coverDB();
 return new Promise((resolve,reject)=>{
  const read=db.transaction('images').objectStore('images').get(key);
  read.onsuccess=()=>resolve(read.result);read.onerror=()=>reject(read.error);
 });
}
export async function saveCover(key,image){
 const db=await coverDB();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('images','readwrite');
  tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error);
  tx.objectStore('images').put(image,key);
 });
}
