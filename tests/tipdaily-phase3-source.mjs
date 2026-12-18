import {stripPhase6} from './tipdaily-phase6-strip.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const base='54f787a03fb3e8065048b51cd077a85e04d5d2a9';
const old=path=>execFileSync('git',['show',base+':'+path],{encoding:'utf8',maxBuffer:20*1024*1024});
const stripPhase4=value=>value.replace(/\n<link rel="stylesheet" href="[^"]+tipdaily-score-v1\.1\.css\?v=1">/g,'');
const stripPhase5=value=>value.replace(/\n<link rel="stylesheet" href="[^"]+tipdaily-gameplay-v1\.1\.css\?v=1">\n<script defer src="[^"]+tipdaily-gameplay-v1\.1\.js\?v=1"><\/script>/g,'');
const read=path=>stripPhase4(stripPhase5(stripPhase6(path,readFileSync(path,'utf8'))));
const approvedPhase3='b33b0586a36b228752ec94ce980bf945d4f8e3f7';
const files=new Set(["tests/tipdaily-phase2-source.mjs","daily-challenge/course/index.html","daily-challenge/course/cross-country.html","daily-challenge/course/range.html","daily-challenge/course/play.html","daily-challenge/course/releases/0.3.0-8fab16d21f/course/play.html","daily-challenge/daily/tipdaily-journey-v1.1.js","daily-challenge/daily/tipdaily-journey-v1.1.css","tests/tipdaily-phase3.browser.spec.mjs","tests/tipdaily-phase3.playwright.config.mjs","tests/tipdaily-phase3-source.mjs",".github/workflows/tipdaily-phase3-validation.yml","daily-challenge/docs/TIPDaily-Phase3-V1.1.md"]);
for(const file of execFileSync('git',['diff','--name-only',base,approvedPhase3],{encoding:'utf8'}).trim().split('\n').filter(Boolean))assert.ok(files.has(file),'Unexpected file change: '+file);
for(const file of ['daily-challenge/index.html','daily-challenge/daily/tipdaily-home-v1.1.js','daily-challenge/daily/tipdaily-home-v1.1.css','daily-challenge/daily/tipdaily-product-nav.js','daily-challenge/daily/tipdaily-mobile-v1.1.css','daily-challenge/daily/tip-shell-v1.1.css','daily-challenge/course/release.json','daily-challenge/manifest.webmanifest'])assert.equal(read(file),old(file),file);
const release='daily-challenge/course/releases/0.3.0-8fab16d21f/course/play.html';
for(const file of ['daily-challenge/course/play.html','daily-challenge/course/range.html',release])assert.equal(read(file).replace(/\n<link rel="stylesheet" href="[^"]+tipdaily-journey-v1\.1\.css\?v=1">/g,''),old(file),'No game markup change except scoped CSS link');
for(const file of ['daily-challenge/course/index.html','daily-challenge/course/cross-country.html']){
 let actual=read(file).replace(/\n<link rel="stylesheet" href="\.\.\/daily\/tip(?:-shell|daily-mobile|daily-journey)-v1\.1\.css\?v=[^"]+">/g,'');
 actual=actual.replace(/\n<header class="tip-app-header tipdaily-mobile-header"[\s\S]*?<\/header>\n/g,'').replace(/ tipdaily-practice-journey(?: tipdaily-cross-journey)?/,'');
 actual=actual.replace(/<div class="tipdaily-hole-jump" hidden>[\s\S]*?<\/div>\n/,'').replace(/<script defer src="\.\.\/daily\/tipdaily-(?:product-nav|journey-v1\.1)\.js\?v=[^"]+"><\/script>/g,'');
 assert.equal(actual,old(file),'Original selection markup, links, modules and control IDs preserved');
}
const js=read('daily-challenge/daily/tipdaily-journey-v1.1.js');
assert.doesNotMatch(js,/\b(?:fetch|localStorage|sessionStorage|XMLHttpRequest|history\.pushState|location\.href)\b/);
const css=read('daily-challenge/daily/tipdaily-journey-v1.1.css');
assert.doesNotMatch(css,/#scene|\.game-hud|\.hud-status|\.stage\b|\.shot-controls|\.daily-home|tipmas/,'No protected game or homepage selectors');
console.log('Phase 3 source guard passed — approved homepage, shared release engine, course/weather/pins, scoring, event/admin/TIPmas, desktop markup and all other products unchanged; five presentation-only HTML entry points plus navigation/CSS and tests.');
