import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {dayKey,dailySetup,officialChipStart} from '../daily-challenge/core/competition.mjs';

const day=dayKey(),yesterday=new Date(Date.parse(day)-86400000).toISOString().slice(0,10);
const forecast={day,sky:'clear',temperature:61,mph:9,gust:16,from:225,recentPrecipMm:0,source:'NWS'};
const setup=dailySetup(day,'eighteen',forecast);
const html=await readFile(new URL('../daily-challenge/index.html',import.meta.url),'utf8');
const updates=await readFile(new URL('../daily-challenge/updates.html',import.meta.url),'utf8');
const announcementEdition=html.match(/id="whats-new"[^>]*data-release="([^"]+)"/)[1];
const announcementMarkup=html.match(/<section id="whats-new"[\s\S]*?<\/section>/)[0];
assert.match(announcementMarkup,/<strong>Texas wedge<\/strong> is now available when off the green\. Conditions impact the roll and there is a maximum distance\./);
const announcementTopics=[...announcementMarkup.matchAll(/<li><strong>([^<]+)<\/strong>/g)].map(match=>match[1]);
assert.deepEqual(announcementTopics,['Play all 18 at Springhaven.','Hole 9, rebuilt from the yardage book.',
    'More ways to play the short game.','Read the green before you chip.','Texas wedge','Fresh lineups, shared conditions.',
    'Introducing Driver Overdrive.','See what happened with Patchman.']);
assert.match(announcementMarkup,/Within 50 yards.*Chip &amp; Roll, Chip &amp; Sit, or Chip &amp; Spin.*id="whats-new-chip-availability"/);
const chipAvailabilityFallback=announcementMarkup.match(/<span id="whats-new-chip-availability">([^<]+)<\/span>/)[1];
assert.equal(chipAvailabilityFallback,'Try them in Practice.');
assert.doesNotMatch(announcementMarkup,/December 7/,'The homepage copy is not tied to a published date');
assert.match(announcementMarkup,/Tap <strong>Last shot<\/strong>/);
assert.doesNotMatch(announcementMarkup,/whats-new-example|Overdrive miss/);
assert.match(announcementMarkup,/href="\.\/updates.html"/);
assert.doesNotMatch(html.match(/<footer[\s\S]*?<\/footer>/)[0],/updates\.html/);
assert(updates.includes('id="'+announcementEdition+'"'),'The current home edition is in the archive');
assert.match(updates,/id="springhaven-full-course-v1"/);
assert(updates.indexOf('id="'+announcementEdition+'"')<updates.indexOf('id="driver-overdrive-v1"'),'Newest edition is listed first');
assert.match(updates,/id="driver-overdrive-v1"/,'Earlier editions stay available');
const guideMarkup=html.match(/<section id="guide"[\s\S]*?<\/section>/)[0];
assert.equal((guideMarkup.match(/<svg[^>]+aria-hidden="true"/g)??[]).length,3);
assert.deepEqual([...guideMarkup.matchAll(/<strong>([^<]+)<\/strong>/g)].map(match=>match[1]),
    ['Pull back for power','Slide to aim','Release to swing']);
assert.match(guideMarkup,/slide left to aim right or right to aim left/);
assert.match(guideMarkup,/id="replay-guide"[^>]+hidden/);
class Element{
    constructor(){this.children=[];this.textContent='';this.dataset={};this.attributes={};}
    classList={add(){},remove(){}};
    setAttribute(key,value){this.attributes[key]=value;}
    removeAttribute(key){delete this.attributes[key];}
    append(...nodes){this.children.push(...nodes.map(node=>typeof node==='object'?node:{textContent:String(node),children:[]}));}
    replaceChildren(...nodes){this.children=[];this.append(...nodes);}
    get lastElementChild(){return this.children.at(-1);}
    focus(){}
    showModal(){this.open=true;}
}
const state=new Map();
globalThis.localStorage={getItem:key=>state.get(key),setItem:(key,value)=>state.set(key,value)};
globalThis.window={addEventListener(){}};
globalThis.setInterval=()=>0;
const session=(kind,date,name,strokes)=>({kind,day:date,setup,status:'completed',name,results:[{strokes}],tieValid:true,tieMM:2896,revision:1});
function mount(url){
    const nodes=new Map([...html.matchAll(/\bid="([^"]+)"/g)].map(([,id])=>[id,new Element()]));
    nodes.get('whats-new').dataset.release=announcementEdition;
    nodes.get('whats-new-chip-availability').textContent=chipAvailabilityFallback;
    globalThis.document={documentElement:new Element(),getElementById:id=>nodes.get(id),createElement:()=>new Element(),
        createTextNode:textContent=>({textContent,children:[]})};
    globalThis.location=new URL(url);
    return id=>nodes.get(id);
}
const waitFor=async test=>{
    for(let i=0;i<50;i++){
        if(test())return;
        await new Promise(resolve=>setTimeout(resolve,10));
    }
    assert.fail('Expected home page state did not load');
};
const contents=node=>node.children.length?node.children.map(contents).join(' '):node.textContent;
const badges=node=>[...(node.className==='device-badge'?[node.attributes['aria-label']]:[]),...node.children.flatMap(badges)];
const home=new URL('../daily-challenge/daily/home.mjs',import.meta.url);

const tabNames=[...html.matchAll(/<button id="tab-(ace|three|nine|eighteen)"[^>]*>([^<]+)<\/button>/g)].map(([,kind,label])=>[kind,label]);
assert.deepEqual(tabNames,[['ace','Play 1'],['three','Play 3'],['nine','Play 9'],['eighteen','Play 18']]);
const preview=mount('https://example.github.io/game/daily-challenge/?board=eighteen');
globalThis.fetch=async()=>Response.json(forecast);
state.set('irish-par-nine:'+day,JSON.stringify({...session('nine',day,'Nine Golfer',35),device:'mobile'}));
state.set('irish-par-eighteen:'+yesterday,JSON.stringify(session('eighteen',yesterday,'Yesterday Golfer',68)));
state.set('irish-par-whats-new:driver-overdrive-v1','true');
state.set('irish-par-whats-new:springhaven-course-and-short-game-v1','true');
await import(home.href+'?preview-home-test');
await waitFor(()=>preview('eighteen-setup').textContent.includes('9 mph'));
const summaryLabels=()=>preview('winners-list').children.map(row=>row.children[0].textContent);
const expectedSummaryLabels=['Hole-in-1','Play 3','Play 9','Play 18'];
assert.deepEqual(summaryLabels(),expectedSummaryLabels);
assert.equal(preview('play-ace').textContent,'Play 1');
preview('summary-yesterday').onclick();
assert.equal(preview('summary-yesterday').attributes['aria-pressed'],'true');
assert.deepEqual(summaryLabels(),expectedSummaryLabels);
assert.match(contents(preview('winners-list')),/Yesterday Golfer/);
preview('summary-today').onclick();
assert.equal(preview('summary-today').attributes['aria-pressed'],'true');
assert.deepEqual(summaryLabels(),expectedSummaryLabels);
assert.match(contents(preview('winners-list')),/Nine Golfer/);
assert.deepEqual(badges(preview('winners-list')),['Played on a phone or tablet']);
assert.deepEqual(badges(preview('nine-leader')),['Played on a phone or tablet']);
assert.equal(preview('eighteen-card-par').textContent,'Par 70');
assert.equal(preview('play-eighteen').textContent,'Play 18');
assert.equal(preview('tab-eighteen').attributes['aria-pressed'],'true');
assert.match(contents(preview('board-head')),/Hole 16 tee shot/);
assert.doesNotMatch(contents(preview('board-rows')),/Nine Golfer/);
preview('tab-nine').onclick();
assert.match(contents(preview('board-rows')),/Nine Golfer.*35 \(E\)/);
assert.deepEqual(badges(preview('board-rows')),['Played on a phone or tablet']);
preview('tab-eighteen').onclick();
await preview('play-eighteen').onclick();
const officialURL=new URL(location.href);
assert.equal(officialURL.searchParams.get('mode'),'eighteen');
assert.equal(officialURL.searchParams.get('hole'),'1');
assert(!preview('whats-new').hidden,'Dismissing the previous edition does not hide the new one');
assert.equal(preview('whats-new-chip-availability').textContent,day>=officialChipStart
    ?'Use them in Practice or in ranked Play 3, Play 9, and Play 18.'
    :'Try them in Practice.');
preview('dismiss-whats-new').onclick();
assert.equal(preview('whats-new').hidden,true);
assert.equal(state.get('irish-par-whats-new:'+announcementEdition),'true');
preview('board-yesterday').onclick();
assert.match(contents(preview('board-rows')),/Yesterday Golfer.*68 \(-2\)/);
assert.deepEqual(badges(preview('board-rows')),[],'Do not guess on old scores');
assert.match(preview('board-source').textContent,/browser/);
assert.equal(preview('home-cta').hidden,false);
preview('home-install').onclick();
assert.equal(preview('install-help').open,true);
const savedRounds=[...state];
preview('dismiss-home-install').onclick();
assert.equal(preview('home-cta').hidden,true);
assert.deepEqual([...state].filter(([key])=>key!=='irish-par-home-install-dismissed'),savedRounds);
const reopened=mount('https://example.github.io/game/daily-challenge/');
await import(home.href+'?install-dismissal-reload-test');
assert.equal(reopened('home-cta').hidden,true,'The prompt stays hidden after reload');
assert.equal(reopened('whats-new').hidden,true,'This edition stays dismissed on reload');

state.delete('irish-par-home-install-dismissed');
window.matchMedia=()=>({matches:true,addEventListener(){}});
const installed=mount('https://example.github.io/game/daily-challenge/');
await import(home.href+'?standalone-install-test');
assert.equal(installed('home-cta').hidden,true,'The Home Screen app does not show its install prompt');
delete window.matchMedia;

state.clear();
const live=mount('https://example.com/DailyChallenge/?board=eighteen');
globalThis.fetch=async input=>{
    const url=new URL(input),kind=url.pathname.split('/').at(-1),date=url.searchParams.get('day')??day;
    const leaders=kind==='eighteen'?[{name:date===day?'Live Golfer':'Live Yesterday',total:70,tieValid:true,tieMM:3000,
        device:date===day?'computer':'unknown'}]:[];
    return Response.json({day:kind==='nine'&&date===yesterday?day:date,leaders,total:leaders.length,distribution:[],...(kind==='eighteen'&&date===day?{setup}:{})});
};
await import(home.href+'?shared-home-test');
await waitFor(()=>contents(live('board-rows')).includes('Live Golfer'));
assert.match(live('eighteen-setup').textContent,/9 mph/);
assert.match(live('conditions-summary').textContent,/61°F/);
assert.match(live('board-source').textContent,/Shared leaderboard/);
assert.deepEqual(badges(live('board-rows')),['Played on a computer']);
assert(!live('whats-new').hidden);
live('board-yesterday').onclick();
await waitFor(()=>contents(live('board-rows')).includes('Live Yesterday'));
assert.deepEqual(badges(live('board-rows')),[],'Ignore unrecognized device values');
live('tab-nine').onclick();
assert.match(live('board-source').textContent,/Yesterday’s standings unavailable/);
console.log('Home card launch, distinct preview and shared boards, authoritative weather, historical-date validation and persistent Home Screen prompt dismissal passed.');
