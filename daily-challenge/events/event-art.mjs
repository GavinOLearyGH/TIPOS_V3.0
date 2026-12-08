export const covers=Object.freeze({
 tipmas:{file:'tipmas-cover.webp',title:'TIPmas holiday cover',alt:'Illustrated golf ball on a tee in a snowy evergreen setting with golden holiday lights'}
});
const holeArt=Object.freeze({
 'springhaven-6':{file:'springhaven-6.webp',alt:'Virtual Springhaven No. 6 from above the tee, looking across the pond toward the green'},
 'springhaven-9':{file:'springhaven-9.webp',alt:'Virtual Springhaven No. 9 from above the tee, looking toward the elevated green and its bunkers'}
});
export const coverKey=value=>Object.hasOwn(covers,value)?value:'';
export const coverArt=value=>covers[coverKey(value)]??null;
// Use the catalog's stable course-specific ID, not the hole number.
export const catalogArt=hole=>holeArt[hole?.id]??null;
export function showArt(container,art){
 if(!art){container.replaceChildren();container.hidden=true;return;}
 const url=new URL('images/'+art.file,import.meta.url).href;
 const existing=container.querySelector('img');
 if(existing?.src===url&&!container.hidden)return;
 const img=document.createElement('img');
 img.alt=art.alt;img.width=960;img.height=540;img.decoding='async';img.loading='lazy';
 img.onerror=()=>{if(container.contains(img)){container.replaceChildren();container.hidden=true;}};
 img.src=url;container.replaceChildren(img);container.hidden=false;
}
export function coverPicker(select,value=''){
 select.replaceChildren(new Option('No cover image',''),...Object.entries(covers).map(([key,art])=>new Option(art.title,key)));
 select.value=coverKey(value);
}
