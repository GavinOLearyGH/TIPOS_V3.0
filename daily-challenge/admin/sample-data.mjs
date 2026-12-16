import {MODES,shiftDay} from './model.mjs';

const names=['Fairway Fox','Center Cut','Links & Coffee','Sunday Stripe','Pine Runner','Par Parcel',
    'Green Reader','Sand Save','Early Tee','Second Putt','Bunker Club','Pin High'];
// Scorecard fixture only. Tests check the pars against the game catalog.
const course=[4,5,3,4,4,3,4,5,3,4,4,5,3,4,4,3,4,4].map((par,i)=>({hole:i+1,par}));
const lineups={
    ace:[[9],[16],[3],[6],[13]],three:[[4,2,9],[1,12,16],[17,8,3],[7,12,6],[14,8,13]],
    nine:[Array.from({length:9},(_,i)=>i+1)],eighteen:[Array.from({length:18},(_,i)=>i+1)]
};
const modeKeys=Object.keys(MODES);
const noise=(i,min,max)=>min+((Math.imul(i+337,1013904223)>>>12)%(max-min+1));
const time=(date,hour,minute=0)=>date+'T'+String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0')+':00';
const dateSeed=day=>Math.floor(Date.parse(day+'T12:00:00Z')/86400000);
const lineupFor=(date,mode)=>lineups[mode][(dateSeed(date)+modeKeys.indexOf(mode))%lineups[mode].length];
function sampleCard(holes,total,seed){
    const card=holes.map(hole=>({hole,strokes:course[hole-1].par+noise(seed+41*hole,-1,2),penalties:0}));
    let gap=total-card.reduce((sum,row)=>sum+row.strokes,0);
    const order=[...card].sort((a,b)=>noise(seed+b.hole*31,0,30)-noise(seed+a.hole*31,0,30));
    for(let step=0;gap!==0;step++){
        const row=order[step%order.length],change=Math.sign(gap);
        if(row.strokes+change<1)continue;
        row.strokes+=change;
        gap-=change;
    }
    for(const row of card)row.penalties=Number(row.strokes>course[row.hole-1].par&&noise(seed+19*row.hole,0,13)===0);
    return card;
}
export function makeSample(today,{dayCount=30}={}){
    const days=Array.from({length:dayCount},(_,i)=>shiftDay(today,i+1-dayCount));
    const results=[],attempts=[];
    const activity=days.map(date=>{
        const i=dateSeed(date);
        const byMode={},aceAttempts=[],rounds=[];
        for(const [m,mode] of modeKeys.entries()){
            const posted=noise(i*19+m,mode==='eighteen'?3:5,mode==='ace'?11:9);
            const finished=posted+noise(i*11+m,1,5),starts=finished+noise(i*7+m,2,9);
            byMode[mode]={starts,finished,posted};
            const holes=lineupFor(date,mode);
            for(let k=0;k<starts;k++){
                const j=(i*5+k+m*2)%names.length;
                const browserId='DEMO-'+String(k<names.length?j+1:k+1).padStart(2,'0');
                const complete=k<finished,isPosted=k<posted;
                const aliases=['Fairway Fox','F. Fox','Fox'];
                const name=isPosted?(browserId==='DEMO-01'?aliases[(i+m)%aliases.length]:names[j]):null;
                const device=browserId==='DEMO-01'?['mobile','mobile','computer',null][(i+m)%4]:j%5===0?null:j%3===1?'computer':'mobile';
                const id=date+'-'+mode+'-'+k;
                const scoreSeed=i*91+m*22+k*9;
                const strokes=mode==='ace'?1:MODES[mode].par+noise(scoreSeed,-2,mode==='eighteen'?15:9);
                let distanceMm=null,penalties=0,outcome=null;
                if(mode==='ace'&&complete){
                    outcome=isPosted?'in-play':['water','out','in-play'][noise(scoreSeed+5,0,2)];
                    const ace=k===0&&i%6===5;
                    if(outcome==='in-play')distanceMm=ace?0:noise(scoreSeed,720,24000);
                    aceAttempts.push({hole:holes[0],outcome,ace,distanceMm,posted:k<posted});
                }else if(mode!=='ace'){
                    const card=sampleCard(holes,strokes,scoreSeed).slice(0,complete?holes.length:noise(scoreSeed+83,0,holes.length-1));
                    penalties=card.reduce((sum,row)=>sum+row.penalties,0);
                    rounds.push({mode,complete,card});
                }
                attempts.push({id,date,mode,name,browserId,device,complete,posted:isPosted,distanceMm,strokes,outcome});
                if(!isPosted)continue;
                results.push(Object.freeze({
                    id,date,mode,name,browserId,distanceMm,strokes,
                    tieMm:mode!=='ace'?(k%7===3?null:noise(scoreSeed+12,2060,14860)):null,
                    device,publishedAt:time(date,8+k,(i+k*7)%60),
                    holes,penalties
                }));
            }
        }
        const cards=rounds.flatMap(round=>round.card);
        const shots=cards.reduce((sum,row)=>sum+row.strokes-row.penalties,aceAttempts.length);
        const birdies=cards.filter(row=>row.strokes===course[row.hole-1].par-1).length;
        return {date,byMode,shots,birdies,aceAttempts,rounds};
    });
    const setup=[
        {date:today,title:'Today',status:'Locked',source:'Sample NWS forecast',weather:'Overcast · 49°F · ENE 10 mph · gusts to 40 mph',
            wind:'ENE 10 mph · gusts to 25 mph',stimp:'Stimp 11 · Normal',
            valid:time(today,10),fetched:time(shiftDay(today,-1),20,17),
            note:'Example of a daily forecast locked before play opens.'},
        {date:shiftDay(today,1),title:'Tomorrow',status:'Forecast missing',source:'No forecast received',
            weather:'Not locked',wind:'—',stimp:'—',valid:time(shiftDay(today,1),10),fetched:null,
            note:'Example of a missing snapshot. Generated conditions would apply only if the day opens without a forecast.'}
    ].map(record=>({...record,build:'Sample build',lineup:Object.fromEntries(modeKeys.map(mode=>
        [mode,lineupFor(record.date,mode)]))}));
    return {today,days,activity,attempts,results:Object.freeze(results),setup,course,...sampleEvent(today)};
}

// A separate, completed Eastern-day fixture. Same-hole activity elsewhere must not qualify.
function sampleEvent(today){
    const date=shiftDay(today,-1);
    const event={id:'springhaven-no-6-preview',title:'Springhaven No. 6 Hole-in-One Challenge',
        mode:'ace',hole:6,startsOn:date,endsOn:date};
    const shot=(i,player,outcome,distanceMm,overrides={})=>({
        eventId:event.id,id:event.id+'-'+date+'-'+i,mode:'ace',hole:6,date,at:time(date,9,i),
        name:names[player],participantId:'EVENT-'+player,outcome,distanceMm,
        ace:outcome==='in-play'&&distanceMm===0,status:'confirmed',eligible:true,...overrides
    });
    return {events:[event],eventAttempts:[
        shot(1,0,'in-play',4200),shot(2,1,'water',null),shot(3,2,'in-play',6700),
        shot(4,3,'in-play',0),shot(5,4,'out',null),shot(6,5,'in-play',5700),
        shot(7,1,'in-play',640),shot(8,0,'in-play',910),shot(9,2,'in-play',640),
        shot(10,6,'in-play',0,{status:'pending'}),
        shot(11,7,'in-play',0,{mode:'practice',eligible:false}),
        shot(12,8,'in-play',0,{eventId:'another-event'}),
        shot(13,9,'in-play',0,{date:today,at:time(today,9,13)}),
        shot(14,10,'in-play',0,{hole:9})
    ]};
}
