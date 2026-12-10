import assert from 'node:assert/strict';
import {openRehearsal,stateKey} from '../daily-challenge/events/rehearsal.mjs';
import {makeTipmasWeatherPilot,courseForActivity} from '../daily-challenge/events/tipmas-pilot.mjs';
import {tipmasPlayOut} from '../daily-challenge/events/tipmas-play-out.mjs';
import {containsPoint,geometryPath} from '../daily-challenge/core/geometry.mjs';
import {groundGradient,newBall} from '../daily-challenge/core/physics.mjs';
import {shotCamera} from '../daily-challenge/core/controls.mjs';

const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
const api=openRehearsal({storage,clock:()=>Date.UTC(2026,11,10,17)});
const {events,series}=makeTipmasWeatherPilot('test'),event=events[5],id=event.id,player='a'.repeat(36);
const course=courseForActivity(event.challenges[0]),pin=course.pins[0],setup=event.challenges[0].setup;
const traps=geometryPath(course.shapes.sand);
const call=(action,args={})=>api.player(id,action,{player,...args});
const tee=(attempt,club,power,heading=0)=>call('shot',{attempt:attempt.repeat(36),
 shot:{hole:16,club,power,heading,position:0,releaseTick:0}}).result;
const distance=b=>Math.hypot(pin.x-b.x,pin.z-b.z);
function from(result,lie){
 const round=tipmasPlayOut(course,result.session);
 assert.ok(round);
 assert.deepEqual(round.state.ball,result.session.state.ball);
 assert.notEqual(round.state.ball,result.session.state.ball);
 assert.equal(round.getLie().surface,lie);
 return round;
}
function stroke(round,club,power,off=0){
 const b=round.state.ball,heading=Math.atan2(pin.z-b.z,pin.x-b.x)+off;
 assert.ok(round.hit(club,power,heading,0));
 let ticks=0,closest=distance(b);
 while(['air','roll','drop'].includes(round.state.ball.mode)&&ticks++<6000){
  round.step();
  closest=Math.min(closest,distance(round.state.ball));
 }
 assert.ok(ticks<6000,'shot must settle');
 return {closest,finish:distance(round.state.ball)};
}
function cameraAt(ball,angle=Math.atan2(pin.z-ball.z,pin.x-ball.x)){
 const start=shotCamera(ball,course.ground,angle,false,false);
 const fit=course.limitShotCamera(start,ball);
 if(fit!==start){
  assert.equal(course.isOutOfBounds(fit.eye[0],fit.eye[2]),false);
  assert.ok(fit.eye[1]>course.ground(fit.eye[0],fit.eye[2])+.30);
  assert.ok(fit.target.every(Number.isFinite));
 }
 return {fit,start};
}

assert.equal(course.tees[0].yards,163);
assert.equal(pin.id,'center');
assert.equal(pin.x,163*.9144);
assert.deepEqual([setup.windSeed,setup.mph,setup.gustMph,setup.speed,setup.weather.sky,setup.weather.temperature,setup.weather.eventTurf],
 ['tipmas-tpc-scottsdale-16-weather-v1','0',undefined,'1.1','clear',74,'firm']);
assert.ok(course.teeCamera.height<2.8&&course.teeCamera.lens>1);
assert.equal(traps.length,4);
for(let x=134;x<166;x+=.65)for(let z=-10;z<12;z+=.55){
 if(course.surface(x,z)!=='green')continue;
 const g=groundGradient(course.ground,x,z);
 assert.ok(Math.hypot(g.x,g.z)<.055,'the putting surface must not inherit a bunker wall');
}
assert.ok(groundGradient(course.ground,158,0).z>.02,'the back section must fall left');
assert.ok(Math.abs(groundGradient(course.ground,140,0).z)<.01,'front center should read gently');

call('join',{name:'Coliseum tester'});
const center=tee('1','6 Iron',1),front=tee('2','7 Iron',.92,.08),back=tee('3','6 Iron',.9,.035);
const leftFront=tee('4','6 Iron',.94),rightFront=tee('5','7 Iron',.95,.08);
const leftSide=tee('6','6 Iron',.98,-.065),rightBack=tee('7','5 Iron',1,.06);
const railLie=tee('8','6 Iron',.92,-.200713),out=tee('9','6 Iron',1,.25);
const snapshot=storage.getItem(stateKey),board=call('board'),birdie=from(center,'green');
assert.ok(center.mm<700);
assert.equal(birdie.state.strokes,1);
stroke(birdie,'Putter',.18);
assert.ok(birdie.state.complete);
assert.equal(birdie.state.strokes,2);
const uphill=from(front,'green'),up=stroke(uphill,'Putter',.65);
assert.ok(up.finish<1.6&&up.finish-up.closest<.55);
assert.equal(uphill.getLie().surface,'green');
const across=from(back,'green'),lag=stroke(across,'Putter',.50);
assert.ok(lag.finish<2&&lag.finish-lag.closest<.3);
assert.equal(across.getLie().surface,'green');

for(const [i,result,club,power] of [[0,leftFront,'LW',.76],[1,rightFront,'SW',.64],
 [2,leftSide,'LW',.46],[3,rightBack,'LW',.52]]){
 const recovery=from(result,'sand'),b=recovery.state.ball;
 assert.ok(containsPoint([traps[i]],b.x,b.z),'tee shot settles in the intended bunker');
 assert.ok(stroke(recovery,club,power).finish<1.1);
 assert.equal(recovery.getLie().surface,'green');
 assert.equal(recovery.state.history.at(-1).metrics.startingLie,'sand');
}
for(const [x,z] of [[126.6,-26.4],[149,-24.8],[123.6,33.05],[149,1]]){
 const ball=newBall({x,z},course.ground);
 assert.equal(course.isOutOfBounds(x,z),false);
 for(let a=-Math.PI;a<Math.PI;a+=Math.PI/12)cameraAt(ball,a);
}
const besideRail=from(railLie,'rough'),railCamera=cameraAt(besideRail.state.ball);
assert.ok(course.isOutOfBounds(railCamera.start.eye[0],railCamera.start.eye[2]));
assert.notEqual(railCamera.fit,railCamera.start);
assert.deepEqual(besideRail.state.ball,railLie.session.state.ball);
assert.equal(out.outcome,'out');
assert.equal(out.mm,null);
const retee=from(out,'tee');
assert.equal(retee.state.strokes,2);
assert.equal(retee.state.penalties,1);
assert.equal(retee.state.teed,true);
stroke(retee,'6 Iron',1);
assert.equal(retee.state.strokes,3);
assert.equal(retee.getLie().surface,'green');

assert.equal(storage.getItem(stateKey),snapshot);
assert.deepEqual(call('board'),board);
assert.equal(board.attempts,9);
assert.deepEqual(api.organizer({action:'series-progress',id:series.id,player}).days,[6]);

const original=JSON.parse(snapshot),savedEvent=original.events[id],oldSetup=savedEvent.event.challenges[0].setup;
delete oldSetup.terrainRevision;
delete savedEvent.shots[player]['1'.repeat(36)].session.setup.terrainRevision;
storage.setItem(stateKey,JSON.stringify(original));
const saved=call('start',{attempt:'1'.repeat(36)});
assert.deepEqual(saved.result,savedEvent.shots[player]['1'.repeat(36)]);
assert.equal(tipmasPlayOut(course,saved.session),null);
assert.deepEqual(call('start',{attempt:'b'.repeat(36)}).session.setup,{...oldSetup,terrainRevision:'coliseum-v2'});
const updated=JSON.parse(storage.getItem(stateKey));
assert.deepEqual(updated.events[id].shots,savedEvent.shots);
assert.deepEqual(updated.events[events[4].id],original.events[events[4].id]);
console.log('Coliseum green, four bunker recoveries, arena camera, stroke-and-distance, unchanged event conditions, and preserved scores verified.');
