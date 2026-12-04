import assert from 'node:assert/strict';
import {createConnectedCourse,makeConnectedView,worldGround} from '../daily-challenge/course/connected-view.mjs';
import {geometryPath} from '../daily-challenge/core/geometry.mjs';
import {advance,groundGradient,newBall} from '../daily-challenge/core/physics.mjs';

const [approach,uphill,closing]=[16,17,18].map(createConnectedCourse);
const height=(course,{x,z})=>course.ground(x,z);
const surface=(course,{x,z})=>course.surface(x,z);
const yard=.9144;
const axis=(p,angle)=>{
    const c=Math.cos(angle),s=Math.sin(angle);
    return (a,f)=>({x:p.x+(f*c-a*s)*yard,z:p.z+(f*s+a*c)*yard});
};
const apron=axis(approach.pins[0],.16);
for(const a of [-7,-5,-3]){
    assert.equal(surface(approach,apron(a,-40)),'rough');
    assert(height(approach,apron(a,-14))-height(approach,apron(a,-40))>1.23,
        'The front transition climbs from rough across 26 yards');
    for(let f=-39;f<-16;f+=.25){
        const rise=height(approach,apron(a,f+.25))-height(approach,apron(a,f));
        assert(rise>0&&rise<.028,'The entire climb is gradual and has no shelf or abrupt lip');
    }
}
function landing(f,speed,{greenSpeed=1.24,firmness=1,wetness=0}={}){
    const start=apron(-5,f),c=Math.cos(.16),s=Math.sin(.16);
    const ball=newBall(start,approach.ground);
    Object.assign(ball,{y:ball.y+.016,vx:c*speed,vz:s*speed,vy:-4,lift:0,mode:'air',putted:false});
    let advanced=false;
    for(let i=0;i<8500&&['air','roll'].includes(ball.mode);i++){
        advance(ball,approach,{pin:null,wind:{x:0,z:0},greenSpeed,wetness,firmness});
        advanced||=(ball.x-start.x)*c+(ball.z-start.z)*s>.3;
    }
    assert.equal(ball.mode,'rest');
    assert.equal(ball.firstLie,'fairway');
    assert(advanced,'The landing travels uphill before stopping or reversing');
    return ball;
}
const rollback=landing(-23,4);
assert.equal(surface(approach,rollback),'rough');
assert(rollback.x<apron(-5,-23).x-3,'A marginal fast, firm landing rolls back down the apron');
for(const conditions of [{firmness:0},{wetness:.5},{greenSpeed:1}]){
    assert.equal(surface(approach,landing(-23,4,conditions)),'fairway',
        'The same strike holds on normal, damp, or medium-speed turf');
}
assert.equal(surface(approach,landing(-20,9)),'green','A lower shot carrying sufficient speed can run onto the green');

const [fairway]=geometryPath(uphill.shapes.fairway);
const u=uphill.plan.metresPerUnit;
function middleAt(x){
    const crossings=fairway.flatMap(([ax,az],i)=>{
        if(!i)return [];
        const [bx,bz]=fairway[i-1];
        return (ax>x)!==(bx>x)?[az+(x-ax)*(bz-az)/(bx-ax)]:[];
    });
    assert.equal(crossings.length,2);
    return {x:x*u,z:(crossings[0]+crossings[1])/2*u};
}
const stations=[790,900,1050,1200,1300,1400,1510,1610,1650].map(middleAt);
const grades=stations.map(p=>height(uphill,p));
assert(stations.every(p=>surface(uphill,p)==='fairway'));
assert(grades[0]<.25&&grades[2]-grades[0]>.45,'17 starts low and climbs to the corner');
assert(grades.at(-1)-grades[2]>.40,'The climb continues through the approach');
assert(grades.every((h,i)=>i===0||h>grades[i-1]-.07),'Small rolls remain, without a late valley');
const green=axis(uphill.pins[0],.39);
for(const [a,f,gx,gz] of [[0,0,.010417,.013712],[-4,-12,.086846,-.031605],[-6,-16,.052065,.032724],[2,10,.042536,-.000224]]){
    const p=green(a,f),g=groundGradient(uphill.ground,p.x,p.z);
    assert.equal(surface(uphill,p),'green');
    assert(Math.hypot(g.x-gx,g.z-gz)<.0005,'The 17th putting contours are unchanged');
}

const fence=geometryPath(uphill.shapes.outOfBounds)[0];
for(const station of [980,1100,1300,1450]){
    const i=fence.findIndex(([x])=>x>=station);
    const [x,z]=fence[i],[px,pz]=fence[i-1],[tx,tz]=fence[i+1],length=Math.hypot(tx-px,tz-pz);
    const at=d=>({x:x*u+(tz-pz)*d/length,z:z*u-(tx-px)*d/length});
    let lastWater=-1,firstDitch=-1;
    for(let i=1;i<=120;i++){
        const point=at(i/10);
        if(surface(uphill,point)==='water'){
            assert(height(uphill,point)<uphill.waterLevelAt(point.x,point.z));
            lastWater=i;
        }
        if(uphill.lieAt(point.x,point.z)?.feature==='drainage-ditch'){firstDitch=i;break;}
    }
    assert(lastWater>0&&firstDitch-lastWater>=36&&firstDitch-lastWater<=39,
        'The boundary creek, twelve-foot strip and little ditch stay intact');
}
const [greenWorld,teeWorld]=[uphill,closing].map((c,i)=>{
    const p=i?c.tees[0]:c.pins[0];
    return makeConnectedView(c).world(p.x,p.z);
});
const dx=teeWorld.x-greenWorld.x,dz=teeWorld.z-greenWorld.z,span=Math.hypot(dx,dz);
const level=height(uphill,uphill.pins[0]);
for(const tee of closing.tees){
    assert.equal(surface(closing,tee),'tee');
    assert(Math.abs(height(closing,tee)-level)<.025,'The adjoining 18 tee pads are on the green elevation');
    const slope=groundGradient(closing.ground,tee.x,tee.z);
    assert(Math.hypot(slope.x,slope.z)<.015,'The tee pads are level, not just their markers');
}
for(const [along,across] of [[18,3],[26,8],[35,8],[46,8],[53,4],[58,1]]){
    const x=greenWorld.x+(dx*along+dz*across)/span;
    const z=greenWorld.z+(dz*along-dx*across)/span;
    assert(worldGround(x,z)>level-.20,'The connecting ground stays high without a depression');
}
const eleventh=createConnectedCourse(11);
assert(height(eleventh,eleventh.tees[0])<.1,'The neighboring rear tee remains low');
console.log('16: continuous climb, firm rollback, and a playable runner. 17/18: valley removed, creek unchanged, and level transition.');
