import {holeByNumber} from '../course/catalog.mjs';
import {classifyScore} from '../core/scoring-highlights.mjs';

const feetInMetres=.3048;
const yardsInMetres=.9144;
const mphInMetresPerSecond=.44704;
const greatPuttFeet=20;
const greatHoleOutYards=20;
const numberPoint=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z);
const roundSize={three:3,nine:9,eighteen:18};

function verifiedFinish(history){
    const shot=history?.at(-1);
    const club=shot?.metrics?.club;
    if(shot?.outcome!=='holed'||typeof club!=='string'||!club.trim()||!numberPoint(shot.from)||!numberPoint(shot.to))return null;
    const dx=shot.to.x-shot.from.x,dz=shot.to.z-shot.from.z;
    const metres=Math.hypot(dx,dz);
    if(!Number.isFinite(metres)||metres<=0)return null;
    const putt=club==='Putter'&&shot.metrics.startingLie==='green';
    const distance=putt?metres/feetInMetres:metres/yardsInMetres;
    const great=putt?distance>=greatPuttFeet:club!=='Putter'&&distance>=greatHoleOutYards;
    const wind=shot.metrics.wind;
    let windAtShot;
    if(!putt&&numberPoint(wind)){
        const speed=Math.hypot(wind.x,wind.z);
        if(Number.isFinite(speed)&&speed>=mphInMetresPerSecond){
            const alongLine=(wind.x*dx+wind.z*dz)/(speed*metres);
            windAtShot={mph:Math.round(speed/mphInMetresPerSecond),direction:alongLine<-.65?'headwind':alongLine>.65?'tailwind':'crosswind'};
        }
    }
    return {putt,distance,unit:putt?'ft':'yds',club:club.trim().slice(0,36),great,...(windAtShot&&{wind:windAtShot})};
}

function hatTricks(scoredHoles){
    const streaks=[];
    let run=[];
    function closeRun(){
        if(run.length>=3)streaks.push(run);
        run=[];
    }
    for(const score of scoredHoles){
        if(score.strokes===score.par-1)run.push({hole:score.hole,strokes:score.strokes,par:score.par});
        else closeRun();
    }
    closeRun();
    return streaks;
}

// An earlier hole has shot details only when the saved round was verified by replay.
export function storiesForRound(mode,doc,{replayedFinishes}={}){
    const finish=verifiedFinish(doc.state?.history);
    if(mode==='ace'){
        if(doc.ace!==true&&doc.ace!==1)return [];
        const par=holeByNumber(doc.hole)?.par;
        return [{kind:'ace',hole:doc.hole,strokes:1,par,...(finish&&{finish})}];
    }
    const scores=[];
    const seen=new Set();
    for(const result of doc.results??[]){
        const par=holeByNumber(result.hole)?.par;
        if(!par||!Number.isInteger(result.hole)||seen.has(result.hole)||!Number.isInteger(result.strokes)||result.strokes<1)return [];
        seen.add(result.hole);
        scores.push({...result,par});
    }
    if(scores.length!==roundSize[mode])return [];
    if(doc.holes?.length&&doc.holes.some((hole,index)=>hole!==scores[index]?.hole))return [];
    const stories=[];
    for(const {hole,par,strokes,penalties} of scores){
        const score=classifyScore({par,strokes,penalties});
        const replayed=replayedFinishes?.get(hole);
        const shot=hole===doc.hole?finish:replayed?verifiedFinish([replayed]):null;
        if(score)stories.push({kind:score.card,hole,par,strokes,...(shot&&{finish:shot})});
        else if(shot?.great)stories.push({kind:shot.putt?'putt':'hole-out',hole,par,strokes,finish:shot});
    }
    for(const birdies of hatTricks(scores))stories.push({kind:'hat-trick',holes:birdies.map(({hole})=>hole),birdies});
    return stories;
}

const primaryPriority={ace:3,albatross:2,eagle:1};
export function selectTGNStories(stories,{through,period}){
    const from=period?new Date(Date.parse(through+'T12:00Z')-(period-1)*86400000).toISOString().slice(0,10):'';
    const inPeriod=stories.filter(story=>typeof story.name==='string'&&story.name.trim()&&story.date>=from&&story.date<=through);
    const lead=inPeriod.reduce((best,story,index)=>(primaryPriority[story.kind]??0)>(primaryPriority[inPeriod[best]?.kind]??0)?index:best,0);
    if(lead>0)inPeriod.unshift(...inPeriod.splice(lead,1));
    return inPeriod;
}
