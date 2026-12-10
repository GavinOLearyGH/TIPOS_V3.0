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
// Taller, olive rough on the right-hand bank. It adds a visible edge
// to the carry without adding a different lie or interfering with the ball.
const roughColors=[[.37,.44,.22],[.46,.48,.27],[.51,.51,.30],[.57,.55,.34]];
for(let i=0;i<550;i++){
    const x=28+((i*213)%547)/547*78;
    const z=12+.17*x+3*Math.sin(x*.22)+((i*351)%547)/547*10;
    if(!containsPoint(shortGrass,x,z)&&Math.cos(x*.57-z*.85)>-.52){
        fescue.push({x,z,height:.32+(i*3%8)*.09,radius:.28+(i*5%6)*.08,color:roughColors[i%4]});
    }
}

function paintGroundDetails(c){
    // Make the folds legible at address without changing a surface, lie
    // or elevation used by the ball. Paint in world metres, not screen space.
    const shade=(x,z,w,d,angle,rgb)=>{
        c.save();c.translate(x,z);c.rotate(angle);c.scale(w,d);
        const ink=c.createRadialGradient(0,0,0,0,0,1);
        const rgba=a=>`rgba(${rgb},${a})`;
        ink.addColorStop(0,rgba(.88));
        ink.addColorStop(.45,rgba(.63));
        ink.addColorStop(1,rgba(0));
        c.fillStyle=ink;c.fillRect(-1,-1,2,2);c.restore();
    };
    const dark='31,49,20',warm='160,174,77',roughInk='78,89,39';
    c.save();
    c.clip(new Path2D('M6 -55 L136 -55 L136 60 L6 60 Z '+teeShape+' '+carrySand),'evenodd');
    // A dark near fold, a sunlit toe below it, and a second soft dip.
    shade(21,-9,13,10,-.53,dark);
    shade(28,-11,15,11,-.29,dark);
    shade(31,-3,22,9,-.44,warm);
    shade(48,10,21,9,.47,'126,144,59');
    shade(62,-10,18,13,.08,dark);
    shade(76,2,23,14,-.30,warm);
    shade(86,18,18,11,-.19,roughInk);
    // Rough stays rough. Give the irregular right-hand bank both a dark
    // toe and sparser golden crests, rather than a straight turf boundary.
    shade(45,22,34,8,-.15,dark);
    shade(54,28,27,10,-.19,roughInk);
    shade(66,25,23,6,-.18,'149,152,73');
    shade(92,12.5,15,9,.30,'68,81,36');
    shade(103,21,13,10,.18,'35,50,19');
    c.restore();

    // Place grass-face shadow inside the real sand outlines, with a
    // muted flash of sand beneath each dark face.
    const face=(path,marks)=>{
        c.save();c.clip(new Path2D(path));
        for(const mark of marks)shade(...mark);
        c.restore();
    };
    face(carrySand,[
        [101.9,23.7,4.1,6.1,-.27,'44,54,24'],
        [105.6,9.5,3.0,4.5,.18,'48,56,25'],
        [97.6,23.6,2.2,4.6,-.15,'213,190,124'],
        [102.8,9.5,1.25,2.65,.14,'217,192,127']
    ]);
    face(leftSand,[[147,-6,5.5,10.5,-.3,'55,56,27']]);
    c.save();
    const pad=new Path2D(teeShape);
    c.clip(pad);
    c.strokeStyle='rgba(50,73,40,.32)';c.lineWidth=1.05;c.stroke(pad);
    c.restore();
}

const wallLine=z=>193-.075*z+1.3*Math.sin(z/20)+.023*Math.max(0,z-11)**2;

function viewRelief(x,z){
    // Visual framing only. Fade the extra folds in beyond the tee, out
    // before the green complex and clear of the original cup sightline.
    const fade=ease((x-8)/13)*(1-ease((x-122)/13));
    const folds=.95*g(x,z,20,-13,13,6.8)-1.12*g(x,z,28,-6,18,10)
        -.48*g(x,z,47,8,17,15)+.85*g(x,z,67,-5,19,15)
        +1.45*g(x,z,55,24,35,10)-.80*g(x,z,85,15,13,13)
        +.90*g(x,z,103,23,5.2,7.0)+.58*g(x,z,106,9.0,3.5,4.8);
    // A low scenic rise beneath the wall lets it read from the tee.
    const bank=.92*Math.exp(-(((x-wallLine(z))/8.5)**2))*(1-ease((Math.abs(z)-50)/38))*ease((x-187)/12);
    return fade*folds+bank;
}

function sceneryDetails(ground,{quad}){
    const solid=[];
    // Two runs of a low dry-stone wall beyond the putting surface,
    // interrupted by a gap. It isn't a boundary or a ball obstacle.

    const stoneColors=[[.30,.30,.245],[.41,.39,.335],[.34,.34,.29],[.46,.435,.365]];
    const step=1.16,rowH=.38;
    for(const [start,end] of [[-79,-7],[-3.3,55]]){
        for(let row=0;row<3;row++){
            for(let z=start-step*((row%2)*.5),i=0;z<end;z+=step,i++){
                const a=Math.max(start,z)+.025,b=Math.min(end,z+step)-.025;
                if(b-a<.12)continue;
                const tone=stoneColors[(i*7+row*5)%stoneColors.length];
                const offset=row*.068,jitter=.055*Math.sin(i*2.75+row*1.4);
                const half=.45-offset;
                const profile=(s,side,lift)=>{
                    const x=wallLine(s);
                    return [x+side*half,ground(x,s)+row*rowH-.035+lift,s];
                };
                const top=rowH-.026+jitter;
                const p=profile(a,-1,0),q=profile(b,-1,0),r=profile(a,-1,top),s=profile(b,-1,top);
                const u=profile(a,1,top),v=profile(b,1,top);
                quad(solid,p,q,s,r,tone);
                quad(solid,r,s,v,u,tone.map(c=>c*1.24));
                quad(solid,q,profile(b,1,0),v,s,tone.map(c=>c*.81));
                quad(solid,profile(a,1,0),profile(b,1,0),v,u,tone.map(c=>c*.88));
            }
        }
    }
    return {solid,mesh:[]};
}

const layout={
    name:'North Berwick Golf Club',courseName:'North Berwick · West Links',
    playTitle:'Redan · No. 15 · Par 3',cardLabel:'North Berwick',
    id:'north-berwick-15',number:15,par:3,title:'Redan',
    plan:{metresPerUnit:1},bounds,playBounds,atlasBounds:bounds,renderStep:1.1,airClearance:10,
    teeCamera:{back:6.1,height:2.55,look:23,targetRise:.48},waterHeight,
    teeAimNote:'Carry the rise · Land right, feed left',
    palette:{tee:'#779856',rough:'#536c3c',fairway:'#86a652'},paintGroundDetails,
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
    const renderGround=(x,z)=>course.ground(x,z)+viewRelief(x,z);
    return {...course,surface:(x,z)=>isWater(x,z)?'water':course.surface(x,z),
        waterLevelAt:(x,z)=>isWater(x,z)?waterHeight:-Infinity,
        renderGround,decorate:tools=>sceneryDetails(renderGround,tools)};
}};
