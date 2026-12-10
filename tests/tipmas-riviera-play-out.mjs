import assert from 'node:assert/strict';
import {openRehearsal,stateKey} from '../daily-challenge/events/rehearsal.mjs';
import {tipmasPlayOut,rivieraPlayOutHint} from '../daily-challenge/events/tipmas-play-out.mjs';
import {makeTipmasWeatherPilot,courseForActivity} from '../daily-challenge/events/tipmas-pilot.mjs';

const memory=new Map(),storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
const api=openRehearsal({storage,clock:()=>Date.UTC(2026,11,10,17)});
const {events,series}=makeTipmasWeatherPilot('test'),event=events[1],id=event.id,player='b'.repeat(36);
const course=courseForActivity(event.challenges[0]),pin=course.pins[0];
const post=(action,args={})=>api.player(id,action,{player,...args});
const shot=(n,power,heading)=>post('shot',{attempt:n.repeat(36),shot:{hole:6,club:'3 Wood',power,heading,position:.12,releaseTick:0}}).result;
const distance=({x,z})=>Math.hypot(pin.x-x,pin.z-z);
const aim=({x,z})=>Math.atan2(pin.z-z,pin.x-x);
function play(round,club,power,heading=aim(round.state.ball)){
 assert.equal(round.hit(club,power,heading,0),true);
 let ticks=0,allGreen=true;
 while(['air','roll','drop'].includes(round.state.ball.mode)&&ticks++<6000){
  round.step();
  allGreen&&=round.getLie().surface==='green';
 }
 assert.ok(ticks<6000);
 return allGreen;
}
post('join',{name:'Riviera tester'});
const back=shot('1',.95,-.09),right=shot('2',.90,-.03),pot=shot('3',.93,-.05);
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
assert.ok(course.ground(pin.x,pin.z)-course.ground(173,9)>1);
for(const [x,z] of [[173,0],[183,0],[178,-5],[178,5]])assert.equal(course.surface(x,z),'green');
assert.equal(course.surface(178,0),'sand');
assert.ok(course.ground(178,-3.2)-course.ground(178,0)>.9);

const birdie=from(back.session,'green');
assert.equal(play(birdie,'Putter',.19,aim(birdie.state.ball)+.16),true);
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
assert.ok(distance(wedge.state.ball)<1);
const sand=from(pot.session,'sand');
play(sand,'SW',.42);
assert.equal(sand.getLie().surface,'green');
assert.ok(distance(sand.state.ball)<1.5);
assert.equal(sand.state.history.at(-1).metrics.startingLie,'sand');
assert.equal(storage.getItem(stateKey),snapshot);
assert.deepEqual(post('board'),board);
assert.equal(board.attempts,3);
assert.deepEqual(api.organizer({action:'series-progress',id:series.id,player}).days,[2]);

const old=JSON.parse(snapshot),oldEvent=old.events[id];
oldEvent.event.challenges[0].setup.windSeed='tipmas-riviera-6-weather-v1';
oldEvent.shots[player]['1'.repeat(36)].session.setup.windSeed='tipmas-riviera-6-weather-v1';
storage.setItem(stateKey,JSON.stringify(old));
const saved=post('start',{attempt:'1'.repeat(36)});
assert.deepEqual(saved.result,oldEvent.shots[player]['1'.repeat(36)]);
assert.equal(tipmasPlayOut(course,saved.session),null);
assert.equal(post('start',{attempt:'4'.repeat(36)}).session.setup.windSeed,'tipmas-riviera-6-weather-v2');
const current=JSON.parse(storage.getItem(stateKey));
assert.deepEqual(current.events[id].shots,oldEvent.shots);
assert.deepEqual(current.events[events[0].id],old.events[events[0].id]);
console.log('Riviera back-left birdie, two puttable routes, wedge from the green, pot recovery, unchanged attempts and safe old-score migration verified.');
