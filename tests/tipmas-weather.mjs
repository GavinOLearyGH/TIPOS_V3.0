import assert from 'node:assert/strict';
import {openRehearsal,stateKey} from '../daily-challenge/events/rehearsal.mjs';
import {courseForActivity,makeTipmasPilot,makeTipmasWeatherPilot,nextTipmasActivity,
 tipmasPlayerScope,tipmasSeriesId,tipmasWeatherSeriesId} from '../daily-challenge/events/tipmas-pilot.mjs';
import {tipmasWeatherReadout} from '../daily-challenge/events/tipmas-weather.mjs';
import {createWind} from '../daily-challenge/core/wind.mjs';
import {skyAppearance} from '../daily-challenge/core/sky.mjs';
import {greenStimp} from '../daily-challenge/core/physics.mjs';
import {turfWetness,greenFirmness} from '../daily-challenge/core/daily-weather.mjs';
import {streak} from '../daily-challenge/core/daily-client.mjs';

let now=Date.UTC(2026,11,26,16);
const values=new Map(),storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)},clock=()=>now;
globalThis.localStorage=storage;
storage.setItem('irish-par-three:2026-12-25','{"status":"completed"}');
const build='weather-verification',calm=makeTipmasPilot(build),weather=makeTipmasWeatherPilot(build);
const calmPlayer='a'.repeat(36),weatherPlayer='b'.repeat(36),attempt='1'.repeat(36),retry='2'.repeat(36);
const expected=[
 ['partly cloudy',60,6,225,null,'neutral',11],
 ['partly cloudy',64,5,90,null,'neutral',11],
 ['overcast',66,2,180,null,'soft',11],
 ['clear',74,4,45,null,'firm',12],
 ['overcast',57,6,90,9,'neutral',11],
 ['clear',74,0,0,null,'firm',12],
 ['partly cloudy',67,4,225,8,'neutral',12],
 ['overcast',58,3,0,null,'soft',11],
 ['partly cloudy',55,4,270,null,'soft',10],
 ['overcast',59,8,270,12,'neutral',11],
 ['partly cloudy',62,4,0,null,'neutral',11],
 ['clear',72,6,90,null,'neutral',11]
];
const shots=[
 ['PW',.93,.05,0,0],['3 Wood',.95,-.046],['9 Iron',.95,0],['5 Iron',1,-.035],
 ['9 Iron',.95,-.07,720],['6 Iron',1,0],['4 Iron',.96,.020,7980,0],['7 Iron',1,0,0,0],
 ['4 Hybrid',.975,.08,0,0],['Driver',.975,.105,7620],['Driver',.95,0],['8 Iron',.975,-.07]
];

let api=openRehearsal({storage,clock});
const go=(event,action,player,args={})=>api.player(event.id,action,{player,...args});
const board=event=>api.player(event.id,'board',{});
const series=id=>api.organizer({action:'series-view',id});
const progress=(id,player)=>api.organizer({action:'series-progress',id,player});
const calmFirst=calm.events[0],weatherFirst=weather.events[0];
go(calmFirst,'join',calmPlayer,{name:'Calm golfer'});
const calmScore=go(calmFirst,'shot',calmPlayer,{attempt,shot:{hole:7,club:'GW',power:1,heading:0,position:0,releaseTick:0}}).result;
assert.equal(calmScore.outcome,'in-play');

// Upgrade a browser that only ever saw the calm launch. The new fixtures
// can be added without rewriting even the serialized calm score records.
const stored=JSON.parse(storage.getItem(stateKey));
delete stored.series[tipmasWeatherSeriesId];
for(const event of weather.events)delete stored.events[event.id];
const previous=calm.events.map(({id})=>stored.events[id]);
storage.setItem(stateKey,JSON.stringify(stored));
api=openRehearsal({storage,clock});
assert.deepEqual(progress(tipmasSeriesId,calmPlayer),{completed:1,total:12,days:[1]});
assert.deepEqual(progress(tipmasWeatherSeriesId,weatherPlayer),{completed:0,total:12,days:[]});
assert.equal(board(weatherFirst).attempts,0);
assert.equal(go(weatherFirst,'player',calmPlayer).name,null);
assert.equal(tipmasPlayerScope(calmFirst.id),tipmasSeriesId);
assert.equal(tipmasPlayerScope(weatherFirst.id),tipmasWeatherSeriesId);
assert.equal(new Set([...calm.events,...weather.events].map(e=>e.id)).size,24);
assert.deepEqual(series(tipmasWeatherSeriesId).activities.map(a=>[a.dayNumber,a.status]),
 Array.from({length:12},(_,i)=>[i+1,'live']));
assert.equal(series(tipmasSeriesId).weatherPreview,undefined);
go(weatherFirst,'join',weatherPlayer,{name:'Weather golfer'});
for(const [i,e] of weather.events.entries()){
 const c=calm.events[i],a=e.challenges[0],b=c.challenges[0],s=a.setup,course=courseForActivity(a);
 const [sky,temp,mph,angle,gust,turf,stimp]=expected[i];
 assert.deepEqual([a.holeId,s.tee,s.pin],[b.holeId,b.setup.tee,b.setup.pin]);
 assert.deepEqual([s.weather.sky,s.weather.temperature,Number(s.mph),Number(s.windAngle),s.weather.gust,s.weather.eventTurf,greenStimp(s.speed)],
  [sky,temp,mph,(angle+(course.bearing??0))%360,gust,turf,stimp]);
 assert.equal(s.weather.recentPrecipMm,turf==='soft'?4:0);
 assert.equal(b.setup.windModel,'fixed');
 assert.equal(b.setup.mph,'0');
 assert.equal(s.windModel,gust===null?'fixed':'gust-v3');
 assert.equal(nextTipmasActivity(e.id),weather.events[i+1]?.id??null);
 assert.equal(nextTipmasActivity(c.id),calm.events[i+1]?.id??null);
 const start=go(e,'start',weatherPlayer,{attempt});
 assert.equal(start.name,'Weather golfer');
 assert.equal(start.session.state.windTick,0);
 assert.deepEqual(start.session.setup,s);
 assert.deepEqual(board(e).challenges[0].setup,s);
 const [club,power,off,releaseTick=0,position=.12]=shots[i],pin=course.pins.find(p=>p.id===s.pin),tee=course.tees[0];
 const heading=Math.atan2(pin.z-tee.z,pin.x-tee.x)+off;
 const shot={hole:a.hole,club,power,heading,position,releaseTick};
 const result=go(e,'shot',weatherPlayer,{attempt,shot}).result;
 assert.equal(result.outcome,'in-play',e.activityName);
 assert.ok(result.mm<8000,e.activityName+' has a playable scoring line with the fixed preset');
 assert.equal(course.surface(result.session.state.ball.x,result.session.state.ball.z),'green',e.activityName);
 assert.equal(board(e).leaders[0].name,'Weather golfer');
 if(gust){
  const wind=createWind(s);
  assert.notEqual(wind.sample(0).mph,wind.sample(releaseTick/240).mph);
  assert.equal(wind.sample(releaseTick/240).mph,gust);
  now+=60000;
  const again=go(e,'start',weatherPlayer,{attempt:retry}).session;
  assert.deepEqual(again.setup,s);
  assert.equal(again.state.windTick,0);
  const replay=go(e,'shot',weatherPlayer,{attempt:retry,shot}).result;
  assert.equal(replay.mm,result.mm);
  assert.equal(board(e).attempts,2);
 }
 if(turf==='soft')assert.equal(turfWetness(s.weather),4/15);
 if(turf==='firm')assert.equal(greenFirmness(s.weather),1);
}
assert.deepEqual(tipmasWeatherReadout(weather.events[4].challenges[0].setup),
 {sky:'Overcast · 57°F',wind:'6 mph left to right · Gusts to 9 mph',turf:'Normal · Stimp 11'});
assert.notDeepEqual(skyAppearance(weather.events[0].challenges[0].setup.weather),skyAppearance(calm.events[0].challenges[0].setup.weather));
assert.deepEqual(progress(tipmasWeatherSeriesId,weatherPlayer),
 {completed:12,total:12,days:Array.from({length:12},(_,i)=>i+1)});
assert.equal(go(calmFirst,'start',calmPlayer,{attempt}).result.mm,calmScore.mm);
assert.deepEqual(calm.events.map(({id})=>JSON.parse(storage.getItem(stateKey)).events[id]),previous);
assert.equal(streak('2026-12-26'),1);
assert.deepEqual([...values.keys()].filter(k=>k.startsWith('irish-par-')),['irish-par-three:2026-12-25']);
console.log('All 12 weather presets, actual scoring paths at gust peaks, fixed replays, 12/12, old calm records and the Springhaven streak verified.');
