// Registered to the supplied aerial and Hole 4 yardage book. Engine coordinates are metres.
import {containsPoint,geometryPath,sampleGeometryPath} from '../../core/geometry.mjs';
import {clamp,ease,mix} from '../../core/physics.mjs';
import {createPuttingContours,createTerrainRidges} from '../terrain-profile.mjs';

const greenCenter=[1870,257];
const k=420*.9144/Math.hypot(greenCenter[0]-190,greenCenter[1]-237);
const point=(x,z)=>({x:x*k,z:z*k});
const tee=(id,name,yards,z)=>({id,name,yards,...point(
    greenCenter[0]-Math.sqrt((yards*.9144/k)**2-(greenCenter[1]-z)**2),z)});
// Register the aerial at the rear tee and green center in the existing course frame.
const aerial=(x,y)=>[190+(x-175)*1680/1520,237+(y-533)*1680/1520];
const trace=path=>path.replace(/(\d+) (\d+)/g,(_,x,y)=>aerial(+x,+y).map(v=>v.toFixed(2)).join(' '));
const outOfBounds=trace('M106 705 Q361 725 630 731 Q1000 788 1340 749 Q1620 711 1756 629 Q1807 587 1841 564');
// The letters mark specific points at bunker edges, not the bunker centers.
const carryMarkers=[
    ['A',934,437],['B',962,568],['C',1133,542],['D',1140,429],['E',1229,427]
].map(([id,x,y])=>({id,...point(...aerial(x,y))}));

const greenShape=trace('M1647 536 Q1664 522 1699 517 Q1730 512 1740 530 Q1749 553 1731 574 Q1716 591 1694 591 Q1676 587 1660 576 Q1646 563 1647 536 Z');
const greenRings=geometryPath(greenShape);
// Keep the existing sand outline and the collar along its green-facing lip.
const leftGreensideSand='M1648 497 Q1647 484 1659 483 Q1670 482 1677 489 Q1686 491 1692 486 Q1704 485 1703 501 Q1705 511 1691 514 Q1671 517 1659 511 Q1649 507 1648 497 Z';
const sand=[
    'M856 447 Q852 434 868 430 Q880 426 891 418 Q905 407 915 418 Q920 427 924 437 Q938 447 924 457 Q907 464 885 466 Q860 464 856 447 Z',
    'M989 568 Q999 553 1023 543 Q1039 535 1046 526 Q1060 511 1064 530 Q1064 543 1056 561 Q1044 583 1018 592 Q994 600 986 585 Q982 576 989 568 Z',
    'M1079 549 Q1081 530 1097 519 Q1111 512 1126 522 Q1140 529 1144 546 Q1145 557 1128 558 Q1115 556 1104 552 Q1093 553 1086 559 Q1077 559 1079 549 Z',
    'M1163 420 Q1158 409 1170 401 Q1180 394 1190 402 Q1202 411 1210 405 Q1221 398 1231 411 Q1247 426 1247 443 Q1247 453 1235 456 Q1227 459 1221 467 Q1206 474 1198 453 Q1193 436 1180 433 Q1168 430 1163 420 Z',
    'M1516 606 Q1512 596 1524 590 Q1531 575 1541 575 Q1556 574 1565 588 Q1572 598 1559 605 Q1552 608 1549 618 Q1537 628 1525 623 Q1517 619 1516 606 Z',
    'M1610 613 Q1609 600 1625 596 Q1647 589 1663 597 Q1681 599 1685 609 Q1686 621 1670 623 Q1657 618 1644 624 Q1624 635 1614 626 Q1609 621 1610 613 Z',
    leftGreensideSand,
    'M1745 510 Q1740 500 1750 497 Q1761 496 1765 506 Q1767 512 1763 519 Q1776 524 1773 534 Q1771 544 1760 548 Q1751 551 1751 538 Q1748 531 1745 526 Q1743 517 1745 510 Z'
].map(trace);
const leftSandRings=geometryPath(sand[6]);
const yardsToPlan=.9144/k;
const samplePlan=(across,forward)=>[greenCenter[0]+forward*yardsToPlan,greenCenter[1]+across*yardsToPlan];

// The book locates these small rolls; their amplitudes are estimates.
const fairwayRelief=createTerrainRidges(k,[
    [1296,190,-.66,10,5.7,.14], // C–D, around 132 yd
    [1368,203,.83,11,6.5,.16],  // Near E, around 112 yd
    [1464,180,.74,8,5.5,.10],   // Left shoulder near 88 yd
    [1554,247,.17,10,6,.125],   // Central band near 64 yd
    [1734,236,-.71,6.8,4.5,.11] // Angled approach shoulder near 19–20 yd
]);
function baseElevation(x,z){
    // The right side holds its height longer before the fairway falls toward the green.
    const shoulder=1190+175*ease((z-178)/95);
    const descent=-15*.3048*ease((x-shoulder)/(1820-shoulder));
    const mound=.50*Math.exp(-(((x-1345)/100)**2+((z-285)/55)**2));
    const grade=descent+mound+fairwayRelief(x,z);
    // Preserve the level front-left collection floor and the playable run-up.
    const collection=ease((x-1650)/85)*(1-ease((x-1780)/55))*
        (1-ease((z-198)/53));
    const collectionFloor=-15*.3048-.60;
    // The deep face is outside the putting surface. A longer, shallow tail
    // meets the collar and prevents a crease where the old bank met the green.
    const bankCross=.93*(1-ease((z-190)/26))+.07*(1-ease((z-198)/39));
    const bunkerBank=12*.3048*ease((x-1795)/40)*(1-ease((x-1900)/115))*bankCross;
    const backLeftLift=.82*ease((x-1800)/42)*(1-ease((x-1915)/95))*
        ease((z-172)/24)*(1-ease((z-203)/22));
    return grade+(collectionFloor-grade)*collection-bunkerBank+backLeftLift;
}
function baseContour(x,z){
    const rise=.34*ease((x-1806)/57);
    const back=ease((x-1863)/60);
    return rise-back*(.16+(257-z)*.003);
}
function greenOffset(x,z){
    const nearGreen=Math.exp(-(((x-1870)/95)**4+((z-257)/71)**4));
    return .06*Math.sin(x*k/65)+nearGreen*baseContour(x,z);
}
function grassHeight(across,forward){
    const [x,z]=samplePlan(across,forward);
    return baseElevation(x,z)+greenOffset(x,z);
}
// Read directions as viewed from the approach, with positive across to the
// right and positive forward toward the back. Bank fall lines are inferred;
// the adjacent arrows are marked directions.
const greenReads=[
    [357,532,4.7,-.93,.37],[416,698,6,-.98,-.20],
    [398,420,3.1,-.86,.51],[400,483,3.4,-.72,.69],
    [481,424,2.8,-.22,.98],[540,388,2.1,-.65,.76],
    [547,474,1.8,-.66,.75],[651,455,.6,-.55,-.83],
    [433,592,1.9,.84,.54],[496,541,1.8,0,1],
    [553,578,2,-.64,.77],[663,531,1.2,-.68,.73],
    [723,504,1.4,-.59,.81],[736,611,.9,-.57,.82],
    [664,661,2.2,-1,0],[682,777,2.5,-1,0],
    [496,660,1.1,.74,.67],[551,710,.7,-.65,-.76],
    [507,779,1.8,.73,-.68],[561,841,1.7,-.62,-.78]
];
const slopeCorrection=createPuttingContours(greenReads.map(([x,y,degrees,da,df])=>{
    const across=(x-580)*5/116,forward=(634-y)*27/630;
    const magnitude=Math.tan(degrees*Math.PI/180)/Math.hypot(da,df);
    const step=.008, span=2*step*.9144;
    const ga=(grassHeight(across+step,forward)-grassHeight(across-step,forward))/span;
    const gf=(grassHeight(across,forward+step)-grassHeight(across,forward-step))/span;
    return [across,forward,-da*magnitude-ga,-df*magnitude-gf];
}),2.35,0);
const centerCorrection=slopeCorrection(0,0);
function greenDistance(x,z){
    if(containsPoint(greenRings,x,z))return 0;
    let best=Infinity;
    for(const ring of greenRings)for(let i=1;i<ring.length;i++){
        const [ax,az]=ring[i-1],dx=ring[i][0]-ax,dz=ring[i][1]-az;
        const span=dx*dx+dz*dz;
        const t=span?clamp(((x-ax)*dx+(z-az)*dz)/span,0,1):0;
        best=Math.min(best,(x-ax-t*dx)**2+(z-az-t*dz)**2);
    }
    return Math.sqrt(best)*k;
}
const approachHatches=createTerrainRidges(k,[
    [...samplePlan(-8,-99),.67,7.6,3.7,.078],  // 88/86-yard diagonal
    [...samplePlan(7.5,-76),.19,8.5,4.4,.087], // right half near 64
    [...samplePlan(10,-53),.99,5.9,3.6,.135],  // roll short of the right approach bunker
    [...samplePlan(5.2,-29),-.62,6.5,3.1,.13]  // separate turn toward the green apron
]);
const bankProfiles=[
    [.34,3.50], // A: low left fairway lip
    [.43,3.65], // B and C: independently shaped right-side lips
    [.36,3.30],
    [.41,3.65], // D and E mark the same left fairway bunker
    [.27,2.25], [.31,2.20], // right approach and right greenside
    [.085,2.20], // existing left recovery: only a small grass cap
    [.27,2.00] // short, green-facing back-left lip
];
const bunkerBanks=sand.map((shape,i)=>{
    const [ring]=geometryPath(shape),last=ring.at(-1),prev=ring.at(-2);
    const outline=last[0]===prev[0]&&last[1]===prev[1]?ring.slice(0,-1):ring;
    const edge=sampleGeometryPath(outline,108),end=edge.length-1;
    const winding=Math.sign(edge.slice(1).reduce((area,b,j)=>area+edge[j].x*b.z-b.x*edge[j].z,0));
    edge.forEach((p,j)=>{
        const a=edge[(j+end-1)%end],b=edge[(j+1)%end];
        const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz)||1;
        p.nx=winding*dz/length;p.nz=-winding*dx/length;
    });
    const [height,width]=bankProfiles[i];
    return {ring,edge,height,width};
});
function closestRim(edge,x,z){
    let best=Infinity,px=x,pz=z,nx=0,nz=0;
    for(let i=1;i<edge.length;i++){
        const a=edge[i-1],b=edge[i],dx=b.x-a.x,dz=b.z-a.z;
        const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);
        const qx=a.x+t*dx,qz=a.z+t*dz,d2=(x-qx)**2+(z-qz)**2;
        if(d2<best){
            best=d2;px=qx;pz=qz;nx=mix(a.nx,b.nx,t);nz=mix(a.nz,b.nz,t);
        }
    }
    return {x:px,z:pz,nx,nz,distance:Math.sqrt(best)*k};
}
function hatchTreatment(x,z,across,forward,greenDist){
    if(forward<-238||forward>25||Math.abs(across)>52||greenDist===0)return 0;
    const awayFromGreen=greenDist==null?1:ease(greenDist/.85);
    const approach=approachHatches(x,z);
    // Wrap the hatching around the back and the right, then blend into the
    // existing downhill terrain without raising the center run-up.
    const rearRight=Math.max(
        ease((forward-7)/7)*ease((across+9)/10),
        ease((across-7)/6)*ease((forward+16)/11)
    )*(1-ease((forward-19)/6))*(1-ease((across-20)/6));
    const surround=greenDist==null?0:.22*rearRight*ease(greenDist/2.7)*(1-ease((greenDist-2.7)/4.7));
    let grass=approach*(1-(1-ease((Math.abs(across)-2.5)/4))*ease((forward+37)/11))+surround;
    let bank=0;
    for(const [i,{ring,edge,height,width}] of bunkerBanks.entries()){
        const margin=width/k;
        if(x<ring.minX-margin||x>ring.maxX+margin||z<ring.minZ-margin||z>ring.maxZ+margin)continue;
        const rim=closestRim(edge,x,z),inside=containsPoint([ring],x,z);
        if(inside)grass*=1-ease(rim.distance/1.35);
        if(rim.distance>width)continue;
        const d=inside?-rim.distance:rim.distance;
        const gx=greenCenter[0]-rim.x,gz=greenCenter[1]-rim.z;
        const facing=ease(((gx*rim.nx+gz*rim.nz)/(Math.hypot(gx,gz)||1)-.27)/.60);
        const crest=i<4?.50:.31;
        const sandFace=i===6?.95:1.25;
        const wrap=ease((d+sandFace)/(sandFace+crest))*(1-ease((d-crest)/(width-crest)));
        // Feather the existing left ramp where it pinches by the green.
        const leftTaper=i===6?1-.76*ease((forward+4.7)/3.5):1;
        bank=Math.max(bank,height*facing*wrap*leftTaper);
    }
    return awayFromGreen*(grass+bank);
}
function courseElevation(x,z){
    const base=baseElevation(x,z);
    const across=(z-257)/yardsToPlan,forward=(x-1870)/yardsToPlan;
    const bunkerBlend=ease((forward+20)/9)*(1-ease((forward-2)/11))
        *ease((-across-5.5)/4)*(1-ease((-across-17)/14));
    const nearGreen=Math.abs(x-1870)<=87&&Math.abs(z-257)<=72;
    if(!nearGreen&&!bunkerBlend)return base+hatchTreatment(x,z,across,forward,null);
    const distance=greenDistance(x,z);
    const blend=1-ease(distance/4.25);
    const grass=base+(slopeCorrection(across,forward)-centerCorrection)*blend*.9144;
    const hatch=hatchTreatment(x,z,across,forward,distance);
    if(!bunkerBlend||!distance)return grass+hatch;
    // A connected collar-to-floor ramp removes the old bank's narrow crease.
    // Let it follow the existing collar first, then meet the broad sand bench.
    const floor=-5.65+.012*(forward+6)+.16*ease((-across-16)/3.8);
    const rim=-4.36+.012*(forward+4);
    const section=floor+(rim-floor)*(1-ease(distance/4.7));
    const flatten=bunkerBlend*ease(distance/1.35);
    return grass+(section-greenOffset(x,z)-grass)*flatten+hatch;
}

export const hole4={
    id:'springhaven-4',number:4,name:'The Springhaven Club - Hole 4',
    title:'The downhill dogleg',par:4,
    description:'Carry the left-side bunkers for an open approach or play right and face a blind downhill shot. Out of bounds runs along the right.',
    about:'The tees, dogleg and hazards follow the yardage book and aerial. The putting surface follows the book’s slope arrows and bank readings. Unnumbered hatching guides the fairway and surround rolls. Green-facing lip heights and bunker-floor depths are modeled estimates.',
    plan:{width:2034,height:550,metresPerUnit:k},
    bounds:{minX:100*k,maxX:2034*k,minZ:-25*k,maxZ:550*k},
    airClearance:20,renderStep:.75,pathWidth:1.8,
    tees:[tee('1896','1896 (Black)',420,237),tee('rawlins','Rawlins (Blue)',400,235),
        tee('butler','Butler (Silver)',380,228),tee('dixon','Dixon (White)',324,267)],
    pins:[{id:'center',name:'Center',...point(...greenCenter)}],
    aimPoints:[point(...aerial(1060,445))],
    flyoverPoints:[[790,526],[1050,427],[1300,507],[1535,548]].map(([x,y])=>point(...aerial(x,y))),
    carryMarkers,
    shapes:{
        tee:trace('M164 512 L334 501 L339 549 L167 557 Z M513 542 L569 531 L578 576 L523 589 Z'),
        fairway:trace('M683 543 Q684 509 729 469 Q783 414 826 426 Q845 443 873 453 Q912 478 939 450 Q955 431 950 392 Q944 349 978 337 Q1031 326 1079 353 Q1115 370 1127 414 Q1141 441 1172 431 Q1204 426 1235 446 Q1269 468 1308 458 Q1374 444 1425 480 Q1476 508 1523 516 Q1574 519 1617 502 Q1644 495 1678 517 L1685 567 Q1659 594 1619 593 Q1586 586 1563 582 Q1537 572 1507 589 Q1460 611 1393 598 Q1280 584 1202 550 Q1158 532 1139 516 Q1115 496 1079 512 Q1040 523 1014 550 Q972 592 921 597 Q828 606 759 595 Q698 586 683 543 Z'),
        surround:trace('M1624 527 Q1645 510 1689 504 Q1735 496 1750 521 Q1765 548 1745 577 Q1725 605 1689 602 Q1653 596 1633 574 Q1621 552 1624 527 Z'),
        green:greenShape,
        sand:sand.join(' ')
    },
    paths:[
        'M146 0Q145 88 143 185Q137 255 124 322L112 414',
        'M350 0Q331 56 281 97Q252 129 199 151Q156 177 159 226Q151 267 172 287Q288 276 369 282Q540 302 701 310Q782 318 849 338Q1035 377 1246 370Q1420 355 1600 362Q1750 359 1830 342Q1941 306 2034 283',
        'M306 65Q339 103 386 111Q417 125 448 168Q497 197 500 243L501 289Q488 314 440 325Q409 331 387 348'
    ],
    outOfBounds,outOfBoundsSide:'right',
    boundaryStakes:sampleGeometryPath(geometryPath(outOfBounds)[0],32).map(({x,z})=>point(x,z)),
    scenery:{
        trees:[
            [413,456,8],[292,317,9],[533,205,10],[785,333,9],[1049,273,10],
            [1233,248,11],[1385,267,10],[1448,352,12],[1572,402,10],
            [882,648,10],[936,668,11],[1128,604,10],[1177,688,11],
            [1389,688,10],[1492,693,11],[1578,679,10],[1697,626,10],[1792,584,10]
        ].map(([x,y,height])=>({...point(...aerial(x,y)),height}))
    },
    terrain:{
        baseRipple:.06,rippleLength:65,bunkerDepth:.78,bunkerBlend:1.6,
        bunkerDepthAt:(x,z)=>containsPoint(leftSandRings,x,z)?0:undefined,
        elevation:courseElevation
    },
    green:{
        front:1806,depth:117,center:greenCenter,blend:[95,71],backToFrontRise:0,
        contour:baseContour
    },
    provisional:['Exact stake line beside Chester Road','Elevation datum for printed offsets','Green slope survey and bunker-floor depths'],
    sources:['Supplied Springhaven Hole 4 yardage-book pages','Supplied Hole 4 aerial','Prior playtest terrain adjustments']
};
