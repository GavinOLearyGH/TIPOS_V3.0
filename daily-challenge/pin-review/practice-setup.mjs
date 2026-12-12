// The ordinary practice engine is reused without changing any immutable build.
export const pagesEngine='0.3.0-8aba67a8d8';
export const practiceSpeeds=Object.freeze({9:'.8',10:'.9',11:'1',12:'1.1',13:'1.24',14:'1.34'});
export const defaultStimp=11;
export function practiceStimp(value){
    return Object.hasOwn(practiceSpeeds,value)?Number(value):defaultStimp;
}
export function practiceRequest(data,params){
    const day=data.days.find(d=>d.date===params.get('day'))??data.days[0];
    const hole=data.holes.find(h=>String(h.number)===params.get('hole'))??data.holes.find(h=>h.number===day.play1);
    if(!hole)throw Error('This rehearsal hole is unavailable.');
    const pin=hole.candidates.find(p=>p.id===params.get('cup'))??hole.candidates.find(p=>p.id===day.pins[hole.number]);
    if(!pin)throw Error('This rehearsal cup is unavailable.');
    return {day,hole,pin,stimp:practiceStimp(params.get('stimp'))};
}
export function practiceQuery(date,number,cup,stimp){
    return new URLSearchParams({day:date,hole:number,cup,stimp:practiceStimp(stimp)});
}
export function enginePracticeQuery(launch,tee,pinId){
    // Build this from scratch. Never forward mode, ace, official, series,
    // cross, forecast or other inputs that can alter the ordinary engine mode.
    return new URLSearchParams({hole:launch.hole.number,tee,pin:pinId,
        windAngle:'0',mph:'0',windSeed:'springhaven-pin-practice-v1',speed:practiceSpeeds[launch.stimp],theme:'springhaven'});
}
export function putCandidateOnPracticeCourse(course,pin){
    const tee=course.tees.find(t=>t.id===(course.number===6?'middle':'rawlins'));
    if(!tee)throw Error('The fixed practice tee is unavailable.');
    if(!Number.isFinite(pin.x)||!Number.isFinite(pin.z)||course.surface(pin.x,pin.z)!=='green'||
        course.isOutOfBounds(pin.x,pin.z)||!Number.isFinite(course.ground(pin.x,pin.z)))throw Error('The rehearsal cup is not on this engine’s green.');
    // createConnectedCourse returns a shallow copy. Adding to this shared pin
    // array lets the unchanged practice module select it in this document only.
    // Append without changing index zero or the registered terrain anchors.
    const id='Test '+pin.label;
    const existing=course.pins.find(p=>p.id===id);
    if(existing&&(existing.x!==pin.x||existing.z!==pin.z))throw Error('Reload to start a different cup.');
    if(!existing)course.pins.push({id,name:pin.label,x:pin.x,z:pin.z});
    return {tee,pinId:id,yards:Math.round(Math.hypot(tee.x-pin.x,tee.z-pin.z)/.9144)};
}
