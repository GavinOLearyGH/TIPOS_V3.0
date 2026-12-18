import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {stripPhase6,phase6Replacements} from './tipdaily-phase6-strip.mjs';
import {ordinaryEventPresentation,ordinaryEventNotice} from '../daily-challenge/events/ordinary-event-presentation.mjs';
const base='dd39ba3a9dd252a707c97c95f709622d5edba10a';
const read=p=>readFileSync(p,'utf8');
const old=p=>execFileSync('git',['show',base+':'+p],{encoding:'utf8',maxBuffer:20*1024*1024});
const cssPath='daily-challenge/daily/tipdaily-news-events-v1.1.css';
const allowed=new Set([...Object.keys(phase6Replacements),cssPath,'daily-challenge/events/ordinary-event-presentation.mjs','daily-challenge/events/ordinary-event-header.mjs','daily-challenge/docs/TIPDaily-Phase6-V1.1.md',...Array.from({length:4},(_,i)=>'tests/tipdaily-phase'+(i+2)+'-source.mjs'),'tests/tipdaily-phase6-source.mjs','tests/tipdaily-phase6-strip.mjs','tests/tipdaily-phase6.browser.spec.mjs','tests/tipdaily-phase6.playwright.config.mjs','.github/workflows/tipdaily-phase6-validation.yml']);
for(const p of execFileSync('git',['diff','--name-only',base,'959c90d68b4641769d12f540157412246069b734'],{encoding:'utf8'}).trim().split('\n').filter(Boolean))assert.ok(allowed.has(p),'Unexpected modification '+p);
for(const [p,replacements] of Object.entries(phase6Replacements)){
 for(const [from] of replacements)assert.equal(read(p).split(from).length,2,p+' expected exact presentation addition');
 assert.equal(stripPhase6(p,read(p)),old(p),p+' existing engine, schedule, publishing, scoring, and markup byte-identical');
}
const canonical=old('daily-challenge/index.html').match(/<header class="tip-app-header tipdaily-mobile-header"[\s\S]*?<\/header>/)[0]
 .replace('class="tip-app-header tipdaily-mobile-header" id="tipdaily-home"','class="tip-app-header tipdaily-event-product-header" style="display:none"').replace('href="#tipdaily-home"','href="../"');
assert.ok(read('daily-challenge/events/ordinary-event-header.mjs').includes(canonical),'Exact approved header and product menu retained, only home link adapted');
const css=read(cssPath);
assert.match(css,/@media \(max-width:650px\), \(max-width:960px\) and \(max-height:600px\) and \(orientation:landscape\) and \(pointer:coarse\)/);
const stripped=css.replace(/\/\*[\s\S]*?\*\//g,'');
for(const match of stripped.matchAll(/(?:^|[{}])\s*([^{}]+)\{/g)){
 const selector=match[1].trim();if(selector.startsWith('@media'))continue;
 assert.match(selector,/^(?:\.tipdaily-mobile-home |body\.event-player\.tipdaily-standard-event|\.tipdaily-standard-event(?:\.tipdaily-has-event-header)? )/);
}
assert.doesNotMatch(css,/#scene|\.game-hud|\.challenge-card|\.practice-card|\.event-admin|\.tipmas-series|\.tipmas-activity|\.tipmas-promo/);
const baseURL='https://gavinolearygh.github.io/TIPOS_V3.0/daily-challenge/';
for(const item of [{pilot:true},{tipmas:true},{cover:'tipmas'},{seriesCover:'tipmas'},{name:'TIPmas Two-Hole Challenge'},{link:{site:'tipmas'}},{link:{series:'ser-'+'2912'.padStart(36,'0')}},{seriesId:'ser-'+'12'.padStart(36,'0')}])assert.equal(ordinaryEventPresentation(item),false);
assert.equal(ordinaryEventPresentation({name:'Springhaven Charity Event'}),true);
assert.equal(ordinaryEventNotice({theme:'classic',title:'Springhaven Event',url:'events/?event=evt-123'},baseURL),true);
assert.equal(ordinaryEventNotice({theme:'classic',title:'TIPmas',url:'events/?event=evt-123'},baseURL),false);
assert.equal(ordinaryEventNotice({theme:'classic',title:'News',url:'../'},baseURL),false);
assert.equal(ordinaryEventNotice({theme:'tipmas',url:'events/?event=evt-123'},baseURL),false);
console.log('Phase 6 scope guard passed: only presentation hooks, scoped CSS and QA; all data, algorithms, gameplay, admin, TIPmas and prior-phase files preserved.');
