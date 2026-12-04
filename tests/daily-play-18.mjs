import assert from 'node:assert/strict';
import {dailySetup,dailyLineup,newCompetition,applyCompetitionShot,dayKey,totalScore,rankedThree,restoreCompetitionRound} from '../daily-challenge/core/competition.mjs';
import {challengeKey,fetchDailyBoard,officialURL,publishThree,sessionKey,startOfficial,streak,submitOfficialShot} from '../daily-challenge/core/daily-client.mjs';
import {roundModes,roundPar,roundTieHole,scorecardPart} from '../daily-challenge/core/series.mjs';
import {createConnectedCourse} from '../daily-challenge/course/connected-view.mjs';
import {holeByNumber} from '../daily-challenge/course/catalog.mjs';
import {newBall} from '../daily-challenge/core/physics.mjs';
import {challengeShare,readChallengeInvite} from '../daily-challenge/core/challenge-share.mjs';
import {readFile} from 'node:fs/promises';

const day=dayKey(),build='0.3.0-test',id='test-attempt';
const weather={day,sky:'clear',temperature:61,mph:9,gust:16,from:225,recentPrecipMm:0,source:'NWS'};
const holes=Array.from({length:18},(_,i)=>i+1);
assert.equal(roundModes.eighteen.par,70);
assert.deepEqual(dailyLineup(day,'eighteen'),holes);
assert.deepEqual(dailyLineup(day,'nine'),holes.slice(0,9));
assert.deepEqual(dailySetup(day,'eighteen',weather),dailySetup(day,'nine',weather));
const start=(kind='eighteen')=>newCompetition(day,build,id,kind,weather);
assert.equal(start().version,'eighteen-v1');
assert.equal(start('nine').version,'nine-v1');
assert.equal(start().setup.tee,'rawlins');
assert.deepEqual(start().setup.weather,weather);
assert.equal(restoreCompetitionRound(start()).settings.firmness,1);
assert.equal(roundTieHole(start()),16);
assert.equal(roundTieHole(start('nine')),9);
assert.equal(roundPar(start()),70);
assert.equal(roundPar(start('nine')),35);

function finishAtPar(session){
    const round=restoreCompetitionRound(session),{pin}=round.settings;
    const point={x:pin.x-.13,z:pin.z};
    // Set up a tap-in to test the real replay, transition and scoring for
    // every hole without requiring a complete scripted set of approaches.
    session.state.ball=newBall(point,createConnectedCourse(session.hole).ground);
    session.state.teed=false;
    session.state.strokes=holeByNumber(session.hole).par-1;
    const after=applyCompetitionShot(session,{hole:session.hole,club:'Putter',power:.08,heading:0,position:0,releaseTick:session.state.windTick});
    assert.equal(after.results.length,session.results.length+1,'Tap-in advances exactly one hole');
    return after;
}
let play=start();
let evidence;
for(let hole=1;hole<=18;hole++){
    assert.equal(play.hole,hole);
    assert.deepEqual(play.setup,start().setup,'The same weather, Stimp and wind seed carry across holes');
    if(hole===16){
        // Exercise a real first tee shot with Hole 16's ordinary weather.
        const round=restoreCompetitionRound(play),ball=round.state.ball,pin=round.settings.pin;
        const heading=Math.atan2(pin.z-ball.z,pin.x-ball.x);
        play=applyCompetitionShot(play,{hole,club:'6 Iron',power:.8,heading,position:0,releaseTick:play.state.windTick});
        const last=play.state.history.at(-1);
        assert.equal(play.tieValid,['rest','holed'].includes(last.outcome));
        assert(play.tieValid&&Number.isInteger(play.tieMM),'Hole 16 records the in-play tee-shot distance');
        evidence=[play.tieValid,play.tieMM];
    }else if(hole===18){
        const round=restoreCompetitionRound(play),ball=round.state.ball,pin=round.settings.pin;
        play=applyCompetitionShot(play,{hole,club:'Driver',power:.7,heading:Math.atan2(pin.z-ball.z,pin.x-ball.x),position:0,releaseTick:play.state.windTick});
        assert.deepEqual([play.tieValid,play.tieMM],evidence,'The 18th tee shot must not replace the tiebreak');
    }else if(hole<16){
        assert.deepEqual([play.tieValid,play.tieMM],[false,null]);
    }
    if(play.hole===hole&&play.status!=='completed'){
        if(play.state.penalties)play.state.penalties=0; // Only the tee-shot test above checks actual penalty outcomes.
        play=finishAtPar(play);
    }
    if(hole===9){
        const saved=JSON.stringify(play);
        play=JSON.parse(saved);
        assert.equal(play.hole,10);
        assert.equal(play.status,'in-progress');
        assert.deepEqual(scorecardPart(play,holes.slice(0,9)),{par:35,strokes:35,relative:0,played:9});
        assert.deepEqual(scorecardPart(play,holes.slice(9)),{par:35,strokes:0,relative:0,played:0});
        assert.equal(restoreCompetitionRound(play).state.windTick,play.state.windTick);
        assert(play.state.windTick>0);
    }
}
assert.equal(play.status,'completed');
assert.equal(totalScore(play),70);
assert.deepEqual(play.results.map(row=>row.hole),holes);
assert.deepEqual(scorecardPart(play),{par:70,strokes:70,relative:0,played:18});
assert.deepEqual([play.tieValid,play.tieMM],evidence);
assert.throws(()=>applyCompetitionShot(play,{}));
assert.deepEqual(rankedThree([
    {total:70,tieValid:false,tieMM:null},{total:70,tieValid:true,tieMM:100},
    {total:70,tieValid:true,tieMM:100},{total:69,tieValid:false,tieMM:null}
]).map(row=>row.rank),[1,2,2,4]);

globalThis.localStorage=new Map();
globalThis.localStorage.getItem=localStorage.get.bind(localStorage);
globalThis.localStorage.setItem=localStorage.set.bind(localStorage);
globalThis.location=new URL('https://example.github.io/project/daily-challenge/');
globalThis.fetch=async()=>new Response(JSON.stringify(weather));
const preview=await startOfficial('eighteen');
assert.equal(sessionKey(preview),challengeKey('eighteen',day));
assert.deepEqual(preview.setup.weather,weather);
await assert.rejects(publishThree(preview,'Test Golfer'),/Complete all 18 holes/);
assert.equal((await startOfficial('eighteen')).id,preview.id);
assert.notEqual((await startOfficial('nine')).id,preview.id);
assert.equal(new URL(officialURL({...preview,hole:10})).searchParams.get('mode'),'eighteen');
assert.equal(new URL(officialURL({...preview,hole:10})).searchParams.get('hole'),'10');
assert.equal(streak(day),0);
const result=await publishThree(play,' Test   Golfer ');
assert.equal(result.name,'Test Golfer');
assert.equal(streak(day),1);
const link=challengeShare(play,'https://example.github.io/project/daily-challenge/').split('\n').at(-1);
assert.deepEqual(readChallengeInvite(new URL(link).searchParams),{kind:'eighteen',day,score:70});

// Exercise the live HTTP protocol without touching the real standings.
globalThis.location=new URL('https://example.com/DailyChallenge/');
const yesterday=new Date(Date.parse(day)-86400000).toISOString().slice(0,10);
const ops=[];
let live=start();
globalThis.fetch=async(input,options)=>{
    const url=new URL(input);
    assert.equal(url.pathname,'/DailyChallenge/api/eighteen');
    if(!options?.method){
        const boardDay=url.searchParams.get('day')??day;
        ops.push(boardDay===day?'board':'archive');
        return Response.json({day:boardDay,attempts:1,leaders:[],total:0,distribution:[],setup:live.setup});
    }
    const body=JSON.parse(options.body);
    ops.push(body.action);
    assert.equal(body.day,day);
    assert.match(body.player,/^[a-f0-9]{32}$/);
    if(body.action==='shot'){
        assert.equal(body.revision,live.revision);
        live={...live,revision:live.revision+1};
    }
    if(body.action==='publish')live={...live,name:body.name};
    return Response.json(live);
};
const liveStart=await startOfficial('eighteen');
assert.deepEqual((await fetchDailyBoard('eighteen')).setup,liveStart.setup);
assert.equal((await fetchDailyBoard('eighteen',yesterday)).day,yesterday);
assert.equal((await submitOfficialShot(liveStart,{hole:1})).revision,1);
live={...play};
assert.equal((await publishThree(live,'Published')).name,'Published');
assert.deepEqual(ops,['start','board','archive','shot','publish']);
globalThis.fetch=async()=>Response.json({day,leaders:[]});
await assert.rejects(fetchDailyBoard('eighteen',yesterday),/Unexpected standings date/);

const page=await readFile(new URL('../daily-challenge/index.html',import.meta.url),'utf8');
assert(page.indexOf('id="play-nine-card"')<page.indexOf('id="play-eighteen-card"'));
for(const control of ['play','warmup','practice','tab'])assert(page.includes('id="'+control+'-eighteen"'));
console.log('Play 18 weather, save/resume, Hole 16 tiebreak, 70 (E), local publishing, and isolated live API contract passed.');
