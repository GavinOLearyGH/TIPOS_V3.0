import assert from 'node:assert/strict';
import {geometryPath} from '../daily-challenge/core/geometry.mjs';
import {advance,strike} from '../daily-challenge/core/physics.mjs';
import {createConnectedCourse} from '../daily-challenge/course/connected-view.mjs';
import {hole6} from '../daily-challenge/course/holes/hole-6.mjs';

const course=createConnectedCourse(5),origin=course.greenAnchor;
const yd=.9144,d=Math.hypot(208,61),dx=208/d,dz=-61/d,k=course.plan.metresPerUnit;
const at=(a,f)=>({x:origin.x+yd*(dx*f-dz*a),z:origin.z+yd*(dz*f+dx*a)});
const fairway=geometryPath(course.shapes.fairway).map(ring=>ring.map(([x,z])=>{
    const X=(x*k-origin.x)/yd,Z=(z*k-origin.z)/yd;
    return [dx*X+dz*Z,-dz*X+dx*Z];
}));
const rightEdge=f=>Math.max(...fairway.flatMap(ring=>ring.slice(1).flatMap(([x,z],i)=>{
    const [a,b]=ring[i];
    return (x>f)===(a>f)?[]:[b+(z-b)*(f-a)/(x-a)];
})));
const offset=(f,m)=>at(rightEdge(f)+m/yd,f);
const height=({x,z})=>course.ground(x,z),lie=({x,z})=>course.surface(x,z);

const a=offset(-115,5.00),b=offset(-115,5.10);
assert.equal(lie(a),'rough');
assert.equal(lie(b),'rough');
assert(Math.abs(height(a)-height(b))<.012,'The former drop no longer jumps across 10 cm of rough');
const sixth=hole6.create(),scale=sixth.plan.metresPerUnit;
assert(Math.abs(sixth.terrainGround(615.05*scale,475*scale)-sixth.terrainGround(614.95*scale,475*scale))<.004,
    'The adjoining authored terrain is also continuous at the former bank switch');

// From early fairway to the run-up, the right edge blends across the rough.
for(const f of [-204,-195,-185,-174,-172,-166,-156,-147,-135,-125,-115,-105,-95,-90,-80,-72,-65,-35,-25]){
    let previous=height(offset(f,0));
    for(let metres=.5;metres<=32;metres+=.5){
        const h=height(offset(f,metres)),step=h-previous;
        assert(step>-.06&&step<.019,`Abrupt cross-slope at ${f} yd and ${metres} m from the right edge (${step} m)`);
        if(f===-172)assert(step<0,'The main fallaway toward 6 does not rebound');
        previous=h;
    }
}
for(const metres of [1,6,11,16,22,28]){
    let previous=height(offset(-211,metres));
    for(let f=-210.5;f<=-63;f+=.5){
        const h=height(offset(f,metres));
        assert(Math.abs(h-previous)<.07,`Abrupt change along the right edge at ${f} yd and ${metres} m out`);
        previous=h;
    }
}

const settings={pin:null,greenSpeed:1.18,firmness:1,wetness:0,wind:{x:0,z:0}};
for(const [across,distance,club,power,landing] of [[48,181,'3 Iron',.73,'fairway'],[49,90,'9 Iron',.82,'green']]){
    const f=-Math.sqrt(distance**2-across**2),start=at(across,f);
    assert.equal(lie(start),'rough');
    if(distance===90)assert(height(at(across-12/yd,f+1.2))-height(start)<.65,'The 90-yard approach has a graded rise');
    const aim=Math.atan2(origin.z-start.z,origin.x-start.x);
    const ball=strike(start,course.ground,club,power,aim,lie(start));
    for(let i=0;i<8500&&['air','roll','drop'].includes(ball.mode);i++)advance(ball,course,settings);
    assert.equal(ball.mode,'rest');
    assert.equal(lie(ball),landing,`The ${distance}-yard approach from the right rough is playable`);
}
console.log('Hole 5: continuous right shoulder, no step at the former dent, and playable approaches from 181 and 90 yards.');
