import assert from 'node:assert/strict';
import {selectTGNStories,storiesForRound} from '../daily-challenge/daily/tgn-stories.mjs';
import {tipsnPreview,todayStoryDemo} from '../daily-challenge/daily/tipsn-preview.mjs';

const score=(hole,strokes)=>({hole,strokes,penalties:0});
function round(scores,finish){
    return {hole:scores.at(-1).hole,holes:scores.map(({hole})=>hole),results:scores,state:{history:[finish]}};
}
function shot(club,metres,options={}){
    return {outcome:options.outcome??'holed',from:{x:0,z:0},to:{x:metres,z:0},
        metrics:{club,startingLie:options.lie??'green',wind:options.wind}};
}

const three=[score(1,3),score(3,2),score(2,3)];
const stories=storiesForRound('three',round(three,shot('PW',30,{lie:'fairway',wind:{x:-4.4704,z:0}})));
assert.equal(stories[0].kind,'eagle');
assert.equal(stories[0].finish.club,'PW');
assert.deepEqual(stories[0].finish.wind,{mph:10,direction:'headwind'});
assert.equal(stories.length,1,'A verified great shot and primary score share one story.');
assert.deepEqual(storiesForRound('three',round([score(1,3),score(3,2),score(2,4)])),[{kind:'hat-trick',holes:[1,3,2],birdies:[
    {hole:1,strokes:3,par:4},{hole:3,strokes:2,par:3},{hole:2,strokes:4,par:5}
]}]);
const breakRun=round([score(1,3),score(3,3),score(2,4)]);
assert.deepEqual(storiesForRound('three',breakRun),[]);
for(const [club,metres,options,kind] of [
    ['Putter',7,{},'putt'],['SW',30,{lie:'fairway'},'hole-out'],
    ['Putter',7,{lie:'fringe'},null],['Putter',7,{outcome:'rest'},null],['Putter',3,{},null]
]){
    const results=storiesForRound('three',round([score(1,4),score(3,3),score(2,4)],shot(club,metres,options)));
    assert.equal(results[0]?.kind??null,kind);
}
const olderEagle=storiesForRound('three',round([score(2,3),score(3,3),score(1,4)],shot('Putter',2)));
assert.equal(olderEagle[0].kind,'eagle');
assert.equal(olderEagle[0].finish,undefined,'A finish on another hole cannot attach to an eagle.');
assert.deepEqual(storiesForRound('three',round([score(1,3),score(1,3),score(2,4)])),[]);
const longScores=[score(1,3),score(2,4),score(3,2),score(4,3),score(5,4),score(6,3),score(7,4),score(8,5),score(9,3)];
assert.deepEqual(storiesForRound('nine',round(longScores)),[{kind:'hat-trick',holes:[1,2,3,4],birdies:[
    {hole:1,strokes:3,par:4},{hole:2,strokes:4,par:5},{hole:3,strokes:2,par:3},{hole:4,strokes:3,par:4}
]}]);
const through=tipsnPreview.through;
assert.deepEqual([1,7,0].map(period=>selectTGNStories(tipsnPreview.stories,{through,period}).length),[0,26,44]);
const demo=todayStoryDemo();
const samples=selectTGNStories(demo.stories,{through:demo.through,period:1});
assert.equal(samples.length,6);
assert.equal(samples[0].kind,'ace');
assert.equal(samples.find(story=>story.kind==='eagle').finish.distance,19.4);
assert.ok(samples.every(story=>story.name.startsWith('Sample ')||story.name==='Replay example'));
for(const story of [...tipsnPreview.stories,...samples].filter(story=>story.kind==='hat-trick')){
    assert.deepEqual(story.birdies.map(({hole})=>hole),story.holes);
    assert.ok(story.birdies.every(({par,strokes})=>strokes===par-1));
}
assert.ok(tipsnPreview.stories.every(story=>/^Player \d+$/.test(story.name)));
console.log('Verified finishes, unique scored holes, consecutive birdies, fixture scopes, and combined stories passed.');
