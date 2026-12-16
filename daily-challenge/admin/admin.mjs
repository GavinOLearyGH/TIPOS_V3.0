import {mountDashboard} from './dashboard.mjs?v=13-round-performance';
import {makeSample} from './sample-data.mjs?v=9-player-history';
import {easternDay} from './model.mjs?v=2';
import {mountAdminTGN} from './tgn-feed.mjs?v=2';
import {loadTGNPreview,previewStories} from '../daily/tgn-preview-source.mjs?v=2';
import {buildId} from '../core/build-info.mjs';
import {mountPinSheet} from './pin-sheet/panel.mjs?v=1';
import {alignSampleSetup,readRehearsal,rehearsalPracticeURL} from './pin-sheet/pages.mjs?v=1';

import {mountHomeNotice} from './home-notice.mjs?v=3';
import {mountWhatsNewAdmin} from './whats-new.mjs?v=3';

const isPreview=location.hostname.endsWith('.github.io')||['localhost','127.0.0.1','[::1]'].includes(location.hostname);
if(isPreview){
    const today=easternDay(),sample=makeSample(today);
    let data;
    try{data=await readRehearsal();}
    catch{/* The dashboard still works if the optional pin data is unavailable. */}
    const setup=data?alignSampleSetup(sample,data.days):sample.setup;
    let tgn,recapPreview,overview=sample;
    try{
        const news=await loadTGNPreview(new URLSearchParams(location.search).get('tgn'));
        overview=makeSample(news.data.through);
        tgn=mountAdminTGN(document.getElementById('admin-tgn'),news);
        const demo=news.sample?makeSample(news.sample.through):null;
        recapPreview={
            data:period=>period===1&&demo?demo:overview,
            stories:period=>previewStories(news.data,period,news.sample).filter(story=>story.kind!=='event-news')
        };
    }catch{
        document.getElementById('admin-tgn-empty').textContent='TGN Feed is temporarily unavailable.';
    }
    mountDashboard({...sample,buildId,setup,overview,recapPreview,onOverviewPeriod(value){
        tgn?.setPeriod(value);
    }});
    mountWhatsNewAdmin(document.getElementById('whats-new-admin'));
    mountHomeNotice(document.getElementById('homepage-notice-admin'));
    const panel=document.getElementById('daily-pin-sheet');
    if(data)mountPinSheet(panel,{data,today,practiceURL:rehearsalPracticeURL});
    else document.getElementById('pin-sheet-status').textContent='The Pin Sheet rehearsal is temporarily unavailable. Reload to try again.';
}else document.getElementById('unavailable').hidden=false;
