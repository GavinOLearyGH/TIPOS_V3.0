import assert from 'node:assert/strict';
import {openRehearsal,stateKey} from '../daily-challenge/events/rehearsal.mjs';
import {landingRead} from '../daily-challenge/course/putting-read.mjs';
import {tipmasMissMm} from '../daily-challenge/events/tipmas-standings.mjs';
import {tipmasSeriesId,tipmasWeatherSeriesId,makeTipmasWeatherPilot,courseForActivity} from '../daily-challenge/events/tipmas-pilot.mjs';

const now=Date.UTC(2026,11,26,17),values=new Map();
const storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
const api=openRehearsal({storage,clock:()=>now});
const board=(id,player)=>api.organizer({action:'series-tournament',id,player});
const a='a'.repeat(36),b='b'.repeat(36),c='c'.repeat(36),d='d'.repeat(36),e='e'.repeat(36);
const f='f'.repeat(36),g='0'.repeat(36);
assert.deepEqual(board(tipmasWeatherSeriesId,e).overall,[]);
const state=JSON.parse(storage.getItem(stateKey)),weather=state.series[tipmasWeatherSeriesId].activities;
const calm=state.series[tipmasSeriesId].activities;
function record(event,id,name,mm,{ace=false,hidden=false,pending=false,attempt='01'}={}){
 const rec=state.events[event];
 rec.players[id]={name,hidden};
 rec.shots[id]??={};
 rec.shots[id][attempt]={attempt,ace,mm,outcome:mm===null?'water':'in-play',session:{status:pending?'in-progress':'completed',setup:{pin:rec.event.challenges[0].setup.pin}}};
}
for(const [i,event] of weather.entries()){
 for(const [id,name] of [[a,'Avery'],[b,'Blake']]){
  record(event,id,name,i===0?0:3000,{ace:i===0});
  record(event,id,name,50000,{attempt:'02'});
 }
 record(event,c,'Casey',2750);
 record(event,d,'Drew',2751);
 record(event,e,'Elliot',i===11?null:10);
 record(event,g,'Gated',100,{hidden:i===11});
}
record(weather[0],a,'Avery',0,{ace:true,attempt:'03'});
record(weather[11],e,'Elliot',0,{ace:true,attempt:'04'});
for(const event of makeTipmasWeatherPilot('test').events){
 const setup=event.challenges[0].setup;
 const c=courseForActivity(event.challenges[0]),p=c.pins.find(p=>p.id===setup.pin),b=c.bounds;
 const g=landingRead(c.tees.find(t=>t.id===setup.tee),p,c.ground,{bounds:c.greenBounds,contains:(x,z)=>c.surface(x,z)==='green'});
 assert.deepEqual(g.slopes.map(s=>s.label),['Front green','Middle green','Back green'],c.id);
 assert.ok(g.slopes.every(s=>c.surface(s.at.x,s.at.z)==='green'&&/^\d+\.\d$/.test(s.degrees)),c.id);
 for(const x of [b.minX,b.maxX])for(const z of [b.minZ,b.maxZ])assert.ok(Math.hypot(x-p.x,z-p.z)*1000<tipmasMissMm);
}
record(weather[0],f,'Elliot',150);
record(weather[1],f,'Elliot',200,{pending:true});
for(const event of calm)record(event,a,'Calm Avery',4500);
storage.setItem(stateKey,JSON.stringify(state));
const stored=storage.getItem(stateKey);
const weatherBoard=board(tipmasWeatherSeriesId,e);
assert.equal(weatherBoard.total,12);
assert.deepEqual(weatherBoard.overall.map(r=>[r.name,r.rank,r.aces,r.played,r.scored,r.averageMm,r.bestMm]),
 [['Avery',1,1,12,12,2750,0],['Blake',1,1,12,12,2750,0],['Casey',3,0,12,12,2750,2750],['Drew',4,0,12,12,2751,2751],['Elliot',5,0,12,12,(tipmasMissMm+110)/12,10]]);
assert.deepEqual(weatherBoard.inProgress.map(r=>[r.name,r.played,r.scored,r.rank]),
 [['Gated',11,11,undefined],['Elliot',1,1,undefined]]);
assert.deepEqual(weatherBoard.mine,{played:12,scored:12,stillToScore:[]});
assert.equal(weatherBoard.overall.at(-1).misses,1);
assert.equal(weatherBoard.overall.at(-1).personalBestAce,true);
assert.equal(weatherBoard.overall.at(-1).personalBestMm,0);
const waterRow=api.player(weather[11],'board',{}).leaders.find(r=>r.name==='Elliot');
assert.equal(waterRow.ace,false);
assert.equal(waterRow.mm,tipmasMissMm);
assert.equal(waterRow.personalBestAce,true);
const personal=api.player(weather[11],'player',{player:e});
assert.deepEqual(personal.tournamentShot,{ace:false,mm:tipmasMissMm,outcome:'water',penalty:true});
assert.equal(personal.best.ace,true);
assert.deepEqual(board(tipmasWeatherSeriesId,g).mine,{played:11,scored:11,stillToScore:[12]});
assert.deepEqual(board(tipmasSeriesId,a).overall.map(r=>[r.name,r.rank,r.averageMm]),[['Calm Avery',1,4500]]);
assert.deepEqual(api.organizer({action:'series-progress',id:tipmasWeatherSeriesId,player:e}),
 {completed:12,total:12,days:Array.from({length:12},(_,i)=>i+1)});
const daily=api.player(weather[0],'board',{});
assert.equal(daily.leaders.find(r=>r.name==='Avery').ace,true);
assert.equal(daily.leaders.find(r=>r.name==='Avery').attempts,3);
assert.equal(storage.getItem(stateKey),stored,'standings never rewrite existing scores');
console.log('Overall ranking uses first shots, fixed miss penalties, exact averages, distinct aces, and shared titles. Retry aces stay personal. Calm, weather and daily scores stay separate.');
