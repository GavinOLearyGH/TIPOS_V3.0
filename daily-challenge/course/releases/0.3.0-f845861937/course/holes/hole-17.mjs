import {containsPoint,geometryPath,sampleGeometryPath} from '../../core/geometry.mjs';
import {clamp,ease,mix} from '../../core/physics.mjs';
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
const sandShapes=[
    'M241 632 Q258 590 286 587 Q324 576 346 592 Q360 609 361 649 Q365 700 357 746 Q351 790 329 801 Q303 817 268 806 Q241 797 234 767 Q225 738 232 686 Q235 654 241 632 Z',
    'M713 598 Q745 573 782 580 Q826 587 855 592 Q905 598 931 637 Q950 669 942 714 Q935 762 906 786 Q876 808 824 797 Q782 793 739 765 Q695 739 684 702 Q673 671 690 632 Q699 610 713 598 Z'
].map(trace);
const sand=sandShapes.join(' '),sandRings=sandShapes.map(geometryPath),greenRings=geometryPath(green);

function rimDistance(rings,x,z){
    let closest=Infinity;
    for(const ring of rings)for(let i=1;i<ring.length;i++){
        const [ax,az]=ring[i-1],dx=ring[i][0]-ax,dz=ring[i][1]-az;
        const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1);
        closest=Math.min(closest,Math.hypot(x-ax-t*dx,z-az-t*dz)*unit);
    }
    return closest;
}
// Each rear lip follows the bunker edge. Keep a broad sand floor and a
// low front sill, with the grass bank rounding back into the surround.
const bunkerBanks=[
    {floor:.91,width:1.35,stations:[
        [-20.33,-12,0],[-20,-9.81,.09],[-19,-6.94,.17],[-18,-6.05,.22],
        [-17,-5.76,.24],[-16,-5.63,.23],[-15,-5.76,.18],[-14,-6.65,.10],[-13.55,-9,0]
    ]},
    {floor:.96,width:1.45,stations:[
        [2.47,-10,0],[3,-8.21,.07],[4,-6.61,.14],[5,-5.90,.19],[7,-5.42,.23],
        [9,-5.71,.18],[11,-6.04,.22],[13,-6.53,.18],[14,-7.11,.15],[15,-8.12,.08],[15.84,-11,0]
    ]}
].map(({stations,...bank},i)=>({...bank,rings:sandRings[i],lip:createTerrainProfile(stations),
    min:stations[0][0],max:stations.at(-1)[0]}));

function bunkerGrade(grade,x,z,across,forward){
    if(forward<-19||forward>0||across<-21||across>16)return grade;
    for(const {rings,floor,width,lip,min,max} of bunkerBanks){
        if(across<=min||across>=max)continue;
        const [crest,rise]=lip(across),offset=(forward-crest)*.9144;
        const bank=rise*ease((offset+1.0)/1.35)*(1-ease((offset-.35)/2.5));
        const inSand=containsPoint(rings,x,z);
        if(bank&&!containsPoint(greenRings,x,z))grade+=bank*ease(rimDistance(greenRings,x,z)/1.35);
        if(inSand){
            const sandBed=floor+.021*(forward+12)+.005*(across-(across<0?-17:9));
            return mix(grade,sandBed,ease(rimDistance(rings,x,z)/width));
        }
    }
    return grade;
}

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
function fenceStation(x){
    const i=fenceLine.findIndex(([next])=>next>=x);
    const [ax,az]=fenceLine[i-1],[bx,bz]=fenceLine[i];
    const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);
    return {x,z:mix(az,bz,(x-ax)/dx),nx:dz/length,nz:-dx/length};
}
function boundaryTree(x,height){
    const {z,nx,nz}=fenceStation(x),offset=.55/unit;
    return {...point(x-offset*nx,z-offset*nz),height,boundaryTree:true};
}
// Stagger the woodland outside the stakes without adding ball collisions.
const boundaryWoodland=[
    [168,12,13,'oak'],[188,18,11,'maple'],[207,10,16,'tuliptree'],
    [224,22,17,'oak'],[244,14,13,'maple'],[268,9,9,'dogwood'],
    [313,11,15,'oak'],[334,21,17,'tuliptree'],[356,13,12,'maple'],
    [377,20,15,'pine'],[405,10,12,'maple'],[440,15,16,'oak'],
    [485,10,14,'tuliptree'],[510,19,17,'oak'],[539,13,11,'maple'],
    [562,20,15,'tuliptree'],[584,11,10,'maple'],[643,13,15,'oak'],
    [667,20,17,'pine'],[693,9,11,'maple'],[720,16,14,'tuliptree'],
    [757,12,13,'oak'],[814,15,14,'sycamore'],[845,21,16,'oak'],
    [893,14,11,'maple'],[960,12,13,'sycamore'],[1005,20,15,'oak']
].map(([station,setback,height,profile])=>{
    const {x,z,nx,nz}=fenceStation(station),offset=setback/unit;
    return {...point(x-nx*offset,z-nz*offset),height,profile,backdrop:true};
});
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
const drainagePockets=[[1300,.13],[1417,.16]];
function ditchDepth(x){
    return .36+drainagePockets.reduce((depth,[station,drop])=>depth+drop*(1-ease(Math.abs(x-station)/22)),0);
}
function ditchCulvert(station){
    const {x,z,nx,nz}=fenceStation(station),offset=(ditchInner(x)-1.03)/unit;
    return {...point(x+nx*offset,z+nz*offset),heading:Math.atan2(-nz,-nx),radius:.22};
}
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
    const grade=edge>=1?terrain:mix(terrain,1.79+(puttingGrade(across,forward)-centerGrade)*.9144,1-ease(edge));
    return bunkerGrade(grade,x,z,across,forward);
}

const greenAnchor=point(...anchor);
export const hole17={
    id:'springhaven-17',number:17,name:'The Springhaven Club - Hole 17',
    title:'Around the corner',par:4,
    description:'Play down from the raised tees to an uphill dogleg right, with a shallow grassy ditch and creek along the right boundary. Two greenside bunkers flank the entrance, with a steep band just inside the front of the green.',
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
        id:'drainage-ditch',name:'Shallow ditch',shape:ditch,depth:.36,depthAt:ditchDepth,bankWidth:1.05,
        lies:{cellSize:3.5,seed:217,profiles:[
            {id:'short-grass',label:'Short grass',material:'fairway',speed:.97,spin:.94,launch:0,color:'#718f52'},
            {id:'grass-bank',label:'Grassy bank',material:'rough',speed:.87,spin:.78,launch:.5,color:'#6b874d'}
        ]}
    }],
    waterHeight,waterBounds,
    boundaryEdge:fence,
    boundaryStakes:sampleGeometryPath(geometryPath(fence)[0],28).map(({x,z})=>point(x,z)),
    backdropTrees:boundaryWoodland,
    scenery:{trees:[
        ...[[396,9],[511,10],[620,11],[733,10],[865,10]].map(([x,height])=>boundaryTree(x,height)),
        ...[[995,477,11],
        [1101,455,12],[1260,517,10],[1455,565,12],[1604,604,11],[1685,632,12],
        [700,297,13],[809,283,14],[1008,211,12],[1406,275,12],[1534,319,13],[1695,386,10]
    ].map(([x,z,height])=>({...point(x,z),height}))],
        culverts:drainagePockets.map(([station])=>ditchCulvert(station))},
    terrain:{baseRipple:0,rippleLength:90,bunkerDepth:0,bunkerBlend:1.9,elevation},
    green:{front:onGreen(0,book(505,814)[1])[0],depth:33*yardsToPlan,center:anchor,blend:[165,150],backToFrontRise:0}
};
