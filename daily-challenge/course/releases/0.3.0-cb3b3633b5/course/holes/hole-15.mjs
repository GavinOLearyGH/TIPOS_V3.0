import {containsPoint, geometryPath} from '../../core/geometry.mjs';
import {clamp, ease, mix} from '../../core/physics.mjs';
import {createPuttingContours, createTerrainProfile, createTerrainRidges} from '../terrain-profile.mjs';
import {createPond} from '../pond-terrain.mjs';

// Match the cropped 14th green at the west end of the aerial.
const anchor=[1713,563],back=[185,556];
const unit=387*.9144/Math.hypot(anchor[0]-back[0],anchor[1]-back[1]);
const yardsToPlan=.9144/unit;
const point=(x,z)=>({x:x*unit,z:z*unit});
function tee(id,name,yards,z){
    const x=anchor[0]-Math.sqrt((yards*yardsToPlan)**2-(z-anchor[1])**2);
    return {id,name,yards,...point(x,z)};
}

// The sideways book sheet is oriented to the final approach.
const angle=.26,cos=Math.cos(angle),sin=Math.sin(angle);
const book=(x,y)=>[(595-y)*5/111,(496-x)*26/569];
function onGreen(across,forward){
    return [anchor[0]+(forward*cos-across*sin)*yardsToPlan,anchor[1]+(forward*sin+across*cos)*yardsToPlan];
}
const trace=(path,offset=0)=>path.replace(/(\d+) (\d+)/g,(_,x,y)=>onGreen(...book(+x,+y-offset)).map(v=>v.toFixed(3)).join(' '));
const green=trace('M786 601 Q797 555 783 496 Q767 428 725 389 Q676 348 605 331 Q544 313 482 312 Q415 308 376 322 Q332 336 295 371 Q252 411 233 458 Q214 504 222 558 Q226 632 258 691 Q295 765 357 797 Q430 830 520 845 Q603 862 661 837 Q707 816 742 758 Q778 710 786 601 Z');
const surround=trace('M802 600 Q813 554 799 492 Q780 419 736 377 Q681 333 609 315 Q548 296 482 296 Q412 292 371 305 Q325 321 284 358 Q238 400 218 452 Q197 500 206 559 Q211 637 243 698 Q280 778 351 812 Q430 846 516 861 Q606 879 668 853 Q721 829 756 769 Q794 717 802 600 Z');
const leftGreenSand=trace('M260 930 Q271 880 303 836 Q320 812 347 826 Q378 844 404 855 Q421 865 420 889 Q458 866 498 881 Q551 899 579 936 Q596 956 566 980 Q548 1001 494 1009 Q453 1024 416 1008 Q390 991 374 1017 Q350 1044 309 1037 Q260 1037 249 1003 Q239 977 260 930 Z');
const rightGreenSand=trace('M430 261 Q469 223 528 222 Q576 233 617 227 Q669 216 708 228 Q743 243 774 275 Q798 300 778 323 Q754 349 699 362 Q653 373 620 353 Q605 338 593 347 Q572 358 541 345 Q491 322 448 306 Q405 290 430 261 Z',35);
const sand=[
    'M1117 359 Q1123 348 1138 353 Q1150 356 1158 344 Q1170 332 1180 341 Q1192 350 1182 367 Q1174 374 1173 382 Q1168 392 1154 389 Q1139 389 1137 378 Q1136 370 1126 370 Q1118 368 1117 359 Z',
    'M1214 416 Q1216 406 1229 409 Q1240 411 1247 419 Q1263 421 1257 433 Q1250 442 1235 448 Q1222 453 1219 443 Q1219 436 1221 431 Q1218 428 1214 416 Z',
    'M1543 467 Q1545 453 1559 455 Q1572 455 1579 465 Q1593 456 1601 465 Q1610 475 1597 488 Q1590 501 1576 502 Q1566 503 1561 493 Q1546 487 1543 467 Z',
    leftGreenSand,rightGreenSand
];
const greenRings=geometryPath(green);
const front=book(786,601)[1];

// Upright chart arrows. Positive x points right and positive y points
// toward the entrance. The chart's 4.8° hatching traces the front-left bank.
const arrows=[
    [471,328,1.7,-.17,1],[537,344,.8,-.25,1],[648,303,1.4,-.71,1],
    [733,339,.4,-.59,1],[648,399,.9,-.64,1],[456,399,1,-.74,1],
    [405,450,1.4,-.52,1],[533,444,1.3,-.13,1],[731,445,.9,-.62,-1],
    [447,506,2.8,-.83,1],[676,508,.7,-.64,1],[388,554,3.1,-1,-.05],
    [532,557,2.9,-.19,1],[448,610,1.1,-1,.05],[647,610,1.2,-1,.05],
    [529,668,1.4,-.68,-1]
];
const frontLeftBank=[
    [337,610,4.8,-.87,.50],[357,642,4.8,-.86,.51],
    [377,668,4.8,-.79,.62],[396,695,4.8,-.72,.65]
];
const puttingGrade=createPuttingContours([...arrows,...frontLeftBank].map(([x,y,degrees,dx,dy])=>{
    const [across,forward]=book(y,1151-x);
    const grade=Math.tan(degrees*Math.PI/180)/Math.hypot(dx,dy);
    return [across,forward,-dx*grade,dy*grade];
}),2.55,Math.tan(.9*Math.PI/180));
const centerGrade=puttingGrade(0,0);

// Cross sections at -58, 0 and +58 plan units from the corridor center.
// The closing stretch ties into the adjacent tee ground and green surround.
const elevationProfile=createTerrainProfile([
    [185,556,36.53,36.74,36.53],[245,556,36.30,36.35,36.19],
    [300,550,36.02,35.88,35.65],[455,507,35.30,35.25,35.19],
    [550,576,34.85,34.80,34.79],[600,470,34.60,34.55,34.59],
    [680,455,34.27,34.17,34.13],[760,450,33.96,33.80,33.70],
    [840,437,34.11,33.82,33.52],[950,431,34.49,34.39,34.27],
    [1030,432,34.76,34.70,34.66],[1120,439,34.92,34.87,34.98],
    [1220,451,35.08,35.03,35.07],[1310,501,35.34,35.31,35.30],
    [1400,521,35.55,35.52,35.51],[1490,539,35.59,35.53,35.54],
    [1580,545,35.61,35.55,35.58],[1640,548,35.62,35.55,35.61],
    [1713,563,35.65,35.57,35.64]
]);
const elevationDatum=35.36;
const greenHeight=.42;
const fairwayRelief=createTerrainRidges(unit,[
    [719,470,1.42,10,6,.18],  // Opening bank beyond the pond
    [807,478,.83,8,5,.21],    // Right half before 193/195
    [945,434,1.50,9,5,.19],   // Just short of 170/171
    [1030,439,.89,8,5,.17],   // Lower bank by 147/148
    [1079,436,1.46,9,5,.19],  // Upper bank by A
    [1234,487,.88,8,5,.19],   // Right bank near 100/101
    [1298,472,1.02,8,5,.18],  // Short of 76
    [1398,493,1.47,9,5,.11],  // Roll between 76 and 48
    [1483,529,.88,8,4.5,.020], // Soft shoulder, without an approach crest
    [1574,567,.86,6,3.8,.04]   // Right-side bank near 23
]);

// Keep the pond on the road side of the tee corridor, with its low bank
// and water penalty following the same footprint as the visible water.
const water='M527 529 Q546 516 567 537 Q581 553 578 586 Q581 616 594 637 Q607 660 587 674 Q567 690 537 681 Q504 676 500 649 Q495 629 505 604 Q518 580 516 559 Q513 539 527 529 Z';
const {waterHeight,waterBounds,pondGrade}=createPond(water,unit,34.79-elevationDatum);
const apronRise=createTerrainProfile([
    [-24,0],[-22,.004],[-20,.031],[-18,.049],[-16,.046],[-14.1,0],[-13.85,0]
]);
function platformGrade(x,z){
    const [center,left,mid,right]=elevationProfile(x);
    const offset=z-center;
    const lateral=clamp(offset/58,-1,1);
    const crossGrade=(right-left)*lateral/2+(right+left-2*mid)*lateral**2/2;
    const coverage=(1-ease((Math.abs(offset)-65)/93))*(1-ease((x-1728)/104));
    const fairway=pondGrade(x,z,(mid+crossGrade-elevationDatum)*coverage+fairwayRelief(x,z));
    const dx=(x-anchor[0])/yardsToPlan,dz=(z-anchor[1])/yardsToPlan;
    const across=-dx*sin+dz*cos,forward=dx*cos+dz*sin;
    const edge=Math.max((Math.abs(across)-14)/9,(-forward-14)/10,(forward-14)/16);
    if(edge>=1)return fairway;
    const grade=greenHeight+(puttingGrade(across,Math.min(forward,14))-centerGrade)*.9144;
    // A low swale belonged to the approach profile, not the putting chart.
    // Fill the run-up only, fading to zero before the front mow line.
    const apronFill=forward>-24&&forward<-14.1?apronRise(forward)[0]
        *(1-ease((Math.abs(across)-5)/4)):0;
    return mix(fairway,grade,1-ease(edge))+apronFill;
}

// Rear-edge stations (cross section, rim position, grass-bank rise). The
// closely spaced left hazards have their own rounded banks, not one ridge.
// The greenside profiles face the putting surface, with a quieter right lip.
function bunkerProfile(index,x0,z0,heading,floor,width,stations){
    const c=Math.cos(heading),s=Math.sin(heading),profile=createTerrainProfile(stations),rings=geometryPath(sand[index]);
    return {
        rings,
        sample(x,z){
            const dx=x-x0,dz=z-z0;
            if(Math.abs(dx)>95||Math.abs(dz)>85)return null;
            const across=-dx*s+dz*c,forward=dx*c+dz*s;
            let bank=0;
            if(across>stations[0][0]&&across<stations.at(-1)[0]){
                const [edge,rise]=profile(across),d=(forward-edge)*unit;
                bank=rise*ease((d+1.85)/2.3)*(1-ease((d-.45)/width));
            }
            return {bank,floor:floor+.011*forward*unit+.008*across*unit};
        }
    };
}
const bunkers=[
    bunkerProfile(0,1154,365,.12,-1.20,4.8,[
        [-29,20,0],[-24,26.8,.25],[-16,30.8,.42],[-9,30.6,.50],[-2,28.1,.39],
        [5,23.4,.49],[13,20.9,.45],[19,18.6,.31],[24.1,1,0]
    ]),
    bunkerProfile(1,1237,430,.19,-1.08,4.1,[
        [-19,-7,0],[-15,7.3,.23],[-12,15.8,.33],[-7,20.7,.48],[-3,20.6,.36],
        [1,19.2,.42],[5,16.5,.40],[10,11.9,.33],[16,4.5,.18],[21.2,-5,0]
    ]),
    bunkerProfile(2,1575,478,.10,-.48,4.6,[
        [-21,-11,0],[-17,20,.27],[-12,27.5,.45],[-7,29.1,.50],[-3,29,.40],
        [1,27.4,.49],[8,22.8,.42],[14,19.8,.30],[20,13.3,.18],[24.1,1,0]
    ]),
    bunkerProfile(3,1744,512,.84,-.34,3.9,[
        [-29.7,9,0],[-25,17.4,.16],[-20,19.4,.24],[-14,20.9,.26],[-8,22.5,.29],
        [-3,22.9,.28],[2,22.9,.25],[5,22.3,.21],[7,18.1,.10],[9,.5,0]
    ]),
    bunkerProfile(4,1680,616,-.99,-.43,3.5,[
        [-33,-8,0],[-28,.6,.10],[-22,5.2,.14],[-13,8.7,.19],[-5,8.3,.13],
        [2,11.4,.18],[10,11.4,.21],[18,10.9,.15],[25,10.4,.11],[31,7,0]
    ])
];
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
    const base=platformGrade(x,z);
    if(x<1050)return base;
    let grass=base,cut=null;
    for(const [i,bunker] of bunkers.entries()){
        const grade=bunker.sample(x,z);
        if(!grade)continue;
        if(grade.bank){
            const clearance=i<3?1:containsPoint(greenRings,x,z)?0:ease(rimDistance(greenRings,x,z)/1.35);
            grass+=grade.bank*clearance;
        }
        if(containsPoint(bunker.rings,x,z))cut={bunker,floor:grade.floor,face:i<3?2.05:2.2};
    }
    return cut?mix(grass,cut.floor,ease(rimDistance(cut.bunker.rings,x,z)/cut.face)):grass;
}

const greenAnchor=point(...anchor);
export const hole15={
    id:'springhaven-15',number:15,name:'The Springhaven Club - Hole 15',
    title:'The narrow approach',par:4,
    description:'Find the wide landing area beyond the pond. The fairway narrows past three left bunkers on a gently rolling approach to a small green.',
    about:'The tee distances, bunker references and 26-yard green follow the Springhaven yardage book. Photos guide the raised grass banks and the smooth run-up into the original green contours.',
    plan:{width:1920,height:1087,metresPerUnit:unit},
    bounds:{minX:90*unit,maxX:1850*unit,minZ:285*unit,maxZ:710*unit},
    airClearance:18,renderStep:.66,pathWidth:0,
    tees:[tee('1896','1896 (Black)',387,556),tee('rawlins','Rawlins (Blue)',375,556),
        tee('butler','Butler (Silver)',360,551),tee('dixon','Dixon (White)',321,506)],
    greenAnchor,
    pins:[{id:'center',name:'Center',...greenAnchor},{id:'front',name:'Front',...point(...onGreen(-1,-8))},
        {id:'back',name:'Back',...point(...onGreen(1,8))}],
    aimPoints:[point(1020,442)],
    flyoverPoints:[[679,455],[960,438],[1240,473],[1510,530]].map(([x,z])=>point(x,z)),
    survey:{depthYards:26,actualFront:point(...onGreen(0,front)),
        referenceYards:[[387,238,259,277,339],[360,203,224,242,304],[321,173,194,211,275]]},
    shapes:{
        tee:'M159 550 Q176 524 220 518 Q288 503 308 533 Q325 554 314 580 Q307 599 274 597 Q220 591 179 574 Q166 568 159 550 Z M427 489 L478 485 L480 525 L430 529 Z',
        // The neighbour-facing shoulder holds a strip of rough against 14.
        fairway:'M652 455 Q680 401 751 391 Q851 369 972 374 Q1058 373 1120 387 Q1144 399 1174 381 Q1211 380 1232 408 Q1268 436 1312 447 Q1402 471 1471 482 Q1515 494 1543 491 Q1586 485 1624 511 Q1660 530 1681 539 Q1702 562 1670 582 Q1639 595 1587 592 Q1471 588 1378 568 Q1282 546 1175 518 Q1072 492 987 495 Q907 500 837 518 Q772 539 720 532 Q667 526 652 455 Z',
        green,surround,water,
        sand:sand.join(' ')
    },
    waterHeight,waterBounds,
    scenery:{trees:[
        [127,484,12],[304,444,11],[403,435,12],[542,402,13],[626,357,10],[755,322,11],
        [940,288,13],[1031,311,14],[1331,384,12],[1820,544,11],
        [424,626,12],[816,589,12],[902,639,10],[1143,553,14],[1289,618,11],
        [1382,585,10],[1484,600,11],[1654,651,13]
    ].map(([x,z,height])=>({...point(x,z),height}))},
    terrain:{baseRipple:0,rippleLength:90,bunkerDepth:0,bunkerBlend:1.9,elevation},
    green:{front:onGreen(0,front)[0],depth:26*yardsToPlan,center:anchor,blend:[160,145],backToFrontRise:0}
};
