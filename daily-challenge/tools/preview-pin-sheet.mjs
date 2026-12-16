import {dayKey} from '../core/competition.mjs';

const day=dayKey();
const response=await fetch('https://theirishpar.com/DailyChallenge/api/eighteen?day='+day,{
    cache:'no-store',signal:AbortSignal.timeout(8000)
});
if(!response.ok)throw Error('Could not read the published Springhaven pin sheet');
const board=await response.json();
const sheet=board.setup?.pinSheet;
const holes=Array.from({length:18},(_,i)=>i+1);
if(board.day!==day||dayKey()!==day||sheet?.day!==day||sheet.id!=='springhaven-pins-v1:'+day||
    !holes.every(h=>{
        const pin=sheet.pins?.[h];
        return typeof pin?.id==='string'&&typeof pin.label==='string'&&
            Number.isFinite(pin.x)&&Number.isFinite(pin.z);
    }))throw Error('The public board has no complete pin sheet for '+day);
const pins=Object.fromEntries(holes.map(h=>{
    const {id,label,x,z}=sheet.pins[h];
    return [h,{id,label,x,z}];
}));
process.stdout.write(JSON.stringify({id:sheet.id,day,pins})+'\n');
