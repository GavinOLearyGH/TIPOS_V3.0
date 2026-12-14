import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createVisuals,puttingTargetOpacity,terrainBlocksCue} from '../daily-challenge/core/visuals.mjs';
import {cupRadius} from '../daily-challenge/core/physics.mjs';

let vertexData,opacity=1,depth=true,blending=false;
const calls=[];
const gl={ARRAY_BUFFER:0,DYNAMIC_DRAW:0,BLEND:7,bindBuffer(){},
    enable(){blending=true;},disable(){blending=false;},depthMask(value){depth=value;},
    uniform1f(_loc,value){opacity=value;},bufferData(_target,value){vertexData=value;}
};
const visualOptions={gl,uniform:{opacity:0},mobile:()=>({}),
    draw(buffer){const start=buffer.first??0;calls.push({vertices:Array.from(vertexData.slice(start*6,(start+buffer.count)*6)),
        opacity,depth,blending});},buffer(){},ground:()=>0,surface:()=> 'green'};
const {drawFrame,pennant}=createVisuals(visualOptions);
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
const flag=[];
pennant(flag,0,0,0,[1,0,0]);
assert.deepEqual(flag.slice(0,18),[0,1.94,0,1,1,.98,0,1.38,0,1,1,.98,.75,1.68,0,1,1,.98]);
const positions=flag.filter((_,i)=>i%6<3);
assert.equal(Math.max(...positions.filter((_,i)=>i%3===0)),.75);
assert.equal(Math.max(...positions.filter((_,i)=>i%3===1)),1.94);
const navy=[27/255,58/255,105/255];
assert.ok(flag.length>18&&flag.slice(18).every((v,i)=>i%6<3||v===navy[i%6-3]));
for(let i=18;i<flag.length;i+=6){
    const [x,y]=flag.slice(i,i+2),u=x/.75;
    assert.ok(u>0&&u<1&&y>=1.38+(1.68-1.38)*u&&y<=1.94+(1.68-1.94)*u);
}
const legacyFlag=[];
createVisuals({...visualOptions,flagBrand:'tip'}).pennant(legacyFlag,0,0,0,[1,0,0]);
assert.deepEqual(legacyFlag.slice(0,18),flag.slice(0,18));
assert.ok(legacyFlag.slice(18).every((v,i)=>i%6<3||v===[.027,.34,.145][i%6-3]));
const holidayOptions={...visualOptions,flagBrand:'tipmas'};
const holidayVisuals=createVisuals(holidayOptions),holidayFlag=[];
holidayVisuals.pennant(holidayFlag,0,0,0,[1,0,0]);
assert.deepEqual(holidayFlag.slice(0,legacyFlag.length),legacyFlag,'TIPmas keeps the exact white cloth and TIP shield.');
const holidayColors=[],creamTrim=[];
for(let i=legacyFlag.length;i<holidayFlag.length;i+=6){
    const [x,y]=holidayFlag.slice(i,i+2),u=x/.75;
    assert.ok(u>0&&u<1&&y>=1.38+(1.68-1.38)*u&&y<=1.94+(1.68-1.94)*u,'Hat stays inside the original flag.');
    const color=holidayFlag.slice(i+3,i+6).join(',');
    holidayColors.push(color);
    if(color==='1,0.95,0.82')creamTrim.push([x,y]);
}
assert.ok(holidayColors.includes('0.69,0.1,0.12')&&holidayColors.includes('1,0.95,0.82'),'TIPmas adds a red hat with cream trim.');
const shieldRight=Math.max(...legacyFlag.filter((_,i)=>i>=18&&i%6===0));
const rightPom=creamTrim.filter(([x])=>x>shieldRight);
assert.ok(rightPom.length>0,'The cream pom extends past the right edge of the shield.');
const leftBrim=creamTrim.filter(([x])=>x<.17);
assert.ok(Math.min(...leftBrim.map(([,y])=>y))>Math.max(...rightPom.map(([,y])=>y)),
    'The brim and cap descend toward the flag tip.');

const cupScreen={x:100,y:140},rim={x:107,y:140};
assert.equal(puttingTargetOpacity(cupScreen,cupScreen,rim,.14),0);
assert.equal(puttingTargetOpacity({x:100,y:130},cupScreen,rim,.02),0);
assert.equal(puttingTargetOpacity({x:125,y:140},cupScreen,rim,.5),1);
const partial=puttingTargetOpacity({x:111,y:140},cupScreen,rim,.14);
assert.ok(partial>0&&partial<1);
const aim={x:0,y:0,z:0,near:true};
assert.deepEqual(frame({puttingView:true,aim,aimOpacity:0}),putting);
const faded=frame({puttingView:true,aim,aimOpacity:partial});
assert.deepEqual(faded.slice(0,6),putting);
assert.ok(faded[6].blending&&!faded[6].depth&&faded[6].opacity===partial);
assert.equal(depth,true);assert.equal(blending,false);assert.equal(opacity,1);
assert.equal(terrainBlocksCue([0,2,0],{x:20,y:1.7,z:0},()=>0),false);
assert.equal(terrainBlocksCue([0,2,0],{x:20,y:1.7,z:0},x=>x>8&&x<12?3:0),true);
const wicker=frame({pin:{...pin,marker:'wicker'},puttingView:true});
assert.equal(wicker.length,6,'The wicker pole may fade, but its original basket stays.');
assert.notDeepEqual(wicker[0].vertices,putting[0].vertices);
assert.deepEqual(wicker.slice(1).map(c=>c.opacity),chroma);
calls.length=0;
holidayVisuals.drawFrame({pin:{...pin,marker:'wicker'},ball,puttingView:true});
assert.deepEqual(calls,wicker,'TIPmas leaves the wicker basket and its pole fade untouched.');

assert.equal(cupRadius,.054);
const release=JSON.parse(await readFile(new URL('../daily-challenge/course/release.json',import.meta.url)));
for(const module of ['physics','round','competition','course']){
    const source=await readFile(new URL('../daily-challenge/core/'+module+'.mjs',import.meta.url));
    const asset=await readFile(new URL('../daily-challenge/course/releases/'+release.buildId+'/core/'+module+'.mjs',import.meta.url));
    assert.deepEqual(asset,source);
}
console.log('Springhaven and TIPmas flags, unchanged cup, pole/marker fades, terrain cue visibility and renderer state passed.');
