import {turfWetness,greenFirmness} from './daily-weather.mjs';
import {createWind} from './wind.mjs';
import {relativeWind} from './wind-setup.mjs';
import {isDriverOverdrive,resolveExecution} from './execution.mjs';
import {chipProfile,chipUnavailable,resolveChipContact} from './short-game.mjs';
import {shotLie,clubLie,contactProfile} from './club-lie.mjs';
import {clubs,calibrateClub,newBall,strike,advance,stepTime,windVector,flightProfile,texasWedgeRange} from './physics.mjs';

// Carry targets for the first course prototype. Existing iron calibration is reused.
for(const [name,carry,loft,apex,roll] of [
    ['Driver',230,10,85,.72],['3 Wood',210,12,80,.77],['4 Hybrid',190,15,78,.8]
]){
    const config={carry,loft,apex,roll,lift:.0018};
    calibrateClub(config);
    clubs[name]=config;
}
export const texasWedgeLabel='Texas Wedge';
export {texasWedgeRange};
export const fullBag=['Driver','3 Wood','4 Hybrid','4 Iron','5 Iron','6 Iron','7 Iron','8 Iron','9 Iron','PW','GW','SW','LW','Putter'];

const shortShots={
    run:{label:'Chip & Run',launchScale:.47,speedScale:.62,spinScale:.35,rollScale:1.85,fringeRelease:.59},
    soft:{label:'Soft Landing',launchScale:1.08,speedScale:.64,spinScale:1.05,rollScale:1.30,landingRelease:.28}
};

export function canPlayShortShot(club,lie,ball,pin,useNewChips=false){
    // Keep the 35-yard limit for legacy chip profiles and earlier ranked rules.
    const range=useNewChips?50:35;
    return !lie.teed&&['fairway','surround','rough'].includes(lie.surface)
        &&clubs[club]?.carry<=135&&Math.hypot(pin.x-ball.x,pin.z-ball.z)<=range*.9144;
}

export function estimateShortCarry(club,power,lie,shotType){
    const profile=chipProfile(shotType)??shortShots[shotType];
    const ball=strike({x:0,z:0},()=>0,club,power,0,lie.surface,contactProfile(club,lie),profile);
    const speed=Math.hypot(ball.vx,ball.vy);
    return flightProfile(speed,Math.atan2(ball.vy,ball.vx),ball.lift).x;
}

export function createRound(course,{tee=course.tees[0].id,pin=course.pins[0].id,
    windDirection=0,windMph=0,greenSpeed=1,windProfile=null,windTick=0,dailyWeather,allowDriverOverdrive=false,allowChipShots=false,allowTexasWedge=true}={}){
    const startingTee=course.tees.find(item=>item.id===tee);
    const startingPin=course.pins.find(item=>item.id===pin);
    if(!startingTee||!startingPin)throw Error('Unknown tee or pin');
    const weather=windProfile?createWind(windProfile):null;
    greenSpeed=Number.isFinite(Number(greenSpeed))&&Number(greenSpeed)>0?Number(greenSpeed):1;
    const settings={pin:{...startingPin},wind:relativeWind(windDirection,windMph,course.bearing??0),greenSpeed,wetness:turfWetness(dailyWeather),firmness:greenFirmness(dailyWeather)};
    const initialWindTick=Number(windTick);
    const state={teed:true,ball:newBall(startingTee,course.ground),strokes:0,penalties:0,history:[],complete:false,windTick:Number.isFinite(initialWindTick)?Math.max(0,Math.floor(initialWindTick)):0};
    if(weather)settings.wind=weather.sample(state.windTick*stepTime,course.bearing??0);
    let from,measurement,fromTeed;
    const getLie=()=>shotLie(course,state,startingTee);
    const texasWedgeReady=(lie=getLie())=>Boolean(allowTexasWedge&&!lie.teed&&
        ['fairway','surround','rough','sand','tee','path','bridge'].includes(lie.surface)&&
        course.withinGreenRange?.(state.ball,texasWedgeRange));
    const precisionShot=(club,shotType)=>club==='LW'&&shotType!=='run'&&!chipProfile(shotType)&&!getLie().teed&&
        Math.hypot(state.ball.x-settings.pin.x,state.ball.z-settings.pin.z)<=50*.9144;
    function hit(club,power,heading,position=0,shotType=''){
        if(!Number.isFinite(position)||Math.abs(position)>1)return false;
        if(state.complete||!['rest'].includes(state.ball.mode))return false;
        if(!fullBag.includes(club)||!Number.isFinite(power)||power<.025||!Number.isFinite(heading))return false;
        const lie=getLie(),profile=lie.profile,suitability=clubLie(club,lie);
        if(power>1&&(!allowDriverOverdrive||shotType||!isDriverOverdrive(club,power,lie.id)))return false;
        const chip=chipProfile(shotType);
        if(chip&&(!allowChipShots||chipUnavailable(shotType,club,lie)))return false;
        const shortShot=chip??(Object.hasOwn(shortShots,shotType)?shortShots[shotType]:null);
        if(shotType!==''&&(!shortShot||!canPlayShortShot(club,lie,state.ball,settings.pin,Boolean(chip))))return false;
        const texasWedge=club==='Putter'&&texasWedgeReady(lie);
        from={x:state.ball.x,z:state.ball.z};
        const precision=precisionShot(club,shotType);
        fromTeed=lie.teed;state.teed=false;
        const contact=chip?resolveChipContact(shotType,power,position,lie):
            resolveExecution(club,power,position,lie.id,precision,!shortShot);
        state.ball=strike(from,course.ground,club,contact.power,heading+contact.heading,lie.surface,
            contactProfile(club,lie),contact.profile??shortShot,contact.speedScale,texasWedge);
        if(precision){
            state.ball.cleanSpin=state.ball.spin;
            state.ball.releaseMiss=contact.releaseMiss;
        }
        state.ball.spin*=contact.spin??1;
        state.ball.lift*=(contact.lift??1)*suitability.lift;
        state.ball.curve=contact.curve??0;
        measurement={club,power,...((shortShot||texasWedge)&&{shotType:texasWedge?texasWedgeLabel:shortShot.label}),wind:weather?{...weather.setup,releaseTick:state.windTick,x:settings.wind.x,z:settings.wind.z}:null,contact:contact.label+(suitability.note?' · '+suitability.note:''),startingLie:course.surface(from.x,from.z),
            startingLieLabel:profile?profile.featureName+' · '+profile.label:null,
            carry:0,bounceRoll:0,landed:club==='Putter'};
        state.strokes++;
        return true;
    }
    function step(){
        if(state.complete)return;
        if(weather){state.windTick++;settings.wind=weather.sample(state.windTick*stepTime,course.bearing??0);}
        if(!['air','roll','drop'].includes(state.ball.mode))return;
        const previous={x:state.ball.x,z:state.ball.z};
        advance(state.ball,course,settings,stepTime);
        const travel=Math.hypot(state.ball.x-previous.x,state.ball.z-previous.z);
        // Horizontal travel before first contact is carry; all subsequent hops,
        // roll and rollback count as bounce + roll. Putts start on the ground.
        measurement[measurement.landed?'bounceRoll':'carry']+=travel;
        if(state.ball.firstContact)measurement.landed=true;
        if(['air','roll','drop'].includes(state.ball.mode))return;
        if(state.ball.mode==='rest'&&course.isOutOfBounds?.(state.ball.x,state.ball.z))state.ball.mode='out';
        const outcome=state.ball.mode;
        const {landed,...metrics}=measurement;
        metrics.total=metrics.carry+metrics.bounceRoll;
        metrics.netDistance=Math.hypot(state.ball.x-from.x,state.ball.z-from.z);
        metrics.firstContact=state.ball.firstContact?{...state.ball.firstContact}:null;
        state.history.push({from,to:{x:state.ball.x,z:state.ball.z},outcome,metrics});
        if(outcome==='holed')state.complete=true;
        if(['out','water'].includes(outcome)){
            // Stroke and distance for OB. Water relief can be supplied by a hole.
            const relief=outcome==='water'&&course.waterRelief?course.waterRelief(from,state.ball):from;
            state.penalties++;state.strokes++;
            state.ball=newBall(relief,course.ground);
            state.teed=fromTeed&&Math.hypot(relief.x-from.x,relief.z-from.z)<.05;
        }
    }
    return {state,settings,hit,step,getLie,precisionShot,texasWedgeReady};
}
