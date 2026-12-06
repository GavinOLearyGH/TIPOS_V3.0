import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {launchContact,resolveExecution} from '../daily-challenge/core/execution.mjs';
import {createRound} from '../daily-challenge/core/round.mjs';
import {rangeCourse,rangeLies,rangeStart} from '../daily-challenge/course/range-layout.mjs';
import {patchmanShotDetail} from '../daily-challenge/course/patchman-hud.mjs';

const read=file=>readFile(new URL('../daily-challenge/course/'+file,import.meta.url),'utf8');
const [html,controller,css]=await Promise.all(['range.html','range.mjs','style.css'].map(read));
assert.match(html,/<div class="hud-status"><span id="range-hud-title">Range<\/span>.*?id="range-lie-label".*?id="range-wind-status".*?id="range-target"/);
assert.match(html,/<div class="hud-tip"><strong>TIP Says<\/strong>.*?id="range-target-distance".*?id="range-tip"/);
assert.match(html,/<button id="range-face-target"[^>]*>Face target<\/button>/);
assert.match(css,/\.range-play \.shot-selectors\{\s*flex-flow:column-reverse nowrap/);
assert.match(controller,/ball=launchContact\(rangeStart,ground,name,heading,start,contact\)/);
assert.match(controller,/updateRangeTip\(outcome\)/);
assert.match(controller,/basketContact\(before,ball\)/);
assert.match(controller,/netContact\(before,ball\)/);

const opts={allowDriverOverdrive:true};
const contactState=ball=>Object.fromEntries(['vx','vy','vz','spin','lift','curve'].map(key=>[key,ball[key]]));
for(const [name,lieName,power] of [
    ['7 Iron','Fairway',.8],['9 Iron','Rough',.85],['Driver','Tee',1],['Driver','Tee',1.1],['Driver','Fairway',.9]
]){
    const stance=rangeLies[lieName];
    const map={...rangeCourse,tees:[{id:'test',...rangeStart}],pins:[{id:'far',x:150,z:0}],
        surface:(x,z)=>x===0&&z===0?stance.surface:rangeCourse.surface(x,z)};
    const launches=[];
    for(const timing of [0,-1,1]){
        const round=createRound(map,opts);
        round.state.teed=stance.id==='teed';
        assert(round.hit(name,power,.03,timing));
        const contact=resolveExecution(name,power,timing,stance.id);
        const range=launchContact(rangeStart,map.ground,name,.03,stance,contact);
        assert.deepEqual(contactState(range),contactState(round.state.ball),
            'Range and hole player launch the same way when club, lie, power and timing match');
        launches.push(Math.hypot(range.vx,range.vy,range.vz));
    }
    assert(launches[0]>launches[1]&&launches[0]>launches[2],'Both early and late misses lose launch speed');
}
assert.equal(patchmanShotDetail({count:2,club:'7 Iron',power:.8,contact:'Late · fades right · reduced spin',startingLie:'Fairway'}),
    'Shot 2 · 7 Iron · 80% · Late · fades right · reduced spin · From Fairway');
console.log('Range HUD, target controls, nets and baskets, and identical hole/Range launch and contact feedback passed.');
