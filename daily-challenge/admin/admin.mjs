import {mountHighlights} from './highlights-panel.mjs?v=3';
import {highlightsSnapshot} from './highlights-snapshot.mjs?v=1';
import {mountDashboard} from './dashboard.mjs?v=10-overview-period';
import {makeSample} from './sample-data.mjs?v=8-recap';
import {easternDay} from './model.mjs?v=2';
import {mountAdminTGN} from './tgn-feed.mjs?v=1';
import {loadTGNPreview} from '../daily/tgn-preview-source.mjs?v=1';
import {buildId} from '../core/build-info.mjs';
import {mountPinSheet} from './pin-sheet/panel.mjs?v=1';
import {alignSampleSetup,readRehearsal,rehearsalPracticeURL} from './pin-sheet/pages.mjs?v=1';

import {mountHomeNotice} from './home-notice.mjs?v=2';
import {mountWhatsNewAdmin} from './whats-new.mjs?v=3';

const highlightOverviewSample=()=>makeSample(highlightsSnapshot.through);
const isPreview=location.hostname.endsWith('.github.io')||['localhost','127.0.0.1','[::1]'].includes(location.hostname);
if(isPreview){
    const today=easternDay(),sample=makeSample(today);
    let data;
    try{data=await readRehearsal();}
    catch{/* The dashboard still works if the optional pin data is unavailable. */}
    const setup=data?alignSampleSetup(sample,data.days):sample.setup;
    const overview=highlightOverviewSample();
    const highlights=mountHighlights(document.getElementById('scoring-highlights'),highlightsSnapshot,{snapshot:true,sharedPeriod:true});
    let tgn;
    try{
        const news=await loadTGNPreview(new URLSearchParams(location.search).get('tgn'));
        tgn=mountAdminTGN(document.getElementById('admin-tgn'),news);
    }catch{
        document.getElementById('admin-tgn-empty').textContent='TGN Feed is temporarily unavailable.';
    }
    mountDashboard({...sample,buildId,setup,overview,onOverviewPeriod(value){
        highlights.setPeriod(value);
        tgn?.setPeriod(value);
    }});
    mountWhatsNewAdmin(document.getElementById('whats-new-admin'));
    mountHomeNotice(document.getElementById('homepage-notice-admin'));
    const panel=document.getElementById('daily-pin-sheet');
    if(data)mountPinSheet(panel,{data,today,practiceURL:rehearsalPracticeURL});
    else document.getElementById('pin-sheet-status').textContent='The Pin Sheet rehearsal is temporarily unavailable. Reload to try again.';
}else document.getElementById('unavailable').hidden=false;
