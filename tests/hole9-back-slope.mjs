import assert from 'node:assert/strict';
import {shotCamera} from '../daily-challenge/core/controls.mjs';
import {advance,newBall,strike} from '../daily-challenge/core/physics.mjs';
import {createConnectedCourse} from '../daily-challenge/course/connected-view.mjs';

const course=createConnectedCourse(9),pin=course.pins[0],anchor=course.greenAnchor,tee=course.tees[0];
const yard=.9144,foot=.3048,length=Math.hypot(anchor.x-tee.x,anchor.z-tee.z);
const dx=(anchor.x-tee.x)/length,dz=(anchor.z-tee.z)/length;
const at=(across,forward)=>({x:pin.x+yard*(forward*dx-across*dz),z:pin.z+yard*(forward*dz+across*dx)});
const height=({x,z})=>course.ground(x,z),lie=({x,z})=>course.surface(x,z);

for(const across of [-5,0,5]){
    let edge=0;
    for(let forward=0;forward<18;forward+=.05)if(lie(at(across,forward))==='green')edge=forward;
    assert(edge>12&&edge<15);
    assert.equal(lie(at(across,edge+6)),'rough');
    const firstDrop=height(at(across,edge))-height(at(across,edge+6));
    assert(firstDrop>.85*foot&&firstDrop<1.5*foot,'The near rough falls away gently instead of dropping six feet');
    assert(height(at(across,edge+16))<height(at(across,edge))-6*foot,'The long runout still descends to the surrounding ground');
    for(let forward=edge+1;forward<edge+18;forward+=.1){
        const rise=height(at(across,forward+.1))-height(at(across,forward));
        assert(rise<=.003&&rise>-.25*yard*.1,'No abrupt rear cliff or secondary rise');
    }
}

const start=at(0,61.9/3),heading=Math.atan2(pin.z-start.z,pin.x-start.x);
assert.equal(lie(start),'rough');
assert(height(pin)-height(start)>.5*foot&&height(pin)-height(start)<1.2*foot,'The 62-foot recovery is still uphill');
const {eye:[x,y,z]}=shotCamera(newBall(start,course.ground),course.ground,heading,false,false);
for(const forward of [0,4,8,12]){
    const target=at(0,forward),end=height(target)+.006;
    for(let t=.005;t<.997;t+=.005){
        assert(y+t*(end-y)>course.ground(x+t*(target.x-x),z+t*(target.z-z)),'The putting surface is visible, not just the flag');
    }
}
const ball=strike(start,course.ground,'LW',.29,heading,'rough');
for(let i=0;i<6000&&['air','roll'].includes(ball.mode);i++){
    advance(ball,course,{pin:null,greenSpeed:1.1,firmness:0,wetness:0,wind:{x:0,z:0}});
}
assert.equal(ball.mode,'rest');
assert.equal(lie(ball),'green');

for(const [side,forward,surface,original] of [
    [-8,-16,'fairway',.621296],[-12,-9,'surround',1.346680],
    [9,-18,'sand',-.046848],[-5,-16,'sand',-.044707],[0,-13,'sand',.219370],
    [-8,5,'green',1.878388],[0,0,'green',1.832646],[5,5,'green',1.845285],
    [0,12,'green',2.108612],[-4,12,'green',2.076946]
]){
    const point=at(side,forward);
    assert.equal(lie(point),surface);
    assert(Math.abs(height(point)-original)<.00001,'The original front approach, bunkers and putting surface stay intact');
}
console.log('Hole 9 rear fallaway, 62-foot sightline and wedge recovery passed. Front and green samples are unchanged.');
