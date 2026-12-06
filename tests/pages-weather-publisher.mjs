import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {fetchForecast,nextForecastDay} from '../daily-challenge/tools/springhaven-forecast.mjs';
import {validDailyWeather} from '../daily-challenge/core/daily-weather.mjs';

const target=iso=>nextForecastDay(new Date(iso));
assert.equal(target('2026-12-07T03:00:00Z'),'2026-12-07','10 p.m. Eastern targets tomorrow');
assert.equal(target('2026-12-06T11:58:00Z'),'2026-12-07','The morning run that used to skip still has a valid target');
assert.equal(target('2026-12-07T04:59:59Z'),'2026-12-07');
assert.equal(target('2026-12-07T05:00:00Z'),'2026-12-08','An already open Eastern day is never the target');
assert.equal(target('2026-07-04T03:59:59Z'),'2026-07-04','Eastern daylight time has its own midnight');
assert.equal(target('2026-07-04T04:00:00Z'),'2026-07-05');
assert.equal(target('2026-12-31T23:00:00Z'),'2027-01-01');

const day='2026-12-07';
const fakeWeather={temperature:43,temperatureUnit:'F',shortForecast:'Light Rain',windDirection:'NW',windSpeed:'8 to 12 mph'};
const got=await fetchForecast(day,async url=>{
    const path=new URL(url).pathname;
    const properties=path.startsWith('/points/')?
        {forecastHourly:'https://api.weather.gov/gridpoints/PHI/1,2/forecast/hourly',
            forecastGridData:'https://api.weather.gov/gridpoints/PHI/1,2'}:
        path.endsWith('/hourly')?{periods:[{...fakeWeather,startTime:day+'T09:00:00-05:00',shortForecast:'Clear'},
            {...fakeWeather,startTime:day+'T10:00:00-05:00'}]}:{};
    return new Response(JSON.stringify({properties}));
});
assert(validDailyWeather(got,day));
assert.equal(got.sky,'rain');
assert.equal(got.forecastValidAt,'2026-12-07T15:00:00.000Z','The retained valid time identifies 10 a.m. Eastern');

const workflow=await readFile(new URL('../.github/workflows/springhaven-weather.yml',import.meta.url),'utf8');
assert.match(workflow,/branches: \[main\]/);
assert.match(workflow,/paths: \['\.github\/workflows\/springhaven-weather\.yml'\]/);
assert.match(workflow,/timezone: 'America\/New_York'/);
assert.doesNotMatch(workflow,/Scheduled run arrived|EVENT_NAME/);
const run=workflow.split('        run: |\n')[1].trimEnd().replace(/^          /gm,'');
const stub=`
node() {
    if [[ "$2" == --target-day ]]; then
        if [[ -v WEATHER_FIXTURE_CROSSED && -f forecast.json ]]; then
            echo 2026-12-08
        else
            echo 2026-12-07
        fi
    else
        printf '{"day":"%s"}\n' "$2"
    fi
}
gh() {
    if [[ "$1 $2 $3" == 'api --method PUT' ]]; then
        echo "created $4"
    else
        echo "checked $2"
        [[ -v WEATHER_FIXTURE_EXISTS ]]
    fi
}
export GH_REPO=test/pages
`;
const {mkdtempSync,rmSync}=await import('node:fs');
const {tmpdir}=await import('node:os');
const {join}=await import('node:path');
for(const [extra,exit] of [[{},0],[{WEATHER_FIXTURE_EXISTS:'1'},0],[{WEATHER_FIXTURE_CROSSED:'1'},1]]){
    const dir=mkdtempSync(join(tmpdir(),'tip-weather-workflow-'));
    try{
        const result=spawnSync('bash',['-e','-c',stub+run],{cwd:dir,encoding:'utf8',env:{...process.env,...extra}});
        assert.equal(result.status,exit,result.stderr);
        assert.match(result.stdout,/checked repos\/test\/pages\/contents\/2026-12-07\.json/);
        if(Object.keys(extra).length)assert.doesNotMatch(result.stdout,/created /,'No change to a lock or an open day');
        else assert.match(result.stdout,/created repos\/test\/pages\/contents\/2026-12-07\.json/);
    }finally{rmSync(dir,{recursive:true,force:true});}
}
console.log('Pages weather workflow handles delayed jobs, Eastern midnight and DST, the 10 a.m. forecast, and existing locks.');
