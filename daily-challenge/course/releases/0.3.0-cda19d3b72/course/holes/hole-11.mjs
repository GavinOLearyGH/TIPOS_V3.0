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

// Plan x and center z, followed by elevations at left edge, center and
// right edge. Keep a rise but soften the crown that hides the green after a drive.
const elevationProfile=createTerrainProfile([
    [179,548,35.43,35.36,35.37],[253,548,35.69,35.64,35.55],
    [353,554,35.97,36.10,35.98],[510,558,36.59,36.61,36.59],
    [610,560,36.94,36.94,36.99],[720,562,37.24,37.29,37.34],
    [830,565,37.41,37.53,37.56],[940,568,37.25,37.39,37.71],
    [1050,569,37.19,37.47,37.64],[1160,570,37.50,37.65,37.77],
    [1270,570,37.55,37.86,37.95],[1380,569,37.61,37.98,38.02],
    [1490,568,37.63,37.79,37.87],[1590,550,37.50,37.48,37.53],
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
// The contours are raised landforms. Build them continuously across the
// mow line instead of multiplying the mounds by an inverse green mask.
const sideMounds=createTerrainRidges(unit,[
    [-11.1,-6.2,angle+.08,6.4,3.1,.47], // Front-left shoulder spills onto green
    [13.2,-.9,angle,3.6,3.0,.40],       // Rounded middle-right mound
    [13.1,-14.1,angle-.1,3.0,2.45,.29]  // Separate short-right mound
].map(([across,forward,...ridge])=>[...onGreen(across,forward),...ridge]));
const greenProfile=createTerrainProfile([
    [-40,greenHeight+.29],[-29,greenHeight-.02],[-19,greenHeight-.42],
    [-15,greenHeight-.49],[-10,greenHeight-.335],[0,greenHeight],
    [15,greenHeight+.50],[20,greenHeight+.54],[30,greenHeight+.30]
]);
function greenCoords(x,z){
    const dx=(x-pin[0])/yardsToPlan,dz=(z-pin[1])/yardsToPlan;
    return [-sin*dx+cos*dz,cos*dx+sin*dz];
}
function foundation(x,z,across,forward){
    const [center,left,mid,right]=elevationProfile(x);
    const offset=z-center;
    const lateral=clamp(offset/80,-1,1);
    const crossGrade=(right-left)*lateral/2+(right+left-2*mid)*lateral**2/2;
    const coverage=(1-ease((Math.abs(offset)-74)/89))*(1-ease((x-1740)/132));
    const fairwayGrade=(mid+crossGrade-elevationDatum)*coverage+fairwayRelief(x,z);
    const aroundGreen=(1-ease((Math.abs(across)-17)/10))
        *ease((forward+37)/21)*(1-ease((forward-18)/13));
    if(!aroundGreen)return fairwayGrade;
    const [grade]=greenProfile(forward);
    const crest=20.0-.036*across*across;
    const rearMound=.38*Math.exp(-.5*((forward-crest)/3.1)**2)
        *(1-ease((Math.abs(across)-8.5)/6))*(1-ease((forward-25)/6));
    return mix(fairwayGrade,grade,aroundGreen)+sideMounds(x,z)+rearMound;
}

// Register the new photo to the crosshair, five-yard grid and 28-yard depth.
const chart=(x,y)=>[(x-549-(y-563)*.02)*5/95,(563-y)*28/524];
const arrows=[
    [556,359,2.6,0,1],[466,420,1.7,-.35,1],[645,412,1.4,-.35,1],
    [576,456,2.6,-.45,1],[458,509,.6,-.62,1],[648,514,2.3,0,1],
    [580,544,2.1,-.54,1],[481,607,2.3,.91,1],[649,600,3,-.47,1],
    [583,640,1.7,-.23,1],[497,704,2,.86,1],[660,695,1.6,-.50,1],
    [594,739,1.3,.65,1],
    [433,695,5.1,1,.32] // Inward face of the left mound where it enters the green
];
const foundationAt=(a,f)=>foundation(...onGreen(a,f),a,f);
const correction=createPuttingContours(arrows.map(([x,y,degrees,da,dt])=>{
    const [a,f]=chart(x,y);
    const grade=Math.tan(degrees*Math.PI/180)/Math.hypot(da,dt);
    const d=.008,span=2*d*.9144;
    const ga=(foundationAt(a+d,f)-foundationAt(a-d,f))/span;
    const gf=(foundationAt(a,f+d)-foundationAt(a,f-d))/span;
    return [a,f,-da*grade-ga,dt*grade-gf];
}),2.35,0);
const gradeOffset=correction(0,0)+(foundationAt(0,0)-greenHeight)/.9144;
function terrainGrade(x,z){
    const [a,f]=greenCoords(x,z),grade=foundation(x,z,a,f);
    const fade=(1-ease((Math.abs(a)-9.5)/3.25))*(1-ease((Math.abs(f)-15)/5));
    // Ease the unmarked front band without changing the chart readings or
    // the inward face of the left mound. Carry the fill through the collar
    // and taper it into the run-up so there is no abrupt change at the mow line.
    const frontFill=.087*ease((-f-9.45)/5.15)*(1-ease((-f-16.5)/6))
        *(1-ease((Math.abs(a)-5.75)/6));
    return grade+(fade?(correction(a,f)-gradeOffset)*.9144*fade:0)+frontFill;
}

const rangeBoundary='M1510 724 Q1615 690 1700 650 Q1770 615 1805 569 Q1850 516 1935 499 L2080 490';
const greenAnchor=point(...pin);
export const hole11={
    id:'springhaven-11',number:11,name:'The Springhaven Club - Hole 11',
    title:'The long straightaway',par:4,
    description:'A long, narrow par 4 with an open run-up to a sloping green. The practice-range boundary wraps around the right side of the approach.',
    about:'Four tee yardages and a 28-yard green follow the Springhaven yardage book. The fairway still rises but its crown is softened to open the view from the drive zone. The green uses the book’s slope angles and the surround hatches mark separate raised mounds.',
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
