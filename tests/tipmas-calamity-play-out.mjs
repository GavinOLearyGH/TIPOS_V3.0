import assert from 'node:assert/strict';
import {openRehearsal,stateKey} from '../daily-challenge/events/rehearsal.mjs';
import {makeTipmasPilot,makeTipmasWeatherPilot,courseForActivity} from '../daily-challenge/events/tipmas-pilot.mjs';
import {tipmasPlayOut,tipmasPlayOutHint} from '../daily-challenge/events/tipmas-play-out.mjs';
import {newEventAceCompetition,applyCompetitionShot} from '../daily-challenge/core/competition.mjs';
import {groundGradient} from '../daily-challenge/core/physics.mjs';

const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
const api=openRehearsal({storage,clock:()=>Date.UTC(2026,11,10,17)});
const {events,series}=makeTipmasWeatherPilot('test'),event=events[9],id=event.id,player='a'.repeat(36);
const {setup}=event.challenges[0],course=courseForActivity(event.challenges[0]),[pin]=course.pins;
const call=(action,args={})=>api.player(id,action,{player,...args});
const rank=()=>api.organizer({action:'series-tournament',id:series.id,player});
const distance=b=>Math.hypot(pin.x-b.x,pin.z-b.z),{ground,surface,greenBounds}=course;
const shot=(club,power,heading,releaseTick=0,position=0)=>({hole:16,club,power,heading,position,releaseTick});
const tee=(key,...args)=>call('shot',{attempt:key.repeat(36),shot:shot(...args)}).result;

assert.equal(course.tees[0].yards,236);
assert.equal(Math.round(distance(course.tees[0])/.9144),236);
assert.deepEqual([setup.tee,setup.pin,setup.windSeed,setup.mph,setup.gustMph,setup.windAngle,setup.speed,setup.weather.sky,setup.weather.temperature,setup.weather.eventTurf],
 ['open','center','tipmas-royal-portrush-16-weather-v1','8','12','270','1','overcast',59,'neutral']);
assert.equal(course.teeCamera.height,2.8);
assert.equal(course.renderGround(0,0),ground(0,0));
assert.equal(course.renderGround(pin.x,pin.z),ground(pin.x,pin.z));
assert.equal(course.shapes.sand,undefined);
assert.equal(course.waterHeight,-Infinity);
assert.equal(surface(215.9,-21.7),'surround');
assert.ok(ground(pin.x,0)-ground(215.9,-21.7)>2);
assert.ok(ground(pin.x,0)-ground(205,40)>15);
for(let x=greenBounds.minX;x<=greenBounds.maxX;x+=.35)for(let z=greenBounds.minZ;z<=greenBounds.maxZ;z+=.35){
 if(surface(x,z)!=='green')continue;
 const grade=groundGradient(ground,x,z);
 assert.ok(Math.hypot(grade.x,grade.z)<.045,'the cliff must not spill onto the putting surface');
}

for(const make of [makeTipmasPilot,makeTipmasWeatherPilot]){
 const earlier=make('test').events[9],oldId=earlier.id;
 const act=(action,args={})=>api.player(oldId,action,{player,...args});
 act('join',{name:'Calamity tester'});
 const snap=JSON.parse(storage.getItem(stateKey)),rec=snap.events[oldId];
 const {setup:oldSetup}=rec.event.challenges[0];delete oldSetup.terrainRevision;
 const attempt='0'.repeat(36);
 const pre=newEventAceCompetition({day:earlier.day,build:'test',id:attempt,hole:16,setup:oldSetup,eventCourse:course});
 const session=applyCompetitionShot(pre,shot('Driver',1,.22,7620),course);
 assert.equal(session.outcome,'in-play');
 const saved={attempt,session,mm:session.mm,ace:session.ace,outcome:session.outcome};
 rec.shots[player]={[attempt]:saved};
 storage.setItem(stateKey,JSON.stringify(snap));
 assert.equal(act('start',{attempt:'e'.repeat(36)}).session.setup.terrainRevision,'calamity-v2');
 assert.equal(act('board').leaders[0].mm,saved.mm);
 assert.deepEqual(JSON.parse(storage.getItem(stateKey)).events[oldId].shots[player][attempt],saved);
 assert.equal(tipmasPlayOut(course,session),null);
}
const clean=tee('1','Driver',.986,.083,7620),left=tee('2','Driver',.978,.008,7620);
const right=tee('3','Driver',1,.22,7620),short=tee('4','Driver',.9,.08,7620);
assert.ok(clean.mm>1800&&clean.mm<2200);
assert.equal(clean.session.state.ball.firstLie,'green');
assert.equal(right.outcome,'in-play');
assert.equal(right.session.state.penalties,0);
assert.ok(ground(pin.x,0)-right.session.state.ball.y>16.5);
const firstSaved=call('start',{attempt:'0'.repeat(36)}).result;
assert.equal(call('board').leaders[0].mm,firstSaved.mm);
assert.equal(call('player').best.mm,clean.mm);
assert.equal(call('board').attempts,5);
const snapshot=storage.getItem(stateKey),standings=rank();

function from(result,lie){
 const round=tipmasPlayOut(course,result.session);
 assert.ok(round);
 assert.equal(round.getLie().surface,lie);
 assert.deepEqual(round.state.ball,result.session.state.ball);
 assert.notEqual(round.state.ball,result.session.state.ball);
 assert.equal(round.state.strokes,1);
 assert.equal(round.state.windTick,result.session.state.windTick);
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
stroke(birdie,'Putter',.32);
assert.ok(birdie.state.complete);
assert.equal(birdie.state.strokes,2);
const hollow=from(left,'surround');
assert.match(tipmasPlayOutHint(course,hollow.state.ball,pin),/Locke’s Hollow/);
assert.ok(stroke(hollow,'LW',.57)<.65);
assert.equal(hollow.getLie().surface,'green');
const apron=from(short,'fairway');
assert.ok(stroke(apron,'PW',.5)<2.5);
assert.equal(apron.getLie().surface,'green');
const direct=from(right,'rough');
assert.match(tipmasPlayOutHint(course,direct.state.ball,pin),/Chasm lie/);
assert.ok(stroke(direct,'SW',.76)>30);
assert.equal(direct.getLie().surface,'rough');
assert.equal(direct.state.penalties,0);
const escape=from(right,'rough'),low=escape.state.ball.y;
stroke(escape,'PW',1,1.15);
assert.ok(escape.state.ball.y-low>16);
assert.ok(stroke(escape,'PW',.45)<2);
assert.equal(escape.getLie().surface,'green');
assert.equal(escape.state.strokes,3);
assert.equal(escape.state.penalties,0);
assert.equal(storage.getItem(stateKey),snapshot);
assert.deepEqual(rank(),standings);
assert.deepEqual(api.organizer({action:'series-progress',id:series.id,player}).days,[10]);
console.log('Calamity Corner carried green, Locke’s Hollow, no-penalty chasm escape, preserved scores and ranked tee shot verified.');
