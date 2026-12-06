import assert from 'node:assert/strict';
import {advance,groundGradient,strike} from '../daily-challenge/core/physics.mjs';
import {createConnectedCourse,makeConnectedView} from '../daily-challenge/course/connected-view.mjs';

const c=createConnectedCourse(6),view=makeConnectedView(c),k=c.plan.metresPerUnit;
const at=(x,z)=>({x:x*k,z:z*k});
const h=({x,z})=>c.ground(x,z),lie=({x,z})=>c.surface(x,z);
const close=(expected,actual,tolerance=.000003)=>assert(Math.abs(expected-actual)<tolerance,`${actual} differs from ${expected}`);

for(const [cap,original,face,bed,priorBed] of [
    [[1180,334],-.12760737,[1180,340],[1180,370],-.67512460],
    [[1215,346],-.06638809,[1215,350],[1215,367],-.61622050]
]){
    const p=at(...cap),s=at(...face),floor=at(...bed);
    assert.equal(lie(p),'surround');assert.equal(lie(s),'sand');assert.equal(lie(floor),'sand');
    assert(h(p)-original>.24&&h(p)-h(s)>.16,'The grass cap wraps over the green-facing sand face');
    assert(priorBed-h(floor)>.38&&priorBed-h(floor)<.41,'The deep bed is about 0.4 m lower');
    assert(h(p)-h(floor)>1.18);
    close(h(p),view.ground(p.x,p.z));
}
assert.equal(lie(at(1215,385)),'sand');
close(-.08472550,h(at(1215,385)),.002); // the first part of the outer sand entry is unchanged
close(-.06611767,h(at(1215,392)));     // no grass ridge on the outside
close(-.12512340,h(at(1180,385)));
assert(h(at(1108,185))+.44758684>.06,'The existing front-left grass shoulder is rounded');
for(const [x,z,y,material] of [
    [948,318,-2.96472936,'fairway'],[950,355,-2.98422650,'fairway'],[973,320,-3.14024028,'fairway'],
    [1032,280,-3.61,'water'],[1100,280,-3.61,'water'],[1121,285,-.21293135,'surround'],
    [1131,220,-.20849347,'surround'],[975,178,-2.27052740,'bridge']
]){
    const p=at(x,z);
    close(y,h(p));assert.equal(lie(p),material);
    if(material==='water')close(-3.45,c.waterLevelAt(p.x,p.z));
}
for(const [index,top] of [[0,-3.38],[20,-1.48570378],[35,-.21370986],[51,-.21026164],[69,-3.38]])close(top,c.wall[index].top);
for(const [x,z,y,gx,gz] of [[1200,245,-.10418068,.01741065,.01741635],[1260,244,.00045480,.00132252,-.00466703]]){
    const p=at(x,z),slope=groundGradient(c.ground,p.x,p.z);
    assert.equal(lie(p),'green');close(y,h(p));close(gx,slope.x);close(gz,slope.z);
}

const calm={pin:null,greenSpeed:1,firmness:1,wetness:0,wind:{x:0,z:0}};
function shot(club,start,target,power){
    const a=at(...start),b=at(...target),heading=Math.atan2(b.z-a.z,b.x-a.x);
    const ball=strike(a,c.ground,club,power,heading,lie(a));
    for(let i=0;i<8000&&['air','roll','drop'].includes(ball.mode);i++)advance(ball,c,calm);
    assert(['water','rest'].includes(ball.mode));
    return lie(ball);
}
for(const [start,target,low,good] of [
    [[1180,367],[1194,251],.25,.40],
    [[1215,365],[1215,240],.17,.34]
]){
    assert.equal(shot('LW',start,target,low),'sand');
    assert.equal(shot('LW',start,target,good),'green');
}
assert.equal(shot('LW',[1070,186],[1170,193],.29),'green');
assert.equal(shot('LW',[948,318],[1184,270],.55),'water');
assert.equal(shot('LW',[948,318],[1184,270],.75),'green');
console.log('Hole 6: deeper sand, one green-facing grass lip, original outer entry, playable escapes, shared dry landing and unchanged pond crossing.');
