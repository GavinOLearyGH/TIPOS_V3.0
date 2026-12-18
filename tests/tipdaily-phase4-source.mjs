import {stripPhase6} from './tipdaily-phase6-strip.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const stripPhase5=value=>value.replace(/\n<link rel="stylesheet" href="[^"]+tipdaily-gameplay-v1\.1\.css\?v=1">\n<script defer src="[^"]+tipdaily-gameplay-v1\.1\.js\?v=1"><\/script>/g,'');
const approvedPhase4='2c2fee482d867c1596b3712d8f5fc1a3de696299';
const base='b33b0586a36b228752ec94ce980bf945d4f8e3f7',old=path=>execFileSync('git',['show',base+':'+path],{encoding:'utf8',maxBuffer:20*1024*1024}),read=path=>stripPhase5(stripPhase6(path,readFileSync(path,'utf8')));
const allow=new Set(["daily-challenge/daily/tipdaily-score-v1.1.css","daily-challenge/index.html","daily-challenge/course/play.html","daily-challenge/course/releases/0.3.0-8fab16d21f/course/play.html","tests/tipdaily-phase2-source.mjs","tests/tipdaily-phase3-source.mjs","daily-challenge/docs/TIPDaily-Phase4-V1.1.md","tests/tipdaily-phase4.browser.spec.mjs","tests/tipdaily-phase4.playwright.config.mjs",".github/workflows/tipdaily-phase4-validation.yml","tests/tipdaily-phase4-source.mjs"]);
for(const file of execFileSync('git',['diff','--name-only',base,approvedPhase4],{encoding:'utf8'}).trim().split('\n').filter(Boolean))assert.ok(allow.has(file),'Unexpected change: '+file);
for(const [file,href] of [
 ['daily-challenge/index.html','./daily/tipdaily-score-v1.1.css?v=1'],
 ['daily-challenge/course/play.html','../daily/tipdaily-score-v1.1.css?v=1'],
 ['daily-challenge/course/releases/0.3.0-8fab16d21f/course/play.html','../../../../daily/tipdaily-score-v1.1.css?v=1']
]){
 const link='\n<link rel="stylesheet" href="'+href+'">';
 assert.equal(read(file).split(link).length,2,file+' has one stylesheet addition');
 assert.equal(read(file).replace(link,''),old(file),file+' remains identical apart from stylesheet link');
}
const css=read('daily-challenge/daily/tipdaily-score-v1.1.css');
assert.match(css,/^\/\*[\s\S]*?\*\/\s*@media \(max-width:650px\), \(max-width:960px\) and \(max-height:600px\) and \(orientation:landscape\) and \(pointer:coarse\)/);
assert.doesNotMatch(css,/#scene|\.game-hud|\.stage\b|\.shot-controls|\.tipmas|#pin-watch|\.challenge-card|\.practice-card|#range-settings/);
for(const file of ['daily-challenge/daily/tipdaily-home-v1.1.js','daily-challenge/daily/tipdaily-home-v1.1.css','daily-challenge/daily/tipdaily-journey-v1.1.css','daily-challenge/daily/tipdaily-journey-v1.1.js','daily-challenge/course/index.html','daily-challenge/course/cross-country.html','daily-challenge/course/range.html','daily-challenge/course/release.json','daily-challenge/manifest.webmanifest','daily-challenge/course/ace-card.mjs','daily-challenge/course/releases/0.3.0-8fab16d21f/course/ace-card.mjs','daily-challenge/course/releases/0.3.0-8fab16d21f/course/play.mjs','daily-challenge/daily/tgn-story-view.mjs','daily-challenge/daily/tgn-scorecard.mjs','daily-challenge/daily/home.mjs','daily-challenge/ui/leaderboard.mjs'])assert.equal(read(file),old(file),file);
console.log('Phase 4 protection guard passed: only the three stylesheet links, one mobile CSS file, docs, and tests; game, TIPmas, administration, PWA, TGN, ranking, posting and achievement code unchanged.');
