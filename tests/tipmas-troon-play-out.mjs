import assert from 'node:assert/strict';
import {openRehearsal,stateKey} from '../daily-challenge/events/rehearsal.mjs';
import {tipmasPlayOut,tipmasPlayOutHint} from '../daily-challenge/events/tipmas-play-out.mjs';
import {makeTipmasWeatherPilot,courseForActivity} from '../daily-challenge/events/tipmas-pilot.mjs';
import {groundGradient} from '../daily-challenge/core/physics.mjs';
import {containsPoint,geometryPath} from '../daily-challenge/core/geometry.mjs';
import {createWind} from '../daily-challenge/core/wind.mjs';

const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
const api=openRehearsal({storage,clock:()=>Date.UTC(2026,11,10,17)});
const {events,series}=makeTipmasWeatherPilot('test'),event=events[4],id=event.id,player='a'.repeat(36);
const course=courseForActivity(event.challenges[0]),pin=course.pins[0],setup=event.challenges[0].setup;
const pots=geometryPath(course.shapes.sand);
const call=(action,args={})=>api.player(id,action,{player,...args});
const tee=(attempt,club,power,heading)=>call('shot',{attempt:attempt.repeat(36),
 shot:{hole:8,club,power,heading,position:0,releaseTick:720}}).result;
const distance=b=>Math.hypot(pin.x-b.x,pin.z-b.z);
function from(result,lie){
 const round=tipmasPlayOut(course,result.session);
 assert.ok(round);
 assert.deepEqual(round.state.ball,result.session.state.ball);
 assert.notEqual(round.state.ball,result.session.state.ball);
 assert.equal(round.getLie().surface,lie);
 assert.equal(round.state.strokes,1);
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
 assert.ok(ticks<6000);
 return {closest,finish:distance(round.state.ball)};
}

assert.equal(course.tees[0].yards,123);
assert.equal(pin.id,'center');
assert.ok(Math.abs(pin.x-123*.9144)<1e-8);
assert.deepEqual([setup.windSeed,setup.mph,setup.gustMph,setup.windAngle,setup.speed,setup.weather.sky,setup.weather.temperature],
 ['tipmas-royal-troon-8-weather-v1','6','9','90','1','overcast',57]);
assert.equal(pots.length,5);
assert.ok(course.ground(0,0)-course.ground(53,0)>5);
assert.ok(course.teeCamera.lens>1&&course.teeCamera.height<3);
assert.ok(course.greenBounds.maxX-course.greenBounds.minX>29);
let front=0,back=0;
for(let z=-15;z<=15;z+=.25){
 if(course.surface(107,z)==='green')front++;
 if(course.surface(128,z)==='green')back++;
}
assert.ok(front>1.4*back&&back>15);
for(let x=102;x<131;x+=.8)for(let z=-9;z<10;z+=.6){
 if(course.surface(x,z)!=='green')continue;
 const g=groundGradient(course.ground,x,z);
 assert.ok(Math.hypot(g.x,g.z)<.073,'putting slopes should not include a bunker wall');
}

call('join',{name:'Postage Stamp tester'});
const center=tee('1','9 Iron',.95,-.07),frontPut=tee('2','PW',.99,-.07),backPut=tee('3','8 Iron',.95,-.07);
const frontPot=tee('4','PW',.92,.02),frontLeft=tee('5','PW',1,-.18),coffin=tee('6','9 Iron',1,-.115);
const middleRight=tee('7','9 Iron',.95,.08),backRight=tee('8','8 Iron',1,.02);
const snapshot=storage.getItem(stateKey),board=call('board'),round=from(center,'green');
assert.ok(center.mm<800);
stroke(round,'Putter',.25);
assert.ok(round.state.complete);
assert.equal(round.state.strokes,2);
for(const power of [.58,.62,.68]){
 const uphill=from(frontPut,'green'),r=stroke(uphill,'Putter',power,-.14);
 assert.ok(r.finish<2.05&&r.finish-r.closest<.1);
 assert.equal(uphill.getLie().surface,'green');
}
const downhill=from(backPut,'green');
assert.ok(stroke(downhill,'Putter',.72,.15).finish<.5);
assert.equal(downhill.getLie().surface,'green');

for(const [n,teeShot,club,power,aim,max] of [[0,frontPot,'SW',.63,0,1.1],
 [1,frontLeft,'LW',.56,0,1.1],[2,coffin,'SW',.56,-1.5,9],
 [3,middleRight,'LW',.70,0,1],[4,backRight,'LW',.49,1.5,4.2]]){
 const recovery=from(teeShot,'sand'),b=recovery.state.ball;
 assert.ok(containsPoint([pots[n]],b.x,b.z),'tee shot should settle in the intended pot');
 assert.ok(course.ground(pin.x,pin.z)-course.ground(b.x,b.z)>1.45,'pot floor should sit beneath the green');
 assert.match(tipmasPlayOutHint(course,b,pin),n===2?/sideways/:/Use loft/);
 assert.ok(stroke(recovery,club,power,aim).finish<max);
 assert.equal(recovery.getLie().surface,'green');
 assert.equal(recovery.state.history.at(-1).metrics.startingLie,'sand');
}

assert.equal(storage.getItem(stateKey),snapshot);
assert.deepEqual(call('board'),board);
assert.equal(board.attempts,8);
assert.deepEqual(api.organizer({action:'series-progress',id:series.id,player}).days,[5]);

// A saved score stays on the board when its old terrain is retired.
const old=JSON.parse(snapshot),oldEvent=old.events[id],oldSetup=oldEvent.event.challenges[0].setup;
delete oldSetup.terrainRevision;
delete oldEvent.shots[player]['1'.repeat(36)].session.setup.terrainRevision;
storage.setItem(stateKey,JSON.stringify(old));
const saved=call('start',{attempt:'1'.repeat(36)});
assert.deepEqual(saved.result,oldEvent.shots[player]['1'.repeat(36)]);
assert.equal(tipmasPlayOut(course,saved.session),null);
const updated=call('start',{attempt:'9'.repeat(36)}).session.setup;
assert.deepEqual(updated,{...oldSetup,terrainRevision:'postage-stamp-v2'});
for(let t=0;t<240;t+=.5)assert.deepEqual(createWind(updated).sample(t),createWind(oldSetup).sample(t));
const migrated=JSON.parse(storage.getItem(stateKey));
assert.deepEqual(migrated.events[id].shots,oldEvent.shots);
assert.deepEqual(migrated.events[events[3].id],old.events[events[3].id]);
console.log('Postage Stamp target, five distinct pot recoveries, green putts, unchanged gusts, and preserved TIPmas scores verified.');
