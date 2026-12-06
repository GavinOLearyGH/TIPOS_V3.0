import assert from 'node:assert/strict';
import {advance,groundGradient,newBall,strike} from '../daily-challenge/core/physics.mjs';
import {createConnectedCourse,makeConnectedView} from '../daily-challenge/course/connected-view.mjs';

const c=createConnectedCourse(5),v=makeConnectedView(c),g=c.greenAnchor;
const d=Math.hypot(208,61),dx=208/d,dz=-61/d;
const at=(a,f)=>({x:g.x+.9144*(dx*f-dz*a),z:g.z+.9144*(dz*f+dx*a)});
const h=({x,z})=>c.ground(x,z),lie=({x,z})=>c.surface(x,z);
const close=(expected,actual,tolerance=.000003)=>assert(Math.abs(expected-actual)<tolerance,`${actual} differs from ${expected}`);

const sixth=v.layers.find(l=>l.course.number===6);
const sixthCourse=createConnectedCourse(6),sixthView=makeConnectedView(sixthCourse);
function sixthPoint(x,z){
    const t=sixth.transform,k=sixth.course.plan.metresPerUnit;
    return {x:t.x+k*(x*t.a-z*t.b),z:t.z+k*(x*t.b+z*t.a)};
}
const from=at(38,-172),to=sixthPoint(948,318);
const line=t=>({x:from.x+(to.x-from.x)*t,z:from.z+(to.z-from.z)*t});
const span=Math.hypot(to.x-from.x,to.z-from.z);
assert.equal(lie(from),'fairway');
assert.equal(lie(to),'fairway');
assert(h(from)-h(line(15/span))>.62,'The fall starts near the 155-yard edge, not after the old shelf');
let previousHeight=h(from);
for(let i=1;i<=25;i++){
    const q=line(i/25),height=h(q);
    assert(height<previousHeight+.014,'The ordinary fall line does not rebound');
    assert(previousHeight-height<span/25*.12,'The main fallaway does not form a steep step');
    assert.notEqual(lie(q),'water');
    const world=v.world(q.x,q.z);
    const {a,b,x,z}=sixth.transform;
    const q6={x:(a*(q.x-x)+b*(q.z-z))/(a*a+b*b),z:(-b*(q.x-x)+a*(q.z-z))/(a*a+b*b)};
    const worldFromSix=sixthView.world(q6.x,q6.z);
    close(world.x,worldFromSix.x);close(world.z,worldFromSix.z);
    close(height,sixthCourse.ground(q6.x,q6.z));
    previousHeight=height;
}
for(const [x,z,height,surface] of [[948,318,-2.96472936,'fairway'],[950,355,-2.98422650,'fairway'],
    [973,320,-3.14024028,'fairway'],[1032,280,-3.61,'water'],[1090,280,-3.61,'water'],[1121,285,-.21293135,'surround']]){
    const p=sixthPoint(x,z);
    close(height,h(p));assert.equal(lie(p),surface);
    if(surface==='water')close(-3.45,c.waterLevelAt(p.x,p.z));
}
close(-.05999499,h(at(13,-166))); // middle of 5 keeps its height

const settings={pin:null,greenSpeed:1,firmness:1,wetness:0,wind:{x:0,z:0}};
function settle(ball){
    for(let i=0;i<7500&&['air','roll','drop'].includes(ball.mode);i++)advance(ball,c,settings);
    assert.equal(ball.mode,'rest');
    return lie(ball);
}
const heading=Math.atan2(to.z-from.z,to.x-from.x);
const roller=newBall(from,c.ground);
Object.assign(roller,{mode:'roll',vx:21*Math.cos(heading),vz:21*Math.sin(heading),lift:0,spin:0,roll:1,putted:false});
assert.equal(settle(roller),'fairway','A firm runner can feed all the way into the dry landing');
assert(Math.hypot(roller.x-from.x,roller.z-from.z)>45);
assert.equal(c.waterLevelAt(roller.x,roller.z),-Infinity);

for(const [cap,prior,rise,bed,depth] of [
    [[-4,-69.5],1.281,.47,[-12,-78],.252],
    [[9.5,-39.5],2.007,.38,[15,-48],1.110],
    [[-12.5,-11.5],2.303,.24,[-16,-4],1.564],
    [[14.5,11.5],2.363,.20,[10,17],1.615],
    [[13,-4.5],2.354,.22,[20,-6],1.584]
]){
    const p=at(...cap);
    assert.notEqual(lie(p),'sand');
    assert.equal(lie(at(...bed)),'sand');
    close(depth,h(at(...bed)),.001);
    assert(h(p)-prior>rise&&h(p)-h(at(...bed))>.90,'Each grass crest is distinct from the original sand floor');
    close(h(p),v.ground(p.x,p.z));
}
for(const [a,f,base,rise] of [[8,-151,-.04918618,.11],[15,-128,.16452087,.14],
    [-6,-21.8,2.20310290,.07],[11,-19.5,2.27527126,.08]])assert(h(at(a,f))-base>rise);
close(2.37838092,h(at(-25,-2))); // original ridge left of the greenside bunker
close(2.24728496,h(at(0,-20))); // central run-up
for(const [a,f,height,gx,gz] of [[0,0,2.35389501,.001830864,.000899583],
    [1.23561,11.29957,2.43368521,.005475961,.003224657],
    [-2.27553,3.98263,2.38215561,.007584924,-.014855607],
    [6.34939,-.83357,2.38425522,.007319171,-.002284375]]){
    const p=at(a,f),slope=groundGradient(c.ground,p.x,p.z);
    assert.equal(lie(p),'green');
    close(height,h(p));close(gx,slope.x);close(gz,slope.z);
}
for(const [start,target,power,expected] of [
    [[-12,-78],[-4.8,-53],.61,'fairway'],[[15,-48],[6,-23],.47,'fairway'],
    [[-16,-4],[0,0],.47,'green'],[[10,17],[0,0],.47,'green'],[[20,-6],[0,0],.47,'green'],
    [[0,-19],[0,0],.73,'green']
]){
    const p=at(...start),q=at(...target),angle=Math.atan2(q.z-p.z,q.x-p.x);
    assert.equal(settle(strike(p,c.ground,start[1]===-19?'Putter':'LW',power,angle,lie(p))),expected);
}
console.log('Hole 5: gradual dry 5/6 fallaway, preserved landing and pond, distinct hatches and five playable green-facing lips.');
