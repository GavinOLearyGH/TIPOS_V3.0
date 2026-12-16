import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {MODES,easternDay,shiftDay,startState,rankedBoard,boardResults,presentEntry,moderate,readState,scoreLabel} from '../daily-challenge/admin/model.mjs';
import {makeSample} from '../daily-challenge/admin/sample-data.mjs';
import {playerHistory} from '../daily-challenge/admin/player-history.mjs';
import {postingFollowUp} from '../daily-challenge/admin/posting-follow-up.mjs';
import {makeHoleInventory} from '../daily-challenge/admin/hole-catalog.mjs';
import {inspectTodaySetup,summarizeFunnel} from '../daily-challenge/admin/dashboard.mjs';
import {summarizePlayOne,summarizeHoles,summarizeRoundPerformance} from '../daily-challenge/admin/performance.mjs';
import {playableHoles} from '../daily-challenge/course/catalog.mjs';

const date='2026-12-06',yesterday=shiftDay(date,-1),when=new Date('2026-12-06T19:22:00Z');
assert.equal(easternDay(new Date('2026-12-07T04:59:00Z')),date);
assert.equal(easternDay(new Date('2026-12-07T05:01:00Z')),'2026-12-07');
const {results,activity,setup,course,attempts}=makeSample(date);
const catalog=makeHoleInventory('sample',makeSample(date).events);
assert.equal(catalog.holes.length,30);
assert.equal(new Set(catalog.holes.map(hole=>hole.id)).size,30);
assert.equal(catalog.courses.length,13);
const springhaven=catalog.holes.filter(hole=>hole.course==='The Springhaven Club');
assert.equal(springhaven.length,18);
assert.equal(springhaven.reduce((total,hole)=>total+hole.par,0),70);
assert.deepEqual(catalog.events[0].holes.map(hole=>hole.day),Array.from({length:12},(_,i)=>i+1));
assert.deepEqual(catalog.events[1].holes,[{id:'springhaven-6'}]);
assert.deepEqual(springhaven[5].tees.map(tee=>tee.yards),[179,162,125,112]);
assert.deepEqual(springhaven[5].uses,['Daily Challenge',catalog.events[1].title]);
const postingDay='2026-12-16',postingStart='2026-11-16',postingEnd='2026-12-15';
const postingRows=(id,eligible,posted)=>Array.from({length:eligible},(_,index)=>({
    browserId:id,date:index===0?postingStart:postingEnd,mode:'three',complete:true,posted:index<posted
}));
const eligibleAce={browserId:'minimum',date:postingEnd,mode:'ace',complete:true,outcome:'in-play'};
const posting=postingFollowUp([
    ...postingRows('minimum',4,1),eligibleAce,
    {...eligibleAce,outcome:'water'},{...eligibleAce,outcome:'out',posted:true},
    {...eligibleAce,mode:'three',complete:false},
    {...eligibleAce,mode:'nine',eventId:'sample'},{...eligibleAce,mode:'nine',practice:true},
    {...eligibleAce,date:postingDay,posted:true},{...eligibleAce,date:'2026-11-15'},
    {...postingRows('largest gap',1,1)[0],hidden:true},...postingRows('largest gap',9,1),
    ...postingRows('too few',4,0),...postingRows('all posted',5,5)
],postingDay);
assert.equal(posting.from,postingStart);
assert.equal(posting.through,postingEnd);
assert.deepEqual(posting.rows,[
    {id:'largest gap',eligible:10,posted:2,unposted:8,rate:.2},
    {id:'minimum',eligible:5,posted:1,unposted:4,rate:.2}
]);
assert.equal(postingFollowUp(Array.from({length:15},(_,index)=>postingRows('player '+index,5,1)).flat(),postingDay).rows.length,10);
const browserRows=attempts.filter(row=>row.browserId==='DEMO-01');
const history=playerHistory(attempts,'DEMO-01',date,startState());
assert.equal(history.rows.length,browserRows.length);
assert.equal(history.active7,new Set(browserRows.filter(row=>row.date>=shiftDay(date,-6)).map(row=>row.date)).size);
assert.equal(history.active30,new Set(browserRows.map(row=>row.date)).size);
assert.equal(history.first,browserRows[0].date);
assert.equal(history.last,browserRows.at(-1).date);
assert(history.aliases.length>1);
assert.deepEqual(new Set(history.rows.map(row=>row.status)),new Set(['Posted','Completed · Unposted','Unfinished']));
assert.equal(new Set(attempts.map(row=>[row.date,row.mode,row.browserId].join('|'))).size,attempts.length);
const historyResult=results.find(row=>row.browserId==='DEMO-01');
const hiddenHistory=moderate(results,startState(),{id:historyResult.id,action:'hide',reason:'Other'},when);
assert.equal(playerHistory(attempts,'DEMO-01',date,hiddenHistory).rows.find(row=>row.id===historyResult.id).status,'Hidden');
assert.deepEqual(course,playableHoles.map(({number,par})=>({hole:number,par})),'Sample scorecard matches Springhaven');
assert.equal(activity.at(-1).aceAttempts[0].hole,setup[0].lineup.ace[0]);
const testAttempts=[
    {hole:6,outcome:'in-play',ace:true,distanceMm:0,posted:true},
    {hole:6,outcome:'in-play',ace:false,distanceMm:300,posted:false},
    {hole:6,outcome:'in-play',ace:false,distanceMm:2100,posted:true},
    {hole:6,outcome:'water',distanceMm:12000,posted:false},
    {hole:6,outcome:'out',distanceMm:null,posted:false},
    {hole:9,outcome:'in-play',ace:false,distanceMm:900,posted:true}
];
assert.deepEqual(summarizePlayOne(testAttempts,6),{shots:5,posted:2,aces:1,water:1,out:1,measured:3,
    closestNonAce:300,aceRate:.2,outRate:.4,averageMm:800,medianMm:300});
assert.equal(summarizePlayOne(testAttempts).medianMm,600);
assert.equal(summarizePlayOne(testAttempts,3).averageMm,null);
assert.equal(summarizePlayOne(testAttempts.slice(0,1)).closestNonAce,null);
const testRounds=[
    {mode:'three',complete:true,card:[{hole:1,strokes:3,penalties:0},{hole:6,strokes:6,penalties:1}]},
    {mode:'three',complete:false,card:[{hole:1,strokes:5,penalties:1}]},
    {mode:'nine',complete:false,card:[{hole:1,strokes:4,penalties:0}]}
];
const onPar=(holes,extra=0)=>holes.map((hole,index)=>({
    hole,strokes:course[hole-1].par+(index===0?extra:0)
}));
const shortLineup=[1,3,4],longLineup=[2,5,8];
const roundPerformance=summarizeRoundPerformance(course,[
    ...[-1,0,2,5,7].map((extra,index)=>({mode:'three',complete:true,
        card:onPar(index%2?shortLineup:longLineup,extra)})),
    {mode:'three',complete:false,card:onPar(shortLineup,11)},
    {mode:'three',complete:true,card:onPar([1,1,3],20)},
    {mode:'three',complete:true,card:onPar([1,2])},
    {mode:'three',complete:true,eventId:'sample-event',card:onPar(shortLineup)},
    {mode:'nine',complete:true,card:onPar(Array.from({length:9},(_,index)=>index+1))}
],'three');
assert.equal(roundPerformance.completed,7);
assert.equal(roundPerformance.scored,5);
assert.equal(roundPerformance.averageToPar,2.6,'Play 3 uses the par of each individual lineup');
assert.equal(roundPerformance.parOrBetter,2);
assert.deepEqual(roundPerformance.distribution.map(row=>row.count),[1,1,1,1,1]);
assert.equal(summarizeRoundPerformance(course,[],'nine').averageToPar,null);
for(const mode of ['three','nine','eighteen']){
    const window=activity.slice(-7);
    const stats=summarizeRoundPerformance(course,window.flatMap(day=>day.rounds),mode);
    assert.equal(stats.completed,window.reduce((total,day)=>total+day.byMode[mode].finished,0));
    assert.equal(stats.scored,stats.completed);
}
const sortedHoles=summarizeHoles(course,testRounds,'three','average');
assert.equal(sortedHoles.length,18);
assert.deepEqual(sortedHoles.map(row=>row.hole).slice(0,3),[6,1,2]);
assert.deepEqual(sortedHoles[1],{hole:1,par:4,plays:2,strokes:8,toPar:0,parOrBetter:1,penalties:1,
    avgToPar:0,parOrBetterRate:.5,penaltiesPer100:50});
assert.equal(sortedHoles[2].avgToPar,null);
assert.equal(summarizeHoles(course,testRounds)[0].plays,3);
assert.equal(summarizeHoles(course,testRounds,'nine','total')[0].plays,1);
const tomorrow=makeSample(shiftDay(date,1));
assert.deepEqual(tomorrow.results.filter(r=>r.date===date),results.filter(r=>r.date===date),'Sample IDs and values are stable across days');
assert.equal(activity.length,30);
assert.equal(setup[0].status,'Locked');
assert.equal(setup[1].status,'Forecast missing');
assert.deepEqual(Object.keys(setup[0].lineup),Object.keys(MODES));
assert.deepEqual(inspectTodaySetup(setup,date),{info:setup[0],readyModes:4,modeCount:4,ready:true});
assert.equal(inspectTodaySetup(setup,shiftDay(date,1)).ready,false,'A provisional setup is never treated as ready');
assert.equal(inspectTodaySetup(setup,yesterday).readyModes,0,'An older setup cannot count as today’s setup');
assert.equal(inspectTodaySetup([{...setup[0],lineup:{...setup[0].lineup,three:[4,4,9]}}],date).readyModes,3);
for(const period of [1,7,30]){
    const days=activity.slice(-period),funnel=summarizeFunnel(days);
    assert.equal(funnel.modes.length,4);
    for(const [index,mode] of Object.keys(MODES).entries()){
        const {starts,finished,posted,notFinished,notPosted}=funnel.modes[index];
        assert.equal(starts,days.reduce((total,day)=>total+day.byMode[mode].starts,0));
        assert.equal(finished,days.reduce((total,day)=>total+day.byMode[mode].finished,0));
        assert.equal(posted,results.filter(result=>result.mode===mode&&result.date>=days[0].date).length);
        assert.equal(notFinished,starts-finished);
        assert.equal(notPosted,finished-posted);
    }
    for(const key of Object.keys(funnel.all))assert.equal(funnel.all[key],funnel.modes.reduce((total,mode)=>total+mode[key],0));
}
assert.deepEqual(summarizeFunnel([]).all,{starts:0,finished:0,posted:0,notFinished:0,notPosted:0});
for(const day of activity)for(const mode of Object.keys(MODES)){
    const totals=day.byMode[mode];
    assert.equal(totals.posted,results.filter(row=>row.date===day.date&&row.mode===mode).length);
    assert(totals.starts>=totals.finished&&totals.finished>=totals.posted);
    if(mode==='ace'){
        assert.equal(day.aceAttempts.length,totals.finished);
        assert.equal(day.aceAttempts.filter(attempt=>attempt.posted).length,totals.posted);
        assert(day.aceAttempts.every(attempt=>course[attempt.hole-1].par===3));
    }else{
        const rounds=day.rounds.filter(round=>round.mode===mode);
        assert.equal(rounds.length,totals.starts);
        assert.equal(rounds.filter(round=>round.complete).length,totals.finished);
        const published=results.filter(row=>row.date===day.date&&row.mode===mode);
        for(const [i,row] of published.entries()){
            assert.deepEqual(rounds[i].card.map(hole=>hole.hole),row.holes);
            assert.equal(rounds[i].card.reduce((total,hole)=>total+hole.strokes,0),row.strokes);
            assert.equal(rounds[i].card.reduce((total,hole)=>total+hole.penalties,0),row.penalties);
        }
    }
}
for(const mode of Object.keys(MODES)){
    const initial=startState(),ranked=rankedBoard(results,initial,mode,date);
    const leader=ranked[0],id=leader.id,raw=results.find(row=>row.id===id),before={...raw};
    const historical=rankedBoard(results,initial,mode,yesterday);
    assert.throws(()=>moderate(results,initial,{id,action:'hide'}),/Choose a reason/);
    const hidden=moderate(results,initial,{id,action:'hide',reason:'Score under review',note:'Sample check'},when);
    const publicBoard=rankedBoard(results,hidden,mode,date);
    assert(!publicBoard.some(row=>row.id===id));
    assert.equal(publicBoard[0].id,ranked[1].id);
    assert.equal(publicBoard[0].rank,1);
    assert.deepEqual(rankedBoard(results,hidden,mode,yesterday),historical);
    assert(boardResults(results,hidden,mode,date).find(row=>row.id===id).hidden);
    assert.deepEqual(raw,before,'Hiding never changes the original result or attempt');
    assert.equal(hidden.audit[0].at,when.toISOString());
    assert.equal(hidden.audit[0].reason,'Score under review · Sample check');
    assert.throws(()=>moderate(results,hidden,{id,action:'hide',reason:'Other'}),/already hidden/);
    const restored=moderate(results,hidden,{id,action:'restore'},when);
    assert.deepEqual(rankedBoard(results,restored,mode,date),ranked);
    assert.deepEqual(restored.audit.map(a=>a.action),['restore','hide']);
    const renamed=moderate(results,restored,{id,action:'rename',name:'New sample name'},when);
    assert.equal(presentEntry(renamed,raw).displayName,'New sample name');
    assert.equal(scoreLabel(presentEntry(renamed,raw)),scoreLabel(raw));
    assert.equal(rankCopy(renamed)[0].id,id);
    assert.deepEqual(readState(JSON.parse(JSON.stringify(renamed)),results),renamed);
    function rankCopy(state){return rankedBoard(results,state,mode,date);}
}
const field=(id,strokes,tieMm)=>({id,date,mode:'nine',name:id,strokes,tieMm});
const tied=[field('a',35,9),field('b',35,9),field('c',35,null),field('d',36,8)];
assert.deepEqual(rankedBoard(tied,startState(),'nine',date).map(row=>row.rank),[1,1,3,4]);
const nearAce={id:'short',name:'Short',date,mode:'ace',distanceMm:0,ace:false};
const actualAce={id:'ace',name:'Ace',date,mode:'ace',distanceMm:0,ace:true};
assert.deepEqual(rankedBoard([nearAce,actualAce],startState(),'ace',date).map(row=>row.id),['ace','short']);
assert.notEqual(scoreLabel(nearAce),scoreLabel(actualAce));
assert.equal(readState({changes:{'fake-id':{hidden:true}},audit:[{id:'fake-id'}]},results).audit.length,0);

const path=file=>new URL('../daily-challenge/admin/'+file,import.meta.url);
const [html,controller,dashboard,css]=await Promise.all(['index.html','admin.mjs','dashboard.mjs','style.css'].map(file=>readFile(path(file),'utf8')));
for(const view of ['overview','leaderboards','daily-setup'])assert(html.includes('data-view="'+view+'"'));
for(const id of ['public-today','public-yesterday','hide-button','restore-button','audit-log'])assert(html.includes('id="'+id+'"'));
assert.match(html,/Sample-data preview/);
assert.match(html,/Today at a glance/);
assert.doesNotMatch(dashboard,/row\.visits|stat\('Visits'/);
assert.match(html,/<tfoot id="participation-total">/);
assert.match(html,/Play 1 · Closest to the pin/);
assert.match(html,/id="hole-performance-rows"/);
assert.match(dashboard,/Live build is not checked here/);
assert.match(controller,/location.hostname.endsWith\('\.github\.io'\)/);
assert.doesNotMatch(controller,/\bfetch\s*\(|\/api\/|daily-client/);
assert.doesNotMatch(dashboard,/\bfetch\s*\(|\/api\/|daily-client/);
assert.match(html,/<input type="date" id="board-date"/);
assert.match(html,/class="date-field">\s*<span class="date-face" id="board-date-face" aria-hidden="true">[^<]+<\/span>\s*<input type="date" id="board-date" required>/);
assert.match(css,/\.date-field\{[^}]*height:44px;overflow:hidden/);
assert.match(css,/\.date-field:focus-within\{outline:/);
assert.match(css,/\.filters \.date-field input\{[^}]*position:absolute[^}]*opacity:0/);
assert.match(dashboard,/boardDate\.onchange=\(\)=>\{syncBoardDate\(\);loadBoard\(\);\}/);
assert.match(html,/id="board-device"/);
assert.match(dashboard,/Original display name/);
assert.match(css,/\.filters \.search\{grid-column:1\/-1\}/);
assert.match(css,/\.score-player \.player-id\{display:none\}/);
assert.match(dashboard,/row\.browserId\+' · '\+deviceLabel/,'The full browser ID remains available in result details');
assert.match(dashboard,/Forecast conditions/);
assert.match(dashboard,/In-game wind/);
assert.match(dashboard,/Forecast details/);
assert(results.some(row=>row.device==='mobile'));
assert(results.some(row=>row.device==='computer'));
assert(results.some(row=>row.device===null));
console.log('Admin preview validates sample dates, four modes, hide/rerank/restore, audit, scoped rename, and production isolation.');
