import {geometryPath, sampleGeometryPath} from '../../core/geometry.mjs';
import {ease, mix} from '../../core/physics.mjs';
import {createPond} from '../pond-terrain.mjs';
import {createPuttingContours, createTerrainProfile, createTerrainRidges} from '../terrain-profile.mjs';

// Register the tee end against the 16th green and pond.
const anchor=[1710,538],back=[192,557];
const unit=395*.9144/Math.hypot(anchor[0]-back[0],anchor[1]-back[1]);
const yardsToPlan=.9144/unit;
const point=(x,z)=>({x:x*unit,z:z*unit});
function tee(id,name,yards,z){
    const x=anchor[0]-Math.sqrt((yards*yardsToPlan)**2-(z-anchor[1])**2);
    return {id,name,yards,...point(x,z)};
}

const angle=.39,cos=Math.cos(angle),sin=Math.sin(angle);
const book=(x,y)=>[(x-628-(y-472)*.013)*5/99,(472-y)*33/648];
function onGreen(across,forward){
    return [anchor[0]+(forward*cos-across*sin)*yardsToPlan,anchor[1]+(forward*sin+across*cos)*yardsToPlan];
}
const trace=path=>path.replace(/(\d+) (\d+)/g,(_,x,y)=>onGreen(...book(+x,+y)).map(v=>v.toFixed(3)).join(' '));
const green=trace('M505 814 Q451 814 419 786 Q391 760 394 730 Q398 672 396 615 Q398 559 385 526 Q367 488 374 440 Q383 382 420 315 Q446 266 492 224 Q547 176 596 167 Q640 162 694 180 Q751 196 802 223 Q851 247 873 276 Q891 301 878 349 Q866 395 839 448 Q819 489 795 508 Q758 521 729 538 Q690 565 673 600 Q655 633 654 685 Q655 733 642 764 Q620 797 566 808 Q530 816 505 814 Z');
const surround=trace('M505 831 Q446 831 407 799 Q375 772 377 728 Q381 671 380 615 Q382 562 370 532 Q350 492 357 438 Q367 376 405 307 Q433 254 482 212 Q541 159 592 151 Q640 146 699 164 Q761 181 810 209 Q865 235 887 267 Q910 299 894 353 Q881 403 854 455 Q833 499 804 523 Q769 535 738 551 Q704 575 688 608 Q672 639 670 686 Q672 738 657 771 Q632 809 570 825 Q529 834 505 831 Z');
const sand=[
    'M241 632 Q258 590 286 587 Q324 576 346 592 Q360 609 361 649 Q365 700 357 746 Q351 790 329 801 Q303 817 268 806 Q241 797 234 767 Q225 738 232 686 Q235 654 241 632 Z',
    'M713 598 Q745 573 782 580 Q826 587 855 592 Q905 598 931 637 Q950 669 942 714 Q935 762 906 786 Q876 808 824 797 Q782 793 739 765 Q695 739 684 702 Q673 671 690 632 Q699 610 713 598 Z'
].map(trace).join(' ');

// Register the chart at the center crosshair and scale to the 33-yard depth.
// Vectors point downhill on the page, with positive page y toward the tee.
const greenArrows=[
    [260,153,1.6,.55,.83],[287,175,1.1,.70,.70],
    [234,192,1.6,-.56,.83],[334,197,1.6,-1,0],[383,181,2,.76,-.65],
    [199,225,1.3,1,.1],[286,223,1.8,.56,.83],[385,222,.9,-.71,-.71],
    [232,247,1.5,.66,.75],[336,247,.8,-.76,-.65],
    [190,277,2,.75,.66],[281,275,1.4,-.71,.71],[368,276,.4,0,1],
    [227,298,3.2,.55,.83],[336,300,2.1,-1,-.36],
    [277,328,2,-.54,.84],[226,352,1.6,.61,.79]
];
// The numbered hatching marks steeper bands. The vectors here follow the
// shape of each band and the adjacent arrow readings.
const greenBanks=[
    [328,151,4.7,0,1],
    [177,330,5.6,.88,.47],[185,375,4,.98,.19],[274,373,3.6,-.48,.88],
    [181,410,5.7,0,1],[222,433,5.4,0,1],[276,408,7.8,.14,.99]
];
// Integrate the rise through the front bank before fitting the local breaks.
const ramp=x=>Math.max(x,0)+.9*Math.log1p(Math.exp(-Math.abs(x)/.9));
const rampSlope=x=>1/(1+Math.exp(-x/.9));
const frontBand=.055;
const contourGrade=createPuttingContours([...greenArrows,...greenBanks].map(([x,y,degrees,dx,dy])=>{
    const grade=Math.tan(degrees*Math.PI/180)/Math.hypot(dx,dy);
    const forward=(281-y)*.092;
    const bandGrade=frontBand*(rampSlope(forward+17)-rampSlope(forward+9));
    return [(x-289)*.09,forward,-dx*grade,dy*grade-bandGrade];
}),2.65,Math.tan(.8*Math.PI/180));
const puttingGrade=(across,forward)=>contourGrade(across,forward)
    +frontBand*(ramp(forward+17)-ramp(forward+9));
const centerGrade=puttingGrade(0,0);

// Unnumbered fairway hatching locates the rolls. Heights are estimates.
const fairwayRelief=createTerrainRidges(unit,[
    [821,458,1.25,12,6,.17],   // Right shoulder below A
    [935,407,2.10,11,5.5,.20], // Right shoulder near A
    [1089,371,2.28,10,5,.16], // Inside the turn
    [1247,391,2.32,10,5,.18], // Right edge around 114/D
    [1388,402,1.18,10,5.5,.13], // Cross-fairway roll near 66/67
    [1577,492,1.49,8,5,.035]   // Low roll before the bunker opening
]);

const fence='M116 657 Q232 737 384 665 Q588 616 818 551 Q973 486 1100 435 Q1235 482 1375 536 Q1562 606 1735 653 Q1813 659 1925 646';
const fenceLine=geometryPath(fence)[0];
const drainageStations=fenceLine.flatMap(([x,z],i)=>{
    if(x<840||x>1600)return [];
    const [fromX,fromZ]=fenceLine[i-1], [toX,toZ]=fenceLine[i+1];
    const length=Math.hypot(toX-fromX,toZ-fromZ);
    return [{x,z,nx:(toZ-fromZ)/length,nz:(fromX-toX)/length}];
});

function drainageRibbon(start,end,inside,outside){
    const stations=drainageStations.filter(({x})=>x>=start&&x<=end);
    const edge=(points,offset)=>points.map(station=>{
        const {x,z,nx,nz}=station, distance=offset(x)/unit;
        return (x+nx*distance).toFixed(2)+' '+(z+nz*distance).toFixed(2);
    });
    return 'M'+[...edge(stations,inside),...edge(stations.reverse(),outside)].join(' L')+' Z';
}

// From OB inward: the creek, twelve feet of fairway and a shallow grassy ditch.
const creekSetback=x=>.58+.20*Math.sin((x-930)/31)+.15*Math.sin((x-930)/17);
const creekInner=x=>creekSetback(x)+2.25*ease((x-925)/52)*(1-ease((x-1500)/58));
const water=drainageRibbon(925,1558,creekInner,creekSetback);
const ditchOuter=x=>creekInner(x)+3.6576;
const ditchInner=x=>ditchOuter(x)+3.1*ease((x-850)/72)*(1-ease((x-1455)/79));
const ditch=drainageRibbon(850,1534,ditchInner,ditchOuter);
const fairwayExtension=drainageRibbon(840,1600,()=>26,x=>{
    const taper=ease((x-840)/100)*(1-ease((x-1545)/55));
    return mix(26,creekInner(x),taper);
});
const {waterHeight,waterBounds,pondGrade}=createPond(water,unit,.38,{reach:5,depth:.28});

const teeHeading=Math.atan2(343-back[1],1050-back[0]);
const teeCos=Math.cos(teeHeading),teeSin=Math.sin(teeHeading);
function backTeePad(x,z){
    const dx=(x-back[0])*unit,dz=(z-back[1])*unit;
    const along=dx*teeCos+dz*teeSin;
    const across=-dx*teeSin+dz*teeCos;
    return .19*(1-ease((Math.abs(along)-5.8)/2.4))
        *(1-ease((Math.abs(across)-3.9)/2.3));
}
// Start low, then climb through the corner and up to the putting complex.
const risingFairway=createTerrainProfile([
    [680,0],[760,.09],[815,.20],[930,.43],[1050,.69],
    [1170,.86],[1310,.97],[1440,1.055],[1570,1.09],[1700,1.18],[1900,1.32]
]);
function elevation(x,z){
    const dx=(x-anchor[0])/yardsToPlan,dz=(z-anchor[1])/yardsToPlan;
    const across=-dx*sin+dz*cos,forward=dx*cos+dz*sin;
    const fairway=risingFairway(x)[0]+fairwayRelief(x,z)*.63+backTeePad(x,z);
    const edge=Math.max((Math.abs(across)-14)/12,(-forward-18)/10,(forward-16)/14);
    const terrain=pondGrade(x,z,fairway);
    if(edge>=1)return terrain;
    return mix(terrain,1.79+(puttingGrade(across,forward)-centerGrade)*.9144,1-ease(edge));
}

const greenAnchor=point(...anchor);
export const hole17={
    id:'springhaven-17',number:17,name:'The Springhaven Club - Hole 17',
    title:'Around the corner',par:4,
    description:'An uphill dogleg right with a shallow grassy ditch and a creek along the right boundary. Two greenside bunkers flank the entrance, with a steep band just inside the front of the green.',
    about:'The tee yardages and 33-yard green follow the Springhaven yardage book. The green slopes follow the book’s arrows and numbered banks. The shallow ditch follows the aerial, with estimated depth and rounded banks.',
    plan:{width:1920,height:1087,metresPerUnit:unit},
    bounds:{minX:120*unit,maxX:1905*unit,minZ:190*unit,maxZ:720*unit},
    airClearance:20,renderStep:.63,pathWidth:0,
    tees:[tee('1896','1896 (Black)',395,557),tee('rawlins','Rawlins (Blue)',366,632),
        tee('butler','Butler (Silver)',349,636),tee('dixon','Dixon (White)',320,494)],
    greenAnchor,
    pins:[{id:'center',name:'Center',...greenAnchor},{id:'front',name:'Front',...point(...onGreen(-4,-12))},
        {id:'back',name:'Back',...point(...onGreen(2,10))}],
    aimPoints:[point(1050,343)],
    flyoverPoints:[[780,453],[1050,333],[1325,369],[1540,460]].map(([x,z])=>point(x,z)),
    survey:{depthYards:33,actualFront:point(...onGreen(...book(505,814))),
        referenceYards:[[395,236,267,296,302],[366,222,252,282,284],[349,197,228,255,257],[320,165,196,224,229]]},
    shapes:{
        tee:'M161 544 L210 532 L223 568 L174 580 Z M251 613 Q259 596 281 605 L310 623 Q328 630 352 621 L374 613 L380 644 Q353 666 321 670 Q294 666 267 640 Q252 628 251 613 Z M461 488 L518 473 L529 500 L469 515 Z',
        fairway:'M777 439 Q785 397 840 350 Q922 290 1013 258 Q1118 214 1216 241 Q1312 263 1375 321 Q1452 386 1545 426 Q1607 452 1655 472 Q1704 493 1683 525 Q1656 548 1598 536 Q1527 519 1482 491 Q1415 458 1346 436 Q1272 403 1203 394 Q1133 365 1082 383 Q1012 399 957 425 Q900 451 841 475 Q790 495 780 474 Q771 460 777 439 Z '+fairwayExtension,
        surround,green,sand,water,
        outOfBounds:fence+' L2060 646 L2060 1550 L116 1550 Z'
    },
    landforms:[{
        id:'drainage-ditch',name:'Shallow ditch',shape:ditch,depth:.38,bankWidth:1.3,
        lies:{cellSize:3.5,seed:217,profiles:[
            {id:'short-grass',label:'Short grass',material:'fairway',speed:.97,spin:.94,launch:0,color:'#718f52'},
            {id:'grass-bank',label:'Grassy bank',material:'rough',speed:.87,spin:.78,launch:.5,color:'#6b874d'}
        ]}
    }],
    waterHeight,waterBounds,
    boundaryStakes:sampleGeometryPath(geometryPath(fence)[0],28).map(({x,z})=>point(x,z)),
    scenery:{trees:[
        [396,619,9],[511,577,10],[620,545,11],[733,536,10],[865,516,10],[995,477,11],
        [1101,455,12],[1260,517,10],[1455,565,12],[1604,604,11],[1685,632,12],
        [700,297,13],[809,283,14],[1008,211,12],[1406,275,12],[1534,319,13],[1695,386,10]
    ].map(([x,z,height])=>({...point(x,z),height}))},
    terrain:{baseRipple:0,rippleLength:90,bunkerDepth:1.05,bunkerBlend:1.9,elevation},
    green:{front:onGreen(0,book(505,814)[1])[0],depth:33*yardsToPlan,center:anchor,blend:[165,150],backToFrontRise:0}
};
