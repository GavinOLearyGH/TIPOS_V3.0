import {stripPhase6} from './tipdaily-phase6-strip.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
// Scope historical Phase 2 release checks to the approved Phase 2 deployment.
// Later phases have their own strict allowlist; the current homepage and shell are still checked below.
const approvedPhase2='54f787a03fb3e8065048b51cd077a85e04d5d2a9';
const base='f7bf7dbbf27688ab7634d29cc5106000e9519a51';
const old=path=>execFileSync('git',['show',base+':'+path],{encoding:'utf8',maxBuffer:20*1024*1024});
const stripPhase4=value=>value.replace(/\n<link rel="stylesheet" href="[^"]+tipdaily-score-v1\.1\.css\?v=1">/g,'');
const path='daily-challenge/index.html',html=stripPhase4(stripPhase6(path,readFileSync(path,'utf8'))),original=old(path);
const onlyAdditions=html.replace('<link rel="stylesheet" href="./daily/tipdaily-home-v1.1.css?v=5">\n','').replace('<script defer src="./daily/tipdaily-home-v1.1.js?v=5"></script>','');
assert.equal(onlyAdditions,original,'Phase 1 markup, scripts, all player controls, metadata and header retained byte-for-byte');
assert.equal(readFileSync('daily-challenge/manifest.webmanifest','utf8'),old('daily-challenge/manifest.webmanifest'));
for(const file of ['daily-challenge/daily/home.mjs','daily-challenge/daily/home-notice.mjs','daily-challenge/daily/tipsn.mjs','daily-challenge/daily/tipdaily-mobile-v1.1.css','daily-challenge/daily/tipdaily-product-nav.js','daily-challenge/daily/tip-shell-v1.1.css'])assert.equal(stripPhase6(file,readFileSync(file,'utf8')),old(file),file);
const enhance=readFileSync('daily-challenge/daily/tipdaily-home-v1.1.js','utf8');
assert.doesNotMatch(enhance,/\b(?:fetch|localStorage|sessionStorage|XMLHttpRequest)\s*[.(]/,'No new data requests or persistent writes');
const allowed=new Set(['daily-challenge/index.html','daily-challenge/daily/tipdaily-home-v1.1.js','daily-challenge/daily/tipdaily-home-v1.1.css','daily-challenge/docs/TIPDaily-Phase2-V1.1.md','tests/tipdaily-phase1.browser.spec.mjs','tests/tipdaily-phase2-source.mjs','tests/tipdaily-phase2.browser.spec.mjs','tests/tipdaily-phase2.playwright.config.mjs','.github/workflows/tipdaily-phase1-validation.yml','.github/workflows/tipdaily-phase2-validation.yml']);
for(const file of execFileSync('git',['diff','--name-only',base,approvedPhase2,'--','daily-challenge','tests/tipdaily-phase1.browser.spec.mjs','tests/tipdaily-phase2*','.github/workflows/tipdaily-phase1-validation.yml','.github/workflows/tipdaily-phase2-validation.yml'],{encoding:'utf8'}).trim().split('\n').filter(Boolean))assert.ok(allowed.has(file),'Unexpected change '+file);
console.log('Phase 2 source guard passed: legacy HTML and Phase 1 shell retained byte-for-byte, no new storage/network, protected gameplay/event/admin/other-product files untouched.');

const prior='ea75adfc0f8e05de245b28d6913d8fd5287cbdb8';
const fromPrior=path=>execFileSync('git',['show',prior+':'+path],{encoding:'utf8',maxBuffer:20*1024*1024});
const changed=new Set(['daily-challenge/index.html','daily-challenge/daily/tipdaily-home-v1.1.js','daily-challenge/daily/tipdaily-home-v1.1.css','daily-challenge/docs/TIPDaily-Phase2-V1.1.md','tests/tipdaily-phase2-source.mjs','tests/tipdaily-phase2.browser.spec.mjs','.github/workflows/tipdaily-phase2-validation.yml']);
for(const file of execFileSync('git',['diff','--name-only',prior,approvedPhase2,'--','daily-challenge','tests/tipdaily-phase1.browser.spec.mjs','tests/tipdaily-phase2*','.github/workflows/tipdaily-phase1-validation.yml','.github/workflows/tipdaily-phase2-validation.yml'],{encoding:'utf8'}).trim().split('\n').filter(Boolean))assert.ok(changed.has(file),'Unexpected refinement change '+file);
const extractCards=js=>js.slice(js.indexOf('  function compactCard('),js.indexOf('  function enter('));
assert.equal(extractCards(enhance),extractCards(fromPrior('daily-challenge/daily/tipdaily-home-v1.1.js')),'Approved card enhancement unchanged');
assert.ok(readFileSync('daily-challenge/daily/tipdaily-home-v1.1.css','utf8').startsWith(fromPrior('daily-challenge/daily/tipdaily-home-v1.1.css')),'Approved CSS retained; refinements only appended');
console.log('Mobile refinement scope passed: compact card function, previous styling and protected code preserved.');

const deployed='ce29e73a5d30069845b12391ef89942a3a2ffbb3';
for(const file of execFileSync('git',['diff','--name-only',deployed,approvedPhase2],{encoding:'utf8'}).trim().split('\n').filter(Boolean))assert.ok(changed.has(file),'Unexpected change to deployed baseline '+file);
const fromDeployed=path=>execFileSync('git',['show',deployed+':'+path],{encoding:'utf8',maxBuffer:20*1024*1024});
assert.ok(readFileSync('daily-challenge/daily/tipdaily-home-v1.1.css','utf8').startsWith(fromDeployed('daily-challenge/daily/tipdaily-home-v1.1.css')),'Deployed CSS preserved');
assert.equal(extractCards(enhance),extractCards(fromDeployed('daily-challenge/daily/tipdaily-home-v1.1.js')));
for(const file of ['daily-challenge/index.html','daily-challenge/daily/tipdaily-home-v1.1.js','daily-challenge/daily/tipdaily-home-v1.1.css'])assert.equal(stripPhase4(stripPhase6(file,readFileSync(file,'utf8'))),execFileSync('git',['show',approvedPhase2+':'+file],{encoding:'utf8',maxBuffer:20*1024*1024}),'Approved Phase 2 homepage remains unchanged: '+file);
console.log('Approved Phase 2 deployment scope and current homepage guard passed.');
