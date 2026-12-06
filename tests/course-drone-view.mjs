import assert from 'node:assert/strict';
import {createConnectedCourse,makeConnectedView} from '../daily-challenge/course/connected-view.mjs';
import {courseOverviewCamera,overviewDuration} from '../daily-challenge/course/course-overview.mjs';

const diff=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>a.map(v=>v/Math.hypot(...a));
const cameraBasis=camera=>{
    const forward=unit(diff(camera.target,camera.eye)),right=unit(cross(forward,[0,1,0]));
    return {forward,right,up:cross(right,forward)};
};
function project(point,camera,aspect){
    const {forward,right,up}=cameraBasis(camera),ray=diff([point.x,point.y,point.z],camera.eye),depth=dot(ray,forward);
    assert(depth>0&&depth<camera.overviewFar,'The point is inside the overview depth range');
    return [1.72*dot(ray,right)/depth/aspect,1.72*dot(ray,up)/depth];
}
assert(overviewDuration>=12000&&overviewDuration<=15000);
for(const number of [1,10,17]){
    const course=createConnectedCourse(number),view=makeConnectedView(course),overview=view.overview;
    assert.equal(view.layers.length,18);
    assert.deepEqual(overview.landmarks.map(p=>p.label),['1st tee','9th green','16th pond']);
    const features=view.layers.flatMap(({course,transform:{a,b,x,z}})=>[...course.tees,...course.pins].map(p=>{
        const at={x:x+a*p.x-b*p.z,z:z+b*p.x+a*p.z};
        return {...at,y:view.ground(at.x,at.z)};
    }));
    for(const aspect of [320/900,390/780,1,16/9,21/9]){
        const start=courseOverviewCamera(overview,aspect,0),end=courseOverviewCamera(overview,aspect,1);
        const initial=cameraBasis(start),final=cameraBasis(end);
        assert(Math.hypot(...diff(initial.forward,final.forward))<1e-10,'The drone never turns');
        assert(Math.hypot(...diff(end.target,start.target))*overview.scale>50,'The camera glides across the map');
        assert.deepEqual(courseOverviewCamera(overview,aspect,2),end,'The camera holds after the glide');
        for(const progress of [0,.25,.5,.75,1]){
            const camera=courseOverviewCamera(overview,aspect,progress);
            for(const p of [...features,...overview.landmarks]){
                assert(project(p,camera,aspect).every(v=>Math.abs(v)<.92),
                    'Every tee, green and landmark fits on screen throughout the movement');
            }
            const {minZ,maxZ,minX,maxX}=overview.bounds,centerX=(minX+maxX)/2;
            const north=project({...overview.local(centerX,minZ),y:0},camera,aspect);
            const south=project({...overview.local(centerX,maxZ),y:0},camera,aspect);
            assert(north[1]>south[1]&&Math.abs(north[0]-south[0])<.16,'North stays up');
        }
    }
}
console.log('The 13-second north-up glide keeps all 18 holes and landmarks in frame from any hole or viewport.');
