import {createCourse} from '../../core/course.mjs';
import {geometryPath,containsPoint} from '../../core/geometry.mjs';
import {clamp,ease,mix} from '../../core/physics.mjs';

// Independent model registered to north-up aerial reference points. The local
// x axis runs tee-to-green, positive z is golfer's right. Relative elevation
// uses 1 m USGS 3DEP anchors, not surveyed putting grades. See docs/TIPMAS_SAWGRASS_17.md.
const sourceTee=[390,691],sourcePin=[322,471];
const east=.481,south=.554;
const length=Math.hypot((sourcePin[0]-sourceTee[0])*east,(sourcePin[1]-sourceTee[1])*south);
const ux=(sourcePin[0]-sourceTee[0])*east/length,uy=(sourcePin[1]-sourceTee[1])*south/length;
const yards=141,target=yards*.9144;
const offset=target-length;
const point=(p,q)=>{
    const e=(p-sourceTee[0])*east,s=(q-sourceTee[1])*south;
    return {x:e*ux+s*uy+offset,z:-e*uy+s*ux};
};
const trace=path=>path.replace(/(\d+) (\d+)/g,(_,p,q)=>{
    const {x,z}=point(+p,+q);return x.toFixed(3)+' '+z.toFixed(3);
});
const tee={id:'players',name:'Players tee',yards,x:0,z:0};
const pin={id:'sunday-right',...point(...sourcePin)};
const teePad=trace('M347 645 Q361 646 382 664 Q400 674 409 687 Q416 700 405 709 Q396 716 381 703 L353 676 Q337 666 347 645 Z');
const green=trace('M290 460 Q302 451 317 450 Q326 449 331 460 Q334 469 327 475 Q322 478 322 484 Q322 494 310 496 Q296 496 289 488 Q282 480 284 471 Q285 466 290 460 Z');
const collar=trace('M287 458 Q300 448 317 447 Q329 446 334 458 Q338 468 332 477 Q328 481 325 488 Q323 499 310 499 Q294 500 285 490 Q278 481 280 473 Q279 467 287 458 Z');
const sand=trace('M324 477 Q328 474 331 477 Q335 480 331 483 Q326 486 324 482 Q322 480 324 477 Z');
const shore=trace('M225 454 Q241 448 254 451 Q268 454 278 458 Q284 459 289 454 Q307 442 322 445 Q333 447 336 458 Q341 470 333 478 Q337 486 328 486 Q324 489 323 494 Q320 502 307 501 Q292 501 282 490 Q276 483 277 476 Q269 469 257 464 Q244 459 234 466 Q233 470 237 475 Q248 499 275 521 Q299 545 307 572 Q311 587 328 597 Q342 606 371 624 Q399 643 413 657 Q430 667 445 652 Q464 639 467 615 Q473 585 502 579 Q511 577 546 573 Q570 567 576 556 Q586 544 577 529 Q557 505 543 493 Q520 470 492 434 Q474 409 438 389 Q417 377 394 370 Q359 357 350 340 Q340 323 335 331 Q331 343 343 359 Q354 378 365 392 Q372 410 357 417 Q338 425 315 421 Q292 418 268 428 Q246 435 225 454 Z');
const garden=trace('M398 488 Q407 483 422 488 Q435 496 430 510 Q425 518 414 516 Q403 516 397 507 Q391 497 398 488 Z');
const island=trace('M276 457 Q285 458 293 450 Q311 440 323 445 Q333 447 336 458 Q341 470 333 478 Q337 486 328 486 Q324 489 323 494 Q320 502 307 501 Q292 501 282 490 Q276 483 277 476 Q272 467 276 457 Z');
const flank=trace('M311 578 Q325 596 365 616 Q397 633 419 662 Q438 681 462 664 L459 719 L314 721 Q317 678 306 639 Z');
const pond=geometryPath(shore),gardenArea=geometryPath(garden);
const ring=pond[0];
const wet=(x,z)=>containsPoint(pond,x,z)&&!containsPoint(gardenArea,x,z);
function near(r,x,z){
    let answer=Infinity;
    for(let i=1;i<r.length;i++){
        const [a,b]=r[i-1],[c,d]=r[i],dx=c-a,dz=d-b;
        const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1);
        answer=Math.min(answer,(x-a-t*dx)**2+(z-b-t*dz)**2);
    }
    return Math.sqrt(answer);
}
const greenCenter=point(306,472),islandArea=geometryPath(island),sandArea=geometryPath(sand),greenArea=geometryPath(green);
const bounds={minX:-67,maxX:282,minZ:-153,maxZ:170};
const playBounds={minX:-9,maxX:155,minZ:-34,maxZ:29};
const trees=[
    [230,413,11,'pine'],[254,404,13,'pine'],[283,399,10,'oak'],[328,391,15,'pine'],[348,406,8,'oak'],
    [362,385,12,'pine'],[372,377,14,'pine'],[407,365,13,'pine'],[453,382,14,'pine'],[476,405,12,'oak'],
    [205,451,12,'pine'],[213,426,10,'oak'],[200,424,14,'pine'],[397,498,7.8,'oak'],
    [487,581,11,'oak'],[504,569,13,'pine'],[479,631,9,'pine'],[459,655,10,'pine'],
    [344,729,8,'pine'],[424,718,9,'pine'],[451,716,7,'oak']
].map(([p,q,height,species])=>({...point(p,q),height,species}));
const waterHeight=0;
const waterSkin=shore+' '+garden; // SVG even/odd fill is selected for this hole's water cutout.
const definition={
    courseName:'TPC Sawgrass · Players Stadium Course',playTitle:'Island Green · No. 17 · Par 3',cardLabel:'TPC Sawgrass',
    id:'tpc-sawgrass-17',number:17,name:'TPC Sawgrass · No. 17',title:'Island Green',par:3,
    plan:{metresPerUnit:1},bounds,playBounds,atlasBounds:bounds,renderStep:.78,
    shapes:{tee:teePad,teeArea:flank,fairway:garden,surround:collar+' '+island,green,sand,water:waterSkin},
    tees:[tee],pins:[pin],aimPoints:[],flyoverPoints:[],
    green:{center:[greenCenter.x,greenCenter.z],blend:[13,13],front:greenCenter.x-12,depth:23.8,backToFrontRise:0},
    terrain:{baseRipple:0,rippleLength:1,bunkerDepth:0,bunkerBlend:1},
    scenery:{trees,buildings:[]},waterHeight,mapFeatures:[],boundaryStakes:[],
    waterBounds:{minX:-5,maxX:208,minZ:-64,maxZ:99},
    evenOddWater:true
};
function playableLand(x,z){
    const dx=x-greenCenter.x,dz=z-greenCenter.z;
    const isIsland=containsPoint(islandArea,x,z);
    const raisedGreen=1.51+.011*dx-.012*dz+.24*ease((dz-1+.17*dx)/5.8)
        -.22*ease((-dx+2+.27*dz)/6.5)+.052*Math.cos((dx-2)/2.75)*Math.cos(dz/5.5);
    if(isIsland||containsPoint(greenArea,x,z)||Math.hypot(dx,dz)<16&&near(ring,x,z)<4){
        const edge=near(ring,x,z);
        const bank=containsPoint(greenArea,x,z)?raisedGreen:mix(1.02,raisedGreen,ease(edge/2.3));
        const bunker=containsPoint(sandArea,x,z)?.47*ease(near(sandArea[0],x,z)/.85):0;
        return bank-bunker;
    }
    if(containsPoint(gardenArea,x,z))return 1.1;
    const base=2.38+.16*Math.sin(z/12)+.09*Math.sin(x/14);
    return mix(1.15,base,ease(near(ring,x,z)/6));
}
function ground(x,z){
    if(wet(x,z))return -.33-.32*ease(near(ring,x,z)/1.2);
    const height=playableLand(x,z);
    // Keep the lone tee level at the elevation sampled beside the back tee.
    return mix(height,2.45,1-ease((Math.hypot(x,z)-3.4)/5.7));
}
export const sawgrass17={
    ...definition,
    create(){
        const base=createCourse({...definition,create:undefined});
        const scenery={...base.scenery,trees:trees.map(tree=>({...tree,y:ground(tree.x,tree.z)}))};
        const wall=ring.slice(0,-1).filter((_,i)=>i%2===0).map(([x,z])=>({x,z,top:playableLand(x,z)}));
        const obstacles=scenery.trees.map(({x,y,z,height:h})=>({kind:'tree canopy',center:{x,y:y+h*.65,z},
            radii:{x:h*.30,y:h*.37,z:h*.30},restitution:.08,retention:.5}));
        return {...base,ground,terrainGround:ground,scenery,wall:[],obstacles,waterHeight,
            wallSegments:wall,waterLevelAt:(x,z)=>wet(x,z)?waterHeight:-Infinity,
            surface:(x,z)=>wet(x,z)?'water':base.surface(x,z),
            isOutOfBounds:(x,z)=>x<bounds.minX||z<bounds.minZ||x>bounds.maxX||z>bounds.maxZ};
    }
};
