import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {makeScoring} from '../daily-challenge/events/scoring.mjs';
import {eventServer} from '../daily-challenge/events/server.mjs';
import {toInstant} from '../daily-challenge/events/time.mjs';
import {aceCardData} from '../daily-challenge/course/ace-card.mjs';

const zone='America/New_York',openLocal='2026-12-08T09:00',closeLocal='2026-12-08T17:00';
let now=toInstant(openLocal,zone)-1;
assert.throws(()=>toInstant('2026-11-01T01:25',zone),/unambiguous/);
assert.throws(()=>toInstant('2026-03-08T02:25',zone),/unambiguous/);
const secret='unit-test-organizer-token',origin='https://gavinolearygh.github.io';
const work=mkdtempSync(join(tmpdir(),'tip-one-day-'));
const options={file:join(work,'events.sqlite'),adminToken:secret,clock:()=>now};
let scoring,server,url;
async function connect(){
 scoring=makeScoring(options);server=eventServer({scoring,origins:[origin]});
 server.listen(0,'127.0.0.1');await once(server,'listening');
 url='http://127.0.0.1:'+server.address().port+'/event-api/';
}
async function disconnect(){
 server.close();await once(server,'close');scoring.close();
}
await connect();
async function call(path,data,{auth=false,expected=200}={}){
 const response=await fetch(url+path,{method:data?'POST':'GET',headers:{Origin:origin,...(data?{'Content-Type':'application/json'}:{}),...(auth?{Authorization:'Bearer '+secret}:{})},body:data?JSON.stringify(data):undefined});
 const result=await response.json();assert.equal(response.status,expected,JSON.stringify(result));return result;
}
const admin=(action,data={},expected=200)=>call('admin',{action,...data},{auth:true,expected});
const route=(event,action,body,expected)=>call('events/'+event.id+'/'+action,body,{expected});
const player='a'.repeat(36),player2='b'.repeat(36);
const attempt=n=>String(n).padStart(36,'0');
const baseShot={hole:6,club:'4 Iron',power:.69,heading:-.027930008897867023,position:0,releaseTick:0};
try{
 assert.equal((await fetch(url+'health',{headers:{Origin:'https://other.example'}})).status,403);
 assert.equal((await fetch(url+'health')).status,200);
 await call('admin',{action:'list'},{expected:401});
 const input={name:'Springhaven No. 6',brand:'Springhaven',hole:6,tee:'forward',pin:'middle',zone,openLocal,closeLocal,mph:0,angle:0,speed:1,firmness:'neutral'};
 const draft=await admin('save',input);
 assert.equal(draft.status,'draft');
 assert.equal((await admin('preview',{id:draft.id})).session.hole,6);
 await route(draft,'board',undefined,404);
 const event=await admin('publish',{id:draft.id});
 assert.equal(event.status,'upcoming');
 await route(event,'join',{player,name:'Gavin'},409);
 await admin('save',{...input,id:event.id},409);
 now++;
 for(const [id,name] of [[player,'Gavin'],[player2,'Second phone']])await route(event,'join',{player:id,name});
 const water=await route(event,'shot',{player,attempt:attempt(1),shot:{...baseShot,power:.5}});
 assert.equal(water.result.outcome,'water');
 assert.equal((await route(event,'board')).leaders.length,0);
 const ace=await route(event,'shot',{player,attempt:attempt(2),shot:baseShot});
 assert.equal(ace.result.ace,true);
 assert.equal(aceCardData({last:ace.result.last,strokes:1,penalties:0,pin:{x:187.578,z:37.026},hole:6,par:3,mode:'ace',day:'2026-12-08',event:event.name}).mode,event.name);
 const near=await route(event,'shot',{player:player2,attempt:attempt(1),shot:{...baseShot,power:.706}});
 assert.ok(near.result.mm>0,JSON.stringify(near.result));
 assert.deepEqual((await route(event,'board')).leaders.map(r=>r.name),['Gavin','Second phone']);
 assert.equal((await route(event,'shot',{player,attempt:attempt(2),shot:baseShot})).attempts,2);
 assert.equal((await route(event,'board')).attempts,3);
 await disconnect();await connect();
 assert.equal((await admin('list')).events[0].id,event.id);
 assert.deepEqual((await route(event,'board')).leaders.map(r=>r.name),['Gavin','Second phone']);
 assert.equal((await route(event,'board')).attempts,3);
 await admin('moderate',{id:event.id,player,hidden:true});
 assert.equal((await route(event,'board')).leaders[0].name,'Second phone');
 await admin('moderate',{id:event.id,player,hidden:false});
 assert.match((await admin('csv',{id:event.id})).csv,/Gavin/);
 const copy=await admin('duplicate',{id:event.id});
 assert.equal(copy.status,'draft');assert.notEqual(copy.id,event.id);assert.notEqual(copy.challenges[0].id,event.challenges[0].id);
 const charity=await admin('save',{...input,id:copy.id,name:'Charity test',maxAttempts:'3'});
 await admin('publish',{id:charity.id});
 assert.equal((await route(charity,'board')).attempts,0);
 await route(charity,'join',{player,name:'Gavin'});
 for(let n=1;n<=3;n++)assert.equal((await route(charity,'shot',{player,attempt:attempt(n),shot:baseShot})).remaining,3-n);
 await route(charity,'shot',{player,attempt:attempt(4),shot:baseShot},409);
 assert.equal((await route(event,'board')).attempts,3);
 now=toInstant(closeLocal,zone);
 assert.equal((await route(event,'board')).status,'closed');
 await route(event,'shot',{player,attempt:attempt(4),shot:baseShot},409);
 assert.equal((await route(event,'start',{player,attempt:attempt(2)})).session.status,'completed');
 console.log('One-day event verified: isolated API, admin authorization, schedule, real Hole 6 ace, hazard, two clients, idempotency, moderation, CSV, restart persistence and clean three-shot duplicate.');
}finally{await disconnect();rmSync(work,{recursive:true,force:true});}
