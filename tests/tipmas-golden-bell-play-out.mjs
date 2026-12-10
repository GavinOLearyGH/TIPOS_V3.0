import assert from 'node:assert/strict';
import {openRehearsal,stateKey} from '../daily-challenge/events/rehearsal.mjs';
import {makeTipmasWeatherPilot,courseForActivity} from '../daily-challenge/events/tipmas-pilot.mjs';
import {tipmasPlayOut} from '../daily-challenge/events/tipmas-play-out.mjs';
import {newEventAceCompetition,applyCompetitionShot} from '../daily-challenge/core/competition.mjs';

const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
const api=openRehearsal({storage,clock:()=>Date.UTC(2026,11,10,17)});
const {events,series}=makeTipmasWeatherPilot('test'),event=events[6],id=event.id,player='a'.repeat(36);
const course=courseForActivity(event.challenges[0]),pin=course.pins.find(p=>p.id==='sunday-right'),setup=event.challenges[0].setup;
const call=(action,args={})=>api.player(id,action,{player,...args});
const progress=()=>api.organizer({action:'series-progress',id:series.id,player});
const standings=()=>api.organizer({action:'series-tournament',id:series.id,player});
const aim=Math.atan2(pin.z,pin.x),distance=b=>Math.hypot(pin.x-b.x,pin.z-b.z);
const shot=(club,power,heading,releaseTick=0,position=0)=>({hole:12,club,power,heading,position,releaseTick});
const tee=(attempt,...args)=>call('shot',{attempt:attempt.repeat(36),shot:shot(...args)}).result;

assert.equal(course.tees[0].yards,155);
assert.equal(setup.pin,'sunday-right');
assert.equal(Math.round(distance(course.tees[0])/.9144),168);
assert.equal(course.surface(pin.x,pin.z),'green');
assert.deepEqual([setup.windSeed,setup.mph,setup.gustMph,setup.windAngle,setup.speed,setup.weather.sky,setup.weather.temperature],
 ['tipmas-augusta-national-12-weather-v1','4','8','225','1.1','partly cloudy',67]);

// Install an actual pre-R4 saved shot, then exercise the browser migration.
call('join',{name:'Golden Bell tester'});
const initial=JSON.parse(storage.getItem(stateKey)),oldRec=initial.events[id],oldChallenge=oldRec.event.challenges[0];
oldChallenge.setup.pin='center';delete oldChallenge.archivedPin;delete oldChallenge.pinLabel;
const archivedKey='1'.repeat(36);
const legacy=newEventAceCompetition({day:event.day,build:'test',id:archivedKey,hole:12,setup:oldChallenge.setup,eventCourse:course});
const legacyShot=applyCompetitionShot(legacy,shot('5 Iron',.975,.035,7980,.12),course);
assert.equal(legacyShot.outcome,'in-play');
const archived={attempt:archivedKey,session:legacyShot,mm:legacyShot.mm,outcome:legacyShot.outcome,ace:legacyShot.ace};
oldRec.shots[player]={[archivedKey]:archived};
const unrelated=initial.events[events[5].id];
storage.setItem(stateKey,JSON.stringify(initial));

assert.equal(call('start',{attempt:archivedKey}).session.setup.pin,'center');
assert.equal(tipmasPlayOut(course,legacyShot),null);
assert.equal(call('start',{attempt:'2'.repeat(36)}).session.setup.pin,'sunday-right');
assert.deepEqual(call('board').leaders,[]);
assert.equal(call('board').attempts,0);
assert.equal(call('board').archivedAttempts,1);
assert.equal(call('board',{archive:true}).leaders[0].mm,legacyShot.mm);
assert.equal(call('player').best,null);
assert.deepEqual(progress().days,[7]);
assert.deepEqual([standings().mine.played,standings().mine.scored],[1,0]);
assert.deepEqual(JSON.parse(storage.getItem(stateKey)).events[events[5].id],unrelated);

const right=tee('2','5 Iron',.995,aim+.02),middle=tee('3','5 Iron',.975,.035,7980,.12);
const sand=tee('4','4 Iron',.91,.04),wet=tee('5','5 Iron',.9,aim);
assert.equal(right.outcome,'in-play');
assert.ok(right.mm<800);
assert.ok(middle.mm>13000&&middle.mm<16000);
assert.equal(wet.outcome,'water');
assert.equal(wet.mm,null);
assert.equal(call('board').leaders[0].mm,right.mm);
assert.equal(call('board').attempts,4);
assert.equal(call('board',{archive:true}).attempts,1);
assert.deepEqual([standings().mine.played,standings().mine.scored],[1,1]);
assert.equal(standings().inProgress[0].bestMm,right.mm);
assert.deepEqual(progress().days,[7]);

const snapshot=storage.getItem(stateKey);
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
 let ticks=0;
 while(['air','roll','drop'].includes(round.state.ball.mode)&&ticks++<7000)round.step();
 assert.ok(ticks<7000,'shot must settle');
 return distance(round.state.ball);
}
const birdie=from(right,'green');
assert.equal(course.aimTarget(course.tees[0],pin),pin);
assert.equal(course.aimTarget(course.tees[0],course.pins[0]).id,'center');
assert.equal(course.aimTarget(birdie.state.ball,pin),pin);
stroke(birdie,'Putter',.17);
assert.ok(birdie.state.complete);
assert.equal(birdie.state.strokes,2);
const lag=from(middle,'green');
assert.ok(stroke(lag,'Putter',.64)<4);
assert.equal(lag.getLie().surface,'green');
assert.equal(lag.state.penalties,0);
const carefulLag=from(middle,'green');
assert.ok(stroke(carefulLag,'Putter',.78,-.14)<1.2);
assert.equal(carefulLag.getLie().surface,'green');
const recovery=from(sand,'sand');
assert.ok(recovery.state.ball.x>pin.x);
assert.ok(stroke(recovery,'SW',.28)<1);
assert.equal(recovery.getLie().surface,'green');
const retee=from(wet,'tee');
assert.deepEqual([retee.state.teed,retee.state.strokes,retee.state.penalties],[true,2,1]);
assert.ok(stroke(retee,'4 Iron',.925,.015)<2);
assert.equal(retee.getLie().surface,'green');
assert.equal(retee.state.strokes,3);
assert.equal(storage.getItem(stateKey),snapshot,'play-out must not write any ranking or progress');
assert.deepEqual(JSON.parse(snapshot).events[id].shots[player][archivedKey],archived);
console.log('Golden Bell R4, safe lag, rear-bunker recovery, creek penalty, and isolated rankings with archived scores and progress preserved verified.');
