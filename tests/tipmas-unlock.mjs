import assert from 'node:assert/strict';
import {openRehearsal,stateKey} from '../daily-challenge/events/rehearsal.mjs';
import {tipmasUnlockSeriesId as id,tipmasWeatherSeriesId,unlockStorageKey,unlockActivityIds,unlockRehearsalTime} from '../daily-challenge/events/tipmas-pilot.mjs';

const values=new Map();
const storage={getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)};
const clock=()=>Date.UTC(2026,11,26,12),player='5'.repeat(36),attempt='4'.repeat(36);
const weather=openRehearsal({storage,clock}),unlock=openRehearsal({storage,clock,unlock:true});
weather.organizer({action:'series-view',id:tipmasWeatherSeriesId});
const weatherBefore=values.get(stateKey);
const act=(action,fields)=>unlock.organizer({action,id,player,...fields});
const view=()=>act('series-view');
const [first,second,third,fourth]=unlockActivityIds;
assert.deepEqual(view().activities[2],{dayNumber:3,status:'upcoming',opens:unlockRehearsalTime(3)});
assert.deepEqual(view().activities.map(r=>r.status),['live','live',...Array(10).fill('upcoming')]);
assert.throws(()=>act('series-unlock',{day:3}),/still locked/);
for(const path of ['board','player','join','start','shot']){
 assert.throws(()=>unlock.player(third,path,{player,attempt}),/still wrapped/);
}
for(const event of [first,second]){
 unlock.player(event,'join',{player,name:'Rehearsal golfer'});
 unlock.player(event,'shot',{player,attempt,shot:{hole:Number(event===first?7:6),club:event===first?'PW':'7 Iron',power:.9,heading:0,position:0,releaseTick:0}});
}
assert.equal(act('series-progress').completed,2);
assert.equal(act('series-tournament').overall[0].rank,1);

act('series-rehearsal-advance');
assert.deepEqual(view().activities[2],{dayNumber:3,status:'ready',opens:unlockRehearsalTime(3)});
assert.equal(view().activities[3].status,'upcoming');
assert.throws(()=>unlock.player(third,'board',{}),/still wrapped/);
assert.equal(act('series-tournament').required,3);
assert.equal(act('series-tournament').overall.length,0);
assert.deepEqual(act('series-tournament').mine.stillToScore,[3]);

act('series-rehearsal-advance');
act('series-unlock',{day:4});
assert.equal(view().activities[2].status,'ready','Players may open released days out of order');
assert.equal(view().activities[3].status,'live');
act('series-unlock',{day:3});
assert.equal(view().activities[2].activityName,'Merion East No. 13');
assert.equal(openRehearsal({storage,unlock:true}).player(third,'board',{}).activityName,'Merion East No. 13');
assert.equal(unlock.player(fourth,'player',{player}).name,'Rehearsal golfer');
for(let i=0;i<12;i++)act('series-rehearsal-advance');
assert.equal(view().rehearsalDay,12);
assert.equal(view().activities.at(-1).status,'ready');

act('series-rehearsal-reset');
assert.equal(view().rehearsalDay,2);
assert.equal(view().activities[2].status,'upcoming');
assert.equal(act('series-progress').completed,0);
assert.equal(unlock.player(first,'player',{player}).name,null);
assert.deepEqual(JSON.parse(values.get(unlockStorageKey)).revealed,[1,2]);
assert.equal(values.get(stateKey),weatherBefore);
console.log('Unlock rehearsal calendar, anonymous ready and locked states, known-link guards, catch-up, independent reveal order and isolated reset verified.');
