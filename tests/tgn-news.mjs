import assert from 'node:assert/strict';
import {holeByNumber} from '../daily-challenge/course/catalog.mjs';
import {roundOfDay} from '../daily-challenge/tools/tgn-round-of-day.mjs';
import {tipmasNews} from '../daily-challenge/daily/tgn-tipmas-news.mjs';
import {previewRounds} from '../daily-challenge/daily/tgn-rounds-preview.mjs';
import {tipmasRehearsalFeed} from '../daily-challenge/daily/tgn-crossover-preview.mjs';

const day='2026-12-15';
function round(mode,name,birdies,bogeys=0,tieMM=100){
    const holes=mode==='nine'?9:18;
    const results=Array.from({length:holes},(_,index)=>{
        const hole=index+1,par=holeByNumber(hole).par;
        return {hole,strokes:par-Number(index<birdies)+Number(index>=birdies&&index<birdies+bogeys)};
    });
    return {day,mode,name,posted:1,status:'completed',
        document:{status:'completed',kind:mode,results,tieMM,tieValid:true}};
}
const strongNine=round('nine','Nine',3);
const leadingEighteen=round('eighteen','Eighteen',1);
assert.equal(roundOfDay(day,[strongNine,leadingEighteen]).name,'Eighteen');
assert.equal(roundOfDay(day,[round('nine','Ordinary',1),round('eighteen','Ordinary',3,1)]),null);
assert.equal(roundOfDay(day,[round('eighteen','Low round',5,1)]).strokes,66);
assert.equal(roundOfDay(day,[round('nine','Low nine',4,1)]).strokes,32);
assert.equal(roundOfDay(day,[{...leadingEighteen,posted:null},strongNine]).name,'Nine');
assert.equal(roundOfDay(day,[{...leadingEighteen,status:'in-progress'}]),null);
assert.equal(roundOfDay(day,[{...leadingEighteen,day:'2026-12-14'}]),null);
assert.equal(roundOfDay(day,[leadingEighteen]).provisional,true);
assert.equal(roundOfDay(day,[leadingEighteen],{through:'2026-12-16'}).provisional,false);
assert.deepEqual(roundOfDay(day,[strongNine,round('nine','Closer',3,0,50),round('nine','Tied',3,0,50)])
    .leaders.map(row=>row.name),['Closer','Tied']);
for(const story of previewRounds){
    for(const leader of story.leaders){
        assert.equal(leader.scorecard.reduce((total,row)=>total+row.strokes,0),story.strokes);
        assert.equal(leader.scorecard.reduce((total,row)=>total+row.par,0),story.par);
    }
}
assert.equal(new Set(previewRounds.map(row=>row.date)).size,previewRounds.length);
const event={through:day,opens:'2026-12-25',closes:'2027-01-06',series:'series',
    announcement:{date:day,series:'coming-soon'}};
assert.deepEqual(tipmasNews(event).map(row=>row.name),['TIPmas opens December 25']);
assert.deepEqual(tipmasNews({...event,through:event.opens}).map(row=>row.name),['The 12 Days of TIPmas are open']);
const rehearsal=tipmasRehearsalFeed();
assert.equal(rehearsal.stories.length,3);
const ace=rehearsal.stories.find(row=>row.destination.day===3);
assert.equal(ace.name,'First tournament ace on Day 3');
assert.equal(ace.destination.view,'board');
assert.ok(rehearsal.stories.every(row=>!row.text.includes('Sample Sam')));
assert.equal(rehearsal.stories.at(-1).destination.view,'tournament');
assert.equal(tipmasNews({...event,through:'2027-01-05',finalResult:{final:true,overall:[{rank:1,scored:12,name:'Winner'}]}})
    .some(row=>row.destination.view==='tournament'),false);
assert.equal(rehearsal.periods[1].aces,0,'Event aces stay separate from the Daily Challenge totals');
console.log('Round eligibility, mode priority, tiebreak, archive scorecards and TIPmas milestones passed.');
