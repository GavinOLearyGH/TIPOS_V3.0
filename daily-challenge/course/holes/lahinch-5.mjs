import {geometryPath,containsPoint} from '../../core/geometry.mjs';
import {ease,mix} from '../../core/physics.mjs';

// Lahinch Old Course No. 5, the Dell. Trace the tee, narrow green and
// surrounding dune footprint from Esri imagery using GolfTraxx anchors.
// The 154-yard tee and white stone come from the club's course guide.
// Heights are playable reconstructions, not surveyed elevations.
const origin=[811,283],target=[311,345],east=.2757,south=.4568,yards=154;
const dx=(target[0]-origin[0])*east,dz=(target[1]-origin[1])*south;
const length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length,scale=yards*.9144/length;
const point=(sx,sy)=>{
    const x=(sx-origin[0])*east,z=(sy-origin[1])*south;
    return {x:(x*ux+z*uz)*scale,z:(-x*uz+z*ux)*scale};
};
const trace=path=>path.replace(/(-?\d+) (-?\d+)/g,(_,x,z)=>{
    const p=point(+x,+z);return p.x.toFixed(3)+' '+p.z.toFixed(3);
});
const teePad=trace('M789 265 Q807 263 828 270 L842 280 Q841 291 828 299 Q809 303 792 296 Q778 285 789 265 Z');
const green=trace('M281 329 Q295 311 309 304 Q322 296 332 301 Q341 309 336 323 Q333 339 320 356 Q314 369 302 373 Q286 376 275 364 Q270 352 281 329 Z');
const apron=trace('M264 328 Q277 306 303 296 Q325 284 340 291 Q354 301 350 320 Q348 340 330 361 Q322 377 306 383 Q286 387 269 377 Q254 361 264 328 Z');
const approaches=trace('M802 291 Q770 305 744 320 Q716 329 683 324 Q643 310 619 307 Q601 301 575 310 Q545 314 523 305 Q505 300 489 299 Q478 296 475 288 Q485 277 524 284 Q550 293 567 288 Q599 278 622 290 Q650 296 678 301 Q712 310 738 303 Q769 290 795 280 Z M324 376 Q339 365 362 362 Q382 369 395 384 Q403 397 389 404 Q370 402 352 393 Q329 392 314 391 Z');
const neighbors=trace('M453 238 Q451 205 480 181 Q512 156 543 151 Q580 154 603 172 Q625 193 620 216 Q602 237 570 241 Q539 248 516 243 Q479 256 453 238 Z M143 147 Q173 131 199 132 Q237 135 267 152 Q284 168 277 191 Q269 218 239 223 Q208 230 184 219 Q158 212 150 189 Q141 168 143 147 Z M533 495 Q546 464 584 440 Q629 411 665 394 Q704 366 744 340 Q773 319 799 320 Q834 328 843 356 Q845 389 819 410 Q789 432 751 447 Q697 482 644 508 Q607 534 561 530 Q529 526 533 495 Z');
const marram=trace('M353 326 Q379 308 405 314 Q436 318 450 330 Q466 345 460 369 Q449 390 426 394 Q399 395 380 382 Q366 367 345 357 Z M223 299 Q245 291 269 304 Q261 326 256 350 Q255 373 276 386 Q289 397 278 414 Q262 429 227 423 Q201 414 192 394 Q182 373 181 346 Q181 321 223 299 Z M458 390 Q489 365 526 374 Q559 380 575 406 Q571 434 544 443 Q499 447 469 421 Z M66 233 Q111 223 142 240 Q174 252 173 285 Q162 311 120 315 Q89 303 69 280 Z M637 246 Q673 224 700 228 Q729 220 751 244 Q753 265 737 276 Q703 288 674 271 Z');

const tee={id:'blue',name:'Blue tee',yards,x:0,z:0};
const pin={id:'center',...point(...target)};
const marker=Object.freeze({x:110,z:0,height:.92});
const bounds={minX:-60,maxX:246,minZ:-128,maxZ:137};
const playBounds={minX:-15,maxX:197,minZ:-49,maxZ:48};
const lump=(x,z,a,b,w,d)=>Math.exp(-(((x-a)/w)**2+((z-b)/d)**2));
const [greenEdge]=geometryPath(green);
// Keep the steep banks outside the mown green and its immediate collar.
function bankBlend(x,z){
    const width=7;
    if(x<greenEdge.minX-width||x>greenEdge.maxX+width||z<greenEdge.minZ-width||z>greenEdge.maxZ+width)return 1;
    if(containsPoint([greenEdge],x,z))return 0;
    let nearest=width*width;
    for(let i=1;i<greenEdge.length;i+=3){
        const [ax,az]=greenEdge[i-1],[bx,bz]=greenEdge[Math.min(i+2,greenEdge.length-1)];
        const dx=bx-ax,dz=bz-az;
        const length=dx*dx+dz*dz;
        if(!length)continue;
        const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/length));
        nearest=Math.min(nearest,(x-ax-dx*t)**2+(z-az-dz*t)**2);
    }
    return ease((Math.sqrt(nearest)-.7)/(width-.7));
}
function altitude(x,z){
    const undulating=.4+.61*Math.sin(x/14-z/10)+.52*Math.cos(x/24+z/28)+.26*Math.sin(x/6+z/12);
    const crest=111+.15*z-.004*z*z;
    const side=x>crest?13:24;
    const barrier=8.5*Math.exp(-(((x-crest)/side)**4+(z/29)**2))
        +2.2*lump(x,z,110,-16,15,12)+1.35*lump(x,z,104,19,20,16);
    const backstop=6.0*lump(x,z,174,-3,16,26)+1.5*lump(x,z,163,24,16,15);
    const sideDunes=3.6*lump(x,z,88,-39,34,18)+4.4*lump(x,z,55,39,24,20)
        +3.2*lump(x,z,186,53,37,24)+3.4*lump(x,z,185,-66,29,25);
    const along=x-140.2+.25*z;
    const greenY=-1.08+.008*(x-pin.x)-.013*z+.18*Math.cos(z/8)+.07*Math.sin(along/5);
    // A low collection area behind the green catches the long miss.
    const backShelf=ease((x-144)/5)*(1-ease((x-159)/10))*(1-ease((Math.abs(z+2)-6)/11));
    const y=mix(greenY,undulating+barrier+backstop+sideDunes,bankBlend(x,z)*(1-.94*backShelf));
    return mix(0,y,ease((Math.hypot(x,z)-4.6)/10));
}
const playTurf=geometryPath(teePad+' '+green+' '+apron+' '+approaches+' '+neighbors);
const fescue=[];
for(let i=0;i<1057;i++){
    const x=-20+((i*197)%1051)/1051*225,z=-85+((i*419)%1057)/1057*170;
    if(!containsPoint(playTurf,x,z)&&(Math.abs(z)>21||x>89&&x<131||x>158)){
        fescue.push({x,z,height:.26+(i%9)*.065,radius:.24+(i%4)*.065});
    }
}

export const lahinch5={
    name:'Lahinch Golf Club',courseName:'Lahinch · Old Course',
    playTitle:'The Dell · No. 5 · Par\u00a03',cardLabel:'Lahinch',
    id:'lahinch-5',number:5,par:3,title:'The Dell',
    plan:{metresPerUnit:1},bounds,playBounds,atlasBounds:bounds,renderStep:1.05,airClearance:16,
    teeCamera:{back:6.1,height:2.6,look:26,targetRise:.4},
    teeAimNote:'Aim over the white stone',aimMarker:marker,
    shapes:{tee:teePad,green,surround:apron,fairway:approaches,teeArea:neighbors,coastalScrub:marram},
    scenery:{trees:[],buildings:[],fescue},
    tees:[tee],pins:[pin],aimPoints:[],flyoverPoints:[],
    green:{center:[pin.x,pin.z],blend:[14,19],front:130,depth:24,backToFrontRise:0},
    terrain:{baseRipple:0,rippleLength:1,elevation:altitude,bunkerDepth:0,bunkerBlend:1},
    decorate({ellipsoid}){
        const solid=[],{x,z}=marker,y=altitude(x,z);
        ellipsoid(solid,x,y+.43,z,.67,.61,1.04,[1,.99,.95],12,7);
        ellipsoid(solid,x-.31,y+.29,z+.45,.41,.32,.52,[.99,1,.95],10,6);
        return {solid,mesh:[]};
    }
};
