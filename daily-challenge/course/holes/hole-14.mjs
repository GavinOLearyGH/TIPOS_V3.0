import {containsPoint, geometryPath, sampleGeometryPath} from '../../core/geometry.mjs';
import {clamp, ease, mix} from '../../core/physics.mjs';
import {createPuttingContours, createTerrainProfile, createTerrainRidges} from '../terrain-profile.mjs';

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
const sandRings=[leftSand,rightSand].map(path=>geometryPath(path));
const greenRings=geometryPath(green);
const front=book(544,929)[1];

// Downhill arrows in the upright book chart. Positive x points right
// and positive y points toward the green entrance.
const arrows=[
    [464,317,2.4,0,1],[544,355,2.5,-.32,1],[454,413,2.3,-.84,.65],
    [375,463,1.8,.60,1],[542,454,1.8,-.83,1],[476,517,1.2,1,.05],
    [552,568,2.5,-.75,1],[550,693,1.9,-.61,1],
    [628,748,2.7,-1,-.04],[552,806,1.7,-.56,1]
];
// Numbered hatch bands give slope magnitude. Their bearings follow the
// adjacent arrows and the direction of the shoulder into the green.
const bands=[
    [4.1,[[449,253,.44,1],[552,253,-.05,1],[650,263,-.32,1]]],
    [4.0,[[381,322,.49,1],[352,355,.83,1]]],
    [4.8,[[662,294,-.65,1],[719,317,-.81,1]]],
    [3.9,[[654,382,-1,.18],[664,415,-1,.32],[670,453,-1,.36]]],
    [3.7,[[327,544,.86,.65],[374,552,.86,.76],[423,571,1,.59]]],
    [3.5,[[474,613,1,.43],[485,656,1,.39],[484,702,1,.30]]],
    [3.4,[[679,520,-.74,1],[696,550,-.85,1]]],
    [4.8,[[639,610,-1,.45],[645,645,-1,.42],[645,679,-1,.41]]],
    [4.8,[[461,763,.83,1],[451,790,.68,1],[448,823,.56,1]]]
];
// Interpolate between the chart arrows at the center and back pin positions.
const pinGrades=[[535,514,1.9,-.40,1],[601,285,2.6,-.27,1]];
const readings=[...arrows,...pinGrades,...bands.flatMap(([degrees,band])=>
    band.map(([x,y,dx,dy])=>[x,y,degrees,dx,dy]))];
const puttingGrade=createPuttingContours(readings.map(([x,y,degrees,dx,dy])=>{
    const [across,forward]=book(x,y);
    const grade=Math.tan(degrees*Math.PI/180)/Math.hypot(dx,dy);
    return [across,forward,-dx*grade,dy*grade];
}),2.4,Math.tan(1.7*Math.PI/180));
const centerGrade=puttingGrade(0,0);

// Aerial-aligned elevation samples at -72, 0 and +72 plan units from
// the corridor center. Use the datum shared by the adjoining holes.
const elevationProfile=createTerrainProfile([
    [129,749,35.44,35.63,35.83],[220,535,35.24,35.43,35.51],
    [345,565,35.50,35.67,35.77],[470,590,35.38,35.57,35.73],
    [550,611,35.22,35.38,35.58],[640,607,35.10,35.21,35.42],
    [730,609,35.39,35.31,35.33],[820,610,35.40,35.14,35.37],
    [910,605,34.89,35.11,35.44],[1000,593,34.72,35,35.39],
    [1080,574,34.97,35.25,35.53],[1170,553,35.33,35.51,35.80],
    [1260,550,35.78,35.90,36.10],[1350,548,36.16,36.29,36.41],
    [1440,540,36.34,36.47,36.57],[1530,537,36.44,36.53,36.55],
    [1620,542,36.52,36.65,36.64],[1717,552,36.30,36.97,37.01]
]);
const elevationDatum=35.36;
const greenHeight=36.97-elevationDatum;
const greenLift=.18;
const fairwayRelief=createTerrainRidges(unit,[
    [587,611,1.48,9,5,.19],   // Opening curved rise
    [720,622,.93,8,5,.20],    // Diagonal before A
    [853,574,.78,8,5,.22],    // Road-side landing bank
    [876,642,1.38,8,4.5,.20], // Opposite bank at 180/182
    [959,586,1.07,9,5.5,.19], // Diagonal at 156/158
    [1054,568,1.46,9,5,.21],  // Transverse band at 134/136
    [1156,591,.82,8,4.7,.19], // Right at 111/113
    [1354,514,.81,8,5,.16],   // Left around 65/66
    [1548,536,1.40,6,3.4,.028] // Low shoulder at the entrance
]);
function platformGrade(x,z,across,forward){
    const [center,left,mid,right]=elevationProfile(x);
    const offset=z-center;
    const lateral=clamp(offset/72,-1,1);
    const crossGrade=(right-left)*lateral/2+(right+left-2*mid)*lateral**2/2;
    const coverage=(1-ease((Math.abs(offset)-67)/96))*(1-ease((x-1745)/105));
    const fairway=(mid+crossGrade-elevationDatum)*coverage+fairwayRelief(x,z);
    const edge=Math.max((Math.abs(across)-13)/9,(Math.abs(forward+1)-17)/11);
    const lift=greenLift*ease((forward+34)/15)*(1-ease((forward-16)/12))*(1-ease((Math.abs(across)-13)/10));
    if(edge>=1)return fairway+lift;
    const grade=greenHeight+(puttingGrade(across,forward)-centerGrade)*.9144;
    return mix(fairway,grade,1-ease(edge))+lift;
}

// Green-facing rims in book coordinates. Grass peaks just outside each sand
// edge and rolls back into the surround, clear of the open centre entrance.
function bankAt(stations,width){
    const line=createTerrainProfile(stations);
    return (a,f)=>{
        if(a<=stations[0][0]||a>=stations.at(-1)[0])return 0;
        const [edge,rise]=line(a),distance=(f-edge)*.9144;
        return rise*ease((distance+2.0)/2.5)*(1-ease((distance-.50)/width));
    };
}
const leftBank=bankAt([
    [-17.55,-19,0],[-16.5,-16.43,.16],[-15.5,-12.3,.27],[-15,-8.91,.30],
    [-14,-7.36,.31],[-13,-6.82,.38],[-12,-6.67,.36],[-11,-6.85,.33],
    [-10,-7.80,.29],[-9.55,-10.4,.19],[-9,-13.47,.27],[-8,-14.47,.22],[-7.22,-17.3,0]
],4.3);
const rightBank=bankAt([
    [7.6,-21,0],[8,-19.34,.21],[9,-16.21,.28],[10,-13.12,.33],[10.8,-11.6,.28],
    [11.4,-5.0,.33],[12,-3.95,.38],[13,-3.06,.36],[14,-2.68,.39],
    [15,-2.58,.36],[16,-2.69,.31],[17,-2.94,.30],[18,-3.4,.25],[19,-4.25,.13],[19.55,-6,0]
],4.65);
function rimDistance(rings,x,z){
    let best=Infinity;
    for(const ring of rings)for(let i=1;i<ring.length;i++){
        const [ax,az]=ring[i-1],dx=ring[i][0]-ax,dz=ring[i][1]-az,span=dx*dx+dz*dz;
        const t=span?clamp(((x-ax)*dx+(z-az)*dz)/span,0,1):0;
        best=Math.min(best,(x-ax-t*dx)**2+(z-az-t*dz)**2);
    }
    return Math.sqrt(best)*unit;
}
function elevation(x,z){
    const dx=(x-anchor[0])/yardsToPlan,dz=(z-anchor[1])/yardsToPlan;
    const a=-dx*sin+dz*cos,f=dx*cos+dz*sin;
    const platform=platformGrade(x,z,a,f);
    if(f<-25||f>7||Math.abs(a)<7||Math.abs(a)>21)return platform;
    const bank=leftBank(a,f)+rightBank(a,f);
    const grass=platform+(bank&&!containsPoint(greenRings,x,z)?bank*ease(rimDistance(greenRings,x,z)/1.5):0);
    const rings=sandRings[a<0?0:1];
    if(!containsPoint(rings,x,z))return grass;
    // Long, low sand benches and uphill faces with enough surface to read
    // from the approach. Keep the floor recessed without hiding the whole cut.
    const floor=(a<0?.63:.66)+.009*(f+15);
    return mix(grass,floor,ease(rimDistance(rings,x,z)/2.6));
}

const road='M765 0 Q1100 88 1339 233 Q1608 410 1950 563';
const greenAnchor=point(...anchor);
export const hole14={
    id:'springhaven-14',number:14,name:'The Springhaven Club - Hole 14',
    title:'Along Providence Road',par:4,
    description:'Place the tee shot in the wide landing area before the fairway tapers. Two greenside bunkers guard the narrow entrance.',
    about:'The tee distances and 33-yard green follow the Springhaven yardage book. The photo from the approach guides the rising run-up and visible sand faces.',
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
    terrain:{baseRipple:0,rippleLength:90,bunkerDepth:0,bunkerBlend:2.0,elevation},
    green:{front:onGreen(0,front)[0],depth:33*yardsToPlan,center:anchor,blend:[170,145],backToFrontRise:0}
};
