import assert from 'node:assert/strict';
import {openRehearsal,stateKey} from '../daily-challenge/events/rehearsal.mjs';
import {makeTipmasPilot,makeTipmasWeatherPilot,courseForActivity} from '../daily-challenge/events/tipmas-pilot.mjs';
import {tipmasPlayOut} from '../daily-challenge/events/tipmas-play-out.mjs';
import {newEventAceCompetition,applyCompetitionShot} from '../daily-challenge/core/competition.mjs';
import {groundGradient} from '../daily-challenge/core/physics.mjs';

const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
const api=openRehearsal({storage,clock:()=>Date.UTC(2026,11,10,17)});
const {events,series}=makeTipmasWeatherPilot('test'),event=events[7],id=event.id,player='a'.repeat(36);
const course=courseForActivity(event.challenges[0]),[pin]=course.pins,{aimMarker:stone,ground,greenBounds}=course;
const {setup}=event.challenges[0],{back,height}=course.teeCamera;
const call=(action,args={})=>api.player(id,action,{player,...args});
const rank=()=>api.organizer({action:'series-tournament',id:series.id,player});
const distance=b=>Math.hypot(pin.x-b.x,pin.z-b.z);
const shot=(club,power,heading=0,position=0)=>({hole:5,club,power,heading,position,releaseTick:0});
const tee=(key,...args)=>call('shot',{attempt:key.repeat(36),shot:shot(...args)}).result;

assert.deepEqual([setup.tee,setup.pin,setup.windSeed,setup.mph,setup.windAngle,setup.speed,setup.weather.sky,setup.weather.temperature,setup.weather.eventTurf],
 ['blue','center','tipmas-lahinch-5-weather-v1','3','0','1','overcast',58,'soft']);
assert.equal(course.tees[0].yards,154);
assert.equal(Math.round(distance(course.tees[0])/.9144),154);
assert.ok(Math.abs(pin.z-stone.z)<1e-6);

function obstruction(x,objectHeight){
 let highest=-Infinity;
 for(let q=-back+.2;q<x-.2;q+=.2){
  const sight=height+(ground(x,0)+objectHeight-height)*(q+back)/(x+back);
  highest=Math.max(highest,ground(q,0)-sight);
 }
 return highest;
}
assert.ok(obstruction(stone.x,stone.height)<-.3,'the white stone must be visible at address');
assert.ok(obstruction(pin.x,1.95)>5,'even the flag top should be hidden');
for(let x=greenBounds.minX;x<=greenBounds.maxX;x+=.3)for(let z=greenBounds.minZ;z<=greenBounds.maxZ;z+=.3){
 if(course.surface(x,z)!=='green')continue;
 const grade=groundGradient(ground,x,z);
 assert.ok(Math.hypot(grade.x,grade.z)<.045,'the steep dune banks must stay off the putting surface');
}

// Both previews upgrade without removing a prior same-pin best or unlocking
// a bonus round that was recorded on a different terrain.
for(const make of [makeTipmasPilot,makeTipmasWeatherPilot]){
 const old=make('test').events[7],oldId=old.id;
 const playerCall=(action,args={})=>api.player(oldId,action,{player,...args});
 playerCall('join',{name:'Dell tester'});
 const snap=JSON.parse(storage.getItem(stateKey)),rec=snap.events[oldId];
 const {setup:oldSetup}=rec.event.challenges[0];delete oldSetup.terrainRevision;
 const attempt='0'.repeat(36);
 const preRefine=newEventAceCompetition({day:old.day,build:'test',id:attempt,hole:5,setup:oldSetup,eventCourse:course});
 const session=applyCompetitionShot(preRefine,{...shot('6 Iron',.975)},course);
 assert.equal(session.outcome,'in-play');
 const saved={attempt,session,mm:session.mm,ace:session.ace,outcome:session.outcome};
 rec.shots[player]={[attempt]:saved};
 storage.setItem(stateKey,JSON.stringify(snap));
 assert.equal(playerCall('start',{attempt:'e'.repeat(36)}).session.setup.terrainRevision,'dell-v2');
 assert.equal(playerCall('board').leaders[0].mm,saved.mm);
 assert.deepEqual(JSON.parse(storage.getItem(stateKey)).events[oldId].shots[player][attempt],saved);
 assert.equal(tipmasPlayOut(course,session),null);
}
const clean=tee('1','7 Iron',1),short=tee('2','9 Iron',1),crown=tee('3','7 Iron',.95,0,.12);
const feeding=tee('4','7 Iron',.97,.1),long=tee('5','5 Iron',1),wide=tee('6','4 Iron',1,-.08);
assert.equal(clean.session.state.ball.firstLie,'green');
assert.ok(clean.mm<1600);
assert.ok(short.session.state.ball.firstContact.x<stone.x-4);
assert.ok(crown.session.state.ball.firstContact.x<stone.x+1);
assert.ok(feeding.session.state.ball.firstContact.x>stone.x+4);
assert.equal(feeding.session.state.ball.firstLie,'rough');
assert.ok(long.session.state.ball.x>greenBounds.maxX+6);

const snapshot=storage.getItem(stateKey),standings=rank();
const from=(result,lie)=>{
 const round=tipmasPlayOut(course,result.session);
 assert.ok(round);
 assert.equal(round.getLie().surface,lie);
 assert.deepEqual(round.state.ball,result.session.state.ball);
 assert.notEqual(round.state.ball,result.session.state.ball);
 assert.equal(round.state.strokes,1);
 return round;
};
function stroke(round,club,power,off=0){
 const b=round.state.ball,heading=Math.atan2(pin.z-b.z,pin.x-b.x)+off;
 assert.ok(round.hit(club,power,heading,0));
 let ticks=0;
 while(['air','roll','drop'].includes(round.state.ball.mode)&&ticks++<7000)round.step();
 assert.ok(ticks<7000);
 return distance(round.state.ball);
}
const birdie=from(clean,'green');
stroke(birdie,'Putter',.4);
assert.ok(birdie.state.complete);
assert.equal(birdie.state.strokes,2);
const shortGame=from(short,'rough');
assert.ok(stroke(shortGame,'SW',.6)<.8);
assert.equal(shortGame.getLie().surface,'green');
const past=from(long,'rough');
assert.ok(stroke(past,'SW',.45)<1.6);
assert.equal(past.getLie().surface,'green');
const side=from(wide,'rough');
assert.ok(stroke(side,'SW',.45)<1.1);
assert.equal(side.getLie().surface,'green');
assert.equal(from(crown,'rough').state.penalties,0);
const lag=from(feeding,'green');
assert.ok(stroke(lag,'Putter',.74)<3.5);
assert.equal(lag.getLie().surface,'green');
assert.equal(storage.getItem(stateKey),snapshot);
assert.deepEqual(rank(),standings);
assert.deepEqual(api.organizer({action:'series-progress',id:series.id,player}).days,[8]);
console.log('The Dell blind sightline, honest carry, playable green and recoveries, and tee-shot-only rankings verified.');
