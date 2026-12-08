import {MODES,HIDE_REASONS,EASTERN,easternDay,shiftDay,knownChanges,readState,presentEntry,rankedBoard,boardResults,scoreLabel,moderate} from './model.mjs?v=2';
import {summarizePlayOne,summarizeHoles} from './performance.mjs?v=6-performance';

const $=id=>document.getElementById(id);
const modeKeys=Object.keys(MODES);
const stages=['starts','finished','posted'];
const lineupSizes={ace:1,three:3,nine:9,eighteen:18};
const sum=(rows,key)=>rows.reduce((total,row)=>total+row[key],0);
export function summarizeFunnel(rows){
    const modes=modeKeys.map(mode=>withGaps(Object.fromEntries(stages.map(key=>
        [key,rows.reduce((total,row)=>total+row.byMode[mode][key],0)]))));
    return {modes,all:withGaps(Object.fromEntries(stages.map(key=>[key,sum(modes,key)])))};
}
function withGaps(counts){
    return {...counts,notFinished:counts.starts-counts.finished,notPosted:counts.finished-counts.posted};
}
export function inspectTodaySetup(setup,today){
    const info=setup.find(record=>record.date===today);
    const readyModes=modeKeys.filter(mode=>{
        const holes=info?.lineup?.[mode];
        return Array.isArray(holes)&&holes.length===lineupSizes[mode]&&new Set(holes).size===holes.length&&
            holes.every(hole=>Number.isInteger(hole)&&hole>=1&&hole<=18);
    }).length;
    return {info,readyModes,modeCount:modeKeys.length,ready:info?.status==='Locked'&&readyModes===modeKeys.length};
}

export function mountDashboard(data,source=null){
    const {today}=data,yesterday=shiftDay(today,-1),live=Boolean(source);
    let {results}=data;
    const {activity}=data;
    const views=live?['leaderboards']:['overview','leaderboards','daily-setup'];
    if(live)for(const tab of document.querySelectorAll('[data-view]'))tab.hidden=tab.dataset.view!=='leaderboards';
    const storeKey='tip-admin-sample:v1';
    const modes=modeKeys;
    const count=new Intl.NumberFormat('en-US');
    const percent=new Intl.NumberFormat('en-US',{style:'percent',maximumFractionDigits:1});
    const calendar=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
    const fullCalendar=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
    const auditTime=new Intl.DateTimeFormat('en-US',{timeZone:EASTERN,month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
    let state=live?data.state:loadState(),period=7,selectedBar=today,detailId=null,action=null,returnFocus=null,timer;
    const dialog=$('result-dialog'),form=$('action-form');
    function loadState(){
        try{return readState(JSON.parse(localStorage.getItem(storeKey)),results);}
        catch{return readState(null,results);}
    }
    function saveState(){
        try{localStorage.setItem(storeKey,JSON.stringify(state));return true;}
        catch{return false;}
    }
    function node(tag,className='',value){
        const item=document.createElement(tag);
        if(className)item.className=className;
        if(value!==undefined)item.textContent=value;
        return item;
    }
    function option(value,label){return new Option(label,value);}
    function fmtDate(day,full=false){return (full?fullCalendar:calendar).format(new Date(day+'T12:00:00Z'));}
    function localTime(value){
        if(!value)return 'Not fetched';
        const [d,t]=value.split('T'),[h,min]=t.slice(0,5).split(':');
        return fmtDate(d)+' · '+(Number(h)%12||12)+':'+min+(Number(h)<12?' a.m.':' p.m.');
    }
    function announce(message){
        window.clearTimeout(timer);
        $('notice').textContent=message;
        $('notice').hidden=false;
        timer=window.setTimeout(()=>$('notice').hidden=true,8000);
    }
    function selectedView(){
        const hash=location.hash.slice(1);
        return views.includes(hash)?hash:views[0];
    }
    function navigate(){
        const view=selectedView();
        for(const tab of document.querySelectorAll('[data-view]')){
            if(tab.dataset.view===view)tab.setAttribute('aria-current','page');
            else tab.removeAttribute('aria-current');
        }
        for(const panel of document.querySelectorAll('[data-panel]'))panel.hidden=panel.id!=='view-'+view;
    }
    function stat(label,number,qualifier,kind){
        const item=node('div',kind);
        item.append(node('p','label',label),node('strong','',number),node('p','footnote',qualifier));
        return item;
    }
    function glance(){
        const {info,readyModes,modeCount,ready}=inspectTodaySetup(data.setup,today);
        $('glance-date').textContent=fmtDate(today,true)+' · Eastern time';
        const status=$('glance-status');
        status.textContent=ready?'Setup ready':'Check setup';
        status.classList.toggle('visible-tag',ready);
        status.classList.toggle('warning',!ready);
        function glanceFact(label,value,detail,className=''){
            const item=node('div',className),definition=node('dd');
            definition.append(node('strong','',value),node('span','',detail));
            item.append(node('dt','',label),definition);
            return item;
        }
        $('glance-facts').replaceChildren(
            glanceFact('Weather',info?.status??'Not available',info?.source??'No setup for today'),
            glanceFact('Challenge lineups',readyModes+' of '+modeCount+' ready','Play 1, 3, 9 and 18'),
            glanceFact('Pages game build',data.buildId??'Not available','Live build is not checked here','glance-build'));
    }
    function funnelRow(label,{starts,finished,posted,notFinished,notPosted}){
        const row=node('tr'),heading=node('th','',label);
        heading.scope='row';
        function stage(value,gap,qualifier){
            const cell=node('td');
            cell.append(node('strong','funnel-value',count.format(value)));
            if(gap>0)cell.append(node('span','funnel-gap',count.format(gap)+' '+qualifier));
            return cell;
        }
        row.append(heading,stage(starts),stage(finished,notFinished,'not finished'),stage(posted,notPosted,'not posted'));
        return row;
    }
    const formatRate=value=>value===null?'—':percent.format(value);
    const formatFeet=value=>value===null?'—':(value/304.8).toFixed(1)+' ft';
    function relative(value,digits=0){
        if(value===null)return '—';
        const rounded=Number(value.toFixed(digits));
        return (rounded<0?'−':rounded>0?'+':'')+
            Math.abs(rounded).toLocaleString('en-US',{minimumFractionDigits:digits,maximumFractionDigits:digits});
    }
    function playOnePerformance(){
        const days=activity.slice(-period),hole=$('ace-performance-hole').value;
        const stats=summarizePlayOne(days.flatMap(day=>day.aceAttempts),hole);
        $('ace-performance-empty').hidden=stats.shots!==0;
        const nearest=stats.closestNonAce!==null&&stats.closestNonAce<15.24?'<0.1 ft':formatFeet(stats.closestNonAce);
        $('ace-performance-metrics').replaceChildren(
            stat('Official shots',count.format(stats.shots),count.format(stats.posted)+' posted','performance-metric'),
            stat('Holes in one',count.format(stats.aces),stats.shots?formatRate(stats.aceRate)+' of shots':'No shots','performance-metric'),
            stat('Average to pin',formatFeet(stats.averageMm),count.format(stats.measured)+' measured','performance-metric'),
            stat('Median to pin',formatFeet(stats.medianMm),'Middle distance','performance-metric'),
            stat('Closest non-ace',nearest,'Best miss','performance-metric'),
            stat('Water or out',formatRate(stats.outRate),count.format(stats.water)+' water · '+count.format(stats.out)+' out','performance-metric'));
    }
    function holePerformance(){
        const mode=$('hole-performance-mode').value,sort=$('hole-performance-sort').value;
        const rows=summarizeHoles(data.course,activity.slice(-period).flatMap(day=>day.rounds),mode,sort);
        $('hole-performance-rows').replaceChildren(...rows.map(row=>{
            const tr=node('tr'),heading=node('th','');
            heading.scope='row';
            heading.append(node('strong','','Hole '+row.hole),node('span','performance-detail','Par '+row.par));
            function cell(value,detail){
                const td=node('td');
                td.append(node('strong','',value));
                if(detail)td.append(node('span','performance-detail',detail));
                return td;
            }
            tr.append(heading,cell(count.format(row.plays),row.plays?count.format(row.strokes)+' strokes':''),
                cell(relative(row.avgToPar,2),row.plays?relative(row.toPar)+' total':''),
                cell(formatRate(row.parOrBetterRate),row.plays?row.penaltiesPer100.toFixed(1)+' pen/100':''));
            return tr;
        }));
    }
    const dayStarts=row=>modes.reduce((total,mode)=>total+row.byMode[mode].starts,0);
    function overview(){
        const rows=activity.slice(-period);
        if(!rows.some(row=>row.date===selectedBar))selectedBar=rows.at(-1).date;
        for(const button of $('period').querySelectorAll('button')){
            button.setAttribute('aria-pressed',button.dataset.days===String(period)?'true':'false');
        }
        $('period-caption').textContent=(period===1?fmtDate(today,true):fmtDate(rows[0].date)+'–'+fmtDate(today,true))+' · Eastern time';
        const funnel=summarizeFunnel(rows);
        $('participation').replaceChildren(...funnel.modes.map((totals,i)=>funnelRow(MODES[modes[i]].label,totals)));
        $('participation-total').replaceChildren(funnelRow('Total',funnel.all));
        $('scoring').replaceChildren(
            stat('Visits',count.format(sum(rows,'visits')),'Sample game page visits','mini'),
            stat('Shots played',count.format(sum(rows,'shots')),'Saved hole scores and Play 1','mini'),
            stat('Birdies',count.format(sum(rows,'birdies')),'Multi-hole challenges','mini'),
            stat('Challenge shares',count.format(sum(rows,'shares')),'Sample friend links','mini'));
        const chart=$('chart'),max=Math.max(10,Math.ceil(Math.max(...rows.map(dayStarts))/10)*10);
        chart.style.setProperty('--bars',rows.length);
        chart.replaceChildren(...rows.map(row=>{
            const b=node('button');b.type='button';b.dataset.date=row.date;
            b.style.setProperty('--height',Math.max(3,100*dayStarts(row)/max)+'%');
            b.setAttribute('aria-label',fmtDate(row.date)+', '+dayStarts(row)+' challenge starts');
            b.setAttribute('aria-pressed',row.date===selectedBar?'true':'false');
            return b;
        }));
        const labels=period===1?[today]:[rows[0].date,rows[Math.floor(rows.length/2)].date,today];
        $('chart-axis').replaceChildren(...labels.map(day=>node('span','',fmtDate(day))));
        chartDetail();
        playOnePerformance();
        holePerformance();
    }
    function chartDetail(){
        const row=activity.find(item=>item.date===selectedBar);
        $('chart-detail').textContent=fmtDate(row.date)+' · '+dayStarts(row)+' starts · '+row.visits+' visits';
        for(const bar of $('chart').children)bar.setAttribute('aria-pressed',bar.dataset.date===selectedBar?'true':'false');
    }
    if(!live){
        for(const {hole,par} of data.course)if(par===3)$('ace-performance-hole').add(option(hole,'Hole '+hole));
        $('ace-performance-hole').onchange=playOnePerformance;
        $('hole-performance-mode').onchange=holePerformance;
        $('hole-performance-sort').onchange=holePerformance;
        $('period').onclick=event=>{
            const button=event.target.closest('[data-days]');
            if(button){period=Number(button.dataset.days);overview();}
        };
        $('chart').onclick=event=>{
            const b=event.target.closest('[data-date]');
            if(b){selectedBar=b.dataset.date;chartDetail();}
        };
    }

    const boardDate=$('board-date'),dateFace=$('board-date-face');
    function syncBoardDate(){
        if(dateFace)dateFace.textContent=boardDate.value?fmtDate(boardDate.value,true):'Select date';
    }
    boardDate.value=today;
    boardDate.max=today;
    if(!live)boardDate.min=data.days[0];
    syncBoardDate();
    for(const mode of modes)$('board-mode').add(option(mode,MODES[mode].label));
    const td=(value,className)=>node('td',className,value);
    const deviceLabel=device=>device==='mobile'?'Phone or tablet':device==='computer'?'Computer':'Not recorded';
    function scoreRow(entry,rank){
        const row=node('tr');row.dataset.hidden=String(entry.hidden);
        row.setAttribute('role','row');
        const player=td(undefined,'score-player');
        const meta=node('span','player-meta',deviceLabel(entry.device));
        meta.append(node('span','player-id',' · '+entry.browserId));
        player.append(node('span','player-name',entry.displayName),meta);
        const status=td(undefined,'score-status');
        status.append(node('span','tag '+(entry.hidden?'hidden-tag':'visible-tag'),entry.hidden?'Hidden':'Visible'));
        const button=node('button','row-action','View');
        button.type='button';button.id='view-'+entry.id;button.dataset.entry=entry.id;
        button.setAttribute('aria-label','View '+entry.displayName+' · '+scoreLabel(entry));
        const actions=td(undefined,'score-actions');actions.append(button);
        const cells=[td(rank??'—','score-rank'),player,td(scoreLabel(entry),'score-value'),status,actions];
        for(const cell of cells)cell.setAttribute('role','cell');
        row.append(...cells);
        return row;
    }
    function boards(){
        const mode=$('board-mode').value,date=$('board-date').value,status=$('board-status').value;
        const search=$('board-name').value.trim().toLocaleLowerCase(),device=$('board-device').value;
        const ranked=rankedBoard(results,state,mode,date);
        const hidden=boardResults(results,state,mode,date).filter(row=>row.hidden);
        const list=[...ranked,...hidden].filter(row=>(status==='all'||row.hidden===(status==='hidden'))&&
            (device==='all'||(row.device??'unknown')===device)&&
            (!search||[row.displayName,row.name,row.browserId].some(value=>value.toLocaleLowerCase().includes(search))));
        $('board-rows').replaceChildren(...list.map(row=>scoreRow(row,row.rank)));
        $('board-count').textContent=ranked.length+' visible · '+hidden.length+' hidden';
        $('board-empty').hidden=list.length>0;
    }
    function publicSummary(date,id){
        $(id).replaceChildren(...modes.map(mode=>{
            const leading=rankedBoard(results,state,mode,date).filter(row=>row.rank===1);
            const line=node('div','public-row');
            line.append(node('span','public-mode',MODES[mode].label),
                node('span','public-player',leading.map(row=>row.displayName).join(', ')||'No visible scores'),
                node('span','public-score',leading.length?scoreLabel(leading[0]):'—'));
            return line;
        }));
    }
    const actions={hide:'Hidden',restore:'Restored',rename:'Name edited'};
    function audit(){
        const feed=$('audit-log');
        if(!state.audit.length){feed.replaceChildren(node('p','empty',(live?'No moderation changes yet.':'No changes yet. Try reviewing a sample result.')));return;}
        const list=node('ul','audit');
        for(const event of state.audit.slice(0,8)){
            const row=node('li');
            row.append(node('strong','',actions[event.action]+' · '+event.displayName),
                node('small','',event.reason),
                node('small','',(event.actor??'Preview admin')+' · '+auditTime.format(new Date(event.at))+' ET',
                    node('small','',event.mode&&event.date?MODES[event.mode].label+' · '+fmtDate(event.date,true):'')));
            list.append(row);
        }
        feed.replaceChildren(list);
    }
    function refreshResults(){
        boards();
        publicSummary(today,'public-today');
        publicSummary(yesterday,'public-yesterday');
        audit();
    }
    $('board-filters').onsubmit=event=>event.preventDefault();
    for(const id of ['board-mode','board-status','board-device'])$(id).onchange=boards;
    let requestNumber=0;
    async function loadBoard(){
        const generation=++requestNumber;
        const day=$('board-date').value;
        if(!day||!$('board-date').checkValidity())return;
        if(!live){boards();return;}
        try{
            const data=await source.load(day);
            if(generation!==requestNumber)return;
            results=data.results;state=data.state;refreshResults();
        }catch(error){
            if(generation===requestNumber)announce(error.message);
        }
    }
    boardDate.oninput=syncBoardDate;
    boardDate.onchange=()=>{syncBoardDate();loadBoard();};
    $('board-name').oninput=boards;
    $('board-rows').onclick=event=>{
        const button=event.target.closest('[data-entry]');
        if(button){returnFocus=button.id;openResult(button.dataset.entry);}
    };

    function fact(label,value,className=''){
        const item=node('div',className);
        item.append(node('dt','',label),node('dd','',value));
        return item;
    }
    function setups(){
        $('setup-cards').replaceChildren(...data.setup.map(info=>{
            const card=node('article','card');
            const top=node('div','card-head'),title=node('div');
            title.append(node('p','eyebrow',info.title),node('h3','setup-title',fmtDate(info.date,true)));
            top.append(title,node('span','tag '+(info.status==='Locked'?'visible-tag':'warning'),info.status));
            const metadata=[['Weather source',info.source],['Forecast valid',localTime(info.valid)],
                ['Forecast fetched',localTime(info.fetched)],['Game build',info.build]];
            const prior=(i)=>fact(...metadata[i],'setup-desktop-fact');
            const facts=node('dl','facts setup-facts');
            facts.append(prior(0),fact('Forecast conditions',info.weather,'setup-conditions'),
                fact('In-game wind',info.wind),fact('Green speed',info.stimp),prior(1),prior(2),prior(3));
            const details=node('details','setup-mobile-details'),more=node('dl','facts');
            more.append(...metadata.map(([label,value])=>fact(label,value)));
            details.append(node('summary','','Forecast details'),more);
            const lines=node('table','setup-lineups'),body=node('tbody');
            lines.setAttribute('aria-label',info.title+' lineups');
            for(const mode of modes){
                const tr=node('tr'),th=node('th','',MODES[mode].label);th.scope='row';
                const holes=info.lineup[mode];
                tr.append(th,td(mode==='nine'?'Holes 1–9':mode==='eighteen'?'Holes 1–18':
                    (holes.length===1?'Hole ':'Holes ')+holes.join(' · ')));
                body.append(tr);
            }
            lines.append(body);
            card.append(top,facts,details,node('p','footnote',info.note),lines);
            return card;
        }));
    }

    function resetAction(){
        action=null;
        form.reset();
        form.hidden=true;
        $('detail-actions').hidden=false;
        $('action-error').hidden=true;
    }
    function openResult(id){
        const raw=results.find(item=>item.id===id);
        if(!raw)return;
        detailId=id;
        const row=presentEntry(state,raw);
        resetAction();
        $('detail-kicker').textContent=MODES[row.mode].label+' · '+fmtDate(row.date,true);
        $('detail-title').textContent=row.displayName;
        $('detail-id').textContent=row.browserId+' · '+deviceLabel(row.device)+(live?'':' · Sample result');
        $('detail-facts').replaceChildren(fact('Result',scoreLabel(row)),fact('Attempt','Finished and posted'),
            fact('Published',localTime(row.publishedAt)),fact('Original display name',row.name),
            fact('Holes',row.mode==='nine'?'1–9':row.mode==='eighteen'?'1–18':(row.holes??[]).join(' · ')||'Not recorded'),
            fact('Board status',row.hidden?'Hidden':'Visible'));
        const reason=knownChanges(state,id).reason;
        $('detail-hidden').hidden=!row.hidden;
        $('detail-hidden').textContent=row.hidden?'Hidden from all public listings. '+(reason??''):'';
        $('hide-button').hidden=row.hidden;
        $('restore-button').hidden=!row.hidden;
        const related=results.filter(item=>item.browserId===row.browserId&&item.id!==id).slice(-5).reverse();
        $('related').open=false;
        $('related').hidden=related.length===0;
        $('related-rows').replaceChildren(...related.map(item=>{
            const view=presentEntry(state,item);
            const li=node('li','',fmtDate(view.date)+' · '+MODES[view.mode].label+' · '+scoreLabel(view)+(view.hidden?' · Hidden':''));
            return li;
        }));
        if(!dialog.open)dialog.showModal();
    }
    $('action-reason').add(option('','Choose a reason'));
    for(const value of HIDE_REASONS)$('action-reason').add(option(value,value));
    $('detail-actions').onclick=event=>{
        const button=event.target.closest('[data-action]');
        if(!button)return;
        action=button.dataset.action;
        const label=action==='hide'?'Hide this result':action==='restore'?'Restore result':'Edit display name';
        $('action-title').textContent=label;
        $('action-context').textContent=action==='hide'?
            'This removes the result from the leaderboard and winner summaries. The original round and attempt are kept.':
            action==='restore'?'This puts the result back on the leaderboard and updates the rankings.':
                'This changes the public name on this result only. The score and browser ID stay the same.';
        $('reason-field').hidden=action!=='hide';
        $('name-field').hidden=action!=='rename';
        $('action-name').disabled=action!=='rename';
        $('action-name').required=action==='rename';
        $('action-name').value=action==='rename'?$('detail-title').textContent:'';
        $('action-reason').disabled=action!=='hide';
        $('action-reason').required=action==='hide';
        $('confirm-action').textContent=action==='rename'?'Save display name':label;
        $('confirm-action').className='button '+(action==='hide'?'danger':'primary');
        $('detail-actions').hidden=true;
        form.hidden=false;
        $(action==='rename'?'action-name':action==='hide'?'action-reason':'action-note').focus();
    };
    $('cancel-action').onclick=()=>{
        const lastAction=action;
        resetAction();
        $('detail-actions').querySelector('[data-action="'+lastAction+'"]')?.focus();
    };
    dialog.querySelector('[data-close]').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>{
        resetAction();
        ($(returnFocus)??$('board-name')).focus({preventScroll:true});
        detailId=returnFocus=null;
    });
    form.onsubmit=async event=>{
        event.preventDefault();
        const confirm=$('confirm-action');
        if(confirm.disabled)return;
        confirm.disabled=true;
        const requestedAction=action;
        try{
            const request={id:detailId,action:requestedAction,reason:$('action-reason').value,
                name:$('action-name').value,note:$('action-note').value,version:knownChanges(state,detailId).version??0};
            if(live){
                const next=await source.moderate(request,$('board-date').value);
                results=next.results;state=next.state;
            }else state=moderate(results,state,request);
            const message=requestedAction==='hide'?'Result hidden. Rankings updated.':requestedAction==='restore'?
                'Result restored. Rankings updated.':'Display name updated.';
            const saved=live||saveState();
            refreshResults();
            dialog.close();
            announce(message+(saved?'':' This browser will reset the preview on reload.'));
        }catch(error){
            $('action-error').textContent=error.message;
            $('action-error').hidden=false;
        }finally{confirm.disabled=false;}
    };
    window.addEventListener('hashchange',navigate);
    window.addEventListener('storage',event=>{
        if(!live&&event.key===storeKey){state=loadState();refreshResults();}
    });
    if(!live){glance();overview();setups();}
    refreshResults();
    navigate();
    $('app').hidden=false;
}
