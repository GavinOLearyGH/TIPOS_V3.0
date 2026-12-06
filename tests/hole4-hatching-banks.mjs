import assert from 'node:assert/strict';
import {advance,groundGradient,strike} from '../daily-challenge/core/physics.mjs';
import {createConnectedCourse,makeConnectedView} from '../daily-challenge/course/connected-view.mjs';

const c=createConnectedCourse(4),view=makeConnectedView(c),g=c.pins[0];
const at=(a,f)=>({x:g.x+f*.9144,z:g.z+a*.9144});
const height=({x,z})=>c.ground(x,z);
const lie=({x,z})=>c.surface(x,z);
const h=(a,f)=>height(at(a,f));
const close=(expected,actual,tol=.000003)=>assert(Math.abs(expected-actual)<tol,`${actual} differs from ${expected}`);

for(const [cap,original,rise,bed,depth] of [
    [[-29,-210.5],-.02727638,.31,[-30,-221],-.79919420], // A
    [[-3.5,-174],-.03508981,.39,[3,-185],-.81985417],   // B
    [[-3,-152],.12565705,.33,[-3,-161],-.74619820],     // C
    [[-27.5,-124],-.94526910,.38,[-33,-135],-1.37118587],// D–E
    [[9.5,-36],-4.07617414,.30,[13,-43],-4.56043041],
    [[13,-5.5],-4.34875915,.45,[16,-14],-5.33554781],
    [[-9.5,-5],-4.55883629,.07,[-14,-5],-5.63800000],   // restrained left cap
    [[-1,16],-4.40816889,.38,[-8,17],-5.30262325]
]){
    const p=at(...cap);
    assert(lie(p)==='surround'||lie(p)==='rough','Bank is grass outside the sand');
    assert.equal(lie(at(...bed)),'sand');
    close(depth,h(...bed));
    assert(height(p)-original>rise);
    assert(height(p)-h(...bed)>.80);
    close(height(p),view.ground(p.x,p.z));
}
assert.equal(lie(at(4,-169)),'rough');
close(-.00356314,h(4,-169),0.0001); // B and C share no raised wall.
assert(h(-29,-210.5)>h(-29,-233)+.27,'A rises on the green side, with its tee-side entry lower');

for(const [a,f,old,rise] of [
    [-8,-99,-1.34878717,.06],[7.5,-76,-1.88485520,.07],[10,-53,-3.27135588,.11],[5.2,-29,-4.31022415,.08],
    [10,14,-4.30531996,.09],[0,17,-4.40419068,.17]
])assert(h(a,f)-old>rise);
for(const [a,f,y] of [[0,-240,-.00346113],[0,-115,.05810135],[0,-20,-4.51674510],
    [0,-16,-4.55562375],[0,24,-4.53168075],[-19,-8,-5.66385132]])close(y,h(a,f));
for(const [a,f,y,gx,gz] of [
    [-9.612,4.371,-4.37870740,-.030037871,.070916695],[-7.069,-2.743,-4.26757578,.021159977,.101262236],
    [0,0,-4.22069594,.001916124,-.022596603],[4.4,-6.13,-4.27617461,.000735771,.042645495]
]){
    const {x,z}=at(a,f),slope=groundGradient(c.ground,x,z);
    assert.equal(c.surface(x,z),'green');
    close(y,c.ground(x,z));close(gx,slope.x);close(gz,slope.z);
}

function finish(club,from,target,power){
    const start=at(...from),end=at(...target),angle=Math.atan2(end.z-start.z,end.x-start.x);
    const ball=strike(start,c.ground,club,power,angle,lie(start));
    const settings={pin:null,greenSpeed:1.18,firmness:1,wetness:0,wind:{x:0,z:0}};
    for(let i=0;i<7500&&['air','roll'].includes(ball.mode);i++)advance(ball,c,settings);
    assert.equal(ball.mode,'rest');
    return lie(ball);
}
for(const [start,target,power,expected] of [
    [[-30,-221],[-12,-196],.47,'fairway'],[[3,-185],[12,-147],.47,'rough'],
    [[-3,-161],[-3,-136],.67,'fairway'],[[-33,-135],[-13.2,-110],.47,'fairway'],
    [[13,-43],[6,-18],.54,'fairway'],[[16,-14],[6.4,11],.61,'green'],
    [[-14,-5],[0,-5],.40,'green'],[[-8,17],[-1,4],.34,'green']
]){
    assert.equal(finish('LW',start,target,.18),'sand','A low shot still catches the bank');
    assert.equal(finish('LW',start,target,power),expected,'A properly flighted shot recovers');
}
assert.equal(finish('Putter',[0,-18],[0,0],.73),'green');
console.log('Hole 4: eight defined grass lips, separate right fairway hazards, preserved green and descent, bunker recoveries and open run-up.');
