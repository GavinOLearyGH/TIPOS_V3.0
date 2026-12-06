import assert from 'node:assert/strict';
import {makeAtlas} from '../daily-challenge/core/renderer.mjs';
import {createConnectedCourse,makeConnectedView} from '../daily-challenge/course/connected-view.mjs';

const two=createConnectedCourse(2);
const feature=two.landforms.find(landform=>landform.id==='barranca');
assert(feature.sharedLieTexture);
const colors=new Set(feature.lies.profiles.map(profile=>profile.color));
const rects=[];
globalThis.Path2D=class {};
globalThis.document={createElement:()=>({getContext:()=>({
    fillStyle:'',
    save(){},restore(){},scale(){},translate(){},transform(){},fill(){},clip(){},stroke(){},
    fillRect(x,z,width,depth){
        if(colors.has(this.fillStyle))rects.push([x,z,width,depth,this.fillStyle]);
    }
})})};
function cells(number){
    const course=createConnectedCourse(number),view=makeConnectedView(course);
    rects.length=0;
    makeAtlas(course,{...view,scenery:{trees:[]}});
    return rects.slice();
}
const fromTwo=cells(2),fromEight=cells(8);
assert.deepEqual(fromEight,fromTwo,'Both atlas views draw the same fixed cells in the owner’s coordinates');
assert(fromEight.length>100);
assert.deepEqual(new Set(fromEight.map(cell=>cell[4])),colors,'All three original lie colors are visible on Hole 8');
const step=feature.lies.cellSize/two.plan.metresPerUnit;
for(const [x,z,, ,color] of fromEight){
    const profile=two.lieAt((x+step/2)*two.plan.metresPerUnit,(z+step/2)*two.plan.metresPerUnit);
    assert.equal(profile.feature,'barranca');
    assert.equal(profile.color,color,'The visual patch uses the actual lie at its center');
}
console.log('Hole 2 and 8 draw the same smooth, heavy and tight barranca patches.');
