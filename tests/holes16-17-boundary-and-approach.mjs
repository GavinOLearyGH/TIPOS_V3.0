import assert from 'node:assert/strict';
import {createConnectedCourse,makeConnectedView} from '../daily-challenge/course/connected-view.mjs';
import {geometryPath,containsPoint} from '../daily-challenge/core/geometry.mjs';
import {shotCamera} from '../daily-challenge/core/controls.mjs';
import {advance,newBall} from '../daily-challenge/core/physics.mjs';
import {createRound} from '../daily-challenge/core/round.mjs';

const [front,outer,inner]=[10,16,17].map(createConnectedCourse);
const point=(course,x,z)=>({x:x*course.plan.metresPerUnit,z:z*course.plan.metresPerUnit});
const lie=(course,p)=>course.surface(p.x,p.z);
const ob=(course,p)=>course.isOutOfBounds(p.x,p.z);
const h=(course,p)=>course.ground(p.x,p.z);

function testFootprint(course,kind){
    const shape=geometryPath(course.shapes[kind]),points=shape.flat();
    const inside=p=>containsPoint(shape,p.x/course.plan.metresPerUnit,p.z/course.plan.metresPerUnit);
    for(const stake of course.boundaryStakes)assert(!inside(stake),`No perimeter stakes on ${course.number}'s ${kind}`);
    const xs=points.map(([x])=>point(course,x,0).x),zs=points.map(([,z])=>point(course,0,z).z);
    for(let x=Math.min(...xs);x<=Math.max(...xs);x+=.65)for(let z=Math.min(...zs);z<=Math.max(...zs);z+=.65){
        if(inside({x,z}))assert(!course.isOutOfBounds(x,z),`Keep the full ${kind} in play on ${course.number}`);
    }
}
for(const kind of ['green','surround','sand','water'])testFootprint(outer,kind);
testFootprint(inner,'tee');
for(const kind of ['green','fairway','surround','sand'])testFootprint(front,kind);
assert(outer.pins.every(p=>!ob(outer,p)),'All 16 placements, including the back-right pin, are in play');

// The painted stakes and rules follow the same surveyed lines, including
// farther down the 17th where the creek begins.
function edgeTest(course,from,to){
    const edge=geometryPath(course.boundaryEdge)[0];
    const u=course.plan.metresPerUnit;
    for(let i=2;i<edge.length-1;i+=5){
        const [x,z]=edge[i],[px,pz]=edge[i-1],[nx,nz]=edge[i+1];
        if(x<from||x>to)continue;
        const length=Math.hypot(nx-px,nz-pz);
        const p=d=>({x:x*u+d*(nz-pz)/length,z:z*u-d*(nx-px)/length});
        assert(!ob(course,p(.20))&&ob(course,p(-.20)),'The rule follows the actual edge');
        assert(Math.min(...course.boundaryStakes.map(q=>Math.hypot(q.x-x*u,q.z-z*u)))<(course.number===16?4:10),
            'The edge is marked by the visible stakes');
    }
}
edgeTest(outer,750,1900);
edgeTest(inner,150,1540);

// A view from 17 uses the same exterior posts as 16, with no local fence
// crossing 10. A ball on 10's approach remains in play on both holes.
const outerView=makeConnectedView(outer),innerView=makeConnectedView(inner);
assert.equal(inner.boundaryStakes.length,outer.boundaryStakes.length);
for(const [i,stake] of inner.boundaryStakes.entries()){
    const a=innerView.world(stake.x,stake.z),b=outerView.world(outer.boundaryStakes[i].x,outer.boundaryStakes[i].z);
    assert(Math.hypot(a.x-b.x,a.z-b.z)<.001,'17 only draws the shared exterior stakes');
}
const tenth=innerView.layers.find(layer=>layer.course.number===10).transform;
const fromTen=({x,z})=>({x:tenth.x+tenth.a*x-tenth.b*z,z:tenth.z+tenth.b*x+tenth.a*z});
const tenFairway=geometryPath(front.shapes.fairway);
const u10=front.plan.metresPerUnit,det=tenth.a**2+tenth.b**2;
for(const stake of inner.boundaryStakes){
    const x=stake.x-tenth.x,z=stake.z-tenth.z;
    const px=(x*tenth.a+z*tenth.b)/det/u10,pz=(z*tenth.a-x*tenth.b)/det/u10;
    assert(!containsPoint(tenFairway,px,pz),'No stakes on 10 fairway in the 17 flyover');
}
for(const [x,z] of [[1490,523],[1525,513],[1570,505]]){
    const p=point(front,x,z),q=fromTen(p);
    assert.equal(lie(front,p),'fairway');
    assert.equal(lie(inner,q),'fairway');
    assert(!ob(front,p)&&!ob(inner,q),'A miss from 17 onto 10 fairway stays in play');
    const ball=newBall(q,inner.ground);
    Object.assign(ball,{vx:.5,mode:'roll'});
    for(let i=0;i<100&&ball.mode==='roll';i++)advance(ball,inner,{pin:null,wind:{x:0,z:0}});
    assert.notEqual(ball.mode,'out','The shot engine does not assess an out-of-bounds penalty');
}

const rawlins=inner.tees.find(tee=>tee.id==='rawlins'),aim=inner.aimTarget(rawlins);
const heading=Math.atan2(aim.z-rawlins.z,aim.x-rawlins.x);
const trees=inner.scenery.trees.filter(tree=>tree.boundaryTree);
assert.equal(trees.length,5);
const fence=geometryPath(inner.boundaryEdge)[0].map(([x,z])=>point(inner,x,z));
function fenceDistance(q){
    return Math.min(...fence.slice(1).map((b,i)=>{
        const a=fence[i],dx=b.x-a.x,dz=b.z-a.z;
        const t=Math.min(1,Math.max(0,((q.x-a.x)*dx+(q.z-a.z)*dz)/(dx*dx+dz*dz)));
        return Math.hypot(q.x-a.x-t*dx,q.z-a.z-t*dz);
    }));
}
for(const tree of trees){
    assert(ob(inner,tree)&&fenceDistance(tree)<.75,'The right row belongs on the fence line');
    assert((tree.z-rawlins.z)*Math.cos(heading)-(tree.x-rawlins.x)*Math.sin(heading)>14,
        'Trunks clear the Rawlins launch corridor');
}
for(const offset of [-2,0,2]){
    const round=createRound(inner,{tee:'rawlins'});
    assert(round.hit('Driver',1,heading+offset*Math.PI/180));
    for(let i=0;i<8000&&['air','roll'].includes(round.state.ball.mode);i++)round.step();
    assert.equal(round.state.history.length,1);
    assert.equal(round.state.penalties,0);
    assert(!round.state.ball.obstacle,'A playable Rawlins drive clears the trees');
}

const pin=inner.pins[0],c=Math.cos(.39),s=Math.sin(.39);
const approach=(a,f)=>({x:pin.x+(f*c-a*s)*.9144,z:pin.z+(f*s+a*c)*.9144});
const short=approach(-4,-33);
const {eye:[cx,cy,cz]}=shotCamera(newBall(short,inner.ground),inner.ground,
    Math.atan2(pin.z-short.z,pin.x-short.x),false,false);
function visible(p){
    const top=h(inner,p)+.02;
    for(let t=.015;t<.998;t+=.004)
        if(cy+t*(top-cy)<inner.ground(cx+t*(p.x-cx),cz+t*(p.z-cz)))return false;
    return true;
}
for(const a of [-17,9]){
    const sand=[-11.4,-10.6,-9.8,-9].map(f=>approach(a,f));
    assert(sand.every(p=>lie(inner,p)==='sand'&&visible(p)),'The approach sees both broad sand faces');
    assert(Math.max(...sand.map(p=>h(inner,p)))-Math.min(...sand.map(p=>h(inner,p)))<.10);
    const lip=approach(a,-5.05),frontLip=approach(a,-18);
    assert.equal(lie(inner,lip),'rough');
    assert(h(inner,lip)>h(inner,frontLip)+.6,'A rounded rear grass lip frames each bunker');
}
for(let f=-39;f<-13;f+=.5)assert(['fairway','surround','green'].includes(lie(inner,approach(-4,f))),
    'The uphill entrance remains open between the bunkers');

const outlets=inner.scenery.culverts;
assert.equal(outlets.length,2);
for(const outlet of outlets){
    assert(!ob(inner,outlet)&&inner.lieAt(outlet.x,outlet.z)?.feature==='drainage-ditch');
    assert.equal(inner.waterLevelAt(outlet.x,outlet.z),-Infinity,'Culverts do not turn the grass ditch into a penalty area');
    const mouth={x:outlet.x+Math.cos(outlet.heading)*.65,z:outlet.z+Math.sin(outlet.heading)*.65};
    assert.equal(inner.lieAt(mouth.x,mouth.z)?.feature,'drainage-ditch');
    assert(h(inner,outlet)<h(inner,{x:outlet.x-2*Math.cos(outlet.heading),z:outlet.z-2*Math.sin(outlet.heading)})-.25);
    const w=makeConnectedView(inner).world(outlet.x,outlet.z);
    assert(makeConnectedView(outer).scenery.culverts.some(other=>{
        const q=makeConnectedView(outer).world(other.x,other.z);
        return Math.hypot(q.x-w.x,q.z-w.z)<.001;
    }),'The same drain mouth appears in the connected views');
}
console.log('Shared 16/17 limits, no false OB on 10, clear Rawlins drives, exposed 17 bunker faces, and shallow ditch outlets passed.');
