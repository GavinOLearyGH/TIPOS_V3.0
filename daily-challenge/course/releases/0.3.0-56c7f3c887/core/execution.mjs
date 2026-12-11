import {clamp,clubs,strike} from './physics.mjs';
import {clubLie,contactProfile} from './club-lie.mjs';
// Full-power window targets before compressing the range of bar widths.
const fullPowerWindows={
    '3 Wood':72,'4 Hybrid':75,'3 Iron':73,'4 Iron':78,'5 Iron':84,'6 Iron':92,
    '7 Iron':100,'8 Iron':100,'9 Iron':93,PW:88,GW:82,SW:76,LW:70
};
// Pull ordinary windows toward a 22% bar while preserving their ordering.
const compressWindow=width=>.22+(width-.22)*.62;
function trimWideWindow(width){
    const trim=clamp((width-.24)/.14,0,1)*.10;
    return width*(1-trim);
}
const middleIrons=new Set(['7 Iron','8 Iron']);
const smoothStep=t=>t*t*(3-2*t);
const powerRamp=(power,start,end)=>smoothStep(clamp((power-start)/(end-start),0,1));
export const overdriveMax=1.10;
export const canDriverOverdrive=(club,lie)=>club==='Driver'&&lie==='teed';
export const isDriverOverdrive=(club,power,lie)=>canDriverOverdrive(club,lie)&&power>1&&power<=overdriveMax;

function originalWindow(club,power,lie,precision=false){
    if(club==='Putter')return 1;
    const long=(clubs[club]?.carry??100)>170;
    const liePenalty=lie==='heavy'?.08:lie==='rough'?.04:0;
    const base=clamp(.48-.25*power**2-(long?.07:0)-liePenalty,.10,.48);
    const high=powerRamp(power,.9,1);
    const legacy=base*(1-.35*high)*clubLie(club,lie).window;
    if(precision)return trimWideWindow(compressWindow(legacy*.53*.95));
    if(club==='Driver')return legacy;

    const target=fullPowerWindows[club];
    if(!target)return trimWideWindow(compressWindow(legacy));
    const fullWidth=Math.sin(target*Math.PI*strikeRate(1)/1400);
    const fullLieScale=lie==='heavy'?.8:lie==='rough'?.9:1;
    const middleBonus=middleIrons.has(club)?.012+.009*powerRamp(power,.75,.9):0;
    const blend=powerRamp(power,.9,1);
    const width=(base+middleBonus)*(1-blend)+fullWidth*fullLieScale*blend;
    return trimWideWindow(compressWindow(width)*clubLie(club,lie).window);
}
function baselineExecutionWindow(club,power,lie='fairway',precision=false,regular=true){
    const existing=originalWindow(club,power,lie,precision);
    if(!regular||precision||power<=.75||!Object.hasOwn(fullPowerWindows,club))return existing;

    // Blend from the controlled-swing window into the tighter full-power window.
    const blend=powerRamp(power,.75,1);
    const controlled=originalWindow(club,.75,lie);
    const fullPower=originalWindow(club,1,lie)*.73;
    return Math.min(existing,controlled+(fullPower-controlled)*blend);
}
export function executionWindow(club,power,lie='fairway',precision=false,regular=true){
    const overdrive=regular&&!precision&&isDriverOverdrive(club,power,lie);
    const width=baselineExecutionWindow(club,overdrive?1:power,lie,precision,regular);
    return regular&&!precision&&club!=='Putter'?width*.94*(overdrive?.52:1):width;
}
export function strikeRate(power,precision=false,lie='fairway'){
    const stockRate=1+.10*powerRamp(power,.9,1);
    if(!precision&&power>1&&power<=overdriveMax)return stockRate*1.15;
    return precision?stockRate*(lie==='heavy'?1.06:1.12):stockRate;
}
export function perfectTimingWindow(club,power,lie){
    return club==='Driver'&&power===1&&lie==='teed'?.05:0;
}
// Visual reward only. The middle half of the clean Overdrive band earns it.
export function perfectOverdriveWindow(club,power,lie){
    return isDriverOverdrive(club,power,lie)?executionWindow(club,power,lie)*.5:0;
}
export const isPerfectOverdrive=(club,power,lie,position)=>Math.abs(position)<perfectOverdriveWindow(club,power,lie);
export function strikePosition(elapsed){return -Math.cos(Math.max(0,elapsed)*Math.PI*2/1400);}
export function resolveExecution(club,power,position=0,lie='fairway',precision=false,regular=true){
    if(club==='Putter')return {heading:0,power,label:'Putt',error:0};
    const overdrive=regular&&!precision&&isDriverOverdrive(club,power,lie);
    const basePower=overdrive?1:power;
    const extra=overdrive?clamp((power-1)/(overdriveMax-1),0,1):0;
    const risk=overdrive?.7+.3*extra:0;
    const zone=executionWindow(club,power,lie,false,regular&&!precision);
    const signed=Math.sign(position)*clamp((Math.abs(position)-zone)/(1-zone),0,1);
    const error=Math.abs(signed);
    const miss=precision?clamp((Math.abs(position)-executionWindow(club,power,lie,true))/.45,0,1):0;
    const releaseMiss=miss*miss*(3-2*miss);
    const carry=clubs[club]?.carry??100;
    const curveScale=carry>170?.0013:carry>110?.0008:.0003;
    // Preserve forgiveness at the clean-zone boundary, then progressively
    // amplify direction and curvature. Controlled swings reduce both effects.
    // Keep contact power/spin/lift penalties independent of this lateral ramp.
    const effort=(.55+.45*basePower**2)*clubLie(club,lie).miss;
    const lateral=regular&&!precision?1.1:1;
    const direction=lateral*signed*(1+1.25*error)*effort;
    const curvature=lateral*signed*(1+1.5*error)*effort;
    const window=perfectTimingWindow(club,power,lie);
    const bonus=window?Math.max(0,1-Math.abs(position)/window):0;
    // The extra pull earns speed through contact, not raw power. At the edge
    // of the smaller window the bonus is gone, even at maximum overdrive.
    const extraSpeed=.044*extra*Math.max(0,1-Math.abs(position)/zone)**.85;
    const missLabel=signed<0?'Early · draws left':'Late · fades right';
    // At the center, 2.7% more launch speed adds about 10 yards of calm carry.
    return {speedScale:1+.027*bonus+extraSpeed,heading:direction*.045*(1+.5*risk),
        power:basePower*(1-.12*error**1.3-.12*risk*error**1.15),error,releaseMiss,
        curve:curvature*curveScale*(1+.65*risk),spin:precision?1-.65*releaseMiss:1-.4*error-.24*risk*error,
        lift:1-.08*error,
        label:overdrive?(error?'Overdrive miss · '+missLabel+' · reduced spin':'Overdrive · Clean strike'):
            bonus?'Perfect timing':error===0?(miss?'Reduced check':'Clean strike'):missLabel+' · reduced spin'};
}

// Both play surfaces apply the same contact result to the actual launch.
export function launchContact(point,ground,club,heading,lie,contact,{shortShot=null,precision=false,texasWedge=false}={}){
    const ball=strike(point,ground,club,contact.power,heading+contact.heading,lie.surface,
        contactProfile(club,lie),contact.profile??shortShot,contact.speedScale,texasWedge);
    if(precision){
        ball.cleanSpin=ball.spin;
        ball.releaseMiss=contact.releaseMiss;
    }
    ball.spin*=contact.spin??1;
    ball.lift*=(contact.lift??1)*clubLie(club,lie).lift;
    ball.curve=contact.curve??0;
    return ball;
}
