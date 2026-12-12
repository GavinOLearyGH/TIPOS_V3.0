import {timingSafeEqual} from 'node:crypto';
import {openRehearsal,stateKey} from '../rehearsal.mjs';
import {bad} from '../definition.mjs';

const catalog=new Set(['list','series-list']);
const adminActions=new Set([...catalog,'save','publish','duplicate','archive','restore','delete','preview','entries','moderate','csv',
 'series-save','series-publish','series-duplicate','series-archive','series-restore','series-delete','series-recap','series-csv']);
const publicActions=new Set(['board','player','join','start','shot','series-view']);
const eventId=/^evt-[a-f0-9]{36}$/,seriesId=/^ser-[a-f0-9]{36}$/;
const empty=()=>({events:{},series:{}});
export const idsFor=(root,state)=>state.series[root]?[root,...state.series[root].activities]:[root];
function hydrate(docs){
 const state=empty();
 for(const {state:s} of docs){Object.assign(state.events,s.events);Object.assign(state.series,s.series);}
 return state;
}
function partitions(state){
 const result=[];
 for(const [root,series] of Object.entries(state.series))
  result.push({root,state:{series:{[root]:series},events:Object.fromEntries(series.activities.map(id=>[id,state.events[id]]))}});
 for(const [root,event] of Object.entries(state.events))
  if(!event.event.seriesId)result.push({root,state:{series:{},events:{[root]:event}}});
 return result;
}

export function makeSharedEvents({store,clock=Date.now,adminToken}){
 if(typeof adminToken!=='string'||adminToken.length<24)throw Error('Use an organizer key of at least 24 characters.');
 const secret=Buffer.from(adminToken);
 const checkAdmin=value=>{
  const token=Buffer.from(typeof value==='string'?value:'');
  return token.length===secret.length&&timingSafeEqual(token,secret);
 };
 function execute(action,data,isAdmin){
  if(!(isAdmin?adminActions:publicActions).has(action))throw bad('Unknown event action.',404);
  const id=data.id;
  const all=catalog.has(action),create=action==='save'||action==='series-save';
  const valid=action.startsWith('series-')?seriesId:eventId;
  if(!all&&!(create&&!id)&&!(typeof id==='string'&&valid.test(id)))throw bad('Event not found.',404);
  if(isAdmin&&create&&String(data.cover??'').startsWith('local:'))throw bad('Use a preset or hosted HTTPS image for a shared event.');
  const readOnly=all||['board','player','series-view','preview','start','entries','csv','series-recap','series-csv'].includes(action);
  return store.transaction({id:all?null:id,all,readOnly},docs=>{
   if(id&&!all&&!docs.length)throw bad('Event not found.',404);
   let persisted=JSON.stringify(hydrate(docs)),dirty=false;
   const storage={getItem:k=>k===stateKey?persisted:null,setItem(k,value){
    if(readOnly||k!==stateKey)throw Error('Unexpected write.');
    persisted=value;dirty=true;
   }};
   const engine=openRehearsal({storage,clock,shared:true});
   const result=isAdmin||action==='series-view'?engine.organizer({...data,action}):engine.player(id,action,data);
   return {result,docs:dirty?partitions(JSON.parse(persisted)):null};
  });
 }
 return {checkAdmin,admin:(action,data)=>execute(action,data,true),action:(action,data)=>execute(action,data,false)};
}
