import assert from 'node:assert/strict';
import {shotCamera} from '../daily-challenge/core/controls.mjs';
import {advance, groundGradient, newBall} from '../daily-challenge/core/physics.mjs';
import {createConnectedCourse} from '../daily-challenge/course/connected-view.mjs';

const course=createConnectedCourse(14),pin=course.pins[0],u=course.plan.metresPerUnit;
assert.equal(course.title,'The Narrow Gate');
const c=Math.cos(.10),s=Math.sin(.10),yard=.9144;
const at=(a,f)=>({x:pin.x+(f*c-a*s)*yard,z:pin.z+(f*s+a*c)*yard});
const plan=(x,z)=>({x:x*u,z:z*u});
const h=({x,z})=>course.ground(x,z),lie=({x,z})=>course.surface(x,z);

assert(Math.abs(h(pin)-1.79)<.003,'Use a modest lift, not a tall new green platform');
for(const [a,f,across,forward] of [[0,0,.01501,.03139],[0,-12,.01698,.02095],
    [3,10,.01185,.04532],[-6,3,-.03578,.01501],[4,-7,.06178,.02956]]){
    const p=at(a,f),g=groundGradient(course.ground,p.x,p.z);
    assert.equal(lie(p),'green');
    assert(Math.abs(g.z*c-g.x*s-across)<.001&&Math.abs(g.x*c+g.z*s-forward)<.001,
        'The yardage-book putting breaks remain intact');
}

function visible(eye,target){
    const [x,y,z]=eye,end=h(target)+.006;
    for(let t=.006;t<.998;t+=.006){
        if(y+t*(end-y)<=course.ground(x+t*(target.x-x),z+t*(target.z-z)))return false;
    }
    return true;
}

const faces=[[-12,-7.35],[-9,-14.3],[14,-3.4],[16,-3.35],[9,-17.2]];
for(const start of [plan(1154,547),plan(1156,576),plan(1155,605),plan(1310,550)]){
    assert.equal(lie(start),'fairway');
    const heading=Math.atan2(pin.z-start.z,pin.x-start.x);
    const {eye}=shotCamera(newBall(start,course.ground),course.ground,heading,false,false);
    assert(visible(eye,pin)&&visible(eye,at(0,-16)),'The green entrance is visible, not just the flag');
    for(const site of faces){
        const target=at(...site);
        assert.equal(lie(target),'sand');
        assert(visible(eye,target),'The upper sand faces are visible from the approach');
    }
}

for(const [a,front,rear,back,floor] of [[-12,-24,-6.15,-2.5,[-20,-18,-16]],
    [14,-24,-2,-.01,[-12,-9,-6.5]]]){
    const rim=at(a,rear),entry=at(a,front),outside=at(a,back),bench=floor.map(f=>at(a,f));
    assert.notEqual(lie(rim),'sand');
    assert(h(rim)>h(entry)+.65&&h(rim)>h(outside)+.05,'The rear grass bank is clearly defined');
    assert(bench.every(p=>lie(p)==='sand'&&h(p)<h(rim)-1.2),'The sand floor remains recessed');
    assert(Math.max(...bench.map(h))-Math.min(...bench.map(h))<.10,'The bunker retains a broad playable bench');
}

for(const a of [-2,0,2]){
    assert(h(at(a,-15))>h(at(a,-40))+.15,'The last stretch rises into the green');
    for(let f=-45;f<-17;f+=.5){
        assert.notEqual(lie(at(a,f)),'sand');
        assert(h(at(a,f+.5))>=h(at(a,f))-(a===0?.001:.006),'No intervening crest or drop across the entrance');
    }
    const ball=Object.assign(newBall(at(a,-30),course.ground),{vx:5.7*c,vz:5.7*s,mode:'roll',putted:false});
    for(let i=0;i<4800&&ball.mode==='roll';i++)advance(ball,course,{pin:null,greenSpeed:1});
    assert.equal(ball.mode,'rest');
    assert.equal(lie(ball),'green','A low runner can play up the middle between both bunkers');
}
console.log('Hole 14: visible green entrance and sand faces from 130 yards, raised grass banks, open uphill run-up, and original putting breaks.');
