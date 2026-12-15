import {isDeepStrictEqual} from 'node:util';

function replayFinishingShot(session,input,restoreCompetitionRound,posted){
    const round=restoreCompetitionRound({
        ...session,
        state:{...session.state,windTick:input.releaseTick}
    });
    if(!round.hit(input.club,input.power,input.heading,input.position,input.shotType)){
        throw Error('Finishing shot could not start');
    }
    const moving=()=>['air','roll','drop'].includes(round.state.ball.mode);
    for(let step=0; moving()&&step<240*90; step++)round.step();
    const finish=round.state.history.at(-1);
    if(moving()||finish?.outcome!=='holed'||round.state.strokes!==posted.strokes||
        round.state.penalties!==posted.penalties){
        throw Error('Finishing shot disagrees with the posted hole score');
    }
    return finish;
}

// The caller loads the immutable official engine matching the saved build.
export function replayTGNFinishes(record,{build,engine}){
    if(build!==record.build||!['three','nine','eighteen'].includes(record.kind)||
        record.status!=='completed'||!record.shots?.length||!record.results?.length){
        throw Error('The saved round is unavailable for this build');
    }
    const {pinSheet,...baseSetup}=record.setup;
    const sheet=pinSheet?{
        ...pinSheet,
        lineups:{[record.kind]:record.holes},
        setups:{[record.kind]:baseSetup}
    }:undefined;
    const {newCompetition,applyCompetitionShot,restoreCompetitionRound}=engine;
    let session=newCompetition(record.day,record.build,'highlight-replay',record.kind,baseSetup.weather,sheet);
    if(!isDeepStrictEqual(session.setup,record.setup)||!isDeepStrictEqual(session.holes,record.holes)||
        !isDeepStrictEqual(session.rules,record.rules)){
        throw Error('Replay setup disagrees with the saved round');
    }
    const finishes=new Map();
    for(const input of record.shots){
        const next=applyCompetitionShot(session,input);
        if(next.hole!==session.hole){
            finishes.set(session.hole,replayFinishingShot(session,input,restoreCompetitionRound,next.results.at(-1)));
        }
        session=next;
    }
    if(session.status!==record.status||session.revision!==record.revision||session.tieValid!==record.tieValid||
        session.tieMM!==record.tieMM||!isDeepStrictEqual(session.results,record.results)){
        throw Error('Replay disagrees with the posted round');
    }
    return finishes;
}
