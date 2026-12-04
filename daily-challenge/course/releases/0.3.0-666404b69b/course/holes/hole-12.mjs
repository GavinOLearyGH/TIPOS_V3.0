import {geometryPath, sampleGeometryPath} from '../../core/geometry.mjs';
import {ease, mix} from '../../core/physics.mjs';

// Aerial coordinates, registered beside the 11th green in the connected view.
const pin=[1717,522],back=[184,533];
const unit=515*.9144/Math.hypot(pin[0]-back[0],pin[1]-back[1]);
const yardsToPlan=.9144/unit;
const point=(x,z)=>({x:x*unit,z:z*unit});
function tee(id,name,yards,z){
    const x=pin[0]-Math.sqrt((yards*yardsToPlan)**2-(z-pin[1])**2);
    return {id,name,yards,...point(x,z)};
}

// Rectify the photographed book grid using the 25-yard depth line.
const angle=-.34,cos=Math.cos(angle),sin=Math.sin(angle);
const book=(x,y)=>[(x-598-(y-476)*.015)*5/99,(476-y)*25/490];
function onGreen(across,forward){
    return [pin[0]+(forward*cos-across*sin)*yardsToPlan,pin[1]+(forward*sin+across*cos)*yardsToPlan];
}
const trace=path=>path.replace(/(\d+) (\d+)/g,(_,x,y)=>onGreen(...book(+x,+y)).map(v=>v.toFixed(3)).join(' '));
const green=trace('M478 731 Q415 733 375 683 Q339 636 317 559 Q300 501 317 449 Q327 404 370 382 Q430 349 499 327 Q562 305 613 281 Q689 238 730 236 Q773 234 824 277 Q874 314 893 359 Q911 400 887 448 Q860 496 811 544 Q764 590 707 622 Q649 653 629 686 Q609 713 543 727 Q500 734 478 731 Z');
const surround=trace('M478 754 Q401 751 357 700 Q318 646 294 566 Q278 501 295 442 Q306 389 359 362 Q416 329 490 306 Q549 284 601 259 Q685 215 727 214 Q783 211 839 261 Q891 301 913 349 Q934 398 907 460 Q880 513 829 561 Q779 609 722 641 Q665 673 648 700 Q625 735 547 750 Q498 755 478 754 Z');
const front=book(602,728)[1];

const gradients=[
    [-10.406,-.153,.01783,-.01637],[-6.177,2.347,.00699,.02526],
    [.015,4.439,-.00681,.01393],[8.904,4.388,-.01641,.03871],
    [5.037,2.500,-.02817,.01027],[11.405,2.755,-.04148,-.00829],
    [.626,1.327,-.00864,-.01052],[-5.969,-.663,-.00098,.00434],
    [8.483,-.153,-.02156,.00126],[4.961,-2.602,.01799,-.01604],
    [.624,-5.612,.00919,.01345],[-5.924,-7.806,.01384,.01128],
    [-10.223,-4.796,-.01209,-.01115],[-8.722,-9.184,.03249,.04221],
    [5.111,7.449,-.01633,.03828],[9.967,7.959,-.00260,.03124]
];
function puttingGrade(across,forward){
    let height=0;
    for(const [x,z,riseAcross,riseForward] of gradients){
        const dx=across-x,dz=forward-z;
        height+=(riseAcross*dx+riseForward*dz)*Math.exp(-(dx*dx+dz*dz)/(2*2.45**2));
    }
    return height*.9144;
}
const centerGrade=puttingGrade(0,0);
function terrainGrade(x,z){
    // An estimated downhill opening settles into the layup and rises into
    // the green complex. The book's +2 note has no confirmed datum.
    const fairwayGrade=.72*(1-ease((x-430)/490))+.30*ease((x-1455)/235);
    const dx=(x-pin[0])/yardsToPlan,dz=(z-pin[1])/yardsToPlan;
    const across=-sin*dx+cos*dz,forward=cos*dx+sin*dz;
    const edge=Math.max((Math.abs(across)-15)/9,(Math.abs(forward)-13)/11);
    if(edge>=1)return fairwayGrade;
    return mix(fairwayGrade,.60+puttingGrade(across,forward)-centerGrade,1-ease(edge));
}

const roadBoundary='M82 489 L129 544 L219 623 L350 727 L470 831 L617 997 L730 1112';
const greenAnchor=point(...pin);
const fairwayBunkers=[
    'M820 545 Q827 533 838 529 Q849 525 860 532 Q871 526 882 527 Q888 534 880 544 Q873 553 864 552 Q853 552 849 562 Q843 576 831 566 Q810 559 816 551 Z',
    'M980 634 Q981 619 992 616 Q1002 612 1012 620 Q1019 625 1018 635 Q1026 637 1037 640 Q1043 645 1037 652 Q1029 660 1015 652 Q1009 653 1004 660 Q996 667 985 660 Q976 653 980 634 Z',
    'M1079 530 Q1085 516 1098 518 Q1113 519 1114 533 Q1115 542 1119 550 Q1124 559 1115 565 Q1103 575 1092 565 Q1083 559 1081 546 Z'
];

export const hole12={
    id:'springhaven-12',number:12,name:'The Springhaven Club - Hole 12',
    title:'The staggered bunkers',par:5,
    description:'Three staggered fairway bunkers set up a choice between going for the green in two and laying up for a wedge. Two bunkers guard a shallow, wide green.',
    about:'The tee distances, bunker references and 25-yard green follow the Springhaven yardage book. The grade outside the green and the bunker depths are estimated.',
    plan:{width:1920,height:1087,metresPerUnit:unit},
    bounds:{minX:115*unit,maxX:1860*unit,minZ:450*unit,maxZ:730*unit},
    airClearance:20,renderStep:.72,pathWidth:0,
    tees:[tee('1896','1896 (Black)',515,533),tee('rawlins','Rawlins (Blue)',500,550),
        tee('butler','Butler (Silver)',448,585),tee('dixon','Dixon (White)',439,587)],
    greenAnchor,
    pins:[{id:'center',name:'Center',...greenAnchor},
        {id:'frontLeft',name:'Front left',...point(...onGreen(-6,-8))},
        {id:'backRight',name:'Back right',...point(...onGreen(7,7))}],
    aimPoints:[point(885,590),point(1405,588)],
    flyoverPoints:[[585,572],[846,589],[1035,579],[1260,598],[1460,582],[1635,526]].map(([x,z])=>point(x,z)),
    survey:{depthYards:25,actualFront:point(...onGreen(0,front)),
        layup:point(1407,566),
        referenceYards:[[515,231,262,287,293,311],[500,221,252,277,283,301],
            [448,170,199,224,232,249],[439,157,186,211,219,236]],gradeNote:'+2'},
    shapes:{
        tee:'M169 521 L201 521 L199 545 L169 545 Z M202 531 L275 535 L273 573 L201 568 Z M360 575 L421 576 L420 601 L359 598 Z',
        fairway:'M545 589 Q553 550 610 534 Q713 516 782 533 Q806 538 823 554 Q840 575 870 558 Q935 534 994 543 Q1048 542 1074 554 Q1101 578 1122 551 Q1169 536 1250 533 Q1353 532 1471 500 Q1540 479 1608 473 Q1662 472 1701 486 Q1742 511 1729 546 Q1712 567 1676 562 Q1642 552 1617 581 Q1574 619 1492 633 Q1411 653 1332 657 Q1205 669 1119 667 Q1064 666 1034 652 Q1011 629 983 650 Q946 669 896 664 Q835 657 769 645 Q657 656 601 636 Q552 623 545 589 Z',
        green,surround,
        sand:[...fairwayBunkers,
            'M1644 479 Q1641 470 1653 465 Q1665 458 1680 462 Q1691 462 1702 458 Q1715 458 1720 466 Q1721 474 1708 474 Q1692 473 1685 479 Q1675 487 1660 489 Q1649 489 1644 479 Z',
            'M1644 543 Q1647 532 1660 537 Q1675 539 1684 551 Q1690 560 1699 566 Q1706 576 1692 580 Q1677 582 1669 575 Q1664 568 1652 568 Q1640 564 1644 543 Z'
        ].join(' '),
        outOfBounds:roadBoundary+' L720 1450 L-100 1450 L-100 489 Z'
    },
    boundaryStakes:sampleGeometryPath(geometryPath(roadBoundary)[0],24).map(({x,z})=>point(x,z)),
    scenery:{trees:[
        [346,500,14],[428,523,9],[617,493,11],[695,476,12],[756,520,9],[974,496,12],
        [1011,502,10],[1186,491,11],[1255,514,10],[1338,492,11],[1450,482,13],
        [1550,457,11],[1636,443,14],[1786,453,9],
        [272,649,9],[422,663,12],[499,652,12],[628,674,11],[811,687,10],[905,714,13],
        [1019,728,10],[1157,706,11],[1247,705,13],[1369,687,9],[1463,683,11],
        [1561,659,12],[1683,616,10]
    ].map(([x,z,height])=>({...point(x,z),height}))},
    terrain:{baseRipple:0,rippleLength:90,bunkerDepth:1.10,bunkerBlend:2.1,elevation:terrainGrade},
    green:{front:onGreen(0,front)[0],depth:25*yardsToPlan,center:pin,blend:[125,120],backToFrontRise:0}
};
