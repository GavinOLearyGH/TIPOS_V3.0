const rate=(numerator,denominator)=>denominator?numerator/denominator:null;
const strokeModes=['three','nine','eighteen'];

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
