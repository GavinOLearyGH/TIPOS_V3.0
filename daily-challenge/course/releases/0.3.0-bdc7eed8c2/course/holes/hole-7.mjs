import {geometryPath,containsPoint,sampleGeometryPath} from '../../core/geometry.mjs';
import {clamp,ease,mix} from '../../core/physics.mjs';
import {createTerrainRidges} from '../terrain-profile.mjs';

// Existing aerial frame registered to the Hole 7 yardage book.
const pin=[1807,222];
const k=448*.9144/(pin[0]-78);
const point=(x,z)=>({x:x*k,z:z*k});
const tee=(id,name,yards,x,z)=>({id,name,yards,...point(x,z)});
const boundary='M0 505Q265 502 442 481Q587 451 677 445L922 435Q1050 421 1120 415L1260 414Q1371 401 1459 401Q1531 387 1593 394Q1610 391 1659 378Q1713 364 1777 362Q1844 365 1887 339Q1923 297 1926 239Q1931 160 1968 109L1995 0';

const yardsToPlan=.9144/k;
// The book crosshair is the origin. Rectify the grid against the 33-yard depth.
const onGraph=(x,y)=>[(x-611-(y-577)*.026)*5/103,(577-y)*33/680];
const survey=(across,forward)=>[pin[0]+forward*yardsToPlan,pin[1]+across*yardsToPlan];
const trace=path=>path.replace(/(\d+) (\d+)/g,(_,x,y)=>survey(...onGraph(+x,+y)).map(v=>v.toFixed(3)).join(' '));
const front=onGraph(620,923)[1];
const green=trace('M538 924 Q491 923 447 894 Q398 862 380 814 Q363 781 369 714 Q371 664 370 605 Q367 552 383 495 Q405 414 451 353 Q485 301 538 276 Q593 249 658 243 Q720 241 777 269 Q834 296 856 363 Q880 419 853 467 Q835 493 817 510 Q779 541 756 582 Q710 653 697 711 Q692 742 687 777 Q674 841 645 882 Q613 927 538 924 Z');
const surround=trace('M533 946 Q484 945 435 911 Q379 875 357 819 Q342 785 349 711 Q350 659 349 604 Q345 549 363 489 Q385 411 435 343 Q473 286 526 259 Q582 232 657 230 Q725 226 786 257 Q846 286 872 358 Q897 420 866 477 Q850 507 828 522 Q791 555 768 593 Q723 665 712 719 Q706 751 702 783 Q690 850 658 895 Q624 949 533 946 Z');
const greenOutline=geometryPath(green);
const leftEdge=geometryPath(trace('M538 924 Q491 923 447 894 Q398 862 380 814 Q363 781 369 714 Q371 664 370 605 Q367 552 383 495 Q405 414 451 353 Q485 301 538 276 Q593 249 658 243'))[0];

// Fitted rise vectors reproduce the interior downhill arrows on the green chart.
const breaks=[
    [2.95204, 12.71471, 0.02387, -0.00108],
    [0.59602, 9.85147, 0.01852, 0.01879],
    [-4.11592, 7.86176, 0.00706, 0.04567],
    [7.99738, 10.72500, 0.00374, -0.01498],
    [5.65146, 8.25000, 0.01241, -0.02650],
    [9.10117, 6.50294, 0.01494, -0.02447],
    [0.42000, 4.95000, 0.00751, 0.00739],
    [-3.95087, 3.00882, -0.00830, 0.05339],
    [5.37835, 3.34853, 0.00837, -0.02740],
    [0.91350, -0.33971, 0.00368, 0.01143],
    [-3.93398, -1.94118, 0.00819, 0.03824],
    [-7.89320, -4.85294, -0.01240, 0.00410],
    [0.49602, -5.19265, 0.01811, 0.00328],
    [-3.58233, -7.08529, -0.00846, 0.05245],
    [0.62010, -9.75441, -0.01342, 0.00627],
    [-8.32078, -10.09412, 0.00875, 0.00252],
    [-3.41981, -12.03529, -0.00428, 0.02513]
];
// The left-shoulder hatches give grade but no arrow. Keep the local fall
// of the existing contour and raise the grade in the two marked areas.
const shoulderBreaks=[
    [-8.29414, 4.93878, -0.01973, 0.02392],
    [-9.15104, -0.40408, -0.01662, 0.01272],
];
function contour(across,forward){
    let elevation=.014*forward-.012*across;
    for(const [x,z,gx,gz] of breaks){
        const dx=across-x,dz=forward-z;
        elevation+=(gx*dx+gz*dz)*Math.exp(-(dx*dx+dz*dz)/(2*2.55**2));
    }
    for(const [x,z,gx,gz] of shoulderBreaks){
        const dx=across-x,dz=forward-z;
        elevation+=(gx*dx+gz*dz)*Math.exp(-(dx*dx+dz*dz)/(2*1.55**2));
    }
    return elevation;
}
const centerContour=contour(0,0);
function approachGrade(x,z){
    const crossSlope=-(z-250)*k*.026*ease((x-500)/240);
    return crossSlope+.28*ease((x-1685)/85)*ease((z-157)/45)*(1-ease((z-295)/48));
}
function puttingGrade(x,z){
    return .38+(contour((z-pin[1])/yardsToPlan,(x-pin[0])/yardsToPlan)-centerContour)*.9144;
}
function edgeDistance(x,z){
    if(containsPoint(greenOutline,x,z))return 0;
    let closest=Infinity;
    for(const ring of greenOutline)for(let i=1;i<ring.length;i++){
        const [a,b]=ring[i-1],dx=ring[i][0]-a,dz=ring[i][1]-b;
        const length=dx*dx+dz*dz;
        const t=length?clamp(((x-a)*dx+(z-b)*dz)/length,0,1):0;
        closest=Math.min(closest,Math.hypot(x-a-t*dx,z-b-t*dz));
    }
    return closest*k;
}
function greenComplexGrade(x,z){
    const grade=approachGrade(x,z);
    if(Math.abs(x-pin[0])>180||Math.abs(z-pin[1])>160)return grade;
    for(let i=1;i<leftEdge.length;i++){
        const [ax,az]=leftEdge[i-1],[bx,bz]=leftEdge[i];
        if(x<ax||x>bx||bx===ax)continue;
        const edge=mix(az,bz,(x-ax)/(bx-ax));
        if(z>=edge)break;
        const outward=(edge-z)*k, edgeHeight=puttingGrade(x,edge);
        const width=mix(6,3.5,ease((x-1742)/40));
        const bank=edgeHeight-2*.3048*ease(outward/width);
        const ends=ease((x-leftEdge[0][0])/13)*ease((leftEdge.at(-1)[0]-x)/16);
        const normal=mix(grade,puttingGrade(x,z),1-ease(edgeDistance(x,z)/5));
        return mix(normal,bank,ends*(1-ease((outward-width-4)/10)));
    }
    return mix(grade,puttingGrade(x,z),1-ease(edgeDistance(x,z)/5));
}

// Along the approach the left collection shelf joins the fairway over
// roughly 20 yards. Across the green edge, keep the steeper bank into it.
const leftTaperStart=1675,leftTaperMin=82,leftTaperMax=201;
const leftTaperProfiles=Array.from({length:leftTaperMax-leftTaperMin+1},(_,i)=>{
    const z=leftTaperMin+i,start=leftTaperStart;
    const end=1756+4*ease((z-162)/19);
    const grade=(x)=>(greenComplexGrade(x+.5,z)-greenComplexGrade(x-.5,z));
    return [end,greenComplexGrade(start,z),greenComplexGrade(end,z),grade(start),grade(end)];
});
function leftTaperProfile(z){
    const index=clamp(z,leftTaperMin,leftTaperMax-.001)-leftTaperMin,i=Math.floor(index);
    return leftTaperProfiles[i].map((a,j)=>mix(a,leftTaperProfiles[i+1][j],index-i));
}
function complexGrade(x,z){
    const original=greenComplexGrade(x,z);
    if(x<=leftTaperStart||x>=1760||z<=leftTaperMin||z>=leftTaperMax)return original;
    const [end,high,low,fromGrade,toGrade]=leftTaperProfile(z);
    if(x>=end)return original;
    const distance=edgeDistance(x,z);
    if(!distance)return original;
    const t=(x-leftTaperStart)/(end-leftTaperStart);
    // Fan the entrance out on the fairway, then converge to the actual
    // shelf section. This avoids dragging its steep side wall back up the hole.
    const span=19*(1-ease((t-.54)/.46));
    const left=leftTaperProfile(z-span),right=leftTaperProfile(z+span);
    const finish=(2*low+left[2]+right[2])/4;
    const finishGrade=(2*toGrade+left[4]+right[4])/4;
    const profile=mix(high,finish,ease(t))+
        (end-leftTaperStart)*t*(1-t)*((1-t)*fromGrade-t*finishGrade);
    const side=ease((z-leftTaperMin)/46)*(1-ease((z-170)/(leftTaperMax-170)));
    return mix(original,profile,side*ease(distance/2.15));
}

const sand=[
    'M1048 349Q1049 334 1067 327Q1090 322 1103 308Q1125 294 1138 306Q1146 316 1134 330Q1121 341 1128 356Q1121 371 1101 365Q1080 359 1069 373Q1057 382 1051 366Z',
    // Keep the aerial outlines and the grass rib between the greenside pair.
    'M1714 293Q1717 276 1724 257Q1728 247 1740 244Q1758 238 1780 250Q1778 262 1765 277Q1752 287 1744 303Q1732 320 1721 312Q1713 307 1714 293Z',
    'M1748 310Q1757 295 1776 275Q1785 266 1794 254Q1808 261 1814 270Q1817 281 1806 288Q1792 296 1788 305Q1779 321 1762 319L1748 317Z'
];

// The yardage-book bands mark separate rolls, not a taller continuous ridge.
const fairwayHatches=createTerrainRidges(k,[
    [960,270,-.62,7.4,4.1,.075], // lower fairway before the A–B bunker
    [1018,278,.05,10.1,4.3,.105], // along the 185-yard band
    [1108,272,-.68,6.2,3.5,.14], // 161 band feeding the bunker
    [1392,251,1.05,8.0,4.0,.145], // 90-yard diagonal
    [1512,273,.83,6.0,3.5,.12], // between 45 and 70
    [1655,264,-.61,5.4,3.1,.13] // 21–22 on the right of the run-up
]);
const surroundHatches=createTerrainRidges(k,[
    [1880,223,1.35,7.1,3.0,.10], // blend the rear shoulder out into rough
    [1847,284,-.75,5.8,3.3,.10] // right shoulder above the greenside pair
]);
const bunkerBanks=sand.map((shape,i)=>{
    const [ring]=geometryPath(shape),last=ring.at(-1),prev=ring.at(-2);
    const outline=last[0]===prev[0]&&last[1]===prev[1]?ring.slice(0,-1):ring;
    const edge=sampleGeometryPath(outline,100),n=edge.length-1;
    const winding=Math.sign(edge.slice(1).reduce((sum,p,j)=>sum+edge[j].x*p.z-p.x*edge[j].z,0));
    for(let j=0;j<edge.length;j++){
        const a=edge[(j+n-1)%n],b=edge[(j+1)%n];
        const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz)||1;
        edge[j].nx=winding*dz/length;
        edge[j].nz=-winding*dx/length;
    }
    return {ring,edge,depth:[.80,1.05,1.09][i],height:[.31,.22,.24][i],width:[2.9,1.85,1.70][i]};
});
function bankRim(edge,x,z){
    let best=Infinity,result=null;
    for(let i=1;i<edge.length;i++){
        const a=edge[i-1],b=edge[i],dx=b.x-a.x,dz=b.z-a.z;
        const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);
        const px=a.x+t*dx,pz=a.z+t*dz,d2=(x-px)**2+(z-pz)**2;
        if(d2<best){
            best=d2;
            result={x:px,z:pz,nx:mix(a.nx,b.nx,t),nz:mix(a.nz,b.nz,t)};
        }
    }
    return {...result,distance:Math.sqrt(best)*k};
}
const inBunkerBounds=(ring,x,z,margin=0)=>
    x>=ring.minX-margin&&x<=ring.maxX+margin&&z>=ring.minZ-margin&&z<=ring.maxZ+margin;
function hatchGrade(x,z){
    if(x<855||x>1940||z<125||z>410)return 0;
    const nearGreen=x>=1690;
    const clearance=nearGreen?ease(edgeDistance(x,z)/1.1):1;
    if(!clearance)return 0;
    // No change on the left collection shelf or through the open middle
    // of the run-up. Outside that route, follow the two right-side shoulders.
    const openRun=1-ease((x-1550)/80)*(1-ease((z-234)/20));
    const onRight=ease((z-208)/14);
    let texture=fairwayHatches(x,z)*openRun+surroundHatches(x,z)*onRight,lip=0;
    for(const {ring,edge,height,width} of bunkerBanks){
        if(!inBunkerBounds(ring,x,z,width/k))continue;
        const rim=bankRim(edge,x,z),inside=containsPoint([ring],x,z);
        if(inside)texture*=1-ease(rim.distance/1.4);
        if(rim.distance>=width)continue;
        const toGreenX=pin[0]-rim.x,toGreenZ=pin[1]-rim.z;
        const facing=ease(((toGreenX*rim.nx+toGreenZ*rim.nz)/(Math.hypot(toGreenX,toGreenZ)||1)-.32)/.63);
        const d=inside?-rim.distance:rim.distance,crest=width>2?.41:.25;
        const wrap=ease((d+1.08)/(1.08+crest))*(1-ease((d-crest)/(width-crest)));
        // Max keeps the narrow grass rib between the sand bowls from
        // stacking the heights of both bunker lips.
        lip=Math.max(lip,height*facing*wrap);
    }
    return clearance*(texture+lip);
}
function bunkerDepthAt(x,z){
    return bunkerBanks.find(({ring})=>inBunkerBounds(ring,x,z)&&containsPoint([ring],x,z))?.depth??.8;
}

export const hole7={
    id:'springhaven-7',number:7,name:'The Springhaven Club - Hole 7',
    title:'The rightward slope',par:4,
    description:'Favor the left half of the fairway. The ground feeds right toward sand and out of bounds, which also wraps behind the green.',
    about:'The tee pads, fairway and bunkers follow the supplied aerial and yardage book. The 33-yard green uses the book’s measured breaks. The two right greenside bunkers sit deeper than the fairway bunker.',
    plan:{width:2048,height:517,metresPerUnit:k},
    bounds:{minX:0,maxX:2048*k,minZ:0,maxZ:517*k},
    airClearance:20,renderStep:.75,pathWidth:1.8,
    tees:[
        tee('1896','1896 (Black)',448,78,220),
        tee('rawlins','Rawlins (Blue)',431,150,220),
        tee('butler','Butler (Silver)',370,378,343),
        tee('dixon','Dixon (White)',334,518,250)
    ],
    pins:[{id:'center',name:'Center',...point(...pin)}],
    aimPoints:[point(1140,248)],
    flyoverPoints:[[750,278],[1050,251],[1410,244],[1685,222]].map(([x,z])=>point(x,z)),
    survey:{depthYards:33,actualFront:point(...survey(0,front)),
        carryPoints:[point(1053,349),point(1137,306)],blueFrontEdge:point(204,220),
        carryYards:[[448,253,275],[431,222,244],[370,180,203],[334,142,164]]},
    shapes:{
        tee:'M72 207L207 205L210 234L73 233Z M341 332L409 323L415 353L341 358Z M497 234L538 236L539 268L494 267Z',
        fairway:'M635 308L636 271Q647 247 672 232Q697 216 740 213Q805 203 898 203Q1040 201 1152 204Q1252 209 1350 206Q1450 199 1502 195Q1551 203 1617 196Q1665 200 1691 188Q1716 161 1738 145Q1762 130 1788 125Q1815 122 1837 144Q1848 168 1853 195Q1868 210 1869 233Q1858 248 1843 256Q1815 269 1791 248Q1756 230 1737 241Q1724 244 1717 264Q1715 277 1692 277L1607 277Q1571 271 1533 288Q1503 300 1474 304Q1408 309 1350 309Q1298 315 1282 318Q1250 322 1225 320L1140 321Q1128 307 1110 300Q1092 297 1079 311Q1066 324 1040 327Q1026 325 1005 341Q991 349 955 350Q891 358 852 362Q811 363 758 357Q709 352 670 342Q636 332 635 308Z',
        surround,
        green,
        sand:sand.join(' '),
        outOfBounds:boundary+' L2048 0L2048 517L0 517Z'
    },
    paths:[
        'M1961 102Q1897 104 1842 96Q1793 79 1760 109Q1723 150 1653 171Q1614 183 1536 182L1325 184Q1200 196 1090 181Q977 168 866 177Q794 197 708 201Q641 200 598 252Q546 300 497 350Q453 400 408 399Q379 400 340 429Q242 481 149 484Q84 502 0 488',
        'M0 199Q18 148 70 144Q187 119 292 115Q455 112 553 97Q726 100 830 82Q902 74 1028 94Q1137 115 1234 111Q1350 101 1410 80Q1497 82 1576 70Q1645 69 1702 29Q1732 8 1770 0'
    ],
    boundaryStakes:sampleGeometryPath(geometryPath(boundary)[0],39).map(({x,z})=>point(x,z)),
    scenery:{trees:[
        [65,160,12,'maple'],[237,164,12,'oak',1.15],[346,130,9,'tuliptree',1.22],[420,127,8,'dogwood',.70],[553,127,11,'tuliptree',1.13],[600,178,9,'maple'],
        [772,114,11,'oak'],[1024,104,11,'maple'],[1132,144,10,'tuliptree'],[1247,146,12,'oak'],[1386,146,10,'maple'],[1463,147,11,'maple'],[1576,135,9,'dogwood'],
        [254,295,14,'oak',1.16],[1285,392,11,'maple'],[1338,364,10,'maple'],[1415,376,10,'pine'],[1465,373,10,'maple'],[1577,368,13,'tuliptree'],[1688,402,12,'sycamore'],[1790,400,12,'oak']
    ].map(([x,z,height,profile,visualScale],i)=>({...point(x,z),height,profile,
        visualScale:visualScale??[.88,.95,1,1.06,1.11][i%5],tint:[1,.93,1.08,.96,1.04][i%5]}))},
    // Sparse background groups outside the property, along the right skyline
    // and behind the green. They are scenery, outside the playing area.
    backdropTrees:[
        [430,764,14,'oak'],[462,782,18,'tuliptree'],[492,800,11,'maple'],
        [635,735,15,'oak'],[672,754,11,'maple'],[705,767,17,'tuliptree'],
        [877,724,15,'pine'],[913,745,12,'maple'],[940,728,14,'oak'],
        [1500,570,14,'tuliptree'],[1535,579,10,'maple'],[1615,556,15,'oak'],[1640,600,12,'pine'],
        [1720,513,11,'maple'],[1752,552,17,'tuliptree'],[1785,530,13,'oak'],
        [1820,462,12,'maple'],[1842,439,14,'oak'],[1866,477,10,'pine'],
        [1944,389,14,'oak'],[1969,423,11,'maple'],[2005,325,17,'tuliptree'],
        [2031,349,13,'maple'],[2055,313,12,'pine']
    ].map(([x,z,height,profile])=>({...point(x,z),height,profile,backdrop:true})),
    terrain:{baseRipple:.045,rippleLength:75,bunkerDepth:.80,bunkerDepthAt,bunkerBlend:1.7,
        elevation:(x,z)=>complexGrade(x,z)+hatchGrade(x,z)},
    green:{front:survey(0,front)[0],depth:33*yardsToPlan,center:pin,blend:[110,100],backToFrontRise:0},
    provisional:['Rear tee elevation datum (+2)','Bunker depths and boundary stake locations'],
    sources:['Supplied Springhaven Hole 7 yardage-book pages','Supplied Hole 7 aerial','Prior left runoff playtests']
};
