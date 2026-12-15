import {Worker} from 'node:worker_threads';
import {buildHighlights,selectHighlights} from '../admin/highlights-data.mjs';
import {storiesForRound,selectTGNStories} from '../daily/tgn-stories.mjs';

const modes={ace:'ace_rounds',three:'three_attempts',nine:'nine_attempts',eighteen:'eighteen_attempts'};
const select=async (db,sql,params=[])=> (await db.execute(sql,params))[0];
const replayableKinds=new Set(['ace','eagle','albatross']);
const prior=day=>new Date(Date.parse(day+'T12:00:00Z')-86400000).toISOString().slice(0,10);
const device=value=>['mobile','computer'].includes(value)?value:undefined;
const name=value=>typeof value==='string'?value.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,28):'';
const identity=(mode,day,player)=>[mode,day,player].join('|');
export async function readDailyNetwork(db,day){
    const [roundEntries,legacyAttempts,legacyScores]=await Promise.all([
        Promise.all(Object.entries(modes).map(async ([mode,table])=>[mode,await select(db,
            `SELECT day,player,status,document,name,posted FROM ${table} WHERE day<=?`,[day])])),
        select(db,'SELECT day,player,outcome,ace,mm FROM daily_attempts WHERE day<=?',[day]),
        select(db,'SELECT day,player,name,ace,mm,posted FROM scores WHERE day<=?',[day])
    ]);
    const candidates=[],replayJobs=[];
    const rounds=Object.fromEntries(roundEntries.map(([mode,rows])=>[mode,
        rows.map(row=>({...row,document:typeof row.document==='string'?JSON.parse(row.document):row.document}))]));
    const summary=buildHighlights({through:day,rounds,legacyAttempts,legacyScores});
    function add(mode,row,doc,stories){
        const displayName=name(row.name),posted=Number(row.posted);
        if(!displayName||row.posted==null||!Number.isFinite(posted))return;
        const playerKey=identity(mode,row.day,row.player);
        const holes=stories.filter(story=>replayableKinds.has(story.kind)&&
            !story.finish&&Number.isInteger(story.hole)).map(story=>story.hole);
        const replayKey=mode!=='ace'&&holes.length&&doc?.shots?.length
            ?JSON.stringify([playerKey,posted,doc.build,doc.revision])
            :null;
        if(replayKey)replayJobs.push({key:replayKey,identity:playerKey,posted,holes,record:doc});
        for(const story of stories)candidates.push({
            identity:playerKey,posted,replayKey,
            story:{...story,mode,date:row.day,name:displayName,device:device(doc?.device)}
        });
    }
    const modernAce=new Set(rounds.ace.map(row=>identity('ace',row.day,row.player)));
    for(const [mode,rows] of Object.entries(rounds))for(const row of rows){
        if(row.status!=='completed'||!name(row.name)||row.posted==null)continue;
        const doc=row.document;
        if(mode==='ace'&&doc.outcome!=='in-play')continue;
        add(mode,row,doc,storiesForRound(mode,doc));
    }
    for(const row of legacyScores){
        if(Number(row.ace)===1&&!modernAce.has(identity('ace',row.day,row.player))){
            add('ace',row,null,[{kind:'ace',strokes:1}]);
        }
    }
    return {summary,replayJobs:replayJobs.sort((a,b)=>b.posted-a.posted),candidates:candidates.sort((a,b)=>b.posted-a.posted||b.story.date.localeCompare(a.story.date)||
        a.story.mode.localeCompare(b.story.mode)||(a.story.hole??0)-(b.story.hole??0))};
}

export function publicTGN({summary,candidates},moderationRows,replayed=new Map()){
    const changes=new Map(moderationRows.map(r=>[identity(r.mode,r.day,r.player),r]));
    const stories=candidates.flatMap(({identity:key,replayKey,story})=>{
        const change=changes.get(key);
        if(Number(change?.hidden)===1)return [];
        const finish=story.finish??replayed.get(replayKey)?.get(story.hole);
        return [{...story,name:name(change?.display_name)||story.name,...(finish&&{finish})}];
    });
    return {through:summary.through,periods:Object.fromEntries([1,7,0].map(period=>{
        const selected=selectHighlights(summary,{period});
        return [period,{shots:selected.shots,birdies:selected.birdies,attempts:selected.attempts,aces:selected.aces,eagles:selected.eagles,albatrosses:selected.albatrosses,
            highlights:selectTGNStories(stories,{through:summary.through,period})}];
    }))};
}
function usable(r){
    const ace=r.ace===true||r.ace===1;
    return name(r.name)&&(ace||(typeof r.mm==='number'&&Number.isFinite(r.mm)&&r.mm>0));
}
function shotsFrom(board){
    return (board?.leaders??[]).filter(usable).map(row=>({
        name:name(row.name),ace:row.ace===true||row.ace===1,mm:row.mm,
        ...(Number.isInteger(row.hole)&&{hole:row.hole}),device:device(row.device)
    }));
}
// A single worker verifies score-only highlights in the background. A failed
// replay leaves the original story available with its posted score.
function createReplayCache(){
    const verified=new Map();
    let active=false;
    return {
        verified,
        schedule(jobs,moderationRows){
            if(active)return;
            const hidden=new Set(moderationRows.filter(row=>Number(row.hidden)===1)
                .map(row=>identity(row.mode,row.day,row.player)));
            const batch=jobs.filter(job=>!verified.has(job.key)&&!hidden.has(job.identity)).slice(0,16);
            if(!batch.length)return;
            const pending=new Set(batch.map(job=>job.key));
            const remember=(key,finishes)=>{
                pending.delete(key);
                if(verified.size>=1024)verified.delete(verified.keys().next().value);
                verified.set(key,new Map(finishes));
            };
            const worker=new Worker(new URL('./tgn-replay-worker.mjs',import.meta.url),{
                workerData:batch.map(({key,record,holes})=>({key,record,holes}))
            });
            active=true;
            worker.on('message',({key,finishes})=>{if(pending.has(key))remember(key,finishes);});
            worker.on('error',()=>console.error('TGN shot replay worker unavailable'));
            worker.on('exit',()=>{
                active=false;
                for(const key of pending)remember(key,[]);
            });
        }
    };
}

export function makeTGN({db,aceBoard,moderation=true}){
    let cache;
    const replay=createReplayCache();
    function data(day){
        if(cache?.day===day&&cache.expires>Date.now())return cache.promise;
        const entry={day,expires:Infinity};
        entry.promise=readDailyNetwork(db,day).then(data=>{entry.expires=Date.now()+30_000;return data;})
            .catch(error=>{if(cache===entry)cache=null;throw error;});
        cache=entry;
        return entry.promise;
    }
    return async day=>{
        const yesterday=prior(day);
        const [analytics,current,previous]=await Promise.allSettled([
            (async()=>{
                const values=await data(day);
                const changes=moderation?await select(db,'SELECT day,mode,player,hidden,display_name FROM tip_score_moderation'):[];
                replay.schedule(values.replayJobs,changes);
                return publicTGN(values,changes,replay.verified);
            })(),aceBoard(day),aceBoard(yesterday)]);
        if(analytics.status==='rejected')console.error('TGN scoring feed unavailable',analytics.reason?.code??analytics.reason?.name);
        return {
            day,
            network:analytics.status==='fulfilled'?analytics.value:null,
            pinWatch:{
                today:current.status==='fulfilled'?shotsFrom(current.value):null,
                yesterday:previous.status==='fulfilled'?shotsFrom(previous.value):null
            }
        };
    };
}
