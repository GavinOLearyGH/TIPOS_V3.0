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
        window:1,rate:1}),
    'chip-sit':Object.freeze({label:'Chip & Sit',launchScale:1.13,speedScale:.635,spinScale:.72,rollScale:.88,greenDamping:.84,
        window:.76,rate:1.08}),
    'chip-spin':Object.freeze({label:'Chip & Spin',launchScale:.83,speedScale:.64,spinScale:1.62,rollScale:1,
        spinChip:true,window:.54,rate:1.22})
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
    return {
        window:(.32-.065*clamp(power,0,1)**1.4)*profile.window*lieWidth,
        rate:profile.rate
    };
}
export function resolveChipContact(type,power,position,lie){
    const profile=chipProfile(type),{window}=chipTiming(type,power,lie);
    const offset=Math.abs(position);
    const miss=clamp((offset-window)/(1-window),0,1);
    const error=ease(miss);
    const heading=Math.sign(position)*error*.035;
    const timing=position<0?'Early':'Late';
    const clean={power,heading,error,profile,spin:1,speedScale:1,label:'Clean strike'};
    switch(type){
        case 'chip-roll':
            return {...clean,power:power*(1-.18*error),spin:1-.45*error,
                label:miss?timing+' · Weaker strike':clean.label};
        case 'chip-sit': {
            const release=position>0?error:.35*error;
            return {...clean,profile:{...profile,launchScale:profile.launchScale*(1-.39*release),
                    greenDamping:mix(profile.greenDamping,1,release),rollScale:mix(profile.rollScale,.99,release)},
                power:power*(1-(position<0?.30:.06)*error),spin:1-.58*error,
                label:miss?timing+(position<0?' · Soft contact':' · Extra release'):clean.label};
        }
        case 'chip-spin': {
            // A small miss takes spin off before it changes the launch much.
            // Only a large miss flattens launch into a recognisable blade.
            const blade=ease((miss-.43)/.44);
            const cut=Math.max(ease(miss/.57),Math.min(1,miss*1.05));
            return {...clean,profile:{...profile,launchScale:profile.launchScale*(1-.75*blade),
                    rollScale:mix(profile.rollScale,1.56,blade),
                    rollbackControl:1-ease((offset-window*.45)/(window*.55))},
                spin:mix(1,position<0?.16:.10,cut),speedScale:1+.32*blade,
                label:miss?timing+(miss>=.68?' · Bladed':' · Reduced check'):clean.label};
        }
    }
}
