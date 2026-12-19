import test from 'node:test';import assert from 'node:assert/strict';
import {newCompetition,dayKey} from '../daily-challenge/course/releases/0.3.0-8fab16d21f/core/competition.mjs';
import {dailyCandidate,syncDaily,dailyResume,dailyExpiry,previewActivityPage} from '../daily-challenge/daily/activity-resume.mjs';
const now=Date.parse('2026-12-19T16:00:00Z'),day=dayKey(new Date(now)),build='0.3.0-8fab16d21f';
const store=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}};
test('all eligible round kinds preserve existing save bytes and expire at Eastern midnight',()=>{
 const s=store();
 for(const kind of ['three','nine','eighteen']){
  const key='irish-par-'+kind+':'+day,round=newCompetition(day,build,'a'.repeat(32),kind),raw=JSON.stringify(round);
  s.setItem(key,raw);assert.equal(dailyCandidate(s,kind,now).session.id,round.id);
  assert.equal(syncDaily(s,kind,now).resumeId,kind);assert.equal(dailyResume(s,kind,key,now).raw,raw);
  assert.equal(dailyResume(s,kind,key,dailyExpiry(now)),null);assert.equal(s.getItem(key),raw);
  s.setItem(key,JSON.stringify({...round,status:'completed'}));assert.equal(dailyCandidate(s,kind,now),null);assert.equal(dailyResume(s,kind,key,now),null);
 }
 assert.equal(syncDaily(s,null,now),null);assert.equal(dailyExpiry(now),Date.parse('2026-12-20T05:00:00Z'));
 assert.equal(dailyExpiry(Date.parse('2026-03-08T17:00:00Z')),Date.parse('2026-03-09T04:00:00Z'));
});
test('malformed, stale, unsupported builds, Ace and event paths fail closed',()=>{
 const s=store(),key='irish-par-three:'+day,r=newCompetition(day,build,'a'.repeat(32),'three');
 for(const bad of ['bad',JSON.stringify({...r,build:'other'}),JSON.stringify({...r,revision:9}),JSON.stringify({...r,hole:99}),JSON.stringify({...r,day:'2026-12-18'}),JSON.stringify({...r,state:{}})]){s.setItem(key,bad);assert.equal(dailyCandidate(s,'three',now),null);}
 assert.equal(dailyCandidate(s,'ace',now),null);assert.equal(syncDaily({getItem(){throw Error()}},null,now),null);
 for(const url of ['https://www.theirishpar.com/DailyChallenge/','https://gavinolearygh.github.io/TIPOS_V3.0/','https://gavinolearygh.github.io/TIPOS_V3.0/daily-challenge/events/play.html?event=tipmas'])assert.equal(previewActivityPage(new URL(url)),false);
 assert.equal(previewActivityPage(new URL('https://gavinolearygh.github.io/TIPOS_V3.0/daily-challenge/')),true);
});
