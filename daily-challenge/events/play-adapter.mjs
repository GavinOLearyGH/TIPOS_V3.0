import {buildId} from '../core/build-info.mjs';
import {newEventAceCompetition,applyCompetitionShot,dayKey} from '../core/competition.mjs?v=12-tipmas';
import {organizer,playAction,page,shotURL,randomKey,resultLabel,isRehearsal,seriesPage} from './client.mjs?v=49-tipmas-unlock';
import {nextTipmasActivity,tipmasActivity,tipmasPlayerScope,isUnlockRehearsal} from './tipmas-pilot.mjs?v=49-tipmas-unlock';
import {tipmasBoardURL} from './tipmas-board-route.mjs?v=53-tipmas-navigation';
import {guestTitle} from './guest-copy.mjs?v=9-art';
import {tipmasPlayOutHint,tipmasPlayOut} from './tipmas-play-out.mjs?v=13';
export const eventBuild=buildId+'-event-v1';
export function eventGame(query){
 const id=query.get('event'),activity=tipmasActivity(id),demo=query.get('demo')==='1'&&id==='no6-preview',preview=demo||query.get('preview')==='1';
 const attemptKey='tip-event-attempt:'+id,fresh=query.get('new')==='1';
 if(fresh){sessionStorage.removeItem(attemptKey);const url=new URL(location.href);url.searchParams.delete('new');history.replaceState(history.state,'',url.href);}
 const attempt=sessionStorage.getItem(attemptKey)||randomKey();
 sessionStorage.setItem(attemptKey,attempt);
 let parent=isUnlockRehearsal(id)?tipmasPlayerScope(id):null,archivedPin=null;
 const returnURL=()=>parent?seriesPage(parent):demo?page('',{preview:'1'}):preview?new URL('admin.html?event='+encodeURIComponent(id),page()):page(id);
 return {id,preview,demo,tipmas:Boolean(activity),rehearsal:isRehearsal&&!preview,attempt,returnURL,resultLabel,
   playOut:(course,session)=>isRehearsal&&!preview&&tipmasActivity(id)?.holeId===course.id?tipmasPlayOut(course,session):null,
   playOutHint:tipmasPlayOutHint,
   nextActivity:()=>{const next=tipmasActivity(nextTipmasActivity(id));return parent&&next?{url:page(next.id,{series:parent}),dayNumber:next.dayNumber}:null;},
   boardURL:()=>demo||preview?returnURL():activity&&parent&&isRehearsal?
    tipmasBoardURL(parent,{day:activity.dayNumber,pin:archivedPin?'archived':null,returnDay:activity.dayNumber}):
    page(id,{view:'board',...(archivedPin?{pin:archivedPin==='center'?'center':'archived'}:{})}),
   againURL:()=>shotURL(id,{new:'1',...(demo?{demo:'1'}:preview?{preview:'1'}:{})}),
   async open(){
    if(demo)return {session:newEventAceCompetition({day:dayKey(),build:eventBuild,id:attempt,hole:6,
       setup:{tee:'forward',pin:'middle',mph:'0',windAngle:'0',windSeed:'no6-preview',windModel:'fixed',speed:'1',weather:{sky:'clear',temperature:62,mph:0,from:0,gust:null,recentPrecipMm:0,eventTurf:'neutral'}}}),
       event:{name:'Springhaven No. 6 · Unranked preview'}};
    const state=preview?await organizer('preview',{id,attempt}):await playAction(id,'start',{attempt});
    parent=state.event?.seriesId??null;
    const retiredPin=state.event?.challenges[0]?.archivedPin;
    archivedPin=retiredPin===state.session.setup.pin?retiredPin:null;
    if(!preview&&state.event)state.event={...state.event,name:guestTitle(state.event)};
    if(state.session.build!==eventBuild)throw Error('This event requires a different game build.');
    return state;
   },
   async finish(session,shot){
    if(preview){
     const next=applyCompetitionShot(session,shot);
     return {session:next,result:{ace:next.ace,outcome:next.outcome,mm:next.mm},remaining:null};
    }
    const data=await playAction(id,'shot',{attempt,shot});
    return {...data,session:data.result.session};
   }
 };
}
