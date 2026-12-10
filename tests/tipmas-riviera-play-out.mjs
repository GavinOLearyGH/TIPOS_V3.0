import assert from 'node:assert/strict';
import {openRehearsal,stateKey} from '../daily-challenge/events/rehearsal.mjs';
import {tipmasPlayOut,rivieraPlayOutHint} from '../daily-challenge/events/tipmas-play-out.mjs';
import {makeTipmasWeatherPilot,courseForActivity} from '../daily-challenge/events/tipmas-pilot.mjs';
import {ballRadius,newBall} from '../daily-challenge/core/physics.mjs';

const memory=new Map(),storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
const api=openRehearsal({storage,clock:()=>Date.UTC(2026,11,10,17)});
const {events,series}=makeTipmasWeatherPilot('test'),event=events[1],id=event.id,player='b'.repeat(36);
const course=courseForActivity(event.challenges[0]),pin=course.pins[0];
const post=(action,args={})=>api.player(id,action,{player,...args});
const shot=(n,power,heading)=>post('shot',{attempt:n.repeat(36),shot:{hole:6,club:'3 Wood',power,heading,position:.12,releaseTick:0}}).result;
const distance=({x,z})=>Math.hypot(pin.x-x,pin.z-z);
const aim=({x,z})=>Math.atan2(pin.z-z,pin.x-x);
function play(round,club,power,heading=aim(round.state.ball),observe=()=>{}){
 assert.equal(round.hit(club,power,heading,0),true);
 let ticks=0,allGreen=true;
 while(['air','roll','drop'].includes(round.state.ball.mode)&&ticks++<6000){
  round.step();
  observe(round.state.ball);
  allGreen&&=round.getLie().surface==='green';
 }
 assert.ok(ticks<6000);
 return allGreen;
}
post('join',{name:'Riviera tester'});
const back=shot('1',.94,-.09),right=shot('2',.90,-.03),pot=shot('3',.93,-.05);
const snapshot=storage.getItem(stateKey),board=post('board');
const from=(session,lie)=>{
 const round=tipmasPlayOut(course,session);
 assert.ok(round);
 assert.equal(round.getLie().surface,lie);
 assert.deepEqual(round.state.ball,session.state.ball);
 assert.notEqual(round.state.ball,session.state.ball);
 assert.equal(round.state.strokes,1);
 return round;
};
assert.equal(course.tees[0].yards,199);
assert.equal(pin.id,'back-left');
assert.ok(course.ground(pin.x,pin.z)-course.ground(173,9)>.73);
assert.ok(course.teeCamera.height<3.3&&course.teeCamera.lens>1);
for(const [x,z] of [[173,0],[183,0],[178,-5],[178,5]])assert.equal(course.surface(x,z),'green');
assert.equal(course.surface(178,0),'sand');
assert.ok(course.ground(178,-3.2)-course.ground(178,0)>.9);

const birdie=from(back.session,'green');
assert.equal(play(birdie,'Putter',.11),true);
assert.equal(birdie.state.complete,true);
assert.equal(birdie.state.strokes,2);
assert.equal(rivieraPlayOutHint(course,birdie.state.ball,pin),'');
const around=from(right.session,'green');
assert.match(rivieraPlayOutHint(course,around.state.ball,pin),/Putt around/);
assert.equal(play(around,'Putter',.70,.20),true,'the right-side route must stay on putting turf');
assert.ok(around.state.ball.x>180);
assert.equal(rivieraPlayOutHint(course,around.state.ball,pin),'');
const toLeft=from(right.session,'green');
assert.equal(play(toLeft,'Putter',.70,-1.39),true,'the left-side route must stay on putting turf');
assert.ok(toLeft.state.ball.z< -4);
assert.equal(rivieraPlayOutHint(course,toLeft.state.ball,pin),'');
const wedge=from(right.session,'green');
play(wedge,'LW',.364);
assert.equal(wedge.getLie().surface,'green');
assert.ok(distance(wedge.state.ball)<1.1);
const sand=from(pot.session,'sand');
play(sand,'SW',.38);
assert.equal(sand.getLie().surface,'green');
assert.ok(distance(sand.state.ball)<1.5);
assert.equal(sand.state.history.at(-1).metrics.startingLie,'sand');
// The reproduced rollback came from this exact 30-foot line. Test a band
// of paces: slightly short, near miss, and a little too firm.
const leftApproach={x:173.6442578841864,z:-3.60767170402011};
for(const power of [.73,.78,.82,.86]){
 const round=from(back.session,'green');
 round.state.ball=newBall(leftApproach,course.ground);
 let closest=distance(round.state.ball);
 assert.equal(play(round,'Putter',power,aim(leftApproach)+.017,b=>{closest=Math.min(closest,distance(b));}),true);
 assert.ok(distance(round.state.ball)<2.2,'30-foot approach should stay within 7.2 ft at '+power);
 if(power===.82){
  assert.ok(closest<.305,'near miss should pass inside one foot');
  assert.ok(distance(round.state.ball)<.92,'the old 63-foot return must stay within 3 ft');
 }
}
assert.equal(storage.getItem(stateKey),snapshot);
assert.deepEqual(post('board'),board);
assert.equal(board.attempts,3);
assert.deepEqual(api.organizer({action:'series-progress',id:series.id,player}).days,[2]);

const old=JSON.parse(snapshot),oldEvent=old.events[id];
oldEvent.event.challenges[0].setup.windSeed='tipmas-riviera-6-weather-v2';
const oldSession=oldEvent.shots[player]['1'.repeat(36)].session;
oldSession.setup.windSeed='tipmas-riviera-6-weather-v2';
oldSession.state.ball.y+=.31;
storage.setItem(stateKey,JSON.stringify(old));
const saved=post('start',{attempt:'1'.repeat(36)});
assert.deepEqual(saved.result,oldEvent.shots[player]['1'.repeat(36)]);
const resumed=tipmasPlayOut(course,saved.session),b=resumed.state.ball;
assert.deepEqual([b.x,b.z],[oldSession.state.ball.x,oldSession.state.ball.z]);
assert.equal(b.y,course.ground(b.x,b.z)+ballRadius);
assert.equal(saved.session.state.ball.y,oldSession.state.ball.y);
assert.equal(post('start',{attempt:'4'.repeat(36)}).session.setup.windSeed,'tipmas-riviera-6-weather-v3');
const current=JSON.parse(storage.getItem(stateKey));
assert.deepEqual(current.events[id].shots,oldEvent.shots);
assert.deepEqual(current.events[events[0].id],old.events[events[0].id]);
console.log('Riviera lower tee view, uphill near misses without rollback, two routes, pot recovery and unchanged older tee results verified.');
