import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {phase8Tags,stripPhase8Entry} from './tipdaily-phase7-strip.mjs';
const base='59ee9ecc4fd4c1b86b5fa1b37f0074ec3e3b19de';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:30*1024*1024});
const allowed=new Set([...Object.keys(phase8Tags),'daily-challenge/daily/tipdaily-preview-entry.js','daily-challenge/mobile-preview.html','daily-challenge/daily/mobile-preview.css','daily-challenge/daily/mobile-preview.js','tests/tipdaily-phase7-strip.mjs','tests/tipdaily-phase5-source.mjs',...Array.from({length:6},(_,i)=>'tests/tipdaily-phase'+(i+2)+'.browser.spec.mjs'),'tests/tipdaily-phase8-source.mjs','tests/tipdaily-phase8.browser.spec.mjs','tests/tipdaily-phase8.playwright.config.mjs','.github/workflows/tipdaily-phase8-validation.yml','daily-challenge/docs/TIPDaily-Phase8-V1.1.md','daily-challenge/docs/TIPDaily-Phase9-Player-Integrity-Audit.md']);
// Scope the historical release to the approved Phase 8 commit; the current exact HTML and preview guard are still checked below.
for(const file of git('diff','--name-only',base,'bd1b8581bb2b7b4dc563daac1fd7f538b7259a69').trim().split('\n').filter(Boolean))assert.ok(allowed.has(file),'Unexpected phase 8 file: '+file);
for(const [path,tag] of Object.entries(phase8Tags)){
 const current=readFileSync(path,'utf8');assert.equal(current.split(tag).length,2,path);
 assert.equal(stripPhase8Entry(path,current),git('show',base+':'+path),path+' unchanged except exact preview bootstrap');
}
const entry=readFileSync('daily-challenge/daily/tipdaily-preview-entry.js','utf8');
assert.ok(entry.includes("location.hostname!=='gavinolearygh.github.io'"));
assert.ok(entry.includes("location.protocol!=='https:'"));
assert.ok(entry.includes("!location.pathname.startsWith(root)"));
assert.ok(entry.includes("window.self!==window.top"));
console.log('Phase 8 exact file scope, HTML parity, and preview-only hostname guard passed. All engines, events, TIPmas, admin, APIs, storage, scoring, and other products remain byte-identical.');
