import assert from 'node:assert/strict';
import {dayKey} from '../daily-challenge/core/competition.mjs';

class Element{
    constructor(){this.options=[];this.value='';this.children=[];this.handlers={};this.dataset={};}
    add(option){if(!this.options.length)this.value=option.value;this.options.push(option);}
    append(...elements){this.children.push(...elements);}
    setAttribute(){}
    addEventListener(event,fn){this.handlers[event]=fn;}
    get selectedOptions(){return this.options.filter(option=>this.value===option.value);}
}
class Card extends Element{
    constructor(){super();this.parts=new Map();}
    querySelector(selector){
        if(!this.parts.has(selector)){
            const element=new Element();
            const label=new Element();
            element.closest=()=>label;
            this.parts.set(selector,element);
        }
        return this.parts.get(selector);
    }
}
globalThis.Option=class {constructor(text,value){this.text=text;this.value=String(value);}};
const elements=new Map();
const element=id=>{
    if(!elements.has(id))elements.set(id,new Element());
    return elements.get(id);
};
for(const [id,values] of [['practice-weather',['clear','rain']],['practice-condition-mode',['today','custom']]]){
    for(const value of values)element(id).add(new Option(value,value));
}
const cards=[];
element('hole-template').content={cloneNode(){const card=new Card();cards.push(card);return card;}};
globalThis.document={documentElement:new Element(),getElementById:element,createElementNS:()=>new Element()};
globalThis.location=new URL('https://example.github.io/Game/daily-challenge/course/');
const stored=new Map([['irish-par-theme','irish-par']]);
globalThis.sessionStorage={getItem:key=>stored.get(key)??null,setItem:(key,value)=>stored.set(key,value)};
globalThis.localStorage={getItem:()=>null,setItem(){}};
const day=dayKey();
const pins=Object.fromEntries(Array.from({length:18},(_,index)=>[index+1,{id:'sample',label:'Sample',x:1,z:1}]));
globalThis.fetch=async url=>String(url).includes('/pins/')
    ?Response.json({day,id:'springhaven-pins-v1:'+day,pins})
    :Response.json({day,sky:'rain',temperature:61,mph:9,gust:16,from:225,recentPrecipMm:12,source:'NWS'});
await import('../daily-challenge/course/home.mjs');
for(let i=0;i<50&&!element('practice-summary').textContent.includes('9 mph');i++){
    await new Promise(resolve=>setTimeout(resolve,10));
}
assert.match(element('practice-summary').textContent,/9 mph/);
assert.equal(element('practice-custom-conditions').hidden,true);
assert.equal(cards.length,18);
assert.equal(document.documentElement.dataset.clubTheme,'springhaven','An old automatic green theme is not a user choice');
const overviewLink=new URL(element('practice-overview').href);
assert.equal(overviewLink.searchParams.get('overview'),'1');
assert.equal(overviewLink.searchParams.get('theme'),'springhaven','The Drone View link carries the Practice theme');
const link=()=>new URL(cards[0].querySelector('.play-hole').href).searchParams;
assert.equal(link().get('theme'),'springhaven');
assert.equal(link().get('conditions'),day);
assert.equal(link().has('pin'),false,'Choose a Hole defaults to the daily cup');
const pin=cards[0].querySelector('.practice-pin');
assert.equal(pin.options[0].text,'Today’s pin');
pin.value=pin.options[1].value;
pin.onchange();
assert.equal(link().get('pin'),pin.value,'An explicitly selected practice cup stays in the link');
pin.value='';
pin.onchange();
assert.equal(link().has('mph'),false,'Today’s Conditions stays linked to the full daily setup, not rounded controls');

element('practice-condition-mode').value='custom';
element('practice-mph').value='2';
element('practice-weather').value='clear';
element('practice-settings').handlers.input();
assert.equal(element('practice-custom-conditions').hidden,false);
assert.match(element('practice-summary').textContent,/Custom/);
assert.equal(link().has('conditions'),false);
assert.equal(link().get('mph'),'2');
assert.equal(link().get('weather'),'clear');

element('practice-condition-mode').value='today';
element('practice-settings').handlers.input();
assert.equal(element('practice-custom-conditions').hidden,true);
assert.equal(link().get('conditions'),day);
assert.equal(link().has('mph'),false);
console.log('Practice defaults to the complete daily snapshot and Custom settings stay separate.');
