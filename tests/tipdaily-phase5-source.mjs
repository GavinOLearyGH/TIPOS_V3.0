import assert from 'node:assert/strict';
import {stripPhase8Entry} from './tipdaily-phase7-strip.mjs';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const base='2c2fee482d867c1596b3712d8f5fc1a3de696299',read=path=>stripPhase8Entry(path,readFileSync(path,'utf8'));
const old=path=>execFileSync('git',['show',base+':'+path],{encoding:'utf8',maxBuffer:20*1024*1024});
const docs=['daily-challenge/course/play.html','daily-challenge/course/range.html','daily-challenge/course/releases/0.3.0-8fab16d21f/course/play.html','daily-challenge/course/releases/0.3.0-8fab16d21f/course/range.html'];
const allow=new Set([...docs,'daily-challenge/daily/tipdaily-gameplay-v1.1.css','daily-challenge/daily/tipdaily-gameplay-v1.1.js','daily-challenge/docs/TIPDaily-Phase5-V1.1.md','tests/tipdaily-phase3-source.mjs','tests/tipdaily-phase4-source.mjs','tests/tipdaily-phase4.browser.spec.mjs','tests/tipdaily-phase5-source.mjs','tests/tipdaily-phase5.browser.spec.mjs','tests/tipdaily-phase5.playwright.config.mjs','.github/workflows/tipdaily-phase5-validation.yml']);
for(const path of execFileSync('git',['diff','--name-only',base,'dd39ba3a9dd252a707c97c95f709622d5edba10a'],{encoding:'utf8'}).trim().split('\n').filter(Boolean))assert.ok(allow.has(path),'Unexpected file change '+path);
for(const path of docs){
 const prefix=path.includes('/releases/')?'../../../../daily/':'../daily/';
 const additions='\n<link rel="stylesheet" href="'+prefix+'tipdaily-gameplay-v1.1.css?v=1">\n<script defer src="'+prefix+'tipdaily-gameplay-v1.1.js?v=1"></script>';
 assert.equal(read(path).split(additions).length,2,path);
 assert.equal(read(path).replace(additions,''),old(path),path+' legacy markup and script preserved');
}
const js=read('daily-challenge/daily/tipdaily-gameplay-v1.1.js'),css=read('daily-challenge/daily/tipdaily-gameplay-v1.1.css');
assert.doesNotMatch(js,/\b(?:fetch|XMLHttpRequest|localStorage|sessionStorage|location|history|requestAnimationFrame|pointerdown|pointermove|pointerup|touchstart|touchmove|touchend|keydown|keyup)\b/,'No engine, input, storage or network access');
assert.match(css,/@media \(max-width:650px\), \(max-width:960px\) and \(max-height:600px\) and \(orientation:landscape\) and \(pointer:coarse\)/);
assert.doesNotMatch(css,/tipmas|#complete\b|#ace-card\b|\.daily-home|#leaderboard|#tgn\b/);
console.log('Phase 5 source guard passed: only four course/range document additions, scoped mobile chrome, docs and tests. Identical engine, physics, inputs, course, rules, saved data, event/TIPmas, homepage, prior phases and desktop source.');
