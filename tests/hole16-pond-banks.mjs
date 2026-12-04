import assert from 'node:assert/strict';
import {shotCamera} from '../daily-challenge/core/controls.mjs';
import {advance, groundGradient, newBall} from '../daily-challenge/core/physics.mjs';
import {createConnectedCourse} from '../daily-challenge/course/connected-view.mjs';

const course=createConnectedCourse(16),pin=course.pins[0],u=course.plan.metresPerUnit;
const c=Math.cos(.16),s=Math.sin(.16),yard=.9144;
const at=(a,f)=>({x:pin.x+(f*c-a*s)*yard,z:pin.z+(f*s+a*c)*yard});
const plan=(x,z)=>({x:x*u,z:z*u});
const h=({x,z})=>course.ground(x,z),lie=({x,z})=>course.surface(x,z);

const [black,blue,silver,forward]=course.tees;
assert(Math.abs(h(black)-h(blue))<.005&&h(black)>h(silver)+.27&&h(silver)>h(forward)+.55,
    'The back and middle tee pads are defined, with the forward tee on lower ground');
assert(h(black)>h(plan(470,560))+.20,'The raised tee grades out into the turf before the next pad');
assert(Math.abs(h(pin)-1.72)<.001,'The platform is higher while its putting breaks are retained');
for(const [a,f,across,along] of [[0,0,.002649,.021161],[-5,-11,-.007246,.010905],
    [5,9,.005280,.011934],[-6,4,-.014812,.004876],[4,-4,-.001579,.004628]]){
    const p=at(a,f),g=groundGradient(course.ground,p.x,p.z);
    assert.equal(lie(p),'green');
    assert(Math.abs(g.z*c-g.x*s-across)<.001&&Math.abs(g.x*c+g.z*s-along)<.001,
        'The original putting breaks are unchanged');
}

function sightline(start,target,top){
    const heading=Math.atan2(pin.z-start.z,pin.x-start.x);
    const {eye:[x,y,z]}=shotCamera(newBall(start,course.ground),course.ground,heading,false,false);
    for(let t=.003;t<.998;t+=.003)assert(y+t*(top+.018-y)>course.ground(x+t*(target.x-x),z+t*(target.z-z)),
        'The playing camera has a clear terrain sightline to the target');
}
for(const tee of course.tees){
    assert.equal(lie(tee),'tee');
    assert(!course.isOutOfBounds(tee.x,tee.z));
    for(const [x,z] of [[1240,550],[1275,615],[1315,695],[1340,730],[1305,770]]){
        const point=plan(x,z),level=course.waterLevelAt(point.x,point.z);
        assert.equal(lie(point),'water');
        assert(Math.abs(level+.52)<.001&&h(point)<level,'The original pond remains a live water hazard');
        sightline(tee,point,level);
    }
    sightline(tee,at(-6,-12),h(at(-6,-12)));
    // The higher apron can screen a sliver of turf at the cup from the low
    // tees, but it does not hide the flagstick from the playing camera.
    sightline(tee,pin,h(pin)+.15);
}

for(const a of [-7,-6,-5]){
    const start=at(a,-23);
    for(let f=-23;f<-13;f+=.5)assert(['fairway','surround','green'].includes(lie(at(a,f))),
        'The front-left apron stays open');
    const ball=Object.assign(newBall(start,course.ground),{vx:4.8*c,vz:4.8*s,mode:'roll',putted:false});
    for(let i=0;i<4800&&ball.mode==='roll';i++)advance(ball,course,{pin:null,greenSpeed:1});
    assert.equal(ball.mode,'rest');
    assert.equal(lie(ball),'green','A moderate low runner can reach the green');
}

// Verify separate grass caps and recessed sand on each feature. The larger
// left and front-right floors also need room for a flat lie.
for(const [i,x,z,angle,a,front,rear,minRise,spread] of [
    [0,1665.53,406.56,.98,-23,-22.83,52.49,.43,.6],
    [1,1775.98,420.04,.33,0,-26.21,20.70,.26,.6],
    [2,1801.06,488.15,.17,0,-23.69,12.79,.21,0],
    [3,1801.95,603.45,.26,-12,-17.34,22.92,.13,0],
    [4,1726.24,687.44,-.07,0,-39.66,32.77,.31,0],
    [5,1564.84,625.62,-.54,60,-31.80,49,.36,.6]
]){
    const co=Math.cos(angle),si=Math.sin(angle),p=f=>plan(x+f*co-a*si,z+f*si+a*co);
    const entry=p(front-1/u),crest=p(rear+.65/u),floor=[-spread,0,spread].map(d=>p((front+rear)/2+d/u));
    assert.notEqual(lie(entry),'sand');
    assert.notEqual(lie(crest),'sand');
    assert(h(crest)>h(entry)+minRise,`Bunker ${i+1} has a distinct grass bank`);
    assert(floor.every(q=>lie(q)==='sand'&&h(crest)>h(q)+.9),'The sand remains cut into the surround');
    assert(Math.max(...floor.map(h))-Math.min(...floor.map(h))<.08,'The playable part of the floor is low and even');
    if(i===0)sightline(plan(1540,330),p(rear-.6/u),h(p(rear-.6/u)));
}
console.log('Hole 16: pond visible from all tees, stepped tee pads, six grass banks, and a playable front-left route.');
