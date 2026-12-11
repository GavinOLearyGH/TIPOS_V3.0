import assert from 'node:assert/strict';
import {openRehearsal,stateKey} from '../daily-challenge/events/rehearsal.mjs';
import {makeTipmasPilot,makeTipmasWeatherPilot,courseForActivity} from '../daily-challenge/events/tipmas-pilot.mjs';
import {tipmasPlayOut,tipmasPlayOutHint} from '../daily-challenge/events/tipmas-play-out.mjs';
import {newEventAceCompetition,applyCompetitionShot} from '../daily-challenge/core/competition.mjs';
import {ballRadius} from '../daily-challenge/core/physics.mjs';

const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
const clock=()=>Date.UTC(2026,11,10,17),api=openRehearsal({storage,clock});
const {events,series}=makeTipmasWeatherPilot('test'),event=events[8],id=event.id,player='a'.repeat(36);
const {setup}=event.challenges[0],course=courseForActivity(event.challenges[0]),[pin]=course.pins;
const call=(action,args={})=>api.player(id,action,{player,...args});
const rank=()=>api.organizer({action:'series-tournament',id:series.id,player});
const distance=b=>Math.hypot(pin.x-b.x,pin.z-b.z);
const shot=(club,power,heading=0,position=0)=>({hole:15,club,power,heading,position,releaseTick:0});
const tee=(key,...args)=>call('shot',{attempt:key.repeat(36),shot:shot(...args)}).result;
assert.equal(course.tees[0].yards,189);
assert.equal(Math.round(distance(course.tees[0])/.9144),189);
assert.deepEqual([setup.tee,setup.pin,setup.windSeed,setup.mph,setup.windAngle,setup.speed,setup.weather.sky,setup.weather.temperature,setup.weather.eventTurf],
 ['medal','back-left','tipmas-north-berwick-15-weather-v1','4','270','.9','partly cloudy',55,'soft']);
assert.equal(course.teeCamera.height,2.55);
function obstruction(x,z,h,ground=course.ground){
 const {back,height}=course.teeCamera;
 let highest=-Infinity;
 for(let q=0;q<x-.35;q+=.55){
  const t=(q+back)/(x+back);
  highest=Math.max(highest,ground(q,z*t)-(height+(ground(x,z)+h-height)*t));
 }
 return highest;
}
assert.ok(obstruction(pin.x,pin.z,0)>.4);
assert.ok(obstruction(pin.x,pin.z,1.95)<-.3);
assert.ok(obstruction(pin.x,pin.z,0,course.renderGround)>.4,'the scenic relief must keep the cup hidden');
assert.ok(obstruction(pin.x,pin.z,1.95,course.renderGround)<-.3,'the flag tip must remain in view');
for(const [x,z] of [[102,20.5],[105.5,9.5]]){
 assert.equal(course.surface(x,z),'sand');
 assert.ok(obstruction(x,z,0,course.renderGround)<-.15,'both short bunkers need a visible flash of sand');
}
assert.equal(course.renderGround(0,0),course.ground(0,0));
assert.equal(course.renderGround(pin.x,pin.z),course.ground(pin.x,pin.z));
assert.ok(course.renderGround(25,-6)<course.ground(25,-6)-.45,'the dip belongs to the view alone');
assert.deepEqual(course.obstacles,[],'the wall is scenery only');
assert.ok(course.ground(157,12)-course.ground(157,-6)>1.1);
assert.ok(course.ground(152,1)-course.ground(147,-8)>1.65,'the left bunker must remain deep from the green side');

for(const make of [makeTipmasPilot,makeTipmasWeatherPilot]){
 const old=make('test').events[8],oldId=old.id;
 const act=(action,args={})=>api.player(oldId,action,{player,...args});
 act('join',{name:'Redan tester'});
 const snap=JSON.parse(storage.getItem(stateKey)),rec=snap.events[oldId];
 const {setup:oldSetup}=rec.event.challenges[0];delete oldSetup.terrainRevision;
 const attempt='0'.repeat(36);
 const preRefine=newEventAceCompetition({day:old.day,build:'test',id:attempt,hole:15,setup:oldSetup,eventCourse:course});
 const session=applyCompetitionShot(preRefine,shot('5 Iron',1,-.065),course);
 assert.equal(session.outcome,'in-play');
 const saved={attempt,session,mm:session.mm,ace:session.ace,outcome:session.outcome};
 rec.shots[player]={[attempt]:saved};
 storage.setItem(stateKey,JSON.stringify(snap));
 assert.equal(act('start',{attempt:'e'.repeat(36)}).session.setup.terrainRevision,'redan-v2');
 assert.equal(act('board').leaders[0].mm,saved.mm);
 assert.deepEqual(JSON.parse(storage.getItem(stateKey)).events[oldId].shots[player][attempt],saved);
 assert.equal(tipmasPlayOut(course,session),null);
}

const feeder=tee('1','4 Hybrid',.95,.1),alternate=tee('2','4 Hybrid',.95,.12),direct=tee('3','4 Hybrid',.95,0);
const short=tee('4','5 Iron',1,.08),leftSand=tee('5','5 Iron',1,-.065),rightSand=tee('6','4 Hybrid',.975,.2);
for(const r of [feeder,alternate]){
 const {ball}=r.session.state;
 assert.equal(ball.firstLie,'green');
 assert.ok(ball.firstContact.z>9);
 assert.ok(ball.firstContact.z-ball.z>10,'the right shoulder must actually feed at least 10 meters across');
 assert.equal(course.surface(ball.x,ball.z),'green');
 assert.ok(r.mm<2000);
}
assert.ok(direct.mm>feeder.mm*3);
assert.ok(short.session.state.ball.x<course.greenBounds.minX);
assert.equal(short.session.state.ball.firstLie,'rough');
const firstSaved=call('start',{attempt:'0'.repeat(36)}).result;
assert.equal(call('board').leaders[0].mm,firstSaved.mm);
assert.equal(call('player').best.mm,Math.min(feeder.mm,alternate.mm));
assert.equal(call('board').attempts,7);
const snapshot=storage.getItem(stateKey),standings=rank();

function from(result,lie){
 const round=tipmasPlayOut(course,result.session);
 assert.ok(round);
 assert.equal(round.getLie().surface,lie);
 assert.deepEqual(round.state.ball,result.session.state.ball);
 assert.notEqual(round.state.ball,result.session.state.ball);
 return round;
}
function stroke(round,club,power,off=0){
 const b=round.state.ball,heading=Math.atan2(pin.z-b.z,pin.x-b.x)+off;
 assert.ok(round.hit(club,power,heading,0));
 let ticks=0;
 while(['air','roll','drop'].includes(round.state.ball.mode)&&ticks++<7000)round.step();
 assert.ok(ticks<7000);
 return distance(round.state.ball);
}
const birdie=from(feeder,'green');
stroke(birdie,'Putter',.4);
assert.ok(birdie.state.complete);
assert.equal(birdie.state.strokes,2);
const pitch=from(short,'rough');
assert.ok(stroke(pitch,'SW',.62)<3);
assert.equal(pitch.getLie().surface,'green');
const left=from(leftSand,'sand');
assert.match(tipmasPlayOutHint(course,left.state.ball,pin),/Use loft/);
assert.ok(stroke(left,'SW',.82)<1.35);
assert.equal(left.getLie().surface,'green');
const right=from(rightSand,'sand');
assert.ok(stroke(right,'SW',.82)<1.15);
assert.equal(right.getLie().surface,'green');
// Replay the high-right lie from the review, which previously ran off.
const lag=from(feeder,'green'),x=157,z=10;
Object.assign(lag.state.ball,{x,z,y:course.ground(x,z)+ballRadius});
assert.ok(stroke(lag,'Putter',.6,.5)<.6);
assert.equal(lag.getLie().surface,'green');
assert.equal(storage.getItem(stateKey),snapshot);
assert.deepEqual(rank(),standings);
assert.deepEqual(api.organizer({action:'series-progress',id:series.id,player}).days,[9]);
console.log('Redan carry and feed, blind address, two bunker recoveries, held lag and tee-shot-only rankings verified.');
