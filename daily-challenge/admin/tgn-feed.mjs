import {tgnStoryRow} from '../daily/tgn-story-view.mjs?v=1';
import {previewStories,previewTotals} from '../daily/tgn-preview-source.mjs?v=2';
import {renderTGNNumbers} from '../daily/tgn-numbers.mjs?v=1';

const messages={
    all:'No TGN stories in this period.',
    daily:'No Daily Challenge stories in this period.',
    events:'No event stories in this period.'
};
const matcher={
    all:()=>true,
    daily:story=>story.kind!=='event-news',
    events:story=>story.kind==='event-news'
};
const date=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});

export function mountAdminTGN(root,{data,sample}){
    const $=selector=>root.querySelector(selector);
    const buttons=$('#admin-tgn-filters'),feed=$('#admin-tgn-stories');
    const source=$('#admin-tgn-source'),numbers=$('#admin-tgn-numbers'),empty=$('#admin-tgn-empty');
    const through=date.format(new Date(data.through+'T12:00Z'));
    let period=7,category='all';
    function renderFeed(){
        const stories=previewStories(data,period,sample).filter(matcher[category]);
        for(const button of buttons.querySelectorAll('button')){
            button.setAttribute('aria-pressed',button.dataset.stories===category);
        }
        feed.replaceChildren(...stories.map(tgnStoryRow));
        feed.hidden=!stories.length;
        empty.hidden=stories.length>0;
        empty.textContent=messages[category];
    }
    function renderPeriod(){
        source.textContent=period===1&&sample?'Today demo · Includes a verified replay':
            data.source??'Daily Challenge preview through '+through+' Eastern · Player names anonymized';
        renderTGNNumbers(numbers,previewTotals(data,period,sample));
        renderFeed();
    }
    buttons.addEventListener('click',event=>{
        const selected=event.target.closest('button[data-stories]')?.dataset.stories;
        if(selected&&selected!==category){
            category=selected;
            renderFeed();
        }
    });
    renderPeriod();
    return {setPeriod(value){
        if(value===period)return;
        period=value;
        renderPeriod();
    }};
}
