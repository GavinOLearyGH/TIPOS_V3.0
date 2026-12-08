import {MODES,shiftDay} from './model.mjs';

const names=['Fairway Fox','Center Cut','Links & Coffee','Sunday Stripe','Pine Runner','Par Parcel',
    'Green Reader','Sand Save','Early Tee','Second Putt','Bunker Club','Pin High'];
const lineups={
    ace:[[9],[16],[3],[6],[13]],three:[[4,2,9],[1,5,16],[17,8,3],[7,12,6],[14,15,13]],
    nine:[Array.from({length:9},(_,i)=>i+1)],eighteen:[Array.from({length:18},(_,i)=>i+1)]
};
const modeKeys=Object.keys(MODES);
const noise=(i,min,max)=>min+((Math.imul(i+337,1013904223)>>>12)%(max-min+1));
const time=(date,hour,minute=0)=>date+'T'+String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0')+':00';
const modeShots={ace:1,three:12,nine:35,eighteen:70};
const dateSeed=day=>Math.floor(Date.parse(day+'T12:00:00Z')/86400000);
export function makeSample(today){
    const days=Array.from({length:30},(_,i)=>shiftDay(today,i-29));
    const results=[];
    const activity=days.map(date=>{
        const i=dateSeed(date);
        const byMode={};
        for(const [m,mode] of modeKeys.entries()){
            const posted=noise(i*19+m,mode==='eighteen'?3:5,mode==='ace'?11:9);
            const finished=posted+noise(i*11+m,1,5),starts=finished+noise(i*7+m,2,9);
            byMode[mode]={starts,finished,posted};
            for(let k=0;k<posted;k++){
                const j=(i*5+k+m*2)%names.length,browserId='DEMO-'+String(j+1).padStart(2,'0');
                const scoreSeed=i*91+m*22+k*9;
                const distanceMm=mode==='ace'?((k===0&&i%6===5)?0:noise(scoreSeed,720,24000)):null;
                const strokes=mode==='ace'?1:MODES[mode].par+noise(scoreSeed,-2,mode==='eighteen'?15:9);
                results.push(Object.freeze({
                    id:date+'-'+mode+'-'+k,date,mode,name:names[j],browserId,distanceMm,strokes,
                    tieMm:mode!=='ace'?(k%7===3?null:noise(scoreSeed+12,2060,14860)):null,
                    device:j%5===0?null:j%3===1?'computer':'mobile',publishedAt:time(date,8+k,(i+k*7)%60),
                    holes:lineups[mode][(i+m)%lineups[mode].length],penalties:mode==='ace'?0:k%4===2?1:0
                }));
            }
        }
        const starts=modeKeys.reduce((sum,mode)=>sum+byMode[mode].starts,0);
        const shots=modeKeys.reduce((sum,mode)=>sum+byMode[mode].finished*modeShots[mode],0)+noise(i,18,85);
        return {date,byMode,visits:starts+noise(i*5,14,49),shares:noise(i*11,2,16),
            shots,birdies:noise(i*6,5,24)};
    });
    const setup=[
        {date:today,title:'Today',status:'Locked',source:'Sample NWS forecast',weather:'Overcast · 49°F · ENE 10 mph · gusts to 40 mph',
            wind:'ENE 10 mph · gusts to 25 mph',stimp:'Stimp 11 · Normal',
            valid:time(today,10),fetched:time(shiftDay(today,-1),20,17),
            note:'Example of a daily forecast locked before play opens.'},
        {date:shiftDay(today,1),title:'Tomorrow',status:'Forecast missing',source:'No forecast received',
            weather:'Not locked',wind:'—',stimp:'—',valid:time(shiftDay(today,1),10),fetched:null,
            note:'Example of a missing snapshot. Generated conditions would apply only if the day opens without a forecast.'}
    ].map((record,i)=>({...record,build:'Sample build',lineup:Object.fromEntries(modeKeys.map((mode,m)=>
        [mode,lineups[mode][(dateSeed(today)+i+m)%lineups[mode].length]]))}));
    return {today,days,activity,results:Object.freeze(results),setup};
}
