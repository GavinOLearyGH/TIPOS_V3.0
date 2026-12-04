import {geometryPath, sampleGeometryPath} from '../../core/geometry.mjs';
import {ease, mix} from '../../core/physics.mjs';

// Aerial coordinates, registered against the neighboring Hole 12 bunkers.
const anchor=[1717,552],back=[129,749];
const unit=368*.9144/Math.hypot(anchor[0]-back[0],anchor[1]-back[1]);
const yardsToPlan=.9144/unit;
const point=(x,z)=>({x:x*unit,z:z*unit});
function tee(id,name,yards,z){
    const x=anchor[0]-Math.sqrt((yards*yardsToPlan)**2-(z-anchor[1])**2);
    return {id,name,yards,...point(x,z)};
}

// Use the book's 33-yard depth and crosshair to place the putting surface.
const angle=.10,cos=Math.cos(angle),sin=Math.sin(angle);
const book=(x,y)=>[(x-535-(y-514)*.015)*5/115,(514-y)*33/756];
function onGreen(across,forward){
    return [anchor[0]+(forward*cos-across*sin)*yardsToPlan,anchor[1]+(forward*sin+across*cos)*yardsToPlan];
}
const trace=path=>path.replace(/(\d+) (\d+)/g,(_,x,y)=>onGreen(...book(+x,+y)).map(v=>v.toFixed(3)).join(' '));
const green=trace('M544 929 Q489 929 455 889 Q416 841 391 771 Q359 671 329 609 Q318 579 300 558 Q278 535 284 463 Q280 393 313 343 Q366 272 429 223 Q483 178 555 176 Q653 169 720 215 Q783 263 809 368 Q827 415 807 460 Q779 536 754 609 Q725 693 704 774 Q690 833 683 867 Q669 914 608 925 Q575 932 544 929 Z');
const surround=trace('M544 947 Q480 947 441 902 Q398 851 374 777 Q341 676 312 614 Q299 583 282 562 Q260 534 268 462 Q261 390 299 333 Q352 258 417 209 Q477 161 554 160 Q655 154 730 201 Q797 252 825 362 Q845 414 823 467 Q795 543 771 616 Q742 701 720 780 Q706 841 700 872 Q686 931 613 944 Q579 951 544 947 Z');
const leftSand=trace('M198 710 Q211 672 254 667 Q297 664 310 698 Q322 745 326 800 Q331 834 355 845 Q380 857 373 907 Q369 956 357 990 Q345 1025 286 1039 Q235 1050 197 1022 Q154 997 141 959 Q128 930 152 903 Q177 876 188 845 Q199 820 187 762 Q181 735 198 710 Z');
const rightSand=trace('M804 619 Q824 576 875 573 Q930 574 963 601 Q990 622 986 666 Q981 730 972 772 Q967 797 938 818 Q914 843 916 896 Q919 926 950 948 Q974 969 968 1005 Q956 1039 899 1048 Q845 1049 812 1026 Q792 1006 754 1014 Q711 1022 718 978 Q721 952 744 944 Q738 919 750 876 Q771 808 785 769 Q790 744 806 754 Q778 720 793 663 Q795 640 804 619 Z');
const front=book(544,929)[1];

// Broad fall toward the entrance, with local cross-breaks and steeper shoulders.
const breaks=[
    [-7,8,2.6,-.017,.000],[-3,9,2.8,.001,.007],[.7,7,2.7,.006,.005],
    [-3,4,2.5,.015,-.003],[-7,2,2.4,-.013,-.005],[.4,2.4,2.6,.013,-.004],
    [-3,0,2.3,-.015,-.018],[1,-2.5,2.7,.017,.001],[1,-8,2.7,.011,-.004],
    [3.8,-10,2.5,.022,-.014],[1,-13,2.7,.007,-.004],
    [-4,-11,2.4,-.021,.014],[5,-5,2.4,.031,.008],[6,9,2.4,.026,.015],
    [1,11,2.6,.000,.022],[-7.5,7,2.4,-.023,.010]
];
function puttingGrade(across,forward){
    let height=.019*forward;
    for(const [x,z,width,gx,gz] of breaks){
        const dx=across-x,dz=forward-z;
        height+=(gx*dx+gz*dz)*Math.exp(-(dx*dx+dz*dz)/(2*width*width));
    }
    return height*.9144;
}
const centerGrade=puttingGrade(0,0);
function elevation(x,z){
    const dx=(x-anchor[0])/yardsToPlan,dz=(z-anchor[1])/yardsToPlan;
    const across=-dx*sin+dz*cos,forward=dx*cos+dz*sin;
    const fairway=.34*ease((x-800)/610);
    const edge=Math.max((Math.abs(across)-13)/9,(Math.abs(forward+1)-17)/11);
    if(edge>=1)return fairway;
    return mix(fairway,.62+puttingGrade(across,forward)-centerGrade,1-ease(edge));
}

const road='M765 0 Q1100 88 1339 233 Q1608 410 1950 563';
const greenAnchor=point(...anchor);
export const hole14={
    id:'springhaven-14',number:14,name:'The Springhaven Club - Hole 14',
    title:'Along Providence Road',par:4,
    description:'Place the tee shot in the wide landing area before the fairway tapers. Two greenside bunkers guard the narrow entrance.',
    about:'The tee distances and 33-yard green follow the Springhaven yardage book. Bunker depths and elevations away from the green are estimates.',
    plan:{width:1920,height:1087,metresPerUnit:unit},
    bounds:{minX:75*unit,maxX:1915*unit,minZ:395*unit,maxZ:850*unit},
    airClearance:18,renderStep:.66,pathWidth:0,
    tees:[tee('1896','1896 (Black)',368,749),tee('rawlins','Rawlins (Blue)',343,535),
        tee('butler','Butler (Silver)',337,535),tee('dixon','Dixon (White)',330,533)],
    greenAnchor,
    pins:[{id:'center',name:'Center',...greenAnchor},
        {id:'front',name:'Front',...point(...onGreen(0,-12))},
        {id:'back',name:'Back',...point(...onGreen(3,10))}],
    aimPoints:[point(1070,573)],
    flyoverPoints:[[550,609],[875,606],[1170,558],[1465,539]].map(([x,z])=>point(x,z)),
    survey:{depthYards:33,actualFront:point(...onGreen(0,front)),
        referenceYards:[[368,211,261,329],[343,189,236,309],[330,166,216,286]],gradeNote:'+1'},
    shapes:{
        tee:'M105 724 L132 714 L155 784 L127 794 Z M181 537 Q180 507 206 502 Q259 490 273 512 Q294 526 291 546 Q283 570 247 568 Q207 572 193 562 Q181 554 181 537 Z',
        fairway:'M513 600 Q534 555 591 535 Q671 506 780 533 Q882 549 1000 512 Q1135 471 1269 468 Q1426 468 1543 490 Q1612 497 1678 516 Q1697 538 1680 564 Q1654 581 1587 583 Q1479 589 1399 596 Q1303 611 1190 639 Q1033 659 899 679 Q763 694 673 691 Q573 693 531 653 Q508 629 513 600 Z',
        green,surround,sand:[leftSand,rightSand].join(' '),
        outOfBounds:road+' L2100 563 L2100 -125 L765 -125 Z'
    },
    boundaryStakes:sampleGeometryPath(geometryPath(road)[0],22).map(({x,z})=>point(x,z)),
    scenery:{trees:[
        [303,450,11],[471,438,14],[638,423,11],[850,493,12],[965,472,13],[1060,447,12],
        [1223,433,12],[1320,435,9],[1425,445,13],[1520,457,12],[1633,460,13],[1900,587,11],
        [259,658,9],[623,744,11],[690,721,9],[868,735,12],[1032,706,10],[1150,714,11],
        [1285,673,12],[1390,639,15],[1545,631,10],[1710,661,12],[1805,655,11]
    ].map(([x,z,height])=>({...point(x,z),height}))},
    terrain:{baseRipple:0,rippleLength:90,bunkerDepth:1.05,bunkerBlend:2.0,elevation},
    green:{front:onGreen(0,front)[0],depth:33*yardsToPlan,center:anchor,blend:[170,145],backToFrontRise:0}
};
