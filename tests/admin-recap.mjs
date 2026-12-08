import assert from 'node:assert/strict';
import {makeSample} from '../daily-challenge/admin/sample-data.mjs';
import {moderate,startState} from '../daily-challenge/admin/model.mjs';
import {summarizeRecap,buildRecap} from '../daily-challenge/admin/recap.mjs';

const data=makeSample('2026-12-08'),state=startState();
const week=summarizeRecap(data,state,'daily',7);
assert.equal(week.from,'2026-12-02');
assert.equal(week.through,'2026-12-08');
assert.equal(week.rounds,data.activity.slice(-7).flatMap(d=>d.rounds).filter(row=>row.complete).length);
assert.equal(week.birdies,data.activity.slice(-7).reduce((total,d)=>total+d.birdies,0));
assert.equal(week.modes.length,4);
assert.equal(week.toughest.plays>=5,true);
assert(week.modes.every(mode=>mode.finished<=mode.starts));
const draft=buildRecap(week);
assert.match(draft,/Springhaven Daily Challenge Recap/);
assert.match(draft,/Play 18 low score/);
assert.doesNotMatch(draft,/pending|device|not finished|hole-in-one challenge/i);
assert.notEqual(buildRecap(summarizeRecap(data,state,'daily',1)),draft);
assert.equal(summarizeRecap(data,state,'daily',30).from,'2026-11-09');

const scope=data.events[0].id;
const event=summarizeRecap(data,state,scope,30);
assert.equal(event.from,'2026-12-07');
assert.equal(event.through,event.from,'Event dates are fixed by its configuration, not the daily filter.');
assert.equal(event.attempts,9,'Practice, wrong event/hole/day and pending are excluded.');
assert.equal(event.participants,6);
assert.equal(event.pending,1);
assert.equal(event.aces.length,1);
assert.equal(event.closest.length,2,'Keep both nearest non-ace results in a tie.');
assert.equal(event.closest[0].distanceMm,640);
assert.equal(event.firstCount,6);
assert.equal(event.firstMeasured,4);
assert.equal(event.medianFirst,4950,'Aces count as 0, and a water/out first shot is not replaced by a retry.');
const wrap=buildRecap(event);
assert.match(wrap,/Springhaven No\. 6 Hole-in-One Challenge/);
assert.match(wrap,/9 official tee shots from 6 participants/);
assert.match(wrap,/1 ace — congratulations to Sunday Stripe/);
assert.match(wrap,/Closest to the pin \(tie\) — Center Cut, Links & Coffee · 2\.1 ft/);
assert.doesNotMatch(wrap,/Pine Runner|Pending review|Median first shot|Play 18/);
assert.equal(buildRecap(summarizeRecap({...data,eventAttempts:[]},state,scope)),null);
assert.equal(summarizeRecap({...data,eventAttempts:data.eventAttempts.map((row,i)=>i===0?{...row,participantId:null}:row)},state,scope).participants,null);
assert.throws(()=>summarizeRecap(data,state,'missing-event'),/Unknown recap scope/);

const winner=week.lowRounds[0].entries[0];
const renamed=moderate(data.results,state,{id:winner.id,action:'rename',name:'Verified name'});
assert.match(buildRecap(summarizeRecap(data,renamed,'daily')),/Verified name/);
const hidden=moderate(data.results,renamed,{id:winner.id,action:'hide',reason:'Score under review'});
assert.doesNotMatch(buildRecap(summarizeRecap(data,hidden,'daily')),/Verified name/);
assert.equal(summarizeRecap(data,hidden,'daily').rounds,week.rounds,'Moderating a public result does not erase the completed round.');

const varied={...data,results:[
    {id:'raw-low',date:data.today,mode:'three',holes:[1,3,4],strokes:11,name:'Even'},
    {id:'to-par-low',date:data.today,mode:'three',holes:[2,8,3],strokes:12,name:'Under'},
    {id:'event-imposter',date:data.today,eventId:scope,mode:'three',holes:[2,8,3],strokes:1,name:'Event only'}
]};
assert.deepEqual(summarizeRecap(varied,state,'daily').lowRounds[0].entries.map(row=>row.name),['Under']);
console.log('Admin recap validates weekly and event scopes, windows, eligibility, ties, first shots, moderation and empty results.');
