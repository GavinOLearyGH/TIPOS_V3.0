import {ease,mix} from '../../core/physics.mjs';

// Merion East No. 13, at the 2013 U.S. Open's official 115 yards. Trace
// the green and bunkers from the Esri aerial in GolfTraxx-aligned metres.
// Select the tee inside the real pad to match the official distance rather
// than rescaling the green. Grades are guided by USGS 3DEP 1 m samples.
const yards=115,center=yards*.9144;
const tee={id:'us-open',name:'U.S. Open tee',yards,x:0,z:0};
const pin={id:'center',name:'Center',x:center,z:0,marker:'wicker'};
const teeShape='M-13 -6 Q-7 -9 4 -10 Q14 -11 18 -7 L18 -3 Q15 1 11 3 Q1 6 -6 11 Q-11 13 -14 7 Q-16 1 -13 -6 Z';
const green='M97 -5 Q95 -10 100 -12 Q106 -14 113 -11 Q119 -9 119 -3 Q120 5 118 10 Q116 13 111 13 L103 13 Q99 11 98 7 Q96 2 97 -5 Z';
const apron='M93 -7 Q92 -13 101 -16 Q108 -17 116 -14 Q124 -12 125 -5 Q126 5 121 13 Q116 16 107 16 Q99 16 95 10 Q90 4 93 -7 Z';
const fairway='M15 -5 Q31 -12 49 -12 Q62 -12 72 -9 Q84 -9 91 -9 Q98 -8 98 -1 Q97 7 93 13 Q84 17 71 15 Q62 16 51 12 Q42 10 34 8 Q19 7 16 3 Q12 0 15 -5 Z';
const sand=[
    'M74 -1 Q76 -7 79 -4 Q82 -1 85 -4 Q89 -7 94 -7 Q97 -8 96 -3 Q95 2 97 6 Q98 8 96 8 Q94 9 99 12 Q103 14 100 15 Q93 16 87 14 Q83 13 82 8 Q81 4 78 5 Q74 8 71 4 Q69 1 74 -1 Z',
    'M89 -18 Q92 -23 96 -21 Q99 -19 97 -16 Q98 -13 94 -12 Q91 -11 88 -14 Q87 -16 89 -18 Z',
    'M108 -17 Q112 -19 116 -19 Q121 -20 121 -17 Q120 -14 116 -12 Q112 -10 110 -13 Q107 -14 108 -17 Z',
    'M120 -4 Q120 -7 124 -9 Q127 -11 127 -7 Q129 -5 126 -1 Q126 4 123 8 Q120 12 119 9 Q120 4 120 -4 Z'
].join(' ');
const road='M40 -43 Q66 -45 91 -42 Q112 -38 126 -29 Q138 -21 162 0 L160 4 Q139 -14 124 -24 Q110 -33 90 -37 Q67 -41 41 -39 Z';
const teeArea='M-12 -19 Q1 -23 14 -24 Q24 -25 24 -19 L24 -12 Q17 -9 5 -9 Q-7 -6 -12 -6 Q-16 -9 -12 -19 Z';
const teeRidge='M-15 11 Q-7 17 4 13 Q15 9 23 10 Q34 13 49 16 Q65 19 90 17 Q109 18 131 17 L145 24 Q133 29 116 24 Q94 22 75 23 Q50 24 32 21 Q9 19 -6 23 L-18 19 Z';

const bounds={minX:-50,maxX:181,minZ:-99,maxZ:105};
const playBounds={minX:-18,maxX:149,minZ:-39,maxZ:40};
const g=(x,z,a,b,w,d)=>Math.exp(-(((x-a)/w)**2+((z-b)/d)**2));
function altitude(x,z){
    const dip=-2.12*ease((x-16)/21)+.68*ease((x-69)/35)+.88*ease((x-120)/42);
    const cross=-1.14*Math.tanh(z/12);
    const teeBank=-1.91*g(x,z,6,18,25,8);
    const lowSide=-1.34*g(x,z,103,22,49,10);
    const upperLeft=1.48*g(x,z,101,-23,39,14)+1.68*g(x,z,5,-33,46,27);
    const shoulder=.51*g(x,z,91,-11,18,7)+.41*g(x,z,122,-4,12,10);
    const ripples=.20*Math.sin(x/12+z/11)+.15*Math.cos(x/10-z/14);
    const greenY=-.40-.026*z+.00135*(x-center)**2+.085*g(x,z,112,-7,10,9)
        +.115*g(x,z,99,-6,6,8);
    // The left shoulder is higher, front and back rise slightly. Blend the
    // platform tightly to leave a distinct face above the big carry bunker.
    const edge=Math.hypot((x-107)/13,(z-.7)/15);
    const ground=dip+cross+teeBank+lowSide+upperLeft+shoulder+ripples;
    // Broaden the collection floor in the carry bunker without lowering
    // the green-facing lip or changing the bunker footprint.
    const floor=-1.69+.010*(x-85)-.023*(z-2);
    const bowl=mix(ground,floor,.69*g(x,z,84,3,9,7));
    const brow=.095*g(x,z,96.4,0,1.9,8.5);
    const y=mix(greenY,bowl,ease((edge-.87)/.62))+brow;
    const pad=(x>-11&&x<15?1:ease((x+23)/12)*ease((30-x)/15))*(1-ease((Math.abs(z)-4.5)/6));
    return mix(y,0,pad);
}
const treePlan=[
    [-19,-17,13],[-9,-30,16],[5,-36,15],[17,-39,17],[22,-46,19],[35,-49,18],[47,-48,16],
    [59,-52,17],[73,-43,17],[83,-52,20],[96,-58,18],[107,-46,16],[122,-43,13],
    [130,14,18],[141,8,13],[145,19,17],[151,23,15],[155,8,12],[162,33,16],
    [115,33,13],[125,36,15],[145,42,17],[156,51,15],
    [4,42,12],[15,45,11],[30,50,12],[48,58,14],[72,65,16],[99,66,12],[107,62,14],
    [148,-55,17],[164,-53,16],[178,-29,15],[175,-59,15]
];
const trees=treePlan.map(([x,z,height],i)=>({x,z,height,profile:i%6===0?'tuliptree':i%4===0?'maple':'oak',
    tint:.87+(i%6)*.036}));

// Simple backdrop for the white clubhouse behind and left of the green.
// The decorative geometry has no effect on playable lies or collisions.
function clubhouse({box,quad}){
    const solid=[],walls=[.84,.84,.78],roof=[.34,.39,.40],window=[.15,.22,.23];
    function wing(x,z,width,depth,height){
        const y=altitude(x,z),top=y+height,cx=width/2,cz=depth/2;
        box(solid,x,y,z,width,height,depth,walls);
        const a=[x-cx-.5,top,z-cz-.45],b=[x-cx-.5,top,z+cz+.45],
            c=[x+cx+.5,top,z+cz+.45],d=[x+cx+.5,top,z-cz-.45],
            r=[x,top+width*.34,z-cz-.45],s=[x,top+width*.34,z+cz+.45];
        quad(solid,a,b,s,r,roof);quad(solid,r,s,c,d,roof);
        quad(solid,a,r,d,d,walls);quad(solid,b,c,s,s,walls);
        for(let offset=-cz+1.6;offset<cz-1;offset+=2.6){
            const zz=z+offset,front=x-cx-.02,mid=y+height*.48;
            quad(solid,[front,mid-.6,zz-.39],[front,mid-.6,zz+.39],
                [front,mid+.62,zz+.39],[front,mid+.62,zz-.39],window);
        }
    }
    wing(153,-31,12,24,4.4);
    wing(144,-29,8.1,11,3.85);
    wing(155,-49,10,13,3.65);
    box(solid,155,altitude(153,-31)+6.3,-35,1.15,3,1.15,[.76,.77,.72]);
    return {solid,mesh:[]};
}

export const merionEast13={
    name:'Merion Golf Club',courseName:'Merion · East Course',
    playTitle:'East Course No. 13 · Par\u00a03',cardLabel:'Merion',
    id:'merion-east-13',number:13,par:3,title:'East Course No. 13',
    plan:{metresPerUnit:1},bounds,playBounds,atlasBounds:bounds,renderStep:.65,airClearance:19,
    teeCamera:{back:6.9,height:2.64,look:25,targetRise:-.75,lens:1.18},
    teeAimNote:'Carry the front bunker',
    palette:{rough:'#567642',fairway:'#779d53',tee:'#83a858',surround:'#78a357',green:'#94b861',
        sand:'#f2e6cb',coastalScrub:'#7d8152',road:'#8a887a'},
    shapes:{tee:teeShape,green,surround:apron,fairway,sand,teeArea,coastalScrub:teeRidge,road},
    scenery:{trees,buildings:[],fescue:[]},
    tees:[tee],pins:[pin],aimPoints:[],flyoverPoints:[],
    green:{center:[center,0],blend:[12,14],front:97,depth:23,backToFrontRise:0},
    terrain:{baseRipple:0,rippleLength:1,elevation:altitude,bunkerDepth:1.38,bunkerBlend:1.6,
        bunkerDepthAt:(x,z)=>x<102&&z> -10?mix(.91,1.42,ease((x-86)/9)):x>118?1.50:1.25},
    decorate:clubhouse
};
