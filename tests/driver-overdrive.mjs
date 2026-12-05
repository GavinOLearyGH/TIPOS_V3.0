import assert from 'node:assert/strict';
import {ballPullPower,keyboardPower,reserveOverdrivePull,shotPower} from '../daily-challenge/core/controls.mjs';
import {canDriverOverdrive,executionWindow,isPerfectOverdrive,perfectOverdriveWindow,perfectTimingWindow,strikeRate} from '../daily-challenge/core/execution.mjs';
import {createRound} from '../daily-challenge/core/round.mjs';
import {applyCompetitionShot,competitionAllowsOverdrive,dayKey,newCompetition,officialOverdriveStart,restoreCompetitionRound} from '../daily-challenge/core/competition.mjs';

const pull={y:300,travel:160};
reserveOverdrivePull(pull,500);
assert.equal(pull.travel,160);
assert.equal(ballPullPower(pull,460,false,true),1);
assert.equal(ballPullPower(pull,469,false,true),1,'The extra pull has a 100% detent');
assert.equal(shotPower(ballPullPower(pull,478,false,true),true),1.05);
assert.equal(shotPower(ballPullPower(pull,486,false,true),true),1.10);
assert.equal(ballPullPower(pull,700,false,false),1,'Other clubs and official play still cap at 100%');
assert.equal(ballPullPower(pull,469,false,true),1,'Ease forward to leave Overdrive');
assert.equal(ballPullPower(pull,700,true,true),1,'No Overdrive for putts');
const shortViewport={y:650,travel:120};
reserveOverdrivePull(shortViewport,740);
assert.equal(shortViewport.travel,56);
assert.equal(shotPower(ballPullPower(shortViewport,732,false,true),true),1.10,'Reachable above the edge of a short screen');
assert.equal(shotPower(1.10),1);
assert.equal(keyboardPower(2500),1);
assert.equal(keyboardPower(1450,true),1);
assert.equal(keyboardPower(1750,true),1.1);
assert(canDriverOverdrive('Driver','teed'));
for(const lie of ['tee','fairway','rough','sand'])assert(!canDriverOverdrive('Driver',lie));
assert(!canDriverOverdrive('3 Wood','teed'));
assert.equal(perfectTimingWindow('Driver',1,'teed'),.05);
assert.equal(perfectTimingWindow('Driver',1.1,'teed'),0);
assert(Math.abs(strikeRate(1.1)/strikeRate(1)-1.15)<1e-9,'Speed up Overdrive, not the regular swing');
assert.equal(strikeRate(1),1.1);
const stockWindow=executionWindow('Driver',1,'teed'),extraWindow=executionWindow('Driver',1.1,'teed');
assert(Math.abs(extraWindow/stockWindow-.52)<1e-8&&extraWindow>.05);
assert.equal(perfectOverdriveWindow('Driver',1.1,'teed'),extraWindow*.5);
for(const power of [1.01,1.05,1.1]){
    const center=perfectOverdriveWindow('Driver',power,'teed');
    for(const position of [0,-center*.95,center*.95])assert(isPerfectOverdrive('Driver',power,'teed',position));
    for(const position of [-center*1.05,center*1.05,.8])assert(!isPerfectOverdrive('Driver',power,'teed',position));
}
assert(!isPerfectOverdrive('Driver',1,'teed',0));
assert(!isPerfectOverdrive('Driver',1.1,'fairway',0));
assert(!isPerfectOverdrive('3 Wood',1.1,'teed',0));

const flat={ground:()=>0,surface:()=> 'fairway',bounds:{minX:-200,maxX:850,minZ:-480,maxZ:480},
    tees:[{id:'tee',x:0,z:0}],pins:[{id:'pin',x:760,z:0}]};
const practice=()=>createRound(flat,{allowDriverOverdrive:true});
function drive(power,timing){
    const round=practice();
    assert(round.hit('Driver',power,0,timing));
    for(let i=0;i<21600&&!round.state.history.length;i++)round.step();
    const shot=round.state.history[0];
    return {carry:shot.metrics.carry/.9144,offline:shot.to.z/.9144,label:shot.metrics.contact,power:shot.metrics.power};
}
const stock=drive(1,0),best=drive(1.10,0),normalClean=drive(1,.075),nearMiss=drive(1.10,.075);
assert(Math.abs(stock.carry-240.3)<.2,'Keep the regular 100% perfect drive');
assert(best.carry-stock.carry>5&&best.carry-stock.carry<8);
assert.equal(best.power,1.1);
assert.match(best.label,/Overdrive · Clean strike/);
assert(nearMiss.carry<=normalClean.carry&&nearMiss.carry>normalClean.carry-3);
const stockMiss=drive(1,.35),miss=drive(1.10,.35),early=drive(1.10,-.35);
assert(miss.carry<stockMiss.carry-8&&miss.offline>stockMiss.offline+8&&early.offline<0);
assert.match(miss.label,/Overdrive miss/);
assert(!practice().hit('3 Wood',1.1,0));
assert(!practice().hit('Driver',1.101,0));
const offDeck=practice();
offDeck.state.teed=false; // A ball resting on grass is not teed up.
assert(!offDeck.hit('Driver',1.10,0));
assert(!createRound(flat).hit('Driver',1.1,0));
const beforeCutover=new Date(officialOverdriveStart+'T04:59:59Z');
const priorDay=dayKey(beforeCutover);
assert(priorDay<officialOverdriveStart);
assert.equal(dayKey(new Date(beforeCutover.getTime()+1000)),officialOverdriveStart);
for(const kind of ['ace','three','nine','eighteen']){
    const before=newCompetition(priorDay,'previous-build','previous-'+kind,kind);
    const official=newCompetition(officialOverdriveStart,'overdrive-test','test-'+kind,kind);
    const send=(session,change={})=>applyCompetitionShot(session,{hole:session.hole,club:'Driver',power:1.1,position:0,heading:0,releaseTick:session.state.windTick,...change});
    assert(!competitionAllowsOverdrive(before));
    assert.throws(()=>send(before),/Invalid official shot/);
    const previousRules={...official,rules:undefined};
    assert.throws(()=>send(previousRules),/Invalid official shot/,'No implicit upgrade of an existing attempt');
    assert(competitionAllowsOverdrive(official));
    assert.equal(restoreCompetitionRound(official).getLie().id,'teed');
    const result=send(official);
    assert.equal(result.shots[0].power,1.1);
    assert.match(result.state.history.at(-1).metrics.contact,/Overdrive · Clean strike/);
    assert(competitionAllowsOverdrive(result));
    assert.throws(()=>send(official,{club:'4 Iron'}),/Invalid official shot/);
    assert.throws(()=>send(official,{power:1.105}),/Invalid official shot/);
    assert.throws(()=>send(official,{power:1.052}),/Invalid official shot/);
    assert.throws(()=>send(official,{shotType:'soft'}),/Invalid official shot/);
    const offDeck={...official,state:{...official.state,teed:false}};
    assert.throws(()=>send(offDeck),/Invalid official shot/);
    const offTheTee={...official,state:{...official.state,ball:{...official.state.ball,x:official.state.ball.x+1}}};
    assert.throws(()=>send(offTheTee),/Shot could not start/,'A flag alone does not make a ball teed');
}
console.log('Overdrive: narrower and faster timing, unchanged 100% drive, and teed-driver validation in all four official modes.');
