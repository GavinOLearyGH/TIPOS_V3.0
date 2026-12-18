import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {stripPhase7,phase7Replacements,stripPhase7Home,phase7HomeReplacements} from './tipdaily-phase7-strip.mjs';
const base='959c90d68b4641769d12f540157412246069b734',pre1='359a274a6a14ffd7c30fc5673a676391ec3ce7c6';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:30*1024*1024});
// Historical Phase 7 path scope is evaluated at its approved release, not at unrelated later product releases.
const phase7Approved='3b9dfc843ccd48d17e03d4099bbd711578c1b0b9';
const changed=git('diff','--name-only',base,phase7Approved).trim().split('\n').filter(Boolean);
const allow=new Set([...Object.keys(phase7Replacements),'tests/tipdaily-phase7-strip.mjs','tests/daily-shared-conditions.mjs','tests/tipdaily-phase6-strip.mjs','tests/tipdaily-phase6-source.mjs','tests/tipdaily-phase2.browser.spec.mjs','tests/tipdaily-phase7-source.mjs','tests/tipdaily-phase7.browser.spec.mjs','tests/tipdaily-phase7.playwright.config.mjs','.github/workflows/tipdaily-phase7-validation.yml','daily-challenge/docs/TIPDaily-Phase7-V1.1.md']);
for(const file of changed)assert.ok(allow.has(file),'Protected file changed: '+file);
const homeBase='6a641043aac1e7c5db287569b3425e9f61446bd1';
const homeAllowed=new Set([...Object.keys(phase7HomeReplacements),'tests/tipdaily-phase7-strip.mjs','tests/tipdaily-phase7-source.mjs','tests/tipdaily-phase2.browser.spec.mjs','tests/tipdaily-phase7.browser.spec.mjs','daily-challenge/docs/TIPDaily-Phase7-V1.1.md']);
for(const file of git('diff','--name-only',homeBase,phase7Approved).trim().split('\n').filter(Boolean))assert.ok(homeAllowed.has(file),'Unapproved Home shortcut file: '+file);
for(const [file,edits] of Object.entries(phase7HomeReplacements)){
 const actual=readFileSync(file,'utf8');for(const [after] of edits)assert.equal(actual.split(after).length,2,file);
 assert.equal(stripPhase7Home(file,actual),git('show',homeBase+':'+file),'Prior verified Phase 7 bytes except Home shortcut: '+file);
}
for(const [file,edits] of Object.entries(phase7Replacements)){
 const actual=readFileSync(file,'utf8');for(const [after] of edits)assert.equal(stripPhase7Home(file,actual).split(after).length,2,file);
 assert.equal(stripPhase7(file,actual),git('show',base+':'+file),'Phase 6 bytes except explicitly audited nav changes: '+file);
}
const js=readFileSync('daily-challenge/daily/tipdaily-home-v1.1.js','utf8');
assert.doesNotMatch(js,/\b(?:fetch|localStorage|sessionStorage|XMLHttpRequest)\s*[.(]/);
const unchanged=['daily-challenge/admin','daily-challenge/core','daily-challenge/course/catalog.mjs','daily-challenge/course/release.json','daily-challenge/events/rehearsal.mjs','daily-challenge/ui','daily-challenge/pin-review'];
for(const path of unchanged)assert.equal(git('diff','--name-only',pre1,'HEAD','--',path).trim(),'','Unchanged from initial presentation baseline: '+path);
const oldManifest=JSON.parse(git('show',pre1+':daily-challenge/manifest.webmanifest')),manifest=JSON.parse(readFileSync('daily-challenge/manifest.webmanifest','utf8'));
for(const key of ['id','scope','start_url','display','background_color','theme_color'])assert.deepEqual(manifest[key],oldManifest[key],key);
const hashes=readFileSync('daily-challenge/identity/README.md','utf8').matchAll(/^\| ([^|]+?) \| ([a-f0-9]{64}) \|$/gm);
let count=0;for(const [,name,expected] of hashes){assert.equal(createHash('sha256').update(readFileSync('daily-challenge/identity/'+name)).digest('hex'),expected,name);count++}assert.equal(count,8);
assert.equal(readFileSync('daily-challenge/daily/tip-shell-v1.1.css','utf8'),readFileSync('coach-phase2a/tip-shell-v1.1.css','utf8'));
console.log('Phase 7 allowlist and exact protected baseline passed; '+changed.length+' paths; crest checksums, manifest identity, admin/core/catalog/UI/pins and shared shell unchanged.');
