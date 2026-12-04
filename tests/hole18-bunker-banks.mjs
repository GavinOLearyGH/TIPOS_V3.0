import assert from 'node:assert/strict';
import {createConnectedCourse,makeConnectedView} from '../daily-challenge/course/connected-view.mjs';
import {containsPoint,geometryPath} from '../daily-challenge/core/geometry.mjs';
import {shotCamera} from '../daily-challenge/core/controls.mjs';
import {advance,groundGradient,newBall} from '../daily-challenge/core/physics.mjs';

const course=createConnectedCourse(18),u=course.plan.metresPerUnit,pin=course.pins[0];
const cos=Math.cos(-.62),sin=Math.sin(-.62),yard=.9144;
const at=(a,f)=>({x:pin.x+(f*cos-a*sin)*yard,z:pin.z+(f*sin+a*cos)*yard});
const plan=(x,z)=>({x:x*u,z:z*u});
const h=({x,z})=>course.ground(x,z),lie=({x,z})=>course.surface(x,z);
function towardGreen(p){
    const d=Math.hypot(pin.x-p.x,pin.z-p.z);
    return m=>({x:p.x+m*(pin.x-p.x)/d,z:p.z+m*(pin.z-p.z)/d});
}
const turn=towardGreen(plan(1226,609)),approach=towardGreen(plan(1527,646));
const left=towardGreen(plan(1607,510)),right=towardGreen(at(18.5305,1.4655));
for(const [name,line,entry,floor,crest,exit,minimumRise,bedHeight] of [
    ['inside turn',turn,-9.6,0,9.7,15,.47,-.2504],
    ['right approach',approach,-7.1,0,7.7,11,.34,.3438],
    ['left green',left,-13.9,-10.2,4.65,7.1,.65,.4623],
    ['right green',right,-4.5,0,5.3,6.5,.55,.7675]
]){
    assert.equal(lie(line(floor)),'sand');
    assert(Math.abs(h(line(floor))-bedHeight)<.015,`${name} keeps the original sand bed`);
    assert.equal(lie(line(entry)),'rough');
    assert.equal(lie(line(crest)),'rough',`${name} has a turf cap`);
    assert(h(line(crest))-h(line(entry))>minimumRise,`${name} has a defined back bank`);
    assert(h(line(crest))-h(line(exit))>.08,`${name} blends toward the green after the crest`);
}
assert(h(turn(9.7))-h(turn(15))>.44);
assert(h(left(4.65))-h(left(-13.9))>h(right(5.3))-h(right(-4.5)), 'The left lip is more pronounced than the right');

for(const [a,f] of [[-6,21.6],[0,22.2],[4,22.8]]){
    assert.equal(lie(at(a,f)),'rough');
    assert(h(at(a,f))-h(at(a,26.2))>.52,'The wraparound bunker has a continuous rear crest');
    assert(h(at(a,f))-h(at(a,18.55))>.47,'The crest is distinct from the original sand bed');
}

const roughIsland=geometryPath(course.shapes.sandIsland);
const island=plan(1585,512);
assert.equal(lie(island),'rough');
assert(h(island)>1.65,'The fescue island stands a little above its original profile');
assert(course.scenery.fescue.length>=70);
for(const t of course.scenery.fescue){
    assert(containsPoint(roughIsland,t.x/u,t.z/u)&&lie(t)==='rough');
    assert(!course.obstacles.some(o=>Math.hypot(t.x-o.center.x,t.z-o.center.z)<.15),'Fescue is scenery only');
}
const other=createConnectedCourse(17),view=makeConnectedView(course),otherView=makeConnectedView(other);
const t=view.scenery.fescue[0],tv=otherView.scenery.fescue[0];
const a=view.world(t.x,t.z),b=otherView.world(tv.x,tv.z);
assert(Math.hypot(a.x-b.x,a.z-b.z)<.001,'The island is shared between connected views');

for(const [across,forward,height,gx,gz] of [
    [0,0,1.72,-.018139,-.022969],[1,-12,1.54266,-.003281,.009887],
    [-7,-4,1.77344,-.009567,-.052178],[6,5,1.92131,.032507,-.011690],
    [0,13,2.00430,.000923,-.021982],[8,-6,1.68059,.037365,.012875]
]){
    const q=at(across,forward),slope=groundGradient(course.ground,q.x,q.z);
    assert.equal(lie(q),'green');
    assert(Math.abs(h(q)-height)<.0005&&Math.hypot(slope.x-gx,slope.z-gz)<.0005,'Retain the putting contours');
}
const start=at(0,-35),heading=Math.atan2(pin.z-start.z,pin.x-start.x);
const {eye:[ex,ey,ez]}=shotCamera(newBall(start,course.ground),course.ground,heading,false,false);
for(const [q,offset] of [[pin,.10],[at(0,-20),.04],[left(4.65),.05],[right(5.3),.05],[left(3.6),.05]]){
    const top=h(q)+offset;
    for(let t=.01;t<.995;t+=.005)
        assert(course.ground(ex+t*(q.x-ex),ez+t*(q.z-ez))<ey+t*(top-ey),'The short approach sees the run-up, flag and grass banks');
}
for(const across of [-2,0,2]){
    for(let f=-39;f<-12;f+=.25)assert(['fairway','surround','green'].includes(lie(at(across,f))),'Keep the center approach open');
    const ball=Object.assign(newBall(at(across,-26),course.ground),{vx:5.6*cos,vz:5.6*sin,mode:'roll',putted:false});
    for(let i=0;i<9500&&ball.mode==='roll';i++)advance(ball,course,{pin:null,greenSpeed:1});
    assert.equal(ball.mode,'rest');
    assert.equal(lie(ball),'green','A center runner reaches the green at normal speed');
}
console.log('Hole 18 maintains its bunker floors and putting contours, with grass banks, connected fescue and a playable run-up.');
