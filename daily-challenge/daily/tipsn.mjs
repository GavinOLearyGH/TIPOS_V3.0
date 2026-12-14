import {playerLabel,closestResult} from '../ui/leaderboard.mjs?v=16-board';
import {highlightLabels} from '../core/scoring-highlights.mjs';

const metrics=[['attempts','Ace Attempts'],['aces','Aces'],['eagles','Eagles'],['albatrosses','Albatrosses']];
const modes={ace:'Play 1',three:'Play 3',nine:'Play 9',eighteen:'Play 18'};
const number=new Intl.NumberFormat('en-US');
const shortDate=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
const longDate=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const dateValue=day=>new Date(day+'T12:00:00Z');
const node=(tag,text,cls)=>{
    const el=document.createElement(tag);
    if(text!==undefined)el.textContent=text;
    if(cls)el.className=cls;
    return el;
};
function time(day){
    const el=node('time',shortDate.format(dateValue(day)));
    el.dateTime=day;
    return el;
}
function holeLabel(hole){return Number.isInteger(hole)?'No. '+hole:null;}
function contextText(day,mode,hole){
    const ctx=node('span',undefined,'tipsn-context muted');
    ctx.append(time(day),...([mode,holeLabel(hole)].filter(Boolean).map(value=>' · '+value)));
    return ctx;
}
function rowFor(entry){
    const row=node('tr'),player=node('td'),score=node('td');
    player.append(playerLabel(entry),contextText(entry.date,modes[entry.mode],entry.hole));
    score.append(node('strong',highlightLabels[entry.kind],'tipsn-result'),node('span',entry.strokes+' on a par '+entry.par,'tipsn-context muted'));
    if(entry.finish?.yards>=10&&typeof entry.finish.club==='string'){
        const details=node('div',undefined,'tipsn-finish');
        details.append(node('small','Holed out from '+entry.finish.yards+' yds with a '+entry.finish.club,'muted'));
        player.append(details);
    }
    row.append(player,score);
    return row;
}

export function mountTIPSN(section,data){
    const $=id=>section.querySelector('#'+id);
    const filters=$('tipsn-period'),table=$('tipsn-table'),body=table.tBodies[0],stats=$('tipsn-stats');
    const closest=$('tipsn-closest');
    const render=period=>{
        const info=data.periods[period];
        if(!info)return;
        for(const button of filters.querySelectorAll('button'))button.setAttribute('aria-pressed',button.dataset.period===period);
        stats.replaceChildren(...metrics.map(([key,label])=>{
            const block=node('div');
            block.append(node('dt',label),node('dd',number.format(info[key])));
            return block;
        }));
        body.replaceChildren(...info.highlights.map(rowFor));
        table.hidden=!info.highlights.length;
        $('tipsn-empty').hidden=info.highlights.length>0;
        if(info.closest){
            const miss=info.closest;
            closest.replaceChildren(node('strong',miss.mm<15.24?'<0.1 ft':closestResult(miss),'tipsn-close-distance'),
                playerLabel(miss),contextText(miss.date,'Play 1',miss.hole));
        }else closest.replaceChildren(node('p','No posted Play 1 near misses in this period.','muted'));
        $('tipsn-summary').textContent=(period==='0'?'All time':'Last 7 days')+' · '+number.format(info.highlights.length)+' recent highlights shown';
    };
    filters.addEventListener('click',event=>{
        const button=event.target.closest('button[data-period]');
        if(button)render(button.dataset.period);
    });
    $('tipsn-source').textContent='Daily Challenge · Preview through '+longDate.format(dateValue(data.through))+' Eastern · Player names anonymized';
    render('7');
    section.hidden=false;
}

const section=document.getElementById('tipsn');
const previewHost=location.hostname.endsWith('.github.io')||['localhost','127.0.0.1','[::1]'].includes(location.hostname);
if(section&&previewHost){
    const {tipsnPreview}=await import('./tipsn-preview.mjs?v=1');
    mountTIPSN(section,tipsnPreview);
}
