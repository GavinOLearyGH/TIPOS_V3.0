import assert from 'node:assert/strict';
import '../daily-challenge/core/round.mjs';
import {advance,strike} from '../daily-challenge/core/physics.mjs';
import {createConnectedCourse,makeConnectedView} from '../daily-challenge/course/connected-view.mjs';

const nine=createConnectedCourse(9),ten=createConnectedCourse(10);
const view9=makeConnectedView(nine),view10=makeConnectedView(ten);
const u=ten.plan.metresPerUnit,yard=.9144;
const at=(x,z)=>({x:x*u,z:z*u});
const ground=(x,z)=>ten.ground(x*u,z*u);
const pointOnNine=({x,z})=>{
    const p=view10.world(x,z),origin=view9.world(0,0),ex=view9.world(1,0);
    const a=ex.x-origin.x,b=ex.z-origin.z,dx=p.x-origin.x,dz=p.z-origin.z;
    return {x:(a*dx+b*dz)/(a*a+b*b),z:(-b*dx+a*dz)/(a*a+b*b)};
};
const pin9=nine.greenAnchor,green9=nine.ground(pin9.x,pin9.z);

for(const [x,from,to] of [[200,355,520],[390,355,510],[510,365,495],[610,385,480]]){
    const top=ground(x,to),bottom=ground(x,from);
    assert(top-bottom>1.35&&top-bottom<3.55,'The slope still has relief, spread across the shared rough');
    assert(top<3.5,'No elevated shelf at the top of the cross-section');
    for(let z=from;z<to;z+=2){
        const grade=(ground(x,z+2)-ground(x,z))/(2*u);
        assert(grade>-.035&&grade<.145,`No wall or depression at ${x},${z}`);
    }
}
for(const p of [at(212,501),at(215,591),at(401,388),at(444,449),at(507,419),at(670,475)]){
    const q=pointOnNine(p);
    assert.equal(ten.surface(p.x,p.z),'rough');
    assert.equal(nine.surface(q.x,q.z),'rough');
    assert(Math.abs(nine.ground(q.x,q.z)-ten.ground(p.x,p.z))<1e-9,'Both holes play exactly the same connecting grade');
    assert(Math.abs(view9.ground(q.x,q.z)-view10.ground(p.x,p.z))<.19,'Both views render the same broad slope');
}
const rough=at(401,388),aim=ten.aimTarget(rough),heading=Math.atan2(aim.z-rough.z,aim.x-rough.x);
for(let distance=0;distance<47;distance+=1){
    const h=d=>ten.ground(rough.x+d*Math.cos(heading),rough.z+d*Math.sin(heading));
    assert(Math.abs(h(distance+1)-h(distance))<.065,'The near-tee rough no longer faces a steep ridge');
}
let prior=Infinity;
for(const [i,tee] of ten.tees.entries()){
    const aim=ten.aimTarget(tee),heading=Math.atan2(aim.z-tee.z,aim.x-tee.x);
    const h=ten.ground(tee.x,tee.z);
    assert.equal(tee.yards,[426,400,338,330][i]);
    assert.equal(ten.surface(tee.x,tee.z),'tee');
    assert(h<prior&&h-green9>.9&&h-green9<1.65,'The three pads remain distinct without a towering platform');
    prior=h;
    for(const [dx,dz] of [[.8,0],[0,.8],[-.8,0],[0,-.8]])
        assert(Math.abs(ten.ground(tee.x+dx,tee.z+dz)-h)<.009,'The tee pad stays near level');
    const ball=strike(tee,ten.ground,'Driver',1,heading,'tee');
    for(let step=0;step<4800&&['air','roll'].includes(ball.mode);step++){
        advance(ball,ten,{pin:null,wind:{x:0,z:0},greenSpeed:1});
        assert(!ball.obstacle);
    }
    assert.equal(ball.mode,'rest');
    assert.equal(ten.surface(ball.x,ball.z),'fairway');
    assert(ten.ground(ball.x,ball.z)<h-.9,'The tee shot still plays downhill into the fairway');
}
assert.equal(nine.surface(pin9.x,pin9.z),'green');
assert(Math.abs(green9-1.87452)<1e-9);
console.log('Holes 9/10 share a gradual rough transition, distinct level tee pads, and playable downhill drives from all four markers.');
