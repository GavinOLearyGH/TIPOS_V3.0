import {tipmasNews} from './tgn-tipmas-news.mjs?v=2';
import {eventNews} from './tgn-event-news.mjs?v=1';
import {holeByNumber} from '../course/catalog.mjs';
import {localTime} from '../events/time.mjs';

const rehearsalSeries='ser-'+'2612'.padStart(36,'0');
const launchPreviewSeries='ser-'+'2912'.padStart(36,'0');
const schedule={opens:'2026-12-25',closes:'2027-01-06',series:rehearsalSeries};
const announcement={date:'2026-12-15',series:launchPreviewSeries};
export function scheduledTipmasPreview(now=Date.now()){
    const through=localTime(now,'America/New_York').slice(0,10);
    return {through,stories:tipmasNews({...schedule,through,announcement})};
}
export function crossoverDemo(day){
    const scorecard=Array.from({length:18},(_,index)=>{
        const hole=index+1,par=holeByNumber(hole).par;
        return {hole,par,strokes:par-Number([2,9,14].includes(hole))};
    });
    const par=scorecard.reduce((total,hole)=>total+hole.par,0);
    const leader={name:'Sample Riley',bogeyFree:true,scorecard};
    return [
        {kind:'round-of-day',mode:'eighteen',date:day,name:leader.name,strokes:par-3,par,provisional:true,leaders:[leader]},
        ...tipmasNews({...schedule,through:day,announcement:{date:day,series:launchPreviewSeries}})
    ];
}

export function tipmasRehearsalFeed(){
    const through=schedule.closes;
    const totals={shots:0,attempts:0,birdies:0,aces:0,eagles:0,albatrosses:0};
    return {
        through,source:'TIPmas rehearsal · Sample event results',
        periods:{0:totals,1:totals,7:totals,30:totals},
        stories:tipmasNews({...schedule,through,
            officialShots:[
                {date:'2026-12-26',day:2,name:'Sample Sam',acceptedAt:Date.parse('2026-12-26T19:00Z'),official:false,ace:true},
                {date:'2026-12-27',day:3,name:'Sample Casey',acceptedAt:Date.parse('2026-12-27T19:00Z'),official:true,ace:true}
            ],
            finalResult:{final:true,overall:[{name:'Sample Casey',rank:1,scored:12}]}
        })
    };
}


export function eventRehearsalFeed(){
    const tipmas=tipmasRehearsalFeed();
    const day='2027-01-02';
    const event='evt-'+'6'.padStart(36,'0');
    const stories=eventNews({through:tipmas.through,eventName:'Springhaven No. 6 Hole-in-One Challenge',
        opens:day,closes:day,destination:{event},openingText:'One day on Springhaven’s sixth hole.',
        highlights:[{date:day,name:'Sample Morgan',official:true,result:'Closest to the pin',
            summary:'1.8 ft',text:'A posted tee shot in the one-day challenge.',link:{event,view:'board'}}],
        finalResult:{final:true,winners:['Sample Morgan'],link:{event,view:'board'}}
    });
    return {...tipmas,source:'Event rehearsal · Sample event results',
        stories:[...tipmas.stories,...stories].sort((a,b)=>b.date.localeCompare(a.date))};
}
