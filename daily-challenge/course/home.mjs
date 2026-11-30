import {greenSpeedLabel} from '../core/physics.mjs';
import {applyClubTheme} from '../core/club-theme.mjs';
import {gameLinks} from '../core/navigation.mjs';
import {buildId} from '../core/build-info.mjs';
import {refreshParentWorker} from '../core/updates.mjs';
import {createConnectedCourse,courseWindAngle} from './connected-view.mjs';
import {playableHoles as courseCatalog} from './catalog.mjs';
import {surfaceColors} from '../core/renderer.mjs';

applyClubTheme();
const links=gameLinks(location.href);links.home+='?build='+buildId;links.practice+='?build='+buildId;
document.getElementById('daily-home').href=links.home;
refreshParentWorker();
document.getElementById('build-version').textContent='Build '+buildId;
const wind=document.getElementById('practice-wind'),mph=document.getElementById('practice-mph'),speed=document.getElementById('practice-speed');
const weather=document.getElementById('practice-weather');
const compass=['N','NE','E','SE','S','SW','W','NW'];
for(const [index,direction] of compass.entries())wind.add(new Option(direction,index*45));
for(const value of ['.8','.9','1','1.1','1.24','1.34'])speed.add(new Option(greenSpeedLabel(value),value));
speed.value='1';
const settings=document.getElementById('practice-settings');
const updateLinks=[];
const windMph=()=>Math.max(0,Math.min(25,Math.round(Number(mph.value)||0)));
function updateSettings(){
    const velocity=windMph();
    wind.disabled=velocity===0;
    const windText=velocity?'From '+compass[Number(wind.value)/45]+' '+velocity+' mph':'Calm';
    document.getElementById('practice-summary').textContent=' · '+weather.selectedOptions[0].text+' · '+windText+' · '+greenSpeedLabel(speed.value).split(' · ')[0];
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
    const pins=hole.pins??createConnectedCourse(hole.number).pins;
    for(const position of pins)pin.add(new Option(position.name??position.id.replace(/([A-Z])/g,' $1'),position.id));
    pin.closest('label').hidden=pins.length===1;
    function updateLink(){
        const query=new URLSearchParams({hole:hole.number,tee:select.value,pin:pin.value,build:buildId});
        query.set('windAngle',String(courseWindAngle(Number(wind.value))));
        query.set('mph',String(windMph()));
        query.set('speed',speed.value);
        query.set('weather',weather.value);
        play.href=links.player+'?'+query;
    }
    select.onchange=pin.onchange=updateLink;
    updateLinks.push(updateLink);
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
