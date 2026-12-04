import assert from 'node:assert/strict';
import {shotCamera} from '../daily-challenge/core/controls.mjs';
import {advance, groundGradient, newBall} from '../daily-challenge/core/physics.mjs';
import {createConnectedCourse} from '../daily-challenge/course/connected-view.mjs';

const course=createConnectedCourse(12),u=course.plan.metresPerUnit,pin=course.pins[0];
const plan=(x,z)=>({x:x*u,z:z*u});
const h=({x,z})=>course.ground(x,z);
const lie=({x,z})=>course.surface(x,z);
const angle=-.34,c=Math.cos(angle),s=Math.sin(angle);
const at=(across,forward)=>({x:pin.x+(forward*c-across*s)*.9144,z:pin.z+(forward*s+across*c)*.9144});

// At two sections per bunker, the sand bowl remains below both grass edges,
// and the taller rear crest blends down into connected turf beyond the lip.
for(const [x,z,a,sections,minBank] of [
    [1006,638,-.09,[[0,-27.1,17.6],[6,-27.8,31.8]],.45],
    [1102,542,.08,[[0,-21.8,14.2],[6,-20.5,17.2]],.26],
    [1671,556,-.55,[[0,-22.7,13.4],[9,-13.5,14.3]],.39]
]){
    const co=Math.cos(a),si=Math.sin(a);
    for(const [across,front,rear] of sections){
        const take=f=>plan(x+co*f-si*across,z+si*f+co*across);
        const entry=take(front-2/u),crest=take(rear+1/u),outside=take(rear+6/u);
        const middle=(front+rear)/2;
        const floor=[-1,0,1].map(d=>take(middle+d/u));
        assert.notEqual(lie(entry),'sand');
        assert.notEqual(lie(crest),'sand','The crest of the bank is grass');
        assert(h(crest)>h(entry)+minBank,'The green-facing lip sits above the tee-side entry');
        assert(h(crest)>h(outside)+.22,'The back of the bank falls into the surrounding turf');
        assert(floor.every(p=>lie(p)==='sand'&&h(entry)>h(p)+.68),'The bank wraps a playable sand floor');
        assert(Math.max(...floor.map(h))-Math.min(...floor.map(h))<.10,'The central sand floor is broad and gently graded');
    }
}

assert(Math.abs(h(pin)-1.39)<.001,'The overall green platform is raised');
for(const [a,f,across,forward] of [[0,0,-.01207,-.00957],[7,7,-.00990,.05435],[-6,-8,-.00492,.01839],[5,2,-.01747,.00264]]){
    const {x,z}=at(a,f),g=groundGradient(course.ground,x,z);
    assert.equal(lie({x,z}),'green');
    assert(Math.abs(-s*g.x+c*g.z-across)<.001&&Math.abs(c*g.x+s*g.z-forward)<.001,
        'The original putting slopes and directions are preserved');
}

function sightline(start,target){
    const heading=Math.atan2(pin.z-start.z,pin.x-start.x);
    const {eye:[x,y,z]}=shotCamera(newBall(start,course.ground),course.ground,heading,false,false);
    for(let t=.01;t<.999;t+=.002){
        const rayY=y+t*(h(target)+.025-y);
        assert(rayY>course.ground(x+t*(target.x-x),z+t*(target.z-z)),'Target clears the terrain from the normal camera');
    }
}
sightline(plan(886,590),pin); // Typical position after the tee shot, 280 yards out.
for(const start of [plan(1475,595),plan(1489,615),plan(1493,605)]){
    assert.equal(lie(start),'fairway');
    assert(h(pin)>h(start)+.09,'The green sits slightly above the approach from the right');
    sightline(start,pin);
    sightline(start,at(-5,-11)); // The open section left of the front bunker.
}

for(const a of [-7,-5]){
    for(let f=-22;f<=-11.5;f+=.25)assert.notEqual(lie(at(a,f)),'sand','The run-up stays open');
    const pass=Object.assign(newBall(at(a,-22),course.ground),{vx:4.4*c,vz:4.4*s,mode:'roll',putted:false});
    for(let i=0;i<2400&&pass.mode==='roll';i++)advance(pass,course,{pin:null,greenSpeed:1});
    assert.equal(pass.mode,'rest');
    assert.equal(lie(pass),'green','A low runner can reach the putting surface');
}
console.log('Hole 12: three green-facing grass banks, raised putting surface with original slopes, clear approach and playable run-up.');
