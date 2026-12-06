import {geometryPath,containsPoint,sampleGeometryPath} from '../../core/geometry.mjs';
import {clamp,ease,mix} from '../../core/physics.mjs';
import {createTerrainRidges} from '../terrain-profile.mjs';
import {hole1} from './hole-1.mjs';
import {hole2} from './hole-2.mjs';

// Existing course frame aligned to the aerial and the yardage-book crosshair.
const pin=[1853,231];
const k=550*.9144/(pin[0]-82);
const point=(x,z)=>({x:x*k,z:z*k});
const tee=(id,name,yards,x,z)=>({id,name,yards,...point(x,z)});
const [barranca]=hole2.landforms;
const mainFairway='M491 296Q483 273 500 250Q524 234 571 241Q624 248 664 246Q681 247 702 260Q758 273 816 275Q876 281 946 289Q994 295 1058 299Q1134 312 1189 317Q1294 324 1360 320Q1464 320 1584 285Q1650 268 1703 250Q1741 243 1778 231L1815 268Q1784 303 1751 319Q1706 337 1668 345Q1640 355 1622 365Q1588 369 1531 386Q1474 400 1414 407Q1366 420 1289 419Q1226 425 1156 415Q1063 404 994 397Q947 390 905 383Q878 381 834 380Q745 381 674 365L553 345Q501 336 491 296Z';
const yardsToPlan=.9144/k;
const bearing=Math.hypot(100,38), fx=100/bearing, fz=-38/bearing;
const graph=(x,y)=>[(x-688-(y-535)*.01)*5/115,(535-y)*33/752];
const survey=(across,forward)=>[
    pin[0]+yardsToPlan*(forward*fx-across*fz),
    pin[1]+yardsToPlan*(forward*fz+across*fx)
];
const trace=path=>path.replace(/(\d+) (\d+)/g,(_,x,y)=>survey(...graph(+x,+y)).map(v=>v.toFixed(3)).join(' '));
const front=graph(692,923)[1];
const greenShape=trace('M692 921 Q604 925 508 917 Q447 913 429 883 Q403 833 389 767 Q369 679 373 590 Q374 499 372 430 Q360 343 367 289 Q380 217 443 183 Q482 161 509 169 Q592 167 668 174 Q720 182 770 177 Q843 171 882 211 Q907 233 914 292 Q915 350 945 390 Q973 433 986 495 Q1002 553 982 590 Q945 670 911 720 Q883 760 871 816 Q857 875 825 897 Q784 922 692 921 Z');
const collar=trace('M693 944 Q595 949 504 939 Q433 936 411 898 Q384 843 369 774 Q348 684 352 591 Q353 498 351 431 Q339 343 347 284 Q360 204 431 164 Q477 140 508 149 Q598 147 672 153 Q721 161 770 156 Q851 148 897 194 Q927 220 935 290 Q937 341 963 380 Q995 427 1007 491 Q1024 555 1002 599 Q965 680 930 732 Q904 770 893 823 Q875 897 838 916 Q789 944 693 944 Z');
const approachSand='M1645 357Q1652 348 1668 345Q1684 335 1694 342Q1705 348 1701 360Q1697 369 1681 374Q1663 383 1652 381Q1639 376 1645 357Z';
const rightSand=trace('M943 339 Q949 313 990 298 Q1021 285 1044 334 Q1072 380 1082 421 Q1094 450 1123 473 Q1150 488 1147 538 Q1143 604 1125 656 Q1112 697 1100 721 Q1097 737 1111 762 Q1132 803 1138 851 Q1148 898 1118 917 Q1077 949 998 945 Q934 942 908 927 Q882 905 887 854 Q888 834 916 822 Q944 806 961 759 Q987 704 998 652 Q1014 589 1008 531 Q1004 456 978 411 Q953 368 943 339 Z');
const outline=geometryPath(greenShape);
const relative=(x,z)=>{
    const dx=(x-pin[0])/yardsToPlan,dz=(z-pin[1])/yardsToPlan;
    return {across:-fz*dx+fx*dz,forward:fx*dx+fz*dz};
};

// Fitted rise vectors reproduce the printed arrows, with narrower edge samples.
const breaks=[
    [-7.52826, 12.50665, 2.25000, 0.00782, -0.00373],
    [-2.92435, 12.02394, 2.25000, 0.00608, 0.00576],
    [1.75913, 10.79521, 2.25000, 0.02988, -0.01522],
    [-8.86130, 9.61037, 2.25000, -0.00398, 0.00221],
    [-3.65913, 8.07447, 2.25000, -0.00279, 0.00159],
    [6.08435, 8.51330, 2.25000, 0.01205, 0.00496],
    [-8.94826, 5.22207, 2.25000, -0.00698, 0.00021],
    [2.05435, 5.48537, 2.25000, -0.00719, 0.00161],
    [-3.53087, 3.46676, 2.25000, 0.00234, -0.01705],
    [7.51261, 3.46676, 2.25000, 0.00017, 0.00694],
    [-8.82217, 0.39495, 2.25000, 0.00068, 0.00420],
    [-3.67000, -1.79920, 2.25000, -0.00376, -0.00707],
    [1.65609, 0.39495, 2.25000, -0.00004, 0.00143],
    [8.20130, -1.62367, 2.25000, -0.00005, 0.01255],
    [-9.13174, -4.51995, 2.25000, 0.00984, 0.00473],
    [-4.06870, -6.93351, 2.25000, 0.01406, -0.00355],
    [1.68913, -5.04654, 2.25000, 0.00572, 0.01176],
    [6.80348, -6.67021, 2.25000, 0.00363, 0.00508],
    [-8.61739, -9.65426, 2.25000, 0.01055, -0.00992],
    [-3.68043, -11.62899, 2.25000, 0.00248, 0.00470],
    [2.63565, -10.44415, 2.25000, -0.00632, 0.01511],
    [-8.88348, -14.56915, 1.65000, -0.00114, 0.03656],
    [-0.06087, -14.92021, 1.65000, -0.00740, 0.02991],
    [6.80696, -10.70745, 1.65000, -0.03226, 0.01333],
    [5.47739, 13.07713, 1.65000, 0.02719, 0.04100],
    [-10.03913, 13.60372, 1.65000, 0.01381, 0.01911]
];
function contour(across,forward){
    let h=.016*forward+.009*across;
    for(const [x,z,r,gx,gz] of breaks){
        const dx=across-x,dz=forward-z;
        h+=(gx*dx+gz*dz)*Math.exp(-(dx*dx+dz*dz)/(2*r*r));
    }
    return h;
}
const centerHeight=contour(0,0);
function greenGrade(x,z,across,forward){
    if(Math.abs(across)>39||Math.abs(forward)>42)return 0;
    const grade=(contour(across,forward)-centerHeight)*.9144;
    if(containsPoint(outline,x,z))return grade;
    let nearest=Infinity;
    for(const ring of outline)for(let i=1;i<ring.length;i++){
        const [ax,az]=ring[i-1],sx=ring[i][0]-ax,sz=ring[i][1]-az;
        const length=sx*sx+sz*sz;
        const t=length?clamp(((x-ax)*sx+(z-az)*sz)/length,0,1):0;
        nearest=Math.min(nearest,Math.hypot(x-ax-t*sx,z-az-t*sz));
    }
    const distance=nearest*k;
    // Fade into each recovery slope across the approach and keep height continuous.
    const leftShelf=(1-ease((across+7)/4))*ease((forward-front-1)/4);
    const frontRight=ease((across+.8)/3.5)*(1-ease((forward-front-1)/4));
    const shelfDrop=.10*ease((distance-.4572)/2.7);
    const runOffDrop=.11*ease(distance/2.6);
    const runoff=grade-shelfDrop*leftShelf-runOffDrop*frontRight;
    const taper=5+2*leftShelf+2.6*frontRight;
    const original=runoff*(1-ease(distance/taper));
    // Start the descent short of the old dip, then join the existing false
    // front. No height or gradient changes inside the putting surface.
    const descent=(contour(across,front)-centerHeight)*.9144;
    const runUp=descent*ease((forward+38)/(front+38));
    const channel=(1-ease((Math.abs(across)-4.0)/7.6))*ease(distance/1.3);
    const frontBlend=1-ease((forward-front+.25)/2.0);
    return mix(original,runUp,channel*frontBlend);
}

// Short separate rolls follow the A/B bands and the diagonal upper
// hatches. The two shoulders at the run-up leave the middle open.
const fairwayHatches=createTerrainRidges(k,[
    [656,303,-.68,10,5.2,.15], [767,319,1.25,8.2,4.2,.14],
    [917,310,.21,13,5.0,.21], [1090,342,1.24,9.5,4.8,.16],
    [1216,344,-.73,12,5.2,.20], [1370,364,-.78,11.2,4.7,.18],
    [1506,337,1.07,9.3,4.4,.19], [1586,315,.43,9.2,4.5,.16],
    [...survey(-8.3,-38),.22,9.1,4.7,.12],
    [...survey(9.0,-28),-.67,6.5,3.5,.105]
]);
const bunkerBanks=[approachSand,rightSand].map((shape,i)=>{
    const [ring]=geometryPath(shape),last=ring.at(-1),prev=ring.at(-2);
    const edge=sampleGeometryPath(last[0]===prev[0]&&last[1]===prev[1]?ring.slice(0,-1):ring,i?135:88);
    const end=edge.length-1;
    const winding=Math.sign(edge.slice(1).reduce((sum,p,j)=>sum+edge[j].x*p.z-p.x*edge[j].z,0));
    edge.forEach((p,j)=>{
        const a=edge[(j+end-1)%end],b=edge[(j+1)%end],dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz)||1;
        p.nx=winding*dz/length;
        p.nz=-winding*dx/length;
    });
    return {ring,edge,width:i?1.55:2.5,height:i?.22:.29,crest:i?.26:.36};
});
function nearestRim(edge,x,z){
    let best=Infinity,rim;
    for(let i=1;i<edge.length;i++){
        const a=edge[i-1],b=edge[i],dx=b.x-a.x,dz=b.z-a.z;
        const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);
        const px=a.x+t*dx,pz=a.z+t*dz,d2=(x-px)**2+(z-pz)**2;
        if(d2<best){best=d2;rim={x:px,z:pz,nx:mix(a.nx,b.nx,t),nz:mix(a.nz,b.nz,t)};}
    }
    return {...rim,distance:Math.sqrt(best)*k};
}
function elevation(x,z){
    const {across,forward}=relative(x,z);
    const base=greenGrade(x,z,across,forward);
    if(forward>20||x<530||(forward>-31&&containsPoint(outline,x,z)))return base;
    // Do not put a hatch across the central route onto the false front.
    const open=1-ease((forward+42)/17)*(1-ease((Math.abs(across)-3.5)/5.5));
    let turf=fairwayHatches(x,z)*open,lip=0;
    for(const {ring,edge,width,height,crest} of bunkerBanks){
        const margin=width/k;
        if(x<ring.minX-margin||x>ring.maxX+margin||z<ring.minZ-margin||z>ring.maxZ+margin)continue;
        const rim=nearestRim(edge,x,z),inside=containsPoint([ring],x,z);
        if(inside)turf*=1-ease(rim.distance/1.45);
        const gx=pin[0]-rim.x,gz=pin[1]-rim.z;
        const facing=ease(((gx*rim.nx+gz*rim.nz)/(Math.hypot(gx,gz)||1)-.30)/.59);
        const d=inside?-rim.distance:rim.distance;
        const cap=ease((d+1.02)/(1.02+crest))*(1-ease((d-crest)/(width-crest)));
        lip=Math.max(lip,height*facing*cap);
    }
    // Fade the grass cap through the trace of the collar before the putting
    // surface. The right-hand sand uses the original depth and footprints.
    const clearance=forward>-32?ease(nearestRim(greenRim,x,z).distance/.54):1;
    return base+clearance*(turf+lip);
}
const greenRim=sampleGeometryPath(outline[0],145);

export const hole8={
    id:'springhaven-8',number:8,bearing:177,name:'The Springhaven Club - Hole 8',
    title:'Between the fairways',par:5,
    description:'Keep the drive between the left trees and the Church Pews. The approach bends left toward a green that falls to the front left, with the barranca beyond the left bunker.',
    about:'The shared Church Pews and barranca are playable. The fairway rolls, bunker edges and 33-yard green follow the aerial and yardage book. The existing Par 5 is retained pending confirmation of the book’s Par 4 label.',
    plan:{width:2048,height:643,metresPerUnit:k},
    bounds:{minX:0,maxX:2048*k,minZ:0,maxZ:643*k},
    airClearance:20,renderStep:.8,pathWidth:1.8,
    tees:[
        tee('1896','1896 (Black)',550,82,201),
        tee('rawlins','Rawlins (Blue)',536,127,201),
        tee('butler','Butler (Silver)',498,249,226),
        tee('dixon','Dixon (White)',491,271,230)
    ],
    pins:[{id:'center',name:'Center',...point(...pin)}],
    aimPoints:[point(945,333),point(1535,339)],
    flyoverPoints:[[575,292],[980,344],[1345,361],[1580,321],[1730,277]].map(([x,z])=>point(x,z)),
    greenAnchor:point(...pin),
    survey:{depthYards:33,actualFront:point(...survey(0,front)),
        carryPoints:[point(955,390),point(1115,408)],
        teeReferences:[[82,201],[141,201],[246,226],[285,230]].map(([x,z])=>point(x,z)),
        carryYards:[[550,278,328],[536,260,310],[498,225,274],[491,215,264]]},
    mainFairway,
    shapes:{
        tee:'M53 205Q50 186 69 180Q93 175 118 181Q139 185 146 201Q152 216 132 224Q97 230 69 223Q57 220 53 205Z M226 208L290 214L288 250L222 244Z',
        fairway:[
            mainFairway,
            // Visible stretches of Hole 2 above and Hole 1 below the playing corridor.
            'M437 0L1605 0Q1652 29 1694 58Q1722 86 1719 124Q1720 164 1708 190Q1660 205 1591 207Q1501 202 1450 192Q1384 190 1312 180Q1224 168 1147 163Q1044 157 944 141Q821 117 709 119Q625 118 553 98Q477 83 437 0Z',
            'M162 377Q292 367 405 423Q570 491 702 524Q836 558 956 589Q1030 610 1127 643L697 643Q555 599 446 567Q325 528 232 475Q173 437 162 377Z'
        ].join(' '),
        surround:collar,
        green:greenShape,
        sand:[
            approachSand,
            // The left bunker and island are supplied by Hole 2 in the connected course.
            rightSand
        ].join(' ')
    },
    // Use the established Hole 1 relief and Hole 2 recovery model at their aerial positions in this view.
    pews:{...hole1.pews,x:818,z:450,spacing:21,length:68,width:7},
    landforms:[{...barranca,
        shape:'M1739 23Q1748 6 1756 24Q1768 46 1765 77Q1764 102 1770 132L1780 184Q1788 218 1767 227Q1748 234 1741 211Q1732 184 1726 153Q1719 133 1720 112Q1705 95 1713 72Q1722 53 1739 23Z'
    }],
    paths:[
        'M70 0Q51 33 51 62L34 203Q29 245 79 248Q135 248 179 249Q233 257 284 283Q392 318 508 358Q666 407 837 418Q986 427 1142 445Q1363 464 1463 442Q1577 416 1652 380Q1719 349 1800 343Q1899 337 1939 344',
        'M180 249Q226 275 256 324Q279 364 343 371Q494 405 625 445Q807 513 1008 557Q1073 568 1142 554Q1264 557 1388 591Q1481 591 1493 615',
        'M895 0Q977 31 1079 43Q1287 66 1483 69Q1607 81 1698 63Q1728 45 1743 0',
        'M1750 643Q1783 570 1815 510Q1833 442 1880 390Q1918 349 1948 309Q1983 257 2001 260Q2028 262 2004 283Q1987 299 1968 289'
    ],
    scenery:{trees:[
        [454,133,13],[743,169,12],[918,259,7],[985,198,15],
        [1136,244,12],[1250,216,9],[1271,289,13],[1442,276,12],[1508,219,11],[1510,270,10],
        [389,361,11],[505,391,9],[529,417,8],[579,404,10],[724,432,11],
        [994,518,10],[1032,486,10],[1134,423,13],[1120,465,11],[1132,522,12],
        [1189,475,9],[1238,484,10],[1302,467,9],[1348,474,14],[1385,438,12],
        [1449,452,10],[1585,402,12],[1715,389,10],[1964,222,9],
        [1070,21,10],[1225,49,12],[1345,62,10],[1468,68,11],[1582,69,12],[1670,54,13]
    ].map(([x,z,height])=>({...point(x,z),height}))},
    terrain:{baseRipple:0,rippleLength:82,bunkerDepth:.72,bunkerBlend:1.8,elevation},
    green:{front:survey(0,front)[0],depth:33*yardsToPlan,center:pin,blend:[120,100],backToFrontRise:0},
    provisional:['Par designation','Elevation datum for printed offsets','Bunker-floor depths'],
    sources:['Supplied Springhaven Hole 8 yardage-book pages','Supplied Hole 8 aerial','Prior greenside playtests']
};
