import assert from 'node:assert/strict';
import {openRehearsal,stateKey} from '../daily-challenge/events/rehearsal.mjs';
import {makeTipmasPilot,makeTipmasWeatherPilot,courseForActivity} from '../daily-challenge/events/tipmas-pilot.mjs';
import {tipmasPlayOut,tipmasPlayOutHint} from '../daily-challenge/events/tipmas-play-out.mjs';
import {newEventAceCompetition,applyCompetitionShot} from '../daily-challenge/core/competition.mjs';
import {standaloneView} from '../daily-challenge/course/standalone.mjs';
import {groundGradient} from '../daily-challenge/core/physics.mjs';

const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
const api=openRehearsal({storage,clock:()=>Date.UTC(2026,11,11,17)});
const {events,series}=makeTipmasWeatherPilot('test'),event=events[10],id=event.id,player='a'.repeat(36);
const {setup}=event.challenges[0],course=courseForActivity(event.challenges[0]),[pin]=course.pins;
const call=(action,args={})=>api.player(id,action,{player,...args});
const rank=()=>api.organizer({action:'series-tournament',id:series.id,player});
const distance=b=>Math.hypot(pin.x-b.x,pin.z-b.z),{ground,surface,greenBounds}=course;
const shot=(club,power,heading=0)=>({hole:16,club,power,heading,position:0,releaseTick:0});
const tee=(key,...args)=>call('shot',{attempt:key.repeat(36),shot:shot(...args)}).result;

assert.equal(course.tees[0].yards,233);
assert.equal(Math.round(distance(course.tees[0])/.9144),233);
assert.deepEqual([setup.tee,setup.pin,setup.windSeed,setup.mph,setup.windAngle,setup.speed,setup.weather.sky,setup.weather.temperature,setup.weather.eventTurf],
 ['walker-cup','center','tipmas-cypress-point-16-weather-v1','4','0','1','partly cloudy',62,'neutral']);
assert.equal(surface(100,0),'water');
assert.equal(surface(140,-55),'fairway');
assert.equal(surface(195.2,8.31),'green');
assert.equal(surface(195.05,8.31),'surround');
assert.ok(Math.abs(ground(195.05,8.31)-ground(195.2,8.31))<.08);
assert.ok(ground(pin.x,pin.z)-ground(100,0)>9);
for(let x=greenBounds.minX;x<=greenBounds.maxX;x+=.7)for(let z=greenBounds.minZ;z<=greenBounds.maxZ;z+=.7){
 if(surface(x,z)!=='green')continue;
 const grade=groundGradient(ground,x,z);
 assert.ok(Math.hypot(grade.x,grade.z)<.065);
}

// Check the actual opening camera, water notch and rock crests together.
const view=standaloneView(course),{back,height}=course.teeCamera,eyeY=ground(0,0)+height;
function visible(x,z,y){
 for(let q=-back+.3;q<x-.3;q+=.45){
  const t=(q+back)/(x+back);
  if(view.ground(q,z*t)>=eyeY*(1-t)+y*t)return false;
 }
 return true;
}
let visibleWater=0;
for(let z=-24;z<=38;z++)if(surface(150,z)==='water'&&visible(150,z,.04))visibleWater++;
assert.ok(visibleWater>=35,'the tee sightline should see open water across the eroded notch');
for(const [x,z] of [[119,0],[127,5],[139,5]]){
 assert.ok(course.isOutOfBounds(x,z)&&ground(x,z)>0&&ground(x,z)<2.2,'exposed rock fingers stay low and unplayable');
}
for(const [x,z] of [[204,-6],[204,0],[204,7],[213,0],[218,3],[221,7]]){
 assert.equal(surface(x,z),'green');
 assert.ok(visible(x,z,view.ground(x,z)),'the green face should be visible from the tee');
}
assert.equal(surface(130,0),'water');

for(const make of [makeTipmasPilot,makeTipmasWeatherPilot])for(const legacyRevision of [undefined,'pacific-v2']){
 const earlier=make('test').events[10],oldId=earlier.id;
 const act=(action,args={})=>api.player(oldId,action,{player,...args});
 act('join',{name:'Pacific tester'});
 const snap=JSON.parse(storage.getItem(stateKey)),rec=snap.events[oldId];
 const {setup:oldSetup}=rec.event.challenges[0];
 if(legacyRevision)oldSetup.terrainRevision=legacyRevision;
 else delete oldSetup.terrainRevision;
 const attempt='0'.repeat(36);
 const pre=newEventAceCompetition({day:earlier.day,build:'test',id:attempt,hole:16,setup:oldSetup,eventCourse:course});
 const session=applyCompetitionShot(pre,shot('5 Iron',1,-.28),course);
 assert.equal(session.outcome,'in-play');
 const saved={attempt,session,mm:session.mm,ace:session.ace,outcome:session.outcome};
 rec.shots[player]={[attempt]:saved};
 storage.setItem(stateKey,JSON.stringify(snap));
 assert.equal(act('start',{attempt:'e'.repeat(36)}).session.setup.terrainRevision,'pacific-v3');
 assert.equal(act('board').leaders[0].mm,saved.mm);
 assert.deepEqual(JSON.parse(storage.getItem(stateKey)).events[oldId].shots[player][attempt],saved);
 if(!legacyRevision)assert.equal(tipmasPlayOut(course,session),null);
 else{
  const resumed=tipmasPlayOut(course,session);
  assert.equal(resumed.getLie().surface,'fairway');
  assert.deepEqual([resumed.state.ball.x,resumed.state.ball.z],[session.state.ball.x,session.state.ball.z]);
  const removedLie=structuredClone(session);
  Object.assign(removedLie.state.ball,{x:130,z:0});
  assert.equal(tipmasPlayOut(course,removedLie),null);
 }
}

const clean=tee('1','Driver',.95),safe=tee('2','5 Iron',1,-.28),long=tee('3','Driver',1);
const short=tee('4','Driver',.87),wet=tee('5','Driver',.81);
assert.ok(clean.mm>850&&clean.mm<1300);
assert.equal(clean.session.state.ball.firstLie,'green');
assert.equal(short.session.state.ball.firstLie,'rough');
assert.ok(short.session.state.ball.x<greenBounds.minX,'a shot into the catch area should stay short');
assert.equal(wet.outcome,'water');
assert.equal(wet.mm,null);
const firstSaved=call('start',{attempt:'0'.repeat(36)}).result;
assert.equal(call('board').leaders[0].mm,firstSaved.mm);
assert.equal(call('player').best.mm,clean.mm);
assert.equal(call('board').attempts,6);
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
const birdie=from(clean,'green');
stroke(birdie,'Putter',.35);
assert.ok(birdie.state.complete);
assert.equal(birdie.state.strokes,2);
const left=from(safe,'fairway');
assert.match(tipmasPlayOutHint(course,left.state.ball,pin),/Left bailout/);
assert.ok(stroke(left,'PW',.72)<5);
assert.equal(left.getLie().surface,'green');
const rear=from(long,'sand');
assert.match(tipmasPlayOutHint(course,rear.state.ball,pin),/Back bunker/);
assert.ok(stroke(rear,'GW',.7)<2);
assert.equal(rear.getLie().surface,'green');
const retee=from(wet,'tee');
assert.deepEqual([retee.state.ball.x,retee.state.ball.z,retee.state.teed,retee.state.strokes,retee.state.penalties],[0,0,true,2,1]);
assert.ok(stroke(retee,'Driver',.95)<1.4);
assert.equal(retee.state.strokes,3);
assert.equal(retee.getLie().surface,'green');
assert.equal(storage.getItem(stateKey),snapshot);
assert.deepEqual(rank(),standings);
assert.deepEqual(api.organizer({action:'series-progress',id:series.id,player}).days,[11]);
console.log('Pacific Carry green and collar, left bailout, back sand, water re-tee and tee-shot-only leaderboard verified.');
