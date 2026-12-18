import {stripPhase7} from './tipdaily-phase7-strip.mjs';
// Reverse *only* the explicitly approved Phase 6 presentation additions for the historical guards.
export const phase6Replacements={
 'daily-challenge/index.html':[
  ['<link rel="stylesheet" href="./daily/tipdaily-news-events-v1.1.css?v=1">\n',''],
  ['home-notice.mjs?v=2-phase6"','home-notice.mjs?v=2"'],
  ['tipsn.mjs?v=14-phase6"','tipsn.mjs?v=14"']
 ],
 'daily-challenge/events/index.html':[
  ['<link rel="stylesheet" href="../daily/tipdaily-news-events-v1.1.css?v=1">\n',''],
  ['event.mjs?v=53-tipmas-navigation-phase6b"','event.mjs?v=53-tipmas-navigation"']
 ],
 'daily-challenge/events/series.html':[
  ['<link rel="stylesheet" href="../daily/tipdaily-news-events-v1.1.css?v=1">\n',''],
  ['series.mjs?v=62-tipmas-launch-preview-phase6b"','series.mjs?v=62-tipmas-launch-preview"']
 ],
 'daily-challenge/events/event.mjs':[
  ["import {ordinaryEventPresentation} from './ordinary-event-presentation.mjs?v=1';\nimport {mountOrdinaryEventHeader} from './ordinary-event-header.mjs?v=1';\n",''],
  [" document.body.classList.toggle('tipdaily-standard-event',!tipmas&&ordinaryEventPresentation(event));\n mountOrdinaryEventHeader();\n",''],
  [" document.body.classList.toggle('tipdaily-standard-event',!tipmas&&ordinaryEventPresentation({id}));\n mountOrdinaryEventHeader();\n",'']
 ],
 'daily-challenge/events/series.mjs':[
  ["import {ordinaryEventPresentation} from './ordinary-event-presentation.mjs?v=1';\nimport {mountOrdinaryEventHeader} from './ordinary-event-header.mjs?v=1';\n",''],
  ["\n  document.body.classList.toggle('tipdaily-standard-event',!launchPreview&&ordinaryEventPresentation(series));\n  mountOrdinaryEventHeader();",'']
 ],
 'daily-challenge/daily/tipsn.mjs':[
  ["import {ordinaryEventPresentation} from '../events/ordinary-event-presentation.mjs?v=1';\n",''],
  ["        feed.replaceChildren(...stories.map(story=>{\n            const row=tgnStoryRow(story);\n            if(story.kind==='event-news'&&ordinaryEventPresentation(story))row.classList.add('tipdaily-standard-event-story');\n            return row;\n        }));","        feed.replaceChildren(...stories.map(tgnStoryRow));"]
 ],
 'daily-challenge/daily/home-notice.mjs':[
  ["import {ordinaryEventNotice} from '../events/ordinary-event-presentation.mjs?v=1';\n",''],
  ["\n    if(ordinaryEventNotice(published,base))instance.card.classList.add('tipdaily-standard-event-notice');",'']
 ]
};
export function stripPhase6(path,text){
 text=stripPhase7(path,text);
 for(const [before,after] of phase6Replacements[path]??[])text=text.replace(before,after);
 return text;
}
