import assert from 'node:assert/strict';
import {advance,groundGradient,newBall,strike} from '../daily-challenge/core/physics.mjs';
import {createConnectedCourse,makeConnectedView} from '../daily-challenge/course/connected-view.mjs';

const course=createConnectedCourse(7),view=makeConnectedView(course),k=course.plan.metresPerUnit;
const point=(x,z)=>({x:x*k,z:z*k});
const height=(x,z)=>course.ground(x*k,z*k);
const lie=(x,z)=>course.surface(x*k,z*k);
const close=(actual,expected,tolerance=.00001)=>assert(Math.abs(actual-expected)<tolerance,`${actual} differs from ${expected}`);

assert.equal(lie(1742,155),'fairway');
assert.equal(lie(1754,155),'fairway');
// The old transverse seam lost 0.85 m between these two fairway points.
assert(Math.abs(height(1742,155)-height(1754,155))<.08);
assert(height(1680,155)-height(1742,155)>.65,'The fairway now does most of the taper before the old seam');
for(const z of [145,150,155,160,165,170,175,180,183]){
    for(let x=1680;x<=1758;x+=.75){
        const p=point(x,z),slope=groundGradient(course.ground,p.x,p.z);
        assert(Math.abs(slope.x)<.115,`Fairway ramp should stay gradual at ${x},${z}`);
        close(view.ground(p.x,p.z),height(x,z));
    }
}

assert.equal(lie(1790,177),'green');
assert.equal(lie(1790,157),'fairway');
close(height(1790,177),.4438743365);
close(height(1790,157),-.1426606893);
assert(height(1790,177)-height(1790,157)>.56,'A ball coming off the green still sees the original bank');
close(height(1707,216),.2218624785); // middle of the run-up
close(height(1736,279),-1.079485,.0001); // right front sand
close(height(1778,300),-1.1543063841); // far right sand

const settings={pin:null,greenSpeed:1.18,firmness:1,wetness:0,wind:{x:0,z:0}};
function finish(ball,allowed){
    const seen=new Set();
    for(let i=0;i<7500&&['air','roll','drop'].includes(ball.mode);i++){
        if(ball.mode==='roll')seen.add(course.surface(ball.x,ball.z));
        if(allowed)assert.equal(ball.mode,'roll');
        advance(ball,course,settings);
    }
    assert.equal(ball.mode,'rest');
    assert.equal(course.surface(ball.x,ball.z),allowed??'green');
    return seen;
}
function roller(x,z,vx,vz){
    const ball=newBall(point(x,z),course.ground);
    Object.assign(ball,{mode:'roll',vx,vz,lift:0,spin:0,roll:1,putted:true});
    return ball;
}
const run=roller(1725,158,5.8,.174);
assert.deepEqual([...finish(run,'fairway')],['fairway']);
assert(run.x/k>1780&&run.x/k<1800&&run.z/k>154&&run.z/k<165,
    'A rolling fairway approach follows the new taper into the existing collection area');
const fromGreen=roller(1790,182,0,-1.9);
assert.deepEqual([...finish(fromGreen,'fairway')],['green','surround','fairway']);
close(fromGreen.x/k,1788.7278,.001);
close(fromGreen.z/k,157.1112,.001);
const shortLeft=point(1728,180);
finish(strike(shortLeft,course.ground,'LW',.43,Math.atan2(222-180,1807-1728),'fairway'));
console.log('Hole 7: gradual front-left ramp, preserved transverse drop, and two playable routes to the same shelf.');
