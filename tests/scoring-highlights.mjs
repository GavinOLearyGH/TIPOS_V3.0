import assert from 'node:assert/strict';
import {classifyScore} from '../daily-challenge/core/scoring-highlights.mjs';
import {buildHighlights,selectHighlights} from '../daily-challenge/admin/highlights-data.mjs';
import {highlightsSnapshot} from '../daily-challenge/admin/highlights-snapshot.mjs';
import {customEventShots,sharedTipmasShots} from '../daily-challenge/tools/scoring-highlights-store.mjs';
import {achievementCardData} from '../daily-challenge/course/ace-card.mjs';

for(const [par,strokes,penalties,card,flags] of [
    [3,1,0,'ace',[true,true,false]],[4,1,0,'ace',[true,false,true]],[5,1,0,'ace',[true,false,false]],
    [4,2,0,'eagle',[false,true,false]],[5,3,0,'eagle',[false,true,false]],[5,2,0,'albatross',[false,false,true]]
]){
    const score={par,strokes,penalties};
    assert.deepEqual(classifyScore(score),{ace:flags[0],eagle:flags[1],albatross:flags[2],card});
    const won=achievementCardData({...score,pin:{x:100,z:0},hole:2,day:'2026-12-14',mode:'nine',
        last:{outcome:'holed',from:{x:0,z:0},metrics:{club:'7 Iron'}}});
    assert.equal(won.kind??'ace',card);
}
assert.equal(classifyScore({par:3,strokes:1,penalties:1}),null);
assert.equal(classifyScore({par:5,strokes:4,penalties:0}),null);
const putt=achievementCardData({par:5,strokes:3,penalties:0,pin:{x:4,z:0},hole:2,day:'2026-12-14',mode:'three',
    last:{outcome:'holed',from:{x:0,z:0},metrics:{club:'Putter'}}});
assert.equal(putt.yards,null);
assert.equal(putt.club,null);

const day='2026-12-14', record=(player,document,status='completed')=>({day,player,status,document});
const event=(mode,ace)=>({date:day,mode,event:'TIPmas',hole:7,par:3,result:{ace,session:{shots:[{}]}}});
const data=buildHighlights({through:day,rounds:{
    ace:[record('a',{hole:3,ace:true,shots:[{hole:3}]}),record('b',{hole:3,shots:[]},'in-progress')],
    three:[record('a',{shots:[{hole:3},{hole:3},{hole:2}],results:[{hole:2,strokes:2,penalties:0}]},'in-progress')],
    nine:[record('a',{shots:[],results:[{hole:6,strokes:1,penalties:0}]})]
},legacyAttempts:[{day,player:'a',ace:1},{day,player:'b',outcome:'out'},{day,player:'c',outcome:'out'},
    {day,player:'d',outcome:'in-play',mm:88}],legacyScores:[{day,player:'d',ace:0}],
eventShots:[event('tournament',false),event('retry',true)]});
const all=selectHighlights(data,{period:1,mode:'all'});
assert.deepEqual([all.attempts,all.rateAces,all.aces,all.eagles,all.albatrosses,all.withoutReplay,all.ambiguous,all.missing],[5,2,3,3,1,1,1,1]);
assert.equal(all.highlights.length,4,'Overlapping classifications appear only once in the feed.');
assert.equal(selectHighlights(data,{mode:'tournament'}).rate,0);
assert.equal(selectHighlights(data,{mode:'retry'}).rate,1);
assert.equal(selectHighlights(data,{mode:'event'}).rate,null);
assert.equal(all.shots,7);
assert.equal(all.birdies,0);
const archived=selectHighlights(highlightsSnapshot,{period:0});
assert.deepEqual([archived.attempts,archived.aces,archived.eagles,archived.albatrosses,archived.withoutReplay,archived.ambiguous],[1731,0,8,0,62,8]);
assert.equal(selectHighlights(highlightsSnapshot,{period:0,mode:'event'}).attempts,6);
assert.equal(selectHighlights(highlightsSnapshot,{period:0,mode:'retry'}).attempts,0);
assert.ok(highlightsSnapshot.highlights.every(h=>h.name===null||/^Player \d+$/.test(h.name)));
const custom=customEventShots([{state_json:{events:{event:{event:{name:'Custom',day,challenges:[{hole:6,holeId:'springhaven-6'}]},
    shots:{player:{attempt:{session:{status:'completed',day}}}}}}}}]);
assert.equal(custom[0].par,3);
const split=sharedTipmasShots([1,0].map(tournament=>({tournament,accepted_ms:Date.parse(day+'T02:00Z'),
    spec_json:{challenges:[{hole:7}]},result_json:{ace:false}})));
assert.deepEqual(split.map(x=>[x.mode,x.date]),[['tournament','2026-12-13'],['retry','2026-12-13']]);
console.log('Shared classification, export counts, replay coverage, overlap, scope and card details passed.');
