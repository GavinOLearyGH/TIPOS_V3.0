import {containsPoint, geometryPath} from '../../core/geometry.mjs';
import {clamp, ease, mix} from '../../core/physics.mjs';
import {createPuttingContours, createTerrainProfile, createTerrainRidges} from '../terrain-profile.mjs';

const anchor=[1680,505],back=[170,463];
const unit=191*.9144/Math.hypot(anchor[0]-back[0],anchor[1]-back[1]);
const yardsToPlan=.9144/unit;
const point=(x,z)=>({x:x*unit,z:z*unit});
function tee(id,name,yards,z){
    const x=anchor[0]-Math.sqrt((yards*yardsToPlan)**2-(z-anchor[1])**2);
    return {id,name,yards,...point(x,z)};
}

// The rotated green sheet is measured along the 191-yard tee line.
const angle=-.19,cos=Math.cos(angle),sin=Math.sin(angle);
const book=(x,y)=>[(595-y)*5/91,(495-x)*40/680];
function onGreen(across,forward){
    return [anchor[0]+(forward*cos-across*sin)*yardsToPlan,anchor[1]+(forward*sin+across*cos)*yardsToPlan];
}
const trace=path=>path.replace(/(\d+) (\d+)/g,(_,x,y)=>onGreen(...book(+x,+y)).map(v=>v.toFixed(3)).join(' '));
const green=trace('M842 595 Q854 539 874 478 Q900 408 865 359 Q836 327 754 329 Q730 326 712 359 Q684 405 618 429 Q552 457 490 433 Q441 411 400 375 Q344 338 289 361 Q229 384 203 469 Q176 550 171 642 Q163 716 192 751 Q237 801 365 807 Q469 818 521 787 Q551 757 611 757 Q679 768 743 774 Q807 783 826 738 Q842 702 842 595 Z');
const surround=trace('M856 595 Q868 538 888 480 Q915 407 877 350 Q846 312 751 314 Q714 311 698 350 Q670 393 612 413 Q550 441 497 420 Q445 399 409 363 Q344 323 283 347 Q216 369 188 463 Q161 549 157 641 Q149 725 179 764 Q225 818 365 823 Q475 835 531 798 Q560 772 608 773 Q675 784 742 790 Q818 799 840 747 Q856 708 856 595 Z');
const leftSand=trace('M479 842 Q506 828 528 812 Q556 786 609 785 Q671 790 720 806 Q762 818 754 854 Q743 887 688 908 Q647 923 615 899 Q589 875 557 900 Q520 943 445 943 Q368 947 323 909 Q282 875 291 848 Q307 824 351 829 Q406 835 445 834 Q466 834 479 842 Z');
const rightSand=trace('M450 319 Q453 275 510 241 Q559 211 596 210 Q611 205 608 192 Q652 148 706 142 Q743 137 767 159 Q778 169 789 156 Q826 145 841 182 Q854 220 834 259 Q816 296 768 300 Q702 303 669 349 Q633 400 548 400 Q468 398 441 351 Q430 332 450 319 Z');
const shortSand='M1395 501 Q1402 488 1419 468 Q1428 452 1447 454 Q1472 457 1487 473 Q1494 483 1487 501 Q1484 520 1477 534 Q1471 544 1439 538 Q1406 531 1397 521 Q1390 513 1395 501 Z';
const sand=[leftSand,rightSand,shortSand],sandRings=sand.map(shape=>geometryPath(shape)),greenRings=geometryPath(green);

// Upright chart coordinates measured from the crosshair on the 191-yard
// tee line. +x is right and +y is toward the approach on the chart.
const chart=(x,y)=>[(x-534-(y-552)*.018)*5/103,(552-y)*40/786];
const arrows=[
    [381,321,3.2,-.57,-1],[453,365,1.2,-.59,1],[530,329,2.4,-.82,1],
    [593,274,2.4,-.50,1],[652,354,1.1,.58,-1],[703,321,1.4,.86,1],
    [720,408,2.2,.52,1],[376,418,1.6,-.67,1],[449,457,1.6,-1,.02],
    [643,447,1.1,-.47,1],[368,514,1.3,-.72,1],[448,554,1.2,-.57,1],
    [545,513,2.3,-.61,1],[623,550,2.6,-.75,1],[546,616,1.7,-.48,1],
    [452,656,1.8,-.65,1],[558,714,2.7,-.52,1],[642,754,2.8,-.54,1],
    [454,764,.8,-.36,1],[561,829,1.0,-.13,1]
];
// Sample the faces along their hatch bands. Directions for the numbered
// bands without arrows follow the adjacent breaks and shoulder geometry.
const bands=[
    [5.8,[[364,241,.40,1],[389,262,.48,1]]],
    [3.8,[[439,259,0,1],[461,279,-.24,1]]],
    [4.1,[[515,242,-.11,1],[548,265,-.32,1]]],
    [4.0,[[505,397,-1,.35],[531,422,-1,.39]]],
    [3.1,[[653,608,-1,.67],[661,645,-1,.62],[678,684,-1,.61]]],
    [3.5,[[405,825,.40,1],[463,888,.06,1],[519,904,-.12,1]]],
    [5.8,[[623,905,-.16,1],[699,895,-.27,1],[749,844,-.47,1]]]
];
const readings=[...arrows,...bands.flatMap(([degrees,band])=>
    band.map(([x,y,dx,dy])=>[x,y,degrees,dx,dy]))];
const puttingGrade=createPuttingContours(readings.map(([x,y,degrees,dx,dy])=>{
    const [across,forward]=chart(x,y);
    const grade=Math.tan(degrees*Math.PI/180)/Math.hypot(dx,dy);
    return [across,forward,-dx*grade,dy*grade];
}),2.35,Math.tan(1.5*Math.PI/180));
const centerGrade=puttingGrade(0,0);

// Keep the broad low ground below the tees and the gentle rear shoulder.
const collarRelief=createTerrainRidges(unit,[
    [1492,528,.24,4,3,.045],
    [1525,565,.78,6.5,3.6,.045],
    [1846,469,1.42,8,3.5,.12]
]);

// Follow each bunker edge with a different grass shoulder. Side-bunker
// stations run from front to back, and short-bunker stations run across it.
function bunkerBank(stations,width){
    const edge=createTerrainProfile(stations);
    return (along,across,direction)=>{
        if(along<=stations[0][0]||along>=stations.at(-1)[0])return 0;
        const [lip,rise]=edge(along),d=direction*(across-lip)*.9144;
        return rise*ease((d+1.3)/1.75)*(1-ease((d-.45)/width));
    };
}
const shortBank=bunkerBank([
    [-12.4,-29,0],[-11,-25.7,.15],[-9,-23.5,.22],[-7,-23.1,.25],
    [-5,-23.9,.24],[-3,-24.8,.18],[-1.8,-25.5,.08],[-.65,-27,0]
],3.5);
const leftBank=bunkerBank([
    [-15.4,-12.9,0],[-13,-11.52,.12],[-9,-10.68,.16],[-6,-10.47,.09],
    [-3,-11.22,.14],[1,-13.54,.16],[5,-13.11,.095],[8,-12.9,.10],[12.5,-14.2,0]
],2.6);
const rightBank=bunkerBank([
    [-20.7,20,0],[-18,16.66,.19],[-14,15.92,.23],[-12,15.1,.31],
    [-10,13.22,.27],[-6,11,.26],[-3,10.72,.30],[0,11.15,.24],[2,12.12,.15],[3.7,14.1,0]
],3.5);
// Front-edge stations for the unobstructed entrance to the right of the
// short bunker. Keep the ramp outside the putting surface.
const entranceEdge=createTerrainProfile([
    [-1,-20.40],[0,-20.41],[2,-20.91],[4,-21.49],[6,-22.15],
    [8,-22.78],[10,-22.93],[12,-22.37]
]);
function rimDistance(rings,x,z){
    let best=Infinity;
    for(const ring of rings)for(let i=1;i<ring.length;i++){
        const [ax,az]=ring[i-1],dx=ring[i][0]-ax,dz=ring[i][1]-az,span=dx*dx+dz*dz;
        const t=span?clamp(((x-ax)*dx+(z-az)*dz)/span,0,1):0;
        best=Math.min(best,(x-ax-t*dx)**2+(z-az-t*dz)**2);
    }
    return Math.sqrt(best)*unit;
}
const bunkerIndex=(x,z)=>sandRings.findIndex(rings=>containsPoint(rings,x,z));
function platformGrade(x,z,across,forward){
    const apron=.35*ease((x-1060)/420);
    const teeRise=(1-ease((x-420)/700))*(.90+.55*ease((z-520)/125)*(1-ease((x-410)/150)));
    const edge=Math.max((Math.abs(across)-15)/8,(Math.abs(forward)-21)/10);
    const greenWeight=1-ease(edge);
    const base=apron+teeRise+collarRelief(x,z);
    const grade=.57+(puttingGrade(across,forward)-centerGrade)*.9144;
    const lift=.56*ease((forward+37)/13.5)*(1-ease((forward-20)/14))*(1-ease((Math.abs(across)-15)/12));
    const apronTrim=.20*ease((forward+37)/7)*(1-ease((forward+28)/4.6))
        *(1-ease((Math.abs(across-4)-9)/8));
    return mix(base,grade,greenWeight)+lift-apronTrim;
}
function elevation(x,z){
    const dx=(x-anchor[0])/yardsToPlan,dz=(z-anchor[1])/yardsToPlan;
    const across=-dx*sin+dz*cos,forward=dx*cos+dz*sin;
    let platform=platformGrade(x,z,across,forward);
    if(across>-1&&across<12&&forward>-35&&forward<-20){
        const [edge]=entranceEdge(across),distance=edge-forward;
        if(distance>0&&distance<12&&!containsPoint(greenRings,x,z)){
            const entry=platformGrade(...onGreen(across,edge),across,edge);
            const width=ease((across+1)/2)*(1-ease((across-9)/3));
            const blend=ease(distance/.8)*(1-ease((distance-2)/10))*width;
            platform=mix(platform,entry-.014*distance,blend);
        }
    }
    const bank=shortBank(across,forward,1)+leftBank(forward,across,1)+rightBank(forward,across,-1);
    const grassBank=bank?(containsPoint(greenRings,x,z)?0:bank*ease(rimDistance(greenRings,x,z)/1.25)):0;
    const grass=platform+grassBank;
    const i=bunkerIndex(x,z);
    if(i<0)return grass;
    // Keep the sand benches low and broad when the collar and green come up.
    const floor=i===0?.17+.008*(forward+3):i===1?.18+.007*(forward+8):-.56+.008*(forward+30);
    return mix(grass,floor,ease(rimDistance(sandRings[i],x,z)/(i===1?2.35:1.9)));
}

const greenAnchor=point(...anchor);
export const hole13={
    id:'springhaven-13',number:13,name:'The Springhaven Club - Hole 13',
    title:'The hourglass green',par:3,
    description:'Three bunkers frame a deep hourglass green. A broad apron gives a short miss somewhere to finish.',
    about:'The tee yardages, 40-yard green and numbered slope readings follow the yardage book. The pitch up to the green and the grass banks follow the tee, approach and look-back photos.',
    plan:{width:1920,height:1087,metresPerUnit:unit},
    bounds:{minX:100*unit,maxX:1920*unit,minZ:245*unit,maxZ:850*unit},
    airClearance:18,renderStep:.58,pathWidth:0,
    tees:[tee('1896','1896 (Black)',191,463),tee('rawlins','Rawlins (Blue)',178,640),
        tee('butler','Butler (Silver)',160,471),tee('dixon','Dixon (White)',130,685)],
    greenAnchor,
    pins:[{id:'center',name:'Center',...greenAnchor},
        {id:'front',name:'Front',...point(...onGreen(-2,-12))},
        {id:'back',name:'Back',...point(...onGreen(3,12))}],
    flyoverPoints:[[675,596],[1100,601],[1410,565]].map(([x,z])=>point(x,z)),
    survey:{depthYards:40,actualFront:point(...onGreen(0,book(851,595)[1]))},
    shapes:{
        tee:'M152 422 L457 442 L452 524 L151 506 Z M253 620 L425 609 L426 660 L255 674 Z M595 663 L723 650 L731 703 L604 721 Z',
        fairway:'M1104 623 Q1112 527 1222 478 Q1321 430 1438 446 Q1519 454 1560 482 Q1592 502 1584 556 Q1558 595 1540 628 Q1505 699 1436 742 Q1367 778 1266 754 Q1153 741 1122 695 Q1106 667 1104 623 Z',
        green,surround,
        sand:sand.join(' ')
    },
    scenery:{trees:[[237,312,10],[466,316,11],[521,674,9],[857,768,10],[1292,362,12],[1678,162,14],[1847,143,11],[1852,311,12],[1365,836,10]]
        .map(([x,z,height])=>({...point(x,z),height}))},
    terrain:{baseRipple:0,rippleLength:90,bunkerDepth:0,bunkerBlend:1.9,elevation},
    green:{front:onGreen(0,book(851,595)[1])[0],depth:40*yardsToPlan,center:anchor,blend:[205,180],backToFrontRise:0}
};
