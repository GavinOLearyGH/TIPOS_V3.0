import {mountPinWatch} from './pin-watch.mjs?v=3';
import {playerLabel} from '../ui/leaderboard.mjs?v=16-board';
import {highlightLabels} from '../core/scoring-highlights.mjs';
import {selectTGNStories} from './tgn-stories.mjs?v=2';

const metrics=[['shots','Shots taken'],['attempts','Ace Attempts'],['birdies','Birdies'],
    ['aces','Aces'],['eagles','Eagles'],['albatrosses','Albatrosses']];
const periodLabels={'1':'Today','7':'Last 7 days','0':'All time'};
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

function holeContext(story){
    if(story.kind==='hat-trick'){
        const holes=story.holes;
        return holes.every((hole,i)=>!i||hole===holes[i-1]+1)?'Holes '+holes[0]+'–'+holes.at(-1):'Holes '+holes.join(', ');
    }
    return Number.isInteger(story.hole)?'No. '+story.hole:'';
}
function contextText(story){
    const date=node('time',shortDate.format(dateValue(story.date)));
    date.dateTime=story.date;
    const context=node('span',undefined,'tipsn-context muted');
    context.append(date,...[story.event||modes[story.mode],holeContext(story)].filter(Boolean).map(value=>' · '+value));
    return context;
}
function distanceText(shot){
    return (shot.unit==='ft'?shot.distance.toFixed(1):Math.round(shot.distance))+' '+shot.unit;
}
const relativeScore=(strokes,par)=>strokes===par?'E':strokes<par?'−'+(par-strokes):'+'+(strokes-par);
function resultLabel(story){
    if(story.kind==='round-of-day')return 'Round of the Day';
    if(highlightLabels[story.kind])return highlightLabels[story.kind];
    if(story.kind==='hat-trick')return story.holes.length===3?'Birdie Hat Trick':story.holes.length+' straight birdies';
    if(story.kind==='putt')return 'Holed a '+distanceText(story.finish)+' putt';
    return 'Holed out from '+distanceText(story.finish);
}
const hasDetails=story=>Boolean(story.finish||story.birdies?.length||story.leaders?.length);

function storyHeader(story){
    const header=node('span',undefined,'tgn-story-head');
    const player=node('span');
    const players=story.leaders??[story];
    players.forEach((leader,index)=>{
        if(index)player.append(' & ');
        player.append(playerLabel(leader));
    });
    const context=contextText(story);
    if(story.provisional)context.append(' · So far');
    player.append(context);
    const result=node('span',undefined,'tgn-story-result');
    const badge=highlightLabels[story.kind];
    const title=node('strong',resultLabel(story),badge?'tgn-badge':'tgn-story-title');
    if(badge)title.dataset.achievement=story.kind;
    result.append(title);
    if(story.kind==='round-of-day'){
        const score=story.strokes+' ('+relativeScore(story.strokes,story.par)+')';
        const clean=story.leaders.every(row=>row.bogeyFree)?' · Bogey-free':'';
        result.append(node('span',score+clean,'tipsn-context muted'));
    }else if(Number.isInteger(story.par)&&Number.isInteger(story.strokes)){
        result.append(node('span',story.strokes+' on a par '+story.par,'tipsn-context muted'));
    }
    header.append(player);
    if(hasDetails(story)){
        header.classList.add('tgn-story-with-details');
        const info=node('span',undefined,'tgn-details-icon');
        const glyph=node('span',undefined,'tgn-details-chevron');
        glyph.setAttribute('aria-hidden','true');
        const detailsLabel=story.kind==='hat-trick'?'Birdies by hole':
            story.kind==='round-of-day'?'View scorecard':'Shot details';
        info.append(glyph,node('span',detailsLabel,'tipsn-sr'));
        header.append(info);
    }
    header.append(result);
    return header;
}
function shotFacts(shot){
    const values=[['Distance to cup',distanceText(shot)],['Club',shot.club]];
    if(shot.wind)values.push(['Wind at release',shot.wind.mph+' mph '+shot.wind.direction+' along the target line']);
    return values;
}

function factsList(values){
    const facts=node('dl');
    for(const [label,value] of values){
        const fact=node('div');
        fact.append(node('dt',label),node('dd',value));
        facts.append(fact);
    }
    return facts;
}

function storyDetails(story){
    const details=node('div',undefined,'tgn-shot-details');
    if(story.kind==='round-of-day'){
        details.classList.add('tgn-round-scorecard');
        for(const leader of story.leaders){
            const scorecard=leader.scorecard.map(({hole,strokes,par})=>['No. '+hole,strokes+' ('+relativeScore(strokes,par)+')']);
            if(story.leaders.length>1)details.append(node('p',leader.name));
            details.append(factsList(scorecard));
        }
        return details;
    }
    const values=story.birdies?.length
        ?story.birdies.map(({hole,strokes,par})=>['No. '+hole,strokes+' on a par '+par])
        :shotFacts(story.finish);
    details.append(factsList(values));
    return details;
}

function tipmasRow(row,story){
    const heading=node('div',undefined,'tgn-tipmas-heading');
    heading.append(node('span','TIPmas','tgn-tipmas-label'),contextText(story));
    const title=node('strong',story.name,'tgn-story-title');
    const url=new URL('events/series.html',document.baseURI);
    const {series,view,day}=story.destination;
    url.searchParams.set('series',series);
    if(view)url.searchParams.set('view',view);
    if(day)url.searchParams.set('day',day);
    const label=view==='tournament'?'View final standings':day?'View Day '+day+' leaderboard':'View TIPmas';
    const link=node('a',label);
    link.href=url;
    row.classList.add('tgn-tipmas-news');
    row.append(heading,title,node('p',story.text,'tipsn-context muted'),link);
    return row;
}

function rowFor(story){
    const row=node('li',undefined,'tgn-story');
    if(story.kind==='tipmas-news')return tipmasRow(row,story);
    const headline=storyHeader(story);
    if(hasDetails(story)){
        const details=node('details');
        const summary=node('summary');
        summary.append(headline);
        details.append(summary,storyDetails(story));
        row.append(details);
    }else row.append(headline);
    return row;
}

export function mountTIPSN(section,data,{sample=null}={}){
    const $=id=>section.querySelector('#'+id);
    const filters=$('tipsn-period'),feed=$('tipsn-feed'),stats=$('tipsn-stats');
    const source=data.source??'Daily Challenge · Preview through '+longDate.format(dateValue(data.through))+' Eastern · Player names anonymized';
    const render=period=>{
        const isSample=period==='1'&&sample;
        const info=isSample?sample.totals:data.periods[period];
        if(!info)return;
        $('tipsn-source').textContent=isSample?'Today demo · Includes a verified replay':source;
        for(const button of filters.querySelectorAll('button'))button.setAttribute('aria-pressed',button.dataset.period===period);
        stats.replaceChildren(...metrics.map(([key,label])=>{
            const block=node('div');
            block.append(node('dt',label),node('dd',Number.isFinite(info[key])?number.format(info[key]):'—'));
            return block;
        }));
        const input=isSample?sample.stories:data.stories;
        const through=isSample?sample.through:data.through;
        const stories=selectTGNStories(input,{through,period:Number(period)});
        if(!isSample&&data.eventNews){
            const events=selectTGNStories(data.eventNews.stories,{through:data.eventNews.through,period:Number(period)});
            stories.push(...events);
        }
        feed.replaceChildren(...stories.map(rowFor));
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
    const {tipsnPreview,todayStoryDemo}=await import('./tipsn-preview.mjs?v=8');
    const {previewRounds}=await import('./tgn-rounds-preview.mjs?v=1');
    const {crossoverDemo,scheduledTipmasPreview,tipmasRehearsalFeed}=await import('./tgn-crossover-preview.mjs?v=1');
    const stories=[...previewRounds,...tipsnPreview.stories].sort((a,b)=>b.date.localeCompare(a.date));
    const demo=params.get('tgn');
    const preview=demo==='tipmas'?tipmasRehearsalFeed():{...tipsnPreview,stories,eventNews:scheduledTipmasPreview()};
    const sample=demo==='demo'?todayStoryDemo():null;
    if(sample)sample.stories.push(...crossoverDemo(sample.through));
    mountTIPSN(section,preview,{sample});
    mountPinWatch(document.getElementById('pin-watch'),{demo:params.get('pinwatch')==='demo'});
}
