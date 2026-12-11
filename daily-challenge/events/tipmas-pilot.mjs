import {standaloneCourse,standaloneHole} from '../course/standalone.mjs?v=46-tipmas-green';
import {tipmasWeatherSetup} from './tipmas-weather.mjs?v=46-tipmas-green';

export const tipmasSeriesId='ser-'+'1712'.padStart(36,'0');
export const tipmasWeatherSeriesId='ser-'+'2612'.padStart(36,'0');
export const tipmasUnlockSeriesId='ser-'+'2712'.padStart(36,'0');
export const unlockStorageKey='tip-events-pages-unlock:v1';
export const unlockStartDay=2;
export const unlockDayLength=86400000;
const unlockStart=Date.UTC(2026,11,25,5);
export const unlockRehearsalTime=day=>unlockStart+(day-1)*unlockDayLength;
export const pebbleActivityId='evt-'+'0701'.padStart(36,'0');
export const rivieraActivityId='evt-'+'0602'.padStart(36,'0');
export const merionActivityId='evt-'+'1303'.padStart(36,'0');
export const sandbeltActivityId='evt-'+'0504'.padStart(36,'0');
export const postageStampActivityId='evt-'+'0805'.padStart(36,'0');
export const coliseumActivityId='evt-'+'1606'.padStart(36,'0');
export const goldenBellActivityId='evt-'+'1207'.padStart(36,'0');
export const dellActivityId='evt-'+'0508'.padStart(36,'0');
export const redanActivityId='evt-'+'1509'.padStart(36,'0');
export const portrushActivityId='evt-'+'1610'.padStart(36,'0');
export const cypressActivityId='evt-'+'1611'.padStart(36,'0');
export const sawgrassActivityId='evt-'+'1712'.padStart(36,'0');
export const tipmasTotal=12;
export const sawgrassHoleId='tpc-sawgrass-17';
export const cypressHoleId='cypress-point-16';
export const pebbleHoleId='pebble-beach-7';
export const rivieraHoleId='riviera-6';
export const merionHoleId='merion-east-13';
export const sandbeltHoleId='royal-melbourne-west-5';
export const postageStampHoleId='royal-troon-8';
export const coliseumHoleId='tpc-scottsdale-16';
export const goldenBellHoleId='augusta-national-12';
export const dellHoleId='lahinch-5';
export const redanHoleId='north-berwick-15';
export const portrushHoleId='royal-portrush-16';
const setup=(tee,pin,windSeed,temperature)=>Object.freeze({
    tee,pin,mph:'0',windAngle:'0',windModel:'fixed',windSeed,speed:'1',
    weather:Object.freeze({sky:'clear',temperature,mph:0,from:0,gust:null,recentPrecipMm:0,eventTurf:'neutral'})
});
export const sawgrassSetup=setup('players','sunday-r4','tipmas-sawgrass-17-v1',72);
export const cypressSetup=Object.freeze({...setup('walker-cup','center','tipmas-cypress-point-16-v1',62),terrainRevision:'pacific-v3'});
export const portrushSetup=Object.freeze({...setup('open','center','tipmas-royal-portrush-16-v1',59),terrainRevision:'calamity-v2'});
export const redanSetup=Object.freeze({...setup('medal','back-left','tipmas-north-berwick-15-v1',55),terrainRevision:'redan-v2'});
export const dellSetup=Object.freeze({...setup('blue','center','tipmas-lahinch-5-v1',58),terrainRevision:'dell-v2'});
export const goldenBellSetup=setup('masters','sunday-right','tipmas-augusta-national-12-v1',67);
export const coliseumSetup=Object.freeze({...setup('tournament','center','tipmas-tpc-scottsdale-16-v1',74),terrainRevision:'coliseum-v2'});
// Keep the original seed so the gust timing and strength do not change.
export const postageStampSetup=Object.freeze({...setup('open','center','tipmas-royal-troon-8-v1',57),terrainRevision:'postage-stamp-v2'});
export const sandbeltSetup=setup('back','center','tipmas-royal-melbourne-west-5-v2',73);
export const merionSetup=setup('us-open','center','tipmas-merion-east-13-v2',54);
export const rivieraSetup=setup('championship','back-left','tipmas-riviera-6-v3',64);
export const pebbleSetup=setup('championship','center','tipmas-pebble-beach-7-v2',60);
const activities=Object.freeze([
    {id:pebbleActivityId,dayNumber:1,activityName:'Pebble Beach No. 7',hole:7,holeId:pebbleHoleId,placement:pebbleSetup,shortLabel:'Pebble Beach'},
    {id:rivieraActivityId,dayNumber:2,activityName:'Riviera No. 6',hole:6,holeId:rivieraHoleId,placement:rivieraSetup,shortLabel:'Riviera'},
    {id:merionActivityId,dayNumber:3,activityName:'Merion East No. 13',hole:13,holeId:merionHoleId,placement:merionSetup,shortLabel:'Merion'},
    {id:sandbeltActivityId,dayNumber:4,activityName:'Royal Melbourne West No. 5',hole:5,holeId:sandbeltHoleId,placement:sandbeltSetup,shortLabel:'Royal Melbourne'},
    {id:postageStampActivityId,dayNumber:5,activityName:'Royal Troon No. 8',hole:8,holeId:postageStampHoleId,placement:postageStampSetup,shortLabel:'Royal Troon'},
    {id:coliseumActivityId,dayNumber:6,activityName:'TPC Scottsdale No. 16',hole:16,holeId:coliseumHoleId,placement:coliseumSetup,shortLabel:'TPC Scottsdale'},
    {id:goldenBellActivityId,dayNumber:7,activityName:'Augusta National No. 12',hole:12,holeId:goldenBellHoleId,placement:goldenBellSetup,shortLabel:'Augusta National'},
    {id:dellActivityId,dayNumber:8,activityName:'Lahinch No. 5',hole:5,holeId:dellHoleId,placement:dellSetup,shortLabel:'Lahinch'},
    {id:redanActivityId,dayNumber:9,activityName:'North Berwick No. 15',hole:15,holeId:redanHoleId,placement:redanSetup,shortLabel:'North Berwick'},
    {id:portrushActivityId,dayNumber:10,activityName:'Royal Portrush No. 16',hole:16,holeId:portrushHoleId,placement:portrushSetup,shortLabel:'Royal Portrush'},
    {id:cypressActivityId,dayNumber:11,activityName:'Cypress Point No. 16',hole:16,holeId:cypressHoleId,placement:cypressSetup,shortLabel:'Cypress Point'},
    {id:sawgrassActivityId,dayNumber:12,activityName:'TPC Sawgrass No. 17',hole:17,holeId:sawgrassHoleId,placement:sawgrassSetup,shortLabel:'Sawgrass'}
].map(Object.freeze));
const weatherActivities=activities.map(a=>Object.freeze({...a,id:'evt-'+(0x2600+a.dayNumber).toString(16).padStart(36,'0'),
    placement:tipmasWeatherSetup(a.holeId,a.placement,previewDay(a.dayNumber),standaloneHole(a.holeId)?.bearing??0),
    weatherPreview:true}));
const unlockActivities=weatherActivities.map(a=>Object.freeze({...a,
    id:'evt-'+(0x2700+a.dayNumber).toString(16).padStart(36,'0'),unlockPreview:true}));
export const unlockActivityIds=unlockActivities.map(a=>a.id);
const activityById=new Map([...activities,...weatherActivities,...unlockActivities].map(a=>[a.id,a]));
export const isUnlockRehearsal=id=>id===tipmasUnlockSeriesId||Boolean(activityById.get(id)?.unlockPreview);
function previewDay(number){return '2026-12-'+String(number).padStart(2,'0');}
export const tipmasActivity=id=>activityById.get(id);
export const tipmasPlayerScope=id=>{
    const activity=tipmasActivity(id);
    return !activity?id:activity.unlockPreview?tipmasUnlockSeriesId:activity.weatherPreview?tipmasWeatherSeriesId:tipmasSeriesId;
};
export const nextTipmasActivity=id=>{
    const activity=tipmasActivity(id);
    if(!activity||activity.unlockPreview)return null;
    return (activity.weatherPreview?weatherActivities:activities)[activity.dayNumber]?.id??null;
};
export const courseForActivity=challenge=>standaloneHole(challenge.holeId)?standaloneCourse(challenge.holeId):null;
function makePreview(build,weather,unlock=false){
    const opens=unlock?unlockStart:Date.UTC(2026,11,1),closes=unlock?unlockRehearsalTime(13):Date.UTC(2099,0,1),zone='America/New_York';
    const days=unlock?unlockActivities:weather?weatherActivities:activities;
    const seriesId=unlock?tipmasUnlockSeriesId:weather?tipmasWeatherSeriesId:tipmasSeriesId;
    const name=unlock?'12 Days of TIPmas · Unlock Rehearsal':weather?'12 Days of TIPmas · Weather Rehearsal':'12 Days of TIPmas';
    const flags={scoringFormat:'first-shot',...(weather?{weatherPreview:true}:{}),...(unlock?{unlockPreview:true}:{})};
    const series={id:seriesId,name,publicTitle:name,zone,opens,closes,published:true,imported:true,pilot:true,
        ...flags,totalActivities:tipmasTotal,cover:'tipmas',activities:days.map(a=>a.id)};
    const events=days.map(({id,dayNumber,activityName,hole,holeId,placement})=>{
        const title='Day '+dayNumber+' · '+activityName;
        return {id,seriesId,dayNumber,activityName,name:title,publicTitle:title,brand:'The Irish Par',
            day:previewDay(dayNumber),zone,opens:unlock?unlockRehearsalTime(dayNumber):opens,closes,published:true,imported:true,pilot:true,...flags,closed:false,maxAttempts:null,build,
            challenges:[{id:placement.windSeed,hole,holeId,label:activityName,setup:placement,
                ...(holeId===goldenBellHoleId?{archivedPin:'center',pinLabel:'Sunday · Back right'}:
                    holeId===sawgrassHoleId?{archivedPin:'sunday-right',archivedPinLabel:'Original Sunday pin',pinLabel:'Sunday R4'}:{})}]};
    });
    return {series,events};
}
export const makeTipmasPilot=build=>makePreview(build,false);
export const makeTipmasWeatherPilot=build=>makePreview(build,true);
export const makeTipmasUnlockPilot=build=>makePreview(build,true,true);
