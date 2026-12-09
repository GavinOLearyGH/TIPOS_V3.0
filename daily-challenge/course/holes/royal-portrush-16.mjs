import {ease,mix} from '../../core/physics.mjs';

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
const hollow=point(245,641);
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
    y=mix(greenY,y,ease((distance-.87)/.64));
    y-=2.75*gaussian(x,z,hollow.x,hollow.z,9,6);
    return mix(0,y,ease((Math.hypot(x,z)-4)/10));
}
const fescue=[];
for(let i=0;i<930;i++){
    const x=-38+((i*197)%937)/937*330,z=-100+((i*419)%941)/941*200;
    if(x>0&&x<246&&z>6&&altitude(x,z)<-2.6||Math.abs(z)>37&&((i*97)%13)<7){
        fescue.push({x,z,height:.42+(i%8)*.095,radius:.21+(i%4)*.065});
    }
}

export const royalPortrush16={
    name:'Royal Portrush Golf Club',courseName:'Royal Portrush · Dunluce Links',
    playTitle:'Calamity Corner · No. 16 · Par 3',cardLabel:'Royal Portrush',
    id:'royal-portrush-16',number:16,par:3,title:'Calamity Corner',
    plan:{metresPerUnit:1},bounds,playBounds,atlasBounds:bounds,renderStep:1.15,airClearance:16,
    teeCamera:{back:6.3,height:2.8,look:23,targetRise:-.2},
    shapes:{tee:teeShape,green,surround,fairway:bailout,teeArea:adjacentTurf,coastalScrub:fescueBank+' '+lowerDunes},
    scenery:{trees:[],buildings:[],fescue},
    tees:[tee],pins:[pin],aimPoints:[],flyoverPoints:[],
    green:{center:[pin.x,pin.z],blend:[22,15],front:pin.x-19,depth:38,backToFrontRise:0},
    terrain:{baseRipple:0,rippleLength:1,elevation:altitude,bunkerDepth:0,bunkerBlend:1}
};
