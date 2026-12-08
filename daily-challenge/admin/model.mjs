export const MODES=Object.freeze({
    ace:{label:'Play 1',par:null},three:{label:'Play 3',par:12},
    nine:{label:'Play 9',par:35},eighteen:{label:'Play 18',par:70}
});
export const HIDE_REASONS=['Score under review','Duplicate or test result','Inappropriate display name','Other'];
export const EASTERN='America/New_York';
export const easternDay=(time=new Date())=>{
    const parts=Object.fromEntries(new Intl.DateTimeFormat('en',{timeZone:EASTERN,year:'numeric',month:'2-digit',day:'2-digit'})
        .formatToParts(time).map(part=>[part.type,part.value]));
    return parts.year+'-'+parts.month+'-'+parts.day;
};
export const shiftDay=(day,days)=>new Date(Date.parse(day+'T12:00:00Z')+days*86400000).toISOString().slice(0,10);
export const startState=()=>({changes:{},audit:[]});
const own=(o,key)=>Object.hasOwn(o,key)?o[key]:undefined;
export const knownChanges=(state,id)=>own(state.changes,id)??{};
export const presentEntry=(state,row)=>({...row,displayName:knownChanges(state,row.id).name??row.name,
    hidden:Boolean(knownChanges(state,row.id).hidden)});

const isAce=row=>row.ace??(row.distanceMm===0);
const compare=(a,b)=>{
    if(a.mode==='ace')return Number(isAce(b))-Number(isAce(a))||a.distanceMm-b.distanceMm;
    return a.strokes-b.strokes||(a.tieMm??Infinity)-(b.tieMm??Infinity)||0;
};
export function boardResults(rows,state,mode,date){
    return rows.filter(row=>row.mode===mode&&row.date===date).map(row=>presentEntry(state,row));
}
export function rankedBoard(rows,state,mode,date){
    const visible=boardResults(rows,state,mode,date).filter(row=>!row.hidden).sort(compare);
    let rank=0;
    return visible.map((row,i)=>{
        if(i===0||compare(visible[i-1],row)!==0)rank=i+1;
        return {...row,rank};
    });
}
export function scoreLabel(row){
    if(row.mode==='ace')return isAce(row)?'Ace':(row.distanceMm/304.8).toFixed(1)+' ft';
    const relative=row.strokes-MODES[row.mode].par;
    return row.strokes+' ('+(relative===0?'E':relative>0?'+'+relative:relative)+')';
}
const cleanString=(value,max)=>typeof value==='string'&&value.length<=max&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(value);
export function readState(raw,rows){
    const initial=startState(),ids=new Set(rows.map(row=>row.id));
    if(!raw||typeof raw!=='object')return initial;
    for(const [id,change] of Object.entries(raw.changes??{})){
        if(!ids.has(id)||!change||typeof change!=='object')continue;
        initial.changes[id]={
            hidden:change.hidden===true,
            ...(cleanString(change.name,28)&&change.name.trim()?{name:change.name.trim()}:{}),
            ...(HIDE_REASONS.includes(change.reason)?{reason:change.reason}:{})
        };
    }
    initial.audit=Array.isArray(raw.audit)?raw.audit.filter(event=>event&&ids.has(event.id)&&
        ['hide','restore','rename'].includes(event.action)&&cleanString(event.reason,180)&&
        cleanString(event.displayName,28)&&cleanString(event.at,32)&&Number.isFinite(Date.parse(event.at))).slice(0,100):[];
    return initial;
}
export function moderate(rows,state,request,now=new Date()){
    const raw=rows.find(row=>row.id===request.id);
    if(!raw)throw new Error('Sample result not found.');
    const result=presentEntry(state,raw),current=knownChanges(state,result.id);
    let next,reason;
    const note=request.note?.trim()??'';
    if(!cleanString(note,120))throw new Error('Keep the note to 120 characters or fewer.');
    if(request.action==='hide'){
        if(result.hidden)throw new Error('This result is already hidden.');
        if(!HIDE_REASONS.includes(request.reason))throw new Error('Choose a reason to hide the score.');
        next={...current,hidden:true,reason:request.reason};
        reason=request.reason;
    }else if(request.action==='restore'){
        if(!result.hidden)throw new Error('This result is already visible.');
        next={...current,hidden:false};delete next.reason;
        reason='Restored to the leaderboard';
    }else if(request.action==='rename'){
        const name=String(request.name??'').trim();
        if(!name||!cleanString(name,28))throw new Error('Enter a display name of 1 to 28 characters.');
        if(name===result.displayName)throw new Error('Enter a different display name.');
        next={...current,name};
        reason='Changed to '+name;
    }else throw new Error('Unknown action.');
    const event={id:result.id,displayName:result.displayName,action:request.action,mode:raw.mode,date:raw.date,at:now.toISOString(),
        reason:reason+(note?' · '+note:'')};
    return {changes:{...state.changes,[result.id]:next},audit:[event,...state.audit].slice(0,100)};
}
