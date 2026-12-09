import {geometryPath,containsPoint} from '../../core/geometry.mjs';
import {ease,mix} from '../../core/physics.mjs';

// Royal Troon Old Course No. 8. Tee and green are anchored to GolfTraxx
// coordinates on a north-up Esri aerial. The Open's overhead clarifies the
// five bunker outlines. Scale to the 123-yard championship setup. The
// tee-to-green fall uses coarse elevation data; local grades are reconstructed.
const origin=[852,301],target=[494,302],east=.315,south=.556,yards=123;
const dx=(target[0]-origin[0])*east,dz=(target[1]-origin[1])*south;
const length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length,scale=yards*.9144/length;
const point=(sx,sy)=>{
    const x=(sx-origin[0])*east,z=(sy-origin[1])*south;
    return {x:(x*ux+z*uz)*scale,z:(-x*uz+z*ux)*scale};
};
const trace=path=>path.replace(/(-?\d+) (-?\d+)/g,(_,x,z)=>{
    const p=point(+x,+z);return p.x.toFixed(3)+' '+p.z.toFixed(3);
});
const teeShape=trace('M833 293 Q846 288 860 290 Q872 292 873 300 Q870 309 863 312 Q844 313 832 309 Q826 303 833 293 Z');
const green=trace('M452 297 Q453 290 469 286 Q490 282 509 286 Q523 286 529 295 Q533 305 520 313 Q508 319 494 311 Q481 305 471 307 Q454 310 452 297 Z');
const apron=trace('M439 292 Q446 282 469 281 Q491 277 510 280 Q524 278 534 284 Q545 295 539 306 Q535 317 523 322 Q511 326 493 316 Q480 310 463 313 Q444 317 440 305 Z');
const fairway=trace('M554 296 Q573 291 599 289 Q628 287 658 287 Q695 285 722 292 Q735 299 718 303 Q683 305 656 303 Q621 308 594 314 Q569 317 553 310 Q544 303 554 296 Z');
const sand=trace([
    // Short pot (center), front-left, back-left Coffin, long right and back right.
    'M539 283 Q542 279 549 280 Q557 280 558 284 Q557 289 551 291 Q545 292 540 289 Q537 287 539 283 Z',
    'M515 319 Q517 315 522 316 Q529 316 531 320 Q531 324 524 326 Q518 325 515 322 Z',
    'M469 308 Q471 305 477 306 L497 310 Q502 312 500 315 Q499 318 490 317 L473 313 Q468 312 469 308 Z',
    'M479 271 Q484 268 490 268 L504 268 Q510 269 510 272 Q509 276 503 276 L486 277 Q479 277 479 271 Z',
    'M431 280 Q433 275 439 275 Q446 274 447 279 Q445 284 438 286 Q432 285 431 280 Z'
].join(' '));
const neighbors=trace('M319 155 Q376 145 431 159 Q466 182 450 201 Q424 217 380 213 Q337 210 303 190 Q289 174 319 155 Z M570 394 Q623 378 666 380 Q714 382 736 398 Q738 420 698 425 Q639 432 594 422 Q554 414 570 394 Z');
const marram=trace('M410 324 Q440 309 464 318 Q475 326 501 332 Q523 346 553 331 Q575 331 582 344 Q566 361 537 369 Q491 370 448 350 Q421 347 410 324 Z M437 240 Q467 234 502 237 Q526 239 545 251 Q552 262 531 264 Q503 258 477 263 Q455 267 437 258 Q428 251 437 240 Z M614 327 Q639 316 677 322 Q707 319 735 330 Q746 343 716 353 Q676 354 646 349 Q624 346 614 327 Z');
const tee={id:'open',name:'Open tee',yards,x:0,z:0};
const pin={id:'center',name:'Center',...point(...target)};
const bounds={minX:-54,maxX:221,minZ:-108,maxZ:109};
const playBounds={minX:-15,maxX:179,minZ:-42,maxZ:43};
const g=(x,z,a,b,w,d)=>Math.exp(-(((x-a)/w)**2+((z-b)/d)**2));
function altitude(x,z){
    const links=-2.15+.36*Math.sin(x/12+z/19)+.52*Math.cos(x/23-z/14)+.20*Math.sin(x/5-z/9);
    const gully=2.12*g(x,z,53,0,26,13)+.63*g(x,z,64,8,21,16);
    const sandhill=2.35*g(x,z,117,-15,25,9)+2.2*g(x,z,131,14,25,11)
        +1.7*g(x,z,141,-8,13,13);
    const dunes=3.0*g(x,z,80,-32,24,16)+2.5*g(x,z,60,32,25,18)
        +2.4*g(x,z,21,-18,18,12)+3.45*g(x,z,156,-39,25,23);
    const greenY=-2.24+.023*(x-pin.x)-.042*z+.13*Math.cos((x-pin.x)/8)
        +.11*g(x,z,101,-5,9,5);
    const edge=Math.hypot((x-113)/19,(z+.4)/8.8);
    const y=mix(greenY,links-gully+sandhill+dunes,ease((edge-.99)/.66));
    return mix(0,y,ease((Math.hypot(x,z*.92)-5.5)/13));
}
const shortGrass=geometryPath([teeShape,green,apron,fairway,sand,neighbors].join(' '));
const scrub=geometryPath(marram),fescue=[];
for(let i=0;i<1151;i++){
    const x=-22+((i*277)%1151)/1151*211,z=-77+((i*367)%1153)/1153*154;
    if(!containsPoint(shortGrass,x,z)&&(Math.abs(z)>18||containsPoint(scrub,x,z))){
        fescue.push({x,z,height:.27+(i%8)*.07,radius:.24+(i%4)*.075});
    }
}

export const royalTroon8={
    name:'Royal Troon Golf Club',courseName:'Royal Troon · Old Course',
    playTitle:'Postage Stamp · No. 8 · Par\u00a03',cardLabel:'Royal Troon',
    id:'royal-troon-8',number:8,par:3,title:'Postage Stamp',
    plan:{metresPerUnit:1},bounds,playBounds,atlasBounds:bounds,renderStep:.68,airClearance:10,
    teeCamera:{back:6.3,height:2.65,look:25,targetRise:-.82},
    teeAimNote:'Aim for the middle of the green',
    palette:{rough:'#5a7041',fairway:'#829950',surround:'#859b51',green:'#9bb662',sand:'#e1bd86',coastalScrub:'#6e7544'},
    shapes:{tee:teeShape,green,surround:apron,fairway,sand,teeArea:neighbors,coastalScrub:marram},
    scenery:{trees:[],buildings:[],fescue},
    tees:[tee],pins:[pin],aimPoints:[],flyoverPoints:[],
    green:{center:[pin.x,pin.z],blend:[18,9],front:100,depth:25,backToFrontRise:0},
    terrain:{baseRipple:0,rippleLength:1,elevation:altitude,bunkerDepth:1.82,bunkerBlend:.97,
        bunkerDepthAt:(x,z)=>z< -1&&x>110?2.26:x<103&&z>1&&z<12?1.51:1.9}
};
