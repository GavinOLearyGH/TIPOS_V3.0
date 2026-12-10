import {createCourse} from '../../core/course.mjs';
import {geometryPath,containsPoint} from '../../core/geometry.mjs';
import {clamp,ease,mix} from '../../core/physics.mjs';

// Golden Bell: 155 yards on the Masters card. The plan uses Esri imagery,
// GolfTraxx tee/green anchors, and the Masters and GDO overhead guides.
// The tee, creek and green use USGS 3DEP elevations rounded to relative
// heights; the green contours, banks, planting and bridge are game models.
const origin=[706,193],target=[445,526],east=.297,south=.3556,yards=155;
const dx=(target[0]-origin[0])*east,dz=(target[1]-origin[1])*south;
const length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length,scale=yards*.9144/length;
const point=(sx,sy)=>{
    const x=(sx-origin[0])*east,z=(sy-origin[1])*south;
    return {x:(x*ux+z*uz)*scale,z:(-x*uz+z*ux)*scale};
};
const trace=path=>path.replace(/(-?\d+) (-?\d+)/g,(_,x,z)=>{
    const p=point(+x,+z);return p.x.toFixed(3)+' '+p.z.toFixed(3);
});

const teePad=trace('M680 192 L700 164 Q704 159 712 165 L739 182 Q744 185 738 192 L716 221 Q712 225 707 222 L680 204 Q675 199 680 192 Z');
const sideTee=trace('M708 225 L734 189 Q741 187 748 194 L757 201 Q761 205 756 210 L735 240 Q730 247 725 241 Z');
const shortGrass=trace('M615 183 Q650 148 702 146 Q752 150 773 192 Q778 229 771 252 Q764 279 789 300 Q775 337 748 358 Q698 385 614 401 Q533 426 469 436 Q415 450 338 462 Q300 476 280 469 Q264 458 265 420 Q281 389 324 368 Q379 334 417 304 Q462 286 529 280 Q593 260 615 183 Z');
const green=trace('M381 534 Q385 520 399 515 Q411 512 423 519 Q436 523 447 523 Q460 523 477 530 Q490 535 483 545 Q476 555 461 554 Q447 554 435 547 Q424 540 413 544 Q398 552 387 550 Q378 547 381 534 Z');
const apron=trace('M365 528 Q371 506 392 504 Q410 502 431 511 Q451 511 470 519 Q491 522 502 533 Q510 546 491 558 Q475 566 460 566 Q436 561 419 555 Q403 565 385 561 Q363 557 365 528 Z');
const sand=trace('M438 504 Q438 498 449 498 Q455 499 462 496 Q473 496 477 501 Q480 509 472 514 Q466 518 455 513 Q449 513 443 513 Q437 511 438 504 Z M398 563 Q404 556 414 558 Q425 557 431 563 Q434 572 423 575 Q411 578 404 574 Q396 571 398 563 Z M435 568 Q438 561 448 563 Q455 567 453 575 Q449 581 441 578 Q435 577 435 568 Z');
const farBank=trace('M282 515 Q350 501 410 487 Q463 475 499 470 Q539 460 572 453 Q615 445 652 434 Q678 427 704 420 Q683 458 650 473 Q608 486 569 500 Q549 522 519 542 Q499 572 465 582 Q423 591 371 586 Q333 571 299 551 Q286 537 282 515 Z');
const creek=trace('M-275 530 Q-24 474 130 472 Q245 471 310 455 Q400 446 476 443 Q556 433 617 414 Q677 394 723 376 Q773 359 803 343 Q819 311 814 297 Q812 273 855 264 Q903 252 918 271 Q943 291 1001 279 Q1190 246 1360 255 L1370 382 Q1160 391 1008 390 Q940 419 891 410 Q833 415 789 434 Q725 442 660 453 Q596 471 539 476 Q457 496 392 510 Q316 528 257 532 Q116 526 -44 557 L-237 579 L-275 530 Z');
const forestFloor=trace('M318 576 Q367 571 404 586 Q444 585 475 580 Q512 559 557 557 Q588 531 632 520 Q692 513 715 473 L799 454 Q889 450 937 405 Q1041 418 1115 376 L1280 960 L120 980 L190 683 Z');

const tee={id:'masters',name:'Masters tee',yards,x:0,z:0};
const pin={id:'center',name:'Center',...point(...target)};
// 2026 Masters R4 reference: 19 on, five in from the right. Fit the
// placement to this traced surface without moving the 155-yard tee.
const sundayPin={id:'sunday-right',name:'Sunday · Back right',x:153.42,z:10.50};
const bounds={minX:-70,maxX:253,minZ:-151,maxZ:134};
const playBounds={minX:-14,maxX:190,minZ:-46,maxZ:45};
const waterHeight=0,wetPath=geometryPath(creek),greenPath=geometryPath(green);
const wet=(x,z)=>containsPoint(wetPath,x,z);
function edgeDistance(paths,x,z){
    let best=121;
    for(const ring of paths)for(let i=1;i<ring.length;i++){
        const [a,b]=ring[i-1],[c,d]=ring[i],dx=c-a,dz=d-b;
        const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1);
        best=Math.min(best,(x-a-t*dx)**2+(z-b-t*dz)**2);
    }
    return Math.sqrt(best);
}
const hill=(x,z,a,b,w,d)=>Math.exp(-(((x-a)/w)**2+((z-b)/d)**2));
function elevation(x,z){
    if(wet(x,z))return -.58;
    // The tee is about 2.7 m above the green. Keep the low creek banks
    // steep enough that a short-side miss can feed back into the water.
    const teeSide=4.35-3.15*ease((x-18)/70)+.29*Math.sin(x/16+z/17)+.20*Math.cos(z/13);
    const bank=mix(teeSide,1.52+2.8*ease((x-148)/39),ease((x-96)/32));
    const woods=hill(x,z,189,-18,38,46)*1.63+hill(x,z,173,55,34,23)*.8;
    const along=x-pin.x-.46*z;
    const greenY=1.67+.015*along-.016*z+.12*Math.cos(z/8)+.085*Math.sin(along/4)
        +.135*ease((z-7)/8);
    const intoGreen=1-ease((Math.hypot(along/9.7,z/16.5)-1.05)/1.07);
    const shape=mix(bank+woods,greenY,intoGreen);
    const lip=mix(.14,shape,ease(edgeDistance(wetPath,x,z)/5.6));
    // Keep the shaved creek bank below the green. In the right lobe a
    // shore blend that runs onto the putting surface turns lags into water balls.
    const greenWeight=x>132&&x<164&&Math.abs(z)<20?
        (containsPoint(greenPath,x,z)?1:1-ease(edgeDistance(greenPath,x,z)/3.1)):0;
    return mix(4.35,mix(lip,greenY,greenWeight),ease((Math.hypot(x,z)-5.2)/9.6));
}

const bridgeNear=point(600,419),bridgeFar=point(621,475);
const span=Math.hypot(bridgeFar.x-bridgeNear.x,bridgeFar.z-bridgeNear.z);
const ax=(bridgeFar.x-bridgeNear.x)/span,az=(bridgeFar.z-bridgeNear.z)/span;
const across=(t,v,y)=>[bridgeNear.x+t*ax-v*az,y,bridgeNear.z+t*az+v*ax];
const deckWidth=2.95;
const deckY=t=>.91+1.05*Math.sin(Math.PI*clamp(t/span,0,1))+.16*(t/span);
const bridgeHeight=(x,z)=>{
    const wx=x-bridgeNear.x,wz=z-bridgeNear.z,t=wx*ax+wz*az;
    return t>=0&&t<=span&&Math.abs(-wx*az+wz*ax)<deckWidth/2?deckY(t):undefined;
};

const treePositions=[
 [158,-49,16],[158,-33,14],[170,-25,19],[171,-11,17],[171,4,19],[166,17,14],[179,25,18],
 [162,34,12],[157,46,17],[148,61,18],[133,76,17],[178,-49,23],[184,-32,17],[179,-16,21],
 [192,-9,17],[186,8,21],[194,24,20],[185,40,18],[188,59,22],[203,-45,19],[210,-24,24],
 [208,-6,18],[208,12,18],[211,34,20],[206,61,16],[191,78,22],[165,83,16],
 [212,-54,18],[222,-38,19],[221,-18,24],[229,5,22],[224,17,18],[225,47,18],[217,64,22],
 [129,-51,18],[114,-45,13],[94,-53,18],[71,-61,15],[53,-56,16],[31,-50,17],
 [4,-34,15],[-13,-44,20],[-18,-24,19],[-25,10,18],[-19,24,14],
 [12,28,17],[21,41,15],[51,53,19],[76,64,18],[110,85,14],[131,91,15]
];
const trees=treePositions.map(([x,z,height],i)=>({x,z,height,profile:i%7===0?'pine':i%3===0?'tuliptree':i%2?'oak':'maple',
    tint:.92+(i*7%11)*.017})).filter(tree=>!wet(tree.x,tree.z));

const layout={
    name:'Augusta National Golf Club',courseName:'Augusta National · Amen Corner',
    playTitle:'Golden Bell · No. 12 · Par\u00a03',cardLabel:'Augusta National',
    id:'augusta-national-12',number:12,par:3,title:'Golden Bell',
    plan:{metresPerUnit:1},bounds,playBounds,atlasBounds:bounds,renderStep:1.05,airClearance:18,waterHeight,
    waterBounds:{minX:-225,maxX:330,minZ:-270,maxZ:270},
    teeCamera:{back:6.1,height:2.6,look:22,targetRise:-.8},teeAimNote:'Carry Rae’s Creek',
    palette:{sand:'#f1ebdc'},
    shapes:{tee:teePad,teeArea:sideTee,green,surround:apron,fairway:shortGrass+' '+farBank,sand,water:creek,coastalScrub:forestFloor},
    scenery:{trees,buildings:[]},
    tees:[tee],pins:[pin,sundayPin],aimPoints:[],flyoverPoints:[],
    green:{center:[pin.x,pin.z],blend:[12,17],front:130,depth:27,backToFrontRise:0},
    terrain:{baseRipple:0,rippleLength:1,elevation,bunkerDepth:.72,bunkerBlend:1.32},
    mapFeatures:[{color:'#b9ad93',points:[[0,-1.5],[span,-1.5],[span,1.5],[0,1.5]].map(([t,v])=>{
        const [x,,z]=across(t,v,0);return {x,z};
    })}],
    decorate({quad,ellipsoid}){
        const solid=[],half=deckWidth/2,stone=[.51,.47,.40],walk=[.51,.59,.34];
        const breaks=54;
        for(let i=0;i<breaks;i++){
            const a=i*span/breaks,b=(i+1)*span/breaks,dyA=deckY(a),dyB=deckY(b);
            const arch=t=>{
                const section=t/span*3,local=section%1;
                return local<.12||local>.88?-.22:.18+.76*Math.sqrt(Math.max(0,1-((local-.5)/.37)**2));
            };
            quad(solid,across(a,-half,dyA),across(a,half,dyA),across(b,half,dyB),across(b,-half,dyB),walk);
            for(const v of [-half,half]){
                const face=i%4===0?stone.map(c=>c*.89):stone;
                quad(solid,across(a,v,arch(a)),across(b,v,arch(b)),across(b,v,dyB+.26),across(a,v,dyA+.26),face);
                const inner=v-Math.sign(v)*.21;
                quad(solid,across(a,v,dyA+.26),across(b,v,dyB+.26),across(b,inner,dyB+.26),across(a,inner,dyA+.26),stone.map(c=>c*1.15));
                quad(solid,across(a,inner,dyA),across(b,inner,dyB),across(b,inner,dyB+.26),across(a,inner,dyA+.26),stone);
            }
            quad(solid,across(a,-half,arch(a)),across(a,half,arch(a)),across(b,half,arch(b)),across(b,-half,arch(b)),stone.map(c=>c*.74));
        }
        // Planting is scenery only; the grass and sand underneath remain playable.
        for(let i=0;i<37;i++){
            const z=-49+i*2.53,x=160+.27*z+.0025*z*z+Math.sin(i*2.08)*2.34;
            const y=elevation(x,z),r=1.33+(i*13%7)*.12;
            ellipsoid(solid,x,y+.52*r,z,r,.59*r,.91*r,[.27,.39,.18],7,4);
            const colors=[[.86,.34,.53],[.79,.71,.68],[.64,.22,.35],[.92,.46,.60]];
            const flower=colors[Math.floor(i/3)%colors.length];
            for(let k=0;k<6;k++){
                const theta=k*2.399+i*.51;
                ellipsoid(solid,x+.67*r*Math.cos(theta),y+r*(.75+.23*(k%3)),z+.6*r*Math.sin(theta),
                    .34*r,.25*r,.39*r,flower,6,3);
            }
        }
        return {solid,mesh:[]};
    }
};
export const augustaNational12={...layout,create(){
    const course=createCourse(layout),terrainSurface=(x,z)=>wet(x,z)?'water':course.surface(x,z);
    return {...course,terrainGround:course.ground,terrainSurface,
        // Offer the safe line at the tee. From the saved lie, aim at the
        // actual cup rather than at the archived center location.
        aimTarget:(ball,activePin=pin)=>Math.hypot(ball.x-tee.x,ball.z-tee.z)<4?pin:activePin,
        ground:(x,z)=>bridgeHeight(x,z)??course.ground(x,z),
        surface:(x,z)=>bridgeHeight(x,z)===undefined?terrainSurface(x,z):'bridge',
        bridgeHeight,waterLevelAt:(x,z)=>wet(x,z)?waterHeight:-Infinity};
}};
