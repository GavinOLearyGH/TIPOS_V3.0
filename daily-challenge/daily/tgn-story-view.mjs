import {playerLabel} from '../ui/leaderboard.mjs?v=16-board';
import {highlightLabels} from '../core/scoring-highlights.mjs';
import {roundScorecard} from './tgn-scorecard.mjs?v=1';

const modes={ace:'Play 1',three:'Play 3',nine:'Play 9',eighteen:'Play 18'};
const shortDate=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
const dateValue=day=>new Date(day+'T12:00Z');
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
    context.append(date,...[story.context||story.event||modes[story.mode],holeContext(story)].filter(Boolean).map(value=>' · '+value));
    return context;
}
function distanceText(shot){
    return (shot.unit==='ft'?shot.distance.toFixed(1):Math.round(shot.distance))+' '+shot.unit;
}
const relativeScore=(strokes,par)=>strokes===par?'E':strokes<par?'−'+(par-strokes):'+'+(strokes-par);
export function resultLabel(story){
    if(story.kind==='event-news')return story.result;
    if(story.kind==='round-of-day')return 'Round of the Day';
    if(highlightLabels[story.kind])return highlightLabels[story.kind];
    if(story.kind==='hat-trick')return story.holes.length===3?'Birdie Hat Trick':story.holes.length+' straight birdies';
    if(story.kind==='putt')return 'Holed a '+distanceText(story.finish)+' putt';
    return 'Holed out from '+distanceText(story.finish);
}
export function recapStoryLine(story){
    const players=(story.leaders??[story]).map(player=>player.name).join(' & ');
    const context=[shortDate.format(dateValue(story.date)),modes[story.mode],holeContext(story)].filter(Boolean).join(' · ');
    const score=story.kind==='round-of-day'?' · '+story.strokes+' ('+relativeScore(story.strokes,story.par)+')':'';
    return players+' — '+resultLabel(story)+score+' ('+context+')';
}

const hasDetails=story=>Boolean(story.finish||story.birdies?.length||story.leaders?.length||story.link);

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
    const achievement=story.achievement??story.kind;
    const badge=highlightLabels[achievement];
    const title=node('strong',resultLabel(story),badge?'tgn-badge':'tgn-story-title');
    if(badge)title.dataset.achievement=achievement;
    result.append(title);
    if(story.kind==='event-news'&&story.summary){
        result.append(node('span',story.summary,'tipsn-context muted'));
    }else if(story.kind==='round-of-day'){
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
            story.kind==='round-of-day'?'View scorecard':story.kind==='event-news'?'Event details':'Shot details';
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
    if(story.kind==='round-of-day')return roundScorecard(story.leaders);
    const details=node('div',undefined,'tgn-shot-details');
    if(story.kind==='event-news'){
        if(story.text)details.append(node('p',story.text,'tipsn-context muted'));
        details.append(eventLink(story.link));
        return details;
    }
    const values=story.birdies?.length
        ?story.birdies.map(({hole,strokes,par})=>['No. '+hole,strokes+' on a par '+par])
        :shotFacts(story.finish);
    details.append(factsList(values));
    return details;
}

function eventLink({series,event,view,day,site}){
    const paths={tipmas:'tipmas-build/',custom:'custom-events-build/'};
    const root=new URL('../',import.meta.url);
    const url=new URL((paths[site]??'')+(series?'events/series.html':'events/'),root);
    url.searchParams.set(series?'series':'event',series??event);
    if(series&&view)url.searchParams.set('view',view);
    if(day)url.searchParams.set('day',day);
    if(event&&view==='board')url.hash='standings';
    const label=view==='tournament'?'View final standings':day?'View Day '+day+' leaderboard':
        view==='board'?'View event leaderboard':'View event';
    const link=node('a',label,'tgn-event-link');
    link.href=url;
    return link;
}

export function tgnStoryRow(story){
    const row=node('li',undefined,'tgn-story');
    if(story.kind==='event-news')row.classList.add('tgn-event-news');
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
