import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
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
const page=name=>readFileSync(new URL('../daily-challenge/course/'+name+'.html',import.meta.url),'utf8');
const hud=page('play').match(/<div class="view-tools"[^>]*>(.*?)<\/div>/s)[1];
assert.match(hud,/>Flyover</);
assert.doesNotMatch(hud,/Drone View|overview/i);
assert.match(page('index'),/href="\.\/play\.html\?overview=1">Drone View</);
assert.match(page('play'),/id="close-overview"[^>]*>Back to Practice</);
for(const number of [1,10,17]){
    const course=createConnectedCourse(number),view=makeConnectedView(course),overview=view.overview;
    assert.equal(view.layers.length,18);
    assert.deepEqual(overview.landmarks.map(p=>p.label),['1st tee','9th green','16th pond']);
    const features=view.layers.flatMap(({course,transform:{a,b,x,z}})=>[...course.tees,...course.pins].map(p=>{
        const at={x:x+a*p.x-b*p.z,z:z+b*p.x+a*p.z};
        return {...at,y:view.ground(at.x,at.z)};
    }));
    for(const aspect of [320/900,390/780,1,16/9,21/9]){
        const orbit=courseOverviewCamera(overview,aspect),start=orbit(0),end=orbit(1);
        assert.equal(start.northAngle,0,'The orbit starts north-up');
        assert(end.northAngle>35&&end.northAngle<45,'The orbit turns about 40 degrees');
        assert.deepEqual(start.target,end.target,'The orbit keeps the course centered');
        assert.deepEqual(orbit(2),end,'The camera holds after the orbit');
        for(const progress of Array.from({length:13},(_,i)=>i/12)){
            const camera=orbit(progress);
            assert(Math.abs(Math.hypot(...diff(camera.eye,camera.target))-Math.hypot(...diff(start.eye,start.target)))<1e-8,
                'The camera uses a fixed lens and orbit radius');
            for(const p of [...features,...overview.landmarks]){
                assert(project(p,camera,aspect).every(v=>Math.abs(v)<.92),
                    'Every tee, green and landmark fits on screen throughout the movement');
                assert(Math.hypot(p.x-camera.overviewCenter[0],p.z-camera.overviewCenter[1])<camera.overviewRadius,
                    'Tee boxes, pins and landmarks are inside the fully visible circular terrain');
            }
            const {minZ,maxZ,minX,maxX}=overview.bounds,centerX=(minX+maxX)/2,centerZ=(minZ+maxZ)/2;
            const north=project({...overview.local(centerX,centerZ-100),y:0},camera,aspect);
            const center=project({...overview.local(centerX,centerZ),y:0},camera,aspect);
            const bearing=Math.atan2((north[0]-center[0])*aspect,north[1]-center[1])*180/Math.PI;
            assert(Math.abs(camera.northAngle-bearing)<1e-8,'The compass points toward projected map north');
        }
    }
}
console.log('The 13-second orbit keeps all 18 holes in frame and matches the compass to geographic north.');
