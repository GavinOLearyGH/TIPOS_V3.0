import {clamp,ease} from '../../core/physics.mjs';
import {geometryPath,containsPoint} from '../../core/geometry.mjs';

// Existing course frame, registered to the four tee pads and green in the new aerial.
const k=.224;
const point=(x,z)=>({x:x*k,z:z*k});
const tee=(id,name,yards,x,z)=>({id,name,yards,...point(x,z)});
const greenCenter=[1808,189];
const fairwayRise=25*.3048;
const approachStart=1220;
const approachRise=2.5*.9144;

const aerial=(x,y)=>[1.02637*x-.01208*y+80.56,-.00632*x+1.05491*y-307.5];
const pathInFrame=(path,project)=>path.replace(/(\d+) (\d+)/g,(_,x,y)=>project(+x,+y).map(v=>v.toFixed(2)).join(' '));
const aerialPath=path=>pathInFrame(path,aerial);

const yardsToPlan=.9144/k;
const axisLength=Math.hypot(208,61);
const fx=208/axisLength,fz=-61/axisLength;
const survey=(across,forward)=>[
    greenCenter[0]+yardsToPlan*(forward*fx-across*fz),
    greenCenter[1]+yardsToPlan*(forward*fz+across*fx)
];
// Rectify the photographed graph against the crosshair and 32-yard centerline.
const onGraph=(x,y)=>[(x-532-(583-y)*.064)/19.3,(583-y)*32/354];
const greenPath=path=>pathInFrame(path,(x,y)=>survey(...onGraph(x,y)));
const front=onGraph(546,886)[1];
const green=greenPath('M546 886 Q446 894 397 868 Q359 850 326 801 Q289 759 280 722 Q273 688 299 639 Q320 603 345 561 Q395 508 409 452 Q431 359 476 314 Q518 276 564 275 Q635 270 714 306 Q767 332 782 376 Q799 428 765 499 Q740 550 714 601 Q685 658 674 726 Q661 799 647 830 Q630 876 546 886 Z');
const surround=greenPath('M547 912 Q435 921 385 885 Q344 861 313 811 Q270 768 263 728 Q252 684 280 633 Q309 587 332 547 Q380 496 397 439 Q421 348 467 302 Q514 262 563 261 Q640 257 724 296 Q784 324 801 371 Q818 427 779 508 Q752 561 730 607 Q704 659 690 729 Q679 802 661 838 Q643 899 547 912 Z');
const greenSand=[
    'M115 526 Q122 481 174 448 Q230 408 234 389 Q222 372 255 354 Q281 333 314 345 Q359 355 370 391 Q384 439 350 479 Q322 517 291 554 Q275 573 287 586 Q282 630 257 677 Q239 717 249 745 Q260 774 302 808 Q331 833 331 875 Q339 921 317 955 Q299 980 268 961 Q245 951 230 919 Q216 890 185 880 Q143 877 134 854 Q121 833 124 805 Q127 779 111 770 Q79 752 64 715 Q51 696 62 671 Q71 638 94 642 Q118 646 112 610 Q105 574 115 526 Z',
    'M460 171 Q477 124 506 126 Q524 131 542 118 Q552 115 577 132 Q609 150 617 153 Q624 152 624 138 Q626 116 648 118 Q659 114 685 137 Q715 158 739 160 Q775 140 793 147 Q817 150 837 199 Q851 246 864 254 Q882 252 903 262 Q960 284 990 310 Q1020 340 1015 375 Q1012 413 972 407 Q921 402 868 375 Q845 363 837 341 Q823 324 795 319 Q766 311 748 284 Q720 246 708 242 Q661 229 604 231 Q548 214 513 226 Q465 241 458 203 Q452 188 460 171 Z',
    'M780 661 Q797 609 812 598 Q830 598 843 572 Q874 526 904 523 Q934 521 953 550 Q963 565 950 602 Q934 638 951 631 Q969 636 976 624 Q982 620 988 658 Q991 676 994 691 Q1025 684 1046 697 Q1065 711 1048 747 Q1033 782 1001 781 Q982 781 951 768 Q931 762 921 780 Q912 805 883 794 Q857 785 846 752 Q838 731 811 709 Q785 689 779 680 Q771 673 780 661 Z'
].map(greenPath);

// Fitted rise vectors reproduce the printed downhill arrows across the putting surface.
const breaks=[
    [0.18984, 20.24859, 2.20000, 0.00279, 0.00180],
    [3.74301, 19.43503, 2.20000, -0.00295, 0.00417],
    [7.78238, 18.07910, 2.20000, 0.00319, -0.00921],
    [-2.98902, 15.09605, 2.20000, 0.00773, 0.01513],
    [2.78135, 11.75141, 2.20000, 0.00197, -0.02673],
    [-2.63544, 6.87006, 2.20000, -0.00981, 0.00815],
    [7.38321, 7.77401, 2.20000, 0.00672, -0.02042],
    [2.97078, 2.35028, 2.20000, 0.01169, 0.00373],
    [-5.97513, 0.45198, 2.20000, 0.01130, 0.01196],
    [-1.79896, -1.80791, 2.20000, -0.00557, 0.00617],
    [6.57824, -1.35593, 2.20000, 0.00674, -0.00256],
    [4.62715, -3.25424, 2.20000, -0.00255, 0.01672],
    [-5.76829, -6.59887, 2.20000, 0.00224, -0.00719],
    [-9.07731, -11.02825, 2.20000, 0.00769, -0.00139],
    [-0.84891, -10.75706, 2.20000, -0.00053, -0.00476],
    [-5.65264, -16.81356, 2.20000, 0.00155, -0.00254],
    [4.24249, -15.36723, 2.20000, 0.00510, 0.00669],
    [-0.24290, -18.80226, 2.20000, -0.00518, -0.00521]
];
function contour(across,forward){
    let height=.006*forward;
    for(const [x,z,width,gx,gz] of breaks){
        const dx=across-x,dz=forward-z;
        height+=(gx*dx+gz*dz)*Math.exp(-(dx*dx+dz*dz)/(2*width*width));
    }
    return height;
}
const outline=geometryPath(green);
function greenBreak(x,z){
    const dx=(x-greenCenter[0])/yardsToPlan,dz=(z-greenCenter[1])/yardsToPlan;
    const across=-fz*dx+fx*dz,forward=fx*dx+fz*dz;
    if(Math.abs(across)>32||Math.abs(forward)>35)return 0;
    let distance=0;
    if(!containsPoint(outline,x,z)){
        distance=Infinity;
        for(const ring of outline)for(let i=1;i<ring.length;i++){
            const [ax,az]=ring[i-1],sx=ring[i][0]-ax,sz=ring[i][1]-az;
            const lengthSquared=sx*sx+sz*sz;
            const t=lengthSquared?clamp(((x-ax)*sx+(z-az)*sz)/lengthSquared,0,1):0;
            distance=Math.min(distance,Math.hypot(x-ax-t*sx,z-az-t*sz)/yardsToPlan);
        }
    }
    // Replace the approach grade on the putting surface and blend through the collar.
    const approach=approachRise*ease((x-approachStart)/(greenCenter[0]-approachStart));
    return (approachRise-approach+(contour(across,forward)-contour(0,0))*.9144)*(1-ease(distance/4));
}

export const hole5={
    id:'springhaven-5',number:5,name:'The Springhaven Club - Hole 5',
    title:'The uphill dogleg',par:4,
    description:'Climb to a dogleg left. Take the open line toward the outside of the bend or carry the inside trees for a shorter approach.',
    about:'The tee pads, dogleg and approach bunkers follow the aerial. The 32-yard green and its breaks follow the yardage book. Intermediate elevations and bunker depths are estimated.',
    plan:{width:2048,height:655,metresPerUnit:k},
    bounds:{minX:110*k,maxX:2044*k,minZ:0,maxZ:650*k},
    airClearance:20,renderStep:.75,pathWidth:0,
    tees:[
        tee('1896','1896 (Black)',395,281,221),
        tee('rawlins','Rawlins (Blue)',368,389,242),
        tee('butler','Butler (Silver)',285,630,438),
        tee('dixon','Dixon (White)',228,863,448)
    ],
    greenAnchor:point(...greenCenter),
    pins:[{id:'center',name:'Center',...point(...greenCenter)}],
    aimPoints:[point(approachStart,437)],
    flyoverPoints:[[735,608],[1000,706],[1155,706],[1330,600],[1510,507]].map(([x,y])=>point(...aerial(x,y))),
    survey:{depthYards:32,actualFront:point(...survey(0,front)),
        carryYards:[[395,246,264,280,297,317],[368,228,247,265,282,301],
            [285,160,171,200,213,233],[228,105,117,147,160,179]]},
    shapes:{
        tee:aerialPath('M184 479 L236 491 L229 528 L178 513 Z M249 488 L393 520 L387 558 L242 530 Z M521 697 L570 697 L572 733 L522 731 Z M745 707 L789 698 L796 734 L750 743 Z'),
        fairway:aerialPath('M679 594 Q689 565 735 549 Q789 541 838 570 Q910 609 984 626 Q1063 647 1137 641 Q1214 645 1281 611 Q1330 588 1376 552 Q1405 540 1427 525 Q1451 510 1467 482 Q1491 456 1548 457 Q1595 455 1619 463 Q1644 474 1674 480 L1743 526 Q1710 562 1669 557 Q1635 554 1605 566 Q1545 593 1513 617 Q1486 628 1448 656 Q1390 703 1347 747 Q1311 783 1255 807 Q1204 831 1140 816 Q1065 809 1001 779 Q944 752 884 724 Q835 701 783 683 Q726 668 696 636 Q679 618 679 594 Z'),
        surround,
        green,
        sand:[
            aerialPath('M1333 518 Q1350 504 1356 490 Q1369 473 1387 479 Q1399 483 1392 496 Q1388 501 1404 506 Q1418 515 1418 538 Q1412 554 1392 549 Q1381 553 1366 542 Q1340 543 1331 531 Q1329 525 1333 518 Z'),
            aerialPath('M1484 590 Q1494 572 1515 562 Q1528 546 1540 549 Q1553 555 1542 573 Q1534 586 1545 596 Q1553 608 1545 618 Q1538 632 1519 617 Q1503 610 1484 590 Z'),
            ...greenSand
        ].join(' ')
    },
    scenery:{trees:[
        [736,212,11],[917,248,12],[1018,314,10],[1182,216,9],[1189,288,12],
        [1385,241,9],[932,541,12],[1340,556,12],[1516,433,10],[1667,406,8],
        [1809,369,8],[1674,88,8],[1756,33,11],[1913,74,9],
        [1989,132,10],[1998,247,12],[1945,347,10],
        [177,178,12],[212,278,12],[282,336,11],[369,341,13],[466,389,12],
        [514,441,11],[579,504,12],[694,548,11],[800,565,11],[1045,626,12]
    ].map(([x,z,height])=>({...point(x,z),height}))},
    terrain:{
        baseRipple:.07,rippleLength:50,bunkerDepth:.77,bunkerBlend:1.65,
        elevation(x,z){
            // The forward pads join the rise farther up the slope.
            const frontSide=ease((z-276)/142);
            const riseStart=463-28*frontSide;
            const riseEnd=805+29*frontSide;
            // The back tees sit below the surrounding holes. The first
            // fairway section comes back up to the shared course grade.
            const uphill=-fairwayRise*(1-ease((x-riseStart)/(riseEnd-riseStart)));
            const backTeeDrop=2*.3048*(1-ease((x-410)/185))*(1-ease((z-260)/120));
            const approach=approachRise*ease((x-approachStart)/(greenCenter[0]-approachStart));
            const backPad=2*.3048*ease((x-195)/55)*(1-ease((x-310)/14))*
                ease((z-155)/40)*(1-ease((z-245)/45));
            // The high edge sits outside the bunker, with a longer fall away from the green.
            const ridgeLine=84-.18*(x-1760);
            const greensideRidge=2*.3048*ease((x-1680)/55)*(1-ease((x-1815)/55))*
                ease((z-ridgeLine+66)/66)*(1-ease((z-ridgeLine)/15));
            return uphill-backTeeDrop+approach+backPad+greensideRidge+greenBreak(x,z);
        }
    },
    green:{front:survey(0,front)[0],depth:32*yardsToPlan,center:greenCenter,blend:[100,77],backToFrontRise:0},
    provisional:['Reference datum for printed tee elevation offsets','Bunker-floor depths','Terrain between survey readings'],
    sources:['Supplied Springhaven Hole 5 yardage-book pages','Supplied Hole 5 aerial','Prior tee and ridge playtests']
};
