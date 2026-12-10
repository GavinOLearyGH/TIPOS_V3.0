import assert from 'node:assert/strict';
import {openRehearsal,stateKey} from '../daily-challenge/events/rehearsal.mjs';
import {tipmasPlayOut} from '../daily-challenge/events/tipmas-play-out.mjs';
import {makeTipmasWeatherPilot,courseForActivity} from '../daily-challenge/events/tipmas-pilot.mjs';
import {groundGradient} from '../daily-challenge/core/physics.mjs';

const storageMap=new Map();
const storage={getItem:k=>storageMap.get(k),setItem:(k,v)=>storageMap.set(k,v)};
const api=openRehearsal({storage,clock:()=>Date.UTC(2026,11,10,17)});
const {events,series}=makeTipmasWeatherPilot('test'),event=events[2],id=event.id,player='c'.repeat(36);
const course=courseForActivity(event.challenges[0]),pin=course.pins[0];
const call=(action,args={})=>api.player(id,action,{player,...args});
const tee=(attempt,club,power,heading=0)=>call('shot',{attempt:attempt.repeat(36),shot:{hole:13,club,power,heading,position:0,releaseTick:0}}).result;
const cupDistance=b=>Math.hypot(pin.x-b.x,pin.z-b.z);
const from=(result,lie)=>{
 const round=tipmasPlayOut(course,result.session);
 assert.ok(round);
 assert.deepEqual(round.state.ball,result.session.state.ball);
 assert.notEqual(round.state.ball,result.session.state.ball);
 assert.equal(round.getLie().surface,lie);
 assert.equal(round.state.strokes,1);
 return round;
};
function stroke(round,club,power,offset=0){
 const b=round.state.ball,heading=Math.atan2(pin.z-b.z,pin.x-b.x)+offset;
 assert.ok(round.hit(club,power,heading,0));
 let ticks=0,closest=cupDistance(b),greenGrade=0;
 while(['air','roll','drop'].includes(round.state.ball.mode)&&ticks++<6000){
  round.step();
  const b=round.state.ball;
  closest=Math.min(closest,cupDistance(b));
  if(round.getLie().surface==='green'){
   const grade=groundGradient(course.ground,b.x,b.z);
   greenGrade=Math.max(greenGrade,Math.hypot(grade.x,grade.z));
  }
 }
 assert.ok(ticks<6000);
 return {closest,greenGrade,finish:cupDistance(round.state.ball)};
}

assert.equal(course.tees[0].yards,115);
assert.equal(pin.marker,'wicker');
assert.ok(course.teeCamera.height<3&&course.teeCamera.lens>1);
call('join',{name:'Merion tester'});
const center=tee('1','9 Iron',.938),floor=tee('2','GW',1),lip=tee('3','PW',.97);
const high=tee('4','9 Iron',.945,-.03),low=tee('5','9 Iron',.94,.035);
const full=tee('6','PW',1);
const snapshot=storage.getItem(stateKey),board=call('board');
assert.equal(full.session.state.ball.firstLie,'green');
assert.equal(lip.session.state.ball.firstLie,'sand');
const birdie=from(center,'green');
stroke(birdie,'Putter',.11);
assert.equal(birdie.state.complete,true);
assert.equal(birdie.state.strokes,2);
const sand=from(floor,'sand');
assert.ok(course.ground(pin.x,pin.z)-course.ground(sand.state.ball.x,sand.state.ball.z)>2);
assert.ok(stroke(sand,'SW',.60).finish<.52);
assert.equal(sand.getLie().surface,'green');
assert.equal(sand.state.history.at(-1).metrics.startingLie,'sand');
const par=stroke(sand,'Putter',.16);
assert.ok(par.finish<.24);
const nearLip=from(lip,'sand');
assert.ok(stroke(nearLip,'LW',.51).finish<1.6);
assert.equal(nearLip.getLie().surface,'green');
const highPutt=from(high,'green');
assert.ok(course.ground(highPutt.state.ball.x,highPutt.state.ball.z)>course.ground(pin.x,pin.z));
const downhill=stroke(highPutt,'Putter',.35,.06);
assert.ok(downhill.closest<.13&&downhill.finish<1.65);
assert.ok(downhill.greenGrade<.07);
for(const p of [.38,.42,.44,.47]){
 const uphill=from(low,'green');
 assert.ok(course.ground(uphill.state.ball.x,uphill.state.ball.z)<course.ground(pin.x,pin.z));
 const result=stroke(uphill,'Putter',p);
 assert.ok(result.finish<1.8&&result.finish-result.closest<.16);
 assert.equal(uphill.getLie().surface,'green');
}
assert.equal(storage.getItem(stateKey),snapshot);
assert.deepEqual(call('board'),board);
assert.equal(board.attempts,6);
assert.deepEqual(api.organizer({action:'series-progress',id:series.id,player}).days,[3]);

const old=JSON.parse(snapshot),oldEvent=old.events[id];
oldEvent.event.challenges[0].setup.windSeed='tipmas-merion-east-13-weather-v1';
oldEvent.shots[player]['1'.repeat(36)].session.setup.windSeed='tipmas-merion-east-13-weather-v1';
storage.setItem(stateKey,JSON.stringify(old));
const saved=call('start',{attempt:'1'.repeat(36)});
assert.deepEqual(saved.result,oldEvent.shots[player]['1'.repeat(36)]);
assert.equal(tipmasPlayOut(course,saved.session),null);
assert.equal(call('start',{attempt:'7'.repeat(36)}).session.setup.windSeed,'tipmas-merion-east-13-weather-v2');
const stored=JSON.parse(storage.getItem(stateKey));
assert.deepEqual(stored.events[id].shots,oldEvent.shots);
assert.deepEqual(stored.events[events[1].id],old.events[events[1].id]);
console.log('Merion wicker basket, fair carry, two bunker recoveries, downhill and uphill putts, unchanged Day 3 score and safe revision migration verified.');
