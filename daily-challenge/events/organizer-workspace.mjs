import {button,eventLabels,eventTime} from './event-cards.mjs?v=11-event-management';

import {activityWorkspace} from './activity-workspace.mjs?v=54-activities';

const rank={live:0,upcoming:1,draft:2,closed:3,archived:4};
export const displayStatus=e=>e.archived?'archived':e.status;
export const sortEvents=events=>[...events].sort((a,b)=>{
 const sa=displayStatus(a),sb=displayStatus(b);
 return rank[sa]-rank[sb]||(sa==='upcoming'?a.opens-b.opens:b.opens-a.opens)||a.name.localeCompare(b.name);
});
export const typeText=e=>e.type==='multi'?'Multi-Activity':'Single-Activity';

export function organizeDetail(nav,content,{event,activities,share,results,board,activityBoard,settings,onSettings}){
 const heading=label=>{const h=document.createElement('h3');h.textContent=label;return h;};
 const paragraph=text=>{const p=document.createElement('p');p.className='subtle';p.textContent=text;return p;};
 const links=(options)=>options.filter(([,url])=>url).map(([label,url])=>{
  const a=document.createElement('a');a.textContent=label;a.href=url;a.target='_blank';a.rel='noopener';a.className='button secondary action';return a;
 });
 const currentEvent=()=>typeof event==='function'?event():event;
 const currentActivities=()=>typeof activities==='function'?activities():activities;
 const expanded=new Set();
 const sections={
  Overview:()=>{const event=currentEvent(),activities=currentActivities();return [heading('Event overview'),paragraph(typeText(event)+' · '+activities.length+(activities.length===1?' activity':' activities')+' · '+eventLabels[displayStatus(event)]),
   paragraph(event.pilot&&!event.hostedTipmas&&!event.sampleStage?'Open for rehearsal on Pages. The live calendar is separate.':'Opens '+eventTime(event.opens,event.zone)+' · Closes '+eventTime(event.closes,event.zone)),
   paragraph(event.welcome||event.publicTitle||event.name),paragraph(event.sampleStage?'Sample schedule only. Player links open the Pages rehearsal.':event.hostedTipmas?'Live TIPmas. The published lineup and rules are locked.':event.pilot?'Built-in TIPmas rehearsal. The original lineup and rules are locked.':event.shared?'Results are shared across devices.':'Preview data is limited to this browser.')];},
  Activities:()=>activityWorkspace(currentEvent(),currentActivities(),{boardURL:activityBoard,expanded}),
  Share:()=>share&&!share.dataset.unavailable?[]:[heading('Share the challenge'),paragraph('Publish the draft in this preview to create its player link and QR.')],
  Leaderboards:()=>{
   const nodes=links(board());
   return [heading('Leaderboards'),...(nodes.length?nodes:[paragraph(currentEvent().published?'Activity leaderboards appear when play opens.':'Publish to open the event’s leaderboard.')])];
  },
  'Results & Recap':()=>results&&!results.dataset.unavailable?[]:[heading('Results & recap'),paragraph('Results become available after publication.')],
  Settings:()=>[heading('Event settings'),...settings().filter(Boolean).map(paragraph),...onSettings()]
 };
 let active='Overview';
 const render=()=>{
  for(const b of nav.querySelectorAll('button')){
   if(b.textContent===active)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');
  }
  for(const details of content.querySelectorAll('[data-activity-key]')){
   if(details.open)expanded.add(details.dataset.activityKey);else expanded.delete(details.dataset.activityKey);
  }
  content.replaceChildren(...sections[active]());
  content.hidden=!content.childElementCount;
  if(share)share.hidden=active!=='Share'||Boolean(share.dataset.unavailable);
  if(results)results.hidden=active!=='Results & Recap'||Boolean(results.dataset.unavailable);
 };
 nav.replaceChildren(...Object.keys(sections).map(label=>button(label,()=>{active=label;render();})));
 nav.hidden=false;render();
 return Object.assign(render,{refresh(only){if(only.includes(active)&&!content.contains(document.activeElement))render();},open(label){if(Object.hasOwn(sections,label)){active=label;render();nav.querySelector('[aria-current]')?.focus();}}});
}
