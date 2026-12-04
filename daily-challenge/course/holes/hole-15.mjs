import {containsPoint, geometryPath, sampleGeometryPath} from '../../core/geometry.mjs';
import {clamp, ease, mix} from '../../core/physics.mjs';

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
const front=book(786,601)[1];

// Preserve the contrasting local breaks and the steeper front-left shoulder.
const breaks=[
    [-4,6,2.7,-.008,.005],[0,10,2.7,.011,.009],[8,8,2.5,-.005,-.007],
    [-5,2,2.3,.008,-.012],[2,5,2.5,-.008,-.008],[-5,-2,2.6,.007,.018],
    [1,0,2.6,-.005,.012],[-8,0,2.3,-.010,.011],[-8,-3,2.5,.015,-.012],
    [-8,-7,2.5,.006,-.029],[.5,-7,2.7,.001,.013],[-5,-8,2.5,.008,-.010],
    [4,-5,2.3,-.013,.001],[-7,-9,2.2,.032,.023]
];
function puttingGrade(across,forward){
    let height=.009*forward;
    for(const [x,z,width,gx,gz] of breaks){
        const dx=across-x,dz=forward-z;
        height+=(gx*dx+gz*dz)*Math.exp(-(dx*dx+dz*dz)/(2*width*width));
    }
    return height*.9144;
}

const water='M535 491 Q554 478 575 499 Q589 515 586 548 Q589 578 602 599 Q615 622 595 636 Q575 652 545 643 Q512 638 508 611 Q503 591 513 566 Q526 542 524 521 Q521 501 535 491 Z';
const shore=geometryPath(water)[0];
const waterHeight=-.36;
const waterBounds={minX:shore.minX*unit,maxX:shore.maxX*unit,minZ:shore.minZ*unit,maxZ:shore.maxZ*unit};
function pondGrade(x,z,grade){
    const reach=17;
    if(x<shore.minX-reach||x>shore.maxX+reach||z<shore.minZ-reach||z>shore.maxZ+reach)return grade;
    let distance=Infinity;
    for(let i=1;i<shore.length;i++){
        const [ax,az]=shore[i-1],dx=shore[i][0]-ax,dz=shore[i][1]-az;
        const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1);
        distance=Math.min(distance,Math.hypot(x-ax-t*dx,z-az-t*dz));
    }
    const edge=waterHeight-.04;
    return containsPoint([shore],x,z)?edge-.7*ease(distance/18):mix(edge,grade,ease(distance/reach));
}
const centerGrade=puttingGrade(0,0);
function elevation(x,z){
    const dx=(x-anchor[0])/yardsToPlan,dz=(z-anchor[1])/yardsToPlan;
    const across=-dx*sin+dz*cos,forward=dx*cos+dz*sin;
    const fairway=.18+.86*ease((x-680)/470)-.65*ease((x-1180)/440);
    const edge=Math.max((Math.abs(across)-14)/9,(Math.abs(forward)-14)/10);
    if(edge>=1)return pondGrade(x,z,fairway);
    return mix(fairway,.40+puttingGrade(across,forward)-centerGrade,1-ease(edge));
}

const road='M0 541 Q310 629 560 657 Q871 662 1190 653 Q1630 644 1940 642';
const greenAnchor=point(...anchor);
export const hole15={
    id:'springhaven-15',number:15,name:'The Springhaven Club - Hole 15',
    title:'The downhill approach',par:4,
    description:'Find the wide landing area beyond the pond. The fairway narrows past three left bunkers and descends to a small green.',
    about:'The tee distances, bunker references and 26-yard green follow the Springhaven yardage book. Bunker depths, pond level and grades away from the green are estimates.',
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
        fairway:'M652 455 Q669 391 751 380 Q851 354 972 361 Q1058 358 1120 381 Q1144 399 1174 381 Q1211 380 1232 408 Q1268 436 1312 447 Q1402 471 1471 482 Q1515 494 1543 491 Q1586 485 1624 511 Q1660 530 1681 539 Q1702 562 1670 582 Q1639 595 1587 592 Q1471 588 1378 568 Q1282 546 1175 518 Q1072 492 987 495 Q907 500 837 518 Q772 539 720 532 Q667 526 652 455 Z',
        green,surround,water,
        sand:[
            'M1117 359 Q1123 348 1138 353 Q1150 356 1158 344 Q1170 332 1180 341 Q1192 350 1182 367 Q1174 374 1173 382 Q1168 392 1154 389 Q1139 389 1137 378 Q1136 370 1126 370 Q1118 368 1117 359 Z',
            'M1214 416 Q1216 406 1229 409 Q1240 411 1247 419 Q1263 421 1257 433 Q1250 442 1235 448 Q1222 453 1219 443 Q1219 436 1221 431 Q1218 428 1214 416 Z',
            'M1543 467 Q1545 453 1559 455 Q1572 455 1579 465 Q1593 456 1601 465 Q1610 475 1597 488 Q1590 501 1576 502 Q1566 503 1561 493 Q1546 487 1543 467 Z',
            leftGreenSand,rightGreenSand
        ].join(' '),
        outOfBounds:road+' L2050 642 L2050 1250 L0 1250 Z'
    },
    waterHeight,waterBounds,
    boundaryStakes:sampleGeometryPath(geometryPath(road)[0],24).map(({x,z})=>point(x,z)),
    scenery:{trees:[
        [127,484,12],[304,444,11],[403,435,12],[542,402,13],[626,357,10],[755,322,11],
        [940,288,13],[1031,311,14],[1331,384,12],[1820,544,11],
        [424,626,12],[816,589,12],[902,639,10],[1143,553,14],[1289,618,11],
        [1382,585,10],[1484,600,11],[1654,651,13]
    ].map(([x,z,height])=>({...point(x,z),height}))},
    terrain:{baseRipple:0,rippleLength:90,bunkerDepth:1.05,bunkerBlend:1.9,elevation},
    green:{front:onGreen(0,front)[0],depth:26*yardsToPlan,center:anchor,blend:[160,145],backToFrontRise:0}
};
