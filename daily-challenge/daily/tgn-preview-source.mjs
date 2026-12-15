import {selectTGNStories} from './tgn-stories.mjs?v=2';

export async function loadTGNPreview(demo){
    const [{tipsnPreview,todayStoryDemo},{previewRounds},crossover]=await Promise.all([
        import('./tipsn-preview.mjs?v=9'),
        import('./tgn-rounds-preview.mjs?v=1'),
        import('./tgn-crossover-preview.mjs?v=3')
    ]);
    const stories=[...previewRounds,...tipsnPreview.stories].sort((a,b)=>b.date.localeCompare(a.date));
    const data=demo==='events'?crossover.eventRehearsalFeed():demo==='tipmas'?crossover.tipmasRehearsalFeed():
        {...tipsnPreview,stories,eventNews:crossover.scheduledTipmasPreview()};
    const sample=demo==='demo'?todayStoryDemo():null;
    if(sample)sample.stories.push(...crossover.crossoverDemo(sample.through));
    return {data,sample};
}

export function previewStories(data,period,sample){
    if(period===1&&sample)return selectTGNStories(sample.stories,{through:sample.through,period});
    const stories=selectTGNStories(data.stories,{through:data.through,period});
    if(data.eventNews){
        const events=selectTGNStories(data.eventNews.stories,{through:data.eventNews.through,period});
        stories.push(...events);
    }
    return stories;
}

export function previewTotals(data,period,sample){
    return period===1&&sample?sample.totals:data.periods[period];
}
