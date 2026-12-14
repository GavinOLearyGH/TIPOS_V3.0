// Visual profiles follow the existing daily weather categories. These values
// only affect rendering and never feed back into wind, turf, or ball physics.
const normalHaze=[115,180,.48];
const noCloud=[0,1,0,0];
const defaultSky={background:[.58,.76,.83],haze:[.73,.82,.84],daylight:1};
const skies={
    'clear':{background:[.50,.73,.86],haze:[.71,.83,.89],daylight:1.03},
    'partly cloudy':{background:[.51,.72,.85],haze:[.69,.80,.86],daylight:.99,
        cloudColor:[.90,.92,.94],cloudShape:[.44,.59,.92,.22]},
    'overcast':{background:[.61,.65,.68],haze:[.68,.71,.73],daylight:.92,
        cloudColor:[.69,.71,.74],cloudShape:[0,.25,.80,.22]},
    'rain':{background:[.48,.54,.59],haze:[.61,.66,.70],daylight:.86,
        cloudColor:[.49,.53,.58],cloudShape:[0,.25,.80,.17]},
    'snow':{background:[.70,.73,.76],haze:[.77,.79,.81],daylight:.94,
        cloudColor:[.76,.78,.81],cloudShape:[0,.25,.73,.14]},
    'fog':{background:[.71,.74,.74],haze:[.74,.77,.77],daylight:.89,hazeDepth:[58,170,.76]}
};
function dateOffset(day){
    if(!day)return [.17,.68];
    let seed=2166136261;
    for(const char of day)seed=Math.imul(seed^char.charCodeAt(0),16777619)>>>0;
    return [(seed&65535)/65536,(seed>>>16)/65536];
}
export function skyAppearance(weather){
    const sky=Object.hasOwn(skies,weather?.sky)?skies[weather.sky]:defaultSky;
    const {background,haze,daylight,cloudColor=haze,cloudShape=noCloud,hazeDepth=normalHaze}=sky;
    return {
        horizon:background.map((channel,i)=>channel+(haze[i]-channel)*.72),
        zenith:background.map((channel,i)=>channel*[.88,.94,.98][i]),
        haze,hazeDepth,daylight,cloudColor,cloudShape,offset:dateOffset(weather?.day)
    };
}

// A tileable, 32 KiB noise texture shared by the sky presets. The renderer
// takes one filtered sample per visible sky pixel rather than iterating noise.
export const skyTextureSize=128;
let cachedTexture;
function noise(x,y,cells,seed){
    const mask=cells-1,s=skyTextureSize;
    const a=x*cells/s,b=y*cells/s,ix=Math.floor(a),iy=Math.floor(b);
    const u=a-ix,v=b-iy,tx=u*u*(3-2*u),ty=v*v*(3-2*v);
    function sample(i,j){
        let h=Math.imul(i&mask,374761393)^Math.imul(j&mask,668265263)^seed;
        h=Math.imul(h^(h>>>13),1274126177)>>>0;
        return ((h^(h>>>16))>>>0)/4294967295;
    }
    const mix=(p,q,t)=>p+(q-p)*t;
    return mix(mix(sample(ix,iy),sample(ix+1,iy),tx),mix(sample(ix,iy+1),sample(ix+1,iy+1),tx),ty);
}
export function skyTexture(){
    if(cachedTexture)return cachedTexture;
    const s=skyTextureSize,bytes=new Uint8Array(s*s*2);
    for(let y=0;y<s;y++)for(let x=0;x<s;x++){
        const coarse=noise(x,y,4,18713),middle=noise(x,y,8,29311),fine=noise(x,y,16,12037),edge=noise(x,y,32,68917);
        const i=2*(y*s+x);
        bytes[i]=Math.round(255*(.49*coarse+.28*middle+.16*fine+.07*edge));
        bytes[i+1]=Math.round(255*(.62*coarse+.29*noise(x+7,y-9,8,29311)+.09*fine));
    }
    return cachedTexture=bytes;
}
