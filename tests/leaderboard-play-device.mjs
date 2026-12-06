import assert from 'node:assert/strict';
import {playDevice,recordedPlayDevice} from '../daily-challenge/core/play-device.mjs';
import {dayKey,newCompetition} from '../daily-challenge/core/competition.mjs';
import {publishThree,read,sessionKey,submitOfficialShot} from '../daily-challenge/core/daily-client.mjs';

for(const [userAgent,maxTouchPoints,expected] of [
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)',5,'mobile'],
    ['Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)',5,'mobile'],
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',5,'mobile'],
    ['Mozilla/5.0 (Linux; Android 15; Pixel 9)',5,'mobile'],
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64)',10,'computer'],
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',0,'computer'],
    ['Mozilla/5.0 (X11; CrOS x86_64 15300.0.0)',10,'computer'],
    ['',0,null],
])assert.equal(playDevice({userAgent,maxTouchPoints}),expected);
assert.equal(playDevice({userAgentData:{platform:'Android',mobile:false},userAgent:'Linux'}),'mobile');
assert.equal(recordedPlayDevice('mobile'), 'mobile');
assert.equal(recordedPlayDevice('desktop'),null);
assert.equal(recordedPlayDevice({type:'mobile'}),null);

const state=new Map();
globalThis.localStorage={getItem:key=>state.get(key),setItem:(key,value)=>state.set(key,value)};
globalThis.location=new URL('https://example.github.io/TIPOS/daily-challenge/');
const day=dayKey(),build='test-build';
const shot=(session,device)=>({hole:session.hole,club:'9 Iron',power:.4,heading:0,position:0,
    releaseTick:session.state.windTick,device});
const ace=newCompetition(day,build,'ace-id','ace');
assert.equal(ace.device,undefined,'Opening an attempt does not identify a device');
await assert.rejects(()=>submitOfficialShot(ace,{...shot(ace,'mobile'),position:2}),/Invalid official shot/);
assert.equal(read(sessionKey(ace)),null,'A rejected shot does not record the badge');
const completed=await submitOfficialShot(ace,shot(ace,'mobile'));
assert.equal(completed.device,'mobile');
assert(!Object.hasOwn(completed.shots[0],'device'),'Classification stays separate from shot physics');
assert.equal((await publishThree(completed,'Mobile Golfer')).device,'mobile');
assert.equal(read(sessionKey(ace)).device,'mobile');

const nine=newCompetition(day,build,'nine-id','nine');
const first=await submitOfficialShot(nine,shot(nine,'computer'));
const second=await submitOfficialShot(first,shot(first,'mobile'));
assert.equal(second.device,'computer','Later shots cannot change the first-shot badge');
const old=await submitOfficialShot(nine,shot(nine,'unknown'));
assert.equal((await submitOfficialShot(old,shot(old,'mobile'))).device,undefined,'No inference for older rounds');

globalThis.location=new URL('https://example.com/DailyChallenge/');
globalThis.fetch=async(_url,{body})=>{
 const data=JSON.parse(body);
 assert(!Object.hasOwn(data.shot,'device'),'Static preview release does not change the existing shared scoring API');
 return Response.json({...nine,revision:1});
};
await submitOfficialShot(nine,shot(nine,'computer'));
console.log('Device badges distinguish mobile, desktop and unknown. The first accepted preview shot sets the badge; official scoring inputs are unchanged.');
