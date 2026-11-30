import {clamp,clubs} from './physics.mjs';
import {clubLie} from './club-lie.mjs';
export function executionWindow(club,power,lie='fairway',precision=false){
    if(club==='Putter')return 1;
    const long=(clubs[club]?.carry??100)>170;
    const base=clamp(.48-.25*power**2-(long?.07:0)-(lie==='heavy'?.08:lie==='rough'?.04:0),.10,.48);
    const high=clamp((power-.9)/.1,0,1);return base*(1-.35*high*high*(3-2*high))*clubLie(club,lie).window*(precision?.53:1);
}
export function strikeRate(power){
    const high=clamp((power-.9)/.1,0,1);
    return 1+.10*high*high*(3-2*high);
}
export function perfectTimingWindow(club,power,lie){
    return club==='Driver'&&power===1&&lie==='teed'?.05:0;
}
export function strikePosition(elapsed){return -Math.cos(Math.max(0,elapsed)*Math.PI*2/1400);}
export function resolveExecution(club,power,position=0,lie='fairway',precision=false){
    if(club==='Putter')return {heading:0,power,label:'Putt',error:0};
    const zone=executionWindow(club,power,lie),signed=Math.sign(position)*clamp((Math.abs(position)-zone)/(1-zone),0,1);
    const error=Math.abs(signed);
    const miss=precision?clamp((Math.abs(position)-executionWindow(club,power,lie,true))/.45,0,1):0;
    const releaseMiss=miss*miss*(3-2*miss);
    const carry=clubs[club]?.carry??100;
    const curveScale=carry>170?.0013:carry>110?.0008:.0003;
    // Preserve forgiveness at the clean-zone boundary, then progressively
    // amplify direction and curvature. Controlled swings reduce both effects.
    // Keep contact power/spin/lift penalties independent of this lateral ramp.
    const effort=(.55+.45*power**2)*clubLie(club,lie).miss;
    const direction=signed*(1+1.25*error)*effort;
    const curvature=signed*(1+1.5*error)*effort;
    const window=perfectTimingWindow(club,power,lie);
    const bonus=window?Math.max(0,1-Math.abs(position)/window):0;
    // At the center, 2.7% more launch speed adds about 10 yards of calm carry.
    return {speedScale:1+.027*bonus,heading:direction*.045,power:power*(1-.12*error**1.3),error,releaseMiss,
        curve:curvature*curveScale,spin:precision?1-.65*releaseMiss:1-.4*error,lift:1-.08*error,
        label:bonus?'Perfect timing':error===0?(miss?'Reduced check':'Clean strike'):(signed<0?'Early · draws left':'Late · fades right')+' · reduced spin'};
}
