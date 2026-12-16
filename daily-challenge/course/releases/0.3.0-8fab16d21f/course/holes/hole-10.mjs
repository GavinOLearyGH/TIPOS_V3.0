import {geometryPath, sampleGeometryPath} from '../../core/geometry.mjs';
import {clamp, ease, mix} from '../../core/physics.mjs';
import {bunkerGrassClearance,createBunkerProfile} from '../bunker-profile.mjs';
import {createPuttingContours, createTerrainProfile, createTerrainRidges} from '../terrain-profile.mjs';

// Hole 10 aerial coordinates. The scale keeps the 426-yard back marker and
// the book's measurements in the same metre-based world as the front nine.
const pin=[1707,563],back=[185,574];
const unit=426*.9144/Math.hypot(pin[0]-back[0],pin[1]-back[1]);
const yardsToPlan=.9144/unit;
const point=(x,z)=>({x:x*unit,z:z*unit});
function tee(id,name,yards,z){
    const x=pin[0]-Math.sqrt((yards*yardsToPlan)**2-(z-pin[1])**2);
    return {id,name,yards,...point(x,z)};
}

// Rectify the photographed green chart from the crosshair and the marked
// 33-yard depth. Its axis follows the final approach rather than the tee line.
const approachAngle=.22, cos=Math.cos(approachAngle), sin=Math.sin(approachAngle);
const book=(x,y)=>[(x-535-(838-y)*.024)*5/106,(482-y)*33/728];
function onGreen(across,forward){
    return [pin[0]+(forward*cos-across*sin)*yardsToPlan,pin[1]+(forward*sin+across*cos)*yardsToPlan];
}
const trace=path=>path.replace(/(\d+) (\d+)/g,(_,x,y)=>onGreen(...book(+x,+y)).map(v=>v.toFixed(3)).join(' '));
const green=trace('M534 835 Q477 822 428 783 Q354 735 321 648 Q289 565 265 455 Q238 367 249 290 Q257 250 333 193 Q442 109 541 110 Q647 107 740 177 Q832 239 849 306 Q865 357 827 453 Q803 531 778 627 Q763 699 739 763 Q701 832 595 836 Q562 839 534 835 Z');
const surround=trace('M534 850 Q473 841 418 796 Q338 747 305 651 Q270 552 249 460 Q219 359 232 285 Q240 240 321 180 Q435 91 542 93 Q653 93 748 162 Q851 234 866 301 Q886 355 845 459 Q823 533 794 630 Q780 704 754 770 Q718 847 601 852 Q562 856 534 850 Z');
const greenFront=book(534,838)[1];
const rightBoundary='M1595 680 Q1665 665 1730 657 L1890 655';

// Arrow origins in the green chart, with downhill bearings expressed in
// chart axes (+x right, +y toward the approach). The printed values are degrees.
const arrows=[
    [437,207,1.7,0,1],[547,181,2.6,0,1],[573,286,1.7,-.56,1],
    [451,312,1.7,-.21,1],[356,321,2.3,-.57,1],[351,435,1.1,.79,1],
    [447,423,1.3,0,1],[569,392,1.2,-.31,1],[708,372,3.5,-.58,1],
    [710,485,2.3,-.77,1],[570,500,1.7,0,1],[460,528,1.9,-.26,1],
    [365,545,2.6,1,.93],[458,614,1.8,-.81,1],[571,608,1.9,0,1],
    [706,592,1.7,-.70,1],[562,716,3.2,-.77,1],[709,271,1,-.62,1]
];
// Sample along the hatch arcs instead of assigning one bump to each number.
// The downhill directions follow the adjacent arrows and the faces of the bands.
const hatches=[
    [4.2,[[300,337,.82,1],[321,278,1,.66],[342,232,1,1]]],
    [4.5,[[634,187,-.40,1],[685,215,-.56,1],[730,236,-.65,1]]],
    [6.5,[[786,304,-1,.50],[787,352,-1,.54],[788,402,-1,.64]]],
    [5.0,[[379,675,0,1],[446,673,.22,1],[503,700,.56,1],[540,745,.50,1],[550,791,1,.38]]],
    [5.5,[[722,646,-.58,1],[673,677,-.74,1],[631,723,-1,.80],[608,776,-1,.50],[596,814,-1,.45]]]
];
// Interpolate between the centerline arrows at the existing front and back pins.
const pinGrades=[[539,681,2.3,-.36,1],[559,261,1.6,-.3,1]];
const readings=[...arrows,...pinGrades,...hatches.flatMap(([degrees,band])=>
    band.map(([x,y,dx,dy])=>[x,y,degrees,dx,dy]))];
const greenGrade=createPuttingContours(readings.map(([x,y,degrees,dx,dy])=>{
    const [across,forward]=book(x,y);
    const grade=Math.tan(degrees*Math.PI/180)/Math.hypot(dx,dy);
    return [across,forward,-dx*grade,dy*grade];
}),2.25,Math.tan(1.7*Math.PI/180));
const centerGrade=greenGrade(0,0);

// Plan position, crest bearing, half-length and cross-section width in metres,
// and height in metres. The unnumbered fairway marks constrain the shape.
const fairwayRelief=createTerrainRidges(unit,[
    [849,467,.98,9,6,.22],     // Opening fairway
    [1071,445,1.48,8.5,5.5,.23], // Beyond 167/164
    [1301,470,1.15,8,5.5,.20], // 99/95 crosshair beside the shared bunker
    [1500,489,1.97,8,5,.22],   // 47/45
    [1582,527,1.79,9,4.8,.20]  // Approach mouth beyond 23/22
]);
// Plan x and center z, then elevation in metres at the left shoulder,
// center and right shoulder. The shoulders are 85 plan units from center.
// ArcGIS Terrain3D samples were aligned to the clubhouse and bunker
// outlines and checked against Tilezen elevation tiles. The green retains its book fit.
const elevationProfile=createTerrainProfile([
    [185,574,40.08,39.48,39.22],[290,550,39.79,39.58,38.97],
    [510,514,37.88,37.93,37.91],[620,490,36.88,37.32,37.48],
    [720,474,36.36,36.69,37.05],[830,457,35.63,36.18,36.56],
    [940,447,35.06,35.79,36.18],[1050,447,34.81,35.41,35.91],
    [1160,452,35.08,35.23,35.64],[1270,463,35.26,35.22,35.50],
    [1380,479,34.75,35.13,35.26],[1480,488,34.48,34.80,34.94],
    [1570,514,34.33,34.43,34.58],[1640,539,34.35,34.39,34.42],
    [1707,563,34.62,34.39,34.26]
]);
const greenHeight=.55;
const elevationDatum=34.39-greenHeight;
function terrainGrade(x,z){
    const [center,left,mid,right]=elevationProfile(x);
    const offset=z-center;
    const acrossFairway=clamp(offset/85,-1,1);
    const lateral=(right-left)*acrossFairway/2+(right+left-2*mid)*acrossFairway**2/2;
    const coverage=(1-ease((Math.abs(offset)-85)/91))*
        (1-ease((x-1707)/130));
    const approach=mix(.36*ease((x-1510)/135),mid+lateral-elevationDatum,coverage)+fairwayRelief(x,z);
    const dx=(x-pin[0])/yardsToPlan,dz=(z-pin[1])/yardsToPlan;
    const across=-sin*dx+cos*dz,forward=cos*dx+sin*dz;
    const grade=greenHeight+(greenGrade(across,forward)-centerGrade)*.9144;
    const edge=Math.max((Math.abs(across-1)-15)/8,(Math.abs(forward)-17)/9);
    // Keep the chart fit on the playing surface but spread the transition
    // across the collar so the contour does not create a sharp outer seam.
    return mix(approach,grade,1-ease(edge));
}

const sand=[
    'M1627 488 Q1630 467 1646 462 Q1665 462 1673 472 Q1699 468 1725 480 Q1743 490 1723 503 Q1706 509 1694 500 Q1680 493 1669 506 Q1651 518 1635 507 Q1624 502 1627 488 Z',
    'M1627 596 Q1635 578 1653 587 Q1667 593 1673 603 Q1690 604 1696 617 Q1694 634 1679 634 Q1665 628 1656 620 Q1637 615 1627 607 Z'
];
const bunkerClearance=bunkerGrassClearance(green,unit,1.35);
const localBanks=[
    // The big short-left bunker needs a taller greenward shoulder and a
    // quieter tee-side entry. Its floor is broad, not a second deep bowl.
    createBunkerProfile(sand[0],unit,pin,{floor:(x,z)=>-.72+unit*(.010*(x-1655)-.006*(z-487)),
        face:2.35,lip:.51,crest:.42,width:3.5,entry:.105,entryWidth:2.6}),
    // The small right bunker already sits below its back edge. Keep that
    // depth and only define the grass crest along the green-facing side.
    createBunkerProfile(sand[1],unit,pin,{floor:(x,z)=>-.945+unit*(.008*(x-1651)+.006*(z-605)),
        face:2.10,lip:.19,crest:.30,width:2.55})
];
function bunkerClearanceNearGreen(x,z){
    const dx=(x-pin[0])/yardsToPlan,dz=(z-pin[1])/yardsToPlan;
    const across=-sin*dx+cos*dz;
    return bunkerClearance(x,z)*ease((Math.abs(across)-3.0)/3.5);
}
function elevation(x,z){
    return localBanks.reduce((grade,bank)=>bank.grade(x,z,grade,bunkerClearanceNearGreen),terrainGrade(x,z));
}

const greenAnchor=point(...pin);
export const hole10={
    id:'springhaven-10',number:10,name:'The Springhaven Club - Hole 10',
    title:'The turn',par:4,
    description:'A downhill dogleg right from beside the clubhouse. The fairway feeds toward the left bunker, and the green slopes back toward the approach.',
    about:'The fairway grade follows elevation data aligned to the aerial. The yardage book sets the local fairway ridges and the contours of the 33-yard green. Individual banks shape both greenside bunkers. The left fairway bunker is shared with Hole 3.',
    plan:{width:1920,height:1087,metresPerUnit:unit},
    bounds:{minX:100*unit,maxX:1890*unit,minZ:330*unit,maxZ:730*unit},
    airClearance:20,renderStep:.72,pathWidth:0,
    tees:[tee('1896','1896 (Black)',426,574),tee('rawlins','Rawlins (Blue)',400,550),
        tee('butler','Butler (Silver)',338,516),tee('dixon','Dixon (White)',330,514)],
    greenAnchor,
    pins:[{id:'center',name:'Center',...greenAnchor},
        {id:'front',name:'Front',...point(...onGreen(0,-9))},
        {id:'back',name:'Back',...point(...onGreen(2,10))}],
    aimPoints:[point(1115,461)],
    flyoverPoints:[[510,511],[730,470],[1090,453],[1360,469],[1550,510]].map(([x,z])=>point(x,z)),
    survey:{depthYards:33,actualFront:point(...onGreen(0,greenFront)),
        carryYards:[[426,299,334],[400,275,310],[338,212,247],[330,199,234]]},
    shapes:{
        tee:'M165 561 L204 560 L206 588 L166 589 Z M252 529 Q279 512 317 530 Q335 547 314 567 Q274 582 251 557 Z M475 501 L544 497 L547 526 L475 532 Z',
        fairway:'M680 476 Q681 429 730 408 Q835 369 982 374 Q1105 376 1217 398 Q1305 425 1399 431 Q1506 440 1590 465 Q1630 475 1664 497 Q1639 523 1649 554 Q1635 578 1590 558 Q1549 551 1491 536 Q1422 524 1354 513 Q1240 489 1152 501 Q1044 500 945 517 Q848 533 758 538 Q692 540 680 476 Z',
        surround,green,
        // The left fairway bunker is drawn and shaped by Hole 3.
        sand:sand.join(' '),
        outOfBounds:rightBoundary+' L2050 654 L2050 1087 L1595 1087 Z'
    },
    boundaryStakes:sampleGeometryPath(geometryPath(rightBoundary)[0],14).map(({x,z})=>point(x,z)),
    scenery:{trees:[
        [345,468,9],[446,447,8],[546,453,9],[617,394,11],[699,372,9],
        [783,358,12],[882,330,9],[1014,352,13],[1158,343,11],
        [393,602,11],[576,610,12],[658,565,11],[718,559,13],[791,572,10],
        [919,565,12],[1031,551,10],[1108,551,8],[1176,519,12],[1270,555,9],
        [1737,477,10],[1820,567,12],[1666,646,10],[1793,663,12],[1848,674,9]
    ].map(([x,z,height])=>({...point(x,z),height}))},
    terrain:{baseRipple:.05,rippleLength:75,bunkerDepth:0,bunkerBlend:2.2,elevation},
    green:{front:onGreen(0,greenFront)[0],depth:33*yardsToPlan,center:pin,blend:[120,100],backToFrontRise:0}
};
