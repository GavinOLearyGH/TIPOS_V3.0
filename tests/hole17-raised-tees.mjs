import assert from 'node:assert/strict';
import {createConnectedCourse,makeConnectedView,worldGround} from '../daily-challenge/course/connected-view.mjs';
import {createConnectedCourse as previous,makeConnectedView as previousView} from '../daily-challenge/course/releases/0.3.0-6575d012eb/course/connected-view.mjs';
import {containsPoint,geometryPath} from '../daily-challenge/core/geometry.mjs';
import {groundGradient,newBall} from '../daily-challenge/core/physics.mjs';
import {shotCamera} from '../daily-challenge/core/controls.mjs';

const [sixteen,hole]=[16,17].map(createConnectedCourse),view=makeConnectedView(hole),old=previous(17);
const u=hole.plan.metresPerUnit,point=(x,z)=>({x:x*u,z:z*u});
const h=({x,z})=>hole.ground(x,z);
const {a,b,x:tx,z:tz}=makeConnectedView(sixteen).layers.find(layer=>layer.course.number===17).transform;

for(const tee of hole.tees){
    const aim=hole.aimTarget(tee),angle=Math.atan2(aim.z-tee.z,aim.x-tee.x);
    const along=d=>({x:tee.x+d*Math.cos(angle),z:tee.z+d*Math.sin(angle)});
    assert.equal(hole.surface(tee.x,tee.z),'tee');
    assert(!hole.isOutOfBounds(tee.x,tee.z));
    for(const d of [-1,0,1]){
        const {x,z}=along(d),g=groundGradient(hole.ground,x,z);
        assert(Math.hypot(g.x,g.z)<.015,'The tee top is level');
    }
    const first=Array.from({length:170},(_,i)=>i+30).find(d=>{
        const {x,z}=along(d);
        return hole.surface(x,z)==='fairway';
    });
    assert(first,'The tee has a clear route onto the fairway');
    const heights=Array.from({length:first},(_,d)=>h(along(d)));
    assert(heights.every((n,i)=>i===0||Math.abs(n-heights[i-1])<.15),'The fairway approach has no step');
    assert(h(tee)-h(along(first+8))>1.30,'Tee looks down onto the opening fairway');
    assert(h(along(first+40))-h(along(first+8))>.18,'Fairway climbs again farther out');
    const {eye:[cx,cy,cz]}=shotCamera(newBall(tee,hole.ground),hole.ground,angle,false,false);
    const p=along(first+8);
    for(let t=.02;t<.995;t+=.005){
        assert(cy+(h(p)+.025-cy)*t>hole.ground(cx+(p.x-cx)*t,cz+(p.z-cz)*t),
            'The opening fairway is visible from the actual tee camera');
    }
    const world=view.world(tee.x,tee.z);
    assert(Math.abs(worldGround(world.x,world.z)-sixteen.ground(tx+a*tee.x-b*tee.z,tz+b*tee.x+a*tee.z))<1e-9,
        'Both holes share the same terrain');
}

// The walk skirts 16's bunkers through the rough and climbs to the rear pad.
let last;
for(let i=0;i<=18;i++){
    const p=point(220-i*1.3,462+i*4),height=h(p);
    assert(['rough','tee'].includes(hole.surface(p.x,p.z))&&!hole.isOutOfBounds(p.x,p.z));
    if(last!==undefined)assert(height>=last-.008&&height<last+.16,'The walk climbs gently without a hole or a shelf');
    last=height;
}
assert(last>2.35);
const oldSixteen=previous(16),u16=sixteen.plan.metresPerUnit;
for(const kind of ['water','green','surround','sand','fairway','tee']){
    const rings=geometryPath(sixteen.shapes[kind]);
    for(const ring of rings){
        const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
        for(let x=Math.min(...xs);x<=Math.max(...xs);x+=13)for(let z=Math.min(...zs);z<=Math.max(...zs);z+=13)
            if(containsPoint([ring],x,z))assert.equal(sixteen.ground(x*u16,z*u16),oldSixteen.ground(x*u16,z*u16),`16's ${kind} grade is unchanged`);
    }
}
assert.deepEqual(hole.boundaryStakes,old.boundaryStakes.slice(0,hole.boundaryStakes.length),
    'The remaining shared perimeter stakes are unchanged');
assert.equal(hole.shapes.outOfBounds,old.shapes.outOfBounds);
assert.equal(hole.shapes.water,old.shapes.water);
assert.deepEqual(hole.obstacles.map(p=>[p.center.x,p.center.z,p.radii]),old.obstacles.map(p=>[p.center.x,p.center.z,p.radii]),
    'New trees are scenery only');
const oldTrees=previousView(old).backdropTrees;
const added=view.backdropTrees.filter(t=>!oldTrees.some(p=>p.x===t.x&&p.z===t.z));
assert(added.length>=30,'Additional woodland fills the right boundary and gaps around the property');
assert(added.every(t=>t.backdrop&&hole.isOutOfBounds(t.x,t.z)&&hole.surface(t.x,t.z)==='rough'));
assert(added.filter(t=>t.x/u>120&&t.x/u<1050&&t.z/u>600&&t.z/u<805).length>=15,
    'Most of the nearby screen comes from beyond the stakes on the right');
console.log('All four 17th tees see the uphill fairway below, the walk from 16 climbs gently, and the new woodland stays outside play.');
