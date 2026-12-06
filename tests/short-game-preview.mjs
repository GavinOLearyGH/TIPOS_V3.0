import assert from 'node:assert/strict';
import {newBall} from '../daily-challenge/core/physics.mjs';
import {chipTiming,chipTypes,chipUnavailable,resolveChipContact} from '../daily-challenge/core/short-game.mjs';
import {createRound,estimateShortCarry} from '../daily-challenge/core/round.mjs';
import {newCompetition,applyCompetitionShot} from '../daily-challenge/core/competition.mjs';
import {createConnectedCourse} from '../daily-challenge/course/connected-view.mjs';
import {createRound as legacyRound} from '../daily-challenge/course/releases/0.3.0-e2867e8e52/core/round.mjs';

const yard=.9144;
const [roll,sit,spin]=chipTypes;
const fairway={id:'fairway',surface:'fairway'},rough={id:'rough',surface:'rough'};
const rig=({builder=createRound,enabled=true,club='SW',lie='fairway',heavy=false,edge=1,
    power=.72,position=0,slope=0,firmness=0,wetness=0,greenSpeed=1,pinYards=34.9}={})=>{
    const course={id:'chip-test',number:1,tees:[{id:'tee',x:-90,z:0}],pins:[{id:'center',x:yard*pinYards,z:.5}],
        ground:x=>slope*Math.max(0,x-edge),surface:x=>x<edge?lie:'green',
        lieAt:x=>heavy&&x<edge?{id:'heavy',speed:.72,spin:.24}:null,
        bounds:{minX:-150,maxX:190,minZ:-60,maxZ:60}};
    const round=builder(course,{allowChipPreview:enabled,greenSpeed});
    round.settings.firmness=firmness;
    round.settings.wetness=wetness;
    round.state.ball=newBall({x:0,z:0},course.ground);
    round.state.teed=false;
    return {
        round,
        hit:type=>round.hit(club,power,0,position,type),
        finish:()=>{
            let back=0,maxX=0,apex=0,reverse=false;
            for(let i=0;i<6000&&['air','roll'].includes(round.state.ball.mode);i++){
                round.step();
                const b=round.state.ball;
                maxX=Math.max(maxX,b.x);back=Math.max(back,maxX-b.x);apex=Math.max(apex,b.y);
                reverse||=b.vx<-.03;
            }
            assert.equal(round.state.ball.mode,'rest');
            const {metrics,to}=round.state.history.at(-1);
            return {metrics,apex,back,reverse,carry:metrics.firstContact.x/yard,run:(to.x-metrics.firstContact.x)/yard,end:to.x/yard,
                greenContact:round.state.ball.greenContact};
        }
    };
};
function play(type,conditions){
    const setup=rig(conditions);
    assert(setup.hit(type));
    return setup.finish();
}
function landAt(type,carry,conditions){
    let low=.025,high=1;
    assert(play(type,{...conditions,power:high}).carry>=carry,'Within the club’s carry range');
    for(let i=0;i<18;i++){
        const middle=(low+high)/2;
        if(play(type,{...conditions,power:middle}).carry<carry)low=middle;else high=middle;
    }
    return play(type,{...conditions,power:(low+high)/2});
}

for(const power of [.15,.5,.95]){
    const timing=chipTypes.map(type=>chipTiming(type,power,fairway));
    assert(timing[0].window>timing[1].window&&timing[1].window>timing[2].window);
    assert(timing[0].rate<timing[1].rate&&timing[1].rate<timing[2].rate);
    for(const [i,type] of chipTypes.entries()){
        const w=timing[i].window;
        assert.equal(resolveChipContact(type,power,w*.999,fairway).label,'Clean strike');
        assert.notEqual(resolveChipContact(type,power,w*1.001,fairway).label,'Clean strike');
    }
    assert(chipTiming(spin,power,rough).window<timing[2].window);
}
for(const carry of [10,20,30]){
    const normal=[landAt(roll,carry,{club:carry>20?'8 Iron':'SW'}),landAt(sit,carry),landAt(spin,carry)];
    assert(normal.every(result=>Math.abs(result.carry-carry)<.11),'Same landing spot to compare release');
    assert(normal[0].run>normal[1].run+1.5);
    assert(normal[1].run>0&&normal[1].run<1);
    assert(normal[1].apex>normal[2].apex&&normal[2].apex>normal[0].apex);
    if(carry>=20)assert(normal[2].reverse&&normal[2].run<-.20&&normal[2].run>-.95);
    assert(normal[2].metrics.bounceRoll>=Math.abs(normal[2].run)*yard-1e-8,'Backward motion still counts as travel');
}
const clean=play(spin),minor=play(spin,{position:.28}),blade=play(spin,{position:-.93});
assert(clean.reverse&&!minor.reverse&&!blade.reverse);
assert(minor.end>clean.end&&blade.end>minor.end);
assert(blade.apex<clean.apex*.25&&blade.carry<clean.carry);
assert.match(minor.metrics.contact,/Reduced check/);
assert.match(blade.metrics.contact,/Bladed/);
assert(play(sit,{position:-.80}).carry<play(sit).carry-2);
assert(play(sit,{position:.80}).run>play(sit).run);
assert(!play(spin,{lie:'rough'}).reverse);
assert(!play(spin,{firmness:.8,greenSpeed:1.24}).reverse);
assert(play(spin,{wetness:.7,greenSpeed:.8}).reverse);
for(const slope of [-.024,.024])assert(play(spin,{slope}).back<1.5);
assert(!play(spin,{edge:22*yard}).reverse,'Landing short does not create a green-only reverse impulse');
assert(chipUnavailable(spin,'SW',{...rough,id:'heavy'}));
assert(!rig({lie:'rough',heavy:true}).hit(spin));
assert(!rig({lie:'sand'}).hit(spin));
assert(!rig({pinYards:35.2}).hit(spin));
assert(!rig({club:'GW'}).hit(spin));
const cleanEstimate=estimateShortCarry('SW',.72,fairway,spin);
assert(Math.abs(cleanEstimate-clean.carry*yard)<.43,'Preview estimates carry, not where the ball stops');

const seeded=newCompetition('2026-12-06','test-original','chip-preview-gating','nine');
const hole=createConnectedCourse(seeded.hole),pin=hole.pins[0];
let from;
for(let i=0;i<360&&!from;i++){
    const heading=i*Math.PI/180;
    const p={x:pin.x+20*yard*Math.cos(heading),z:pin.z+20*yard*Math.sin(heading)};
    if(['fairway','surround'].includes(hole.surface(p.x,p.z)))from=p;
}
assert(from);
seeded.state.teed=false;
seeded.state.ball=newBall(from,hole.ground);
const shot={hole:hole.number,club:'SW',power:.4,heading:Math.atan2(pin.z-from.z,pin.x-from.x),position:0,releaseTick:0};
assert.throws(()=>applyCompetitionShot(seeded,{...shot,shotType:spin}),/could not start/);
assert.equal(applyCompetitionShot(seeded,{...shot,shotType:'run'}).revision,1);
for(const type of ['', 'run','soft']){
    const a=rig({enabled:false,club:'LW',power:.57,position:.31});
    const b=rig({builder:legacyRound,enabled:false,club:'LW',power:.57,position:.31});
    assert(a.hit(type)&&b.hit(type));
    assert.deepEqual(a.finish(),b.finish(),'Standard and old saved shot IDs keep their exact original outcomes');
}

console.log('Practice-only chip profiles, matched carry, true rollback, knock-on timing misses, lie and firmness effects, and unchanged ranked replay verified.');
