import assert from 'node:assert/strict';
import {openRehearsal,stateKey} from '../daily-challenge/events/rehearsal.mjs';
import {landingRead} from '../daily-challenge/course/putting-read.mjs';
import {tipmasSeriesId,tipmasWeatherSeriesId,makeTipmasWeatherPilot,courseForActivity} from '../daily-challenge/events/tipmas-pilot.mjs';

let now=Date.UTC(2026,11,26,17);
const values=new Map();
const storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
const api=openRehearsal({storage,clock:()=>now});
const board=(id,player)=>api.organizer({action:'series-tournament',id,player});
const a='a'.repeat(36),b='b'.repeat(36),c='c'.repeat(36),d='d'.repeat(36),e='e'.repeat(36);
const f='f'.repeat(36),g='0'.repeat(36),h='1'.repeat(36),j='2'.repeat(36);
assert.deepEqual(board(tipmasWeatherSeriesId,e).overall,[]);
const state=JSON.parse(storage.getItem(stateKey)),weather=state.series[tipmasWeatherSeriesId].activities;
const calm=state.series[tipmasSeriesId].activities;
function record(event,id,name,mm,{ace=false,hidden=false,pending=false,attempt='01',outcome=mm===null?'water':'in-play'}={}){
 const rec=state.events[event];
 rec.players[id]={name,hidden};
 rec.shots[id]??={};
 rec.shots[id][attempt]={attempt,ace,mm,outcome,session:{status:pending?'in-progress':'completed',setup:{pin:rec.event.challenges[0].setup.pin}}};
}
for(const [i,event] of weather.entries()){
 for(const [id,name] of [[a,'Avery'],[b,'Blake']]){
  record(event,id,name,i===0?0:3000,{ace:i===0});
  record(event,id,name,50000,{attempt:'02'});
 }
 record(event,c,'Casey',2750);
 record(event,d,'Drew',2751);
 record(event,h,'Harper',i===11?3000:10);
 record(event,j,'Jordan',i===11?null:11,{outcome:i===11?'out':'in-play'});
 record(event,e,'Elliot',i===11?null:10);
 record(event,g,'Gated',100,{hidden:i===11});
}
record(weather[0],a,'Avery',0,{ace:true,attempt:'03'});
record(weather[11],e,'Elliot',0,{ace:true,attempt:'04'});
for(const event of makeTipmasWeatherPilot('test').events){
 const setup=event.challenges[0].setup;
 const c=courseForActivity(event.challenges[0]),p=c.pins.find(p=>p.id===setup.pin);
 const g=landingRead(c.tees.find(t=>t.id===setup.tee),p,c.ground,{bounds:c.greenBounds,contains:(x,z)=>c.surface(x,z)==='green'});
 assert.deepEqual(g.slopes.map(s=>s.label),['Front green','Middle green','Back green'],c.id);
 assert.ok(g.slopes.every(s=>c.surface(s.at.x,s.at.z)==='green'&&/^\d+\.\d$/.test(s.degrees)),c.id);
}
record(weather[0],f,'Elliot',150);
record(weather[1],f,'Elliot',200,{pending:true});
for(const event of calm)record(event,a,'Calm Avery',4500);
storage.setItem(stateKey,JSON.stringify(state));
const stored=storage.getItem(stateKey);
const weatherBoard=board(tipmasWeatherSeriesId,e);
assert.equal(weatherBoard.total,12);
assert.deepEqual(weatherBoard.overall.map(r=>[r.name,r.rank,r.aces,r.played,r.scored,r.averageMm,r.bestMm]),
 [['Avery',1,1,12,12,2750,0],['Blake',1,1,12,12,2750,0],
  ['Harper',3,0,12,12,3110/12,10],['Elliot',4,0,12,12,3110/12,10],['Jordan',5,0,12,12,3121/12,11],
  ['Casey',6,0,12,12,2750,2750],['Drew',7,0,12,12,2751,2751]]);
assert.deepEqual(weatherBoard.inProgress.map(r=>[r.name,r.played,r.scored,r.rank]),
 [['Gated',11,11,undefined],['Elliot',1,1,undefined]]);
assert.deepEqual(weatherBoard.mine,{played:12,scored:12,stillToScore:[]});
const elliot=weatherBoard.overall.find(r=>r.name==='Elliot');
assert.equal(elliot.misses,1);
assert.ok(!('personalBestMm' in elliot));
const day12=api.player(weather[11],'board',{}).leaders;
const waterRow=day12.find(r=>r.name==='Elliot');
assert.equal(waterRow.mm,null);
assert.deepEqual(day12.slice(-3).map(r=>[r.rank,r.mm]),[[3,3000],[6,null],[6,null]]);
assert.deepEqual(day12.slice(-2).map(r=>r.outcome).sort(),['out','water']);
assert.ok(day12.every(r=>!('id' in r)));
const myDay12=api.organizer({action:'series-view',id:tipmasWeatherSeriesId,player:e}).activities.at(-1);
assert.deepEqual(myDay12.myStanding,{rank:6,shown:false});
assert.equal(myDay12.top.length,3);
assert.equal(waterRow.ace,false);
assert.equal(waterRow.personalBestAce,true);
const personal=api.player(weather[11],'player',{player:e});
assert.deepEqual(personal.tournamentShot,{ace:false,mm:null,outcome:'water',penalty:true});
assert.equal(personal.best.ace,true);
assert.deepEqual(board(tipmasWeatherSeriesId,g).mine,{played:11,scored:11,stillToScore:[12]});
assert.deepEqual(board(tipmasSeriesId,a).overall.map(r=>[r.name,r.rank,r.averageMm]),[['Calm Avery',1,4500]]);
assert.deepEqual(api.organizer({action:'series-progress',id:tipmasWeatherSeriesId,player:e}),
 {completed:12,total:12,days:Array.from({length:12},(_,i)=>i+1)});
const daily=api.player(weather[0],'board',{});
assert.equal(daily.leaders.find(r=>r.name==='Avery').ace,true);
assert.equal(daily.leaders.find(r=>r.name==='Avery').attempts,3);
assert.equal(storage.getItem(stateKey),stored,'standings never rewrite existing scores');
// An incomplete player's official shot counts for the benchmark, but a
// hidden/unfinished attempt or a replay never sets it.
record(weather[11],f,'Late Poster',40000);
record(weather[11],g,'Gated',80000,{hidden:true});
storage.setItem(stateKey,JSON.stringify(state));
assert.equal(board(tipmasWeatherSeriesId,e).overall.find(r=>r.name==='Elliot').averageMm,40110/12);
// If nobody has a valid first shot on a hole it is omitted for everyone,
// even if a retry was holed. A miss then still counts toward 12/12.
for(const player of Object.values(state.events[weather[11]].shots)){
 const first=Object.values(player)[0];
 first.mm=null;first.ace=false;first.outcome='water';
}
storage.setItem(stateKey,JSON.stringify(state));
let standings=board(tipmasWeatherSeriesId,e);
assert.equal(standings.holesWithoutDistance,1);
assert.equal(standings.overall.find(r=>r.name==='Elliot').averageMm,10);
assert.equal(standings.mine.scored,12);
// Provisional ranks compare the same two released holes. Future scores do
// not leak, and partial players cannot receive a final rank at closing.
for(const ev of weather.slice(2))state.events[ev].event.opens=now+5000;
storage.setItem(stateKey,JSON.stringify(state));
standings=board(tipmasWeatherSeriesId,f);
assert.equal(standings.required,2);
assert.equal(standings.final,false);
assert.equal(standings.mine.scored,1);
assert.deepEqual(standings.mine.stillToScore,[2]);
assert.equal(standings.overall.find(r=>r.name==='Elliot').scored,2);
assert.deepEqual(api.organizer({action:'series-view',id:tipmasWeatherSeriesId,player:e}).activities[11],{dayNumber:12,opens:now+5000,status:'upcoming'});
now+=5000;
state.series[tipmasWeatherSeriesId].closes=now;
storage.setItem(stateKey,JSON.stringify(state));
standings=board(tipmasWeatherSeriesId,f);
assert.equal(standings.final,true);
assert.equal(standings.required,12);
assert.equal(standings.overall.length,7);
assert.ok(standings.inProgress.every(r=>r.rank===undefined));
console.log('TIPmas ranks official aces first, then exact average and fewer misses. Verified ties, no valid shots, late benchmarks, catch-up, final eligibility, and isolated retries.');
