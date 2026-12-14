import {containsPoint, geometryPath, sampleGeometryPath} from '../../core/geometry.mjs';
import {clamp, ease, mix} from '../../core/physics.mjs';
import {bunkerGrassClearance,createBunkerProfile} from '../bunker-profile.mjs';
import {createPuttingContours, createTerrainProfile, createTerrainRidges} from '../terrain-profile.mjs';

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

// Interior arrow positions on the rectified book chart. Bearings are
// downhill in chart axes, where +x is right and +y is toward the approach.
const arrows=[
    [388,478,1.6,-.65,-1],[482,490,.2,.62,-1],[474,430,2.2,-.43,1],
    [598,388,1.5,.50,1],[607,450,.9,.57,-1],[695,429,1.3,1,0],
    [773,390,1.7,.60,1],[825,422,1.8,1,-.38],[775,476,1.9,.52,-1],
    [694,523,2.2,-.92,-1],[610,589,1.3,-.48,1],[482,627,1.3,.41,1],
    [397,573,1.2,0,-1]
];
// The 5° front-left shoulder and two back bands are numbered in degrees.
// The front-right band has no number; it follows the adjacent 2.2° arrow.
const bands=[
    [5,[[384,601,1,-.48],[416,646,1,-.20],[426,674,1,-.18],[434,704,1,-.38]]],
    [3.2,[[646,316,.55,1],[694,336,.40,1],[733,342,.15,1]]],
    [2.9,[[754,315,.62,1],[794,325,.42,1],[828,346,.16,1]]],
    [2.2,[[649,653,-.66,-1],[686,599,-.86,-1],[731,562,-.95,-1],[774,534,-.58,-1]]]
];
const readings=[...arrows,...bands.flatMap(([degrees,band])=>
    band.map(([x,y,dx,dy])=>[x,y,degrees,dx,dy]))];
const puttingGrade=createPuttingContours(readings.map(([x,y,degrees,dx,dy])=>{
    const [across,forward]=book(x,y);
    const grade=Math.tan(degrees*Math.PI/180)/Math.hypot(dx,dy);
    return [across,forward,-dx*grade,dy*grade];
}),2.55,0);
const centerGrade=puttingGrade(0,0);

// Plan x, center z and the elevations across the corridor at offsets of
// -70, 0 and +70 plan units. The surface uses Hole 11's elevation datum.
// The coverage fades across the rough where adjacent holes share the mesh.
const elevationProfile=createTerrainProfile([
    [184,533,36.02,36.07,36.10],[236,550,36.72,36.76,36.77],
    [272,552,36.73,36.76,36.80],[390,586,37.29,37.30,37.31],
    [510,582,37.88,37.99,37.31],[585,587,37.62,37.53,37.20],
    [685,587,37.52,37.31,37.00],[780,588,37.41,37.01,36.54],
    [870,597,37.24,36.77,36.20],[960,596,37.09,36.62,36.14],
    [1050,590,36.90,36.58,36.23],[1140,594,36.84,36.47,36.05],
    [1230,595,36.89,36.46,36.20],[1320,596,36.90,36.51,36.16],
    [1410,590,36.94,36.70,36.40],[1490,575,36.77,36.64,36.50],
    [1560,556,36.74,36.65,36.54],[1635,522,36.74,36.66,36.56],
    [1717,522,36.77,36.75,36.62]
]);
const elevationDatum=35.36;
const greenHeight=36.75-elevationDatum;
const fairwayRelief=createTerrainRidges(unit,[
    [746,624,.50,8,5.4,.20],     // Opening right bank, short of A
    [875,569,1.42,8,5,.21],      // Inside of the A bunker
    [927,611,1.02,9,5.2,.19],    // Right half between A and B
    [981,605,-.52,9,4.5,.19],    // Grass bank beside B/C
    [1103,574,.58,8,4.5,.20],    // Grass bank beside D/E
    [1178,596,1.65,10,5.5,.24],  // Layup band beyond E
    [1300,572,.91,9,5.4,.18],    // Below the upper crosshair
    [1460,535,.90,8,5,.20],      // Left shoulder above the crosshair
    [1557,579,1.20,8,5.4,.21],   // Right approach bank
    [1628,520,1.37,6,3.8,.045]   // Low shoulder at the open entrance
]);
function baseGrade(x,z){
    const [center,left,mid,right]=elevationProfile(x);
    const offset=z-center;
    const lateral=clamp(offset/70,-1,1);
    const crossGrade=(right-left)*lateral/2+(right+left-2*mid)*lateral**2/2;
    const coverage=(1-ease((Math.abs(offset)-68)/84))*(1-ease((x-1740)/109));
    const fairwayGrade=(mid+crossGrade-elevationDatum)*coverage+fairwayRelief(x,z);
    const dx=(x-pin[0])/yardsToPlan,dz=(z-pin[1])/yardsToPlan;
    const across=-sin*dx+cos*dz,forward=cos*dx+sin*dz;
    const edge=Math.max((Math.abs(across)-15)/9,(Math.abs(forward)-13)/11);
    if(edge>=1)return fairwayGrade;
    const grade=greenHeight+(puttingGrade(across,forward)-centerGrade)*.9144;
    return mix(fairwayGrade,grade,1-ease(edge));
}

const roadBoundary='M82 489 L129 544 L219 623 L350 727 L470 831 L617 997 L730 1112';
const greenAnchor=point(...pin);
const fairwayBunkers=[
    'M820 545 Q827 533 838 529 Q849 525 860 532 Q871 526 882 527 Q888 534 880 544 Q873 553 864 552 Q853 552 849 562 Q843 576 831 566 Q810 559 816 551 Z',
    'M980 634 Q981 619 992 616 Q1002 612 1012 620 Q1019 625 1018 635 Q1026 637 1037 640 Q1043 645 1037 652 Q1029 660 1015 652 Q1009 653 1004 660 Q996 667 985 660 Q976 653 980 634 Z',
    'M1079 530 Q1085 516 1098 518 Q1113 519 1114 533 Q1115 542 1119 550 Q1124 559 1115 565 Q1103 575 1092 565 Q1083 559 1081 546 Z'
];
const leftGreenSand='M1644 479 Q1641 470 1653 465 Q1665 458 1680 462 Q1691 462 1702 458 Q1715 458 1720 466 Q1721 474 1708 474 Q1692 473 1685 479 Q1675 487 1660 489 Q1649 489 1644 479 Z';
const rightGreenSand='M1644 543 Q1647 532 1660 537 Q1675 539 1684 551 Q1690 560 1699 566 Q1706 576 1692 580 Q1677 582 1669 575 Q1664 568 1652 568 Q1640 564 1644 543 Z';
const rightGreenSandRings=geometryPath(rightGreenSand),greenRings=geometryPath(green);

// Rear edge stations are transverse position, along-line edge, and bank rise.
// The crest stays on the grass, just above the sand face. A broad outer slope
// carries the bank into the fairway or surround without raising the entry lip.
function rearBank(x0,z0,angle,stations,backWidth){
    const c=Math.cos(angle),s=Math.sin(angle),shape=createTerrainProfile(stations);
    return (x,z)=>{
        if(Math.abs(x-x0)>85||Math.abs(z-z0)>65)return 0;
        const dx=x-x0,dz=z-z0,across=-dx*s+dz*c;
        if(across<=stations[0][0]||across>=stations.at(-1)[0])return 0;
        const [edge,rise]=shape(across),distance=(dx*c+dz*s-edge)*unit;
        const crest=.48;
        return rise*ease((distance+1.65)/(1.65+crest))*(1-ease((distance-crest)/backWidth));
    };
}
const rightFairwayBank=rearBank(1006,638,-.09,[
    [-23,0,0],[-18,6.9,.54],[-12,11.5,.67],[-6,12.6,.48],
    [0,17.6,.60],[6,31.8,.75],[11,33.1,.58],[16,30.5,.64],[20,24,0]
],5.8);
const leftFairwayBank=rearBank(1102,542,.08,[
    [-23,1,0],[-18,8.1,.34],[-11,11.1,.49],[-4,12.8,.37],
    [3,15.6,.46],[11,19.7,.52],[18,18.4,.41],[24,12.4,.23],[28,3,0]
],5.3);
const rightGreensideBank=rearBank(1671,556,-.55,[
    [-28,-6,0],[-21,1.7,.14],[-14,7.9,.22],[-7,11.6,.24],
    [0,13.4,.34],[7,14.1,.48],[14,15.4,.36],[22,18.1,.43],[28,18.2,.24],[32.5,14,0]
],4.8);

const leftGreensideClearance=bunkerGrassClearance(green,unit,1.65);
const firstLeftBank=createBunkerProfile(fairwayBunkers[0],unit,pin,{
    floor:(x,z)=>.715+unit*(-.013*(x-839)+.003*(z-549)),face:2.12,
    lip:.31,crest:.37,width:3.15,entry:.045
});
const leftGreensideBank=createBunkerProfile(leftGreenSand,unit,pin,{
    floor:(x,z)=>.30+unit*(.008*(x-1666)-.006*(z-474)),face:2.02,
    lip:.25,crest:.27,width:2.15,entry:.022
});

function rimDistance(rings,x,z){
    let best=Infinity;
    for(const ring of rings)for(let i=1;i<ring.length;i++){
        const [ax,az]=ring[i-1],dx=ring[i][0]-ax,dz=ring[i][1]-az;
        const span=dx*dx+dz*dz;
        const t=span?clamp(((x-ax)*dx+(z-az)*dz)/span,0,1):0;
        best=Math.min(best,(x-ax-t*dx)**2+(z-az-t*dz)**2);
    }
    return Math.sqrt(best)*unit;
}
function inRightGreenSand(x,z){
    return x>1640&&x<1707&&z>531&&z<583&&containsPoint(rightGreenSandRings,x,z);
}
function terrainGrade(x,z){
    const base=baseGrade(x,z)+rightFairwayBank(x,z)+leftFairwayBank(x,z);
    const bank=rightGreensideBank(x,z);
    const clearance=bank?(containsPoint(greenRings,x,z)?0:ease(rimDistance(greenRings,x,z)/1.8)):0;
    const grade=leftGreensideBank.grade(x,z,firstLeftBank.grade(x,z,base+bank*clearance),leftGreensideClearance);
    if(!inRightGreenSand(x,z))return grade;
    // The raised shoulder wraps to a broad sand floor rather than tipping the
    // entire bunker toward the green. The lower approach-side entry remains.
    const floor=.46+(x-1668)*unit*.008+(z-553)*unit*.005;
    return mix(grade,floor,ease(rimDistance(rightGreenSandRings,x,z)/2.35));
}

export const hole12={
    id:'springhaven-12',number:12,name:'The Springhaven Club - Hole 12',
    title:'The staggered bunkers',par:5,
    description:'Three staggered fairway bunkers set up a choice between going for the green in two and laying up for a wedge. Two bunkers guard a shallow, wide green.',
    about:'The tee distances, bunker references and 25-yard green follow the Springhaven yardage book. Photo references guide the fairway bunker banks and the rise onto the green.',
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
        sand:[...fairwayBunkers,leftGreenSand,rightGreenSand].join(' '),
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
    terrain:{baseRipple:0,rippleLength:90,bunkerDepth:1.10,bunkerBlend:2.1,elevation:terrainGrade,
        bunkerDepthAt:(x,z)=>inRightGreenSand(x,z)||firstLeftBank.contains(x,z)||leftGreensideBank.contains(x,z)?0:undefined},
    green:{front:onGreen(0,front)[0],depth:25*yardsToPlan,center:pin,blend:[125,120],backToFrontRise:0}
};
