import assert from 'node:assert/strict';
import {advance,groundGradient,strike} from '../daily-challenge/core/physics.mjs';
import {createConnectedCourse,makeConnectedView} from '../daily-challenge/course/connected-view.mjs';

const course=createConnectedCourse(1),view=makeConnectedView(course),g=course.greenAnchor;
const at=(across,forward)=>({x:g.x+.9144*forward,z:g.z+.9144*across});
const height=({x,z})=>course.ground(x,z);
const lie=({x,z})=>course.surface(x,z);
const h=(a,f)=>height(at(a,f));

// From the tee: forward for the fairway hazard, inward for each greenside
// hazard. Keep the back/outer entry lower and keep a playable sand floor.
for(const {cap,entry,face,bed} of [
    {cap:[-35,-156],entry:[-35,-173],face:[-35,-157],bed:[[-35,-164],[-35,-162],[-35,-160]]},
    {cap:[-13,-4],entry:[-21,-4],face:[-14,-4],bed:[[-17,-5],[-17,-6],[-17,-7]]},
    {cap:[14,0],entry:[25,0],face:[15,0],bed:[[20,-4],[20,-3],[20,-2]]}
]){
    const crest=at(...cap),sandFace=at(...face),lowSide=at(...entry);
    assert.notEqual(lie(crest),'sand');
    assert.notEqual(lie(lowSide),'sand');
    assert.equal(lie(sandFace),'sand');
    assert(height(crest)-height(lowSide)>.36,'Only the green-facing side has the raised lip');
    assert(height(crest)-height(sandFace)>.12,'Grass cap wraps over a descending sand face');
    assert(bed.every(q=>lie(at(...q))==='sand'&&height(crest)-h(...q)>.65),'The sand floor stays recessed');
    for(const {x,z} of [crest,sandFace])assert(Math.abs(view.ground(x,z)-course.ground(x,z))<1e-6);
}
assert(h(-13,-177)>.15&&h(-12,-107)>.23,'Both fairway hatch bands read on the terrain');
assert(h(-13,-177)>h(-4,-177)+.10&&h(-12,-107)>h(0,-107)+.18,'Relief stays localized across the fairway');
assert(h(-8,-20)>h(0,-20)+.06,'The front apron has fuller shoulders than the open center');
assert(h(-11,14.8)>h(-11,20)+.10&&h(6.7,16)>h(6.7,21)+.10,'Behind the green, both mapped shoulders taper away');

for(const [a,f,y,gx,gz] of [
    [0,0,.7090166,.033953,.013506],[8.88,-3.55,.6042469,.050537,.019993],
    [6.08,-1.97,.6515885,.052189,.001569],[0,-12.7,.3663699,.008630,-.003496],
    [-7.84,1.65,.7021638,.017809,-.013762],[0,11,.9475502,.019953,.017611]
]){
    const {x,z}=at(a,f),slope=groundGradient(course.ground,x,z);
    assert.equal(course.surface(x,z),'green');
    assert(Math.abs(course.ground(x,z)-y)<.00001&&Math.hypot(slope.x-gx,slope.z-gz)<.00003,'Original putting breaks remain unchanged');
}

function finish(club,from,target,power){
    const start=at(...from),end=at(...target),angle=Math.atan2(end.z-start.z,end.x-start.x);
    const ball=strike(start,course.ground,club,power,angle,lie(start));
    const settings={pin:null,greenSpeed:1.18,firmness:1,wetness:0,wind:{x:0,z:0}};
    for(let i=0;i<7500&&['air','roll'].includes(ball.mode);i++)advance(ball,course,settings);
    assert.equal(ball.mode,'rest');
    return lie(ball);
}
assert.equal(finish('PW',[-35,-164],[-20,-45],.40),'sand','A weak fairway-bunker shot stays short of the lip');
assert.equal(finish('PW',[-35,-164],[-20,-45],.60),'fairway','A well-flighted recovery clears the fairway bunker');
assert.equal(finish('LW',[-17,-8],[-1,-8],.32),'green','The left greenside bunker has a playable recovery');
assert.equal(finish('LW',[19,0],[2,0],.34),'green','The right greenside bunker has a playable recovery');
assert.equal(finish('Putter',[0,-17],[0,0],.65),'green','A running shot can still use the center apron');
console.log('Hole 1: three directional grass lips, fairway and surround hatching, original breaks, playable bunker escapes and open run-up.');
