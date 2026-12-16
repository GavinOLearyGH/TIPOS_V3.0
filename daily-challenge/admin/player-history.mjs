import {MODES,shiftDay,presentEntry,scoreLabel} from './model.mjs?v=2';

const storageKey='tip-admin-player-blocks:v1';
const pageSize=12;
const reviewActions=['block','unblock'];
const validReason=value=>typeof value==='string'&&value.trim().length>0&&value.length<=120&&!/[\p{Cc}\p{Cf}]/u.test(value);

export function playerHistory(attempts,id,today,scoreState){
    const rows=attempts.filter(attempt=>attempt.browserId===id)
        .sort((a,b)=>b.date.localeCompare(a.date)||a.mode.localeCompare(b.mode))
        .map(attempt=>{
            if(!attempt.posted)return {...attempt,status:attempt.complete?'Completed · Unposted':'Unfinished'};
            const result=presentEntry(scoreState,attempt);
            return {...result,status:result.hidden?'Hidden':'Posted'};
        });
    return {
        rows,
        aliases:[...new Set(rows.flatMap(row=>[row.displayName,row.name]).filter(Boolean))],
        first:rows.at(-1)?.date,
        last:rows[0]?.date,
        active7:new Set(rows.filter(row=>row.date>=shiftDay(today,-6)).map(row=>row.date)).size,
        active30:new Set(rows.filter(row=>row.date>=shiftDay(today,-29)).map(row=>row.date)).size,
        completed:rows.filter(row=>row.complete).length,
        posted:rows.filter(row=>row.posted).length
    };
}

function resultLabel(row){
    if(!row.complete)return '—';
    if(row.mode!=='ace'||row.distanceMm!==null)return scoreLabel(row);
    return row.outcome==='water'?'Water':'Out of play';
}

export function mountPlayerHistory(attempts,today,{lookupState,refreshAudit,formatDate,formatTime,deviceLabel,node,fact}){
    const $=id=>document.getElementById(id),knownIds=new Set(attempts.map(row=>row.browserId));
    const lookup=$('player-lookup-id'),toggle=$('player-block-toggle'),form=$('player-block-form');
    const reason=$('player-block-reason'),heading=$('player-history-name'),status=$('player-lookup-status');
    let selected=null,visible=pageSize,events=readEvents(),returnTarget=null;
    function readEvents(){
        try{
            const stored=JSON.parse(localStorage.getItem(storageKey));
            return Array.isArray(stored)?stored.filter(event=>knownIds.has(event?.browserId)&&
                reviewActions.includes(event.action)&&validReason(event.reason)&&Number.isFinite(Date.parse(event.at))):[];
        }catch{return [];}
    }
    function latest(){return events.find(event=>event.browserId===selected);}
    function closeForm(){
        form.reset();
        form.hidden=true;
        $('player-block-error').hidden=true;
    }
    function render(){
        if(!selected)return;
        const profile=playerHistory(attempts,selected,today,lookupState());
        const lastChange=latest(),blocked=lastChange?.action==='block';
        heading.textContent=profile.aliases[0]??'Player history';
        $('player-profile-id').textContent=selected;
        $('player-aliases').textContent=profile.aliases.length?'Names used · '+profile.aliases.join(' · '):'No display name saved';
        const badge=$('player-block-state');
        badge.textContent=blocked?'Blocked · Preview':'Allowed · Preview';
        badge.className='tag '+(blocked?'warning':'visible-tag');
        toggle.textContent=blocked?'Unblock Player ID':'Block Player ID';
        toggle.className='button '+(blocked?'secondary':'danger');
        $('player-block-note').hidden=!blocked;
        $('player-block-note').textContent=blocked?lastChange.reason+' · '+formatTime(new Date(lastChange.at))+' ET':'';
        $('player-history-stats').replaceChildren(
            fact('First recorded play',formatDate(profile.first,true)),
            fact('Last recorded play',formatDate(profile.last,true)),
            fact('Active days · Last 7',profile.active7),
            fact('Active days · Last 30',profile.active30),
            fact('Attempts',profile.rows.length),
            fact('Completed',profile.completed),
            fact('Posted',profile.posted));
        $('player-history-list').replaceChildren(...profile.rows.slice(0,visible).map(row=>{
            const item=node('li');
            const date=node('time','',formatDate(row.date,true));date.dateTime=row.date;
            const summary=node('div','player-attempt-summary');
            summary.append(date,node('span','subtle',MODES[row.mode].label));
            const identity=node('div','player-attempt-identity');
            const name=node('strong','',row.displayName??row.name??'Name not posted');
            identity.append(name,node('span','subtle',deviceLabel(row.device)));
            const result=node('div','player-attempt-result');
            result.append(node('strong','',resultLabel(row)),node('span','subtle',row.status));
            item.append(summary,identity,result);
            return item;
        }));
        $('player-history-more').hidden=profile.rows.length<=visible;
    }
    function close(target){
        closeForm();
        selected=null;
        $('player-profile').hidden=true;
        status.textContent='';
        (target?.isConnected?target:lookup).focus();
        returnTarget=null;
    }
    function open(value,trigger=lookup){
        const id=value.trim().toUpperCase();
        closeForm();
        if(!knownIds.has(id)){
            selected=null;
            $('player-profile').hidden=true;
            status.textContent='No activity found for that exact Player ID.';
            return;
        }
        lookup.value=id;
        selected=id;
        returnTarget=trigger;
        visible=pageSize;
        status.textContent='';
        $('player-profile').hidden=false;
        render();
        heading.focus();
    }
    $('player-lookup').onsubmit=event=>{event.preventDefault();open(lookup.value);};
    $('player-try-sample').onclick=event=>open('DEMO-01',event.currentTarget);
    $('player-history-close').onclick=()=>close(returnTarget);
    $('player-history-review').onclick=()=>close($('scores-heading'));
    $('player-history-more').onclick=()=>{
        const next=visible;
        const list=$('player-history-list');
        visible+=pageSize;
        render();
        const firstNew=list.children[next];
        firstNew.tabIndex=-1;
        firstNew.focus();
    };
    toggle.onclick=()=>{
        const blocked=latest()?.action==='block';
        const title=blocked?'Unblock Player ID':'Block Player ID';
        $('player-block-title').textContent=title;
        $('player-block-effect').textContent=blocked?
            'In the live version, this would allow the ID to play and post official Daily Challenge attempts again.':
            'In the live version, this would stop the ID from starting, continuing or posting official Daily Challenge attempts. Practice and existing results stay available.';
        const confirm=$('player-block-confirm');
        confirm.textContent=title;
        confirm.className='button '+(blocked?'primary':'danger');
        form.hidden=false;
        reason.focus();
    };
    $('player-block-cancel').onclick=()=>{closeForm();toggle.focus();};
    form.onsubmit=event=>{
        event.preventDefault();
        if(!validReason(reason.value)){
            $('player-block-error').textContent='Enter a reason up to 120 characters.';
            $('player-block-error').hidden=false;
            reason.focus();
            return;
        }
        const action=latest()?.action==='block'?'unblock':'block';
        const displayName=playerHistory(attempts,selected,today,lookupState()).aliases[0]??selected;
        events=[{browserId:selected,displayName,action,reason:reason.value.trim(),at:new Date().toISOString()},...events];
        let saved=true;
        try{localStorage.setItem(storageKey,JSON.stringify(events));}
        catch{saved=false;}
        closeForm();
        render();
        refreshAudit();
        status.textContent=(action==='block'?'Player ID blocked in this preview.':'Player ID unblocked in this preview.')+
            (saved?'':' This change will reset on reload.');
        toggle.focus();
    };
    window.addEventListener('storage',event=>{
        if(event.key!==storageKey&&event.key!==null)return;
        events=readEvents();
        closeForm();
        render();
        refreshAudit();
    });
    $('player-history').hidden=false;
    return {open,render,events:()=>events};
}
