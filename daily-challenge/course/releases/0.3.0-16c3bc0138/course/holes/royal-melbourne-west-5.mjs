import {geometryPath,containsPoint} from '../../core/geometry.mjs';
import {ease,mix} from '../../core/physics.mjs';

// Royal Melbourne West No. 5. GolfTraxx tee and green anchors orient the
// Esri aerial in local metres. Play the club's 176-yard back tee. The
// elevation profile uses the Australian 5 m bare-earth DEM as a guide;
// the detailed grass banks and bunker faces are reconstructed.
const yards=176,center=yards*.9144;
const tee={id:'back',name:'Back tee',yards,x:0,z:0};
const pin={id:'center',name:'Center',x:center,z:0};
const teeShape='M-6 -4 Q-1 -6 7 -6 Q12 -5 12 0 Q11 5 5 7 L-5 6 Q-9 2 -6 -4 Z';
const green='M145 0 Q145 -6 151 -7 Q157 -9 162 -7 Q167 -8 173 -11 Q177 -10 178 -5 Q181 1 177 6 Q173 11 166 11 Q159 11 154 10 Q148 8 145 5 Q144 2 145 0 Z';
const apron='M140 -2 Q140 -6 148 -8 Q153 -12 160 -10 Q166 -11 171 -14 Q179 -17 182 -6 Q186 3 180 9 Q174 14 167 13 Q165 16 160 13 Q154 15 149 11 Q144 11 140 12 Q137 7 140 -2 Z';
const fairway='M108 2 Q115 -6 127 -9 Q135 -9 141 -7 Q150 -8 151 0 Q149 8 145 11 Q139 14 132 13 Q123 12 116 15 Q111 14 108 10 Q106 6 108 2 Z';
const sand=[
    'M125 -15 Q126 -21 130 -19 Q135 -15 141 -18 Q144 -19 146 -23 Q151 -26 154 -21 Q157 -16 151 -13 Q146 -12 143 -8 Q140 -7 138 -11 Q136 -13 134 -9 Q130 -9 127 -13 Z',
    'M152 -13 Q153 -18 157 -15 Q160 -14 162 -18 Q166 -18 167 -14 Q166 -11 162 -9 Q157 -6 153 -7 Q150 -9 152 -13 Z',
    'M120 18 Q122 13 126 11 Q130 11 133 15 Q137 12 140 17 Q143 24 138 28 Q134 26 134 22 Q130 18 124 21 Q120 22 120 18 Z',
    'M144 19 Q145 14 148 11 Q151 10 154 13 Q157 17 159 14 Q162 12 165 14 Q170 18 166 22 Q161 25 158 23 Q154 20 151 23 Q147 27 144 23 Z',
    'M168 16 Q166 13 170 11 Q175 11 179 8 Q185 10 184 15 Q182 18 184 22 Q185 26 181 28 Q177 27 175 24 Q170 25 169 21 Z'
].join(' ');
const neighbors='M-22 -48 Q-12 -57 8 -48 Q27 -43 31 -34 Q35 -24 19 -22 Q10 -11 1 -14 Q-16 -21 -22 -48 Z M-33 44 Q-20 29 -6 31 Q5 29 17 39 Q35 44 47 52 Q54 65 39 73 Q16 80 -5 68 Q-23 60 -33 44 Z M175 -51 Q192 -59 215 -53 Q233 -46 238 -36 Q232 -24 220 -24 Q210 -27 201 -36 Q189 -40 175 -51 Z';
const heath='M27 -38 Q53 -42 65 -28 Q72 -19 88 -29 Q108 -34 123 -23 Q133 -17 116 -9 Q101 -5 90 -13 Q82 -18 69 -12 Q47 -6 30 -10 Q23 -20 27 -38 Z M22 24 Q44 19 64 24 Q83 23 98 22 Q110 25 113 40 Q107 54 87 51 Q65 45 55 45 Q34 43 22 34 Z M112 36 Q130 21 148 29 Q162 34 176 29 Q190 16 200 3 Q215 -1 225 15 Q221 35 205 49 Q179 64 148 57 Q127 55 112 36 Z M183 -21 Q196 -25 207 -18 Q215 -12 207 -7 Q199 -3 189 -8 Q181 -12 183 -21 Z';

const bounds={minX:-62,maxX:244,minZ:-94,maxZ:95};
const playBounds={minX:-15,maxX:208,minZ:-47,maxZ:48};
const g=(x,z,a,b,w,d)=>Math.exp(-(((x-a)/w)**2+((z-b)/d)**2));
// Centreline grades relative to the tee (32 m AMSL), simplified from
// the DEM. The valley bottoms out ~105 m out; the bank then steepens
// into the front of the green. Keep the steep bank below the closely
// mown surface. The playable contours are an interpretation, not a survey.
const grades=[
    [-62,.46],[-12,.03],[0,0],[12,.06],[27,-.62],[44,-1.99],[68,-3.03],
    [88,-3.99],[105,-4.18],[119,-3.77],[125,-3.49],[132,-2.50],[138,-1.44],[142,-.83],
    [144,-.63],[147,-.49],[155,-.17],[161,.00],[166,.15],
    [173,.45],[179,.69],[183,1.22],[187,1.90],[204,3.12],[244,2.40]
].map(([x,y])=>({x,y}));
const tangents=grades.map(({x,y},i)=>{
    if(i===0||i===grades.length-1)return 0;
    const a=grades[i-1],b=grades[i+1],left=(y-a.y)/(x-a.x),right=(b.y-y)/(b.x-x);
    return left*right<=0?0:2*left*right/(left+right);
});
function gradeAt(x){
    if(x<=grades[0].x)return grades[0].y;
    if(x>=grades.at(-1).x)return grades.at(-1).y;
    let i=1;while(grades[i].x<x)i++;
    const a=grades[i-1],b=grades[i],w=b.x-a.x,t=(x-a.x)/w,t2=t*t,t3=t2*t;
    return (2*t3-3*t2+1)*a.y+(t3-2*t2+t)*w*tangents[i-1]
        +(-2*t3+3*t2)*b.y+(t3-t2)*w*tangents[i];
}
function altitude(x,z){
    const side=ease(Math.abs(z)/26),ridge=.41*Math.sin(x/18-z/18)+.29*Math.cos(x/9+z/16);
    const shoulders=1.8*g(x,z,143,-25,26,12)+1.55*g(x,z,167,29,30,16)
        +2.1*g(x,z,61,38,29,22)+1.13*g(x,z,73,-39,30,21);
    const greenWeight=1-ease((Math.hypot((x-161)/20,(z+1)/14)-.94)/.47);
    const tilt=-.015*z+.085*g(x,z,173,-5,7,8)-.065*g(x,z,151,6,7,5);
    const y=gradeAt(x)+mix(side*(ridge+shoulders),tilt,greenWeight);
    return mix(0,y,ease((Math.hypot(x,z*.82)-6.2)/8));
}

const treePlan=[
    [23,-39,11],[30,-31,10],[34,-24,10],[40,-17,11],[46,-25,13],[53,-17,9],[58,-29,11],[62,-21,8],
    [68,-17,9],[82,-24,12],[92,-34,12],[97,-24,14],[104,-16,11],[110,-22,13],[117,-16,10],
    [74,29,12],[78,34,13],[86,28,11],[92,38,13],[100,35,13],
    [134,31,9],[141,42,14],[147,34,15],[155,32,13],[161,37,17],[169,31,13],[179,33,15],
    [190,27,14],[197,32,13],[205,28,12],[214,39,13],[221,21,12],
    [182,-19,10],[190,-17,12],[199,-12,16],[204,-19,14],[218,-22,11],
    [197,-4,12],[202,4,9],[209,-2,14],[215,6,11],[219,-10,12],[228,16,13],
    [175,-34,12],[190,-39,11],[201,-45,15],[218,-44,14],
    [-6,-10,9],[-10,14,10],[-15,27,13],[12,-27,8],
    [31,18,4],[47,21,5],[56,17,3],[66,-12,3],
    [183,-15,4],[187,-11,3],[189,-5,4],[193,2,5],[190,10,3],[186,17,4],[192,21,5]
];
const trees=treePlan.map(([x,z,height],i)=>({x,z,height,profile:height<=5?'dogwood':(x===199||x===204||i%5===0)?'cypress':i%3===0?'maple':'oak',tint:.91+(i%6)*.041}));
const shortGrass=geometryPath([teeShape,green,apron,fairway,sand,neighbors].join(' '));
const scrub=geometryPath(heath),fescue=[];
for(let i=0;i<935;i++){
    const x=-22+((i*277)%937)/937*251,z=-70+((i*367)%941)/941*140;
    const inRough=containsPoint(scrub,x,z)||x>24&&x<108&&Math.abs(z)>3&&Math.sin(x/11+z/6)>.35;
    if(inRough&&!containsPoint(shortGrass,x,z)){
        fescue.push({x,z,height:.23+(i%8)*.061,radius:.31+(i%4)*.09});
    }
}

export const royalMelbourneWest5={
    name:'The Royal Melbourne Golf Club',courseName:'Royal Melbourne · West Course',
    playTitle:'West Course No. 5 · Par\u00a03',cardLabel:'Royal Melbourne',
    id:'royal-melbourne-west-5',number:5,par:3,title:'West Course No. 5',
    plan:{metresPerUnit:1},bounds,playBounds,atlasBounds:bounds,renderStep:.78,airClearance:21,
    teeCamera:{back:6.4,height:2.62,look:25,targetRise:-.28,lens:1.22},
    teeAimNote:'Carry the front bank',
    // Use the same firm apron response as Springhaven's raised greens,
    // but only on the ramp. The putting surface keeps normal braking.
    firmApronRoll:(x,z)=>ease((x-128)/4)*(1-ease((x-142)/2.5))*(1-ease((Math.abs(z)-7)/4)),
    palette:{rough:'#767a49',fairway:'#839954',surround:'#87a658',green:'#98b563',sand:'#f2ddba',coastalScrub:'#7c7048'},
    shapes:{tee:teeShape,green,surround:apron,fairway,sand,teeArea:neighbors,coastalScrub:heath},
    scenery:{trees,buildings:[],fescue},
    tees:[tee],pins:[pin],aimPoints:[],flyoverPoints:[],
    green:{center:[center,0],blend:[19,13],front:145,depth:33,backToFrontRise:0},
    terrain:{baseRipple:0,rippleLength:1,elevation:altitude,bunkerDepth:1.9,bunkerBlend:1.68,
        bunkerDepthAt:(x,z)=>x>165&&z>8?2.35:z< -7?2.05:1.85}
};
