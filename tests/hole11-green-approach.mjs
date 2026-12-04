import assert from 'node:assert/strict';
import {shotCamera} from '../daily-challenge/core/controls.mjs';
import {advance, greenStimp, groundGradient, newBall, strike} from '../daily-challenge/core/physics.mjs';
import {createConnectedCourse} from '../daily-challenge/course/connected-view.mjs';

const course=createConnectedCourse(11), pin=course.pins[0], yard=.9144;
const cos=Math.cos(-.16),sin=Math.sin(-.16);
const point=(a,f)=>({x:pin.x+(f*cos-a*sin)*yard,z:pin.z+(f*sin+a*cos)*yard});
const height=(a,f)=>{const {x,z}=point(a,f);return course.ground(x,z);};

// Use the normal shot camera from both sides of the typical landing area.
// The terrain must clear the view of the flagstick at the putting surface.
for(const distance of [205,221,240])for(const offset of [-7.5,0,7.5]){
    const x=pin.x-yard*distance,z=568*course.plan.metresPerUnit+offset;
    assert.equal(course.surface(x,z),'fairway');
    const heading=Math.atan2(pin.z-z,pin.x-x);
    const {eye:[cx,cy,cz]}=shotCamera(newBall({x,z},course.ground),course.ground,heading,false,false);
    const pinHeight=course.ground(pin.x,pin.z)+.05;
    for(let t=.02;t<.999;t+=.003){
        const height=course.ground(cx+t*(pin.x-cx),cz+t*(pin.z-cz));
        assert(height<cy+t*(pinHeight-cy),'Fairway crest leaves the base of the flagstick visible');
    }
}
assert(height(0,-110)>height(0,-220)+.25,'The fairway still rises beyond the landing area');
assert(Math.abs(height(0,0)-1.93)<.001,'Center green elevation is unchanged');

// Across the front-left shoulder, the elevation must decrease on every
// step from the mound through the collar and onto the putting surface.
for(const forward of [-9,-8,-7,-6,-5]){
    assert(height(-11,forward)>height(-17,forward)+.20,'Left mound stands above the outer ground');
    for(let across=-10.5;across<-4;across+=.25){
        assert(height(across+.25,forward)<height(across,forward),'No trough along the left collar');
    }
}
const marked=point((433-549-(695-563)*.02)*5/95,(563-695)*28/524);
const {x,z}=groundGradient(course.ground,marked.x,marked.z);
assert(-z*cos+x*sin>0,'The left mound feeds inward');
assert(Math.abs(Math.atan(Math.hypot(x,z))*180/Math.PI-5.1)<.15);

assert(height(0,19)>height(0,14)+.15&&height(0,19)>height(0,24)+.15,'There is a raised back mound');
for(const forward of [-1,-14]){
    assert(height(13,forward)>height(8,forward)+.13&&height(13,forward)>height(19,forward)+.13,
        'Right-side mounds stand above both shoulders');
}
assert(height(13,-8)<height(13,-1)-.18,'The right mounds are separated');

function rollout(a,f,inward,forward){
    const ball=Object.assign(newBall(point(a,f),course.ground),{
        vx:forward*cos-inward*sin,vz:forward*sin+inward*cos,mode:'roll',putted:false
    });
    for(let i=0;i<4800&&ball.mode==='roll';i++)advance(ball,course,{pin:null,greenSpeed:1});
    assert.equal(ball.mode,'rest');
    return course.surface(ball.x,ball.z);
}
assert.equal(rollout(-9,-7,1.4,0),'green','A ball can feed onto the green off the left mound');
assert.equal(rollout(0,-23,0,4),'green','The center run-up stays playable');

// Keep the chart's surveyed front readings. Constrain the separate, unmarked
// band short of those arrows, where the old model accelerated downhill putts.
for(const [cx,cy,degrees] of [[497,704,2],[660,695,1.6],[594,739,1.3]]){
    const {x,z}=point((cx-549-(cy-563)*.02)*5/95,(563-cy)*28/524);
    const grade=groundGradient(course.ground,x,z);
    assert(Math.abs(Math.atan(Math.hypot(grade.x,grade.z))*180/Math.PI-degrees)<.08,
        `Front reading holds at ${degrees}°`);
}
for(let a=-5.75;a<=5.75;a+=.25)for(let f=-14.5;f<=-9.5;f+=.25){
    const {x,z}=point(a,f);
    if(course.surface(x,z)!=='green')continue;
    const grade=groundGradient(course.ground,x,z);
    const frontGrade=Math.atan(grade.x*cos+grade.z*sin)*180/Math.PI;
    assert(frontGrade>0&&frontGrade<(Math.abs(a)<=4?2.1:2.7),
        'The front still falls toward the tee without a steep late band');
}
const foot=.3048;
for(const [speed,limit] of [[1,10.5],[1.24,11.5]])for(const a of [-3,0,3]){
    const start=point(a,-10),brake=1.83**2/(2*foot*greenStimp(speed));
    const launch=Math.sqrt(2*brake*6*foot+.023**2);
    const power=((launch-.16)/(5-.16))**(1/1.12);
    const ball=strike(start,course.ground,'Putter',power,Math.PI-.16,'green');
    for(let i=0;i<4800&&ball.mode==='roll';i++)advance(ball,course,{pin:null,greenSpeed:speed});
    assert.equal(ball.mode,'rest');
    assert.equal(course.surface(ball.x,ball.z),'green','A gentle downhill putt stays on the green');
    assert(Math.hypot(ball.x-start.x,ball.z-start.z)<limit*foot,'Front roll has playable pace');
}
console.log('Hole 11: clear sightlines, 5.1° shoulder, matched front readings, and controlled front roll at Stimp 11 and 13.');
