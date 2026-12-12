import {practiceSpeeds,practiceStimp,practiceQuery} from './practice-setup.mjs?v=2';

const byId=id=>document.getElementById(id);
const make=(name,copy,cls)=>{const el=document.createElement(name);if(copy)el.textContent=copy;if(cls)el.className=cls;return el;};
const makeSvg=(name,attributes={})=>{
    const el=document.createElementNS('http://www.w3.org/2000/svg',name);
    for(const [key,value] of Object.entries(attributes))el.setAttribute(key,value);
    return el;
};
const dateLabel=new Intl.DateTimeFormat('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'});
const label=day=>dateLabel.format(new Date(day+'T00:00:00Z'));
const speedName=stimp=>stimp<=10?'Slow':stimp<=12?'Medium':'Fast';

async function boot(){
    const response=await fetch('./data.json?v=2');
    if(!response.ok)throw Error('The rehearsal data could not be loaded.');
    const data=await response.json();
    const holes=new Map(data.holes.map(h=>[h.number,h]));
    const params=new URLSearchParams(location.search);
    let day=Math.max(0,data.days.findIndex(d=>d.date===params.get('day')));
    let hole=Number(params.get('hole'))||data.days[day].play1;
    if(!holes.has(hole))hole=data.days[day].play1;
    let stimp=practiceStimp(params.get('stimp'));
    for(const value of Object.keys(practiceSpeeds))byId('test-stimp').add(new Option('Stimp '+value,value,Number(value)===stimp,Number(value)===stimp));
    byId('test-stimp').addEventListener('change',event=>{stimp=practiceStimp(event.target.value);renderDetail();});
    const focus=byId('focus-list');
    focus.append(make('span','Suggested tests'));
    for(const number of [6,8,9,17]){
        const b=make('button','No. '+number);
        b.type='button';
        b.addEventListener('click',()=>selectHole(number,true));
        focus.append(b);
    }
    const getCup=(h,id)=>h.candidates.find(p=>p.id===id);
    const testURL=(date,h,p)=>'./practice.html?'+practiceQuery(date,h.number,p.id,stimp);
    function selectHole(number,fromFocus=false){
        hole=number;render();
        if(fromFocus||!matchMedia('(min-width:651px)').matches)byId('hole-title').scrollIntoView({block:'start'});
        if(!fromFocus&&matchMedia('(min-width:651px)').matches)document.querySelector('.hole-tile[aria-pressed="true"]')?.focus({preventScroll:true});
    }

    for(const [i,d] of data.days.entries())byId('date').add(new Option(label(d.date),String(i)));
    byId('date').addEventListener('change',event=>{day=Number(event.target.value);render();});
    byId('prev').onclick=()=>{if(day>0){day--;render();}};
    byId('next').onclick=()=>{if(day<data.days.length-1){day++;render();}};

    function mapOf(h,pin,previous){
        const svg=makeSvg('svg',{class:'map-svg',viewBox:h.map.box.join(' '),role:'img','aria-label':'Hole '+h.number+' green viewed from the approach. '+pin.label+' pin selected.'});
        const pathStyle={water:['#9bc7c8','#63959a'],sand:['#e9cea0','#a88552'],green:['#83af7d','#446e50']};
        for(const kind of ['water','sand','green']){
            const [fill,stroke]=pathStyle[kind];
            for(const path of h.map.layers[kind])svg.append(makeSvg('polygon',{points:path.map(point=>point.join(',')).join(' '),fill,stroke,'stroke-width':'.27'}));
        }
        for(const p of h.candidates.filter(p=>p!==pin&&p!==previous))svg.append(makeSvg('circle',{cx:p.u,cy:p.v,r:'.46',fill:'#f2f6e9',stroke:'#3d614d','stroke-width':'.23'}));
        if(previous)svg.append(makeSvg('circle',{cx:previous.u,cy:previous.v,r:'.76',fill:'#c3e3ee',stroke:'#173d4b','stroke-width':'.32','stroke-dasharray':'.36 .27'}));
        svg.append(makeSvg('circle',{cx:pin.u,cy:pin.v,r:'.98',fill:'#ffce70',stroke:'#263e32','stroke-width':'.26'}));
        svg.append(makeSvg('path',{d:'M '+pin.u+' '+pin.v+' v -2.4 l 1.65 .55 l -1.65 .55',fill:'#fbd07d',stroke:'#213b2e','stroke-width':'.21'}));
        const [x,y,w,hg]=h.map.box;
        const approach=makeSvg('text',{x:x+w/2,y:y+hg-1.05,'text-anchor':'middle','font-size':'1.18',fill:'#263d35','font-family':'system-ui, sans-serif'});
        approach.textContent='↑ Approach';
        svg.append(approach);
        return svg;
    }
    function updateURL(){
        const url=new URL(location.href);
        url.searchParams.set('day',data.days[day].date);
        url.searchParams.set('hole',String(hole));
        url.searchParams.set('stimp',String(stimp));
        history.replaceState(null,'',url);
    }
    function renderDetail(){
        const d=data.days[day],h=holes.get(hole),pin=getCup(h,d.pins[hole]);
        const previous=day>0?getCup(h,data.days[day-1].pins[hole]):null;
        byId('hole-title').textContent='No. '+h.number+' · '+h.title;
        byId('hole-intro').textContent='Par '+h.par+' · '+pin.label+' on this sheet'+(previous?' · '+previous.label+' on the prior sheet':'');
        byId('map').replaceChildren(mapOf(h,pin,previous));
        byId('play-current').href=testURL(d.date,h,pin);
        const rows=h.candidates.map(p=>{
            const row=make('div',null,'candidate'+(p===pin?' current':''));
            const tag=p===pin?'Selected on this sheet':p.edgeReview?'Edge review only':p.maxStimp<d.stimp?'Too fast for this sheet':p.source;
            const test=make('a','Play','test-link');
            test.href=testURL(d.date,h,p);
            test.setAttribute('aria-label','Play '+p.label+' pin on Hole '+h.number+' at Stimp '+stimp);
            row.append(make('b',p.label+' · '+p.style),make('span',tag,'tag'),test,
                make('span',p.edge.toFixed(1)+' yd to edge · '+p.slope.toFixed(1)+'% peak grade · '+p.landing+' yd run-up · Up to Stimp '+p.maxStimp,'data'));
            return row;
        });
        byId('candidates').replaceChildren(...rows);
        byId('audit-list').replaceChildren(...h.audit.map(p=>{
            const el=make('li'), outcome=p.shortlisted?'Kept in the shortlist':p.issue.length?p.issue.join(' / '):
                p.maxStimp<14?'Only through Stimp '+p.maxStimp+' · Not shortlisted':'Screened · Not shortlisted';
            el.append(make('span',p.label+' · ','audit-label'),document.createTextNode(outcome+' ('+p.edge.toFixed(1)+' yd to edge, '+p.slope.toFixed(1)+'% peak grade)'));
            return el;
        }));
        updateURL();
    }
    function render(){
        const d=data.days[day];
        byId('date-title').textContent=label(d.date);
        byId('date').value=String(day);
        byId('prev').disabled=day===0;
        byId('next').disabled=day===data.days.length-1;
        byId('setup-copy').textContent='Rehearsal Stimp '+d.stimp+' · '+speedName(d.stimp)+' · '+(d.tucked[0]+d.tucked[1])+' tucked placements · Sheet '+(day+1)+' of '+data.days.length;
        const {left,center,right,front,middle,back}=d.balance;
        byId('balance-copy').textContent='Across the green '+left+' left / '+center+' center / '+right+' right · '+front+' front / '+middle+' middle / '+back+' back';
        byId('modes').replaceChildren(...[
            ['Play 1','No. '+d.play1],['Play 3',d.play3.join(' → ')],['Play 9','1–9'],['Play 18','1–18']
        ].map(([name,copy])=>{const badge=make('span',null,'mode');badge.append(make('strong',name),document.createTextNode(copy));return badge;}));
        const drawTiles=list=>list.map(h=>{
            const pin=getCup(h,d.pins[h.number]);
            const active=h.number===hole,button=make('button',null,'hole-tile');
            button.type='button';button.setAttribute('aria-pressed',String(active));
            button.append(make('strong','No. '+h.number),make('span',pin.label+(pin.style==='Tucked'?' · Tucked':''),pin.style==='Tucked'?'tucked':''));
            button.onclick=()=>selectHole(h.number);
            return button;
        });
        byId('front').replaceChildren(...drawTiles(data.holes.slice(0,9)));
        byId('back').replaceChildren(...drawTiles(data.holes.slice(9)));
        renderDetail();
    }
    byId('constraints').textContent='Default rotation requires '+data.criteria.rotationEdge+' yards to the edge. Closer candidates that passed the initial screen are practice-only. A '+data.criteria.areaFeet+'-foot cup area is checked for grade and putt behavior. Adjacent candidates are separated by at least '+data.criteria.minSpacing+' yards. Tee-to-green orientation follows each hole’s modeled approach.';
    byId('status').hidden=true;byId('rehearsal').hidden=false;render();
}
boot().catch(error=>{byId('status').hidden=false;byId('status').textContent=error.message;});
