import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createVisuals} from '../daily-challenge/core/visuals.mjs';
import {cupRadius} from '../daily-challenge/core/physics.mjs';

let vertexData,opacity=1,depth=true,blending=false;
const calls=[];
const gl={ARRAY_BUFFER:0,DYNAMIC_DRAW:0,BLEND:7,bindBuffer(){},
    enable(){blending=true;},disable(){blending=false;},depthMask(value){depth=value;},
    uniform1f(_loc,value){opacity=value;},bufferData(_target,value){vertexData=value;}
};
const {drawFrame,pennant}=createVisuals({gl,uniform:{opacity:0},mobile:()=>({}),
    draw(buffer){const start=buffer.first??0;calls.push({vertices:Array.from(vertexData.slice(start*6,(start+buffer.count)*6)),
        opacity,depth,blending});},buffer(){},ground:()=>0,surface:()=> 'green'});
const pin={x:0,z:0},ball={mode:'holed'};
function frame(options={}){
    calls.length=0;
    drawFrame({pin,ball,...options});
    return [...calls];
}
const ordinary=frame(),putting=frame({puttingView:true});
assert.equal(ordinary.length,1);
assert.equal(putting.length,6);
const cupVertexCount=2*24*3*6;
assert.deepEqual(ordinary[0].vertices.slice(0,cupVertexCount),putting[0].vertices.slice(0,cupVertexCount),'Both cup meshes are identical.');
const chroma=putting.slice(1).map(call=>call.opacity);
assert.ok(chroma.every((alpha,i)=>alpha>0&&alpha<1&&(!i||alpha>chroma[i-1])));
assert.ok(putting.slice(1).every(call=>call.blending&&!call.depth));
const heights=putting.slice(1).flatMap(call=>call.vertices.filter((_,i)=>i%6===1));
assert.equal(Math.min(...heights),0);
assert.ok(Math.abs(Math.max(...heights)-.3048)<1e-6);
assert.equal(depth,true);assert.equal(blending,false);assert.equal(opacity,1);
const greenRead=frame({readOpacity:1});
assert.equal(greenRead.length,1,'A tee/flyover green read does not fade the pole by itself.');
const redAndCream=[];
pennant(redAndCream,0,0,0,[1,0,0]);
const positions=redAndCream.filter((_,i)=>i%6<3);
assert.equal(Math.max(...positions.filter((_,i)=>i%3===0)),.75);
assert.equal(Math.max(...positions.filter((_,i)=>i%3===1)),1.94);
assert.ok(redAndCream.some((value,i)=>i%6===4&&value===.94));
assert.ok(redAndCream.some((value,i)=>i%6===4&&value===.22));
const wicker=frame({pin:{...pin,marker:'wicker'},puttingView:true});
assert.equal(wicker.length,6,'The wicker pole may fade, but its original basket stays.');
assert.ok(wicker[0].vertices.length>putting[0].vertices.length);
assert.equal(cupRadius,.054);
const release=JSON.parse(await readFile(new URL('../daily-challenge/course/release.json',import.meta.url)));
for(const module of ['physics','round','competition','course']){
    const source=await readFile(new URL('../daily-challenge/core/'+module+'.mjs',import.meta.url));
    const asset=await readFile(new URL('../daily-challenge/course/releases/'+release.buildId+'/core/'+module+'.mjs',import.meta.url));
    assert.deepEqual(asset,source);
}
console.log('Flag colors, unchanged flag silhouette and cup meshes, one-foot fade, wicker and renderer state passed.');
