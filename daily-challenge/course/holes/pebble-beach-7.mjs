import {createCourse} from '../../core/course.mjs';
import {geometryPath,containsPoint} from '../../core/geometry.mjs';
import {clamp,ease,mix} from '../../core/physics.mjs';

// Pebble Beach No. 7. Esri aerial tracing in GolfTraxx-aligned metres.
// Position the tee within the pad at the resort's 106 yards. Current
// USGS 3DEP samples give about nine metres of drop to the center pin;
// the shore, rock ledges and bunker grades are reconstructed for play.
const yards=106,center=yards*.9144,offset=center-99.4;
const trace=path=>path.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g,(_,x,z)=>(+x+offset).toFixed(3)+' '+z);
const tee={id:'championship',name:'Championship tee',yards,x:0,z:0};
const pin={id:'center',name:'Center',x:center,z:0};
const teeShape=trace('M-6 -6 Q0 -8 7 -7 Q12 -7 14 -4 Q15 0 11 4 Q5 6 -2 6 Q-7 5 -8 1 Q-9 -3 -6 -6 Z');
const green=trace('M88 -3 Q90 -5 94 -5 Q98 -7 103 -6 Q107 -6 109 -2 Q110 2 108 6 Q105 10 101 11 Q97 11 94 8 Q91 7 89 5 Q87 3 87 0 Q87 -2 88 -3 Z');
const apron=trace('M83 -7 Q89 -11 98 -10 Q106 -11 112 -6 Q116 -3 115 4 Q115 10 109 14 Q103 17 94 14 Q88 13 84 8 Q79 3 83 -7 Z');
const fairway=trace('M13 -4 Q21 -7 29 -4 Q38 -3 46 1 Q58 4 67 2 Q76 0 84 -5 Q92 -7 94 -1 Q92 6 86 10 Q79 13 70 12 Q59 12 49 12 Q38 12 29 10 Q21 9 15 6 Q10 2 13 -4 Z');
const sand=trace([
    'M74 -1 Q74 -6 78 -7 Q82 -8 84 -5 Q86 -2 83 2 Q81 5 82 7 Q83 9 87 8 Q91 8 93 10 Q94 12 90 13 Q85 14 81 13 Q77 12 75 9 Q73 5 74 -1 Z',
    'M88 -12 Q90 -16 94 -17 Q98 -16 99 -13 Q102 -11 100 -8 Q96 -6 92 -6 Q88 -7 90 -10 Q91 -12 88 -10 Q86 -10 88 -12 Z',
    'M94 12 Q96 10 99 12 Q102 13 98 14 Q96 14 94 12 Z',
    'M104 11 Q106 9 109 7 Q111 4 112 6 Q114 9 111 11 Q108 14 105 13 Q102 13 104 11 Z',
    'M108 0 Q110 -2 112 0 Q113 2 111 4 Q109 4 108 2 Q107 1 108 0 Z',
    'M112 -7 Q114 -10 116 -8 Q118 -5 118 -2 Q117 1 115 1 Q112 0 113 -3 Q111 -4 112 -7 Z'
].join(' '));

// Short segments follow the aerial's coves. Taper the cliffs against
// their exact shared land/water boundary instead of painting a flat bank.
const landPoints=[
    [-78,-320],[58,-320],[84,-194],[88,-126],[98,-86],[105,-66],[112,-55],[115,-48],
    [114,-39],[111,-31],[113,-25],[116,-20],[120,-16],[125,-12],[129,-7],[131,-3],
    [134,0],[136,5],[134,11],[131,16],[130,20],[127,23],[121,25],[113,26],[105,25],
    [98,23],[90,21],[83,19],[78,16],[70,13],[63,14],[56,16],[51,17],[45,19],
    [39,18],[33,20],[29,19],[24,16],[20,16],[17,19],[12,21],[7,23],
    [-2,22],[-9,20],[-16,15],[-20,9],[-23,5],[-25,-7],[-25,-17],
    [-30,-29],[-37,-34],[-43,-40],[-49,-52],[-60,-67],[-69,-81],[-78,-112]
].map(([x,z])=>[x+offset,z]);
const landShape=landPoints.map(([x,z],i)=>(i?'L':'M')+x.toFixed(3)+' '+z).join(' ')+' Z';
const frame='M-1200 -1200 L1200 -1200 L1200 1200 L-1200 1200 Z';
const reefShape=trace('M135 33 Q138 28 142 30 Q146 31 147 35 Q145 39 140 38 Q135 37 135 33 Z M146 53 Q149 47 155 48 Q159 50 162 54 Q161 59 157 58 Q150 58 146 53 Z M122 52 Q125 48 130 50 Q134 54 130 57 Q125 58 122 52 Z M141 -24 Q145 -28 150 -24 Q156 -21 152 -18 Q145 -17 141 -24 Z');
const turf=trace('M-64 -310 L45 -310 Q68 -218 73 -140 Q78 -106 91 -73 Q95 -58 103 -50 Q105 -45 105 -38 Q102 -32 106 -24 Q108 -19 111 -16 Q118 -12 121 -6 Q124 -2 124 3 Q128 8 122 14 Q118 19 110 18 Q102 20 96 18 Q90 18 84 15 Q78 12 74 12 Q66 11 64 10 Q57 13 51 12 Q45 14 37 13 Q27 13 20 10 Q14 12 7 11 Q1 13 -4 10 Q-11 9 -14 5 Q-17 -4 -18 -13 Q-17 -23 -25 -32 Q-42 -41 -52 -65 Q-61 -83 -64 -120 Z');
const scrub=trace('M14 -32 Q24 -48 36 -45 Q51 -46 67 -36 Q77 -28 79 -21 Q81 -13 72 -10 Q66 -6 60 -3 Q52 -3 42 -7 Q30 -7 25 -11 Q20 -16 14 -32 Z M15 9 Q22 8 29 12 Q35 13 43 13 Q48 13 49 16 Q40 20 31 17 Q22 18 15 14 Z M100 14 Q107 16 114 13 Q121 10 123 13 Q121 20 114 20 Q106 21 100 14 Z');
const neighbor=trace('M-23 -41 Q-18 -50 -9 -49 Q-3 -54 6 -54 Q14 -53 20 -46 Q26 -37 21 -27 Q12 -21 5 -23 Q-10 -25 -17 -32 Q-24 -35 -23 -41 Z');
const landMask=geometryPath(landShape),reefMask=geometryPath(reefShape);
const insideLand=(x,z)=>containsPoint(landMask,x,z);
const reefAt=(x,z)=>containsPoint(reefMask,x,z);
const water=(x,z)=>!insideLand(x,z)&&!reefAt(x,z);
const edges=landPoints.map(([a,b],i)=>{
    const [c,d]=landPoints[(i+1)%landPoints.length],dx=c-a,dz=d-b;
    return {a,b,dx,dz,inverse:1/(dx*dx+dz*dz)};
});
function distanceToShore(x,z){
    let near=Infinity;
    for(const {a,b,dx,dz,inverse} of edges){
        const px=x-a,pz=z-b,t=clamp((px*dx+pz*dz)*inverse,0,1);
        near=Math.min(near,(px-t*dx)**2+(pz-t*dz)**2);
    }
    return Math.sqrt(near);
}
const g=(x,z,a,b,w,d)=>Math.exp(-(((x-a)/w)**2+((z-b)/d)**2));
function altitude(x,z){
    if(!insideLand(x,z))return reefAt(x,z) ? .65+.36*Math.cos(x*.30)*Math.sin(z*.44) : -1.2;
    const table=18.58-2.9*ease((x+1)/35)-6.19*ease((x-11)/73)
        +.87*ease((x-75)/27);
    const leftBank=3.9*g(x,z,42,-27,36,25)+1.5*g(x,z,67,-25,28,12)
        +3.0*ease((-z-38)/51);
    const coastFall=.9*ease((z-6)/14)+1.8*ease((x-110)/17);
    const ripple=.23*Math.sin(x/7+z/12)+.31*Math.cos(x/13-z/13);
    // Back-to-front pitch, a lower lane through the middle and shoulders at
    // the pin's back-left and front-right. Avoid a kick or funnel at the cup.
    const greenY=9.80+.028*(x-center)-.010*z
        +.14*g(x,z,102,-4,6.8,4.3)+.20*g(x,z,92,7.8,5,3.5)
        -.14*g(x,z,91,1,5,4)-.13*g(x,z,109,4,3,5);
    const edge=Math.hypot((x-(center-1.4))/14,(z-1)/12.0);
    let y=mix(greenY,table+leftBank-coastFall+ripple,ease((edge-.90)/.73));
    // A sand bench cuts across the nose of the slope, above the cliff.
    y=mix(y,9.82+.009*(x-80)-.026*(z-1),.81*g(x,z,80,2,9.3,12));
    // Reveal the shot just beyond the tee without lowering the tee itself.
    y-=.65*g(x,z,24,1,13,11);
    y=mix(18.55,y,ease((Math.hypot(x,z*.91)-6.2)/10));
    const shore=distanceToShore(x,z);
    const width=7.7+.85*Math.sin(x*.14)+.8*Math.cos(z*.30);
    const strata=(.43+.23*Math.cos(x*.94+z*.57))*ease(shore/1.3)*(1-ease((shore-4.5)/5.5));
    return mix(.04,y,ease(shore/width))+strata;
}
const fescue=[];
const scrubMask=geometryPath(scrub);
for(let i=0;i<610;i++){
    const x=5+((i*173)%613)/613*124,z=-46+((i*329)%617)/617*68;
    if(containsPoint(scrubMask,x,z)&&insideLand(x,z)){
        fescue.push({x,z,height:.24+(i%6)*.077,radius:.30+(i%4)*.071});
    }
}
const trees=[[-20,-83,9],[-9,-90,10],[32,-105,10],[45,-96,7]].map(([x,z,height])=>({x:x+offset,z,height,profile:'cypress'}));
const bounds={minX:-85,maxX:205,minZ:-174,maxZ:99},playBounds={minX:-24,maxX:157,minZ:-45,maxZ:45};
function decorate({box,quad,ellipsoid}){
    const solid=[],wood=[.34,.28,.20],foam=[.69,.81,.81];
    const fence=[[-7,5.5],[-3.2,5.5],[.45,5.55],[4.1,5.7],[7.7,6.15],[11.15,6.6],[14.6,7.2],[18,7.85],[21.4,8.6]];
    for(const [i,[x,z]] of fence.entries()){
        const y=altitude(x,z),height=.86+(i%3)*.035;
        box(solid,x,y,z,.18,height,.19,wood);
        if(!i)continue;
        const [px,pz]=fence[i-1],py=altitude(px,pz);
        for(const h of [.34,.65]){
            const a=[px,py+h,pz-.045],b=[x,y+h-.025,z-.045],c=[x,y+h-.025,z+.045],d=[px,py+h,pz+.045];
            const upper=p=>[p[0],p[1]+.09,p[2]];
            quad(solid,a,b,upper(b),upper(a),wood);
            quad(solid,c,d,upper(d),upper(c),wood);
            quad(solid,upper(a),upper(b),upper(c),upper(d),[.46,.39,.29]);
        }
    }
    for(const z of [-2,2])ellipsoid(solid,1.55,altitude(1.55,z)+.09,z,.135,.105,.135,[.47,.16,.10],9,5);
    // Dark coastal scrub, slate skerries and a soft, distant Carmel Bay silhouette.
    for(const [i,[x,z,r]] of [[12,-8,1.1],[19,-8.4,1.8],[24,-11,2.2],[30,-12.3,1.6],[35,-12,1.2],[40,-13.8,2.1],[48,-12.1,1.55],[58,-10.1,1.2]].entries()){
        ellipsoid(solid,x,altitude(x,z)+.22,z,r,.45+r*.20,r*.67,[.20+i%3*.017,.27+i%3*.016,.13],8,4);
    }
    for(const [x,z,rx,ry,rz] of [[138,33,3,1.3,2.4],[141,34,3.2,1.8,2.0],[146,33,1.6,.65,2.0],[153,53,4.8,1.4,3],[128,53,3.2,1.05,2.5],[147,-23,3.4,.80,2.35]]){
        ellipsoid(solid,x+offset,.12,z,rx,ry,rz,[.22,.24,.23],7,4);
    }
    for(const [x,z,rx,ry,rz] of [[605,-276,50,44,158],[602,-175,52,31,121],[592,-104,26,16,67],[579,-69,21,8,49]]){
        ellipsoid(solid,x,-3,z,rx,ry,rz,[.38,.48,.53],22,10);
    }
    // Thin, broken surf bands. Sample only open water and leave physics alone.
    for(let band=0;band<3;band++)for(let x=21;x<132;x+=1.45){
        if(Math.sin(x*.48+band*1.65)+.38*Math.sin(x*1.74+band)<-.13+band*.13)continue;
        const pt=v=>{
            const start=10+band*1.7;
            let z=start;
            while(z<34&&(!water(v,z)||!water(v,z-.75-band*1.1)))z+=.20;
            return z+.37*Math.sin(v*.55+band);
        };
        const x2=x+1.43,z=pt(x),z2=pt(x2),y=.075+band*.005,w=.15+band*.08;
        if(water(x,z)&&water(x2,z2))quad(solid,[x,y,z],[x2,y,z2],[x2,y,z2+w],[x,y,z+w],
            foam.map(v=>v-band*.052));
    }
    return {solid,mesh:[]};
}
const layout={
    name:'Pebble Beach Golf Links',courseName:'Pebble Beach Golf Links',
    playTitle:'Pebble Beach No. 7 · Par\u00a03',cardLabel:'Pebble Beach',
    id:'pebble-beach-7',number:7,par:3,title:'No. 7',
    plan:{metresPerUnit:1},bounds,playBounds,atlasBounds:bounds,renderStep:.82,
    teeCamera:{back:7.8,height:4.35,look:30,targetRise:-5.6},teeAimNote:'Allow for the downhill drop',
    waterHeight:0,waterBounds:{minX:-1100,maxX:1100,minZ:-1100,maxZ:1100},evenOddWater:true,airClearance:21,
    palette:{rough:'#627b4a',teeArea:'#617d47',tee:'#85a95e',surround:'#819b53',
        fairway:'#789a55',green:'#9bb965',sand:'#e6d8b4',rock:'#72786c',coastalScrub:'#747846',water:'#315e71'},
    shapes:{tee:teeShape,fairway,surround:apron,green,sand,water:frame+' '+landShape+' '+reefShape,
        rock:landShape+' '+reefShape,teeArea:turf+' '+neighbor,coastalScrub:scrub},
    scenery:{trees,buildings:[],fescue},decorate,
    tees:[tee],pins:[pin],aimPoints:[],flyoverPoints:[],
    green:{center:[center,0],blend:[15,13],front:center-12,depth:23,backToFrontRise:0},
    terrain:{baseRipple:0,rippleLength:1,elevation:altitude,bunkerDepth:.95,bunkerBlend:1.45,
        bunkerDepthAt:(x,z)=>x<center-7?1.05:z< -6?.95:.70}
};
export const pebbleBeach7={...layout,
    create(){
        const base=createCourse(layout);
        return {...base,waterLevelAt:(x,z)=>water(x,z)?0:-Infinity,
            surface:(x,z)=>water(x,z)?'water':base.surface(x,z),
            isOutOfBounds:(x,z)=>reefAt(x,z)||base.isOutOfBounds(x,z)};
    }
};
