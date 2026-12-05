import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {attachFullscreenShotHUD,patchmanDistances} from '../daily-challenge/course/fullscreen-shot-hud.mjs';

class Element{
    children=[];
    attributes={};
    events={};
    hidden=false;
    nextSibling=null;
    parentNode=null;
    append(child){this.insertBefore(child,null);}
    insertBefore(child,next){
        if(child.parentNode)child.parentNode.children=child.parentNode.children.filter(item=>item!==child);
        child.parentNode=this;
        this.children.splice(next?this.children.indexOf(next):this.children.length,0,child);
    }
    addEventListener(type,handler){this.events[type]=handler;}
    setAttribute(name,value){this.attributes[name]=value;}
    focus(){this.focused=true;}
}
const main=new Element(),stage=new Element(),panel=new Element(),help=new Element(),toggle=new Element();
main.append(stage);main.append(panel);main.append(help);panel.nextSibling=help;
toggle.hidden=true;
toggle.setAttribute('aria-expanded','false');
const hud=attachFullscreenShotHUD(stage,toggle,panel);
assert.equal(panel.parentNode,main);
assert.equal(panel.hidden,false);
hud.setExpanded(true);
assert.equal(panel.parentNode,stage);
assert.equal(panel.hidden,true);
assert.equal(toggle.hidden,true);
assert.deepEqual(patchmanDistances(),{carry:'—',bounceRoll:'—',total:'—'});
const drive=patchmanDistances({club:'Driver',carry:230*.9144,bounceRoll:8.7*.9144,total:238.7*.9144});
assert.deepEqual(drive,{carry:'230.0 yd',bounceRoll:'8.7 yd',total:'238.7 yd'});
const putt=patchmanDistances({club:'Putter',carry:0,bounceRoll:44*.3048,total:44*.3048});
assert.deepEqual(putt,{carry:'0.0 ft',bounceRoll:'44.0 ft',total:'44.0 ft'});
assert.equal(patchmanDistances({club:'LW',carry:2,bounceRoll:1,total:3}).total,'9.8 ft');
hud.setLastShot(drive.total);
assert.equal(toggle.hidden,false);
assert.equal(toggle.textContent,'Last · 238.7 yd');
assert.equal(toggle.attributes['aria-label'],'Last shot · 238.7 yd');
assert.equal(panel.hidden,true,'Never open automatically');
toggle.events.click();
assert.equal(toggle.attributes['aria-expanded'],'true');
assert.equal(panel.hidden,false);
hud.setExpanded(true);
assert.equal(panel.hidden,false,'Repeated fullscreen state does not close an open panel');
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
hud.setExpanded(false);
assert.equal(toggle.hidden,true);
assert.equal(panel.hidden,false);
assert.deepEqual(main.children,[stage,panel,help]);
hud.setExpanded(true);
assert.equal(toggle.hidden,false);
assert.equal(panel.hidden,true);
toggle.events.click();
hud.setLastShot(null);
assert.equal(toggle.hidden,true);
assert.equal(panel.hidden,true);

const html=await readFile(new URL('../daily-challenge/course/play.html',import.meta.url),'utf8');
assert.match(html,/<div class="hud-status"><span id="hud-hole"[^>]*>.*?<span id="lie">.*?<span id="wind-label".*?<span id="score-label"/);
assert.match(html,/<div class="hud-tip"><strong>TIP Says<\/strong><span class="hud-tip-copy"><span id="distance"><\/span><span id="caddie-read" hidden>/);
assert.match(html,/id="last-shot-toggle"[^>]*aria-controls="shot-summary"[^>]*hidden/);
assert.match(html,/class="shot-selectors".*?id="club".*?<label id="short-shot-control" hidden><select id="short-shot" aria-label="Shot type">/);
assert.equal([...html.matchAll(/id="shot-summary"/g)].length,1);
console.log('Fullscreen hole label, shared Patchman panel, shot formatting, playback blocking, reset and exit passed.');
