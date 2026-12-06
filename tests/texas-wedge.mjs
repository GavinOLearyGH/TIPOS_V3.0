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
function putt(round,power,heading=0,position=0,map=course){
    assert(round.hit('Putter',power,heading,position));
    assert.equal(round.state.ball.mode,'roll');
    let green=false,i=0;
    for(;i<15000&&['roll','drop'].includes(round.state.ball.mode);i++){
        round.step();
        const {x,z}=round.state.ball;
        green ||= map.surface(x,z)==='green';
    }
    assert(i<15000,'The ball settles');
    return {...round.state.history.at(-1),green};
}
const forty={x:-40*yard,z:0};
assert(setup(forty).texasWedgeReady(),'Exactly 40 yards from the edge, far more from the pin');
assert(!setup({x:-40.01*yard,z:0}).texasWedgeReady());
assert(!setup({x:-30,z:-40}).texasWedgeReady(),'Diagonal distance is measured to the outline');
assert(!setup({x:3,z:0}).texasWedgeReady(),'A ball on the green uses the standard putter');
assert(!createRound({...course,tees:[{id:'tee',x:-3,z:0}]}).texasWedgeReady(),'Never a teed shot');
for(const lie of ['rough','sand','tee','path','bridge','water']){
    const map={...course,surface:()=>lie},round=setup({x:-3,z:0},{},map);
    assert.equal(round.texasWedgeReady(),lie!=='water');
    assert(round.hit('Putter',1,0));
    assert.equal(Boolean(round.state.ball.texasWedge),lie!=='water');
    assert.equal(round.state.ball.vx,5,'Tough or non-grass lies get no extra launch speed');
    assert(Number.isFinite(estimateTexasWedge(1,lie)));
}

const position={x:-29*yard,z:0};
const legacy=putt(setup(position,{allowTexasWedge:false}),1);
const wedge=putt(setup(position),1,0,.95);
assert(!legacy.green&&wedge.green&&wedge.to.x>legacy.to.x);
assert.equal(wedge.metrics.carry,0);
assert.equal(wedge.metrics.shotType,'Texas Wedge');
assert.equal(wedge.metrics.contact,'Putt','No strike timing check');
assert.deepEqual(putt(setup({x:4,z:0}),.4),putt(setup({x:4,z:0},{allowTexasWedge:false}),.4),
    'Ordinary putting is unchanged');
for(const lie of ['fairway','surround']){
    const flat={...course,surface:()=>lie};
    assert(Math.abs(estimateTexasWedge(1,lie)/yard-40)<.001);
    assert(Math.abs(putt(setup(forty,{},flat),1,0,0,flat).metrics.total/yard-40)<.1);
}
assert(estimateTexasWedge(.6,'fairway',1)<estimateTexasWedge(.6,'fairway'));
assert(estimateTexasWedge(.12,'surround')<estimatePutt(.12,1),'A light fringe tap still rolls shorter than a green putt');
assert(estimateTexasWedge(1,'rough')<5*yard&&estimateTexasWedge(1,'sand')<5*yard);
assert(putt(setup(position,{greenSpeed:1.24}),.9).to.x>putt(setup(position,{greenSpeed:.8}),.9).to.x,
    'Normal Stimp applies after the fringe');

for(const [hole,point,power,previousPower] of [[9,{x:173,z:32},.8,.8],[16,{x:147,z:51},1,1]]){
    const map=createConnectedCourse(hole),pin=map.pins[0];
    assert(setup(point,{},map).texasWedgeReady());
    assert.match(caddieMessage(map,{ball:point,pin,club:'Putter',texasWedge:true}),/Uphill to the green/);
    const aim=Math.atan2(pin.z-point.z,pin.x-point.x);
    const old=putt(setup(point,{allowTexasWedge:false},map),previousPower,aim,0,map);
    const modern=putt(setup(point,{},map),power,aim,0,map);
    assert(modern.green&&modern.to.x>old.to.x, 'The clean run-up reaches farther across the green');
    if(hole===16){
        assert(!old.green&&!putt(setup(point,{},map),.8,aim,0,map).green,'The 16th apron still requires more pace');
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
    assert.equal(enabled.rules.texasWedge,'texas-wedge-v2');
    assert(!competitionAllowsTexasWedge(disabled));
    const map=createConnectedCourse(enabled.hole),pin=map.pins[0];
    let point;
    for(let radius=30;radius<=42&&!point;radius+=2){
        for(let i=0;i<180&&!point;i++){
            const a=i*Math.PI/90,p={x:pin.x+radius*Math.cos(a),z:pin.z+radius*Math.sin(a)};
            if(['fairway','surround','rough','sand'].includes(map.surface(p.x,p.z))&&
                map.withinGreenRange(p,40)&&!map.withinGreenRange(p,20)&&!map.isOutOfBounds(p.x,p.z))point=p;
        }
    }
    assert(point);
    Object.assign(enabled.state,{ball:newBall(point,map.ground),teed:false,strokes:1});
    const shot={hole:enabled.hole,club:'Putter',power:.65,heading:Math.atan2(pin.z-point.z,pin.x-point.x),position:0,releaseTick:enabled.state.windTick};
    const played=applyCompetitionShot(enabled,shot);
    assert.equal(played.state.history.at(-1).metrics.shotType,'Texas Wedge');
    assert.deepEqual(played,applyCompetitionShot(JSON.parse(JSON.stringify(enabled)),shot));
    const earlier=structuredClone(enabled);earlier.rules.texasWedge='texas-wedge-v1';
    assert(!competitionAllowsTexasWedge(earlier),'The previous rule is not silently upgraded');
    assert.throws(()=>applyCompetitionShot(enabled,{...shot,shotType:'texas-wedge'}),/Invalid official shot/);
}
assert(!competitionAllowsTexasWedge(newCompetition(officialTexasWedgeStart,'test','ace','ace')));
console.log('Texas Wedge eligibility, pace, Stimp, Holes 9 and 16, ranked replay, and old rounds passed.');
