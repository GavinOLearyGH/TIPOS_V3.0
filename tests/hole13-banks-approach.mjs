import assert from 'node:assert/strict';
import {shotCamera} from '../daily-challenge/core/controls.mjs';
import {advance, groundGradient, newBall} from '../daily-challenge/core/physics.mjs';
import {createConnectedCourse} from '../daily-challenge/course/connected-view.mjs';

const course=createConnectedCourse(13),pin=course.pins[0];
const c=Math.cos(-.19),s=Math.sin(-.19),yard=.9144;
const at=(a,f)=>({x:pin.x+(f*c-a*s)*yard,z:pin.z+(f*s+a*c)*yard});
const h=({x,z})=>course.ground(x,z),lie=({x,z})=>course.surface(x,z);

assert(Math.abs(h(pin)-1.13)<.003,'The green is raised by 0.56 metres');
for(const [a,f,across,forward] of [[0,0,.00999,.02228],[-2,-12,-.01217,.02172],
    [3,12,.02350,.04492],[7,-16,.00559,.07629],[-6,10,-.05928,.04237]]){
    const p=at(a,f),g=groundGradient(course.ground,p.x,p.z);
    assert.equal(lie(p),'green');
    assert(Math.abs(g.z*c-g.x*s-across)<.001&&Math.abs(g.x*c+g.z*s-forward)<.001,
        'The original putting slopes and directions are preserved');
}

// The low ground, elevated tees, and the view over the front apron all
// survive the local lift. The reverse sightline checks the look-back angle.
function sightline(from,to){
    const heading=Math.atan2(to.z-from.z,to.x-from.x);
    const {eye:[x,y,z]}=shotCamera(newBall(from,course.ground),course.ground,heading,false,false);
    for(let t=.01;t<.999;t+=.002){
        const clear=y+t*(h(to)+.025-y)-course.ground(x+t*(to.x-x),z+t*(to.z-z));
        assert(clear>0,'The target remains visible through the terrain');
    }
}
const tee=course.tees[0],dip={x:tee.x+.6*(pin.x-tee.x),z:tee.z+.6*(pin.z-tee.z)};
assert(h(dip)<h(tee)-.75&&h(dip)<h(at(4,-40))-.19,'Preserve the low slot in the tee and look-back profiles');
for(const [i,original] of [.9,1.4492,.9,.6423].entries()){
    assert(Math.abs(h(course.tees[i])-original)<.014,'The tees are not regraded');
    sightline(course.tees[i],pin);
    sightline(course.tees[i],at(2,-20));
}
sightline(at(4,4),tee);
sightline(at(4,4),at(-7,-23));

for(const a of [2,4,6]){
    const start=at(a,-35);
    assert.equal(lie(start),'fairway');
    assert(h(at(a,-20))>h(start)+.14,'The open pitch now climbs gently from the apron');
    sightline(start,at(3,-20));
    for(let f=-33;f<-21;f+=.5){
        assert.notEqual(lie(at(a,f)),'sand','The right-hand route remains outside the short bunker');
        assert(h(at(a,f+.5))>h(at(a,f))-.024,'No abrupt drop before the green');
    }
    const ball=Object.assign(newBall(at(a,-30),course.ground),{vx:5.5*c,vz:5.5*s,mode:'roll',putted:false});
    for(let i=0;i<2400&&ball.mode==='roll';i++)advance(ball,course,{pin:null,greenSpeed:1});
    assert.equal(ball.mode,'rest');
    assert.equal(lie(ball),'green','A low runner can reach the green right of the short bunker');
}

// Compare cut sand floors with both shoulders. The right greenside bank
// stands out more than the left, but drops smoothly to the putting surface.
for(const [lip,entry,floor,minRise] of [
    [[-7,-22.5],[-7,-37],[[-7,-32],[-7,-30],[-7,-28]],.44],
    [[-10,-7],[-18,-7],[[-14.5,-7],[-14,-7],[-13,-7]],.16],
    [[11,-7],[24,-7],[[15,-7],[17,-7],[19,-7]],.65]
]){
    const crest=at(...lip),near=at(...entry),sand=floor.map(p=>at(...p));
    assert.notEqual(lie(crest),'sand');
    assert.notEqual(lie(near),'sand');
    assert(h(crest)>h(near)+minRise,'The green-facing grass bank stands above its outer edge');
    assert(sand.every(p=>lie(p)==='sand'&&h(crest)>h(p)+.82),'The sand remains recessed under the bank');
    assert(Math.max(...sand.map(h))-Math.min(...sand.map(h))<.08,'A broad portion of each floor remains gently graded');
}
assert(h(at(11,-7))>h(at(9,-7))+.12&&h(at(11,-7))<h(at(9,-7))+.24,
    'The look-back shoulder is a low turf wrap rather than a tall wall next to the green');
console.log('Hole 13: tee dip, raised green with original breaks, clear sightlines, playable right approach, and three grass banks.');
