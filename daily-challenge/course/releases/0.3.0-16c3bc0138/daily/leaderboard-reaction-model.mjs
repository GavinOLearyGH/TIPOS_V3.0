export const reactions=Object.freeze([
    {id:'cap',label:'Tip the Cap',short:'Tip the Cap',selected:'Cap tipped'},
    {id:'fire',emoji:'🔥',label:'On fire',short:'On fire'},
    {id:'target',emoji:'🎯',label:'Dialed in',short:'Dialed in'},
    {id:'wow',emoji:'🤯',label:'How’d you do that?',short:'How?!'},
    {id:'banter',emoji:'😅',label:'Save some for us',short:'Save some'}
]);
const allowed=new Set(reactions.map(r=>r.id));
export const reactionStorePrefix='tip-leaderboard-reaction:v1:';
export function resultReactionKey({day,mode,id,demo=false}){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!['ace','three','nine','eighteen'].includes(mode)||
        typeof id!=='string'||!/^[\w-]{1,64}$/.test(id))return null;
    return [demo?'demo':'springhaven',day,mode,id].join(':');
}
export function readReaction(storage,key){
    try{
        const current=key&&storage.getItem(reactionStorePrefix+key);
        return allowed.has(current)?current:null;
    }catch{return null;}
}
export function toggleReaction(storage,key,choice){
    if(!key||!allowed.has(choice))return {saved:false,value:null};
    const old=readReaction(storage,key),value=old===choice?null:choice;
    try{
        if(value)storage.setItem(reactionStorePrefix+key,value);
        else storage.removeItem(reactionStorePrefix+key);
        return {saved:true,value};
    }catch{return {saved:false,value:old};}
}
export function reactionCounts(baseline,choice){
    return reactions.map(({id})=>{
        const value=baseline?.[id];
        return [id,(Number.isSafeInteger(value)&&value>=0?value:0)+Number(id===choice)];
    }).filter(([,count])=>count>0);
}
