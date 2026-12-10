import assert from 'node:assert/strict';
import {openRehearsal,stateKey} from '../daily-challenge/events/rehearsal.mjs';
import {tipmasPlayOut} from '../daily-challenge/events/tipmas-play-out.mjs';
import {makeTipmasWeatherPilot,courseForActivity} from '../daily-challenge/events/tipmas-pilot.mjs';
import {groundGradient} from '../daily-challenge/core/physics.mjs';

const stored=new Map(),storage={getItem:k=>stored.get(k),setItem:(k,v)=>stored.set(k,v)};
const api=openRehearsal({storage,clock:()=>Date.UTC(2026,11,10,17)});
const {events,series}=makeTipmasWeatherPilot('test'),event=events[3],id=event.id,player='c'.repeat(36);
const course=courseForActivity(event.challenges[0]),pin=course.pins[0];
const call=(action,args={})=>api.player(id,action,{player,...args});
const tee=(n,club,power,heading=0)=>call('shot',{attempt:n.repeat(36),
 shot:{hole:5,club,power,heading,position:0,releaseTick:0}}).result;
const distance=b=>Math.hypot(pin.x-b.x,pin.z-b.z);
const grade=(x,z)=>{const g=groundGradient(course.ground,x,z);return Math.hypot(g.x,g.z);};
function from(result,lie){
 const round=tipmasPlayOut(course,result.session);
 assert.ok(round);
 assert.deepEqual(round.state.ball,result.session.state.ball);
 assert.notEqual(round.state.ball,result.session.state.ball);
 assert.equal(round.getLie().surface,lie);
 assert.equal(round.state.strokes,1);
 return round;
}
function stroke(round,club,power,offset=0){
 const b=round.state.ball,heading=Math.atan2(pin.z-b.z,pin.x-b.x)+offset;
 assert.ok(round.hit(club,power,heading,0));
 let ticks=0,closest=distance(b);
 while(['air','roll','drop'].includes(round.state.ball.mode)&&ticks++<6000){
  round.step();
  closest=Math.min(closest,distance(round.state.ball));
 }
 assert.ok(ticks<6000,'shot must settle');
 return {closest,finish:distance(round.state.ball)};
}

assert.equal(course.tees[0].yards,176);
assert.ok(course.teeCamera.height<3&&course.teeCamera.lens>1);
assert.ok(grade(137,0)>.12);
for(let x=146;x<=178;x++)assert.ok(grade(x,0)<.065,'the playable center line must hold a putt');
assert.ok(course.ground(174,0)-course.ground(148,0)>.8);
assert.equal(course.surface(pin.x,pin.z),'green');
call('join',{name:'Melbourne tester'});
const short=tee('1','7 Iron',.99,-.03),center=tee('2','5 Iron',.98,-.03);
const front=tee('3','6 Iron',.98),long=tee('4','4 Iron',.97,-.03);
const right=tee('5','5 Iron',.98,.095),left=tee('6','4 Iron',.96,-.098);
const snapshot=storage.getItem(stateKey),board=call('board');
const rejected=from(short,'fairway').state.ball;
assert.equal(rejected.firstLie,'fairway');
assert.ok(rejected.firstContact.x-rejected.x>12,'a short tee shot must return down the bank');
assert.equal(center.session.state.ball.firstLie,'green');
assert.ok(center.mm<400,'a shot that carries to the front of the green can hold near the flag');
const birdie=from(center,'green');
stroke(birdie,'Putter',.14);
assert.ok(birdie.state.complete);
assert.equal(birdie.state.strokes,2);
for(const power of [.73,.77,.81]){
 const start=from(front,'green');
 assert.ok(course.ground(start.state.ball.x,start.state.ball.z)<course.ground(pin.x,pin.z));
 const roll=stroke(start,'Putter',power,-.03);
 assert.ok(roll.finish<2.8&&roll.finish-roll.closest<.18,'an uphill putt should not roll back down the bank');
 assert.equal(start.getLie().surface,'green');
}
const start=from(long,'green');
assert.ok(course.ground(start.state.ball.x,start.state.ball.z)>course.ground(pin.x,pin.z));
const downhill=stroke(start,'Putter',.46,.30);
assert.ok(downhill.closest<1&&downhill.finish<1.6);
assert.equal(start.getLie().surface,'green');
for(const [shot,club,power] of [[right,'SW',.64],[left,'LW',.52]]){
 const recovery=from(shot,'sand'),b=recovery.state.ball;
 assert.ok(course.ground(pin.x,pin.z)-course.ground(b.x,b.z)>1);
 assert.ok(stroke(recovery,club,power).finish<1.3);
 assert.equal(recovery.getLie().surface,'green');
 assert.equal(recovery.state.history.at(-1).metrics.startingLie,'sand');
}
assert.equal(storage.getItem(stateKey),snapshot);
assert.deepEqual(call('board'),board);
assert.equal(board.attempts,6);
assert.deepEqual(api.organizer({action:'series-progress',id:series.id,player}).days,[4]);

// A previous terrain version must keep results and other days untouched.
const old=JSON.parse(snapshot),prior=old.events[id];
prior.event.challenges[0].setup.windSeed='tipmas-royal-melbourne-west-5-weather-v1';
prior.shots[player]['2'.repeat(36)].session.setup.windSeed=prior.event.challenges[0].setup.windSeed;
storage.setItem(stateKey,JSON.stringify(old));
const saved=call('start',{attempt:'2'.repeat(36)});
assert.deepEqual(saved.result,prior.shots[player]['2'.repeat(36)]);
assert.equal(tipmasPlayOut(course,saved.session),null);
assert.equal(call('start',{attempt:'7'.repeat(36)}).session.setup.windSeed,'tipmas-royal-melbourne-west-5-weather-v2');
const upgraded=JSON.parse(storage.getItem(stateKey));
assert.deepEqual(upgraded.events[id].shots,prior.shots);
assert.deepEqual(upgraded.events[events[2].id],old.events[events[2].id]);
console.log('Melbourne carry, false-front rejection, both bunker recoveries, stay-put uphill and quick downhill putts, and score preservation verified.');
