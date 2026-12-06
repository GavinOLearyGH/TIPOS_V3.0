import assert from 'node:assert/strict';
import {newBall} from '../daily-challenge/core/physics.mjs';
import {chipTiming,chipTypes,chipUnavailable,isPerfectChip,resolveChipContact} from '../daily-challenge/core/short-game.mjs';
import {canPlayShortShot,createRound,estimateShortCarry} from '../daily-challenge/core/round.mjs';
import {newCompetition,applyCompetitionShot} from '../daily-challenge/core/competition.mjs';
import {createConnectedCourse} from '../daily-challenge/course/connected-view.mjs';
import {createRound as previousSpinRound} from '../daily-challenge/course/releases/0.3.0-ebb2c853d2/core/round.mjs';
import {createRound as legacyRound} from '../daily-challenge/course/releases/0.3.0-e2867e8e52/core/round.mjs';

const yard=.9144;
const [roll,sit,spin]=chipTypes;
const fairway={id:'fairway',surface:'fairway'},rough={id:'rough',surface:'rough'};
const rig=({builder=createRound,enabled=true,club='SW',lie='fairway',heavy=false,edge=1,
    power=.72,position=0,slope=0,firmness=0,wetness=0,greenSpeed=1,pinYards=34.9,fringeWidth=0}={})=>{
    const course={id:'chip-test',number:1,tees:[{id:'tee',x:-90,z:0}],pins:[{id:'center',x:yard*pinYards,z:.5}],
        ground:x=>slope*Math.max(0,x-edge),surface:x=>x>=edge?'green':x>=edge-fringeWidth?'surround':lie,
        lieAt:x=>heavy&&x<edge?{id:'heavy',speed:.72,spin:.24}:null,
        bounds:{minX:-150,maxX:190,minZ:-60,maxZ:60}};
    const round=builder(course,{allowChipShots:enabled,greenSpeed});
    round.settings.firmness=firmness;
    round.settings.wetness=wetness;
    round.state.ball=newBall({x:0,z:0},course.ground);
    round.state.teed=false;
    return {
        round,
        hit:type=>round.hit(club,power,0,position,type),
        finish:()=>{
            let back=0,maxX=0,apex=0,reverse=false,greenVelocity;
            for(let i=0;i<6000&&['air','roll'].includes(round.state.ball.mode);i++){
                round.step();
                const b=round.state.ball;
                maxX=Math.max(maxX,b.x);back=Math.max(back,maxX-b.x);apex=Math.max(apex,b.y);
                reverse||=b.vx<-.03;
                if(b.greenContact&&greenVelocity===undefined)greenVelocity=b.vx;
            }
            assert.equal(round.state.ball.mode,'rest');
            const {metrics,to}=round.state.history.at(-1);
            return {metrics,apex,back,reverse,carry:metrics.firstContact.x/yard,run:(to.x-metrics.firstContact.x)/yard,end:to.x/yard,
                greenContact:round.state.ball.greenContact,greenVelocity,firstLie:round.state.ball.firstLie};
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
    assert(timing[0].perfect>timing[1].perfect&&timing[1].perfect>timing[2].perfect);
    const duration=timing.map(({window,rate})=>1400*Math.asin(window)/(Math.PI*rate));
    assert(duration[0]>1.52*duration[1]&&duration[1]>1.55*duration[2]);
    for(const [i,type] of chipTypes.entries()){
        const {window:w,perfect:g}=timing[i];
        assert(g>.30*w&&g<.50*w);
        assert(isPerfectChip(type,power,g*.999,fairway));
        assert(!isPerfectChip(type,power,g*1.001,fairway));
        assert.equal(resolveChipContact(type,power,g*.999,fairway).label,'Perfect chip');
        assert.equal(resolveChipContact(type,power,g*1.001,fairway).label,'Clean strike');
        assert.equal(resolveChipContact(type,power,w*.999,fairway).label,'Clean strike');
        assert.notEqual(resolveChipContact(type,power,w*1.001,fairway).label,'Clean strike');
    }
    assert(chipTiming(spin,power,rough).window<timing[2].window);
}
for(const carry of [10,20,30]){
    const normal=[landAt(roll,carry,{club:carry>20?'8 Iron':'SW'}),landAt(sit,carry),landAt(spin,carry)];
    assert(normal.every(result=>result.metrics.contact==='Perfect chip'&&Math.abs(result.carry-carry)<.11),
        'Perfect chip preserves stock carry so Roll, Sit and Spin can be compared at the same landing spot');
    assert(normal[0].run>normal[1].run+1.5);
    assert(normal[1].run>0&&normal[1].run<1);
    assert(normal[1].apex>normal[2].apex&&normal[2].apex>normal[0].apex);
    if(carry>=20)assert(normal[2].reverse&&normal[2].run<-.20&&normal[2].run>-.95);
    assert(normal[2].metrics.bounceRoll>=Math.abs(normal[2].run)*yard-1e-8,'Backward motion still counts as travel');
}
for(const type of chipTypes){
    const {window,perfect}=chipTiming(type,.72,fairway);
    for(const threshold of [perfect,window]){
        const justInside=play(type,{position:threshold-.0001});
        const justOutside=play(type,{position:threshold+.0001});
        assert(Math.abs(justInside.carry-justOutside.carry)<.025);
        assert(Math.abs(justInside.end-justOutside.end)<.045,'No discontinuity at either meter boundary');
    }
    assert.match(play(type,{position:-.96}).metrics.contact,/Heavy chip/);
}
const clean=play(spin),offCenter=play(spin,{position:chipTiming(spin,.72,fairway).window*.89});
const minor=play(spin,{position:.28}),blade=play(spin,{position:.93});
assert.equal(offCenter.metrics.contact,'Clean strike');
assert(!offCenter.reverse&&Math.abs(offCenter.carry-clean.carry)<.06,'Gold earns extra check rather than extra carry');
assert(clean.reverse&&!minor.reverse&&!blade.reverse);
assert(minor.end>clean.end&&blade.end>minor.end);
assert(blade.apex<clean.apex*.25&&blade.carry<clean.carry);
assert.match(minor.metrics.contact,/Reduced check/);
assert.match(blade.metrics.contact,/Bladed/);
assert(play(sit,{position:-.80}).carry<play(sit).carry-2);
assert(play(sit,{position:.80}).run>play(sit).run);
assert(play(sit,{position:.94}).end>play(sit).end+.70);
assert(!play(spin,{lie:'rough'}).reverse);
assert(!play(spin,{firmness:.8,greenSpeed:1.24}).reverse);
assert(play(spin,{wetness:.7,greenSpeed:.8}).reverse);
for(const slope of [-.024,.024])assert(play(spin,{slope}).back<1.5);
assert(!play(spin,{edge:22*yard}).reverse,'Landing short does not create a green-only reverse impulse');
const uphill={slope:.03,edge:3*yard};
const shortGold=landAt(spin,10,uphill),midGold=landAt(spin,15,uphill);
for(const result of [shortGold,midGold]){
    assert.equal(result.firstLie,'green');
    assert(result.greenVelocity<0,'The first bounce actually moves back rather than only checking');
    assert(result.back>=.5*.3048&&result.back<=1.5*.3048,'A clean chip on this uphill green comes back 6–18 inches');
}
const fringeFirst=play(spin,{...uphill,power:.85,edge:26.2*yard,fringeWidth:2*yard});
assert.equal(fringeFirst.firstLie,'surround');
assert(fringeFirst.greenContact&&fringeFirst.greenVelocity>0&&!fringeFirst.reverse,'A fringe hop can still check, but cannot generate a reverse impulse');
assert(play(spin,{...uphill,power:.55,lie:'rough'}).greenVelocity>0,'No reverse impulse from rough');
assert(!play(spin,{...uphill,power:.55,position:.12}).reverse,'Ordinary green-zone timing checks without reversing');

const firstHole=createConnectedCourse(1),firstPin=firstHole.pins[0];
const onCourseStart={x:firstPin.x-19*yard,z:firstPin.z-8*yard};
const onCourseHeading=Math.atan2(firstPin.z-onCourseStart.z,firstPin.x-onCourseStart.x);
function onCourseSpin(builder,firmness){
    const r=builder(firstHole,{allowChipShots:true,allowChipPreview:true,greenSpeed:firmness?1.24:1});
    // Offset the cup to measure the release without a capture.
    r.settings.pin={...r.settings.pin,z:r.settings.pin.z+2};
    r.settings.firmness=firmness;
    r.state.ball=newBall(onCourseStart,firstHole.ground);
    r.state.teed=false;
    assert.equal(r.getLie().surface,'fairway');
    assert(r.hit('SW',.55,onCourseHeading,0,spin));
    const forward=b=>(b.x-onCourseStart.x)*Math.cos(onCourseHeading)+(b.z-onCourseStart.z)*Math.sin(onCourseHeading);
    let farthest=0;
    for(let i=0;i<6000&&['air','roll'].includes(r.state.ball.mode);i++){
        r.step();
        farthest=Math.max(farthest,forward(r.state.ball));
    }
    const b=r.state.ball;
    assert.equal(b.mode,'rest');
    assert.equal(b.firstLie,'green');
    return farthest-forward(b);
}
assert(onCourseSpin(previousSpinRound,0)<.05);
const normalBack=onCourseSpin(createRound,0),firmBack=onCourseSpin(createRound,1);
assert(normalBack>.5*.3048&&normalBack<1.5*.3048,'The same Hole 1 chip now draws back visibly');
assert(firmBack>.02&&firmBack<normalBack*.35,'A gold strike can pull back a little on a firm upslope');
assert(chipUnavailable(spin,'SW',{...rough,id:'heavy'}));
assert(!rig({lie:'rough',heavy:true}).hit(spin));
assert(!rig({lie:'sand'}).hit(spin));
const ball={x:0,z:0},atYards=y=>({x:y*yard,z:0});
assert(canPlayShortShot('SW',fairway,ball,atYards(35)));
assert(!canPlayShortShot('SW',fairway,ball,atYards(35.01)));
assert(canPlayShortShot('SW',fairway,ball,atYards(50),true));
assert(!canPlayShortShot('SW',fairway,ball,atYards(50.01),true));
assert(rig({pinYards:49.95}).hit(spin));
assert(!rig({pinYards:50.01}).hit(spin));
assert(!rig({pinYards:35.2}).hit('run'),'Legacy shots retain the original 35-yard limit');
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
assert.throws(()=>applyCompetitionShot(seeded,{...shot,shotType:spin}),/Invalid official shot/);
assert.equal(applyCompetitionShot(seeded,{...shot,shotType:'run'}).revision,1);
for(const type of ['', 'run','soft']){
    const a=rig({enabled:false,club:'LW',power:.57,position:.31});
    const b=rig({builder:legacyRound,enabled:false,club:'LW',power:.57,position:.31});
    assert(a.hit(type)&&b.hit(type));
    assert.deepEqual(a.finish(),b.finish(),'Standard and old saved shot IDs keep their exact original outcomes');
}

console.log('Golden chip zones, matched carry, smooth timing misses, spin and blade outcomes, and unchanged legacy replay verified.');
