import assert from 'node:assert/strict';
import {advance, groundGradient, newBall} from '../daily-challenge/core/physics.mjs';
import {createConnectedCourse} from '../daily-challenge/course/connected-view.mjs';

const course=createConnectedCourse(4), pin=course.pins[0];
const yard=.9144;
const point=(across,forward)=>({x:pin.x+forward*yard,z:pin.z+across*yard});
const degrees=value=>Math.atan(Math.abs(value))*180/Math.PI;
function checkSection(forward){
    let widest=0,consecutive=0,peak=0;
    for(let index=-200;index<=-70;index++){
        const {x,z}=point(index/10,forward);
        const lie=course.surface(x,z), grade=groundGradient(course.ground,x,z);
        if(lie==='sand'&&degrees(Math.hypot(grade.x,grade.z))<5)consecutive++;
        else consecutive=0;
        widest=Math.max(widest,consecutive);
        if(lie==='sand'||lie==='surround')peak=Math.max(peak,degrees(grade.z));
    }
    assert(widest>=32,`At least 3.2 yd of continuous floor at ${forward} yd`);
    assert(peak<27,`No severe cross-slope at ${forward} yd`);
}
for(const forward of [-10,-8,-6,-4,-2,0])checkSection(forward);

for(const test of [
    {start:point(-9,-5),above:0,vy:0,vz:-3},
    {start:point(-13,-5),above:1.5,vy:-2,vz:-1.2}
]){
    const {start,above,vy,vz}=test;
    const ball=newBall(start,course.ground);
    Object.assign(ball,{y:ball.y+above,vy,vz,mode:above?'air':'roll',lift:0,spin:0,roll:1,putted:false});
    for(let i=0;i<4800&&['air','roll','drop'].includes(ball.mode);i++){
        advance(ball,course,{pin:null,wind:{x:0,z:0},greenSpeed:1});
    }
    assert.equal(ball.mode,'rest');
    assert.equal(course.surface(ball.x,ball.z),'sand');
    const grade=groundGradient(course.ground,ball.x,ball.z);
    assert(degrees(Math.hypot(grade.x,grade.z))<5,'Ball settles on the playable floor');
}
console.log('Hole 4 left bunker: gradual bank, continuous flat floor, and playable roll-in and direct landing.');
