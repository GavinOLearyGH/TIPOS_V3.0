import assert from 'node:assert/strict';
import {dailyConditions,dailySetup,dailyAceSetup,dayKey,newCompetition,restoreCompetitionRound,sharedConditionsStart} from '../daily-challenge/core/competition.mjs';
import {challengeWeather,practiceConditions,startOfficial,write} from '../daily-challenge/core/daily-client.mjs';
import {turfWetness,greenFirmness} from '../daily-challenge/core/daily-weather.mjs';
import {createWind} from '../daily-challenge/core/wind.mjs';
import {createConnectedCourse} from '../daily-challenge/course/connected-view.mjs';

const day=sharedConditionsStart;
const modes=['ace','three','nine','eighteen'];
const options={day,sky:'partly cloudy',temperature:62,mph:8,gust:17,from:225,recentPrecipMm:0,source:'NWS'};
const wet={...options,sky:'rain',recentPrecipMm:12};
const justConditions=({tee,pin,cup,...conditions})=>conditions;
const without=kind=>kind==='ace'?dailyAceSetup('2026-12-04'):dailySetup('2026-12-04',kind);
assert.notEqual(without('ace').stimp,without('three').stimp,'Older schedules still reproduce original conditions');
assert.equal(dayKey(new Date('2026-12-05T04:59:59Z')),'2026-12-04');
assert.equal(dayKey(new Date('2026-12-05T05:00:00Z')),day);
for(const weather of [undefined,options,wet]){
    const setup=dailyConditions(day,weather);
    for(const kind of modes){
        const attempt=newCompetition(day,'build','attempt',kind,weather);
        assert.deepEqual(justConditions(attempt.setup),setup);
        const round=restoreCompetitionRound(attempt);
        assert.equal(round.settings.greenSpeed,Number(setup.speed));
        assert.equal(round.settings.firmness,greenFirmness(weather));
        assert.equal(round.settings.wetness,turfWetness(weather));
    }
    const wind=createWind(setup);
    const sample=wind.sample(2,0),turned=wind.sample(2,90);
    assert.equal(turned.mph,sample.mph);
    assert.notEqual(turned.x,sample.x,'The same wind is felt differently on different headings');
}
assert.equal(dailyAceSetup(day,options).pin,'center');
assert.equal(dailySetup(day,'nine',options).tee,'rawlins');

const NativeDate=Date;
globalThis.Date=class extends NativeDate{
    constructor(...args){super(...(args.length?args:[day+'T18:00:00Z']));}
    static now(){return NativeDate.parse(day+'T18:00:00Z');}
};
const storage=new Map();
globalThis.localStorage={getItem:key=>storage.get(key)??null,setItem:(key,val)=>storage.set(key,val)};
globalThis.location=new URL('https://test.github.io/daily-challenge/');
assert.equal(dayKey(),day);
const requests=[];
globalThis.fetch=async url=>{
    requests.push(String(url));
    // This historical preview day predates daily pin sheets. Cache the 404 as well as weather.
    if(new URL(url).pathname.includes('/pins/'))return new Response(null,{status:404});
    return Response.json(options);
};
const attempts=await Promise.all(modes.map(kind=>startOfficial(kind)));
assert.equal(requests.length,2,'Exactly one weather request and one historical pin-sheet request');
assert.equal(requests.filter(url=>new URL(url).pathname.includes('/pins/')).length,1);
assert(attempts.every(attempt=>attempt.setup.weather.gust===17));
assert.deepEqual(await practiceConditions(day),dailyConditions(day,options));
assert.deepEqual(await challengeWeather(day),options);
assert(storage.has('irish-par-springhaven-weather:'+day));

const saved=attempts[0],oldSetup={...saved.setup,speed:'.8',stimp:9};
write('irish-par-ace:'+day,{...saved,build:'older-build',setup:oldSetup});
assert.deepEqual((await startOfficial('ace')).setup,oldSetup,'A saved official attempt never adopts the new conditions');

const fallbackDate='2026-12-06';
globalThis.fetch=async()=>new Response(null,{status:404});
assert.deepEqual(await practiceConditions(fallbackDate),dailyConditions(fallbackDate));
globalThis.fetch=async()=>assert.fail('The daily fallback is frozen after a forecast 404');
assert.equal(await challengeWeather(fallbackDate),null);

globalThis.location=new URL('https://example.com/DailyChallenge/');
const pinSheet={day,id:'springhaven-pins-v1:'+day,pins:Object.fromEntries(Array.from({length:18},(_,i)=>{
    const pin=createConnectedCourse(i+1).pins[0];return [i+1,{id:pin.id,label:pin.name??pin.label??pin.id,x:pin.x,z:pin.z}];
}))};
const authority={...dailyConditions(day,wet),pinSheet};
let fetched=0;
globalThis.fetch=async url=>{
    assert.equal(new URL(url).pathname,'/DailyChallenge/api/eighteen');fetched++;
    return Response.json({day,leaders:[],setup:{tee:'rawlins',...authority}});
};
assert.deepEqual(await practiceConditions(day),authority);
assert.deepEqual(await practiceConditions(day),authority);
assert.equal(fetched,1,'Live practice preserves the authoritative setup across holes');
console.log('Shared official conditions, preview weather lock, fixed fallback, live practice setup and saved rounds verified.');
