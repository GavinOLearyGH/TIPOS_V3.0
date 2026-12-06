import assert from 'node:assert/strict';
import {advance,groundGradient,strike} from '../daily-challenge/core/physics.mjs';
import {createConnectedCourse,makeConnectedView} from '../daily-challenge/course/connected-view.mjs';

const c=createConnectedCourse(2),view=makeConnectedView(c),g=c.greenAnchor;
const at=(across,forward)=>({x:g.x+.9144*forward,z:g.z+.9144*across});
const height=({x,z})=>c.ground(x,z);
const lie=({x,z})=>c.surface(x,z);
const h=(a,f)=>height(at(a,f));
const close=(actual,expected,tolerance=1e-6)=>assert(Math.abs(actual-expected)<tolerance,`${actual} differs from ${expected}`);

// Rounded left lip and a narrower right-hand cap along the putting surface.
for(const [cap,face,bed,onGreen,rise] of [
    [[-12.75,0],[-13.5,0],[-16,0],[-11.5,0],.24],
    [[10,-3],[10.75,-3],[13,-3],[9.2,-3],.19],
    [[10.8,0],[11.5,0],[14,0],[10,0],.19],
    [[9.48,-8],[10,-8],[12,-8],[8.9,-8],.18]
]){
    const rim=at(...cap);
    assert.notEqual(lie(rim),'sand');
    assert.equal(lie(at(...face)),'sand');
    assert.equal(lie(at(...bed)),'sand');
    assert.equal(lie(at(...onGreen)),'green');
    assert(h(...cap)-h(...face)>.14);
    assert(h(...cap)-h(...bed)>.83);
    assert(h(...cap)-h(...onGreen)>rise);
    close(view.ground(rim.x,rim.z),height(rim));
}
assert(h(-12.75,0)>h(-20,0)+.34,'No raised wall on the outer side of the left bunker');

// The outer right lip, the old sand bed and the turf island are independent.
assert.equal(lie(at(17,-12)),'rough');
close(h(17,-12),.25423559);
assert.equal(lie(at(12,-12)),'sand');
assert.equal(lie(at(22,-12)),'sand');
assert(h(17,-12)-Math.max(h(12,-12),h(22,-12))>.55);

for(const [a,f,y,gx,gz] of [
    [-5.28,2.63,.45281985,.08213943,.00198537],[6.32,3.07,.62467337,.11651333,.00651495],
    [-3,-6,.16027600,.01531198,.00556083],[2,10,.89644593,.03663808,.00609628]
]){
    const p=at(a,f),slope=groundGradient(c.ground,p.x,p.z);
    assert.equal(lie(p),'green');
    close(height(p),y);
    close(slope.x,gx);
    close(slope.z,gz);
}
for(const [a,f,y,id] of [[0,-34,-1.37627964,'smooth'],[-10,-34,-1.37627964,'heavy'],[25,-25,-1.38001814,'heavy']]){
    const p=at(a,f);
    close(height(p),y);
    assert.equal(c.lieAt(p.x,p.z)?.id,id);
    assert.equal(c.lieAt(p.x,p.z)?.feature,'barranca');
}
const ditch=c.landforms.find(feature=>feature.id==='barranca');
assert.equal(ditch.depth,1.524);
assert.equal(ditch.bankWidth,4.2);
for(const f of [-24,-22,-20,-18,-17,-16])assert.notEqual(lie(at(0,f)),'sand');
assert(h(0,-19)-h(0,-24)>.012&&h(-7,-19)-h(-7,-24)>.035);
assert(h(0,17)>h(0,21)+.28,'Rear shoulder blends out into rough');

// Compare staggered rolls with their quieter neighboring lanes.
assert(h(21,-279)>h(9,-279)+.085);
assert(h(23,-180)>h(9,-180)+.22);
assert(h(-3,-166)>h(9,-166)+.12);
assert(h(-3,-140)>h(-3,-135)+.06&&h(17,-135)>h(17,-140)+.05);
assert(h(-3,-92)>h(12,-92)+.09);

function finish(club,from,target,power){
    const start=at(...from),end=at(...target),angle=Math.atan2(end.z-start.z,end.x-start.x);
    const ball=strike(start,c.ground,club,power,angle,lie(start));
    const settings={pin:null,greenSpeed:1.18,firmness:1,wetness:0,wind:{x:0,z:0}};
    for(let i=0;i<7500&&['air','roll'].includes(ball.mode);i++)advance(ball,c,settings);
    assert.equal(ball.mode,'rest');
    return lie(ball);
}
assert.equal(finish('LW',[-17,-5],[-1,-5],.19),'sand');
assert.equal(finish('LW',[-17,-5],[-1,-5],.34),'green');
assert.equal(finish('LW',[14,-3],[0,-3],.18),'sand');
assert.equal(finish('LW',[14,-3],[0,-3],.30),'green');
assert.equal(finish('LW',[0,-37],[0,-3],.45),'green','The barranca is still playable from the floor');
assert.equal(finish('Putter',[0,-21],[0,0],.70),'green','Center apron still admits a running shot');
console.log('Hole 2: two directional grass lips, separate island and fairway rolls, preserved tiers and barranca, and playable apron.');
