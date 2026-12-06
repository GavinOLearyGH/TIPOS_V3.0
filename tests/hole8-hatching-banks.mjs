import assert from 'node:assert/strict';
import {advance,groundGradient,newBall,strike} from '../daily-challenge/core/physics.mjs';
import {createConnectedCourse,makeConnectedView} from '../daily-challenge/course/connected-view.mjs';
const c=createConnectedCourse(8),second=createConnectedCourse(2),view=makeConnectedView(c),g=c.greenAnchor;
const k=c.plan.metresPerUnit,d=Math.hypot(100,38),dx=100/d,dz=-38/d;
const at=(a,f)=>({x:g.x+.9144*(dx*f-dz*a),z:g.z+.9144*(dz*f+dx*a)});
const h=({x,z})=>c.ground(x,z),lie=({x,z})=>c.surface(x,z);
const close=(value,expected,tolerance=.00001)=>assert(Math.abs(value-expected)<tolerance,`${value} differs from ${expected}`);

// The original seven-yard center gap is now a narrow collar and grass lip.
for(const f of [-8,-4,0,4,8]){
    let a=0;
    while(a>-24&&lie(at(a,f))==='green')a-=.05;
    const edge=a;
    while(a>-24&&lie(at(a,f))!=='sand')a-=.05;
    assert(a<-13&&edge-a>1.1&&edge-a<2.4);
}
assert(h(at(-15,0))-h(at(-17.4,0))>.27);
const transform=view.layers.find(layer=>layer.course.number===2).transform;
function intoSecond({x,z}){
    const {a,b}=transform,X=x-transform.x,Z=z-transform.z,D=a*a+b*b;
    return {x:(a*X+b*Z)/D,z:(-b*X+a*Z)/D};
}
for(const [a,f,surface,oldHeight] of [
    [-15,0,'rough'],[-18,0,'sand'],[-23.5,0,'sand',-.2161115508],
    [-29,-5,'rough',.2883126479],[-34,-5,'sand']
]){
    const p=at(a,f),q=intoSecond(p);
    assert.equal(lie(p),surface);
    assert.equal(second.surface(q.x,q.z),surface);
    close(second.ground(q.x,q.z),h(p));
    close(view.ground(p.x,p.z),h(p));
    if(oldHeight!==undefined)close(h(p),oldHeight);
}

assert.equal(lie(at(17,0)),'sand');
close(h(at(17,0)),-.6877662485); // right greenside bed
assert(h(at(13.2,-4))>.23&&h(at(20.5,0))<.025,'The right greenside lip faces the green only');
assert.equal(lie(at(18,-65)),'sand');
close(h(at(18,-65)),-.72); // approach bunker bed
assert(c.ground(1694*k,340*k)>.26&&c.ground(1643*k,361*k)<.02,'A low tee-side entrance and a defined far lip');
for(const [x,z] of [[656,303],[767,319],[917,310],[1090,342],[1216,344],[1370,364],[1506,337],[1586,315]]){
    assert.equal(c.surface(x*k,z*k),'fairway');
    assert(c.ground(x*k,z*k)>.12&&c.ground(x*k,z*k)<.24);
}

for(const [a,f,height,gx,gz] of [
    [-13.4,0,-.1144518767,.0192015635,.0018711051],
    [-13.8,8,.0023486372,.0183381053,.0046664593],
    [0,-15,-.2291183977,.0409224115,-.0154247959],
    [6,13,.2572809519,.0548294988,.010638264]
]){
    const p=at(a,f),slope=groundGradient(c.ground,p.x,p.z);
    assert.equal(lie(p),'green');
    close(h(p),height);close(slope.x,gx);close(slope.z,gz);
}
assert(h(at(0,-15))-h(at(0,-17))>.045,'The false front still rises');
for(const a of [-4,0,3]){
    for(let f=-38;f<=-17;f+=.25){
        const p=at(a,f),slope=groundGradient(c.ground,p.x,p.z);
        assert(slope.x*dx+slope.z*dz>-.038,`Smooth run-up at ${a},${f}`);
        assert.notEqual(lie(p),'sand');
    }
}

const settings={pin:null,greenSpeed:1.18,firmness:1,wetness:0,wind:{x:0,z:0}};
function finish(ball){
    for(let i=0;i<7500&&['air','roll','drop'].includes(ball.mode);i++)advance(ball,c,settings);
    assert.equal(ball.mode,'rest');
    assert(!c.isOutOfBounds(ball.x,ball.z));
    return lie(ball);
}
for(const [speed,surface] of [[3.4,'fairway'],[5.5,'green']]){
    const ball=newBall(at(0,-24),c.ground);
    Object.assign(ball,{mode:'roll',vx:speed*dx,vz:speed*dz,lift:0,roll:1,putted:true});
    assert.equal(finish(ball),surface,'The underhit runner stays short, the firmer one holds the green');
}
for(const [start,target,club,power,expected] of [
    [[-23.5,0],[0,0],'LW',.32,'sand'],[[-23.5,0],[0,0],'LW',.48,'green'],
    [[17,0],[0,0],'LW',.40,'green'],[[18,-65],[0,-25],'PW',.54,'fairway']
]){
    const p=at(...start),q=at(...target);
    assert.equal(finish(strike(p,c.ground,club,power,Math.atan2(q.z-p.z,q.x-p.x),lie(p))),expected);
}
console.log('Hole 8: shared greenside sand and island, original green breaks, two right lips, localized fairway rolls and a playable false front.');
