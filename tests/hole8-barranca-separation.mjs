import assert from 'node:assert/strict';
import {containsPoint,geometryPath} from '../daily-challenge/core/geometry.mjs';
import {advance,clamp,groundGradient,strike} from '../daily-challenge/core/physics.mjs';
import {createConnectedCourse,makeConnectedView} from '../daily-challenge/course/connected-view.mjs';

const two=createConnectedCourse(2),eight=createConnectedCourse(8);
const view=makeConnectedView(eight),t=view.layers.find(l=>l.course.number===2).transform;
const k=two.plan.metresPerUnit,g=two.greenAnchor,yd=.9144;
const at=(f,a)=>({x:g.x+yd*f,z:g.z+yd*a});
const inEight=({x,z})=>({x:t.x+t.a*x-t.b*z,z:t.z+t.b*x+t.a*z});
const sand=geometryPath(two.shapes.sand)[1];
const ditch=geometryPath(two.landforms.find(landform=>landform.id==='barranca').shape)[0];
const segments=ring=>ring.slice(1).map((p,i)=>[ring[i],p]).filter(([a,b])=>a[0]!==b[0]||a[1]!==b[1]);
const cross=([x,z],[a,b],[c,d])=>(a-x)*(d-z)-(b-z)*(c-x);
function distance([x,z],[a,b],[c,d]){
    const dx=c-a,dz=d-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1);
    return Math.hypot(x-a-t*dx,z-b-t*dz)*k;
}
let gap=Infinity;
for(const [a,b] of segments(sand))for(const [p,q] of segments(ditch)){
    assert(!(cross(a,b,p)*cross(a,b,q)<0&&cross(p,q,a)*cross(p,q,b)<0),
        'The authored outlines must not cross');
    gap=Math.min(gap,distance(a,p,q),distance(b,p,q),distance(p,a,b),distance(q,a,b));
}
assert(gap>1.05&&gap<1.5,`The two outlines leave a narrow grass margin, minimum gap ${gap} m`);
assert(!containsPoint([ditch],...sand[0])&&!containsPoint([sand],...ditch[0]));

function check(point,material,feature,height){
    const q=inEight(point);
    for(const [course,p] of [[two,point],[eight,q]]){
        assert.equal(course.terrainSurface(p.x,p.z),material);
        assert.equal(course.surface(p.x,p.z),material);
        assert.equal(course.lieAt(p.x,p.z)?.feature,feature);
        assert(Math.abs(course.ground(p.x,p.z)-height)<.00001);
    }
    assert(Math.abs(view.ground(q.x,q.z)-height)<.00001);
}
// Includes pre-existing sand overlap and the patch the last release added.
for(const [f,a,type,height] of [[-22.3,24.65,'fairway',-1.207425374],[-20.95,24.9,'fairway',-.73384112],
    [-21.25,29.2,'fairway',-1.41242749],[-18.7,29.25,'fairway',-.562285254],[-16.9,30.4,'rough',-.0673639314]]){
    check(at(f,a),type,'barranca',height);
}
for(const [f,a,h] of [[-17.45,25,.120729505],[-16.4,28,.064878244],[-15.6,30,.026932111]]){
    check(at(f,a),'rough',undefined,h);
}

// Follow the ditch-facing apron at several points along the aerial strip.
const survey=([x,z])=>[(x*k-g.x)/yd,(z*k-g.z)/yd];
function intersections(ring,across){
    return segments(ring).flatMap(([a,b])=>{
        const [x,z]=survey(a),[tx,tz]=survey(b);
        return (z>across)===(tz>across)?[]:[x+(tx-x)*(across-z)/(tz-z)];
    }).sort((a,b)=>a-b);
}
for(const across of [12,16,20,25,28,29,30,31,31.2]){
    const start=intersections(ditch,across).at(-1),end=intersections(sand,across)[0];
    const band=[.15,.35,.55,.75,.90].map(t=>at(start+t*(end-start),across));
    const heights=band.map(({x,z})=>two.ground(x,z));
    assert(Math.max(...heights)-Math.min(...heights)<.04, 'The ordinary rough is almost level across the strip');
    for(const p of band){
        const q=inEight(p);
        assert.equal(two.surface(p.x,p.z),'rough');
        assert.equal(eight.surface(q.x,q.z),'rough');
        assert.equal(two.lieAt(p.x,p.z),null);
        assert.equal(eight.lieAt(q.x,q.z),null);
        const grade=groundGradient(two.ground,p.x,p.z);
        assert(Math.hypot(grade.x,grade.z)<.065,'No raised lip across the playable part of the strip');
    }
}

const settings={pin:null,greenSpeed:1.18,firmness:1,wetness:0,wind:{x:0,z:0}};
for(const [course,project] of [[two,p=>p],[eight,inEight]]){
    const from=project(at(-21.25,29.2)),target=project(at(-8,3));
    const lie=course.surface(from.x,from.z),profile=course.lieAt(from.x,from.z);
    const ball=strike(from,course.ground,'LW',.54,Math.atan2(target.z-from.z,target.x-from.x),lie,profile);
    for(let i=0;i<8000&&['air','roll','drop'].includes(ball.mode);i++)advance(ball,course,settings);
    assert.equal(ball.mode,'rest');
    assert.equal(course.surface(ball.x,ball.z),'green','The restored barranca recovery plays from both holes');
}
console.log('Holes 2/8: shared bunker and barranca have separate geometry, a continuous grass strip, matching lies and playable recoveries.');
