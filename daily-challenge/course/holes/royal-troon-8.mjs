import {geometryPath,containsPoint} from '../../core/geometry.mjs';
import {clamp,ease,mix} from '../../core/physics.mjs';

// Royal Troon Old Course No. 8. Tee and green are anchored to GolfTraxx
// coordinates on a north-up Esri aerial. The Open's overhead clarifies the
// five bunker outlines. Scale to the 123-yard championship setup. The
// tee-to-green fall uses coarse elevation data. The 152nd Open pin sheet
// guides the long, tapered outline; the local grades are a reconstruction.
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
const green=trace('M435 297 Q437 291 448 291 Q464 284 487 284 Q511 282 525 291 Q534 295 530 304 Q525 314 511 316 Q502 318 493 310 Q481 304 469 305 Q447 311 437 304 Q432 302 435 297 Z');
const apron=trace('M427 292 Q443 282 469 281 Q491 277 510 280 Q524 278 534 284 Q545 295 539 306 Q535 317 523 322 Q511 326 493 316 Q480 310 463 313 Q438 317 429 307 Z');
const fairway=trace('M554 296 Q573 291 599 289 Q628 287 658 287 Q695 285 722 292 Q735 299 718 303 Q683 305 656 303 Q621 308 594 314 Q569 317 553 310 Q544 303 554 296 Z');
const pots=[
    // Short pot (center), front-left, back-left Coffin, long right and back right.
    'M539 283 Q542 279 549 280 Q557 280 558 284 Q557 289 551 291 Q545 292 540 289 Q537 287 539 283 Z',
    'M515 319 Q517 315 522 316 Q529 316 531 320 Q531 324 524 326 Q518 325 515 322 Z',
    'M469 308 Q471 305 477 306 L497 310 Q502 312 500 315 Q499 318 490 317 L473 313 Q468 312 469 308 Z',
    'M479 271 Q484 268 490 268 L504 268 Q510 269 510 272 Q509 276 503 276 L486 277 Q479 277 479 271 Z',
    'M431 280 Q433 274 439 274 Q447 273 449 279 Q448 284 441 286 Q433 287 431 280 Z'
].map(trace);
const sand=pots.join(' ');
const neighbors=trace('M319 155 Q376 145 431 159 Q466 182 450 201 Q424 217 380 213 Q337 210 303 190 Q289 174 319 155 Z M570 394 Q623 378 666 380 Q714 382 736 398 Q738 420 698 425 Q639 432 594 422 Q554 414 570 394 Z');
const marram=trace('M768 316 Q780 302 801 309 Q814 316 823 330 Q808 340 783 336 Q770 331 768 316 Z M733 270 Q744 258 769 259 Q791 263 806 281 Q808 287 792 289 Q768 281 742 286 Q729 283 733 270 Z M410 324 Q440 309 464 318 Q475 326 501 332 Q523 346 553 331 Q575 331 582 344 Q566 361 537 369 Q491 370 448 350 Q421 347 410 324 Z M437 240 Q467 234 502 237 Q526 239 545 251 Q552 262 531 264 Q503 258 477 263 Q455 267 437 258 Q428 251 437 240 Z M614 327 Q639 316 677 322 Q707 319 735 330 Q746 343 716 353 Q676 354 646 349 Q624 346 614 327 Z');
const tee={id:'open',name:'Open tee',yards,x:0,z:0};
const pin={id:'center',name:'Center',...point(...target)};
const bounds={minX:-54,maxX:221,minZ:-108,maxZ:109};
const playBounds={minX:-15,maxX:179,minZ:-42,maxZ:43};
const g=(x,z,a,b,w,d)=>Math.exp(-(((x-a)/w)**2+((z-b)/d)**2));
const greenEdge=geometryPath(green)[0],potEdges=pots.map(p=>geometryPath(p)[0]);
function edgeDistance(path,x,z){
    let min=Infinity;
    for(let i=1;i<path.length;i++){
        const [ax,az]=path[i-1],[bx,bz]=path[i],dx=bx-ax,dz=bz-az;
        const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1);
        min=Math.min(min,(x-ax-t*dx)**2+(z-az-t*dz)**2);
    }
    return Math.sqrt(min);
}
// A pot's floor stays wide enough to play from. The front end of the
// Coffin has a lower exit, while its long green-facing wall stays steep.
const potGrades=[
    {floor:()=>-4.32,face:1.18}, {floor:()=>-3.83,face:.91},
    {floor:x=>-3.75+.45*(1-ease((x-110)/8)),face:1.01},
    {floor:()=>-3.96,face:1.12}, {floor:()=>-3.67,face:1.00}
];
function altitude(x,z){
    const links=-2.15+.36*Math.sin(x/12+z/19)+.52*Math.cos(x/23-z/14)+.20*Math.sin(x/5-z/9);
    const gully=2.12*g(x,z,53,0,26,13)+.63*g(x,z,64,8,21,16);
    const sandhill=2.35*g(x,z,117,-15,25,9)+2.2*g(x,z,131,14,25,11)
        +1.7*g(x,z,141,-8,13,13);
    const dunes=3.0*g(x,z,80,-32,24,16)+2.5*g(x,z,60,32,25,18)
        +2.4*g(x,z,21,-18,18,12)+3.45*g(x,z,156,-39,25,23)
        +1.0*g(x,z,27,12,13,6)+.8*g(x,z,43,-12,19,7);
    const greenY=-2.24+.018*(x-pin.x)-.026*z+.13*Math.cos((x-pin.x)/8)
        +.08*g(x,z,105,-5,9,5);
    let y=links-gully+sandhill+dunes;
    if(x>91&&x<142&&Math.abs(z)<23){
        const greenBlend=containsPoint([greenEdge],x,z)?0:ease(edgeDistance(greenEdge,x,z)/5);
        y=mix(greenY,y,greenBlend);
        const pot=potEdges.findIndex(path=>containsPoint([path],x,z));
        if(pot>=0){
            const {floor,face}=potGrades[pot];
            y=mix(y,Math.min(y,floor(x)),ease(edgeDistance(potEdges[pot],x,z)/face));
        }
    }
    return mix(0,y,ease((Math.hypot(x,z*.92)-5.5)/13));
}
const shortGrass=geometryPath([teeShape,green,apron,fairway,sand,neighbors].join(' '));
const scrub=geometryPath(marram),fescue=[];
for(let i=0;i<1613;i++){
    const x=-22+((i*277)%1613)/1613*211,z=-77+((i*367)%1619)/1619*154;
    if(!containsPoint(shortGrass,x,z)&&(Math.abs(z)>18||containsPoint(scrub,x,z)
        ||x>13&&x<90&&Math.abs(z)>6&&Math.sin(x*.31-z*.54)>.37)){
        fescue.push({x,z,height:.27+(i%8)*.07,radius:.24+(i%4)*.075});
    }
}

// The distant Firth and Arran are scenic layers outside the playable land.
function backdrop({quad,ellipsoid}){
    const solid=[];
    // Join the edge of the terrain tile to distant dunes so wider flyovers
    // never expose the edge of the water sheet against the sky.
    for(const side of [-1,1])for(let x=-54;x<208;x+=12){
        const edge=side<0?-108:109,far=side*970,next=Math.min(x+12,208);
        quad(solid,[x,altitude(x,edge)-.035,edge],[next,altitude(next,edge)-.035,edge],
            [next,-4.55,far],[x,-4.55,far],[.36,.39,.24]);
    }
    quad(solid,[191,-4.5,-1800],[2400,-4.5,-1800],[2400,-4.5,1800],[191,-4.5,1800],[.36,.47,.51]);
    for(const [x,z,rx,ry,rz] of [[585,121,47,27,112],[579,56,51,25,101],
        [564,-6,39,18,90],[553,-69,27,11,69],[548,-112,22,6,37]]){
        ellipsoid(solid,x,-4.5,z,rx,ry,rz,[.36,.44,.52],18,8);
    }
    // Ailsa Craig sits off the line of play and can be seen on a wider flyover.
    ellipsoid(solid,372,-4.5,-332,13,17,17,[.36,.42,.47],16,8);
    return {solid,mesh:[]};
}

export const royalTroon8={
    name:'Royal Troon Golf Club',courseName:'Royal Troon · Old Course',
    playTitle:'Postage Stamp · No. 8 · Par\u00a03',cardLabel:'Royal Troon',
    id:'royal-troon-8',number:8,par:3,title:'Postage Stamp',
    plan:{metresPerUnit:1},bounds,playBounds,atlasBounds:bounds,renderStep:.68,airClearance:10,
    teeCamera:{back:6.75,height:2.68,look:25,targetRise:-.99,lens:1.25},
    teeAimNote:'Aim for the middle of the green',
    palette:{rough:'#6a7347',fairway:'#7c8b51',surround:'#899d56',green:'#a1b866',sand:'#e2bf8b',coastalScrub:'#8a8252'},
    shapes:{tee:teeShape,green,surround:apron,fairway,sand,teeArea:neighbors,coastalScrub:marram},
    scenery:{trees:[],buildings:[],fescue},
    tees:[tee],pins:[pin],aimPoints:[],flyoverPoints:[],
    green:{center:[pin.x,pin.z],blend:[19,9],front:101,depth:30,backToFrontRise:0},
    terrain:{baseRipple:0,rippleLength:1,elevation:altitude,bunkerDepth:0},
    decorate:backdrop
};
