// Preview only. This module is not imported by the Daily Challenge or Events.
const DAY_MS=86_400_000;
export const rehearsalSpeeds=[11,14,10,13,12,9,14,11,13,10,14,12,9,13];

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
export function buildSheets({holes,start,length,setup,seed}){
    const days=[], last=new Map(), aceLast=new Map(), use=new Map();
    for(let offset=0;offset<length;offset++){
        const date=dayAt(start,offset);
        const detail=setup(date,offset);
        const useTucked=[0,0], pins={};
        let useTuckedThree=0;
        const sequence=[...holes].sort((a,b)=>tie(seed+date+a.number)-tie(seed+date+b.number));
        for(const h of sequence){
            const hole=h.number, side=hole<=9?0:1, featured=detail.play1===hole, inThree=detail.play3.includes(hole);
            const safe=h.candidates.filter(p=>p.maxStimp>=detail.stimp&&p.id!==last.get(hole)&&(!featured||p.id!==aceLast.get(hole)));
            // Forbid more than three tucked pins per nine. The candidate audit
            // guarantees enough non-tucked candidates on each hole for this.
            const options=safe.filter(p=>p.style!=='Tucked'||(useTucked[side]<3&&(!inThree||useTuckedThree<1)));
            if(!options.length)throw Error('No eligible alternate for hole '+hole+' on '+date);
            const count=p=>use.get(hole+':'+p.id)??0;
            const cost=p=>count(p)*.51+(p.style==='Tucked'?.22:0)+tie(seed+':'+date+':'+hole+':'+p.id)*.9;
            options.sort((a,b)=>cost(a)-cost(b)||a.id.localeCompare(b.id));
            const chosen=options[0];
            if(chosen.style==='Tucked'){useTucked[side]++;if(inThree)useTuckedThree++;}
            last.set(hole,chosen.id);
            if(featured)aceLast.set(hole,chosen.id);
            use.set(hole+':'+chosen.id,count(chosen)+1);
            pins[hole]=chosen.id;
        }
        days.push({date,...detail,pins,tucked:useTucked});
    }
    return days;
}
