import {createCourse} from '../../core/course.mjs';
import {ease,mix} from '../../core/physics.mjs';
import {geometryPath,containsPoint,sampleGeometryPath} from '../../core/geometry.mjs';

// Dunluce Links No. 16. GPS tee/green anchors from GolfTraxx and plan
// outlines traced from Esri World Imagery. Degrees were converted in each
// axis before rotating into the engine's tee-to-pin frame. Heights are a
// playable reconstruction, not survey data: +10 ft to the green with the
// short/right bank falling about 50 ft (2025 Open and PGA TOUR hole guides).
const origin=[626,305],target=[202,622],east=.309,south=.541;
const dx=(target[0]-origin[0])*east,dz=(target[1]-origin[1])*south;
const length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length,yards=236,offset=yards*.9144-length;
const point=(sx,sy)=>{
    const x=(sx-origin[0])*east,z=(sy-origin[1])*south;
    return {x:x*ux+z*uz+offset,z:-x*uz+z*ux};
};
const trace=path=>path.replace(/(-?\d+) (-?\d+)/g,(_,x,z)=>{
    const p=point(+x,+z);return p.x.toFixed(3)+' '+p.z.toFixed(3);
});
const pin={id:'center',...point(...target)};
const tee={id:'open',name:'Open tee',yards,x:0,z:0};
const green=trace('M140 619 Q160 599 190 596 Q221 592 240 599 Q264 607 255 625 Q247 644 207 648 Q171 653 149 644 Q132 638 140 619 Z');
const surround=trace('M117 620 Q148 586 185 582 Q221 576 252 586 Q277 596 277 616 Q273 651 224 662 Q181 676 141 664 Q114 654 117 620 Z');
const teeShape=trace('M598 304 Q603 294 616 290 Q631 291 640 303 Q643 313 635 325 L624 337 Q610 335 609 324 Q601 319 598 304 Z');
const bailout=trace('M232 588 Q271 569 308 548 Q349 524 386 507 Q434 486 469 468 Q508 444 535 412 Q556 393 559 359 Q560 338 580 332 Q596 324 615 335 Q636 351 619 377 Q593 412 567 434 Q539 465 507 490 Q470 510 429 532 Q391 553 356 576 Q314 604 276 635 Q259 642 241 631 Z');
const fescueBank=trace('M101 587 Q162 561 209 549 Q265 513 321 500 Q397 481 456 439 Q500 409 531 362 Q554 330 576 324 Q558 360 551 391 Q531 435 465 470 Q391 507 335 535 Q272 565 232 587 Q151 576 117 620 Z');
const lowerDunes=trace('M282 695 Q316 634 390 607 Q462 575 520 569 Q565 566 613 595 Q631 625 576 660 Q490 683 454 732 Q387 768 334 756 Z M12 489 Q61 449 105 467 Q152 498 123 540 Q99 578 38 564 L-25 545 Z');
const adjacentTurf=trace('M-100 390 Q-1 358 83 340 Q162 320 238 289 Q309 257 357 247 Q400 223 434 220 Q494 213 513 238 Q528 271 482 284 Q436 298 386 307 Q324 329 287 359 Q210 391 137 416 Q80 438 31 453 Q-49 468 -100 468 Z');
// Short turf in the natural bowl left of the putting surface.
const hollowCollar='M200 -19 Q207 -27 216 -26 Q223 -25 227 -20 Q224 -16 218 -14 Q208 -13 203 -15 Z';
const hollow={x:215.9,z:-21.7};
const greenRings=geometryPath(green),[greenEdge]=greenRings;
const collarEdge=sampleGeometryPath(greenEdge,96);
const teeRings=geometryPath(teeShape);
const mown=geometryPath([teeShape,green,surround,hollowCollar,bailout].join(' '));
function plateauBlend(x,z){
    const width=z<0?6.4:4.8;
    if(x<greenEdge.minX-width||x>greenEdge.maxX+width||z<greenEdge.minZ-width||z>greenEdge.maxZ+width)return 1;
    if(containsPoint(greenRings,x,z))return 0;
    let nearest=width*width;
    for(let i=1;i<collarEdge.length;i++){
        const a=collarEdge[i-1],b=collarEdge[i],dx=b.x-a.x,dz=b.z-a.z;
        const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));
        nearest=Math.min(nearest,(x-a.x-t*dx)**2+(z-a.z-t*dz)**2);
    }
    return ease((Math.sqrt(nearest)-.65)/(width-.65));
}
const bounds={minX:-70,maxX:302,minZ:-140,maxZ:140};
const playBounds={minX:-15,maxX:272,minZ:-71,maxZ:83};
const gaussian=(x,z,a,b,w,d)=>Math.exp(-(((x-a)/w)**2+((z-b)/d)**2));
function altitude(x,z){
    // The floor forms a grassed valley, not a water or out-of-play penalty.
    // Its bank cuts diagonally across the carry before bending around the green.
    const bank=mix(-24,19,ease((x-110)/115));
    const low=ease((z-bank)/19)*(1-ease((z-bank-31)/35));
    const valley=ease((x-12)/44)*(1-ease((x-239)/28));
    const dune=1.85*Math.sin(x/33+z/16)+.85*Math.cos(x/11-z/13)+.46*Math.sin(x/5+z/5);
    const crest=.85+2.2*ease((x-115)/85);
    let y=crest+dune-(16.8+1.9*Math.cos(x/28))*low*valley;
    y+=3.8*gaussian(x,z,142,-56,70,28)+3.5*gaussian(x,z,95,74,40,20);
    const distance=Math.hypot((x-pin.x)/23,z/14.5);
    const greenY=3.05+.017*(x-pin.x)-.010*z+.17*Math.cos(x/8+z/10);
    const outside=mix(greenY,y,ease((distance-.87)/.64))-1.48*gaussian(x,z,hollow.x,hollow.z,10,5.7);
    // Carry the center contours all the way to the traced grass edge.
    // The severe banks start at the collar, not on the putting surface.
    y=mix(greenY,outside,plateauBlend(x,z));
    return mix(0,y,ease((Math.hypot(x,z)-4)/10));
}
const fescue=[];
for(let i=0;i<930;i++){
    const x=-38+((i*197)%937)/937*330,z=-100+((i*419)%941)/941*200;
    if(!containsPoint(mown,x,z)&&((x>0&&x<246&&z>6&&altitude(x,z)<-2.6)||Math.abs(z)>37&&((i*97)%13)<7)){
        fescue.push({x,z,height:.42+(i%8)*.095,radius:.21+(i%4)*.065});
    }
}

const roughColors=[[.44,.45,.27],[.53,.51,.33],[.48,.48,.30],[.61,.56,.36]];
for(let i=0;i<1360;i++){
    const x=16+((i*563)%1357)/1357*222;
    const bank=mix(-24,19,ease((x-110)/115));
    const z=bank+3+((i*769)%1361)/1361*39;
    if(!containsPoint(mown,x,z)&&Math.cos(x*.40+z*1.12)+Math.sin(x*.24-z*.57)>-.6){
        fescue.push({x,z,height:.32+(i*3%9)*.09,radius:.28+(i*5%6)*.08,color:roughColors[i%4]});
    }
}

// A continuous light left route and broken shadows on the grassed bank
// make the carry readable at address. These marks are visual only.
function paintGroundDetails(c){
    const tone=(x,z,w,d,angle,rgb,alpha)=>{
        c.save();c.translate(x,z);c.rotate(angle);c.scale(w,d);
        const ink=c.createRadialGradient(0,0,0,0,0,1);
        ink.addColorStop(0,`rgba(${rgb},${alpha})`);
        ink.addColorStop(.52,`rgba(${rgb},${alpha*.74})`);
        ink.addColorStop(1,`rgba(${rgb},0)`);
        c.fillStyle=ink;c.fillRect(-1,-1,2,2);c.restore();
    };
    c.save();c.clip(new Path2D(bailout+' '+hollowCollar));
    for(const [x,z] of [[35,-9],[71,-15],[119,-21],[169,-22],[202,-14],[215,-22]])
        tone(x,z,26,6,.05,'161,170,98',.41);
    tone(215,-22,13,7,.19,'61,84,37',.33);
    c.restore();
    c.save();
    const ravine='M16 -74 L241 -74 L241 91 L16 91 Z ';
    for(const strip of [bailout,surround,hollowCollar])c.clip(new Path2D(ravine+strip),'evenodd');
    for(const [x,z,w,d,a] of [[43,3,28,12,-.17],[77,10,33,18,.15],[122,12,35,18,.08],[165,24,31,17,.13],[210,36,35,15,.39]])
        tone(x,z,w,d,a,'37,46,24',.68);
    for(const [x,z,w,d,a] of [[46,-4,26,5,.15],[107,-4,19,8,-.4],[150,9,22,7,.24],[188,21,28,6,.24],[216,24,22,6,.27]])
        tone(x,z,w,d,a,'173,157,96',.39);
    c.restore();
    c.save();const tee=new Path2D(teeShape);c.clip(tee);
    c.strokeStyle='rgba(57,77,46,.42)';c.lineWidth=.9;c.stroke(tee);
    c.restore();
}

const layout={
    name:'Royal Portrush Golf Club',courseName:'Royal Portrush · Dunluce Links',
    playTitle:'Calamity Corner · No. 16 · Par 3',cardLabel:'Royal Portrush',
    id:'royal-portrush-16',number:16,par:3,title:'Calamity Corner',
    plan:{metresPerUnit:1},bounds,playBounds,atlasBounds:bounds,renderStep:1.15,airClearance:16,
    teeCamera:{back:6.3,height:2.8,look:23,targetRise:-.12,lens:1.18},
    teeAimNote:'Favor left · Short right drops',
    palette:{tee:'#78975c',fairway:'#87a660',coastalScrub:'#756f46'},paintGroundDetails,
    shapes:{tee:teeShape,green,surround:surround+' '+hollowCollar,fairway:bailout,teeArea:adjacentTurf,coastalScrub:fescueBank+' '+lowerDunes},
    scenery:{trees:[],buildings:[],fescue},
    tees:[tee],pins:[pin],aimPoints:[],flyoverPoints:[],
    green:{center:[pin.x,pin.z],blend:[22,15],front:pin.x-19,depth:38,backToFrontRise:0},
    terrain:{baseRipple:0,rippleLength:1,elevation:altitude,bunkerDepth:0,bunkerBlend:1}
};

export const royalPortrush16={...layout,create(){
    const course=createCourse(layout);
    const renderGround=(x,z)=>{
        const base=course.ground(x,z);
        // Reveal more of the chasm just beyond the right tee edge without
        // changing the tee, line to the flag or the playable valley below.
        if(x<6||x>64||z<.45||containsPoint(teeRings,x,z))return base;
        return base-1.5*gaussian(x,z,20,10,17,13)*ease((x-6)/13)*ease((z-.45)/5)*(1-ease((x-54)/10));
    };
    return {...course,renderGround};
}};
