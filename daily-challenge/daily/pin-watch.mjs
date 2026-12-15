import {playerLabel} from '../ui/leaderboard.mjs?v=16-board';

const eastern=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'});
const calendar=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
// Sample target for the Pages preview until a result is saved in this browser.
const demoMark={name:'Sample Golfer',mm:1219.2,ace:false};
const dateValue=day=>new Date(day+'T12:00:00Z');
const yesterdayOf=day=>new Date(Date.parse(day+'T12:00:00Z')-86400000).toISOString().slice(0,10);
const node=(tag,text,cls)=>{
    const el=document.createElement(tag);
    if(text!==undefined)el.textContent=text;
    if(cls)el.className=cls;
    return el;
};
const distance=mm=>mm<15.24?'<0.1 ft':(mm/304.8).toFixed(1)+' ft';
const score=entry=>entry.ace?'Ace':distance(entry.mm);

export function leadingShots(rows){
    const eligible=rows.filter(row=>typeof row?.name==='string'&&row.name.trim()&&
        (row.ace===true||(Number.isFinite(row.mm)&&row.mm>0)));
    const ranked=[...eligible].sort((a,b)=>Number(b.ace===true)-Number(a.ace===true)||((a.mm??0)-(b.mm??0)));
    const first=ranked[0];
    return first?ranked.filter(row=>first.ace===true?row.ace===true:row.ace!==true&&row.mm===first.mm):[];
}

export function previewPostedShots(day,storage){
    try{
        storage??=globalThis.localStorage;
        const current=storage.getItem('irish-par-ace:'+day);
        const row=JSON.parse(current??storage.getItem('irish-par-official:'+day));
        if(!row?.name||row.outcome!=='in-play'||(current!==null&&row.status!=='completed'))return [];
        return [row];
    }catch{return [];}
}

function playerNames(entries){
    const names=node('span');
    for(const [index,entry] of entries.entries()){
        if(index)names.append(' & ');
        names.append(playerLabel(entry));
    }
    return names;
}

export function mountPinWatch(root,{readShots=previewPostedShots,today=()=>eastern.format(new Date()),demo=false}={}){
    const leaderArea=root.querySelector('#pin-watch-today');
    const markArea=root.querySelector('#pin-watch-mark');
    const comparison=root.querySelector('#pin-watch-comparison');
    const demoControls=root.querySelector('#pin-watch-demo');
    let lastKey=null,demoShot=null;
    function render(){
        const day=today(),yesterday=yesterdayOf(day);
        const leaders=leadingShots(demoShot?[demoShot]:readShots(day));
        const previous=leadingShots(readShots(yesterday));
        const leader=leaders[0],mark=previous[0]??demoMark;
        const key=JSON.stringify([day,leaders,previous,demoShot!==null]);
        if(key===lastKey)return;
        lastKey=key;
        const date=node('time',calendar.format(dateValue(day)));
        date.dateTime=day;
        const meta=node('span','Play 1 · ','tipsn-context muted');
        meta.append(date);
        if(Number.isInteger(leader?.hole))meta.append(' · No. '+leader.hole);
        if(leader){
            leaderArea.replaceChildren(node('p',leader.ace?'Ace today':'Today’s closest','eyebrow'),
                node('strong',score(leader),'pin-watch-distance'),playerNames(leaders),meta);
        }else leaderArea.replaceChildren(node('p','Today','eyebrow'),node('strong','No tee shots posted today yet'),meta);
        const markDate=node('time',calendar.format(dateValue(yesterday)));
        markDate.dateTime=yesterday;
        const label=previous.length?(mark.ace?'Yesterday’s mark to match':'Yesterday’s mark to beat'):'Yesterday’s mark to beat · Sample';
        const markResult=node('dd');
        markResult.append(score(mark),' · ',playerNames(previous.length?previous:[mark]));
        markArea.replaceChildren(node('dt',label,'muted'),markResult,
            node('dd',undefined,'tipsn-context muted'));
        markArea.lastElementChild.append(markDate);
        if(previous.length&&Number.isInteger(mark.hole))markArea.lastElementChild.append(' · No. '+mark.hole);
        if(!previous.length)markArea.lastElementChild.append(' · No preview result saved');
        let note='';
        if(leader){
            if(leader.ace)note=mark.ace?'Matches yesterday’s ace.':'Ace beats '+(previous.length?'yesterday’s mark.':'the sample mark.');
            else if(mark.ace)note='An ace would match yesterday.';
            else {
                const difference=leader.mm-mark.mm;
                const target=previous.length?'yesterday’s mark':'the sample mark';
                note=difference===0?'Matches '+target+'.':distance(Math.abs(difference))+(difference<0?' inside ':' short of ')+target+'.';
            }
        }
        comparison.textContent=note;
        comparison.hidden=!note;
    }
    if(demo){
        demoControls.hidden=false;
        demoControls.addEventListener('click',event=>{
            const state=event.target.closest('[data-pin-demo]')?.dataset.pinDemo;
            if(!state)return;
            demoShot=state==='reset'?null:{name:'Demo Golfer',device:'mobile',hole:6,ace:state==='ace',mm:state==='ace'?0:467};
            render();
        });
    }
    window.addEventListener('storage',render);
    window.addEventListener('focus',render);
    window.addEventListener('pageshow',render);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)render();});
    setInterval(()=>{if(!document.hidden)render();},30000);
    render();
}
