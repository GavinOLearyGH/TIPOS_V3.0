import {compareThree} from '../core/competition.mjs';
import {holeByNumber} from '../course/catalog.mjs';

const modes={nine:{holes:9,low:-3,clean:-2},eighteen:{holes:18,low:-4,clean:-1}};
function qualifyingRound(row){
    const rules=modes[row.mode],doc=row.document;
    if(!rules||row.status!=='completed'||row.posted==null||!row.name?.trim()||
        doc?.status!=='completed'||doc.kind!==row.mode||doc.results?.length!==rules.holes)return null;
    const scorecard=doc.results.map(({hole,strokes})=>({hole,strokes,par:holeByNumber(hole)?.par}));
    if(new Set(scorecard.map(({hole})=>hole)).size!==rules.holes||scorecard.some(({strokes,par})=>
        !Number.isInteger(strokes)||strokes<1||!par))return null;
    const par=scorecard.reduce((total,hole)=>total+hole.par,0);
    const total=scorecard.reduce((total,hole)=>total+hole.strokes,0);
    const bogeyFree=scorecard.every(hole=>hole.strokes<=hole.par);
    const relative=total-par;
    if(relative>rules.low&&!(bogeyFree&&relative<=rules.clean))return null;
    return {name:row.name,device:row.device,total,par,bogeyFree,scorecard,
        tieValid:doc.tieValid===true&&Number.isInteger(doc.tieMM)&&doc.tieMM>=0,tieMM:doc.tieMM};
}

// Input comes from visible, posted official attempts for the same challenge day.
export function roundOfDay(day,rows,{through=day}={}){
    for(const mode of ['eighteen','nine']){
        const rounds=rows.filter(row=>row.day===day&&row.mode===mode)
            .map(qualifyingRound).filter(Boolean).sort(compareThree);
        if(!rounds.length)continue;
        const winner=rounds[0];
        const leaders=rounds.filter(row=>compareThree(winner,row)===0)
            .map(({name,device,bogeyFree,scorecard})=>({name,device,bogeyFree,scorecard}));
        return {kind:'round-of-day',date:day,mode,name:leaders.map(row=>row.name).join(' & '),
            strokes:winner.total,par:winner.par,provisional:day===through,leaders};
    }
    return null;
}
