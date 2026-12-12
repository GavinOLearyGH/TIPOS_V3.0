// Preview only. This module is not imported by the Daily Challenge or Events.
const DAY_MS=86_400_000;
export const rehearsalSpeeds=[11,14,10,13,12,9,14,11,13,10,14,12,9,13];
export const balanceRules={left:3,centerMaximum:10,right:3,front:2,middle:2,back:2};

export function dayAt(day,offset){
    const time=Date.parse(day+'T00:00:00Z');
    if(!/^\d{4}-\d\d-\d\d$/.test(day)||!Number.isFinite(time)||!Number.isInteger(offset)||
        new Date(time).toISOString().slice(0,10)!==day) throw Error('Expected calendar day and whole-day offset');
    return new Date(time+offset*DAY_MS).toISOString().slice(0,10);
}
function tie(seed){
    let hash=2166136261;
    for(const c of seed)hash=Math.imul(hash^c.charCodeAt(0),16777619);
    hash^=hash>>>16;hash=Math.imul(hash,0x21f0aaad);hash^=hash>>>15;hash=Math.imul(hash,0x735a2d97);hash^=hash>>>15;
    return (hash>>>0)/2**32;
}
const sides=['left','center','right'],depths=['front','middle','back'];
const minimum={left:balanceRules.left,right:balanceRules.right,front:balanceRules.front,middle:balanceRules.middle,back:balanceRules.back};
function chooseSheet(rows,play3){
    const picks={};
    const use={left:0,center:0,right:0,front:0,middle:0,back:0},tucked=[0,0];
    const possible=Array.from({length:rows.length+1},()=>Object.fromEntries(Object.keys(minimum).map(k=>[k,0])));
    for(let i=rows.length-1;i>=0;i--)
        for(const k of Object.keys(minimum))possible[i][k]=possible[i+1][k]+Number(rows[i].options.some(p=>p.side===k||p.depth===k));
    const failed=new Set();
    function fill(i,threeTucked){
        if(Object.keys(minimum).some(k=>use[k]+possible[i][k]<minimum[k]))return false;
        if(i===rows.length)return true;
        const state=[i,...sides.map(k=>use[k]),...depths.map(k=>use[k]),...tucked,threeTucked].join(',');
        if(failed.has(state))return false;
        const {hole,options,cost}=rows[i],nine=hole<=9?0:1,inThree=play3.includes(hole);
        const score=p=>cost(p)+use[p.side]*.11+use[p.depth]*.065;
        const ordered=[...options].sort((a,b)=>score(a)-score(b)||a.id.localeCompare(b.id));
        for(const p of ordered){
            const isTucked=p.style==='Tucked';
            if(p.side==='center'&&use.center>=balanceRules.centerMaximum)continue;
            if(isTucked&&(tucked[nine]>=3||(inThree&&threeTucked>=1)))continue;
            use[p.side]++;use[p.depth]++;
            if(isTucked)tucked[nine]++;
            picks[hole]=p.id;
            if(fill(i+1,threeTucked+Number(isTucked&&inThree)))return true;
            delete picks[hole];use[p.side]--;use[p.depth]--;
            if(isTucked)tucked[nine]--;
        }
        failed.add(state);return false;
    }
    return fill(0,0)?{pins:picks,tucked,balance:use}:null;
}
export function buildSheets({holes,start,length,setup,seed}){
    const days=[],last=new Map(),aceLast=new Map(),use=new Map();
    for(let offset=0;offset<length;offset++){
        const date=dayAt(start,offset),detail=setup(date,offset);
        const rows=holes.map(h=>{
            const hole=h.number,featured=detail.play1===hole;
            const options=h.candidates.filter(p=>!p.edgeReview&&p.maxStimp>=detail.stimp&&p.id!==last.get(hole)&&(!featured||p.id!==aceLast.get(hole)));
            const count=p=>use.get(hole+':'+p.id)??0;
            const cost=p=>count(p)*.51+(p.style==='Tucked'?.22:0)+tie(seed+':'+date+':'+hole+':'+p.id)*.9;
            return {hole,options,cost};
        }).sort((a,b)=>a.options.length-b.options.length||tie(seed+date+a.hole)-tie(seed+date+b.hole));
        const sheet=chooseSheet(rows,detail.play3);
        if(!sheet)throw Error('No balanced Springhaven pin sheet for '+date);
        for(const [number,id] of Object.entries(sheet.pins)){
            const hole=Number(number),key=hole+':'+id;
            last.set(hole,id);
            if(detail.play1===hole)aceLast.set(hole,id);
            use.set(key,(use.get(key)??0)+1);
        }
        days.push({date,...detail,...sheet});
    }
    return days;
}
