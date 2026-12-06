import assert from 'node:assert/strict';
import {advance,groundGradient,strike} from '../daily-challenge/core/physics.mjs';
import {createConnectedCourse,makeConnectedView} from '../daily-challenge/course/connected-view.mjs';

const c=createConnectedCourse(3),view=makeConnectedView(c),g=c.greenAnchor,t=c.tees[0];
const d=Math.hypot(g.x-t.x,g.z-t.z),dx=(g.x-t.x)/d,dz=(g.z-t.z)/d;
const at=(a,f)=>({x:g.x+.9144*(dx*f-dz*a),z:g.z+.9144*(dz*f+dx*a)});
const height=({x,z})=>c.ground(x,z);
const lie=({x,z})=>c.surface(x,z);
const h=(a,f)=>height(at(a,f));
const close=(actual,expected)=>assert(Math.abs(actual-expected)<.000002,`${actual} differs from ${expected}`);

for(const [cap,face,bed] of [
    [[-6.5,-10],[-7.5,-10],[-11,-13]],  // lip wraps the front-left elbow
    [[-10.5,10],[-11.5,10],[-15,13]],   // independent shorter back-left bank
    [[9.5,0],[10.5,0],[16,0]]
]){
    const grass=at(...cap);
    assert.notEqual(lie(grass),'sand');
    assert.equal(lie(at(...face)),'sand');
    assert.equal(lie(at(...bed)),'sand');
    assert(h(...cap)-h(...face)>.24,'Grass cap rolls over a rising sand face');
    assert(h(...cap)-h(...bed)>1.8);
    close(h(...bed),-.85);
    close(height(grass),view.ground(grass.x,grass.z));
}
assert.equal(lie(at(22,0)),'sand');
close(h(22,0),-.85);
assert(lie(at(-11,4))!=='sand'&&h(-11,4)<1.02,'The turf gap between the left bunkers has no extra crest');

// Dense checks cover both ends of each perimeter, including the traced
// front-left outline whose final curve already returns to its start.
for(let a=-25;a<=33;a+=.5)for(let f=-24;f<=23;f+=.5){
    const p=at(a,f);
    assert(Number.isFinite(height(p)));
}
for(const [a,f,y,gx,gz] of [
    [-4.99,10.26,1.05008570,.067908018,-.048110479],[7.77,9.84,1.06898501,.061130637,.028472939],
    [6.07,-1.69,.93045975,.010387205,.068435224],[-7.38,-6.26,.95225665,.014385362,-.067629893],
    [.94,-4.24,.89872026,.001799108,.058575962],[1.27,5.36,.96918766,.011856948,.002041754]
]){
    const p=at(a,f),slope=groundGradient(c.ground,p.x,p.z);
    assert.equal(lie(p),'green');
    close(height(p),y);
    close(slope.x,gx);
    close(slope.z,gz);
}
for(const [f,y] of [[-21,.33698402],[-18,.58312838],[-15,.75766494]]){
    close(h(0,f),y);
    assert.equal(lie(at(0,f)),'fairway');
}
assert(h(0,15)>h(0,17)&&h(0,17)>h(0,20),'Rear shoulder falls away progressively');
assert(h(0,15)-h(0,17)<.23&&h(0,18)>.70&&h(0,22)<.55,'Rear drop rolls into the rough over more distance');

function finish(club,from,target,power){
    const start=at(...from),end=at(...target),angle=Math.atan2(end.z-start.z,end.x-start.x);
    const ball=strike(start,c.ground,club,power,angle,lie(start));
    const settings={pin:null,greenSpeed:1.18,firmness:1,wetness:0,wind:{x:0,z:0}};
    for(let i=0;i<7500&&['air','roll'].includes(ball.mode);i++)advance(ball,c,settings);
    assert.equal(ball.mode,'rest');
    return lie(ball);
}
for(const [start,target,low,good] of [
    [[-11,-13],[-1,-6],.28,.38],
    [[-14,12],[0,5],.28,.39],
    [[15,-5],[0,-4],.20,.39]
]){
    assert.equal(finish('LW',start,target,low),'sand');
    assert.equal(finish('LW',start,target,good),'green');
}
assert.equal(finish('Putter',[0,-19],[0,0],.85),'green');
assert.equal(finish('LW',[0,-25],[0,0],.28),'green');
console.log('Hole 3: three independent bunker lips, sand wing, softer rear, exact putting breaks and open center run-up.');
