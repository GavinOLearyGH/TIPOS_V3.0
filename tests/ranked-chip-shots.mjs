import assert from 'node:assert/strict';
import {
    applyCompetitionShot,competitionAllowsChipShots,competitionAllowsOverdrive,dayKey,
    newCompetition,officialChipStart,restoreCompetitionRound
} from '../daily-challenge/core/competition.mjs';
import {createConnectedCourse} from '../daily-challenge/course/connected-view.mjs';
import {chipTypes} from '../daily-challenge/core/short-game.mjs';
import {newBall} from '../daily-challenge/core/physics.mjs';

const oldDay='2026-12-06',newDay=officialChipStart;
assert.equal(dayKey(new Date('2026-12-07T04:59:59Z')),oldDay);
assert.equal(dayKey(new Date('2026-12-07T05:00:00Z')),newDay);
const yard=.9144,build='ranked-chip-test';
const previous=(kind,day=oldDay)=>newCompetition(day,'previous-rules','test-old-'+kind,kind);
const current=kind=>newCompetition(newDay,build,'test-new-'+kind,kind);
function putOnGrass(session,yards){
    const course=createConnectedCourse(session.hole),pin=course.pins[0];
    for(let i=0;i<180;i++){
        const angle=i*Math.PI/90;
        const point={x:pin.x+yards*yard*Math.cos(angle),z:pin.z+yards*yard*Math.sin(angle)};
        if(!['fairway','surround'].includes(course.surface(point.x,point.z))||course.isOutOfBounds(point.x,point.z))continue;
        session.state.ball=newBall(point,course.ground);
        session.state.teed=false;
        return Math.atan2(pin.z-point.z,pin.x-point.x);
    }
    throw Error('No suitable test lie');
}
function chip(session,shotType,yards=22,club='SW'){
    return {hole:session.hole,club,shotType,power:.55,position:0,releaseTick:session.state.windTick,
        heading:putOnGrass(session,yards)};
}

for(const kind of ['three','nine','eighteen']){
    const earlier=previous(kind),eligible=current(kind);
    assert(!competitionAllowsChipShots(earlier));
    assert(competitionAllowsChipShots(eligible));
    assert(competitionAllowsOverdrive(earlier)&&competitionAllowsOverdrive(eligible));
    assert.equal(eligible.rules.chipShots,'chip-shots-v1');

    const saved=JSON.parse(JSON.stringify(earlier));
    assert.throws(()=>applyCompetitionShot(saved,chip(saved,'chip-spin')),/Invalid official shot/);
    const oldShot=chip(saved,'run');
    const oldResult=applyCompetitionShot(saved,oldShot);
    assert.equal(oldResult.build,saved.build);
    assert.equal(oldResult.state.history.at(-1).metrics.shotType,'Chip & Run');

    for(const type of chipTypes){
        const session=JSON.parse(JSON.stringify(eligible));
        const shot=chip(session,type,47);
        const result=applyCompetitionShot(session,shot);
        const repeated=applyCompetitionShot(JSON.parse(JSON.stringify(session)),JSON.parse(JSON.stringify(shot)));
        assert.deepEqual(result,repeated,'Ranked replay reconstructs the same shot');
        assert.equal(result.revision,1);
        assert.equal(result.shots.at(-1).shotType,type);
        assert.equal(result.state.history.at(-1).metrics.contact,'Perfect chip');
        assert(competitionAllowsChipShots(result));
    }

    const rogue=structuredClone(eligible);
    assert.throws(()=>applyCompetitionShot(rogue,chip(rogue,'roll')),/Invalid official shot/);
    assert.throws(()=>applyCompetitionShot(rogue,chip(rogue,'run')),/Invalid official shot/);
    assert.throws(()=>applyCompetitionShot(rogue,chip(rogue,'chip-spin',51)),/Shot could not start/);
    assert.throws(()=>applyCompetitionShot(rogue,chip(rogue,'chip-spin',22,'GW')),/Shot could not start/);
    const onTee={hole:eligible.hole,club:'SW',shotType:'chip-spin',power:.55,position:0,releaseTick:0,heading:0};
    assert.throws(()=>applyCompetitionShot(eligible,onTee),/Shot could not start/);
}

// A save with the legacy rule set is never upgraded merely by restoring it.
// It keeps its old build even if loaded via the new entry page.
const oldRulesOnCutover=previous('nine',newDay);
delete oldRulesOnCutover.rules.chipShots;
const oldAttempt=chip(oldRulesOnCutover,'chip-sit');
assert(!restoreCompetitionRound(oldRulesOnCutover).hit('SW',.55,oldAttempt.heading,0,'chip-sit'));
assert.throws(()=>applyCompetitionShot(oldRulesOnCutover,oldAttempt),/Invalid official shot/);

// A short putt advances to the next hole without losing the new rule.
const nine=current('nine'),c1=createConnectedCourse(nine.hole),pin=c1.pins[0];
nine.state.ball=newBall({x:pin.x-.14,z:pin.z},c1.ground);
nine.state.teed=false;
const next=applyCompetitionShot(nine,{hole:nine.hole,club:'Putter',power:.09,heading:0,position:0,releaseTick:0});
assert.notEqual(next.hole,nine.hole);
assert.equal(next.build,nine.build);
assert(competitionAllowsChipShots(next));
assert.equal(applyCompetitionShot(next,chip(next,'chip-sit')).shots.at(-1).shotType,'chip-sit');

const ace=current('ace');
assert(!competitionAllowsChipShots(ace),'Play 1 remains a single tee shot');
assert(competitionAllowsOverdrive(ace),'The existing Overdrive rule did not change');
assert.throws(()=>applyCompetitionShot(ace,{hole:ace.hole,club:'SW',shotType:'chip-roll',power:.55,heading:0,position:0,releaseTick:0}),/Invalid official shot/);

console.log('December 7 Eastern cutover, ranked chip legality and replay, older saves, next-hole carryover, and Play 1 isolation verified.');
