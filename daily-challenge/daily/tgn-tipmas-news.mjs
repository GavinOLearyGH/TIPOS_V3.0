import {eventNews} from './tgn-event-news.mjs?v=1';

// TIPmas recognizes first tee shots and requires all twelve official scores.
export function tipmasNews({through,opens,closes,series,announcement,officialShots=[],finalResult}){
    const destination={series};
    const aces=officialShots.filter(shot=>shot.official===true&&shot.ace===true&&shot.name?.trim()&&
        Number.isFinite(shot.acceptedAt)&&Number.isInteger(shot.day)&&shot.day>=1&&shot.day<=12&&
        shot.date>=opens&&shot.date<closes&&shot.date<=through).sort((a,b)=>a.acceptedAt-b.acceptedAt);
    return eventNews({through,eventName:'12 Days of TIPmas',opens,closes,destination,
        announcement:announcement&&{date:announcement.date,text:'Twelve par 3s. One new hole unlocks each day.',
            link:{series:announcement.series??series}},
        openingText:'Day 1 starts the tournament. Your first tee shot counts.',
        highlights:aces.map((shot,index)=>({date:shot.date,name:shot.name,official:true,
            result:'Ace',achievement:'ace',summary:'Official tee shot',context:'Day '+shot.day,
            text:index===0?'First tournament ace.':'Holed the official tee shot.',
            link:{series,view:'board',day:shot.day}})),
        finalResult:finalResult&&{
            final:finalResult.final,
            winners:finalResult.overall.filter(row=>row.rank===1&&row.scored===12).map(row=>row.name),
            link:{series,view:'tournament'}
        }
    });
}
