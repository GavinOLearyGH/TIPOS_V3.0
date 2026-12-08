import assert from 'node:assert/strict';
import {aceCardData} from '../daily-challenge/course/ace-card.mjs';

const shot={last:{outcome:'holed',from:{x:0,z:0},metrics:{club:'7 Iron',total:220,wind:{x:0,z:4.4704}}},
    pin:{x:140.8176,z:0},strokes:1,penalties:0,hole:6,par:3,day:'2026-12-08',wind:{x:4.47,z:0}};
for(const [mode,label] of Object.entries({ace:'Play 1',three:'Play 3',nine:'Play 9',eighteen:'Play 18',practice:'Practice Ace'})){
    assert.deepEqual(aceCardData({...shot,mode}),{hole:6,par:3,day:shot.day,mode:label,practice:mode==='practice',
        yards:154,club:'7 Iron',wind:'10 mph · 3 o’clock'});
}
assert.equal(aceCardData({...shot,mode:'ace',event:'One-day challenge'}).mode,'One-day challenge');
assert.equal(aceCardData({...shot,strokes:2}),null);
assert.equal(aceCardData({...shot,penalties:1}),null);
assert.equal(aceCardData({...shot,last:{...shot.last,outcome:'rest'}}),null,'A near miss does not count.');
assert.equal(aceCardData({...shot,last:{...shot.last,outcome:'water'}}),null);
assert.equal(aceCardData({...shot,pin:{x:0,z:0}}),null);
const noWind={...shot.last,metrics:{club:'7 Iron'}};
assert.equal(aceCardData({...shot,last:noWind,wind:null}).wind,null,'Unknown wind stays unknown.');
assert.equal(aceCardData({...shot,last:noWind,wind:{x:0,z:0}}).wind,'Calm');
console.log('Ace Card checks one stroke, no penalty, shot-time wind, actual tee yardage, practice and all official modes.');
