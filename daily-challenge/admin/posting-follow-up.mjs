import {MODES,shiftDay} from './model.mjs?v=2';

const windowDays=30,minimumEligible=5,maximumPlayers=10;

export function postingFollowUp(attempts,today){
    const from=shiftDay(today,-windowDays),through=shiftDay(today,-1),players=new Map();
    for(const row of attempts){
        if(typeof row.browserId!=='string'||!row.browserId||typeof row.date!=='string'||!Object.hasOwn(MODES,row.mode)||
            row.eventId||row.practice||row.date<from||row.date>through||
            row.complete!==true||(row.mode==='ace'&&row.outcome!=='in-play'))continue;
        const counts=players.get(row.browserId)??{id:row.browserId,eligible:0,posted:0};
        counts.eligible++;
        if(row.posted)counts.posted++;
        players.set(row.browserId,counts);
    }
    const rows=[...players.values()].filter(row=>row.eligible>=minimumEligible&&row.posted<row.eligible)
        .map(row=>({...row,unposted:row.eligible-row.posted,rate:row.posted/row.eligible}))
        .sort((a,b)=>a.posted*b.eligible-b.posted*a.eligible||b.unposted-a.unposted||a.id.localeCompare(b.id))
        .slice(0,maximumPlayers);
    return {from,through,rows};
}
