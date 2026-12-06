import assert from 'node:assert/strict';
import {advance,strike} from '../daily-challenge/core/physics.mjs';
import {createConnectedCourse,makeConnectedView} from '../daily-challenge/course/connected-view.mjs';

const course=createConnectedCourse(9),view=makeConnectedView(course),anchor=course.greenAnchor,tee=course.tees[0];
const yard=.9144,d=Math.hypot(anchor.x-tee.x,anchor.z-tee.z);
const dx=(anchor.x-tee.x)/d,dz=(anchor.z-tee.z)/d;
const at=(across,forward)=>({x:anchor.x+yard*(forward*dx-across*dz),z:anchor.z+yard*(forward*dz+across*dx)});
const height=(a,f)=>{const {x,z}=at(a,f);return course.ground(x,z);};
const surface=({x,z})=>course.surface(x,z);
const settings={pin:null,greenSpeed:1.24,firmness:1,wetness:0,wind:{x:0,z:0}};
function shot(club,from,toward,power,greenSpeed=settings.greenSpeed){
    const start=at(...from),target=at(...toward);
    const heading=Math.atan2(target.z-start.z,target.x-start.x);
    const ball=strike(start,course.ground,club,power,heading,surface(start));
    const visited=new Set();
    for(let i=0;i<6000&&['air','roll'].includes(ball.mode);i++){
        advance(ball,course,{...settings,greenSpeed});
        if(ball.mode!=='air')visited.add(surface(ball));
    }
    assert.equal(ball.mode,'rest');
    return {ball,visited};
}

// Tee perspective. The 5.2 hatch is a shoulder that falls INTO the green.
const a=-8.58586,f=-3.75291;
const gradient=(height(a+.01,f)-height(a-.01,f))/(.02*yard);
const grade=Math.atan(gradient)*180/Math.PI;
assert(grade>-5.7&&grade<-4.8);
for(let across=-11.25;across<-7;across+=.15){
    assert(height(across+.15,-4)<height(across,-4),'Continuous left shoulder, no intervening trough');
}
assert.notEqual(surface(at(-11.5,-4)),'sand');
assert.equal(surface(at(-12.9,-4)),'sand');
assert(height(-11.5,-4)-height(-12.9,-4)>.42,'Grass folds over the left sand face');

// Front-right: land just below the green, then climb to a distinct grass lip.
const shelf=[-12.2,-12.6,-13].map(f=>height(2,f));
assert(Math.max(...shelf)-Math.min(...shelf)<.035,'Flat collection strip');
assert(surface(at(2,-12.4))!=='sand');
assert.equal(surface(at(2,-14.2)),'rough');
assert(height(2,-14.2)-Math.min(...shelf)>.18,'Rough rises visibly to the cap');
assert.equal(surface(at(2,-15.4)),'sand');
assert(height(2,-14.2)-height(2,-15.4)>.65,'Sand face drops away under the grass cap');
assert(height(9.5,-7)>height(8,-7)+.19,'The grass crest follows the right bunker around the side');
for(const [across,forward] of [[-11.5,-4],[2,-12.4],[2,-14.2],[2,-15.4]]){
    const {x,z}=at(across,forward);
    assert(Math.abs(view.ground(x,z)-course.ground(x,z))<1e-6,'The rendered terrain uses the same heights');
}

for(const stimp of [1,1.24]){
    const right=shot('Putter',[2,-8],[2,-16],.56,stimp);
    assert(!right.visited.has('sand')&&['rough','surround'].includes(surface(right.ball)),'Downhill putt collects short of sand');
}
const left=shot('Putter',[-7,-4],[-14,-4],.45);
assert(!left.visited.has('sand')&&surface(left.ball)==='green','Left shoulder turns a putt back onto the green');
assert.equal(surface(shot('Putter',[8,-5.9],[8,-16],1).ball),'sand','A hard roll can still clear the right lip');
for(const [from,target,power] of [[[-16,-23],[-16,-11],.22],[[9,-28],[9,-16],.24]]){
    const {ball}=shot('LW',from,target,power);
    assert.equal(surface(ball.firstContact),'sand','Direct carries still find the bunker');
    assert.equal(surface(ball),'sand');
}
for(const [from,power] of [[[-17,-5],.36],[[8,-17],.45]]){
    assert.equal(surface(at(...from)),'sand');
    assert.equal(surface(shot('LW',from,[0,-1],power).ball),'green','Either bunker permits a playable recovery');
}
for(const forward of [-12,-14,-17,-20])assert.notEqual(surface(at(-6,forward)),'sand');
assert.equal(surface(shot('LW',[-6,-25],[-6,-13],.36).ball),'green','The run-up between the banks stays playable');
console.log('Hole 9 left 5.2 shoulder, right shelf and grass lip, putt runout, bunker carries, escapes and open run-up passed.');
