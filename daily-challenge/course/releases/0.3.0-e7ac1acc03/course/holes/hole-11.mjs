import {geometryPath, sampleGeometryPath} from '../../core/geometry.mjs';
import {clamp, ease, mix} from '../../core/physics.mjs';
import {createPuttingContours, createTerrainProfile, createTerrainRidges} from '../terrain-profile.mjs';

// Coordinates are traced on the Hole 11 aerial, with the fork as the
// common reference visible in the Hole 10 aerial.
const pin=[1708,538],back=[179,548];
const unit=454*.9144/Math.hypot(pin[0]-back[0],pin[1]-back[1]);
const yardsToPlan=.9144/unit;
const point=(x,z)=>({x:x*unit,z:z*unit});
function tee(id,name,yards,z){
    const x=pin[0]-Math.sqrt((yards*yardsToPlan)**2-(z-pin[1])**2);
    return {id,name,yards,...point(x,z)};
}

// Rotate the book trace into the aerial's approach direction. The scale
// follows the crosshair grid and the 28-yard front-to-back measurement.
const angle=-.16,cos=Math.cos(angle),sin=Math.sin(angle);
const book=(x,y)=>[(x-353+(360-y)*.008)*5/67,(360-y)*28/342];
function onGreen(across,forward){
    return [pin[0]+(forward*cos-across*sin)*yardsToPlan,pin[1]+(forward*sin+across*cos)*yardsToPlan];
}
const trace=path=>path.replace(/(\d+) (\d+)/g,(_,x,y)=>onGreen(...book(+x,+y)).map(v=>v.toFixed(3)).join(' '));
const green=trace('M354 544 Q301 525 278 497 Q260 474 247 415 Q235 378 232 337 Q227 287 250 255 Q295 201 351 202 Q398 205 432 225 Q459 242 467 280 Q478 336 479 388 Q486 452 468 487 Q449 523 400 540 Q375 548 354 544 Z');
const surround=trace('M352 564 Q291 548 262 513 Q241 487 224 422 Q210 371 209 332 Q204 278 232 242 Q286 180 351 180 Q406 182 446 205 Q479 225 489 276 Q500 339 502 386 Q508 461 490 499 Q468 540 408 559 Q377 570 352 564 Z');
const greenFront=book(354,544)[1];

// The updated chart is registered at the crosshair and the front and back
// depth marks. The five-yard grid gives the horizontal scale.
const chart=(x,y)=>[(x-532)*5/121,(578-y)*28/646];
const arrows=[
    [549,342,2.6,0,1],[440,402,1.7,-.35,1],[656,400,1.4,-.35,1],
    [573,445,2.6,-.45,1],[429,513,.6,-.62,1],[655,515,2.3,0,1],
    [576,555,2.1,-.54,1],[448,631,2.3,.91,1],[658,627,3,-.47,1],
    [575,674,1.7,-.23,1],[460,758,2,.86,1],[673,746,1.6,-.50,1],
    [586,806,1.3,.65,1]
];
// The 5.1° mark belongs to a continuous left shoulder. The adjacent
// downhill arrows give its inward, forward fall where it meets the green.
const leftShoulder=[
    [390,649,4.2,.98,1],[403,703,5.1,1,.71],[409,750,5.1,1,.59],
    [415,797,5.1,1,.74],[435,835,4.2,1,1]
];
const puttingGrade=createPuttingContours([...arrows,...leftShoulder].map(([x,y,degrees,dx,dy])=>{
    const [across,forward]=chart(x,y);
    const grade=Math.tan(degrees*Math.PI/180)/Math.hypot(dx,dy);
    return [across,forward,-dx*grade,dy*grade];
}),2.5,Math.tan(2.1*Math.PI/180));
const centerGrade=puttingGrade(0,0);

// Plan x and center z, followed by elevations at left edge, center and
// right edge. The two elevation datasets agree on the rise and the fall
// into the green. Reference the pad shared with Hole 18 to zero.
const elevationProfile=createTerrainProfile([
    [179,548,35.43,35.36,35.37],[253,548,35.69,35.64,35.55],
    [353,554,35.97,36.10,35.98],[510,558,36.59,36.61,36.59],
    [610,560,36.94,36.94,36.99],[720,562,37.24,37.29,37.34],
    [830,565,37.41,37.53,37.56],[940,568,37.25,37.39,37.71],
    [1050,569,37.19,37.47,37.64],[1160,570,37.52,37.77,37.93],
    [1270,570,37.65,38.57,38.47],[1380,569,37.70,38.83,38.80],
    [1490,568,37.73,38.21,38.11],[1590,550,37.62,37.64,37.62],
    [1708,538,37.77,37.29,37.08]
]);
const elevationDatum=35.36;
const greenHeight=37.29-elevationDatum;
const fairwayRelief=createTerrainRidges(unit,[
    [775,592,.37,11,6,.23],       // Opening right-hand bank
    [915,539,1.18,7,5.6,.19],    // Short of 208
    [1114,555,.92,9,5.5,.19],    // The diagonal at 162
    [1280,577,1.05,10,6,.22]     // Around the 93–117 markings
]);
const surroundRelief=createTerrainRidges(unit,[
    [256,718,-.48,11,4,.34],   // Left surround
    [561,210,1.09,10,4,.30],   // Back bank
    [849,612,.34,7,4.8,.24],   // Range-side mound
    [866,919,1.10,6,4.7,.20]   // Short-right mound
].map(([x,y,...ridge])=>[...onGreen(...chart(x,y)),...ridge]));
function terrainGrade(x,z){
    const [center,left,mid,right]=elevationProfile(x);
    const offset=z-center;
    const lateral=clamp(offset/80,-1,1);
    const crossGrade=(right-left)*lateral/2+(right+left-2*mid)*lateral**2/2;
    const coverage=(1-ease((Math.abs(offset)-74)/89))*(1-ease((x-1740)/132));
    const fairwayGrade=(mid+crossGrade-elevationDatum)*coverage+fairwayRelief(x,z);
    const dx=(x-pin[0])/yardsToPlan,dz=(z-pin[1])/yardsToPlan;
    const across=-sin*dx+cos*dz,forward=cos*dx+sin*dz;
    const edge=Math.max((Math.abs(across)-9.5)/8,(Math.abs(forward+1)-14)/10);
    const greenWeight=1-ease(edge);
    const grade=greenHeight+(puttingGrade(across,forward)-centerGrade)*.9144;
    return mix(fairwayGrade,grade,greenWeight)+surroundRelief(x,z)*(1-greenWeight);
}

const rangeBoundary='M1510 724 Q1615 690 1700 650 Q1770 615 1805 569 Q1850 516 1935 499 L2080 490';
const greenAnchor=point(...pin);
export const hole11={
    id:'springhaven-11',number:11,name:'The Springhaven Club - Hole 11',
    title:'The long straightaway',par:4,
    description:'A long, narrow par 4 with an open run-up to a sloping green. The practice-range boundary wraps around the right side of the approach.',
    about:'Four tee yardages and a 28-yard green follow the Springhaven yardage book. The fairway follows the elevation profile and marked rises in the yardage book. The green and its left shoulder use the book’s slope angles.',
    plan:{width:1920,height:1087,metresPerUnit:unit},
    bounds:{minX:112*unit,maxX:1940*unit,minZ:434*unit,maxZ:728*unit},
    airClearance:18,renderStep:.72,pathWidth:0,
    tees:[tee('1896','1896 (Black)',454,548),tee('rawlins','Rawlins (Blue)',437,545),
        tee('butler','Butler (Silver)',407,554),tee('dixon','Dixon (White)',398,553)],
    greenAnchor,
    pins:[{id:'center',name:'Center',...greenAnchor},
        {id:'front',name:'Front',...point(...onGreen(1,-10))},
        {id:'back',name:'Back',...point(...onGreen(0,9))}],
    aimPoints:[point(1060,557)],
    flyoverPoints:[[610,557],[915,568],[1220,567],[1470,556],[1610,543]].map(([x,z])=>point(x,z)),
    survey:{depthYards:28,actualFront:point(...onGreen(0,greenFront)),
        referenceAYards:[[454,332],[437,292],[407,279],[398,269]],gradeNote:'+3'},
    shapes:{
        // One continuous fork, with Hole 18 on the lower arm.
        tee:'M160 532 L288 532 L288 558 L241 559 L285 578 L275 603 L160 571 Z M329 542 L375 543 L374 567 L329 565 Z',
        fairway:'M551 556 Q556 517 621 506 Q735 486 846 500 Q951 512 1063 518 Q1160 524 1256 520 Q1359 523 1464 519 Q1541 519 1597 495 Q1635 477 1685 475 Q1745 469 1770 505 Q1790 547 1767 575 Q1745 599 1701 601 Q1599 607 1498 614 Q1331 621 1254 618 Q1138 620 1029 618 Q901 617 800 621 Q681 625 606 608 Q556 595 551 556 Z',
        surround,green,
        outOfBounds:rangeBoundary+' L2080 1160 L1510 1160 Z'
    },
    boundaryStakes:sampleGeometryPath(geometryPath(rangeBoundary)[0],17).map(({x,z})=>point(x,z)),
    scenery:{trees:[
        [405,469,11],[478,509,10],[557,468,13],[690,452,12],[788,464,11],
        [899,478,10],[1025,494,8],[1096,480,12],[1255,485,10],[1324,497,9],
        [1439,494,10],[1507,490,13],[1823,467,15],
        [240,636,10],[403,675,11],[545,635,12],[731,657,13],[795,661,13],
        [927,695,10],[1060,661,8],[1139,661,11],[1193,662,10],[1266,665,12],[1514,648,10]
    ].map(([x,z,height])=>({...point(x,z),height}))},
    terrain:{baseRipple:0,rippleLength:90,bunkerDepth:0,bunkerBlend:1,elevation:terrainGrade},
    green:{front:onGreen(0,greenFront)[0],depth:28*yardsToPlan,center:pin,blend:[120,100],backToFrontRise:0}
};
