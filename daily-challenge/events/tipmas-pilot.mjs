import {standaloneCourse,standaloneHole} from '../course/standalone.mjs';

export const tipmasSeriesId='ser-'+'1712'.padStart(36,'0');
export const sawgrassActivityId='evt-'+'1712'.padStart(36,'0');
export const tipmasTotal=12;
export const sawgrassHoleId='tpc-sawgrass-17';
export const tipmasPlayerScope=id=>id===sawgrassActivityId?tipmasSeriesId:id;
export const sawgrassSetup=Object.freeze({
    tee:'players',pin:'sunday-right',mph:'0',windAngle:'0',windModel:'fixed',windSeed:'tipmas-sawgrass-17-v1',
    speed:'1',weather:Object.freeze({sky:'clear',temperature:72,mph:0,from:0,gust:null,recentPrecipMm:0,eventTurf:'neutral'})
});
export const courseForActivity=challenge=>standaloneHole(challenge.holeId)?standaloneCourse(challenge.holeId):null;
export function makeTipmasPilot(build){
    const opens=Date.UTC(2026,11,1),closes=Date.UTC(2099,0,1),zone='America/New_York';
    const series={id:tipmasSeriesId,name:'12 Days of TIPmas',publicTitle:'12 Days of TIPmas',
        zone,opens,closes,published:true,imported:true,pilot:true,totalActivities:tipmasTotal,
        cover:'tipmas',activities:[sawgrassActivityId]};
    const event={id:sawgrassActivityId,seriesId:tipmasSeriesId,dayNumber:12,activityName:'TPC Sawgrass No. 17',
        name:'Day 12 · TPC Sawgrass No. 17',publicTitle:'Day 12 · TPC Sawgrass No. 17',brand:'The Irish Par',
        day:'2026-12-12',zone,opens,closes,published:true,imported:true,pilot:true,closed:false,maxAttempts:null,build,
        challenges:[{id:'tipmas-sawgrass-17-v1',hole:17,holeId:sawgrassHoleId,label:'TPC Sawgrass No. 17',setup:sawgrassSetup}]};
    return {series,event};
}
