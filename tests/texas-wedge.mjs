import assert from 'node:assert/strict';
import {createRound} from '../daily-challenge/core/round.mjs';
import {geometryPath,withinArea} from '../daily-challenge/core/geometry.mjs';
import {estimatePutt,estimateTexasWedge,newBall} from '../daily-challenge/core/physics.mjs';
import {applyCompetitionShot,competitionAllowsTexasWedge,newCompetition,officialTexasWedgeStart} from '../daily-challenge/core/competition.mjs';
import {caddieMessage} from '../daily-challenge/course/caddie.mjs';
import {createConnectedCourse,makeConnectedView} from '../daily-challenge/course/connected-view.mjs';
import {openPlayTarget} from '../daily-challenge/course/cross-country.mjs';

const yard=.9144,outline=geometryPath('M 0 -10 L 40 -10 L 40 10 L 0 10 Z');
const surface=(x,z)=>x>=0&&x<40&&Math.abs(z)<10?'green':x>=-2&&x<0?'surround':'fairway';
const course={ground:()=>0,surface,tees:[{id:'tee',x:-140,z:0}],pins:[{id:'back',x:25,z:0}],
    bounds:{minX:-200,maxX:100,minZ:-60,maxZ:60},withinGreenRange:({x,z},yards)=>withinArea(outline,x,z,yards*yard)};
const setup=(point,opts={},map=course)=>{
    const round=createRound(map,{allowTexasWedge:true,...opts});
    Object.assign(round.state,{ball:newBall(point,map.ground),teed:false});
    return round;
};
function putt(round,power,heading=0,position=0){
    assert(round.hit('Putter',power,heading,position));
    assert.equal(round.state.ball.mode,'roll');
    let green=false,lastSpeed=0,i=0;
    for(;i<15000&&['roll','drop'].includes(round.state.ball.mode);i++){
        round.step();
        const {x,z,vx,vz}=round.state.ball;
        green ||= surfaceOf(x,z)==='green';
        lastSpeed=Math.max(lastSpeed,Math.hypot(vx,vz));
    }
    assert(i<15000,'The ball settles');
    return {...round.state.history.at(-1),green,lastSpeed};
}
let surfaceOf=surface;
const twenty={x:-20*yard,z:0};
assert(setup(twenty).texasWedgeReady(),'Exactly 20 yards from the edge, far more from the pin');
assert(!setup({x:-20.01*yard,z:0}).texasWedgeReady());
assert(!setup({x:-14,z:-24}).texasWedgeReady(),'Diagonal distance is measured to the outline');
assert(!setup({x:3,z:0}).texasWedgeReady(),'A ball on the green uses the standard putter');
assert(!createRound({...course,tees:[{id:'tee',x:-3,z:0}]},{allowTexasWedge:true}).texasWedgeReady(),'Never a teed shot');
for(const lie of ['rough','sand','tee','path','bridge','water']){
    const round=setup({x:-3,z:0},{},{...course,surface:()=>lie});
    assert(!round.texasWedgeReady());
    assert(round.hit('Putter',.3,0),'The ordinary putter is still available');
    assert(!round.state.ball.texasWedge);
}
assert(!setup({x:-3,z:0},{},{...course,lieAt:()=>({id:'tight'})}).texasWedgeReady(),'A ditch profile is not a clean lie');

const legacy=putt(setup(twenty,{allowTexasWedge:false}),1);
const wedge=putt(setup(twenty),1,0,.95);
assert(!legacy.green&&wedge.green&&wedge.to.x>legacy.to.x);
assert.equal(wedge.metrics.carry,0);
assert.equal(wedge.metrics.shotType,'Texas Wedge');
assert.equal(wedge.metrics.contact,'Putt','No strike timing check');
assert.deepEqual(putt(setup({x:4,z:0}),.4),putt(setup({x:4,z:0},{allowTexasWedge:false}),.4),
    'Ordinary putting is unchanged');
assert(estimateTexasWedge(.6,'surround')>estimateTexasWedge(.6,'fairway'));
assert(estimateTexasWedge(.6,'fairway',1)<estimateTexasWedge(.6,'fairway'));
assert(estimateTexasWedge(.12,'surround')<estimatePutt(.12,1),'A light fringe tap still rolls shorter than a green putt');
assert(putt(setup(twenty,{greenSpeed:1.24}),.85).to.x>putt(setup(twenty,{greenSpeed:.8}),.85).to.x,'Normal Stimp applies after the fringe');

for(const [hole,point,power,previousPower] of [[9,{x:173,z:32},.8,.8],[16,{x:147,z:51},1,1]]){
    const map=createConnectedCourse(hole),pin=map.pins[0];
    surfaceOf=map.surface;
    assert(setup(point,{},map).texasWedgeReady());
    assert.match(caddieMessage(map,{ball:point,pin,club:'Putter',texasWedge:true}),/Uphill to the green/);
    const aim=Math.atan2(pin.z-point.z,pin.x-point.x);
    const old=putt(setup(point,{allowTexasWedge:false},map),previousPower,aim);
    const modern=putt(setup(point,{},map),power,aim);
    assert(modern.green&&modern.to.x>old.to.x, 'The clean run-up reaches farther across the green');
    if(hole===16){
        assert(!old.green&&!putt(setup(point,{},map),.8,aim).green,'The 16th apron still requires more pace');
        assert.equal(caddieMessage(map,{ball:{x:150,z:58},pin,club:'Putter',texasWedge:true}),
            'Bunker in the direct line');
    }
}
const first=createConnectedCourse(1),view=makeConnectedView(first);
for(let number=1;number<=18;number++){
    const target=openPlayTarget(first,view,number);
    assert(target.onGreen(target.pin)&&target.canRead(target.pin),'Includes transformed back-nine greens');
}

for(const kind of ['three','nine','eighteen']){
    const enabled=newCompetition(officialTexasWedgeStart,'test','round-'+kind,kind);
    const disabled=newCompetition('2026-12-06','older','old-'+kind,kind);
    assert(competitionAllowsTexasWedge(enabled));
    assert(!competitionAllowsTexasWedge(disabled));
    const map=createConnectedCourse(enabled.hole),pin=map.pins[0];
    let point;
    for(let i=0;i<180&&!point;i++){
        const a=i*Math.PI/90,p={x:pin.x+14*Math.cos(a),z:pin.z+14*Math.sin(a)};
        if(['fairway','surround'].includes(map.surface(p.x,p.z))&&map.withinGreenRange(p,20)&&!map.isOutOfBounds(p.x,p.z))point=p;
    }
    assert(point);
    Object.assign(enabled.state,{ball:newBall(point,map.ground),teed:false,strokes:1});
    const shot={hole:enabled.hole,club:'Putter',power:.65,heading:Math.atan2(pin.z-point.z,pin.x-point.x),position:0,releaseTick:enabled.state.windTick};
    const played=applyCompetitionShot(enabled,shot);
    assert.equal(played.state.history.at(-1).metrics.shotType,'Texas Wedge');
    assert.deepEqual(played,applyCompetitionShot(JSON.parse(JSON.stringify(enabled)),shot));
    const earlier=structuredClone(enabled);delete earlier.rules.texasWedge;
    assert.equal(applyCompetitionShot(earlier,shot).state.history.at(-1).metrics.shotType,undefined);
    assert.throws(()=>applyCompetitionShot(enabled,{...shot,shotType:'texas-wedge'}),/Invalid official shot/);
}
assert(!competitionAllowsTexasWedge(newCompetition(officialTexasWedgeStart,'test','ace','ace')));
console.log('Texas Wedge eligibility, pace, Stimp, Holes 9 and 16, ranked replay, and old rounds passed.');
