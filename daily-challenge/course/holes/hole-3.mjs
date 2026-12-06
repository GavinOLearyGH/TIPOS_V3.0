import {clamp,ease,mix} from '../../core/physics.mjs';
import {geometryPath,containsPoint,sampleGeometryPath} from '../../core/geometry.mjs';
import {createPuttingContours} from '../terrain-profile.mjs';

// Preserve the registered aerial axis. The book measures from the green crosshair.
const pin=[1790,563],back=[250,612];
const axisLength=Math.hypot(pin[0]-back[0],pin[1]-back[1]);
const k=193*.9144/axisLength, yardsToPlan=.9144/k;
const fx=(pin[0]-back[0])/axisLength, fz=(pin[1]-back[1])/axisLength;
const point=(x,z)=>({x:x*k,z:z*k});
const survey=(across,forward)=>[
    pin[0]+yardsToPlan*(forward*fx-across*fz),
    pin[1]+yardsToPlan*(forward*fz+across*fx)
];
const onGraph=(x,y)=>[(x-(533+(y-761)*.017))/22.6,(761-y)*28/637];
const trace=path=>path.replace(/(\d+) (\d+)/g,(_,x,y)=>survey(...onGraph(+x,+y)).map(v=>v.toFixed(3)).join(' '));
const front=onGraph(538,1078)[1];
const tee=(id,name,yards)=>({id,name,yards,...point(...survey(0,-yards))});
function pad(frontDistance,backDistance,halfWidth){
    return [[-halfWidth,frontDistance],[halfWidth,frontDistance],[halfWidth,backDistance],[-halfWidth,backDistance]]
        .map(([across,distance],i)=>(i?'L':'M')+survey(across,front-distance).join(' ')).join(' ')+' Z';
}

const green=trace('M538 1078 Q478 1075 439 1070 Q420 1067 427 1046 Q437 1021 405 971 Q382 928 351 917 Q326 913 316 877 Q288 795 284 710 Q275 647 299 561 Q315 490 376 454 Q420 430 527 440 Q648 433 729 457 Q800 479 804 538 Q808 621 758 682 Q741 700 738 745 Q736 804 710 832 Q683 858 663 940 Q646 978 674 1007 Q709 1045 695 1057 Q663 1081 538 1078 Z');
const collar=trace('M539 1090 Q434 1089 420 1081 Q403 1070 415 1042 Q426 1021 393 974 Q369 932 334 924 Q310 915 301 873 Q273 792 270 702 Q266 632 286 555 Q302 482 371 443 Q417 417 527 427 Q650 422 735 445 Q815 471 817 537 Q821 631 768 691 Q752 709 751 749 Q748 811 721 841 Q695 868 675 944 Q661 976 685 1001 Q724 1046 708 1064 Q675 1093 539 1090 Z');
const frontLeft=trace('M115 822 Q141 740 183 715 Q254 678 265 730 Q275 767 258 813 Q282 820 269 850 Q281 868 278 893 Q248 918 254 963 Q254 996 326 977 Q367 960 394 1012 Q402 1027 392 1049 Q414 1126 386 1158 Q356 1192 271 1174 Q189 1165 193 1119 Q189 1080 199 1055 Q205 1031 166 1005 Q115 965 108 912 Q100 878 115 822 Z');
const backLeft=trace('M79 502 Q102 425 157 369 Q216 309 264 296 Q305 284 357 306 Q411 321 419 365 Q426 404 390 414 Q347 427 312 436 Q292 440 301 467 Q312 485 289 510 Q274 527 279 555 Q287 592 232 606 Q180 620 127 592 Q58 566 71 525 Z');
// The outer arm follows the full-hole overview where the detail crop ends.
const rightSand=trace('M847 668 Q843 610 888 579 Q931 546 979 578 Q1006 594 1022 634 Q1051 683 1097 737 Q1125 767 1161 744 Q1205 716 1239 768 Q1281 803 1320 861 Q1344 909 1375 966 Q1400 1001 1353 1016 Q1310 1035 1271 997 Q1228 946 1165 922 Q1110 890 1075 906 Q1059 912 1060 969 Q1056 1094 994 1141 Q918 1210 867 1174 Q805 1126 756 1054 Q714 1000 713 954 Q708 911 752 901 Q795 887 813 874 Q772 841 760 804 Q748 755 781 724 Q845 694 847 668 Z');
const approach=trace('M428 1056 Q534 1084 690 1056 Q749 1105 789 1184 Q831 1274 802 1361 Q782 1457 672 1518 Q555 1584 447 1528 Q349 1487 325 1393 Q308 1286 352 1180 Q388 1090 428 1056 Z');

// Smooth gradient fit to the printed arrows. Edge-hatch bearings are inferred.
const fittedBreaks=[
    [1.28372, 10.37363, 2.15, 0.00197, -0.00555],
    [-2.88624, 7.16484, 2.15, 0.00717, 0.01063],
    [-5.96867, 5.45055, 2.15, -0.00206, 0.00608],
    [1.28496, 5.27473, 2.15, 0.0037, -0.02544],
    [6.58265, 4.57143, 2.15, 0.00993, 0.00813],
    [-3.01699, 2.10989, 2.15, 0.00472, 0.00648],
    [-6.00867, 0.52747, 2.15, -0.00241, -0.00204],
    [0.76274, 0.61538, 2.15, -0.00746, -0.04897],
    [-2.73597, -2.15385, 2.15, -0.01771, -0.03619],
    [-6.09142, -4.30769, 2.15, -0.0081, -0.03931],
    [0.81124, -4.30769, 2.15, 0.03903, -0.03005],
    [-2.96199, -7.6044, 2.15, -0.01534, 0.00378],
    [0.90549, -9.14286, 2.15, 0.00338, -0.01963],
    [-5.12845, 10.59341, 1.8, -0.02823, 0.03038],
    [7.54659, 9.18681, 1.8, 0.01743, 0.02629],
    [6.07235, -1.97802, 1.8, 0.0456, -0.00868],
    [-6.78898, -6.28571, 1.8, -0.05332, -0.0116]
];
function contour(across,forward){
    let height=.012*forward;
    for(const [x,z,width,riseAcross,riseForward] of fittedBreaks){
        const dx=across-x,dz=forward-z;
        height+=(riseAcross*dx+riseForward*dz)*Math.exp(-(dx*dx+dz*dz)/(2*width*width));
    }
    return height;
}
// Register the review photo on the crosshair and approach axis. Photo y
// increases toward the tee. For the hatched banks, only steepness is marked,
// so retain an inward fall consistent with the surrounding reads.
const revisedReads=[
    [577,564,3.4,-1,0],[580,673,1.2,-1,0],
    [684,510,4.0,-.99,.12],[403,607,4.0,.97,.24],
    [448,256,4.8,.55,.83],[716,265,3.9,-.45,.89],
    [581,360,.7,-.20,.98],[579,263,1.2,-.10,.99]
];
const correction=createPuttingContours([
    ...revisedReads.map(([x,y,degrees,downAcross,downTowardTee])=>{
        const across=(x-556-(y-474)*.015)*5/105;
        const forward=(474-y)*28/595;
        const grade=Math.tan(degrees*Math.PI/180)/Math.hypot(downAcross,downTowardTee);
        const delta=.005;
        const currentAcross=(contour(across+delta,forward)-contour(across-delta,forward))/(2*delta);
        const currentForward=(contour(across,forward+delta)-contour(across,forward-delta))/(2*delta);
        return [across,forward,-downAcross*grade-currentAcross,downTowardTee*grade-currentForward];
    }),
    // Keep the existing reads at the cups when strengthening nearby banks.
    [0,0,0,0],[1,-8,0,0],[0,9,0,0]
],2.25,0);
const centerCorrection=correction(0,0);
const outline=geometryPath(green);
function edgeDistance(x,z){
    if(containsPoint(outline,x,z))return 0;
    let closest=Infinity;
    for(const ring of outline)for(let i=1;i<ring.length;i++){
        const [ax,az]=ring[i-1],dx=ring[i][0]-ax,dz=ring[i][1]-az;
        const lengthSquared=dx*dx+dz*dz;
        const t=lengthSquared?clamp(((x-ax)*dx+(z-az)*dz)/lengthSquared,0,1):0;
        closest=Math.min(closest,Math.hypot(x-ax-t*dx,z-az-t*dz));
    }
    return closest/yardsToPlan;
}
const centerContour=contour(0,0);
const frontHeight=1+contour(0,front)-centerContour;
const teeHeight=frontHeight-2;
const bunkerBanks=[frontLeft,backLeft,rightSand].map((shape,i)=>{
    const [ring]=geometryPath(shape);
    // Some traced curves return to their start before the close command.
    // Drop the repeated point so the last segment has a measurable length.
    const last=ring.at(-1),prev=ring.at(-2);
    const outline=last[0]===prev[0]&&last[1]===prev[1]?ring.slice(0,-1):ring;
    const edge=sampleGeometryPath(outline,i===2?155:96),end=edge.length-1;
    const winding=Math.sign(edge.slice(1).reduce((area,b,j)=>area+edge[j].x*b.z-b.x*edge[j].z,0));
    edge.forEach((p,j)=>{
        const a=edge[(j+end-1)%end],b=edge[(j+1)%end];
        const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz)||1;
        p.nx=winding*dz/length;p.nz=-winding*dx/length;
    });
    return {ring,edge,height:[.32,.27,.35][i],width:[1.85,1.60,2.05][i]};
});

function closestBunkerEdge(edge,x,z){
    let best=Infinity,px=x,pz=z,nx=0,nz=0;
    for(let i=1;i<edge.length;i++){
        const a=edge[i-1],b=edge[i],dx=b.x-a.x,dz=b.z-a.z;
        const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);
        const qx=a.x+t*dx,qz=a.z+t*dz,d2=(x-qx)**2+(z-qz)**2;
        if(d2<best){
            best=d2;px=qx;pz=qz;
            nx=mix(a.nx,b.nx,t);nz=mix(a.nz,b.nz,t);
        }
    }
    return {x:px,z:pz,nx,nz,distance:Math.sqrt(best)*k};
}

function shapeSurround(x,z,across,forward,distance,rearFill){
    if(distance===0)return 0;
    const clearance=ease(distance/.69);
    const keepEntrance=1-(1-ease((Math.abs(across)-3.7)/2.0))*ease((front+2-forward)/2);
    // Read the apron hatches as a short rise on either side of the same
    // low, playable line. The grass lips don't fill this center entrance.
    const apron=.084*keepEntrance*(1-ease((Math.abs(across)-5)/2.7))
        *ease((forward-front+8)/4.5)*(1-ease((forward-front+3.5)/3.5))*clearance;
    let bank=0,shoulder=rearFill+apron;
    for(const [i,{ring,edge,height,width}] of bunkerBanks.entries()){
        const margin=width/k;
        if(x<ring.minX-margin||x>ring.maxX+margin||z<ring.minZ-margin||z>ring.maxZ+margin)continue;
        const rim=closestBunkerEdge(edge,x,z);
        const inside=containsPoint([ring],x,z);
        if(inside)shoulder*=1-ease(rim.distance/1.45);
        if(rim.distance>width)continue;
        const d=inside?-rim.distance:rim.distance;
        const gx=pin[0]-rim.x,gz=pin[1]-rim.z;
        const facing=ease(((gx*rim.nx+gz*rim.nz)/(Math.hypot(gx,gz)||1)-.26)/.62);
        const rimAcross=(-fz*(rim.x-pin[0])+fx*(rim.z-pin[1]))/yardsToPlan;
        // Round each independent green-facing cap. Stop the right cap at
        // the outside wing, where the sand should stay broad and low.
        const span=i===2?1-ease((rimAcross-14.0)/3.4):1;
        const wrap=ease((d+1.23)/1.53)*(1-ease((d-.30)/(width-.30)));
        bank=Math.max(bank,height*facing*span*wrap*clearance*keepEntrance);
    }
    return shoulder+bank;
}

function greenComplex(x,z){
    const dx=(x-pin[0])/yardsToPlan,dz=(z-pin[1])/yardsToPlan;
    const across=-fz*dx+fx*dz,forward=fx*dx+fz*dz;
    const teeGrade=teeHeight*ease((-forward-34)/52)*ease((42-Math.abs(across))/19);
    if(Math.abs(across)>48||Math.abs(forward)>48)return teeGrade*.9144;
    const distance=edgeDistance(x,z);
    const entrance=Math.exp(-((across/4.6)**4))*ease((front+2-forward)/2);
    const skirt=5.5+8*entrance;
    const blend=1-ease((distance-.15)/skirt);
    const platform=1+contour(across,forward)-centerContour;
    // Keep the measured surface intact. Spread the off-green rear
    // fallaway through the rough without raising the back-left sand floor.
    const rear=ease((forward-8)/6)*(1-ease((Math.abs(across)-8)/8));
    const easedRear=1-ease((distance-.15)/(skirt+4.6*rear));
    const rearFill=(easedRear-blend)*platform*.9144;
    const correctionBlend=ease((forward-front)/2.8)*(1-ease(distance/3.2));
    const base=(teeGrade+platform*blend+(correction(across,forward)-centerCorrection)*correctionBlend)*.9144;
    return base+shapeSurround(x,z,across,forward,distance,rearFill);
}
const greenAnchor=point(...pin);
export const hole3={
    id:'springhaven-3',number:3,bearing:157,name:'The Springhaven Club - Hole 3',title:'The protected green',par:3,
    description:'A par three with a narrow run-up, a wider back section and three greenside bunkers.',
    about:'The green outline, tee distances and putting gradients follow the yardage book. The long right bunker follows the full-hole view. Green-facing bunker lips and the rear shoulder follow the hatched surround. Bunker depths, lip heights and off-green grades are modeled estimates.',
    plan:{width:2048,height:1163,metresPerUnit:k},
    bounds:{minX:125*k,maxX:2045*k,minZ:350*k,maxZ:975*k},
    airClearance:16,renderStep:.55,pathWidth:0,
    tees:[tee('1896','1896 (Black)',193),tee('rawlins','Rawlins (Blue)',151),
        tee('butler','Butler (Silver)',137),tee('dixon','Dixon (White)',117)],
    greenAnchor,
    pins:[{id:'center',name:'Center',...greenAnchor},
        {id:'front',name:'Front',...point(...survey(1,-8))},
        {id:'back',name:'Back',...point(...survey(0,9))}],
    flyoverPoints:[point(...survey(0,-33))],
    shapes:{
        tee:[pad(169,180,4.2),pad(96,140,5.1)].join(' '),
        fairway:approach,surround:collar,green,sand:[frontLeft,backLeft,rightSand].join(' ')
    },
    scenery:{trees:[
        [255,728,10],[678,451,11],[977,431,11],[1043,398,11],[1210,344,12],
        [1591,367,12],[1230,758,11],[1487,972,10],[1840,275,11]
    ].map(([x,z,height])=>({...point(x,z),height}))},
    terrain:{baseRipple:0,rippleLength:90,bunkerDepth:.85,bunkerBlend:1.8,elevation:greenComplex},
    survey:{depthYards:28,teeToFrontRiseYards:2,actualFront:point(...survey(0,front))},
    green:{front:survey(0,front)[0],depth:28*yardsToPlan,center:pin,blend:[260,190],backToFrontRise:0},
    provisional:['Bunker depths and lip heights','Tree heights','Grades between slope readings'],
    sources:['Supplied Springhaven Hole 3 yardage-book pages','Supplied Hole 3 aerial']
};
