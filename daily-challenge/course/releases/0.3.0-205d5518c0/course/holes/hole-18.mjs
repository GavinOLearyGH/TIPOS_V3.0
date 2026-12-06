import {containsPoint,geometryPath,sampleGeometryPath} from '../../core/geometry.mjs';
import {clamp,ease,mix} from '../../core/physics.mjs';
import {createPuttingContours, createTerrainRidges} from '../terrain-profile.mjs';

const anchor=[1692,515],back=[196,528];
const unit=385*.9144/Math.hypot(anchor[0]-back[0],anchor[1]-back[1]);
const yardsToPlan=.9144/unit;
const point=(x,z)=>({x:x*unit,z:z*unit});
function tee(id,name,yards,z){
    const x=anchor[0]-Math.sqrt((yards*yardsToPlan)**2-(z-anchor[1])**2);
    return {id,name,yards,...point(x,z)};
}

// The green sketch is viewed from the final approach, which enters from the southwest.
const angle=-.62,cos=Math.cos(angle),sin=Math.sin(angle);
const book=(x,y)=>[(x-584-(y-407)*.018)*(5/(91+(y-407)*.031)),(407-y)*34/580];
function onGreen(across,forward){
    return [anchor[0]+(forward*cos-across*sin)*yardsToPlan,anchor[1]+(forward*sin+across*cos)*yardsToPlan];
}
const trace=path=>path.replace(/(\d+) (\d+)/g,(_,x,y)=>onGreen(...book(+x,+y)).map(v=>v.toFixed(3)).join(' '));
const green=trace('M646 730 Q593 731 553 707 Q510 680 463 632 Q407 576 376 522 Q346 469 358 438 Q374 405 374 371 Q377 314 380 263 Q383 211 404 189 Q430 158 473 151 Q516 143 572 148 Q647 151 692 162 Q750 178 768 210 Q782 241 782 302 Q782 369 795 424 Q803 478 825 529 Q843 569 820 603 Q793 649 744 688 Q693 726 646 730 Z');
const surround=trace('M646 746 Q581 746 542 721 Q498 693 451 643 Q393 586 361 529 Q330 469 344 431 Q359 402 359 370 Q362 315 365 262 Q367 207 391 178 Q420 144 470 136 Q517 128 574 132 Q650 136 697 147 Q759 162 781 202 Q798 234 798 302 Q798 366 810 421 Q818 472 840 522 Q859 568 833 612 Q805 661 755 700 Q701 742 646 746 Z');
const sandShapes=[
    'M1186 621 Q1190 612 1205 608 Q1214 603 1208 594 Q1202 582 1215 577 Q1223 575 1231 581 Q1241 586 1251 580 Q1265 575 1267 586 Q1269 594 1260 607 Q1251 617 1250 625 Q1249 634 1233 634 Q1219 632 1212 636 Q1191 641 1186 631 Q1182 627 1186 621 Z',
    'M1455 655 Q1458 638 1479 636 Q1495 635 1508 630 Q1518 623 1538 628 Q1550 632 1567 628 Q1581 625 1589 637 Q1595 650 1585 658 Q1572 670 1551 665 Q1529 660 1504 663 Q1485 664 1476 672 Q1467 678 1460 669 Q1455 663 1455 655 Z',
    'M1551 510 Q1551 495 1564 490 Q1576 483 1587 488 Q1595 492 1604 484 Q1618 475 1626 482 Q1640 493 1629 505 Q1622 510 1621 522 Q1620 537 1605 538 Q1581 540 1564 532 Q1552 527 1551 510 Z',
    // Wraparound bunker and right greenside bunker use the same approach axis as the green.
    trace('M213 322 Q213 280 235 253 Q247 225 247 156 Q251 101 271 78 Q293 55 330 52 Q337 35 372 28 Q422 27 465 41 Q499 52 554 43 Q613 29 663 35 Q710 35 723 56 Q739 79 719 105 Q707 127 680 127 Q623 124 585 116 Q557 110 526 118 Q487 129 446 119 Q417 114 388 123 Q343 137 333 178 Q331 202 340 238 Q348 275 343 326 Q338 373 328 396 Q320 414 298 417 Q267 421 243 409 Q215 393 213 350 Z'),
    trace('M818 313 Q816 276 840 259 Q865 240 897 250 Q932 260 940 293 Q946 323 966 347 Q982 365 1009 391 Q1036 416 1047 445 Q1062 476 1044 503 Q1025 527 987 532 Q940 534 902 522 Q869 509 852 486 Q832 457 829 417 Q825 379 818 313 Z')
];
const sand=sandShapes.join(' ');
const sandIsland='M1574 508 Q1579 502 1588 503 Q1598 504 1598 511 Q1598 519 1587 521 Q1577 521 1573 516 Q1571 512 1574 508 Z';

const greenRings=geometryPath(green),islandRings=geometryPath(sandIsland);
const sandRims=sandShapes.map(path=>geometryPath(path)[0]);

function rimDistance(rim,x,z){
    let closest=Infinity;
    for(let i=1;i<rim.length;i++){
        const [ax,az]=rim[i-1],dx=rim[i][0]-ax,dz=rim[i][1]-az;
        const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1);
        closest=Math.min(closest,(x-ax-t*dx)**2+(z-az-t*dz)**2);
    }
    return Math.sqrt(closest)*unit;
}

function bunkerBank(i,origin,heading,rise,inset,rollOff){
    const rim=sandRims[i],c=Math.cos(heading),s=Math.sin(heading);
    const [ox,oz]=origin,project=(x,z)=>(x-ox)*c+(z-oz)*s;
    const station=rim.map(([x,z])=>project(x,z));
    const first=Math.min(...station),span=Math.max(...station)-first;
    const crest=.46,reach=(crest+rollOff)/unit;
    return {riseAt(x,z,across){
        if(x<rim.minX-reach||x>rim.maxX+reach||z<rim.minZ-reach||z>rim.maxZ+reach)return 0;
        const rear=ease(((project(x,z)-first)/span-.43)/.55);
        // The long rear wing also has a lower shoulder on the outside left.
        const weight=i===3?Math.max(rear,.62*ease((-across-14)/8)):rear;
        if(!weight)return 0;
        const distance=rimDistance(rim,x,z)*(containsPoint([rim],x,z)?-1:1);
        return rise*weight*ease((distance+inset)/(crest+inset))*(1-ease((distance-crest)/rollOff));
    }};
}
const bunkerBanks=[
    // Raise the grass behind the turn bunker, leaving the entry and floor low.
    bunkerBank(0,[1226,609],-.20,.48,1.10,4.4),
    bunkerBank(1,[1527,646],-.67,.31,1.05,3.7),
    // The island bunker has a stronger lip than the right-hand green bunker.
    bunkerBank(2,[1600,511],.02,.43,1.08,3.7),
    bunkerBank(3,anchor,angle,.40,1.00,3.4),
    bunkerBank(4,onGreen(...book(921,382)),angle-Math.PI/2,.28,.90,3.0)
];

function bankRelief(x,z,across,forward){
    if(x<1150)return 0;
    const runUp=1-(1-ease((Math.abs(across)-3.7)/2.1))*(1-ease((forward+13)/4));
    let lift=0;
    for(const [i,bank] of bunkerBanks.entries())lift=Math.max(lift,bank.riseAt(x,z,across)*(i<2?1:runUp));
    if(lift){
        // Fade to zero before the collar reaches the putting surface.
        if(containsPoint(greenRings,x,z))return 0;
        lift*=ease((rimDistance(greenRings[0],x,z)-.18)/1.30);
    }
    if(containsPoint(islandRings,x,z))lift+=.19*ease(rimDistance(islandRings[0],x,z)/1.35);
    return lift;
}

function fescueIsland(){
    const rim=islandRings[0],tufts=[];
    for(let i=0,x=rim.minX;x<rim.maxX;i++,x+=1.65)for(let j=0,z=rim.minZ;z<rim.maxZ;j++,z+=1.65){
        const tx=x+.52*Math.sin(i*2.8+j*1.9),tz=z+.52*Math.cos(i*3.6-j*4.7);
        if(!containsPoint(islandRings,tx,tz)||rimDistance(rim,tx,tz)<.33)continue;
        tufts.push({...point(tx,tz),height:.26+.14*(.5+.5*Math.sin(i*7.1+j*5.8)),radius:.14});
    }
    return tufts;
}

// Register the hatch photo to the existing trace using the crosshair and
// the front/back edges. Positive photo y and downhill dy point toward the tee.
const greenArrows=[
    [409,326,1,-.55,.83],[518,321,1.9,-.45,.89],[627,322,1.4,-1,0],
    [474,377,1.1,-.65,.76],[696,381,1.1,.55,.83],
    [408,426,.6,.45,.89],[598,425,1.8,-.59,.81],[482,483,.9,.45,.89],
    [415,535,1.7,.45,.89],[495,574,.5,1,0],[591,539,2.2,0,1],
    [421,756,.9,1,0],[613,737,.8,-.35,.94],[623,857,.7,.65,.76],
    [716,804,1.7,-.33,.94]
];
// The hatches locate the banks; infer their fall directions from nearby arrows.
const greenBanks=[
    [695,476,1.6,-.44,.90],[695,552,4.1,-.94,.34],[727,664,3.5,-.68,.73],
    [433,630,3,.82,.57],[518,696,2,.88,.47],[497,799,3.4,.98,.20]
];
const puttingGrade=createPuttingContours([...greenArrows,...greenBanks].map(([x,y,degrees,dx,dy])=>{
    const grade=Math.tan(degrees*Math.PI/180)/Math.hypot(dx,dy);
    return [...book(584+(x-555)*.83,407+(y-590)*(y<590?.67:.87)),-dx*grade,dy*grade];
}),2.85,Math.tan(.8*Math.PI/180));
const centerGrade=puttingGrade(0,0);

// Unnumbered bands show where the fairway rolls, not how high they are.
// Keep the lower fairway quiet, with the more noticeable diagonal rolls at the turn.
const fairwayRelief=createTerrainRidges(unit,[
    [764,646,-.79,10,6,.08],
    [918,656,-.64,12,6,.10],
    [1080,708,-.84,11,6,.12],
    [1249,670,-.66,11,5.5,.18],
    [1352,621,-.74,11,5.5,.20],
    [1456,579,-.91,10,5.5,.17]
]);
function elevation(x,z){
    const dx=(x-anchor[0])/yardsToPlan,dz=(z-anchor[1])/yardsToPlan;
    const across=-dx*sin+dz*cos,forward=dx*cos+dz*sin;
    // Continue the adjoining 17th green's high ground under the tee pads,
    // then feather it out before the lower part of 18's own fairway.
    const teeShelf=1.79*(1-ease((x-439)/171))*(1-ease((Math.abs(z-537)-88)/140));
    const fairway=teeShelf+.65*ease((x-560)/690)+.85*ease((x-1260)/420)+fairwayRelief(x,z);
    const edge=Math.max((Math.abs(across)-15)/8,(-forward-19)/13,(forward-19)/10);
    const grade=edge>=1?fairway:mix(fairway,1.72+(puttingGrade(across,forward)-centerGrade)*.9144,1-ease(edge));
    return grade+bankRelief(x,z,across,forward);
}
const forwardTee='M374 552 L419 561 L413 588 L367 580 Z';
const rangeBoundary='M1350 826 Q1420 762 1515 738 Q1600 716 1660 659 Q1768 584 1830 527 Q1873 484 1935 433';
const greenAnchor=point(...anchor);
export const hole18={
    id:'springhaven-18',number:18,name:'The Springhaven Club - Hole 18',
    title:'The closing dogleg',par:4,
    description:'A tree-lined dogleg left with a fairway bunker inside the turn. Staggered bunkers guard the approach, with the driving range out of bounds to the right.',
    about:'The yardage book sets the tee distances and 34-yard green. The aerial and approach photos guide the grass banks and the fescue island.',
    plan:{width:1920,height:1087,metresPerUnit:unit},
    bounds:{minX:140*unit,maxX:1910*unit,minZ:395*unit,maxZ:830*unit},
    airClearance:20,renderStep:.62,pathWidth:0,
    tees:[tee('1896','1896 (Black)',385,528),tee('rawlins','Rawlins (Blue)',370,545),
        tee('butler','Butler (Silver)',339,566),tee('dixon','Dixon (White)',331,576)],
    greenAnchor,
    pins:[{id:'center',name:'Center',...greenAnchor},{id:'front',name:'Front',...point(...onGreen(2,-13))},
        {id:'back',name:'Back',...point(...onGreen(-2,12))}],
    aimPoints:[point(1100,680),point(1480,595)],
    flyoverPoints:[[615,627],[845,651],[1090,690],[1250,682],[1435,601],[1580,570]].map(([x,z])=>point(x,z)),
    survey:{depthYards:34,actualFront:point(...onGreen(...book(646,730))),
        referenceYards:[[385,247,261,270,312,337],[370,207,221,230,272,297],
            [339,198,212,221,263,288],[331,188,202,211,253,278]],gradeNote:'+3'},
    shapes:{
        tee:'M176 504 L335 476 L338 505 L270 515 L341 536 L332 566 L181 541 Z '+forwardTee,
        fairway:'M611 618 Q632 575 701 572 Q802 554 907 592 Q1025 635 1139 641 Q1216 650 1281 603 Q1376 540 1477 524 Q1531 519 1579 539 Q1619 553 1647 547 Q1672 548 1665 570 Q1625 598 1573 611 Q1527 627 1473 633 Q1412 646 1364 677 Q1307 712 1244 736 Q1141 787 1021 783 Q904 775 827 730 Q756 695 686 679 Q610 665 611 618 Z',
        surround,green,sand,sandIsland,
        outOfBounds:rangeBoundary+' L2100 290 L2100 1100 L1350 1100 Z'
    },
    boundaryStakes:sampleGeometryPath(geometryPath(rangeBoundary)[0],26).map(({x,z})=>point(x,z)),
    scenery:{trees:[
        [655,526,10],[891,541,11],[946,540,12],[1165,553,11],[1215,554,13],
        [1304,469,9],[1380,448,13],[1445,442,12],[1501,456,11],[1549,427,12],
        [1835,374,11],[306,605,10],[383,719,12],[479,725,10],[624,698,12],
        [669,761,11],[830,747,9],[1010,807,11],[1421,716,12],[1605,700,10],[1842,619,11]
    ].map(([x,z,height])=>({...point(x,z),height})),fescue:fescueIsland()},
    terrain:{baseRipple:0,rippleLength:90,bunkerDepth:.9,bunkerBlend:2.2,elevation},
    green:{front:onGreen(0,book(646,730)[1])[0],depth:34*yardsToPlan,center:anchor,blend:[150,150],backToFrontRise:0}
};
