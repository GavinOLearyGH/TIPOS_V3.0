import assert from 'node:assert/strict';
import {createRound} from '../daily-challenge/core/round.mjs';
import {estimatePutt,estimateTexasWedge,newBall} from '../daily-challenge/core/physics.mjs';
import {applyCompetitionShot,competitionAllowsTexasWedge,newCompetition,officialTexasWedgeStart} from '../daily-challenge/core/competition.mjs';
import {caddieMessage} from '../daily-challenge/course/caddie.mjs';
import {createConnectedCourse,makeConnectedView} from '../daily-challenge/course/connected-view.mjs';
import {openPlayTarget} from '../daily-challenge/course/cross-country.mjs';

const yard=.9144,cap=40*yard;
const surface=(x,z)=>x>=0&&x<40&&Math.abs(z)<10?'green':x>=-2&&x<0?'surround':'fairway';
const course={ground:()=>0,surface,tees:[{id:'tee',x:-140,z:0}],pins:[{id:'back',x:25,z:0}],
    bounds:{minX:-200,maxX:100,minZ:-60,maxZ:60}};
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
const forty={x:-cap,z:0};
assert(setup(forty).texasWedgeReady());
assert(setup({x:-110,z:0}).texasWedgeReady(),'Availability is independent of distance');
assert(setup({x:-30,z:-40}).texasWedgeReady(),'A wide miss still has the option');
assert(!setup({x:3,z:0}).texasWedgeReady(),'A ball on the green uses the standard putter');
assert(createRound(course).texasWedgeReady(),'It is in the bag on the tee too');
assert(!setup(forty,{allowTexasWedge:false}).texasWedgeReady(),'An earlier ruleset is not upgraded');
for(const lie of ['rough','sand','tee','path','bridge','water']){
    const map={...course,surface:()=>lie},round=setup({x:-3,z:0},{},map);
    assert(round.texasWedgeReady());
    assert(round.hit('Putter',1,0));
    assert(round.state.ball.texasWedge);
    if(lie!=='tee')assert.equal(round.state.ball.vx,5,'Tough or non-grass lies get no extra launch speed');
    assert(Number.isFinite(estimateTexasWedge(1,lie)));
}

const position={x:-24*yard,z:0};
const legacy=putt(setup(position,{allowTexasWedge:false}),1);
const wedge=putt(setup(position),1,0,.95);
assert(!legacy.green&&wedge.green&&wedge.to.x>legacy.to.x);
assert.equal(wedge.metrics.carry,0);
assert.equal(wedge.metrics.shotType,'Texas Wedge');
assert.equal(wedge.metrics.contact,'Putt','No strike timing check');
assert.deepEqual(putt(setup({x:4,z:0}),.4),putt(setup({x:4,z:0},{allowTexasWedge:false}),.4),
    'Ordinary putting is unchanged');
for(const lie of ['fairway','surround','tee']){
    const flat={...course,surface:()=>lie};
    assert(Math.abs(estimateTexasWedge(1,lie)/yard-40)<.001);
    assert(Math.abs(putt(setup(forty,{},flat),1,0,0,flat).metrics.total/yard-40)<.1);
}
assert(estimateTexasWedge(.6,'fairway',1)<estimateTexasWedge(.6,'fairway'));
assert(estimateTexasWedge(.12,'surround')<estimatePutt(.12,1),'A light fringe tap still rolls shorter than a green putt');
assert(estimateTexasWedge(1,'rough')<5*yard&&estimateTexasWedge(1,'sand')<5*yard);
assert(putt(setup({x:-6,z:0},{greenSpeed:1.24}),.65).to.x>putt(setup({x:-6,z:0},{greenSpeed:.8}),.65).to.x,
    'Normal Stimp applies after the fringe');

// The cap also applies after crossing onto a fast green, when gravity
// would otherwise carry the ball well past a flat-ground calibration.
const downhill={...course,ground:(x,z)=>-.16*x+.18*z,
    surface:x=>x<0?'fairway':'green',pins:[{id:'back',x:85,z:0}]};
const longWedge=putt(setup({x:-8,z:0},{greenSpeed:1.34},downhill),1,0,0,downhill);
assert(longWedge.green&&longWedge.outcome==='rest');
assert(Math.abs(longWedge.metrics.total-cap)<1e-8);
assert(longWedge.metrics.netDistance<longWedge.metrics.total-.05,'The cap measures the curved path, not net displacement');
const longPutt=putt(setup({x:1,z:0},{greenSpeed:1.34},downhill),1,0,0,downhill);
assert(longPutt.metrics.total>cap&&!longPutt.metrics.shotType,'The normal putter has no 40-yard cap');

const cup={...course,pins:[{id:'back',x:.2,z:0}]};
const holed=putt(setup({x:-.1,z:0},{},cup),.22,0,0,cup);
assert.equal(holed.outcome,'holed','A reachable cup can still capture a Texas Wedge');

const hazardAt=distance=>({...downhill,ground:x=>-.16*x,
    surface:x=>x>=-8+distance?'water':x<0?'fairway':'green',waterHeight:99});
for(const [distance,outcome] of [[cap-.02,'water'],[cap+.02,'rest']]){
    const map=hazardAt(distance);
    const result=putt(setup({x:-8,z:0},{},map),1,0,0,map);
    assert.equal(result.outcome,outcome,'A hazard only counts if reached within the cap');
    assert(result.metrics.total<=cap+1e-8);
}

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

for(const kind of ['ace','three','nine','eighteen']){
    const enabled=newCompetition(officialTexasWedgeStart,'test','round-'+kind,kind);
    const disabled=newCompetition('2026-12-06','older','old-'+kind,kind);
    assert(competitionAllowsTexasWedge(enabled));
    assert.equal(enabled.rules.texasWedge,'texas-wedge-v3');
    assert(!competitionAllowsTexasWedge(disabled));
    const map=createConnectedCourse(enabled.hole),pin=map.pins[0],tee=enabled.state.ball;
    const shot={hole:enabled.hole,club:'Putter',power:1,heading:Math.atan2(pin.z-tee.z,pin.x-tee.x),position:0,releaseTick:enabled.state.windTick};
    const played=applyCompetitionShot(enabled,shot);
    assert.equal(played.state.history.at(-1).metrics.shotType,'Texas Wedge');
    assert(played.state.history.at(-1).metrics.total<=cap+1e-8);
    assert.deepEqual(played,applyCompetitionShot(JSON.parse(JSON.stringify(enabled)),shot));
    const earlier=structuredClone(enabled);earlier.rules.texasWedge='texas-wedge-v2';
    assert(!competitionAllowsTexasWedge(earlier),'The previous rule is not silently upgraded');
    assert.throws(()=>applyCompetitionShot(enabled,{...shot,shotType:'texas-wedge'}),/Invalid official shot/);
}
console.log('Texas Wedge in the bag anywhere off-green, 40-yard path cap, cup and hazard behavior, holes 9 and 16, and ranked replay passed.');
