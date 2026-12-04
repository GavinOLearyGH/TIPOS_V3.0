import assert from 'node:assert/strict';
import {shotCamera} from '../daily-challenge/core/controls.mjs';
import {advance, groundGradient, newBall} from '../daily-challenge/core/physics.mjs';
import {createConnectedCourse} from '../daily-challenge/course/connected-view.mjs';

const course=createConnectedCourse(15),pin=course.pins[0],u=course.plan.metresPerUnit;
const c=Math.cos(.26),s=Math.sin(.26),yard=.9144;
const at=(a,f)=>({x:pin.x+(f*c-a*s)*yard,z:pin.z+(f*s+a*c)*yard});
const plan=(x,z)=>({x:x*u,z:z*u});
const h=({x,z})=>course.ground(x,z),lie=({x,z})=>course.surface(x,z);

const low=plan(820,440),drive=plan(1123,468);
assert(Math.abs(h(course.tees[0])-1.38)<.005&&h(course.tees[0])-h(low)>2.8,'The downhill opening is preserved');
assert.equal(lie(plan(550,608)),'water','The pond stays in its registered position');
assert(lie(drive)==='fairway'&&h(pin)-h(drive)>.82,'The green still plays uphill from 150 yards');
assert(Math.abs(h(pin)-.42)<.001,'The green platform stays put');
for(const [a,f,across,forward] of [[0,0,.00142,.00388],[0,-12,.00084,.05163],[-1,-8,.01473,-.01991],
    [1,8,-.03236,.00955],[-5,-8,.04123,.04593],[4,7,.01167,.01544]]){
    const p=at(a,f),g=groundGradient(course.ground,p.x,p.z);
    assert.equal(lie(p),'green');
    assert(Math.abs(g.z*c-g.x*s-across)<.001&&Math.abs(g.x*c+g.z*s-forward)<.001,'The book’s putting breaks remain intact');
}
assert(h(plan(1490,539))-h(at(0,-19))<.035,'No late crest a foot above the apron');
for(const a of [-2,0,2]){
    const ramp=Array.from({length:17},(_,i)=>at(a,-30+i));
    assert(ramp.every(p=>lie(p)!=='sand'&&h(p)>.145&&h(p)<.22),'A gentle, clear apron leads into the putting surface');
    const ball=Object.assign(newBall(at(a,-26),course.ground),{vx:5.9*c,vz:5.9*s,mode:'roll',putted:false});
    for(let i=0;i<4800&&ball.mode==='roll';i++)advance(ball,course,{pin:null,greenSpeed:1});
    assert.equal(ball.mode,'rest');
    assert.equal(lie(ball),'green','A low runner can reach the green between the bunkers');
}

// The photographed left-hand faces are built into the ground, above broad
// sand floors. The right greenside shoulder blends back into the collar.
for(const [index,x,z,angle,a,front,rear,spread,minBank] of [
    [0,1154,365,.12,0,-37.028,26.864,1,.43],
    [1,1237,430,.19,0,-19.31,19.767,1,.43],
    [2,1575,478,.10,0,-30.299,27.793,1,.40],
    [3,1744,512,.84,-4,-23.5,22.876,1,.35],
    [4,1680,616,-.99,-12,-17.191,8.926,.38,.01]
]){
    const cs=Math.cos(angle),sn=Math.sin(angle),p=f=>plan(x+f*cs-a*sn,z+f*sn+a*cs);
    const entry=p(front-1/u),crest=p(rear+.6/u),face=p(rear-.7/u),beyond=p(rear+4/u);
    const floor=[-spread,0,spread].map(d=>p((front+rear)/2+d/u));
    assert.notEqual(lie(entry),'sand');
    assert.notEqual(lie(crest),'sand');
    assert.equal(lie(face),'sand');
    assert(h(crest)>h(entry)+minBank,'The green-facing shoulder rises above the tee-side lip');
    assert(floor.every(q=>lie(q)==='sand'&&h(crest)-h(q)>.64),'The sand floor remains recessed');
    assert(Math.max(...floor.map(h))-Math.min(...floor.map(h))<.07,'The playable sand bench stays broad');
    if(index<4)assert(h(crest)>h(beyond)+.13,'The grass bank rounds off into the surrounding turf');
    else assert(h(crest)-h(entry)<.12,'The right greenside lip is deliberately subdued');
}

for(const origin of [plan(1122,442),drive,plan(1500,545)]){
    const heading=Math.atan2(pin.z-origin.z,pin.x-origin.x);
    const {eye:[x,y,z]}=shotCamera(newBall(origin,course.ground),course.ground,heading,false,false);
    for(const target of [pin,at(0,-12)]){
        const end=h(target)+.02;
        for(let t=.006;t<.998;t+=.006)assert(y+t*(end-y)>course.ground(x+t*(target.x-x),z+t*(target.z-z)),
            'The flag and front green stay visible from the approach');
    }
}
console.log('Hole 15: five graded sand floors, distinct grass banks, preserved downhill tee, and a smoother central approach.');
