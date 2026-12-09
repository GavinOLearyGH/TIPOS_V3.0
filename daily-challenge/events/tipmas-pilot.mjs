import {standaloneCourse,standaloneHole} from '../course/standalone.mjs?v=13-tipmas';

export const tipmasSeriesId='ser-'+'1712'.padStart(36,'0');
export const cypressActivityId='evt-'+'1611'.padStart(36,'0');
export const sawgrassActivityId='evt-'+'1712'.padStart(36,'0');
export const tipmasTotal=12;
const order=[cypressActivityId,sawgrassActivityId];
export const sawgrassHoleId='tpc-sawgrass-17';
export const cypressHoleId='cypress-point-16';
export const tipmasPlayerScope=id=>order.includes(id)?tipmasSeriesId:id;
export const nextTipmasActivity=id=>order.includes(id)?order[order.indexOf(id)+1]??null:null;
const setup=(tee,pin,windSeed,temperature)=>Object.freeze({
    tee,pin,mph:'0',windAngle:'0',windModel:'fixed',windSeed,speed:'1',
    weather:Object.freeze({sky:'clear',temperature,mph:0,from:0,gust:null,recentPrecipMm:0,eventTurf:'neutral'})
});
export const sawgrassSetup=setup('players','sunday-right','tipmas-sawgrass-17-v1',72);
export const cypressSetup=setup('walker-cup','center','tipmas-cypress-point-16-v1',62);
export const courseForActivity=challenge=>standaloneHole(challenge.holeId)?standaloneCourse(challenge.holeId):null;
export function makeTipmasPilot(build){
    const opens=Date.UTC(2026,11,1),closes=Date.UTC(2099,0,1),zone='America/New_York';
    const series={id:tipmasSeriesId,name:'12 Days of TIPmas',publicTitle:'12 Days of TIPmas',
        zone,opens,closes,published:true,imported:true,pilot:true,totalActivities:tipmasTotal,
        cover:'tipmas',activities:order};
    const activity=(id,dayNumber,activityName,hole,holeId,placement,challengeId)=>{
        const title='Day '+dayNumber+' · '+activityName;
        return {id,seriesId:tipmasSeriesId,dayNumber,activityName,name:title,publicTitle:title,brand:'The Irish Par',
            day:'2026-12-'+dayNumber,zone,opens,closes,published:true,imported:true,pilot:true,closed:false,maxAttempts:null,build,
            challenges:[{id:challengeId,hole,holeId,label:activityName,setup:placement}]};
    };
    const events=[
        activity(cypressActivityId,11,'Cypress Point No. 16',16,cypressHoleId,cypressSetup,'tipmas-cypress-point-16-v1'),
        activity(sawgrassActivityId,12,'TPC Sawgrass No. 17',17,sawgrassHoleId,sawgrassSetup,'tipmas-sawgrass-17-v1')
    ];
    return {series,events};
}
