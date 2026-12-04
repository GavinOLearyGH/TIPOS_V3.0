import {containsPoint, sampleGeometryPath, geometryPath} from '../../core/geometry.mjs';
import {clamp, ease, mix} from '../../core/physics.mjs';
import {createPond} from '../pond-terrain.mjs';
import {createTerrainProfile} from '../terrain-profile.mjs';

// The 15th green and its upper bunker provide the aerial tie points.
const anchor=[1665,550],back=[175,560];
const unit=171*.9144/Math.hypot(anchor[0]-back[0],anchor[1]-back[1]);
const yardsToPlan=.9144/unit;
const point=(x,z)=>({x:x*unit,z:z*unit});
function tee(id,name,yards,z){
    const x=anchor[0]-Math.sqrt((yards*yardsToPlan)**2-(z-anchor[1])**2);
    return {id,name,yards,...point(x,z)};
}

const angle=.16,cos=Math.cos(angle),sin=Math.sin(angle);
const book=(x,y)=>[(x-608)*5/90,(410-y)*29/497];
function onGreen(across,forward){
    return [anchor[0]+(forward*cos-across*sin)*yardsToPlan,anchor[1]+(forward*sin+across*cos)*yardsToPlan];
}
const trace=path=>path.replace(/(\d+) (\d+)/g,(_,x,y)=>onGreen(...book(+x,+y)).map(v=>v.toFixed(3)).join(' '));
const green=trace('M485 680 Q437 679 409 661 Q389 646 394 614 Q402 551 413 486 Q420 443 412 400 Q404 361 401 311 Q399 281 424 261 Q470 225 518 203 Q566 181 623 182 Q668 174 701 187 Q739 201 758 236 Q782 270 818 306 Q839 324 819 354 Q792 394 755 441 Q710 499 659 550 Q608 600 551 650 Q522 681 485 680 Z');
const surround=trace('M485 695 Q431 694 399 673 Q372 654 380 611 Q387 548 398 482 Q405 444 398 403 Q390 364 386 312 Q384 275 414 249 Q462 211 511 189 Q563 166 622 167 Q672 159 707 173 Q750 189 770 227 Q795 263 830 296 Q855 320 832 362 Q804 403 766 452 Q720 511 670 560 Q618 611 561 661 Q529 695 485 695 Z');
const sand=[
    'M239 352 Q263 339 301 337 Q326 324 351 341 Q377 358 365 380 Q352 402 343 420 Q335 438 356 442 Q386 444 380 465 Q371 489 369 526 Q367 557 343 570 Q306 583 280 560 Q261 545 257 514 Q254 480 247 444 Q240 415 235 379 Q230 360 239 352 Z',
    'M222 224 Q246 196 274 189 Q301 186 337 206 Q358 217 385 224 Q410 235 398 251 Q379 272 334 282 Q289 291 255 280 Q229 272 215 249 Q209 237 222 224 Z',
    'M352 160 Q374 153 405 153 Q436 150 441 133 Q439 118 468 114 Q496 108 511 126 Q528 141 522 158 Q517 176 491 180 Q478 182 460 199 Q440 219 407 210 Q377 204 358 184 Q342 169 352 160 Z',
    'M586 96 Q600 85 635 83 Q660 76 669 86 Q680 93 692 88 Q702 85 702 95 Q709 99 724 91 Q745 86 761 106 Q776 121 775 141 Q774 158 758 165 Q738 169 713 161 Q696 154 664 158 Q637 157 608 168 Q583 176 576 154 Q567 132 579 120 Q592 114 586 96 Z',
    'M779 181 Q791 170 812 177 Q840 185 871 187 Q891 186 899 208 Q909 241 929 247 Q946 253 960 276 Q975 296 948 314 Q924 331 887 324 Q858 320 850 296 Q838 261 812 247 Q789 236 775 212 Q762 193 779 181 Z',
    'M826 399 Q835 382 861 382 Q891 382 918 392 Q959 392 975 412 Q996 443 987 471 Q978 493 953 520 Q928 558 907 596 Q879 638 858 676 Q833 725 818 749 Q803 771 776 773 Q708 782 657 774 Q628 767 610 743 Q597 724 603 681 Q611 647 643 625 Q673 607 700 611 Q733 620 763 608 Q786 601 768 577 Q755 561 738 555 Q717 547 730 529 Q739 516 768 508 Q790 502 794 478 Q796 462 815 453 Q826 443 825 421 Q823 407 826 399 Z'
].map(trace);
const sandRings=sand.map(shape=>geometryPath(shape)),greenRings=geometryPath(green);

const breaks=[
    [-8,7,2.4,-.015,.001],[-6,6,2.4,-.016,-.002],[-4,9,2.5,-.010,.029],
    [.5,10,2.3,0,.017],[4.5,10,2.3,0,-.007],[6.5,7,2.4,.001,.013],
    [-.5,8,2.2,.005,-.012],[3,5.3,2.4,.007,.002],
    [-8,3,2.2,0,-.002],[-6,1,2.2,0,-.005],[.4,3,2.4,-.016,.001],
    [6.5,3,2.4,-.012,.001],[3,0,2.4,-.012,.007],
    [-7,-2,2.4,-.016,-.001],[-.4,-2,2.4,.009,-.004],
    [-6,-5,2.5,.004,-.009],[2.5,-5,2.5,.005,-.010],
    [-8,-7,2.4,0,.002],[-6.5,-9,2.4,0,.012],[-2,-8,2.2,.018,.030]
];
function puttingGrade(across,forward){
    let height=.016*forward;
    for(const [x,z,width,gx,gz] of breaks){
        const dx=across-x,dz=forward-z;
        height+=(gx*dx+gz*dz)*Math.exp(-(dx*dx+dz*dz)/(2*width*width));
    }
    return height*.9144;
}
const centerGrade=puttingGrade(0,0);
const water='M1211 503 Q1211 481 1229 480 Q1246 479 1258 506 Q1301 561 1345 614 Q1397 678 1434 773 L1302 812 Q1276 747 1253 689 Q1230 631 1217 568 Q1210 529 1211 503 Z';
const {waterHeight,waterBounds,pondGrade}=createPond(water,unit,-.52,{reach:27,depth:1.05});
// Work from the photographed tee-side shore, not from a single cross-hole
// cut. The low shelf follows the taper of the pond into the right rough.
const nearShore=createTerrainProfile([[480,1229],[493,1212],[515,1211],[550,1214],
    [600,1224],[650,1239],[700,1257],[750,1277],[795,1295],[812,1302]]);
function pondApproach(x,z){
    if(x<930||x>1324||z<414||z>862)return 0;
    const [shore]=nearShore(z),before=shore-x;
    const cross=ease((z-414)/68)*(1-ease((z-798)/64));
    return -.592*ease((before+15)/22)*(1-ease((before-47)/208))*cross;
}
// Broad climb measured from the foot of the open apron. The full lift starts
// before the point of the green, so its contours are translated, not tilted.
const apronRise=createTerrainProfile([
    [-45,0],[-41,.025],[-36,.17],[-32,.34],[-27,.60],[-22,.89],[-18,1.12],[-16,1.16]
]);
function apronLift(across,forward){
    return apronRise(forward)[0]*(1-ease((Math.abs(across)-21)/14))
        *(1-ease((forward-21)/18));
}
function platformGrade(x,z){
    const dx=(x-anchor[0])/yardsToPlan,dz=(z-anchor[1])/yardsToPlan;
    const across=-dx*sin+dz*cos,forward=dx*cos+dz*sin;
    // Define the two raised pads without changing their positions. The
    // forward tee remains on the lower ground beyond the shared seam.
    const backPad=.56*ease((x-112)/43)*(1-ease((x-425)/87))
        *(1-ease((Math.abs(z-561)-35)/57));
    const middlePad=.27*ease((x-472)/49)*(1-ease((x-705)/83))
        *(1-ease((Math.abs(z-538)-48)/63));
    const forwardTeeFall=.30*ease((x-690)/132)*(1-ease((x-943)/190))
        *(1-ease((Math.abs(z-506)-50)/145));
    const farApron=.25*ease((x-1400)/184)+.095*ease((x-1355)/140)
        *(1-ease((Math.abs(z-533)-68)/80));
    const base=pondGrade(x,z,.14+backPad+middlePad-forwardTeeFall+farApron+pondApproach(x,z));
    const edge=Math.max((Math.abs(across)-13)/8,(Math.abs(forward)-15)/10);
    const lift=apronLift(across,forward);
    return {grade:edge>=1?base+lift:mix(base,.56+puttingGrade(across,forward)-centerGrade,1-ease(edge))+lift,lift};
}

function bunkerProfile(i,x0,z0,heading,floor,reach,stations){
    const c=Math.cos(heading),s=Math.sin(heading),rim=createTerrainProfile(stations),rings=sandRings[i];
    return {rings,sample(x,z){
        const dx=x-x0,dz=z-z0;
        if(Math.abs(dx)>(i===5?140:94)||Math.abs(dz)>(i===5?140:94))return null;
        const across=-dx*s+dz*c,forward=dx*c+dz*s;
        let bank=0;
        if(across>stations[0][0]&&across<stations.at(-1)[0]){
            const [lip,rise]=rim(across),d=(forward-lip)*unit;
            bank=rise*ease((d+1.65)/2.10)*(1-ease((d-.45)/reach));
        }
        return {bank,floor:floor+.011*forward*unit+.006*across*unit};
    }};
}
// Tie the scalloped left bank to the collar and the large right bank back
// into the higher apron. Each of the four smaller rear cuts has its own cap.
const bunkers=[
    bunkerProfile(0,1665.53,406.56,.98,-.38,3.6,[
        [-63.1,8,0],[-54,27.8,.16],[-45,42.8,.29],[-34,51.2,.36],[-25,52.5,.24],
        [-18,51.3,.36],[-9,36.9,.30],[0,17,.24],[9,18.5,.32],[18,23.6,.41],
        [27,16.3,.33],[36,3.5,.24],[45,-6.5,.17],[53,-15,0]
    ]),
    bunkerProfile(1,1775.98,420.04,.33,-.39,3.3,[
        [-44.2,-8,0],[-32,11,.17],[-21,19.7,.23],[-10,21.8,.22],[0,20.7,.29],
        [13,16.7,.20],[24,13.7,.22],[36,12.1,.13],[46.2,3,0]
    ]),
    bunkerProfile(2,1801.06,488.15,.17,-.20,3.1,[
        [-43.1,-5,0],[-31,4.8,.14],[-20,5.8,.22],[-9,7.3,.15],[0,12.8,.22],
        [9,24.9,.29],[20,26.9,.23],[33,23,.16],[41.8,9,0]
    ]),
    bunkerProfile(3,1801.95,603.45,.26,-.19,3.7,[
        [-47.7,-10,0],[-36,16.3,.19],[-26,19.4,.23],[-13,22.5,.26],[-5,21.1,.17],
        [6,21.8,.24],[17,18.2,.17],[28,22.2,.25],[40,17.5,.19],[50.4,-1,0]
    ]),
    bunkerProfile(4,1726.24,687.44,-.07,-.32,3.35,[
        [-40.9,33,0],[-33,44,.17],[-23,43.5,.25],[-12,38.1,.19],[0,32.8,.24],
        [10,29.2,.22],[19,19.3,.17],[28,-5.5,.15],[41.3,-23,0]
    ]),
    bunkerProfile(5,1564.84,625.62,-.54,-.36,3.8,[
        [-121.9,-12,0],[-108,17.1,.18],[-90,28.3,.26],[-72,30.3,.245],[-55,25.6,.22],
        [-43,15.5,.26],[-27,1.9,.23],[-18,-1.4,.17],[-10,37,.28],[0,40.9,.38],
        [17,35.6,.29],[30,38.5,.30],[48,44.5,.26],[60,50,.32],[78,62,.37],
        [95,52,.28],[112,29,.19],[122,10,0]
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
    let {grade,lift}=platformGrade(x,z);
    if(x<1440||x>1895)return grade;
    let bank=0,cut=null;
    for(const [i,bunker] of bunkers.entries()){
        const sample=bunker.sample(x,z);
        if(!sample)continue;
        bank=Math.max(bank,sample.bank);
        if(containsPoint(bunker.rings,x,z))cut={bunker,floor:sample.floor,width:i===5?2.45:i===0?2.0:1.7};
    }
    if(bank&&!containsPoint(greenRings,x,z))grade+=bank*ease(rimDistance(greenRings,x,z)/1.25);
    // Round into the turf at each rim while leaving broad, gently graded sand.
    return cut?mix(grade,cut.floor+lift,ease(rimDistance(cut.bunker.rings,x,z)/cut.width)):grade;
}
const road='M710 1080 Q960 1005 1213 919 Q1470 823 1930 729';
const greenAnchor=point(...anchor);
export const hole16={
    id:'springhaven-16',number:16,name:'The Springhaven Club - Hole 16',
    title:'Across the pond',par:3,
    description:'Carry the pond to a green ringed by six bunkers. The front-left apron leaves an opening.',
    about:'The tee yardages and 29-yard green follow the Springhaven yardage book. The tee and left-side photos guide the low pond bank, rising apron and scalloped grass lips.',
    plan:{width:1920,height:1087,metresPerUnit:unit},
    bounds:{minX:125*unit,maxX:1915*unit,minZ:335*unit,maxZ:934*unit},
    airClearance:18,renderStep:.53,pathWidth:0,
    tees:[tee('1896','1896 (Black)',171,560),tee('rawlins','Rawlins (Blue)',152,556),
        tee('butler','Butler (Silver)',119,536),tee('dixon','Dixon (White)',91,505)],
    greenAnchor,
    pins:[{id:'center',name:'Center',...greenAnchor},{id:'frontLeft',name:'Front left',...point(...onGreen(-5,-11))},
        {id:'backRight',name:'Back right',...point(...onGreen(5,9))}],
    flyoverPoints:[[654,532],[1150,527],[1415,514]].map(([x,z])=>point(x,z)),
    survey:{depthYards:29,actualFront:point(...onGreen(...book(485,680)))},
    shapes:{
        tee:'M155 528 L423 528 L423 596 L155 596 Z M522 488 L705 496 L703 586 L521 580 Z M822 462 L943 462 L943 551 L822 551 Z',
        fairway:'M1371 529 Q1383 484 1428 465 Q1490 431 1540 444 Q1576 447 1606 484 Q1627 510 1602 547 Q1564 562 1548 596 Q1518 638 1466 640 Q1410 643 1386 611 Q1366 585 1371 529 Z',
        surround,green,sand:sand.join(' '),water,
        outOfBounds:road+' L2110 729 L2110 1500 L710 1500 Z'
    },
    // Only the closely mown ramp releases freely under fast, firm conditions.
    // The engine applies normal braking as soon as the ball reaches the rough.
    firmApronRoll(x,z){
        const dx=(x-greenAnchor.x)/.9144,dz=(z-greenAnchor.z)/.9144;
        const across=-dx*sin+dz*cos,forward=dx*cos+dz*sin;
        return ease((forward+40)/5)*(1-ease((forward+16)/4))
            *(1-ease((Math.abs(across+4)-7)/4));
    },
    waterHeight,waterBounds,
    boundaryEdge:road,
    boundaryStakes:sampleGeometryPath(geometryPath(road)[0],22).map(({x,z})=>point(x,z)),
    scenery:{trees:[[154,637,10],[243,641,10],[642,358,12],[817,290,11],[1283,359,10],[1394,353,12],[1577,795,11],[1751,755,10]]
        .map(([x,z,height])=>({...point(x,z),height}))},
    terrain:{baseRipple:0,rippleLength:90,bunkerDepth:0,bunkerBlend:1.8,elevation},
    green:{front:onGreen(0,book(485,680)[1])[0],depth:29*yardsToPlan,center:anchor,blend:[190,170],backToFrontRise:0}
};
