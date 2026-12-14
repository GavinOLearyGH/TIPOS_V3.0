import {createCourse} from '../../core/course.mjs';
import {geometryPath,containsPoint,sampleGeometryPath} from '../../core/geometry.mjs';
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
const previousPin={id:'sunday-right',name:'Original Sunday right',...point(...sourcePin)};
const r4Right=2.05;
const pin={id:'sunday-r4',name:'Sunday R4',x:Math.sqrt(target**2-r4Right**2),z:r4Right};
const dropZone={x:52.5,z:-24.5,radius:1.85};
const {x:dropX,z:dropZ,radius:dropR}=dropZone;
const dropTurf=Array.from({length:32},(_,i)=>{
    const a=i*Math.PI/16;
    return (i?' L':'M')+(dropX+(dropR+1)*Math.cos(a)).toFixed(3)+' '+(dropZ+(dropR+.7)*Math.sin(a)).toFixed(3);
}).join('')+' Z';
const teePad=trace('M367 675 Q378 672 390 679 Q405 684 410 694 Q414 705 402 710 Q391 715 379 704 L363 691 Q356 682 367 675 Z');
const green=trace('M290 460 Q302 451 317 450 Q326 449 331 460 Q334 469 327 475 Q322 478 322 484 Q322 494 310 496 Q296 496 289 488 Q282 480 284 471 Q285 466 290 460 Z');
const collar=trace('M287 458 Q300 448 317 447 Q329 446 334 458 Q338 468 332 477 Q328 481 325 488 Q323 499 310 499 Q294 500 285 490 Q278 481 280 473 Q279 467 287 458 Z');
const sand=trace('M324 477 Q328 474 331 477 Q335 480 331 483 Q326 486 324 482 Q322 480 324 477 Z');
const bulkhead='Q284 459 289 454 Q307 442 322 445 Q333 447 336 458 Q341 470 333 478 Q337 486 328 486 Q324 489 323 494 Q320 502 307 501 Q292 501 282 490 Q276 483 277 476';
// Trace the tee-side cove around the tee bank, not out into the carry.
const shore=trace('M225 454 Q241 448 254 451 Q268 454 278 458 '+bulkhead+' Q269 469 257 464 Q244 459 234 466 Q233 470 237 475 Q248 499 275 521 Q299 545 307 572 Q311 587 328 597 Q337 608 339 627 Q342 644 352 657 Q363 671 379 670 Q394 668 414 668 Q430 675 445 652 Q464 639 467 615 Q473 585 502 579 Q511 577 546 573 Q570 567 576 556 Q586 544 577 529 Q557 505 543 493 Q520 470 492 434 Q474 409 438 389 Q417 377 394 370 Q359 357 350 340 Q340 323 335 331 Q331 343 343 359 Q354 378 365 392 Q372 410 357 417 Q338 425 315 421 Q292 418 268 428 Q246 435 225 454 Z');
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
const wallLine=sampleGeometryPath(geometryPath(trace('M278 458 '+bulkhead))[0],110);
const greenCenter=point(306,472),islandArea=geometryPath(island),sandArea=geometryPath(sand),greenArea=geometryPath(green);
const bounds={minX:-67,maxX:282,minZ:-153,maxZ:170};
const playBounds={minX:-9,maxX:155,minZ:-34,maxZ:29};
const trees=[
    [230,413,11,'pine'],[254,404,13,'pine'],[283,399,10,'oak'],[328,391,15,'pine'],[348,406,8,'oak'],
    [362,385,12,'pine'],[372,377,14,'pine'],[407,365,13,'pine'],[453,382,14,'pine'],[476,405,12,'oak'],
    [205,451,12,'pine'],[213,426,10,'oak'],[200,424,14,'pine'],[397,498,7.8,'oak'],
    [487,581,11,'oak'],[504,569,13,'pine'],[479,631,9,'pine'],[459,655,10,'pine'],
    [344,729,8,'pine'],[424,718,9,'pine'],[451,716,7,'oak'],
    [301,392,15,'pine'],[315,392,13,'oak'],[335,388,16,'pine'],[350,390,14,'pine'],
    [388,367,15,'oak'],[418,366,16,'pine'],[441,373,14,'oak'],[465,385,16,'pine']
].map(([p,q,height,profile])=>({...point(p,q),height,profile}));
const waterHeight=0;
const waterSkin=shore+' '+garden; // SVG even/odd fill is selected for this hole's water cutout.
const definition={
    courseName:'TPC Sawgrass · Players Stadium Course',playTitle:'Island Green · No. 17 · Par 3',cardLabel:'TPC Sawgrass',
    id:'tpc-sawgrass-17',number:17,name:'TPC Sawgrass · No. 17',title:'Island Green',par:3,
    plan:{metresPerUnit:1},bounds,playBounds,atlasBounds:bounds,renderStep:.78,
    teeCamera:{back:5.2,height:2.55,look:21,targetRise:-.95,lens:1.15},
    teeAimNote:'R4 · About 138 yd to green over the bunker · More room left',
    palette:{green:'#a8bc65',surround:'#738f4a',sand:'#eddbac',water:'#306279'},
    shapes:{tee:teePad,teeArea:flank,fairway:garden+' '+dropTurf,surround:collar+' '+island,green,sand,water:waterSkin},
    tees:[tee],pins:[pin,previousPin],aimPoints:[],flyoverPoints:[],dropZone,decorate,
    waterRelief:()=>dropZone,
    green:{center:[greenCenter.x,greenCenter.z],blend:[13,13],front:greenCenter.x-12,depth:23.8,backToFrontRise:0},
    terrain:{baseRipple:0,rippleLength:1,bunkerDepth:0,bunkerBlend:1},
    scenery:{trees,buildings:[]},waterHeight,mapFeatures:[],boundaryStakes:[],
    waterBounds:{minX:-5,maxX:208,minZ:-64,maxZ:99},
    renderDetailBounds:{minX:0,maxX:175,minZ:-48,maxZ:60},
    evenOddWater:true,waterBacking:true
};
function playableLand(x,z){
    const dx=x-greenCenter.x,dz=z-greenCenter.z;
    const isIsland=containsPoint(islandArea,x,z);
    const ridge=1.51+.011*dx-.012*dz+.17*ease((dz-1+.17*dx)/6.8)
        -.22*ease((-dx+2+.27*dz)/6.5)+.052*Math.cos((dx-2)/2.75)*Math.cos(dz/5.5);
    const cupX=x-pin.x,cupZ=z-pin.z;
    const pocket=1-ease((Math.hypot(cupX*(cupX>0?.85:1),cupZ*1.24)-1.5)/3.95);
    const raisedGreen=mix(ridge,1.382+.008*cupX-.009*cupZ,pocket);
    const isGreen=containsPoint(greenArea,x,z);
    if(isIsland||isGreen||Math.hypot(dx,dz)<16&&near(ring,x,z)<4){
        if(isGreen)return raisedGreen;
        const edge=near(ring,x,z),inSand=containsPoint(sandArea,x,z);
        const collar=inSand?0:(1-ease(near(greenArea[0],x,z)/1.1))*ease(edge/.8);
        const bank=mix(1.02,raisedGreen,Math.max(ease(edge/2.3),collar));
        const bunker=inSand?.47*ease(near(sandArea[0],x,z)/.85):0;
        return bank-bunker;
    }
    if(containsPoint(gardenArea,x,z))return 1.1;
    const base=2.38+.16*Math.sin(z/12)+.09*Math.sin(x/14);
    return mix(1.15,base,ease(near(ring,x,z)/6));
}
function ground(x,z){
    if(wet(x,z))return -.33-.32*ease(near(ring,x,z)/1.2);
    const height=mix(playableLand(x,z),2.18,1-ease((Math.hypot(x-dropX,z-dropZ)-dropR)/1.2));
    // Keep the lone tee level at the elevation sampled beside the back tee.
    return mix(height,2.45,1-ease((Math.hypot(x,z)-3.4)/5.7));
}
function decorate({box,quad,ellipsoid}){
    const solid=[];
    // Low timber cap, stacked planks and regularly spaced posts on the island.
    // The main bank remains grass and the water polygon sets the penalty edge.
    for(let i=1;i<wallLine.length;i++){
        const a=wallLine[i-1],b=wallLine[i],dx=b.x-a.x,dz=b.z-a.z,n=Math.hypot(dx,dz);
        if(n<.015||n>2)continue;
        let nx=-dz/n,nz=dx/n;
        if(!wet((a.x+b.x)/2+nx*.2,(a.z+b.z)/2+nz*.2)){nx=-nx;nz=-nz;}
        const top=pt=>playableLand(pt.x,pt.z)+.023;
        const edge=(pt,u,t)=>[pt.x+nx*u,top(pt)*t,pt.z+nz*u];
        for(let layer=0;layer<4;layer++){
            const l=layer*.25,h=l+.232,shade=.25+.04*((i*11+layer*7)%6)/5;
            quad(solid,edge(a,.07,l),edge(b,.07,l),edge(b,.07,h),edge(a,.07,h),[shade+.065,shade+.025,shade-.014]);
        }
        quad(solid,edge(a,.095,.965),edge(b,.095,.965),edge(b,.095,1.01),edge(a,.095,1.01),[.51,.44,.34]);
        quad(solid,edge(a,.09,1.01),edge(b,.09,1.01),edge(b,-.08,1.01),edge(a,-.08,1.01),[.55,.5,.38]);
        if(i%3===0)box(solid,a.x+nx*.115,-.025,a.z+nz*.115,.145,top(a)+.095,.145,[.44,.36,.27]);
    }
    // Painted circle lies on the fairway drop mat rather than an elevated marker.
    for(let i=0;i<36;i++){
        const a=i*Math.PI/18,b=(i+1)*Math.PI/18;
        const stripe=(theta,r)=>{const x=dropX+r*Math.cos(theta),z=dropZ+r*Math.sin(theta);return [x,ground(x,z)+.029,z];};
        quad(solid,stripe(a,dropR),stripe(b,dropR),stripe(b,dropR-.10),stripe(a,dropR-.10),[.92,.91,.79]);
    }
    // A low colorful background behind the island. Do not put shrubs into the
    // shot corridor or add collision objects to the recovery area.
    for(let i=0;i<28;i++){
        const {x,z}=point(244+7*i,409-8*Math.sin(i*.18));
        if(wet(x,z)||x<144||z< -41)continue;
        const k=(i%5)*.022,s=1+(i%4)*.21;
        ellipsoid(solid,x,ground(x,z)+.48,z,s,.63,.85,[.34+k,.20+k*.35,.24+k*.8],7,4);
    }
    return {solid,mesh:[]};
}
export const sawgrass17={
    ...definition,
    create(){
        const base=createCourse({...definition,create:undefined});
        const scenery={...base.scenery,trees:trees.map(tree=>({...tree,y:ground(tree.x,tree.z)}))};
        const obstacles=scenery.trees.map(({x,y,z,height:h})=>({kind:'tree canopy',center:{x,y:y+h*.65,z},
            radii:{x:h*.30,y:h*.37,z:h*.30},restitution:.08,retention:.5}));
        return {...base,ground,terrainGround:ground,aimTarget:(_,target=pin)=>target,scenery,wall:[],obstacles,waterHeight,
            wallSegments:[],waterLevelAt:(x,z)=>wet(x,z)?waterHeight:-Infinity,
            surface:(x,z)=>wet(x,z)?'water':base.surface(x,z),
            isOutOfBounds:(x,z)=>x<bounds.minX||z<bounds.minZ||x>bounds.maxX||z>bounds.maxZ};
    }
};
