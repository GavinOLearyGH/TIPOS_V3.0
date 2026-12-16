const rate=(numerator,denominator)=>denominator?numerator/denominator:null;
const strokeModes=['three','nine','eighteen'];
const roundSize={three:3,nine:9,eighteen:18};
const scoreBands=[
    ['Under par',-1],['Even par',0],['+1 to +3',3],['+4 to +6',6],['+7 or more',Infinity]
];

export function summarizePlayOne(attempts,hole='all'){
    let shots=0,aces=0,water=0,out=0,posted=0,sum=0,closestNonAce=null;
    const distances=[];
    for(const attempt of attempts){
        if(hole!=='all'&&attempt.hole!==Number(hole))continue;
        shots++;
        if(attempt.posted)posted++;
        if(attempt.outcome==='water'){water++;continue;}
        if(attempt.outcome==='out'){out++;continue;}
        if(attempt.outcome!=='in-play')continue;
        if(attempt.ace)aces++;
        const mm=attempt.ace?0:attempt.distanceMm;
        if(!Number.isFinite(mm)||mm<0)continue;
        distances.push(mm);
        sum+=mm;
        if(!attempt.ace&&(closestNonAce===null||mm<closestNonAce))closestNonAce=mm;
    }
    distances.sort((a,b)=>a-b);
    const measured=distances.length,mid=Math.floor(measured/2);
    return {shots,posted,aces,water,out,measured,closestNonAce,aceRate:rate(aces,shots),outRate:rate(water+out,shots),
        averageMm:rate(sum,measured),medianMm:measured?(distances[mid]+distances[Math.floor((measured-1)/2)])/2:null};
}

export function summarizeHoles(course,rounds,mode='all',order='hole'){
    const byHole=new Map(course.map(({hole,par})=>[hole,{hole,par,plays:0,strokes:0,toPar:0,parOrBetter:0,penalties:0}]));
    for(const round of rounds){
        if(!strokeModes.includes(round.mode)||(mode!=='all'&&mode!==round.mode))continue;
        for(const result of round.card){
            const row=byHole.get(result.hole);
            if(!row)continue;
            row.plays++;
            row.strokes+=result.strokes;
            row.toPar+=result.strokes-row.par;
            row.parOrBetter+=Number(result.strokes<=row.par);
            row.penalties+=result.penalties;
        }
    }
    const rows=[...byHole.values()].map(row=>({...row,avgToPar:rate(row.toPar,row.plays),
        parOrBetterRate:rate(row.parOrBetter,row.plays),penaltiesPer100:rate(row.penalties*100,row.plays)}));
    const metric={average:'avgToPar',total:'toPar',plays:'plays'}[order];
    return metric?rows.sort((a,b)=>Number(Boolean(b.plays))-Number(Boolean(a.plays))||b[metric]-a[metric]||a.hole-b.hole):rows;
}

export function summarizeRoundPerformance(course,rounds,mode){
    const pars=new Map(course.map(({hole,par})=>[hole,par]));
    const distribution=scoreBands.map(([label])=>({label,count:0}));
    const size=roundSize[mode];
    let completed=0,scored=0,toPar=0,parOrBetter=0;
    for(const round of rounds){
        if(!size||round.mode!==mode||round.complete!==true||round.eventId)continue;
        completed++;
        const card=round.card;
        if(!Array.isArray(card)||card.length!==size||new Set(card.map(row=>row?.hole)).size!==size||
            !card.every(row=>pars.has(row?.hole)&&Number.isInteger(row.strokes)&&row.strokes>0))continue;
        const score=card.reduce((total,row)=>total+row.strokes-pars.get(row.hole),0);
        scored++;
        toPar+=score;
        parOrBetter+=Number(score<=0);
        distribution[scoreBands.findIndex(([,upper])=>score<=upper)].count++;
    }
    return {completed,scored,averageToPar:rate(toPar,scored),parOrBetter,distribution};
}
