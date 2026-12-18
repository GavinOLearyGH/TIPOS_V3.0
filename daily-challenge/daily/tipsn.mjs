import {mountPinWatch} from './pin-watch.mjs?v=3';
import {tgnStoryRow} from './tgn-story-view.mjs?v=1';
import {loadTGNPreview,previewStories,previewTotals} from './tgn-preview-source.mjs?v=2';
import {renderTGNNumbers} from './tgn-numbers.mjs?v=1';

import {ordinaryEventPresentation} from '../events/ordinary-event-presentation.mjs?v=1';
const periodLabels={'1':'Today','7':'Last 7 days','0':'All time'};
const number=new Intl.NumberFormat('en-US');
const longDate=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const dateValue=day=>new Date(day+'T12:00:00Z');
export function mountTIPSN(section,data,{sample=null}={}){
    const $=id=>section.querySelector('#'+id);
    const filters=$('tipsn-period'),feed=$('tipsn-feed'),stats=$('tipsn-stats');
    const source=data.source??'Daily Challenge · Preview through '+longDate.format(dateValue(data.through))+' Eastern · Player names anonymized';
    const render=period=>{
        const isSample=period==='1'&&sample;
        const info=previewTotals(data,Number(period),sample);
        if(!info)return;
        $('tipsn-source').textContent=isSample?'Today demo · Includes a verified replay':source;
        for(const button of filters.querySelectorAll('button'))button.setAttribute('aria-pressed',button.dataset.period===period);
        renderTGNNumbers(stats,info);
        const stories=previewStories(data,Number(period),sample);
        feed.replaceChildren(...stories.map(story=>{
            const row=tgnStoryRow(story);
            if(story.kind==='event-news'&&ordinaryEventPresentation(story))row.classList.add('tipdaily-standard-event-story');
            return row;
        }));
        feed.hidden=!stories.length;
        $('tipsn-empty').hidden=stories.length>0;
        $('tipsn-empty').textContent=period==='1'?'No posted highlights today yet.':'No posted highlights in this period.';
        $('tipsn-summary').textContent=periodLabels[period]+' · '+number.format(stories.length)+' recent highlights shown';
    };
    filters.addEventListener('click',event=>{
        const button=event.target.closest('button[data-period]');
        if(button)render(button.dataset.period);
    });
    render('1');
    section.hidden=false;
}

const section=document.getElementById('tgn');
const previewHost=location.hostname.endsWith('.github.io')||['localhost','127.0.0.1','[::1]'].includes(location.hostname);
if(section&&previewHost){
    const params=new URLSearchParams(location.search);
    const {data:preview,sample}=await loadTGNPreview(params.get('tgn'));
    mountTIPSN(section,preview,{sample});
    mountPinWatch(document.getElementById('pin-watch'),{demo:params.get('pinwatch')==='demo'});
}
