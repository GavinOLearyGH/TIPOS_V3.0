import {clamp,ease,mix} from './physics.mjs';

// IDs are distinct from the legacy "run" and "soft" profiles. Saved ranked
// rounds keep those original flight, contact and roll characteristics.
const clubsByShot={
    'chip-roll':['8 Iron','9 Iron','PW','GW','SW','LW'],
    'chip-sit':['PW','GW','SW','LW'],
    'chip-spin':['SW','LW']
};
const profiles=Object.freeze({
    'chip-roll':Object.freeze({label:'Chip & Roll',launchScale:.47,speedScale:.62,spinScale:.35,rollScale:1.35,fringeRelease:.59,greenRollCap:5.6,
        window:1,perfect:.44,rate:1}),
    'chip-sit':Object.freeze({label:'Chip & Sit',launchScale:1.13,speedScale:.635,spinScale:.72,rollScale:.88,greenDamping:.84,
        window:.70,perfect:.41,rate:1.17}),
    'chip-spin':Object.freeze({label:'Chip & Spin',launchScale:.83,speedScale:.64,spinScale:1.62,rollScale:1,
        spinChip:true,window:.48,perfect:.38,rate:1.32})
});
export const chipProfile=type=>Object.hasOwn(profiles,type)?profiles[type]:null;
export const chipTypes=Object.keys(profiles);

export function chipUnavailable(type,club,lie){
    if(!chipProfile(type))return 'Unknown chip';
    if(!clubsByShot[type].includes(club))return type==='chip-spin'?'Use SW or LW':'Use a more lofted club';
    if(type==='chip-spin'&&(lie.id==='heavy'||lie.profile?.spin<.42))return 'Unavailable from heavy rough';
    return '';
}

export function chipTiming(type,power,lie){
    const profile=chipProfile(type);
    if(!profile)return null;
    const rough=typeof lie==='object'?(lie.surface==='rough'):['rough','heavy','tight'].includes(lie);
    const lieWidth=rough?(type==='chip-spin'?.87:.93):1;
    const window=(.32-.065*clamp(power,0,1)**1.4)*profile.window*lieWidth;
    return {window,perfect:window*profile.perfect,rate:profile.rate};
}
export function isPerfectChip(type,power,position,lie){
    const timing=chipTiming(type,power,lie);
    return Boolean(timing&&Math.abs(position)<=timing.perfect);
}

export function resolveChipContact(type,power,position,lie){
    const profile=chipProfile(type),{window,perfect}=chipTiming(type,power,lie);
    const offset=Math.abs(position);
    const miss=clamp((offset-window)/(1-window),0,1);
    const error=ease(miss);
    const loss=ease((offset-perfect)/(window-perfect));
    const early=position<0,timing=early?'Early':'Late';
    // The gold stripe preserves the called shot. The shoulders of the green
    // band gradually give up control; contact never falls off a cliff at gold.
    const heading=Math.sign(position)*error*.035;
    const clean={power,heading,error,profile,spin:1,speedScale:1,
        label:offset<=perfect?'Perfect chip':'Clean strike'};
    switch(type){
        case 'chip-roll': {
            const heavy=early?ease((miss-.53)/.40):0;
            return {...clean,power:power*(1-.035*loss-.18*error-.20*heavy),spin:1-.45*error,
                label:miss?timing+(heavy>.35?' · Heavy chip':' · Weaker strike'):clean.label};
        }
        case 'chip-sit': {
            const heavy=early?ease((miss-.48)/.43):0;
            const thin=early?0:ease((miss-.48)/.43);
            const release=.15*loss+(early?.25:.85)*error;
            return {...clean,profile:{...profile,launchScale:profile.launchScale*(1-.30*release-.46*thin),
                    greenDamping:mix(profile.greenDamping,1,release),rollScale:mix(profile.rollScale,1.38,thin)},
                power:power*(1-.045*loss-(early?.29:.035)*error-.23*heavy),
                spin:Math.max(.20,1-.11*loss-.49*error-.32*thin),speedScale:1+.33*thin,
                label:miss?timing+(heavy>.35?' · Heavy chip':thin>.35?' · Bladed':early?' · Soft contact':' · Extra release'):clean.label};
        }
        case 'chip-spin': {
            // Imperfect contact first loses spin. A larger early miss can
            // dig and leave it short, while a large late miss can blade it.
            const heavy=early?ease((miss-.48)/.42):0;
            const blade=early?0:ease((miss-.43)/.44);
            const cut=Math.min(1,.17*loss+.83*Math.max(ease(miss/.57),Math.min(1,miss*1.05)));
            return {...clean,profile:{...profile,launchScale:profile.launchScale*(1-.75*blade-.20*heavy),
                    rollScale:mix(profile.rollScale,1.56,blade),
                    rollbackControl:1-loss},
                power:power*(1-.36*heavy),spin:mix(1,early?.16:.10,cut),speedScale:1+.32*blade,
                label:heavy>.35?timing+' · Heavy chip':blade>.35?timing+' · Bladed':
                    miss?timing+' · Reduced check':clean.label};
        }
    }
}
