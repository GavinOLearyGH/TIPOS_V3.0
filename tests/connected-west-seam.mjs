import assert from 'node:assert/strict';
import '../daily-challenge/core/round.mjs'; // Register woods in the shared club table.
import {containsPoint, geometryPath} from '../daily-challenge/core/geometry.mjs';
import {advance, strike} from '../daily-challenge/core/physics.mjs';
import {createConnectedCourse, makeConnectedView} from '../daily-challenge/course/connected-view.mjs';

const yard=.9144;
const surfaces=['tee','fairway','green','surround','sand','water'];
const courses=new Map(Array.from({length:6},(_,i)=>[i+12,createConnectedCourse(i+12)]));
const shared=makeConnectedView(courses.get(15));
const layer=n=>shared.layers.find(r=>r.course.number===n);
function footprint(n,kind){
    const {course,transform:{a,b,x,z}}=layer(n),u=course.plan.metresPerUnit;
    return (course.shapes[kind]?geometryPath(course.shapes[kind]):[]).map(ring=>
        ring.map(([p,q])=>[x+(a*p-b*q)*u,z+(b*p+a*q)*u]));
}
function intersects(p,q){
    if(containsPoint([q],...p[0])||containsPoint([p],...q[0]))return true;
    const side=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    for(let i=1;i<p.length;i++)for(let j=1;j<q.length;j++){
        const [a,b,c,d]=[p[i-1],p[i],q[j-1],q[j]];
        if(side(a,b,c)*side(a,b,d)<0&&side(c,d,a)*side(c,d,b)<0)return true;
    }
    return false;
}
const play=n=>surfaces.flatMap(kind=>footprint(n,kind));
for(const [a,b] of [[12,14],[13,14],[14,15],[14,16],[15,16],[15,17]]){
    const left=play(a),right=play(b);
    assert(!left.some(p=>right.some(q=>intersects(p,q))),`Holes ${a} and ${b} have independent play corridors`);
}

const c14=courses.get(14),c15=courses.get(15);
for(const n of [14,15]){
    const course=courses.get(n),u=course.plan.metresPerUnit;
    for(const kind of surfaces)for(const ring of course.shapes[kind]?geometryPath(course.shapes[kind]):[]){
        assert(ring.every(([x,z])=>!course.isOutOfBounds(x*u,z*u)),`Hole ${n} ${kind} is wholly inside the property`);
    }
}

// Both holes draw the same roadside stakes. They must not cross either hole's
// tee, water, fairway, bunker, or green, and the same line governs the lie.
const world=(n,p)=>makeConnectedView(courses.get(n)).world(p.x,p.z);
assert.equal(c14.boundaryStakes.length,c15.boundaryStakes.length);
const playing=[...play(14),...play(15)];
for(const [i,p] of c15.boundaryStakes.entries()){
    const left=world(14,c14.boundaryStakes[i]),right=world(15,p);
    assert(Math.hypot(left.x-right.x,left.z-right.z)<1e-8);
    assert(!playing.some(ring=>containsPoint([ring],p.x,p.z)),'The roadside stakes stay off both holes’ playing surfaces');
}
function fromWorld(n,x,z){
    const origin=world(n,{x:0,z:0}),ex=world(n,{x:1,z:0}),a=ex.x-origin.x,b=ex.z-origin.z;
    const dx=x*.955-origin.x,dz=z*.955-origin.z,det=a*a+b*b;
    return [(a*dx+b*dz)/det,(-b*dx+a*dz)/det];
}
for(const n of [14,15])for(const [z,outside,inside] of [[740,-238,-217],[847,-179,-154],[962,-90,-65]]){
    const course=courses.get(n);
    assert(course.isOutOfBounds(...fromWorld(n,outside,z)),'The road side is still out of bounds');
    assert(!course.isOutOfBounds(...fromWorld(n,inside,z)),'The hole side is playable');
}

const tee15=c15.tees[0],aim15=c15.aimTarget(tee15);
const heading=Math.atan2(aim15.z-tee15.z,aim15.x-tee15.x);
const pond=footprint(15,'water')[0];
assert(pond.every(([x,z])=>-(x-tee15.x)*Math.sin(heading)+(z-tee15.z)*Math.cos(heading)>2*yard),
    'From the black tee the pond is ahead-right and leaves the normal line open');
const u15=c15.plan.metresPerUnit;
assert.equal(c15.surface(550*u15,608*u15),'water');
assert.equal(c15.waterLevelAt(550*u15,608*u15),layer(15).course.waterHeight,'The relocated pond is a real water hazard');
for(const tree of c15.scenery.trees){
    const x=tree.x-tee15.x,z=tree.z-tee15.z;
    const down=x*Math.cos(heading)+z*Math.sin(heading),across=-x*Math.sin(heading)+z*Math.cos(heading);
    if(down>0&&down<130*yard)assert(Math.abs(across)>7*yard,'Trees frame the tee shot clear of the opening');
}
for(const course of [c14,c15])for(const [tee,index] of [[course.tees[0],0],[course.tees[1],1],[course.tees[2],2],[course.tees[3],3]]){
    const aim=course.aimTarget(tee),angle=Math.atan2(aim.z-tee.z,aim.x-tee.x);
    const ball=strike(tee,course.ground,'Driver',1,angle,'tee');
    for(let i=0;i<4800&&['air','roll'].includes(ball.mode);i++){
        advance(ball,course,{pin:null,wind:{x:0,z:0},greenSpeed:1});
        assert(!ball.obstacle,'A straight, well-struck drive avoids the trees');
    }
    assert.equal(ball.mode,'rest');
    if(index===0)assert.equal(course.surface(ball.x,ball.z),'fairway','The back-tee aim reaches the correct landing area');
}
console.log('West seam: distinct fairways, no transferred overlap, one roadside boundary, and a clear 15th tee shot left of the pond.');
