import {ease, mix} from '../../core/physics.mjs';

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

// A broad back-to-front fall with the local cross-breaks and steeper shoulders.
const breaks=[
    [-6,14,2.8,-.013,.011],[0,12,2.8,-.012,.008],[7,12,2.8,.010,.006],
    [-7,6,3,-.012,-.002],[4,6,2.8,.005,-.010],[8,7,2.8,.012,.002],
    [-4,0,3,-.009,-.005],[4,0,3,-.011,.007],[5,-6,3,-.012,.007],
    [-4,-6,3,-.007,.004],[0,-12,3,0,-.009],
    [-9,-15,2.7,.012,.024],[8,-16,2.6,-.010,.046],[-8,17,2.6,-.010,.037]
];
function puttingGrade(across,forward){
    let height=.019*forward;
    for(const [x,z,width,gx,gz] of breaks){
        const dx=across-x,dz=forward-z;
        height+=(gx*dx+gz*dz)*Math.exp(-(dx*dx+dz*dz)/(2*width*width));
    }
    return height*.9144;
}
const centerGrade=puttingGrade(0,0);
function elevation(x,z){
    const dx=(x-anchor[0])/yardsToPlan,dz=(z-anchor[1])/yardsToPlan;
    const across=-dx*sin+dz*cos,forward=dx*cos+dz*sin;
    const apron=.35*ease((x-1060)/420);
    const teeRise=(1-ease((x-420)/700))*(.90+.55*ease((z-520)/125)*(1-ease((x-410)/150)));
    const edge=Math.max((Math.abs(across)-15)/8,(Math.abs(forward)-21)/10);
    if(edge>=1)return apron+teeRise;
    return mix(apron+teeRise,.57+puttingGrade(across,forward)-centerGrade,1-ease(edge));
}

const greenAnchor=point(...anchor);
export const hole13={
    id:'springhaven-13',number:13,name:'The Springhaven Club - Hole 13',
    title:'The hourglass green',par:3,
    description:'Three bunkers frame a deep hourglass green. A broad apron gives a short miss somewhere to finish.',
    about:'The tee yardages and 40-yard green follow the Springhaven yardage book. Bunker depths, terrain away from the green and the connection to Hole 12 are first-pass estimates.',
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
        sand:[leftSand,rightSand,'M1395 501 Q1402 488 1419 468 Q1428 452 1447 454 Q1472 457 1487 473 Q1494 483 1487 501 Q1484 520 1477 534 Q1471 544 1439 538 Q1406 531 1397 521 Q1390 513 1395 501 Z'].join(' ')
    },
    scenery:{trees:[[237,312,10],[466,316,11],[521,674,9],[857,768,10],[1292,362,12],[1678,162,14],[1847,143,11],[1852,311,12],[1365,836,10]]
        .map(([x,z,height])=>({...point(x,z),height}))},
    terrain:{baseRipple:0,rippleLength:90,bunkerDepth:1.05,bunkerBlend:1.9,elevation},
    green:{front:onGreen(0,book(851,595)[1])[0],depth:40*yardsToPlan,center:anchor,blend:[205,180],backToFrontRise:0}
};
