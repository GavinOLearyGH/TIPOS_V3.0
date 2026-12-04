import {geometryPath, sampleGeometryPath} from '../../core/geometry.mjs';
import {ease, mix} from '../../core/physics.mjs';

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
const sand=[
    'M1186 621 Q1190 612 1205 608 Q1214 603 1208 594 Q1202 582 1215 577 Q1223 575 1231 581 Q1241 586 1251 580 Q1265 575 1267 586 Q1269 594 1260 607 Q1251 617 1250 625 Q1249 634 1233 634 Q1219 632 1212 636 Q1191 641 1186 631 Q1182 627 1186 621 Z',
    'M1455 655 Q1458 638 1479 636 Q1495 635 1508 630 Q1518 623 1538 628 Q1550 632 1567 628 Q1581 625 1589 637 Q1595 650 1585 658 Q1572 670 1551 665 Q1529 660 1504 663 Q1485 664 1476 672 Q1467 678 1460 669 Q1455 663 1455 655 Z',
    'M1551 510 Q1551 495 1564 490 Q1576 483 1587 488 Q1595 492 1604 484 Q1618 475 1626 482 Q1640 493 1629 505 Q1622 510 1621 522 Q1620 537 1605 538 Q1581 540 1564 532 Q1552 527 1551 510 Z',
    // Wraparound bunker and right greenside bunker use the same approach axis as the green.
    trace('M213 322 Q213 280 235 253 Q247 225 247 156 Q251 101 271 78 Q293 55 330 52 Q337 35 372 28 Q422 27 465 41 Q499 52 554 43 Q613 29 663 35 Q710 35 723 56 Q739 79 719 105 Q707 127 680 127 Q623 124 585 116 Q557 110 526 118 Q487 129 446 119 Q417 114 388 123 Q343 137 333 178 Q331 202 340 238 Q348 275 343 326 Q338 373 328 396 Q320 414 298 417 Q267 421 243 409 Q215 393 213 350 Z'),
    trace('M818 313 Q816 276 840 259 Q865 240 897 250 Q932 260 940 293 Q946 323 966 347 Q982 365 1009 391 Q1036 416 1047 445 Q1062 476 1044 503 Q1025 527 987 532 Q940 534 902 522 Q869 509 852 486 Q832 457 829 417 Q825 379 818 313 Z')
].join(' ');
const sandIsland='M1574 508 Q1579 502 1588 503 Q1598 504 1598 511 Q1598 519 1587 521 Q1577 521 1573 516 Q1571 512 1574 508 Z';

// Local adjustments to the back-to-front grade follow the book's surface arrows.
const slopes=[
    [465,206,.007,-.007],[558,200,.008,.003],[650,205,.014,-.014],
    [519,245,.008,-.007],[713,247,-.006,-.006],[457,279,-.003,-.009],
    [627,281,.011,.001],[521,317,-.003,-.005],[460,361,-.006,.002],
    [532,392,-.005,-.014],[617,369,0,.008],[716,383,-.032,.010],
    [475,440,-.023,.007],[550,492,-.009,.004],[736,467,-.026,.009],
    [455,540,-.009,-.014],[636,532,.004,-.006],[519,589,-.030,0],
    [640,634,-.004,-.008],[734,586,.003,.003]
].map(([x,y,across,forward])=>[...book(x,y),across,forward]);
function puttingGrade(across,forward){
    let height=.014*forward;
    for(const [x,z,gx,gz] of slopes){
        const dx=across-x,dz=forward-z;
        height+=(gx*dx+gz*dz)*Math.exp(-(dx*dx+dz*dz)/(2*2.3**2));
    }
    return height*.9144;
}
const centerGrade=puttingGrade(0,0);
function elevation(x,z){
    const dx=(x-anchor[0])/yardsToPlan,dz=(z-anchor[1])/yardsToPlan;
    const across=-dx*sin+dz*cos,forward=dx*cos+dz*sin;
    const fairway=.65*ease((x-560)/690)+.85*ease((x-1260)/420);
    const edge=Math.max((Math.abs(across)-15)/8,(Math.abs(forward)-19)/10);
    if(edge>=1)return fairway;
    return mix(fairway,1.72+puttingGrade(across,forward)-centerGrade,1-ease(edge));
}
const forwardTee='M374 552 L419 561 L413 588 L367 580 Z';
const rangeBoundary='M1350 826 Q1420 762 1515 738 Q1600 716 1660 659 Q1768 584 1830 527 Q1873 484 1935 433';
const greenAnchor=point(...anchor);
export const hole18={
    id:'springhaven-18',number:18,name:'The Springhaven Club - Hole 18',
    title:'The closing dogleg',par:4,
    description:'A tree-lined dogleg left with a fairway bunker inside the turn. Staggered bunkers guard the approach, with the driving range out of bounds to the right.',
    about:'The yardage book sets the tee distances and 34-yard green. Terrain away from the putting surface is estimated from the aerial and approach notes.',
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
    connectedTee:forwardTee,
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
    ].map(([x,z,height])=>({...point(x,z),height}))},
    terrain:{baseRipple:0,rippleLength:90,bunkerDepth:.9,bunkerBlend:2.2,elevation},
    green:{front:onGreen(0,book(646,730)[1])[0],depth:34*yardsToPlan,center:anchor,blend:[150,150],backToFrontRise:0}
};
