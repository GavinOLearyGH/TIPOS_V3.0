import {ease,mix} from '../../core/physics.mjs';

// Riviera No. 6. Trace the site in GolfTraxx-aligned metres from the Esri
// aerial, and grade it against USGS 3DEP 1 m samples. Select a fixed pin
// on the upper left shelf and place the tee on the championship pad at
// the Genesis guide's 199 yards. Elevations within the bunker are authored.
const yards=199,pinX=Math.sqrt((yards*.9144)**2-8**2),teeOffset=pinX-159;
const xOnCourse=x=>x+teeOffset;
const trace=path=>path.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g,(_,x,z)=>xOnCourse(+x).toFixed(3)+' '+z);
const tee={id:'championship',name:'Championship tee',yards,x:0,z:0};
const pin={id:'back-left',name:'Back left',x:pinX,z:-8};
const teeShape=trace('M-32 -6 Q-27 -8 -18 -7 Q-13 -6 -14 -2 L-15 3 Q-18 6 -26 6 L-31 5 Q-34 3 -32 -6 Z');
const tees=trace('M-12 -5 Q-6 -7 3 -6 L10 -4 Q13 0 10 3 Q4 6 -5 4 Q-12 4 -12 -5 Z M18 -5 Q26 -7 32 -5 Q36 -4 35 1 Q34 5 27 5 Q22 5 18 4 Q14 2 18 -5 Z');
const pot='M152.6 -1.2 Q152.9 -2.9 154.9 -2.6 Q157.1 -2.3 157.2 0.1 Q157.4 2.1 155.6 2.7 Q153.4 3.2 152.7 1.6 Q152.2 0.5 152.6 -1.2 Z';
// Reverse the pot boundary in the painted green path so the atlas
// leaves the island of sand open. Lies also use the sand polygon.
const potCutout='M152.6 -1.2 Q152.2 0.5 152.7 1.6 Q153.4 3.2 155.6 2.7 Q157.4 2.1 157.2 0.1 Q157.1 -2.3 154.9 -2.6 Q152.9 -2.9 152.6 -1.2 Z';
const green=trace('M136 -1 Q136 -6 142 -10 Q148 -14 152 -12 Q156 -10 161 -14 Q166 -17 169 -14 Q171 -10 167 -7 Q163 -4 162 0 Q163 3 165 7 Q169 13 164 17 Q160 19 152 18 Q144 17 140 11 Q137 7 136 -1 Z '+potCutout);
const apron=trace('M131 -3 Q133 -10 141 -14 Q149 -16 155 -15 Q160 -16 165 -19 Q172 -19 174 -14 Q177 -9 171 -4 Q166 0 169 5 Q173 12 170 17 Q167 23 159 24 Q147 22 141 19 Q135 15 131 9 Q129 3 131 -3 Z');
const fairway=trace('M43 1 Q52 -5 66 -7 Q80 -9 92 -8 Q103 -10 112 -11 Q121 -14 130 -11 Q138 -11 140 -5 Q140 1 135 7 Q136 13 131 16 Q117 19 106 13 Q97 12 90 8 Q76 7 67 7 Q52 9 46 6 Q41 4 43 1 Z');
const sand=trace([
    'M114 -6 Q116 -11 119 -10 Q122 -8 125 -9 Q129 -12 132 -9 Q136 -6 134 -3 Q133 -1 128 1 Q124 4 127 5 Q130 7 126 10 Q122 13 119 12 Q116 13 116 8 Q115 6 113 6 Q107 6 107 2 Q108 -1 112 -2 Q114 -3 114 -6 Z',
    'M148.6 -17.6 Q149 -20 152 -20.1 Q155 -20.3 158.2 -18.6 Q160 -17.4 158.5 -15.8 Q156 -14.7 153.7 -15 Q150.4 -14.7 148.6 -17.6 Z',
    'M164 4 Q164.3 2.2 166.7 3.1 Q168.1 4.4 169.1 5.8 Q170.7 8.1 169.2 10 Q168 11.6 166.3 10 Q164.1 7.9 164 4 Z',
    pot
].join(' '));
const scrub=trace('M-49 -17 Q-40 -28 -33 -21 Q-27 -13 -37 1 Q-43 15 -46 29 L-59 37 Z M-14 9 Q-7 5 1 8 Q9 10 16 11 Q25 10 30 17 Q34 26 42 26 Q50 25 57 30 L57 51 L-33 52 Z M64 16 Q69 10 78 8 Q89 11 94 17 Q103 19 109 16 Q116 12 121 18 Q133 26 139 24 Q151 29 163 24 Q171 18 179 8 Q180 -1 188 -17 L223 -26 L226 58 L64 55 Z');
const bounds={minX:-73,maxX:287,minZ:-112,maxZ:111};
const playBounds={minX:-18,maxX:234,minZ:-49,maxZ:42};
const g=(x,z,a,b,w,d)=>Math.exp(-(((x-a)/w)**2+((z-b)/d)**2));
function altitude(worldX,z){
    const x=worldX-teeOffset;
    const dip=-1.25*ease((x+17)/24)-1.64*ease((x-38)/76);
    const hill=3.56*ease((x-121)/28)+2.3*ease((x-153)/37);
    const rearBank=8.1*ease((x-181)/34)*(.50+.50*ease((z+30)/44));
    const startingBank=5.8*ease((-x-29)/17);
    const side=-.88*Math.tanh(z/15)-.42*g(x,z,79,19,41,13)
        +1.25*g(x,z,69,-20,30,14)+.92*g(x,z,151,-19,22,10);
    const ripples=.21*Math.sin(x/12+z/19)+.17*Math.cos(x/11-z/10);
    // Spread the diagonal rise across the green. Leave the back-left
    // pin on a holding shelf rather than at the top of one steep ramp.
    const rampAt=144.5+.31*z,upper=ease((x-rampAt)/22);
    const shelf=g(x,z,159,-8,7.8,6.5);
    const tiers=.83+.032*(x-153)-.017*z+.235*upper
        -(.020*(x-159)-.007*(z+8))*shelf
        +.055*g(x,z,163,-10,7,5.5)-.065*g(x,z,145,10,11,9)
        +.03*g(x,z,151,-4,4.4,3.2);
    // A gentle outside line lets a putt finish around the pot. The
    // bunker itself still gets its recessed floor and steep sand faces.
    const bypass=.69+.030*(x-151)-.009*(z-6);
    const rightSide=.62*ease((z+1.2)/7.8)*(1-ease((z-11)/7))*ease((x-140)/9)*(1-ease((x-166)/6));
    const greenY=mix(tiers,bypass,rightSide);
    const edge=Math.hypot((x-153)/20,(z-1)/20);
    const y=mix(greenY,dip+hill+rearBank+startingBank+side+ripples,ease((edge-.88)/.79));
    return mix(0,y,ease((Math.hypot(worldX,z*.84)-7.0)/10));
}

const treePlan=[
    [-41,-20,14],[-47,-31,16],[-39,18,14],[-24,20,13],[-17,16,15],[-7,18,17],[2,17,16],
    [12,16,12],[21,21,13],[34,23,15],[41,18,14],[51,24,16],[60,21,14],
    [67,16,17],[73,19,18],[77,14,16],[84,19,19],[92,24,14],[99,23,12],
    [112,26,20],[119,26,22],[127,26,19],[138,28,18],[149,32,22],
    [160,25,15],[168,25,19],[178,23,22],[185,19,21],[182,7,18],[186,-5,21],
    [190,-13,17],[199,-21,22],[195,2,20],[203,12,20],[211,17,22],[215,4,16],
    [214,-20,19],[222,-28,16],[208,-39,18],[187,-36,18],[177,-46,16],
    [145,-43,13],[122,-44,14],[91,-54,17],[57,-56,14],[30,-54,13],[9,-47,14]
];
const trees=treePlan.map(([x,z,height],i)=>({x:xOnCourse(x),z,height,profile:i%6===0?'cypress':i%3===0?'tuliptree':'oak',
    tint:.89+(i%6)*.037}));

export const riviera6={
    name:'The Riviera Country Club',courseName:'Riviera Country Club',
    playTitle:'Riviera No. 6 · Par\u00a03',cardLabel:'Riviera',
    id:'riviera-6',number:6,par:3,title:'No. 6',
    plan:{metresPerUnit:1},bounds,playBounds,atlasBounds:bounds,renderStep:.76,airClearance:25,
    teeCamera:{back:9.1,height:3.05,look:27,targetRise:-.55,lens:1.28},
    teeAimNote:'Aim left of the center bunker',
    palette:{rough:'#5b7943',fairway:'#769d53',tee:'#85a65b',surround:'#83a35c',green:'#96b760',
        sand:'#efe0b8',coastalScrub:'#637344'},
    shapes:{tee:teeShape,green,surround:apron,fairway,sand,teeArea:tees,coastalScrub:scrub},
    scenery:{trees,buildings:[],fescue:[]},
    tees:[tee],pins:[pin],aimPoints:[],flyoverPoints:[],
    green:{center:[xOnCourse(153),1],blend:[20,20],front:xOnCourse(136),depth:34,backToFrontRise:0},
    terrain:{baseRipple:0,rippleLength:1,elevation:altitude,bunkerDepth:1.30,bunkerBlend:1.13,
        bunkerDepthAt:(x,z)=>Math.abs(x-xOnCourse(155))<3&&Math.abs(z)<4?
            .95+.17*ease((x-xOnCourse(153.5))/3.0):x<xOnCourse(136)?1.68:1.12}
};
