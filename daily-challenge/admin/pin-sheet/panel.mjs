const dayFormat=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const dateLabel=day=>dayFormat.format(new Date(day+'T12:00:00Z'));
const shiftDay=(day,days)=>new Date(Date.parse(day+'T00:00:00Z')+days*86400000).toISOString().slice(0,10);
function node(tag,copy,className){
    const el=document.createElement(tag);
    if(copy)el.textContent=copy;
    if(className)el.className=className;
    return el;
}
function svg(tag,props){
    const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [key,value] of Object.entries(props))el.setAttribute(key,value);
    return el;
}
function greenMap(h,selected){
    const view=svg('svg',{viewBox:h.map.box.join(' '),role:'img','aria-label':'No. '+h.number+' green map. '+selected.label+' pin selected.'});
    const colors={water:['#a7c9dd','#5b879d'],sand:['#e6cf9d','#a58a58'],green:['#92b78b','#547758']};
    for(const [k,[fill,stroke]] of Object.entries(colors)){
        for(const line of h.map.layers[k])view.append(svg('polygon',{points:line.map(p=>p.join(',')).join(' '),fill,stroke,'stroke-width':'.26'}));
    }
    for(const p of h.candidates.filter(p=>p.id!==selected.id)){
        view.append(svg('circle',{cx:p.u,cy:p.v,r:'.50',fill:p.edgeReview?'#e4c1a6':'#f6faf1',stroke:'#435f52','stroke-width':'.24'}));
    }
    view.append(svg('circle',{cx:selected.u,cy:selected.v,r:'1.04',fill:'#efbb61',stroke:'#654a1b','stroke-width':'.32'}));
    return view;
}

export function mountPinSheet(root,{data,today,practiceURL}){
    const $=id=>root.querySelector('#pin-sheet-'+id);
    const byDate=new Map(data.days.map(d=>[d.date,d]));
    const byHole=new Map(data.holes.map(h=>[h.number,h]));
    const tomorrow=shiftDay(today,1),available=[...byDate.keys()].sort();
    const start=available[0],end=available.at(-1);
    const params=new URLSearchParams(location.search);
    const returnFromPractice=params.get('pinReturn')==='1';
    const rehearsalDefault=byDate.has(today)?today:today>end?end:start;
    let selectedDate=byDate.has(params.get('day'))?params.get('day'):rehearsalDefault;
    let selectedHole=byHole.has(Number(params.get('hole')))?Number(params.get('hole')):byDate.get(selectedDate).play1;
    const lastPracticeStimp=params.has('stimp')&&Number.isInteger(Number(params.get('stimp')))&&+params.get('stimp')>=9&&+params.get('stimp')<=14
        ?Number(params.get('stimp')):null;
    let practiceStimp=lastPracticeStimp??byDate.get(selectedDate).stimp;
    const sheet=()=>byDate.get(selectedDate);
    const cup=(h)=>h.candidates.find(p=>p.id===sheet().pins[h.number]);
    const chooseDate=value=>{
        if(!byDate.has(value)){$('date').value=selectedDate;return;}
        if(value!==selectedDate){selectedDate=value;practiceStimp=sheet().stimp;}
        render();saveView();
    };
    $('date').min=start;$('date').max=end;
    $('date').onchange=()=>chooseDate($('date').value);
    $('today').disabled=!byDate.has(today);$('tomorrow').disabled=!byDate.has(tomorrow);
    $('today').onclick=()=>chooseDate(today);$('tomorrow').onclick=()=>chooseDate(tomorrow);

    function saveView(){
        const url=new URL(location.href);
        url.searchParams.set('day',selectedDate);
        url.searchParams.set('hole',selectedHole);
        url.searchParams.set('stimp',practiceStimp);
        url.searchParams.delete('pinReturn');
        history.replaceState(history.state,'',url);
    }
    function pinLink(h,p){return practiceURL(selectedDate,h.number,p.id,practiceStimp);}
    function detail(){
        const h=byHole.get(selectedHole),p=cup(h),d=sheet();
        $('hole-title').textContent='No. '+h.number+' · '+h.title;
        $('hole-subtitle').textContent='Par '+h.par+' · '+p.label+' on this sheet · Calm practice at Stimp '+practiceStimp;
        $('practice').href=pinLink(h,p);
        $('map').replaceChildren(greenMap(h,p));
        $('candidates').replaceChildren(...h.candidates.map(candidate=>{
            const li=node('li',null,'pin-sheet-candidate');
            const title=node('div',null,'pin-sheet-candidate-title');
            title.append(node('strong',candidate.label+' · '+candidate.style));
            if(candidate===p)title.append(node('span','On this sheet','tag pin-sheet-gold'));
            else if(candidate.edgeReview)title.append(node('span','Practice only','tag warning'));
            const note=candidate.maxStimp<d.stimp?' · Too fast for this sheet':'';
            const facts=node('p',candidate.edge.toFixed(1)+' yd to edge · '+candidate.slope.toFixed(1)+'% peak grade · Up to Stimp '+candidate.maxStimp+note,'subtle');
            const a=node('a','Practice','pin-sheet-candidate-link');
            a.href=pinLink(h,candidate);a.setAttribute('aria-label','Practice '+candidate.label+' pin on No. '+h.number);
            const main=node('div');main.append(title,facts);li.append(main,a);
            return li;
        }));
        $('audit-list').replaceChildren(...h.audit.map(p=>node('li',p.label+' · '+(p.shortlisted?'Shortlisted':p.issue.join(' / ')||'Not shortlisted'))));
    }
    function drawHoles(list){
        return list.map(h=>{
            const p=cup(h),b=node('button',null,'pin-sheet-hole');
            b.type='button';b.setAttribute('aria-pressed',String(h.number===selectedHole));
            b.append(node('strong','No. '+h.number),node('span',p.label));
            b.onclick=()=>{
                root.querySelector('.pin-sheet-hole[aria-pressed="true"]')?.setAttribute('aria-pressed','false');
                b.setAttribute('aria-pressed','true');selectedHole=h.number;
                $('audit').open=false;detail();saveView();
                if(matchMedia('(max-width: 600px)').matches)$('hole-title').scrollIntoView({block:'start'});
            };
            return b;
        });
    }
    function render(){
        const d=sheet(),period=selectedDate===today?'Today':selectedDate===tomorrow?'Tomorrow':'Rehearsal';
        $('date-title').textContent=period+' · '+dateLabel(d.date);
        $('balance').textContent='Stimp '+d.stimp+' · '+d.balance.left+' left / '+d.balance.center+' center / '+d.balance.right+' right · '+(d.tucked[0]+d.tucked[1])+' tucked';
        $('date').value=selectedDate;
        $('today').setAttribute('aria-pressed',String(selectedDate===today));
        $('tomorrow').setAttribute('aria-pressed',String(selectedDate===tomorrow));
        $('status').textContent=period==='Tomorrow'?'Preview example · These cups are not locked in the live game.':
            period==='Today'?'Today’s sheet example · No live pins or scores are changed.':
            'Saved rehearsal · '+dateLabel(start)+' through '+dateLabel(end)+'.';
        $('front').replaceChildren(...drawHoles(data.holes.slice(0,9)));
        $('back').replaceChildren(...drawHoles(data.holes.slice(9)));
        $('content').hidden=false;detail();
    }
    render();
    if(returnFromPractice&&location.hash==='#daily-setup'){
        saveView();requestAnimationFrame(()=>root.scrollIntoView({block:'start'}));
    }
}
