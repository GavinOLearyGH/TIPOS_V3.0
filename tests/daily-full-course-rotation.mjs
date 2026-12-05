import assert from 'node:assert/strict';
import {dailyAceHole,dailyAceSetup,dailyLineup,dayKey,newCompetition,restoreCompetitionRound} from '../daily-challenge/core/competition.mjs';
import {holeByNumber,playableHoles} from '../daily-challenge/course/catalog.mjs';
import {createConnectedCourse} from '../daily-challenge/course/connected-view.mjs';
import {roundPar,roundTieHole} from '../daily-challenge/core/series.mjs';

const cutover='2026-12-05',previous='2026-12-04';
assert.equal(dayKey(new Date('2026-12-05T04:59:59Z')),previous);
assert.equal(dayKey(new Date('2026-12-05T05:00:00Z')),cutover);
assert.equal(dailyAceHole(previous),6);
assert.deepEqual(dailyLineup(previous,'three'),[7,2,9]);
assert.equal(dailyAceHole('2026-11-24'),6);
assert.deepEqual(dailyLineup('2026-11-23','three'),[1,2,3]);
assert.equal(dailyAceHole(cutover),13);
assert.deepEqual(dailyLineup(cutover,'three'),[1,8,16]);

const all=playableHoles.map(hole=>hole.number),front=all.slice(0,9);
const eligible=par=>playableHoles.filter(hole=>hole.par===par).map(hole=>hole.number);
const cycle=[3,4,5].reduce((count,par)=>count*eligible(par).length,1);
const acePicks=new Set(),lineups=new Set(),threePicks=new Set();
const liveAceShots=new Set(),liveThreeOpeners=new Set();
for(let i=0;i<cycle;i++){
    const day=new Date(Date.parse(cutover)+i*86400000).toISOString().slice(0,10);
    const ace=dailyAceHole(day),three=dailyLineup(day,'three');
    assert.deepEqual(three.map(hole=>holeByNumber(hole).par),[4,5,3]);
    assert.notEqual(ace,three[2],'The same day does not repeat the par 3 in both modes');
    assert.deepEqual(dailyLineup(day,'nine'),front);
    assert.deepEqual(dailyLineup(day,'eighteen'),all);
    acePicks.add(ace);
    lineups.add(three.join('-'));
    three.forEach(hole=>threePicks.add(hole));

    const aceSetup=dailyAceSetup(day),aceCourse=createConnectedCourse(ace);
    assert(aceCourse.tees.some(t=>t.id===aceSetup.tee),'The par 3 has the assigned tee');
    assert(aceCourse.pins.some(p=>p.id===aceSetup.pin),'The par 3 has the assigned pin');
    if(!liveAceShots.has(ace)){
        const attempt=newCompetition(day,'test','ace-test','ace');
        const {state,settings}=restoreCompetitionRound(attempt);
        assert.equal(attempt.hole,ace);
        assert.equal(aceCourse.surface(state.ball.x,state.ball.z),'tee');
        assert.equal(aceCourse.isOutOfBounds(settings.pin.x,settings.pin.z),false);
        liveAceShots.add(ace);
    }
    if(!liveThreeOpeners.has(three[0])){
        const attempt=newCompetition(day,'test','three-test','three');
        assert.deepEqual(attempt.holes,three);
        assert.equal(attempt.hole,three[0]);
        assert.equal(roundPar(attempt),12);
        assert.equal(roundTieHole(attempt),three[2]);
        liveThreeOpeners.add(three[0]);
    }
}
assert.deepEqual([...acePicks].sort((a,b)=>a-b),eligible(3));
assert.deepEqual([...threePicks].sort((a,b)=>a-b),all);
assert.equal(lineups.size,cycle,'Every legal combination appears once before the rotation repeats');
console.log('Eastern cutover, all five Play 1 par 3s, all 150 Play 3 combinations, unchanged Play 9 and Play 18 passed.');
