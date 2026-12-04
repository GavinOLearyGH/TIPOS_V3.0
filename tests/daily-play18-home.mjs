import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {dayKey,dailySetup} from '../daily-challenge/core/competition.mjs';

const day=dayKey(),yesterday=new Date(Date.parse(day)-86400000).toISOString().slice(0,10);
const forecast={day,sky:'clear',temperature:61,mph:9,gust:16,from:225,recentPrecipMm:0,source:'NWS'};
const setup=dailySetup(day,'eighteen',forecast);
const html=await readFile(new URL('../daily-challenge/index.html',import.meta.url),'utf8');
class Element{
    constructor(){this.children=[];this.textContent='';this.dataset={};this.attributes={};}
    setAttribute(key,value){this.attributes[key]=value;}
    removeAttribute(key){delete this.attributes[key];}
    append(...nodes){this.children.push(...nodes);}
    replaceChildren(...nodes){this.children=nodes;}
    get lastElementChild(){return this.children.at(-1);}
    focus(){}
}
const state=new Map();
globalThis.localStorage={getItem:key=>state.get(key),setItem:(key,value)=>state.set(key,value)};
globalThis.window={addEventListener(){}};
globalThis.setInterval=()=>0;
const session=(kind,date,name,strokes)=>({kind,day:date,setup,status:'completed',name,results:[{strokes}],tieValid:true,tieMM:2896,revision:1});
function mount(url){
    const nodes=new Map([...html.matchAll(/\bid="([^"]+)"/g)].map(([,id])=>[id,new Element()]));
    globalThis.document={documentElement:new Element(),getElementById:id=>nodes.get(id),createElement:()=>new Element()};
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
const home=new URL('../daily-challenge/daily/home.mjs',import.meta.url);

const preview=mount('https://example.github.io/game/daily-challenge/?board=eighteen');
globalThis.fetch=async()=>Response.json(forecast);
state.set('irish-par-nine:'+day,JSON.stringify(session('nine',day,'Nine Golfer',35)));
state.set('irish-par-eighteen:'+yesterday,JSON.stringify(session('eighteen',yesterday,'Yesterday Golfer',68)));
await import(home.href+'?preview-home-test');
await waitFor(()=>preview('eighteen-setup').textContent.includes('9 mph'));
assert.equal(preview('eighteen-card-par').textContent,'Par 70');
assert.equal(preview('play-eighteen').textContent,'Play 18');
assert.equal(preview('tab-eighteen').attributes['aria-pressed'],'true');
assert.match(contents(preview('board-head')),/Hole 16 tee shot/);
assert.doesNotMatch(contents(preview('board-rows')),/Nine Golfer/);
preview('tab-nine').onclick();
assert.match(contents(preview('board-rows')),/Nine Golfer.*35 \(E\)/);
preview('tab-eighteen').onclick();
await preview('play-eighteen').onclick();
const officialURL=new URL(location.href);
assert.equal(officialURL.searchParams.get('mode'),'eighteen');
assert.equal(officialURL.searchParams.get('hole'),'1');
assert(!preview('whats-new').hidden);
preview('board-yesterday').onclick();
assert.match(contents(preview('board-rows')),/Yesterday Golfer.*68 \(-2\)/);
assert.match(preview('board-source').textContent,/browser/);

state.clear();
const live=mount('https://example.com/DailyChallenge/?board=eighteen');
globalThis.fetch=async input=>{
    const url=new URL(input),kind=url.pathname.split('/').at(-1),date=url.searchParams.get('day')??day;
    const leaders=kind==='eighteen'?[{name:date===day?'Live Golfer':'Live Yesterday',total:70,tieValid:true,tieMM:3000}]:[];
    return Response.json({day:kind==='nine'&&date===yesterday?day:date,leaders,total:leaders.length,distribution:[],...(kind==='eighteen'&&date===day?{setup}:{})});
};
await import(home.href+'?shared-home-test');
await waitFor(()=>contents(live('board-rows')).includes('Live Golfer'));
assert.match(live('eighteen-setup').textContent,/9 mph/);
assert.match(live('conditions-summary').textContent,/61°F/);
assert.match(live('board-source').textContent,/Shared leaderboard/);
assert(!live('whats-new').hidden);
live('board-yesterday').onclick();
await waitFor(()=>contents(live('board-rows')).includes('Live Yesterday'));
live('tab-nine').onclick();
assert.match(live('board-source').textContent,/Yesterday’s standings unavailable/);
console.log('Home card launch, distinct preview and shared boards, authoritative weather, and historical-date validation passed.');
