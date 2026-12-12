import {practiceQuery,practiceStimp} from '../../pin-review/practice-setup.mjs?v=2';

export async function readRehearsal(){
    const url=new URL('../../pin-review/data.json?v=2',import.meta.url);
    const response=await fetch(url,{signal:AbortSignal.timeout(5000)});
    if(!response.ok)throw Error('The Pin Sheet rehearsal could not be loaded.');
    const data=await response.json();
    if(!Array.isArray(data.days)||!data.days.length||data.holes?.length!==18)throw Error('The Pin Sheet rehearsal is incomplete.');
    return data;
}
export function alignSampleSetup(sample,days){
    const byDate=new Map(days.map(day=>[day.date,day]));
    return sample.setup.map(record=>{
        const day=byDate.get(record.date);
        if(!day)return record;
        const band=day.stimp<=10?'Slow':day.stimp<=12?'Medium':'Fast';
        return {...record,stimp:record.title==='Today'?'Stimp '+day.stimp+' · '+band:record.stimp,
            lineup:{ace:[day.play1],three:day.play3,nine:Array.from({length:9},(_,i)=>i+1),eighteen:Array.from({length:18},(_,i)=>i+1)}};
    });
}
export function rehearsalPracticeURL(day,hole,pin,stimp){
    const url=new URL('../../pin-review/practice.html',import.meta.url);
    url.search=practiceQuery(day,hole,pin,practiceStimp(stimp));
    url.searchParams.set('from','admin');
    return url;
}
