import assert from 'node:assert/strict';
import {advance,groundGradient,newBall,strike} from '../daily-challenge/core/physics.mjs';
import {createConnectedCourse,makeConnectedView} from '../daily-challenge/course/connected-view.mjs';

const c=createConnectedCourse(7),view=makeConnectedView(c),k=c.plan.metresPerUnit;
const at=(x,z)=>({x:x*k,z:z*k});
const height=(x,z)=>c.ground(x*k,z*k),surface=(x,z)=>c.surface(x*k,z*k);
const close=(actual,expected,tolerance=.00001)=>assert(Math.abs(actual-expected)<tolerance,`${actual} differs from ${expected}`);

const sandSamples=[
    {bed:[1090,346],previous:-1.4048,extra:0,lip:[1142,315],lowLip:-.4206318,rise:.27},
    {bed:[1736,279],previous:-.8295,extra:.25,lip:[1778.75,244.1],lowLip:.2258323,rise:.085},
    {bed:[1778,300],previous:-.8643,extra:.29,lip:[1793,252],lowLip:.2357466,rise:.085}
];
for(const {bed,previous,extra,lip,lowLip,rise} of sandSamples){
    assert.equal(surface(...bed),'sand');
    close(height(...bed),previous-extra,.0001);
    assert.notEqual(surface(...lip),'sand');
    assert(height(...lip)-lowLip>rise,'The extra grass crest faces the green');
    close(view.ground(...Object.values(at(...lip))),height(...lip));
}
close(height(1045,351),-.6293297058,.001); // low, tee-side entrance to the fairway bunker
assert.equal(surface(1776,271),'rough','The two greenside bunkers retain a separate grass rib');
assert.equal(surface(1756,273),'sand');
assert.equal(surface(1785,286),'sand');
assert(height(1776,271)-Math.max(height(1756,273),height(1785,286))>.85);

for(const [x,z,prior] of [[1018,278,-.1757],[1108,272,-.1511],[1392,251,-.0487],[1512,273,-.1865],[1655,264,-.1252],
    [1880,223,.5069],[1847,284,.1174]]){
    assert(height(x,z)-prior>.085,'A localized roll follows each hatching group');
}
for(const [x,z,prior] of [[1630,218,.1570],[1690,229,.0963],[1707,216,.2219]]){
    assert.equal(surface(x,z),'fairway');
    close(height(x,z),prior,.00006);
}
for(const [x,z,h,gx,gz] of [
    [1807,222,.3555364013,.013785003,-.000577622],
    [1760,203,.2366416620,.021741253,-.021329618],
    [1850,229,.4901877664,.018343749,-.007884336]
]){
    const p=at(x,z),slope=groundGradient(c.ground,p.x,p.z);
    assert.equal(surface(x,z),'green');
    close(height(x,z),h);close(slope.x,gx);close(slope.z,gz);
}
close(height(1789,157),-.1462378839); // left collection shelf
assert(Math.abs(height(1789,158)-height(1789,156))<.005);

const settings={pin:null,greenSpeed:1.18,firmness:1,wetness:0,wind:{x:0,z:0}};
function settle(ball){
    for(let i=0;i<7500&&['air','roll','drop'].includes(ball.mode);i++)advance(ball,c,settings);
    assert.equal(ball.mode,'rest');
    assert(!c.isOutOfBounds(ball.x,ball.z));
    return c.surface(ball.x,ball.z);
}
function play(start,target,club,power){
    const p=at(...start),q=at(...target),heading=Math.atan2(q.z-p.z,q.x-p.x);
    return settle(strike(p,c.ground,club,power,heading,c.surface(p.x,p.z)));
}
for(const {bed} of sandSamples.slice(1)){
    assert.equal(play(bed,[1807,222],'LW',.50),'sand','A weak splash cannot clear the deeper lip');
    assert.equal(play(bed,[1807,222],'LW',.60),'green','A well-played lob still clears it');
}
assert.equal(play(sandSamples[0].bed,[1260,250],'PW',.75),'fairway');
assert.equal(play([1728,180],[1807,222],'LW',.43),'green','Short left still offers a playable chip');
const roller=newBall(at(1790,182),c.ground);
Object.assign(roller,{mode:'roll',vx:0,vz:-1.9,lift:0,spin:0,roll:1,putted:true});
assert.equal(settle(roller),'fairway');
assert(roller.z/k>150&&roller.z/k<164,'A left miss collects on the existing shelf');
console.log('Hole 7: separate greenside bunkers at extra depth, green-facing grass lips, playable escapes, approach hatches and unchanged green and left shelf.');
