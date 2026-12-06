import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {attachShotHUD,patchmanDistances} from '../daily-challenge/course/patchman-hud.mjs';

class Element{
    attributes={};
    distance={hidden:true,textContent:''};
    querySelector(selector){assert.equal(selector,'[data-shot-distance]');return this.distance;}
    events={};
    hidden=true;
    addEventListener(type,handler){this.events[type]=handler;}
    setAttribute(name,value){this.attributes[name]=value;}
    focus(){this.focused=true;}
}
const panel=new Element(),toggle=new Element();
toggle.setAttribute('aria-expanded','false');
const hud=attachShotHUD(toggle,panel);
assert.equal(panel.hidden,true);
assert.equal(toggle.hidden,true);
assert.deepEqual(patchmanDistances(),{carry:'—',bounceRoll:'—',total:'—'});
const drive=patchmanDistances({club:'Driver',carry:230*.9144,bounceRoll:8.7*.9144,total:238.7*.9144});
assert.deepEqual(drive,{carry:'230.0 yd',bounceRoll:'8.7 yd',total:'238.7 yd'});
const putt=patchmanDistances({club:'Putter',carry:0,bounceRoll:44*.3048,total:44*.3048});
assert.deepEqual(putt,{carry:'0.0 ft',bounceRoll:'44.0 ft',total:'44.0 ft'});
assert.equal(patchmanDistances({club:'LW',carry:2,bounceRoll:1,total:3}).total,'9.8 ft');
hud.setLastShot(drive.total);
assert.equal(toggle.hidden,false,'Available from the in-game controls without needing fullscreen');
assert.equal(toggle.distance.textContent,'238.7 yd');
assert.equal(toggle.distance.hidden,false);
assert.equal(toggle.attributes['aria-label'],'Last shot · 238.7 yd');
assert.equal(panel.hidden,true,'Never open automatically');
toggle.events.click();
assert.equal(toggle.attributes['aria-expanded'],'true');
assert.equal(panel.hidden,false);
assert.equal(hud.close(true),true);
assert.equal(toggle.focused,true);
assert.equal(toggle.attributes['aria-expanded'],'false');
toggle.events.click();
hud.setBlocked(true);
assert.equal(toggle.hidden,true);
assert.equal(panel.hidden,true);
hud.setBlocked(false);
assert.equal(toggle.hidden,false);
assert.equal(panel.hidden,true);
toggle.events.click();
hud.setLastShot(null);
assert.equal(toggle.hidden,true);
assert.equal(toggle.distance.hidden,true);
assert.equal(panel.hidden,true);

const [play,range]=await Promise.all(['play','range'].map(name=>readFile(new URL('../daily-challenge/course/'+name+'.html',import.meta.url),'utf8')));
assert.match(play,/<div class="hud-status"><span id="hud-hole"[^>]*>.*?<span id="lie">.*?<span id="wind-label".*?<span id="score-label"/);
assert.match(play,/<div class="hud-tip"><strong>TIP Says<\/strong><span class="hud-tip-copy"><span id="distance"><\/span><span id="caddie-read" hidden>/);
assert.match(play,/class="shot-selectors".*?id="club".*?<label id="short-shot-control" hidden><select id="short-shot" aria-label="Shot type">/);
for(const html of [play,range]){
    assert.equal([...html.matchAll(/id="shot-summary"/g)].length,1);
    assert.match(html,/<div class="game-hud">[\s\S]*?<div class="shot-controls">[\s\S]*?id="last-shot-toggle"[^>]*aria-controls="shot-summary"[^>]*hidden[\s\S]*?<section class="shot-summary" id="shot-summary"[^>]*hidden>[\s\S]*?<\/section>\s*<\/div>/);
    assert.match(html,/<span>Last shot<\/span><span data-shot-distance hidden>/);
    assert.match(html,/<h2 id="shot-summary-title">Patchman<\/h2>/);
    assert.doesNotMatch(html,/About this build/);
}
console.log('Course and Range share one in-game Patchman panel, distance formatting, playback blocking and keyboard dismissal.');
