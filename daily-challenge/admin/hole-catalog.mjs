import {playableHoles} from '../course/catalog.mjs';
import {standaloneHole} from '../course/standalone.mjs?v=46-tipmas-green';
import {makeTipmasPilot} from '../events/tipmas-pilot.mjs';

const springhaven='The Springhaven Club';

export function makeHoleInventory(build,localEvents){
    const tipmas=makeTipmasPilot(build);
    const featured=tipmas.events.flatMap(event=>event.challenges.map(challenge=>({
        hole:standaloneHole(challenge.holeId),id:challenge.holeId,day:event.dayNumber
    })));
    const events=[
        {id:tipmas.series.id,title:tipmas.series.name,holes:featured.map(({id,day})=>({id,day}))},
        ...localEvents.map(event=>({
            id:event.id,title:event.title,holes:[{id:'springhaven-'+event.hole}]
        }))
    ];
    const summary=(hole,course,id)=>{
        const eventNames=events.filter(event=>event.holes.some(use=>use.id===id)).map(event=>event.title);
        return {id,course,number:hole.number,title:hole.title,par:hole.par,tees:hole.tees,
            uses:course===springhaven?['Daily Challenge',...eventNames]:eventNames};
    };
    const holes=[
        ...playableHoles.map(hole=>summary(hole,springhaven,'springhaven-'+hole.number)),
        ...[...new Map(featured.filter(item=>item.hole).map(item=>[item.id,item])).values()]
            .map(({id,hole})=>summary(hole,hole.courseName,id))
            .sort((a,b)=>a.course.localeCompare(b.course)||a.number-b.number)
    ];
    return {holes,courses:[...new Set(holes.map(hole=>hole.course))],events};
}

const node=(tag,text,cls)=>{
    const element=document.createElement(tag);
    if(text!==undefined)element.textContent=text;
    if(cls)element.className=cls;
    return element;
};

function holeRow(hole,day){
    const item=node('li'),details=node('details'),summary=node('summary');
    const label=node('span',undefined,'catalog-hole-title');
    const number='No. '+hole.number;
    const title=hole.title&&hole.title!==number?' · '+hole.title:'';
    label.append(node('strong',(day?'Day '+day+' · ':'')+number+title),node('span',hole.course,'subtle'));
    const score=node('span',undefined,'catalog-hole-score');
    const yardages=hole.tees.map(tee=>tee.yards).join(' / ');
    score.append(node('strong','Par '+hole.par),node('span',yardages+' yd','subtle'));
    const uses=node('span',hole.uses.join(' · '),'catalog-hole-uses');
    summary.append(label,score,uses);
    const tees=node('dl',undefined,'catalog-tees');
    for(const tee of hole.tees){
        const row=node('div');
        row.append(node('dt',tee.name),node('dd',tee.yards+' yd'));
        tees.append(row);
    }
    details.append(summary,tees);
    item.dataset.holeId=hole.id;
    item.append(details);
    return item;
}

export function mountHoleCatalog(root,{holes,courses,events}){
    const $=selector=>root.querySelector(selector);
    const filter=$('#hole-catalog-filter'),tabs=$('#hole-catalog-view');
    const byId=new Map(holes.map(hole=>[hole.id,hole]));
    const selections={course:'',event:events[0].id};
    let view='course';
    $('#hole-catalog-count').textContent=holes.length+' holes across '+courses.length+' courses';
    function render(){
        const event=view==='event'?events.find(item=>item.id===selections.event):null;
        const visible=event?event.holes.filter(item=>byId.has(item.id)):
            holes.filter(hole=>!selections.course||hole.course===selections.course).map(({id})=>({id}));
        const count=visible.length;
        const fullCourse=selections.course===springhaven&&!event;
        const par=fullCourse?' · Par '+visible.reduce((total,item)=>total+byId.get(item.id).par,0):'';
        $('#hole-catalog-visible').textContent=count+' '+(count===1?'hole':'holes')+par;
        $('#hole-catalog-rows').replaceChildren(...visible.map(({id,day})=>holeRow(byId.get(id),day)));
    }
    function setView(next){
        view=next;
        for(const tab of tabs.querySelectorAll('button')){
            tab.setAttribute('aria-pressed',String(tab.dataset.catalogView===view));
        }
        $('#hole-catalog-filter-label').textContent=view==='course'?'Course':'Event';
        const options=view==='course'?[new Option('All courses',''),...courses.map(course=>new Option(course,course))]:
            events.map(event=>new Option(event.title,event.id));
        filter.replaceChildren(...options);
        filter.value=selections[view];
        render();
    }
    tabs.onclick=event=>{
        const requested=event.target.closest('button[data-catalog-view]')?.dataset.catalogView;
        if(requested&&requested!==view)setView(requested);
    };
    filter.onchange=()=>{
        selections[view]=filter.value;
        render();
    };
    setView(view);
}
