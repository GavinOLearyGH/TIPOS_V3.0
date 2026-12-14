import {buildHighlights} from '../admin/highlights-data.mjs';
import {holeByNumber} from '../course/catalog.mjs';
import {standaloneHole} from '../course/standalone.mjs';

const eastern=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'});
const dayAt=ms=>Number.isFinite(Number(ms))&&ms!=null?eastern.format(new Date(Number(ms))):null;
const decoded=value=>typeof value==='string'?JSON.parse(value):value;
const dailyTables={ace:'ace_rounds',three:'three_attempts',nine:'nine_attempts',eighteen:'eighteen_attempts'};

export function sharedTipmasShots(rows){
    return rows.map(row=>{
        const activity=decoded(row.spec_json),result=decoded(row.result_json);
        return {date:dayAt(row.accepted_ms),mode:Number(row.tournament)===1?'tournament':'retry',name:row.name,
            event:activity.activityName||activity.name,hole:activity.challenges?.[0]?.hole,par:3,result};
    });
}
export function customEventShots(rows){
    const records=[];
    for(const {state_json} of rows){
        const state=decoded(state_json);
        for(const item of Object.values(state.events??{})){
            const {event,shots,players}=item;
            const challenge=event.challenges?.[0];
            const springhaven=!challenge?.holeId||challenge.holeId==='springhaven-'+challenge.hole;
            const par=springhaven?holeByNumber(challenge?.hole)?.par:standaloneHole(challenge.holeId)?.par;
            for(const [player,attempts] of Object.entries(shots??{}))for(const result of Object.values(attempts??{})){
                if(result.session?.status!=='completed')continue;
                const date=dayAt(result.acceptedMs??result.at)??result.session.day??event.day;
                records.push({date,mode:'event',name:players?.[player]?.name,event:event.name,hole:challenge?.hole,par,result});
            }
        }
    }
    return records;
}

// Run on the server behind the existing Admin authentication. Both connections
// are the app's existing pools. The query never writes or returns raw records.
export async function readScoringHighlights(db,{through,tipmasSeriesId,customDb}={}){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(through??''))throw new Error('Expected an Eastern reporting date.');
    const select=async (connection,sql,args=[])=> (await connection.execute(sql,args))[0];
    const [roundEntries,legacyAttempts,legacyScores,shared,custom]=await Promise.all([
        Promise.all(Object.entries(dailyTables).map(async ([mode,table])=>[mode,await select(db,
            `SELECT day,player,status,document,name FROM ${table} WHERE day<=?`,[through])])),
        select(db,'SELECT day,player,outcome,ace,mm FROM daily_attempts WHERE day<=?',[through]),
        select(db,'SELECT day,player,name,ace,mm FROM scores WHERE day<=?',[through]),
        tipmasSeriesId?select(db,`SELECT attempts.accepted_ms, attempts.result_json, activity.spec_json, players.name,
            CASE WHEN official.attempt_seq=attempts.seq THEN 1 ELSE 0 END AS tournament
            FROM tip_event_attempt AS attempts
            INNER JOIN tip_event_activity AS activity ON activity.id=attempts.activity_id
            INNER JOIN tip_event_official AS official ON official.activity_id=attempts.activity_id AND official.player_id=attempts.player_id
            LEFT JOIN tip_event_player AS players ON players.series_id=attempts.series_id AND players.player_id=attempts.player_id
            WHERE attempts.series_id=?`,[tipmasSeriesId]):[],
        customDb?select(customDb,'SELECT state_json FROM tip_custom_event_state'):[]
    ]);
    return buildHighlights({through,rounds:Object.fromEntries(roundEntries),legacyAttempts,legacyScores,
        eventShots:[...sharedTipmasShots(shared),...customEventShots(custom)].filter(row=>row.date&&row.date<=through)});
}
