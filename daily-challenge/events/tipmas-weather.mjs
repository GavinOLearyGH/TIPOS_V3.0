import {greenStimp} from '../core/physics.mjs';
import {greenSurfaceLabel} from '../core/daily-weather.mjs';

// Playing-direction angles, not compass forecasts. Each row uses the
// current tee and pin and is locked for this weather-only rehearsal.
const preset=(sky,temperature,mph,angle,turf,speed='1',gust=null)=>
    Object.freeze({sky,temperature,mph,angle,turf,speed,gust});
const presets=Object.freeze({
    'pebble-beach-7':        preset('partly cloudy',60,6,225,'neutral'),
    'riviera-6':             preset('partly cloudy',64,5,90,'neutral'),
    'merion-east-13':        preset('overcast',66,2,180,'soft'),
    'royal-melbourne-west-5':preset('clear',74,4,45,'firm','1.1'),
    'royal-troon-8':         preset('overcast',57,6,90,'neutral','1',9),
    'tpc-scottsdale-16':     preset('clear',74,0,0,'firm','1.1'),
    'augusta-national-12':   preset('partly cloudy',67,4,225,'neutral','1.1',8),
    'lahinch-5':             preset('overcast',58,3,0,'soft'),
    'north-berwick-15':      preset('partly cloudy',55,4,270,'soft','.9'),
    'royal-portrush-16':     preset('overcast',59,8,270,'neutral','1',12),
    'cypress-point-16':      preset('partly cloudy',62,4,0,'neutral'),
    'tpc-sawgrass-17':       preset('clear',72,6,90,'neutral')
});
const windLabels={0:'tailwind',45:'helping from the left',90:'left to right',180:'headwind',
    225:'quartering headwind from the right',270:'right to left'};
const courseVersion={'pebble-beach-7':'v2','riviera-6':'v3','merion-east-13':'v2','royal-melbourne-west-5':'v2'};

export function tipmasWeatherSetup(holeId,calm,day,bearing=0){
    const {sky,temperature,mph,angle,turf,speed,gust}=presets[holeId];
    const windAngle=((angle+bearing)%360+360)%360;
    return Object.freeze({...calm,speed,mph:String(mph),windAngle:String(windAngle),
        windModel:gust===null?'fixed':'gust-v3',windSeed:'tipmas-'+holeId+'-weather-'+(courseVersion[holeId]??'v1'),
        ...(gust===null?{}:{gustMph:String(gust)}),windLabel:windLabels[angle],
        weather:Object.freeze({sky,temperature,mph,gust,day,from:(windAngle+180)%360,
            recentPrecipMm:turf==='soft'?4:0,eventTurf:turf})});
}

export function tipmasWeatherReadout(setup){
    const {sky,temperature}=setup.weather;
    const wind=Number(setup.mph)===0?'Calm':setup.mph+' mph '+setup.windLabel+
        (setup.gustMph?' · Gusts to '+setup.gustMph+' mph':'');
    return {sky:sky[0].toUpperCase()+sky.slice(1)+' · '+temperature+'°F',wind,
        turf:greenSurfaceLabel(setup.weather)+' · Stimp '+greenStimp(Number(setup.speed))};
}
