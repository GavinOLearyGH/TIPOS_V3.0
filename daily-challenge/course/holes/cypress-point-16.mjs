import {createCourse} from '../../core/course.mjs';
import {geometryPath,containsPoint,sampleGeometryPath} from '../../core/geometry.mjs';
import {clamp,ease,mix} from '../../core/physics.mjs';

// North-up aerial reference sampled in local metres. The tee is set just
// behind the map marker to play the Walker Cup's 233 yards to the center.
const srcTee=[829,153],srcPin=[386,290],east=.446,south=.555;
const dx=(srcPin[0]-srcTee[0])*east,dz=(srcPin[1]-srcTee[1])*south;
const dist=Math.hypot(dx,dz),ux=dx/dist,uz=dz/dist,yards=233,offset=yards*.9144-dist;
const point=(px,pz)=>{
    const x=(px-srcTee[0])*east,z=(pz-srcTee[1])*south;
    return {x:x*ux+z*uz+offset,z:-x*uz+z*ux};
};
const trace=path=>path.replace(/(-?\d+) (-?\d+)/g,(_,x,z)=>{
    const p=point(+x,+z);return p.x.toFixed(3)+' '+p.z.toFixed(3);
});
const tee={id:'walker-cup',name:'Walker Cup tee',yards,x:0,z:0};
const pin={id:'center',...point(...srcPin)};
const green=trace('M349 274 Q359 261 375 261 Q389 256 408 262 Q427 265 431 282 Q434 300 421 310 Q407 319 387 321 Q366 326 350 310 Q336 295 349 274 Z');
const apron=trace('M339 266 Q363 248 397 249 Q431 247 447 269 Q465 278 474 296 Q468 320 445 329 Q414 333 391 333 Q356 338 336 319 Q320 298 339 266 Z');
const teePad=trace('M778 134 Q793 126 810 132 Q827 135 844 145 Q854 151 850 163 Q839 173 824 167 Q810 162 797 160 Q778 156 776 147 Z');
const fairway=trace('M424 280 Q470 271 498 270 Q529 279 553 258 Q567 245 583 235 Q602 234 618 255 Q639 273 653 296 Q684 317 696 326 Q706 343 687 354 Q648 372 620 381 Q587 398 612 436 Q635 467 677 496 Q718 522 744 557 L736 641 Q726 681 693 702 Q670 669 637 646 Q609 630 604 597 Q605 566 571 550 Q541 524 515 491 Q491 459 482 414 Q481 368 458 343 Q444 322 424 312 Z');
const sand=trace('M330 254 Q341 247 345 256 Q346 266 337 271 Q329 273 330 282 Q321 287 315 280 Q312 273 320 267 Q319 258 330 254 Z M317 293 Q326 291 333 298 Q337 304 335 309 Q343 314 342 321 Q334 332 325 332 Q318 328 322 319 Q315 312 317 306 Q314 301 317 293 Z M372 247 Q374 242 381 244 L389 240 Q396 240 395 248 L402 252 Q402 259 396 261 Q388 256 379 262 Q371 262 370 256 Z M441 281 Q447 277 452 281 Q464 274 469 282 Q472 291 462 294 Q452 297 443 294 Q435 290 441 281 Z M417 315 Q420 307 428 307 Q434 300 440 307 Q448 311 444 317 Q437 325 425 324 Q416 324 417 315 Z');
// The mid-cove grass ends before the wave-cut rock fingers. Match the
// land, water and hazard masks to that recess rather than hiding a cliff.
const shore=trace('M-100 1350 L1250 1350 L1250 -330 L772 -330 Q765 -162 727 -95 Q718 -36 737 28 Q743 65 768 90 Q783 104 770 120 Q760 135 773 151 Q780 162 802 171 Q830 177 824 195 Q815 214 803 233 Q788 251 763 261 Q738 272 713 280 Q687 294 674 281 Q657 269 648 253 Q622 235 604 229 Q595 238 586 241 Q574 247 565 249 Q562 251 556 251 Q544 255 534 252 Q522 249 518 252 Q498 256 475 248 Q459 251 443 252 Q422 252 407 240 Q387 226 376 229 Q358 231 347 230 Q332 230 322 242 Q302 254 292 272 Q283 279 271 270 Q255 254 239 252 Q215 248 205 268 Q196 287 189 299 Q173 304 160 294 Q141 278 122 262 Q95 241 79 249 Q68 244 55 253 Q43 273 56 295 Q66 324 77 349 Q92 369 115 391 Q133 410 155 404 Q175 389 191 397 Q185 419 203 434 Q224 447 255 447 Q312 447 326 426 Q332 404 335 389 Q349 370 368 360 Q387 350 411 349 Q436 348 450 364 Q463 375 456 394 Q443 409 449 426 Q453 444 464 466 Q471 489 484 510 Q494 529 509 548 Q526 565 547 573 Q568 580 568 593 Q566 600 553 605 Q556 620 572 626 Q582 628 595 637 Q610 647 617 655 Q625 671 627 684 Q640 700 660 710 Q684 720 681 736 Q676 750 663 758 Q647 772 643 788 Q654 807 630 826 Q618 844 640 860 Q666 870 684 883 Q705 911 746 929 Q773 934 802 943 Q837 962 867 986 Q901 1015 916 1043 Q957 1087 982 1127 Q998 1157 1028 1181 L1250 1350 Z');
// The wave-washed north outcrop and low exposed reefs, separate from playable turf.
const coveReefs=trace('M590 222 Q579 220 571 229 Q572 232 583 231 Q591 231 590 222 Z M570 220 Q562 216 554 223 Q549 228 556 233 Q566 231 570 220 Z M545 232 Q540 229 535 235 Q528 241 539 241 Q548 238 545 232 Z');
const rocks=trace('M164 59 Q182 34 210 44 Q232 52 249 26 Q270 12 291 29 L321 42 Q348 40 354 58 Q333 76 319 89 Q324 106 351 100 Q368 98 377 115 Q382 137 354 155 L340 185 Q331 208 313 214 Q291 219 265 213 L228 207 Q196 205 180 185 Q149 178 141 152 Q126 128 135 100 Q145 80 164 59 Z M340 220 Q359 212 371 209 Q382 201 366 193 Q349 184 332 200 Q318 211 325 221 Z M458 221 Q475 212 490 219 Q498 231 482 239 Q468 246 456 237 Q448 226 458 221 Z M117 666 Q155 642 181 668 Q198 696 170 713 Q143 724 113 704 Z M540 769 Q559 746 585 755 Q609 769 590 790 Q566 805 541 788 Z')+' '+coveReefs;
const scrub=trace('M204 278 Q236 245 263 273 Q285 301 314 321 Q339 339 309 379 Q282 414 227 404 Q186 378 195 335 Z M744 14 Q805 31 838 76 Q879 94 923 84 L1002 73 L1039 204 Q990 254 936 252 Q896 228 874 176 Q856 151 830 132 Q793 113 760 125 Z M680 365 Q750 326 827 366 Q922 414 988 475 L1030 641 Q954 656 895 608 Q845 570 786 550 Q733 503 692 477 Q644 430 680 365 Z');
const landMask=geometryPath(shore),rockMask=geometryPath(rocks),greenMask=geometryPath(green),sandMask=geometryPath(sand);
const coveReefMask=geometryPath(coveReefs);
const frame=trace('M-380 -420 L1600 -420 L1600 1560 L-380 1560 Z');
const waterHeight=0;
const greenEdge=sampleGeometryPath(greenMask[0],95);
const bounds={minX:-76,maxX:362,minZ:-261,maxZ:210},playBounds={minX:-14,maxX:251,minZ:-81,maxZ:46};
const land=(x,z)=>containsPoint(landMask,x,z);
const rock=(x,z)=>containsPoint(rockMask,x,z);
function near(paths,x,z){
    let best=Infinity;
    for(const ring of paths)for(let i=1;i<ring.length;i++){
        const [a,b]=ring[i-1],[c,d]=ring[i],dx=c-a,dz=d-b;
        const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1);
        best=Math.min(best,(x-a-t*dx)**2+(z-b-t*dz)**2);
    }
    return Math.sqrt(best);
}
const wood=[
    [871,66,12],[906,94,13],[924,135,10],[860,106,11],[865,197,8],[885,231,13],
    [916,272,9],[947,281,14],[987,296,12],
    [795,338,10],[823,362,15],[859,378,13],[903,396,12],[917,438,14],[749,397,13],
    [664,403,8],[694,437,10],[705,475,11],[751,527,10],[773,562,11],
    [577,303,5],[297,351,4],[611,527,7],[734,686,9],[804,655,11],[960,588,12]
].map(([x,z,height],i)=>({...point(x,z),height,species:i%5===0?'pine':'cypress'}));
function collarDistance(x,z){
    let nearest=25;
    for(let i=1;i<greenEdge.length;i++){
        const a=greenEdge[i-1],b=greenEdge[i],dx=b.x-a.x,dz=b.z-a.z;
        const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);
        nearest=Math.min(nearest,(x-a.x-t*dx)**2+(z-a.z-t*dz)**2);
    }
    return Math.sqrt(nearest);
}
function paintGroundDetails(c){
    const grain=(x,z,rx,rz,a,rgb,opacity)=>{
        c.save();c.translate(x,z);c.rotate(a);c.scale(rx,rz);
        const g=c.createRadialGradient(0,0,0,0,0,1);
        g.addColorStop(0,`rgba(${rgb},${opacity})`);
        g.addColorStop(.58,`rgba(${rgb},${opacity*.56})`);
        g.addColorStop(1,`rgba(${rgb},0)`);
        c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
    };
    c.save();c.clip(new Path2D(fairway));
    for(const [x,z,w] of [[132,-49,24],[155,-36,27],[181,-22,22]])
        grain(x,z,w,12,.36,'180,187,113',.30);
    c.restore();
    c.save();c.clip(new Path2D(shore));
    for(const [x,z,w,h,a] of [[22,10,15,11,-.36],[117,-9,22,8,.36],[167,6,19,8,.31],[188,18,16,7,.34],[212,23,17,8,.25]])
        grain(x,z,w,h,a,'88,77,51',.54);
    c.restore();
    // Emphasize the turf and sand shapes at the far point, not an
    // illuminated aim marker. Keep the existing playable surface outlines.
    c.save();c.clip(new Path2D(green));
    grain(210,0,24,15,-.05,'183,200,111',.30);
    c.restore();
    c.save();c.clip(new Path2D(sand));
    for(const [x,z] of [[184,-9],[199,-20],[206,20],[232,20],[242,-1]])
        grain(x,z,9,6,0,'255,248,221',.46);
    c.restore();
}
function seaFoam({quad}){
    const solid=[];
    // Small ribbons of wash on the seaward side of the existing rocks.
    // No collision, water rules or out-of-bounds geometry are changed.
    for(const ring of [...landMask,...rockMask])for(let i=1;i+3<ring.length;i+=3){
        const [ax,az]=ring[i],[bx,bz]=ring[i+3];
        const x=(ax+bx)/2,z=(az+bz)/2,len=Math.hypot(bx-ax,bz-az);
        if(x<12||x>276||z< -44||z>75||len<.38||len>5.2||i%13===1)continue;
        const nx=-(bz-az)/len,nz=(bx-ax)/len;
        const sign=isWater(x+nx*.8,z+nz*.8)?1:-1;
        const pt=(x,z,d)=>[x+nx*d*sign,.035,z+nz*d*sign];
        const offset=.65+.25*Math.sin(i*1.9);
        const a=pt(ax,az,offset),b=pt(bx,bz,offset+.16),c=pt(bx,bz,offset+.59),d=pt(ax,az,offset+.34);
        if([a,b,c,d].every(p=>isWater(p[0],p[2])))
            quad(solid,a,b,c,d,i%9===1?[.68,.78,.73]:[.47,.65,.65]);
    }
    return {solid,mesh:[]};
}
const landmarks={
    name:'Cypress Point Club',courseName:'Cypress Point Club',playTitle:'Pacific Carry · No. 16 · Par 3',
    teeCamera:{back:6.2,height:3.45,look:24,targetRise:-.15,lens:1.13},
    teeAimNote:'Carry the cove · Bailout left',
    palette:{fairway:'#86a65f',green:'#9cbe5d',sand:'#efe2c3',rock:'#91866c'},paintGroundDetails,decorate:seaFoam,
    cardLabel:'Cypress Point',id:'cypress-point-16',number:16,par:3,title:'Pacific Carry',
    plan:{metresPerUnit:1},bounds,playBounds,atlasBounds:bounds,renderStep:1,
    waterBounds:{minX:-1050,maxX:1050,minZ:-1050,maxZ:1050},waterHeight,airClearance:18,evenOddWater:true,scenery:{trees:wood,buildings:[]},
    shapes:{tee:teePad,fairway,surround:apron,green,sand,water:frame+' '+shore+' '+rocks,rock:shore+' '+rocks,coastalScrub:scrub},
    tees:[tee],pins:[pin],green:{center:[pin.x,pin.z],blend:[18,18],front:pin.x-16,depth:33,backToFrontRise:0},
    aimPoints:[],flyoverPoints:[],terrain:{baseRipple:0,rippleLength:1,bunkerDepth:0,bunkerBlend:1}
};
const isWater=(x,z)=>!land(x,z)&&!rock(x,z);
const putting=(x,z)=>8.48+.0075*(x-pin.x)-.008*z+.14*Math.sin((x-pin.x)/9)*Math.cos(z/10)+.07*Math.cos(z/6);
function ground(x,z){
    if(!land(x,z)){
        if(!rock(x,z))return -1.15;
        if(x>105&&x<153&&containsPoint(coveReefMask,x,z)){
            const inset=near(coveReefMask,x,z);
            return .22+ease(inset/3.8)*(1.47+.44*Math.sin(x*1.6+z*.67));
        }
        const edge=near(rockMask,x,z);
        return .45+ease(edge/9)*(4.2+2.2*Math.sin(x/8)*Math.cos(z/11));
    }
    const d=Math.hypot(x-pin.x,z),headland=8.8+.87*Math.sin(z/21)+.48*Math.cos(x/28);
    const teeUpland=11.16+.23*Math.cos((x-8)/13)+.2*Math.sin(z/6);
    let elevation=mix(teeUpland,headland,ease((x-14)/158));
    elevation+=2.8*ease((-z-19)/85)*ease((x-46)/68);
    elevation=mix(putting(x,z),elevation,ease((d-17)/16));
    const inSand=containsPoint(sandMask,x,z);
    if(inSand)elevation-=.69*ease(near(sandMask,x,z)/1.7);
    if(containsPoint(greenMask,x,z))return putting(x,z);
    const edge=near(landMask,x,z);
    const cliff=(.8+.45*Math.cos(x*1.1)+.40*Math.sin(z*.91))*ease(edge/1.3)*(1-ease((edge-5)/7));
    elevation=mix(.35,elevation,ease(edge/(5.8+1.8*Math.sin(x/24))))+cliff;
    // Pull the front rough down into a shallow catch area instead of
    // letting the landward pitch launch a short shot onto the green.
    if(x>166&&x<192&&!inSand)
        elevation-=1.36*Math.exp(-(((x-178.5)/7.1)**2+(z/8.6)**2))*ease((x-166)/5)*(1-ease((x-186)/6))*ease(edge/2.4);
    // Match the putting grade on the turf immediately outside the traced
    // green, then let the land fall away at the real peninsula boundary.
    if(d<27&&!inSand){
        const blend=(1-ease(collarDistance(x,z)/4.9))*ease(edge/2.1);
        elevation=mix(elevation,putting(x,z),blend);
    }
    return mix(elevation,11.16,1-ease((Math.hypot(x,z)-3.8)/8));
}
export const cypressPoint16={...landmarks,
    create(){
        const base=createCourse(landmarks);
        const scenery={...base.scenery,trees:wood.map(tree=>({...tree,y:ground(tree.x,tree.z)}))};
        const obstacles=scenery.trees.map(({x,z,y,height:h})=>({kind:'tree canopy',center:{x,y:y+h*.64,z},
            radii:{x:h*.45,y:h*.32,z:h*.41},restitution:.08,retention:.52}));
        const renderGround=(x,z)=>{
            const y=ground(x,z);
            if(x>153&&x<192&&Math.abs(z)<16&&y>6&&land(x,z)&&!containsPoint(sandMask,x,z)){
                // Let the green and its sand read across the notch. Trim
                // the apparent knobs in the foreground of the target,
                // without flattening the short-game surface underneath.
                const knob=(a,b,w,d)=>Math.exp(-(((x-a)/w)**2+((z-b)/d)**2));
                const trim=.93*knob(160,-5,5.1,5.3)+.86*knob(171,0,6.5,6.0)+.88*knob(188,6.5,4.4,4.7);
                return y-trim*ease((x-153)/4)*(1-ease((x-189)/3))*ease((16-Math.abs(z))/4);
            }
            if(x<3||x>29||Math.abs(z)>25||y<8||!land(x,z))return y;
            // Dress back the foreground turf lip to open the water view.
            // Keep the actual tee and every playable lie unchanged here.
            const lip=.93*Math.exp(-(((x-13)/7.5)**2+((z-3)/15)**2))*ease((x-3)/9)*(1-ease((x-23)/6));
            return y-lip*ease((y-8)/2);
        };
        return {...base,ground,terrainGround:ground,renderGround,scenery,obstacles,waterHeight,
            waterLevelAt:(x,z)=>isWater(x,z)?0:-Infinity,
            surface:(x,z)=>isWater(x,z)?'water':base.surface(x,z),
            isOutOfBounds:(x,z)=>rock(x,z)||x<bounds.minX||x>bounds.maxX||z<bounds.minZ||z>bounds.maxZ};
    }
};
