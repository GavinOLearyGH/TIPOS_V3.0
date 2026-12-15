import {holeByNumber} from '../course/catalog.mjs';
import {classifyScore} from '../core/scoring-highlights.mjs';

export const highlightModes=Object.freeze({ace:'Play 1',three:'Play 3',nine:'Play 9',eighteen:'Play 18',
    event:'Custom Events',tournament:'TIPmas Tournament',retry:'TIPmas Personal Best'});
export const dailyModes=['ace','three','nine','eighteen'];
const parFor=hole=>holeByNumber(hole)?.par;
const parse=x=>typeof x==='string'?JSON.parse(x):x;
const playerDay=r=>r.day+'|'+r.player;
const effectiveScore=({mode,date,name,hole,par,strokes,penalties,event})=>{
    const score=classifyScore({par,strokes,penalties});
    return score?{mode,date,name:name??null,hole,par,strokes,...(event&&{event}),...score}:null;
};

export function buildHighlights({rounds={},legacyAttempts=[],legacyScores=[],eventShots=[],through}){
    const buckets=new Map(),highlights=[];
    function bucket(date,mode){
        const key=date+'|'+mode;
        if(!buckets.has(key))buckets.set(key,{date,mode,shots:0,birdies:0,attempts:0,rateAces:0,withoutReplay:0,ambiguous:0,missing:0,aces:0,eagles:0,albatrosses:0});
        return buckets.get(key);
    }
    function score(row){
        const hit=effectiveScore(row);
        if(!hit)return;
        const b=bucket(row.date,row.mode);
        b.aces+=Number(hit.ace);b.eagles+=Number(hit.eagle);b.albatrosses+=Number(hit.albatross);
        highlights.push(hit);
    }
    function single({date,mode,name,hole,par,result,event,withoutReplay=false}){
        const b=bucket(date,mode);
        b.shots++;
        if(par===3){b.attempts++;b.rateAces+=Number(result.ace===true||result.ace===1);b.withoutReplay+=Number(withoutReplay);}
        if(!Number.isInteger(par))b.missing++;
        if(result.ace===true||result.ace===1)score({date,mode,name,hole,par,strokes:1,penalties:0,event});
    }
    const primary=new Set((rounds.ace??[]).map(playerDay));
    for(const mode of dailyModes)for(const r of rounds[mode]??[]){
        const date=r.day,d=parse(r.document),shots=d.shots??[];
        if(mode==='ace'){
            if(r.status!=='completed')continue;
            single({date,mode,name:r.name,hole:d.hole,par:parFor(d.hole),result:d,withoutReplay:shots.length===0});continue;
        }
        const recorded=shots.filter(shot=>Number.isInteger(shot?.hole));
        if(recorded.length)bucket(date,mode).shots+=recorded.length;
        const observed=new Set(recorded.map(shot=>shot.hole));
        const done=new Set();
        for(const h of d.results??[]){
            if(done.has(h.hole))continue;
            done.add(h.hole);
            const par=parFor(h.hole);
            if(h.strokes===par-1)bucket(date,mode).birdies++;
            if(par===3&&!observed.has(h.hole)){bucket(date,mode).missing++;}
            if(h.strokes===1&&h.penalties===0&&par===3&&observed.has(h.hole))bucket(date,mode).rateAces++;
            score({date,mode,name:r.name,hole:h.hole,par,strokes:h.strokes,penalties:h.penalties});
        }
        for(const h of observed)if(parFor(h)===3)bucket(date,mode).attempts++;
    }
    const posted=new Map(legacyScores.map(r=>[playerDay(r),r]));
    const legacy=new Map(legacyAttempts.map(r=>[playerDay(r),r]));
    for(const id of new Set([...legacy.keys(),...posted.keys()])){
        if(primary.has(id))continue;
        const r=legacy.get(id),p=posted.get(id),date=(r??p).day;
        // Legacy Play 1 was a par-3-only format. Rows with an ambiguous out/null
        // result can be start reservations, so they must not dilute the rate.
        if(!p&&Number(r?.ace)!==1&&!(r?.outcome==='in-play'&&r.mm!=null)){
            bucket(date,'ace').ambiguous++;continue;
        }
        single({date,mode:'ace',name:p?.name,hole:null,par:3,result:{ace:Number(p?.ace??r?.ace??0)},withoutReplay:true});
    }
    for(const entry of eventShots){
        const {date,mode,event,hole,par,name,result}=entry;
        single({date,mode,name,hole,par,result,event,withoutReplay:!(result.session?.shots?.length)});
    }
    const days=[...buckets.values()].sort((a,b)=>a.date.localeCompare(b.date)||a.mode.localeCompare(b.mode));
    return {through,days,highlights:highlights.sort((a,b)=>b.date.localeCompare(a.date)||a.mode.localeCompare(b.mode))};
}
export function selectHighlights(data,{through=data.through,period=7,mode='daily'}={}){
    const from=period===0?'0000-00-00':new Date(Date.parse(through+'T00:00Z')-(period-1)*86400000).toISOString().slice(0,10);
    const matches=r=>r.date>=from&&r.date<=through&&(mode==='all'||(mode==='daily'?dailyModes.includes(r.mode):mode===r.mode));
    const rows=data.days.filter(matches),totals={shots:0,birdies:0,attempts:0,rateAces:0,withoutReplay:0,ambiguous:0,missing:0,aces:0,eagles:0,albatrosses:0};
    for(const row of rows)for(const key of Object.keys(totals))totals[key]+=row[key]??0;
    return {...totals,rate:totals.attempts?totals.rateAces/totals.attempts:null,
        first:rows.find(r=>r.attempts)?.date??null,last:rows.findLast(r=>r.attempts)?.date??null,
        highlights:data.highlights.filter(matches)};
}
