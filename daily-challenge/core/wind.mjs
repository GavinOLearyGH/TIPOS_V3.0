// Course wind. Angles are clockwise from Hole 1's playing direction.
// Legacy 0–7 direction indices remain supported by wind-setup.mjs and migration.
export const windModel='gust-v3';
const savedModels=['clock-v1','gust-v2',windModel,'fixed'];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const wrap=angle=>((angle%360)+360)%360;
const number=(value,fallback)=>value!==null&&value!==undefined&&value!==''&&Number.isFinite(Number(value))?Number(value):fallback;
export function windSetup(input={},seed='practice'){
    const angle=number(input.windAngle,number(input.wind,0)*45);
    const mph=clamp(number(input.mph,0),0,25),gust=number(input.gustMph,null);
    return {windModel:savedModels.includes(input.windModel)?input.windModel:windModel,windAngle:String(wrap(angle)),mph:String(mph),
        ...(gust!==null?{gustMph:String(clamp(gust,mph,25))}:{}),
        windSeed:String(input.windSeed??seed).slice(0,128)};
}
export function randomWindSetup(random=Math.random){
    return windSetup({windAngle:Math.min(11,Math.floor(random()*12))*30,
        mph:4+Math.min(8,Math.floor(random()*9)),windSeed:Math.floor(random()*4294967296).toString(36)});
}
function phases(seed){
    let hash=2166136261;
    for(const char of String(seed))hash=Math.imul(hash^char.charCodeAt(0),16777619)>>>0;
    return [0,1,2,3].map(()=>{hash=(Math.imul(hash,1664525)+1013904223)>>>0;return hash/4294967296*Math.PI*2;});
}
function seededUnit(index,seed,salt){
    let hash=Math.imul(index^seed,0x45d9f3b)^salt;
    hash=Math.imul(hash^(hash>>>16),0x45d9f3b);
    return ((hash^(hash>>>16))>>>0)/4294967296;
}
const smooth=t=>{const v=clamp(t,0,1);return v*v*(3-2*v);};
// Jitter the anchor times and hold each value before easing into the next.
function gustNoise(time,period,seed,transition=.75){
    const random=(index,salt)=>seededUnit(index,seed,salt);
    const anchor=index=>(index+.45*random(index,11))*period;
    let index=Math.floor(time/period);
    if(time<anchor(index))index--;
    const progress=clamp((time-anchor(index))/(anchor(index+1)-anchor(index))/transition,0,1);
    const blend=smooth(progress);
    const a=random(index,37),b=random(index+1,37);
    return a+(b-a)*blend;
}
// Strong events have independent start times and lengths. A brief crest
// gives forecast-strength gusts time to affect a shot.
function forecastPulse(time,seed){
    const bucket=Math.floor(time/21);
    const age=time-21*bucket-11*seededUnit(bucket,seed,73);
    const rise=1.3+1.6*seededUnit(bucket,seed,97);
    const hold=.5+.9*seededUnit(bucket,seed,151);
    const fall=1.4+2*seededUnit(bucket,seed,173);
    const strength=seededUnit(bucket,seed,199);
    const peak=strength>.65?1:.55+strength*.62;
    return peak*smooth(age/rise)*(1-smooth((age-rise-hold)/fall));
}
export function createWind(input={}){
    if(input.windModel&&!savedModels.includes(input.windModel))throw Error('Unsupported wind pattern version');
    const setup=windSetup(input),baseAngle=Number(setup.windAngle),baseMph=Number(setup.mph),p=phases(setup.windSeed);
    function values(time){
        const t=Math.max(0,number(time,0));
        if(setup.windModel==='fixed')return {angle:baseAngle,mph:baseMph};
        if(setup.windModel===windModel){
            const speed=gustNoise(t,5.5,Math.floor(p[2]*1e8),.86);
            const turn=gustNoise(t,8,Math.floor(p[0]*1e8),.9);
            const peak=Number(setup.gustMph??Math.min(25,baseMph*1.22));
            const breeze=clamp(baseMph*(1+(speed*2-1)*.17),0,peak);
            const gust=forecastPulse(t,Math.floor(p[3]*1e8));
            return {angle:baseAngle+(turn*2-1)*19,mph:breeze+(peak-breeze)*gust};
        }
        if(setup.windModel==='gust-v2'){
            const speed=gustNoise(t,7,Math.floor(p[2]*1e8));
            const turn=gustNoise(t,11,Math.floor(p[0]*1e8));
            const peak=Number(setup.gustMph??baseMph*1.25);
            const offset=speed<.2?-baseMph*.16*(1-speed/.2):(peak-baseMph)*(speed-.2)/.8;
            return {angle:baseAngle+(turn*2-1)*19,mph:clamp(baseMph+offset,0,25)};
        }
        const angle=baseAngle+15*(.65*Math.sin(t*Math.PI*2/27+p[0])+.35*Math.sin(t*Math.PI*2/41+p[1]));
        const pulse=.7*Math.sin(t*Math.PI*2/19+p[2])+.3*Math.sin(t*Math.PI*2/31+p[3]);
        const mph=setup.gustMph===undefined?
            clamp(baseMph*(1+.14*Math.sin(t*Math.PI*2/19+p[2])+.06*Math.sin(t*Math.PI*2/31+p[3])),0,25):
            clamp(baseMph+pulse*(Number(setup.gustMph)-baseMph),0,25);
        return {angle,mph};
    }
    return {setup,sample(time,bearing=0){
        const {angle,mph}=values(time),ahead=values(Math.max(0,number(time,0))+.5).mph;
        const radians=(angle-bearing)*Math.PI/180,speed=mph*.44704;
        return {x:Math.cos(radians)*speed,z:Math.sin(radians)*speed,mph,angle:wrap(angle),
            trend:ahead-mph>.025?'building':ahead-mph<-.025?'easing':'steady'};
    }};
}
export function windReading(wind,heading=0){
    const mph=Math.hypot(wind.x,wind.z)/.44704;
    if(mph<.05)return {rotation:0,text:'Calm',calm:true};
    const rotation=(Math.atan2(wind.z,wind.x)-heading)*180/Math.PI;
    const clock=Math.round(wrap(rotation)/30)%12||12;
    return {rotation,text:Math.round(mph)+' mph · '+clock+' o’clock'+(wind.trend?' · '+wind.trend:''),calm:false};
}
