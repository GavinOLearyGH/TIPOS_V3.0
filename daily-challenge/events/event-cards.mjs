export const eventLabels={draft:'Draft',upcoming:'Scheduled',live:'Live',closed:'Completed',archived:'Archived'};
const tone={upcoming:'warning',live:'visible-tag'};
export const eventTime=(when,zone)=>new Intl.DateTimeFormat('en-US',{timeZone:zone,month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(when);
export const statusClass=status=>'tag '+(tone[status]??'neutral');
export function button(label,action,kind='secondary'){
 const b=document.createElement('button');b.type='button';b.className='button '+kind;b.textContent=label;b.onclick=action;return b;
}
export function cards(container,events,{describe,view,edit,remove,publish,duplicate,archive,share,typeLabel,filtered=false}){
 container.replaceChildren();
 if(!events.length){const p=document.createElement('p');p.className='subtle';p.textContent=filtered?'No events match these filters.':'No events yet. Select Add Event to create one.';container.append(p);return;}
 for(const e of events){
  const article=document.createElement('article');article.className='card event-card';
  const head=document.createElement('div');head.className='card-head';
  const title=document.createElement('h3');title.textContent=e.name;
  const badge=document.createElement('span'),status=e.archived?'archived':e.status;badge.className=statusClass(status);badge.textContent=eventLabels[status];
  head.append(title,badge);
  if(typeLabel){const type=document.createElement('p');type.className='eyebrow';type.textContent=e.type==='multi'?'Multi-Activity':'Single-Activity';article.append(type);}
  const p=document.createElement('p');p.className='subtle';p.textContent=describe(e);
  const actions=document.createElement('div');actions.className='actions';
  actions.append(button('View Event',()=>view(e),'primary'));
  if(publish&&e.status==='draft')actions.append(button('Publish',()=>publish(e)));
  if(edit&&e.editable)actions.append(button('Edit',()=>edit(e)));
  if(duplicate&&!e.pilot)actions.append(button('Duplicate',()=>duplicate(e)));
  if(share&&e.published)actions.append(button('Share',()=>share(e)));
  if(archive&&e.status==='closed'&&!e.pilot)actions.append(button(e.archived?'Restore':'Archive',()=>archive(e)));
  if(remove&&e.status==='draft'&&e.canDelete!==false)actions.append(button('Delete',()=>remove(e),'danger'));
  article.append(head,p,actions);container.append(article);
 }
}
export function timing(e){
 if(e.status==='upcoming')return 'Opens '+eventTime(e.opens,e.zone);
 if(e.status==='live')return 'Closes '+eventTime(e.closes,e.zone);
 if(e.status==='closed')return 'Closed '+eventTime(e.closes,e.zone);
 return 'Not yet published';
}
export function confirmDelete(name,attempts){
 return confirm('Delete “'+name+'”? '+(attempts?attempts+' recorded '+(attempts===1?'attempt and its score will':'attempts and their scores will')+' also be removed from this browser.':'This removes the event from this browser.'));
}

export function statusFilter(input,onChange){
 const params=new URLSearchParams(location.search);
 input.value=Object.hasOwn(eventLabels,params.get('status')??'')?params.get('status'):'';
 const update=()=>{
  const url=new URL(location.href);if(input.value)url.searchParams.set('status',input.value);else url.searchParams.delete('status');
  history.replaceState(history.state,'',url);
  for(const link of document.querySelectorAll('.event-tabs a')){
   const dest=new URL(link.href);if(input.value)dest.searchParams.set('status',input.value);else dest.searchParams.delete('status');link.href=dest;
  }
 };
 update();
 input.onchange=()=>{update();onChange();};
 return events=>events.filter(e=>input.value==='archived'?e.archived:!e.archived&&(!input.value||e.status===input.value));
}
