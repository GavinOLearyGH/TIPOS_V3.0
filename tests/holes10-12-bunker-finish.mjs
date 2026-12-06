import assert from 'node:assert/strict';
import {advance,groundGradient,newBall,strike} from '../daily-challenge/core/physics.mjs';
import {createConnectedCourse,makeConnectedView} from '../daily-challenge/course/connected-view.mjs';

const ten=createConnectedCourse(10),twelve=createConnectedCourse(12),three=createConnectedCourse(3);
const view10=makeConnectedView(ten),view12=makeConnectedView(twelve);
const settings={pin:null,greenSpeed:1.18,firmness:1,wetness:0,wind:{x:0,z:0}};
const plan=(c,x,z)=>({x:x*c.plan.metresPerUnit,z:z*c.plan.metresPerUnit});
const h=(c,p)=>c.ground(p.x,p.z),lie=(c,p)=>c.surface(p.x,p.z);
const close=(actual,expected,tol=.00001)=>assert(Math.abs(actual-expected)<tol,`${actual} differs from ${expected}`);
const toward=(a,b)=>Math.atan2(b.z-a.z,b.x-a.x);
function settle(c,ball){
    for(let i=0;i<7500&&['air','roll','drop'].includes(ball.mode);i++)advance(ball,c,settings);
    assert.equal(ball.mode,'rest');
    assert(!c.isOutOfBounds(ball.x,ball.z));
    return lie(c,ball);
}
function roll(c,from,bearing,speed){
    const ball=newBall(from,c.ground);
    Object.assign(ball,{mode:'roll',vx:speed*Math.cos(bearing),vz:speed*Math.sin(bearing),lift:0,roll:1,putted:false});
    return settle(c,ball);
}

for(const [c,x,z,oldBed,bedTol,bankMin,rollOffset,rollSpeed,escape,club,power] of [
    [ten,1651.86,487.5,-.76,.025,.25,1,2.4,'green','LW',.65],
    [ten,1646.5,600.5,-.99035,.015,.16,1,2.4,'green','LW',.60],
    [twelve,837.17,549.36,.7072,.035,.30,1,2.4,'fairway','9 Iron',.83],
    [twelve,1664.4,474.5,.2725,.040,.29,2.5,4.4,'green','LW',.55]
]){
    const p=plan(c,x,z),v=c===ten?view10:view12;
    const angle=toward(p,c.greenAnchor),dx=Math.cos(angle),dz=Math.sin(angle);
    const line=d=>({x:p.x+dx*d,z:p.z+dz*d});
    assert.equal(lie(c,p),'sand');
    let entry=0,back=0;
    while(entry>-25&&lie(c,line(entry))==='sand')entry-=.05;
    while(back<25&&lie(c,line(back))==='sand')back+=.05;
    const low=line(entry-.25),crest=line(back+.34);
    assert.notEqual(lie(c,low),'sand');
    assert.notEqual(lie(c,crest),'sand');
    close(h(c,p),oldBed,bedTol);
    assert(h(c,crest)-h(c,low)>bankMin,'The greenward lip stands above a low entry');
    close(v.ground(crest.x,crest.z),h(c,crest));
    const heights=[-1,0,1].map(d=>{
        assert.equal(lie(c,line(d)),'sand');
        return h(c,line(d));
    });
    assert(Math.max(...heights)-Math.min(...heights)<.08,'The usable sand floor is broadly graded');
    assert.equal(roll(c,line(entry-rollOffset),angle,rollSpeed),'sand','A ground ball can still enter from short');
    assert.equal(settle(c,strike(p,c.ground,club,power,angle,'sand')),escape,'The intended recovery clears the lip');
}
// The right bunker on 10 is close to the collar. Its shoulder is most
// visible where there is room along the green-facing arc.
const rightCrest=plan(ten,1674,602);
assert.equal(lie(ten,rightCrest),'rough');
assert(h(ten,rightCrest)-.4980141814>.16);
const shared=plan(three,1779.9,710.32),layer=view10.layers.find(l=>l.course.number===3).transform;
const sameSand={x:layer.x+layer.a*shared.x-layer.b*shared.z,z:layer.z+layer.b*shared.x+layer.a*shared.z};
assert.equal(lie(three,shared),'sand');
assert.equal(lie(ten,sameSand),'sand');
close(h(three,shared),-.85);
close(h(ten,sameSand),h(three,shared));

const shot=(c,angle,a,f)=>{
    const {x,z}=c.greenAnchor,dx=Math.cos(angle),dz=Math.sin(angle);
    return {x:x+.9144*(dx*f-dz*a),z:z+.9144*(dz*f+dx*a)};
};
for(const [c,angle,a,f,y,gx,gz] of [
    [ten,.22,0,0,.5278816185,.0258424853,-.0019688418],
    [ten,.22,-6,-8,.3941036604,.0501717500,-.0005910799],
    [ten,.22,8,10,.8014755186,.0287401146,.0294848248],
    [twelve,-.34,-6,-8,1.2591301319,.0156948636,-.0107660773],
    [twelve,-.34,7,7,1.3801990775,.0479356149,-.0274537868]
]){
    const p=shot(c,angle,a,f),g=groundGradient(c.ground,p.x,p.z);
    assert.equal(lie(c,p),'green');
    close(h(c,p),y);close(g.x,gx);close(g.z,gz);
}
for(const [c,angle,a,f] of [[ten,.22,0,-24],[twelve,-.34,-7,-22],[twelve,-.34,-5,-22]]){
    assert.equal(roll(c,shot(c,angle,a,f),angle,4.4),'green','The existing open runner reaches the green');
}
console.log('Holes 10/12: four bank profiles, roll-ins and recoveries, preserved runners and putting breaks, and unchanged shared sand on 3/10.');
