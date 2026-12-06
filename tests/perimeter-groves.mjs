import assert from 'node:assert/strict';
import {createConnectedCourse,makeConnectedView} from '../daily-challenge/course/connected-view.mjs';
import {createConnectedCourse as previous,makeConnectedView as previousView} from '../daily-challenge/course/releases/0.3.0-5d7d67b182/course/connected-view.mjs';

const preview=createConnectedCourse(1),aerial=makeConnectedView(preview);
const groves=aerial.backdropTrees.filter(t=>t.grove);
const counts=Object.fromEntries(['upper-band','lower-grove'].map(name=>[name,groves.filter(t=>t.grove===name).length]));
assert(counts['upper-band']>=25&&counts['lower-grove']>=22,'Both marked gaps show up in Drone View');
assert(new Set(groves.map(t=>t.profile)).size>=5,'The woodland has varied canopy shapes');
const worldKeys=(view,trees)=>trees.map(tree=>{
    const {x,z}=view.world(tree.x,tree.z);
    return [Math.round(x*1000),Math.round(z*1000),tree.profile,tree.height].join(':');
});
const allGroves=worldKeys(aerial,groves);

for(let n=1;n<=18;n++){
    const course=createConnectedCourse(n),view=makeConnectedView(course),old=previous(n),oldView=previousView(old);
    assert.deepEqual(course.boundaryStakes,old.boundaryStakes,'No boundaries moved');
    assert.deepEqual(course.obstacles,old.obstacles,'The new trees do not participate in shot physics');
    assert.deepEqual(view.backdropTrees.filter(t=>!t.grove),oldView.backdropTrees,'The existing scenery stays in place');
    const trees=view.backdropTrees.filter(t=>t.grove);
    assert.deepEqual(worldKeys(view,trees),allGroves,'The same trees are visible in every hole frame');
    for(const tree of trees){
        assert(tree.backdrop&&course.isOutOfBounds(tree.x,tree.z),'The new trees are outside the property');
        assert.equal(course.surface(tree.x,tree.z),'rough');
    }
    for(const tee of course.tees){
        const aim=course.aimTarget(tee),len=Math.hypot(aim.x-tee.x,aim.z-tee.z);
        const c=(aim.x-tee.x)/len,s=(aim.z-tee.z)/len;
        for(const tree of trees){
            const dx=tree.x-tee.x,dz=tree.z-tee.z,along=dx*c+dz*s;
            if(along>0&&along<len)assert(Math.abs(dz*c-dx*s)>18,'The new canopies stay clear of tee aiming lanes');
        }
    }
}
console.log('Both groves appear in the aerial and playing views without changing stakes, existing scenery, or playable shot corridors.');
