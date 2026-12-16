import {greenSpeedLabel} from '../core/physics.mjs';
import {applyClubTheme} from '../core/club-theme.mjs';
import {gameLinks} from '../core/navigation.mjs';
import {dayKey,practiceConditions} from '../core/daily-client.mjs';
import {dailyConditions} from '../core/competition.mjs';
import {weatherSummary} from '../core/daily-weather.mjs';
import {buildId} from '../core/build-info.mjs';
import {refreshParentWorker} from '../core/updates.mjs';
import {createConnectedCourse,courseWindAngle} from './connected-view.mjs';
import {playableHoles as courseCatalog} from './catalog.mjs';
import {surfaceColors} from '../core/renderer.mjs';

const theme=applyClubTheme('springhaven');
const links=gameLinks(location.href);links.home+='?build='+buildId;links.practice+='?build='+buildId;
document.getElementById('daily-home').href=links.home;
const overview=new URL(links.player);
overview.search=new URLSearchParams({overview:'1',theme,build:buildId});
document.getElementById('practice-overview').href=overview.href;
refreshParentWorker();
document.getElementById('build-version').textContent='Build '+buildId;
const wind=document.getElementById('practice-wind'),mph=document.getElementById('practice-mph'),speed=document.getElementById('practice-speed');
const weather=document.getElementById('practice-weather'),mode=document.getElementById('practice-condition-mode');
const customFields=document.getElementById('practice-custom-conditions'),today=dayKey();
let todaySetup=null,dailyFallback=false;
function seedCustom(setup){
    weather.value=setup.weather?.sky??'clear';
    mph.value=setup.mph;
    speed.value=String(Number(setup.speed)).replace(/^0\./,'.');
    const angle=Number(setup.windAngle);
    const from=setup.weather?.from??((angle-courseWindAngle(0)+360)%360);
    wind.value=String((Math.round(from/45)%8)*45);
}
const compass=['N','NE','E','SE','S','SW','W','NW'];
for(const [index,direction] of compass.entries())wind.add(new Option(direction,index*45));
for(const value of ['.8','.9','1','1.1','1.24','1.34'])speed.add(new Option(greenSpeedLabel(value),value));
speed.value='1';
const settings=document.getElementById('practice-settings');
const updateLinks=[];
const windMph=()=>Math.max(0,Math.min(25,Math.round(Number(mph.value)||0)));
function updateSettings(){
    const custom=mode.value==='custom',velocity=windMph();
    customFields.hidden=!custom;
    wind.disabled=velocity===0;
    const windText=velocity?'From '+compass[Number(wind.value)/45]+' '+velocity+' mph':'Calm';
    const summary=document.getElementById('practice-summary');
    if(custom)summary.textContent=' · Custom · '+weather.selectedOptions[0].text+' · '+windText+' · '+greenSpeedLabel(speed.value).split(' · ')[0];
    else if(!todaySetup)summary.textContent=' · Loading Today’s Conditions…';
    else{
        const status=dailyFallback?'Practice fallback':todaySetup.weather?weatherSummary(todaySetup.weather):'Generated daily conditions · '+todaySetup.mph+' mph';
        summary.textContent=' · '+status+' · '+greenSpeedLabel(todaySetup.speed,todaySetup.stimp).split(' · ')[0];
    }
    for(const update of updateLinks)update();
}
settings.addEventListener('input',updateSettings);
updateSettings();
const ns='http://www.w3.org/2000/svg';
for(const hole of courseCatalog){
    const card=document.getElementById('hole-template').content.cloneNode(true),article=card.querySelector('article');
    card.querySelector('.hole-number').textContent='HOLE '+hole.number+' · PAR '+hole.par;
    const title=card.querySelector('h2');title.id='hole-title-'+hole.number;title.textContent=hole.title??hole.name;
    article.setAttribute('aria-labelledby',title.id);
    card.querySelector('.hole-description').textContent=hole.description;
    const select=card.querySelector('.practice-tee'),pin=card.querySelector('.practice-pin'),play=card.querySelector('.play-hole');
    select.setAttribute('aria-label','Tee for Hole '+hole.number);
    for(const tee of hole.tees)select.add(new Option(tee.name+' · '+tee.yards+' yd',tee.id));
    play.textContent='Play Hole '+hole.number;
    pin.setAttribute('aria-label','Pin for Hole '+hole.number);
    pin.add(new Option('Today’s pin',''));
    const pins=hole.pins??createConnectedCourse(hole.number).pins;
    for(const position of pins)pin.add(new Option(position.name??position.id.replace(/([A-Z])/g,' $1'),position.id));
    function updateLink(){
        const query=new URLSearchParams({hole:hole.number,tee:select.value,theme,build:buildId});
        if(pin.value)query.set('pin',pin.value);
        if(mode.value==='custom'){
            query.set('windAngle',String(courseWindAngle(Number(wind.value))));
            query.set('mph',String(windMph()));
            query.set('speed',speed.value);
            query.set('weather',weather.value);
        }else query.set('conditions',today);
        play.href=links.player+'?'+query;
    }
    select.onchange=pin.onchange=updateLink;
    updateLinks.push(()=>{
        if(todaySetup)pin.options[0].textContent=todaySetup.pinSheet?.pins?.[hole.number]?'Today’s pin':'Course default pin';
        updateLink();
    });
    updateLink();
    const svg=document.createElementNS(ns,'svg'),b=hole.bounds,k=hole.plan.metresPerUnit;
    svg.setAttribute('viewBox',[b.minX/k,b.minZ/k,(b.maxX-b.minX)/k,(b.maxZ-b.minZ)/k].join(' '));
    svg.setAttribute('role','img');svg.setAttribute('aria-label','Hole '+hole.number+' overhead layout');
    const shape=(d,fill)=>{const p=document.createElementNS(ns,'path');p.setAttribute('d',d);p.setAttribute('fill',fill);svg.append(p);};
    for(const kind of ['tee','fairway','surround','water','green','sand','sandIsland'])if(hole.shapes[kind])shape(kind==='fairway'&&hole.mainFairway?hole.mainFairway:hole.shapes[kind],kind==='sandIsland'?surfaceColors.rough:surfaceColors[kind]);
    for(const feature of (hole.number===8?[]:hole.landforms??[]))shape(feature.shape,'#87764d');
    if(hole.pews)for(let i=0;i<hole.pews.count;i++){
        const p=hole.pews,line=document.createElementNS(ns,'path');line.setAttribute('d',`M${p.x+i*p.spacing} ${p.z-p.length/2}v${p.length}`);
        line.setAttribute('stroke','#8a9353');line.setAttribute('stroke-width',p.width);svg.append(line);
    }
    card.querySelector('.hole-art').append(svg);document.getElementById('holes').append(card);
}

practiceConditions(today).then(setup=>{todaySetup=setup;},()=>{
    todaySetup=dailyConditions(today);dailyFallback=true;
}).then(()=>{
    if(mode.value!=='custom')seedCustom(todaySetup);
    updateSettings();
});
