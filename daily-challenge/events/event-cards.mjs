export const eventLabels={draft:'Draft',upcoming:'Scheduled',live:'Live',closed:'Finished'};
const tone={upcoming:'warning',live:'visible-tag'};
export const eventTime=(when,zone)=>new Intl.DateTimeFormat('en-US',{timeZone:zone,month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(when);
export const statusClass=status=>'tag '+(tone[status]??'neutral');
export function button(label,action,kind='secondary'){
 const b=document.createElement('button');b.type='button';b.className='button '+kind;b.textContent=label;b.onclick=action;return b;
}
export function cards(container,events,{describe,view,edit,remove}){
 container.replaceChildren();
 if(!events.length){const p=document.createElement('p');p.className='subtle';p.textContent='No events yet. Select Add Event to create one.';container.append(p);return;}
 for(const e of events){
  const article=document.createElement('article');article.className='card event-card';
  const head=document.createElement('div');head.className='card-head';
  const title=document.createElement('h3');title.textContent=e.name;
  const badge=document.createElement('span');badge.className=statusClass(e.status);badge.textContent=eventLabels[e.status];
  head.append(title,badge);
  const p=document.createElement('p');p.className='subtle';p.textContent=describe(e);
  const actions=document.createElement('div');actions.className='actions';
  actions.append(button('View Event',()=>view(e),'primary'));
  if(edit&&e.editable)actions.append(button('Edit',()=>edit(e)));
  if(remove)actions.append(button('Delete',()=>remove(e),'danger'));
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
