import {createCourse} from '../../core/course.mjs';
import {geometryPath,containsPoint} from '../../core/geometry.mjs';
import {ease,mix} from '../../core/physics.mjs';
import {bunkerGrassClearance,createBunkerProfile} from '../bunker-profile.mjs';

// West Links No. 15. Esri aerial plan with a GolfTraxx tee/green reference;
// scale the chosen back-left pin to the club's 189-yard card. Elevations
// are reconstructed for play, not surveyed. The restored front-left
// bunker has a roughly six-foot face (Fried Egg restoration report).
const origin=[273,312],target=[788,423],east=.329,south=.589,yards=189;
const dx=(target[0]-origin[0])*east,dz=(target[1]-origin[1])*south;
const length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length,scale=yards*.9144/length;
const point=(sx,sy)=>{
    const x=(sx-origin[0])*east,z=(sy-origin[1])*south;
    return {x:(x*ux+z*uz)*scale,z:(-x*uz+z*ux)*scale};
};
const trace=path=>path.replace(/(-?\d+) (-?\d+)/g,(_,x,z)=>{
    const p=point(+x,+z);return p.x.toFixed(3)+' '+p.z.toFixed(3);
});

const green=trace('M704 421 Q709 408 727 401 Q745 398 761 401 Q783 400 801 406 Q821 415 820 425 Q814 435 797 441 Q777 448 750 444 Q733 441 714 435 Q703 430 704 421 Z');
const surround=trace('M701 420 Q704 403 718 394 Q743 387 776 394 Q806 394 822 407 Q838 416 833 430 Q825 449 795 452 Q768 456 746 451 Q716 450 704 438 Z');
const teeShape=trace('M250 304 Q262 295 276 300 L295 308 Q308 321 294 332 Q282 340 271 332 L251 322 Q242 316 250 304 Z');
const fairway=trace('M455 350 Q491 347 523 355 Q564 361 594 370 Q641 370 667 383 Q683 392 683 407 Q682 430 670 442 Q653 438 641 432 Q612 431 580 409 Q547 391 513 387 Q484 389 464 376 Q452 367 455 350 Z');
const leftSand=trace('M679 392 Q684 384 692 383 Q708 384 722 375 Q733 372 741 381 Q750 393 739 398 Q716 400 699 404 Q682 406 679 392 Z');
const carrySand=trace('M529 414 Q533 407 542 406 Q551 405 554 411 Q555 419 547 421 Q535 424 530 420 Z M561 395 Q563 389 572 388 Q580 390 577 397 Q571 402 564 400 Z');
const rightSand=trace('M648 459 Q652 450 661 453 Q670 458 664 465 Q656 471 650 467 Z M681 459 Q686 452 694 454 Q704 457 699 464 Q689 469 682 465 Z M721 462 Q724 457 730 458 Q740 461 736 466 Q728 471 722 467 Z');
const sand=[leftSand,carrySand,rightSand].join(' ');
const adjacent=trace('M434 278 Q466 253 503 252 Q537 247 571 258 Q607 269 622 285 Q620 310 569 317 Q528 319 489 315 Q452 313 435 301 Z M755 371 Q781 362 820 368 Q862 365 875 377 Q869 390 846 399 Q811 400 786 389 Q768 381 755 371 Z');
const scrub=trace('M265 355 Q305 337 347 345 Q380 359 393 381 Q389 405 356 414 Q311 420 284 402 Q266 382 265 355 Z M377 401 Q410 387 445 397 Q470 404 503 430 Q513 452 490 462 Q456 468 427 446 Q412 429 377 424 Z M575 422 Q614 411 639 433 Q658 447 652 451 Q622 469 591 453 Q576 442 575 422 Z M790 456 Q834 451 865 427 Q897 411 924 417 Q938 433 910 455 Q878 477 819 474 Z');
const water=trace('M-650 -640 L1700 -640 L1700 101 Q1220 133 1000 141 Q937 148 903 157 Q803 153 718 167 Q625 173 539 181 Q444 173 357 181 Q280 166 219 179 Q105 158 -30 179 L-650 152 Z');
const coast=trace('M-650 152 L-30 179 Q105 158 219 179 Q280 166 357 181 Q444 173 539 181 Q625 173 718 167 Q803 153 903 157 Q937 148 1000 141 Q1220 133 1700 101 L1700 148 Q1180 173 1030 178 Q955 184 935 209 Q829 223 736 223 Q630 232 528 237 Q388 237 291 247 Q178 231 -40 248 L-650 214 Z');

const pin={id:'back-left',name:'Back left',...point(...target)};
const tee={id:'medal',name:'Medal tee',yards,x:0,z:0};
const bounds={minX:-85,maxX:275,minZ:-215,maxZ:135};
const playBounds={minX:-15,maxX:215,minZ:-45,maxZ:58};
const waterHeight=-3.9,wet=geometryPath(water);
const g=(x,z,a,b,w,d)=>Math.exp(-(((x-a)/w)**2+((z-b)/d)**2));
const leftTrap=createBunkerProfile(leftSand,1,[pin.x,pin.z],{
    // Retain the steep green-facing wall, but give it a wide floor that
    // rises toward the face rather than leaving balls jammed against it.
    floor:(x,z)=>.08+.024*(x-145)+.042*(z+9),
    face:.96,lip:.26,crest:.44,width:2.65,entry:.32,entryWidth:1.95
});
const greenCollar=bunkerGrassClearance(green,1,1.15);
function altitude(x,z){
    const dunes=.62+.64*Math.cos(x/14+z/22)+.56*Math.sin(x/25-z/12)+.22*Math.cos(x/6+z/8);
    const coastLine=mix(-56,-155,ease((x+15)/225));
    const upland=mix(-5.5,dunes,ease((z-coastLine)/29));
    const ridge=1.98*g(x,z,106,-.8,17,17)+1.20*g(x,z,132,-8,10,13);
    // A small flash of sand on each back bank makes the two short
    // bunkers visible from the low tee camera, not the hidden green.
    const carryBanks=1.29*g(x,z,101.8,22,4.8,7.0)+.78*g(x,z,106,10,3.8,4.6)
        -.45*g(x,z,75,14,12,11)-.30*g(x,z,87,20,12,13);
    const gully=2.0*g(x,z,125,18,16,9)+.95*g(x,z,112,25,17,19);
    const edge=Math.hypot((x-163)/25,(z-3.5)/13.5);
    // A strong shoulder offers the bank shot. Keep steep banks outside
    // the main putting surface, and let the back-left finish flatten out.
    const crossfall=mix(.051,.039,ease((x-159)/15));
    const greenY=1.86+crossfall*z-.021*(x-pin.x)+.32*g(x,z,153,15,12,8)
        +.14*g(x,z,180,1,10,12)-.08*g(x,z,pin.x,0,6,5);
    const shortCut=.78*g(x,z,138,8,5.5,15)*(1-ease((x-141)/6));
    const base=mix(greenY,upland+ridge+carryBanks-gully,ease((edge-.98)/.83))-shortCut;
    const y=leftTrap.grade(x,z,base,greenCollar);
    return mix(0,y,ease((Math.hypot(x,z)-4.5)/12));
}
const shortGrass=geometryPath(teeShape+' '+fairway+' '+surround+' '+green+' '+sand+' '+adjacent);
const fescue=[];
for(let i=0;i<1051;i++){
    const x=-31+((i*197)%1049)/1049*263,z=-59+((i*419)%1051)/1051*130;
    if(!containsPoint(shortGrass,x,z)&&!containsPoint(wet,x,z)&&
        (z>19||z< -14||x>112&&x<138&&z>6)){
        fescue.push({x,z,height:.29+(i%8)*.077,radius:.27+(i%4)*.062});
    }
}

const layout={
    name:'North Berwick Golf Club',courseName:'North Berwick · West Links',
    playTitle:'Redan · No. 15 · Par 3',cardLabel:'North Berwick',
    id:'north-berwick-15',number:15,par:3,title:'Redan',
    plan:{metresPerUnit:1},bounds,playBounds,atlasBounds:bounds,renderStep:1.1,airClearance:10,
    teeCamera:{back:6.1,height:2.55,look:23,targetRise:.48},waterHeight,
    teeAimNote:'Carry the rise · Land right, feed left',
    waterBounds:{minX:-900,maxX:900,minZ:-900,maxZ:200},
    shapes:{tee:teeShape,green,surround,fairway,sand,teeArea:adjacent,coastalScrub:scrub,water,rock:coast},
    scenery:{trees:[],buildings:[],fescue},
    tees:[tee],pins:[pin],aimPoints:[],flyoverPoints:[],
    green:{center:[163,3.5],blend:[24,14],front:142,depth:42,backToFrontRise:0},
    terrain:{baseRipple:0,rippleLength:1,elevation:altitude,bunkerDepth:1.36,bunkerBlend:1.58,
        bunkerDepthAt:(x,z)=>leftTrap.contains(x,z)?0:x<112?.74:1.45}
};
export const northBerwick15={...layout,create(){
    const course=createCourse(layout),isWater=(x,z)=>containsPoint(wet,x,z);
    return {...course,surface:(x,z)=>isWater(x,z)?'water':course.surface(x,z),
        waterLevelAt:(x,z)=>isWater(x,z)?waterHeight:-Infinity};
}};
