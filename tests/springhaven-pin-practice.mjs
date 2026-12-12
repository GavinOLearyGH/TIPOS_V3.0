import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {pagesEngine,practiceRequest,practiceQuery,enginePracticeQuery,putCandidateOnPracticeCourse} from '../daily-challenge/pin-review/practice-setup.mjs';

const base=pathToFileURL(resolve(process.argv[2]??'daily-challenge/course/releases/'+pagesEngine)+'/');
const [{createConnectedCourse},{createRound},{createWind}]=await Promise.all([
    'course/connected-view.mjs','core/round.mjs','core/wind.mjs'
].map(p=>import(new URL(p,base))));
const data=JSON.parse(readFileSync(new URL('../daily-challenge/pin-review/data.json',import.meta.url)));
const before=new Map(data.holes.map(h=>[h.number,createConnectedCourse(h.number).pins[0].id]));
const distanceByHole=new Map();
for(const h of data.holes)for(const selected of h.candidates){
    const input=practiceQuery(data.days[0].date,h.number,selected.id,14);
    for(const key of ['ace','official','series','cross','mode','weather','conditions','mph','pin','tee'])input.set(key,'ignored');
    const launch=practiceRequest(data,input);
    assert.equal(launch.pin,selected);
    const setup=putCandidateOnPracticeCourse(createConnectedCourse(h.number),launch.pin);
    const query=enginePracticeQuery(launch,setup.tee.id,setup.pinId);
    assert.deepEqual([...query.keys()],['hole','tee','pin','windAngle','mph','windSeed','speed','theme']);
    assert.equal(query.get('hole'),String(h.number));
    assert.equal(query.get('mph'),'0');
    assert.equal(query.get('speed'),'1.34');
    assert.equal(setup.tee.name,'Rawlins (Blue)');
    const engineCourse=createConnectedCourse(h.number);
    assert.equal(engineCourse.pins[0].id,before.get(h.number));
    const wind=createWind(Object.fromEntries(query));
    for(const time of [0,1,60,240])assert.equal(wind.sample(time).mph,0);
    const round=createRound(engineCourse,{tee:setup.tee.id,pin:query.get('pin'),greenSpeed:Number(query.get('speed')),windProfile:Object.fromEntries(query)});
    assert.equal(round.settings.pin.x,selected.x);
    assert.equal(round.settings.pin.z,selected.z);
    assert.equal(round.state.ball.x,setup.tee.x);
    assert.equal(round.state.ball.z,setup.tee.z);
    const set=distanceByHole.get(h.number)??new Set();
    set.add(setup.yards);distanceByHole.set(h.number,set);
}
for(const hole of [6,8,9,17])assert.ok(distanceByHole.get(hole).size>=3);
const fallback=practiceRequest(data,new URLSearchParams('day=bad&hole=99&cup=arbitrary&stimp=20&official=today'));
assert.equal(fallback.hole.number,data.days[0].play1);
assert.equal(fallback.pin.id,data.days[0].pins[fallback.hole.number]);
assert.equal(fallback.stimp,11);
console.log('Verified exact physics pins, the fixed blue tee and calm wind for all 88 candidates, including hostile URL inputs.');
