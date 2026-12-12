import {pagesEngine,practiceSpeeds,practiceRequest,practiceQuery,enginePracticeQuery,putCandidateOnPracticeCourse} from './practice-setup.mjs?v=2';

const $=id=>document.getElementById(id);
const fromAdmin=new URLSearchParams(location.search).get('from')==='admin';
const testQuery=(...args)=>{
    const query=practiceQuery(...args);
    if(fromAdmin)query.set('from','admin');
    return query;
};
const engineBase=new URL('../course/releases/'+pagesEngine+'/course/',import.meta.url);
const returnURL=launch=>{
    const url=new URL(fromAdmin?'../admin/':'./',import.meta.url);
    url.search=new URLSearchParams({day:launch.day.date,hole:launch.hole.number,stimp:launch.stimp});
    if(fromAdmin){url.searchParams.set('pinReturn','1');url.hash='daily-setup';}
    return url;
};
if(fromAdmin){
    const back=new URL('../admin/',import.meta.url),query=new URLSearchParams(location.search);
    for(const k of ['day','hole','stimp'])if(query.has(k))back.searchParams.set(k,query.get(k));
    back.searchParams.set('pinReturn','1');back.hash='daily-setup';
    $('practice-failure')?.querySelector('a')?.setAttribute('href',back.href);
}
const get=async(url,format)=>{
    const response=await fetch(url);
    if(!response.ok)throw Error('The rehearsal files could not be loaded.');
    return format==='json'?response.json():response.text();
};
function fillPanel(launch,setup){
    const {day,hole,pin,stimp}=launch;
    $('back-to-sheet').href=returnURL(launch);
    $('practice-title').textContent=pin.label+' pin · Hole '+hole.number;
    $('practice-conditions').textContent=setup.tee.name+' · '+setup.yards+' yd to pin · Calm · Stimp '+stimp;
    const warnings=[];
    if(pin.edgeReview)warnings.push('Edge review only · Held out of the daily rotation');
    if(stimp>pin.maxStimp)warnings.push('Stress test · Above the screened limit of Stimp '+pin.maxStimp);
    $('practice-warning').hidden=!warnings.length;
    $('practice-warning').textContent=warnings.join(' · ');
    for(const p of hole.candidates){
        const suffix=p.edgeReview?' · Edge review':p.id===day.pins[hole.number]?' · On this sheet':'';
        $('practice-cup').add(new Option(p.label+suffix,p.id,p===pin,p===pin));
    }
    for(const value of Object.keys(practiceSpeeds))$('practice-speed').add(new Option('Stimp '+value,value,Number(value)===stimp,Number(value)===stimp));
    $('change-practice').onsubmit=event=>{
        event.preventDefault();
        const url=new URL(location.href);
        url.search=testQuery(day.date,hole.number,$('practice-cup').value,$('practice-speed').value);
        if(url.href!==location.href)location.assign(url);
        else $('scene')?.focus({preventScroll:true});
    };
    $('practice-control').hidden=false;
}
function linkResults(launch){
    const url=returnURL(launch).href;
    const next=$('next-hole'),back=$('practice-home');
    back.textContent='Back to pin sheet';back.href=url;
    // The reused player prepares its ordinary next-hole link again at each
    // completion. In this one-hole test, return to the sheet instead.
    const update=()=>{if(!next.hidden){
        if(next.href!==url)next.href=url;
        if(next.textContent!=='Back to pin sheet')next.textContent='Back to pin sheet';
        back.hidden=true;
    }else back.hidden=false;};
    next.addEventListener('click',event=>{event.preventDefault();event.stopImmediatePropagation();location.assign(url);},true);
    new MutationObserver(update).observe(next,{attributes:true,attributeFilter:['hidden','href'],childList:true});
    update();
}
async function run(){
    const [dataset,html,engine]=await Promise.all([
        get(new URL('./data.json?v=2',import.meta.url),'json'),
        get(new URL('./play.html',engineBase),'text'),
        import(new URL('./connected-view.mjs',engineBase))
    ]);
    const launch=practiceRequest(dataset,new URLSearchParams(location.search));
    const course=engine.createConnectedCourse(launch.hole.number);
    const setup=putCandidateOnPracticeCourse(course,launch.pin);
    const template=new DOMParser().parseFromString(html,'text/html');
    const main=template.querySelector('body > main');
    if(!main||!main.querySelector('#scene'))throw Error('The practice player template is unavailable.');
    const embedded=document.importNode(main,true);
    embedded.classList.add('pin-practice-embedded');
    embedded.querySelector('h1').outerHTML='<h2 class="play-title" id="hole-title">Hole</h2>';
    $('mount-game').replaceWith(embedded);
    const canonical=new URL(location.href);
    canonical.search=testQuery(launch.day.date,launch.hole.number,launch.pin.id,launch.stimp);
    const temporary=new URL(canonical);
    temporary.search=enginePracticeQuery(launch,setup.tee.id,setup.pinId);
    fillPanel(launch,setup);
    $('load-practice').disabled=true;
    history.replaceState(null,'',temporary);
    try{await import(new URL('./play.mjs',engineBase));}
    finally{history.replaceState(null,'',canonical);$('load-practice').disabled=false;}
    const matches=$('pin').value===setup.pinId&&$('tee').value===setup.tee.id&&$('green-speed').value===practiceSpeeds[launch.stimp];
    if(!matches)throw Error('The practice player did not load the selected setup.');
    if(!$('render-error').hidden){
        embedded.hidden=true;
        $('practice-message').textContent=$('render-error').textContent;
        return;
    }
    if(!$('setup-label').textContent.includes(setup.yards+' yd'))throw Error('The practice player did not load the selected cup.');
    $('practice-message').hidden=true;
    linkResults(launch);
}
run().catch(error=>{
    $('practice-message').hidden=false;
    $('practice-message').textContent=error.message;
    $('practice-failure').hidden=false;
});
