import {createCourse} from '../../core/course.mjs';
import {geometryPath,containsPoint} from '../../core/geometry.mjs';
import {clamp,ease,mix} from '../../core/physics.mjs';

// Stadium Course No. 16. Tee and green anchors from GolfTraxx set to the
// tournament card's 163 yards. The course and grandstand footprint follow
// Esri tournament imagery. Relative USGS 3DEP anchors: tee 467.04 m,
// mid-hole 464.69 m, green 465.81 m. Local grades are reconstructed for play.
const origin=[234,378],target=[792,321],east=.2646,south=.3175,yards=163;
const dx=(target[0]-origin[0])*east,dz=(target[1]-origin[1])*south;
const length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length,scale=yards*.9144/length;
const point=(sx,sy)=>{
    const x=(sx-origin[0])*east,z=(sy-origin[1])*south;
    return {x:(x*ux+z*uz)*scale,z:(-x*uz+z*ux)*scale};
};
const trace=path=>path.replace(/(-?\d+) (-?\d+)/g,(_,x,z)=>{
    const p=point(+x,+z);return p.x.toFixed(3)+' '+p.z.toFixed(3);
});

const teePad=trace('M213 370 Q219 363 228 363 L253 364 Q260 365 261 373 L259 387 Q256 392 248 392 L220 390 Q213 389 212 381 Z');
const shortGrass=trace('M170 361 Q196 347 221 347 Q243 353 265 357 Q306 347 332 348 Q371 341 397 348 Q424 355 428 378 Q431 400 417 419 Q397 436 359 432 Q326 438 298 432 Q256 425 235 417 Q184 418 169 402 Q159 386 170 361 Z M451 396 Q472 372 491 388 Q511 402 498 419 Q479 431 457 424 Q440 417 451 396 Z');
const collar=trace('M673 319 Q689 292 718 274 Q742 258 773 270 Q810 269 841 282 Q871 293 877 316 Q879 343 854 367 Q823 394 790 404 Q752 418 712 411 Q674 406 645 385 Q620 368 619 351 Q620 334 641 333 Q655 332 673 319 Z');
const green=trace('M752 316 Q770 300 789 294 Q808 283 828 295 Q848 302 854 315 Q860 333 845 340 Q834 347 818 339 Q802 335 791 348 Q780 359 765 361 Q748 361 741 352 Q733 344 736 334 Q740 324 752 316 Z');
const sand=trace('M702 307 Q708 296 721 296 Q733 296 737 307 Q741 317 728 326 Q712 336 703 327 Q696 318 702 307 Z M714 370 Q722 360 732 359 Q741 358 744 369 Q746 378 734 384 Q723 390 716 382 Q711 379 714 370 Z M759 279 Q765 271 774 274 Q785 275 788 286 Q785 295 774 296 Q764 297 758 289 Q754 284 759 279 Z M811 344 Q817 338 828 343 Q839 344 841 353 Q840 363 829 366 Q819 365 813 357 Q809 352 811 344 Z');
const landscape=trace('M435 331 Q462 317 491 322 Q511 324 540 319 Q568 308 592 309 Q615 312 625 330 Q615 345 595 348 Q561 352 550 371 Q536 384 514 378 Q494 361 468 361 Q444 357 435 331 Z M495 405 Q532 392 557 397 Q585 405 612 398 Q642 397 651 416 Q633 432 611 436 Q572 431 541 439 Q518 442 495 428 Z M-230 514 Q-67 467 48 476 Q170 506 319 512 Q542 526 667 564 Q870 572 1055 500 L1400 880 L-270 940 Z');

const tee={id:'tournament',name:'Tournament tee',yards,x:0,z:0};
const pin={id:'center',...point(...target)};
const bounds={minX:-69,maxX:228,minZ:-88,maxZ:97};
const playBounds={minX:-17,maxX:183,minZ:-31,maxZ:38};

// The track widens around the green. Covered suites frame the left and
// tee ends, with open terraces curving around the right of the green.
const arena=[
    {p:[-21,9],type:'suite'},{p:[-25,-3],type:'suite'},{p:[-20,-13],type:'suite'},
    {p:[28,-18],type:'suite'},{p:[83,-21],type:'suite'},{p:[122,-27],type:'suite'},
    {p:[159,-25],type:'suite'},{p:[177,-22],type:'suite'},{p:[182,-15],type:'suite'},
    {p:[183,5],type:'terrace'},{p:[171,21],type:'terrace'},{p:[142,30],type:'terrace'},
    {p:[113,35],type:'suite'},{p:[49,26],type:'suite'},{p:[6,17],type:'suite'}
];
const rail=geometryPath('M'+arena.map(({p})=>p.join(' ')).join(' L')+' Z');
const inside=(x,z)=>containsPoint(rail,x,z);
const greenEdge=geometryPath(green);
function edgeDistance(paths,x,z){
    let least=Infinity;
    for(const path of paths)for(let i=1;i<path.length;i++){
        const [ax,az]=path[i-1],[bx,bz]=path[i],dx=bx-ax,dz=bz-az;
        const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1);
        least=Math.min(least,(x-ax-t*dx)**2+(z-az-t*dz)**2);
    }
    return Math.sqrt(least);
}

// The stands are a camera obstruction, not a reason to move a playable lie.
function limitShotCamera(camera,ball){
    const [x,y,z]=camera.eye;
    const clear=(x,z)=>inside(x,z)&&edgeDistance(rail,x,z)>=.68;
    if(clear(x,z)||!inside(ball.x,ball.z))return camera;
    // Retreat up to the rail along the ordinary camera line. If the ball
    // is itself against the rail, start a little toward the arena interior.
    let ax=ball.x,az=ball.z;
    if(!clear(ax,az)){
        for(let i=1;i<=20;i++){
            const t=i/20;
            ax=mix(ball.x,clamp(ball.x,-13,169),t);
            az=mix(ball.z,0,t);
            if(clear(ax,az))break;
        }
    }
    let lo=0,hi=1;
    for(let i=0;i<13;i++){
        const mid=(lo+hi)/2;
        if(clear(mix(ax,x,mid),mix(az,z,mid)))lo=mid;
        else hi=mid;
    }
    let ex=mix(ax,x,lo),ez=mix(az,z,lo),wide=false;
    const [tx,ty,tz]=camera.target;
    const angleDelta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
    if(Math.hypot(ball.x-ex,ball.z-ez)<2){
        // A short, steep camera looks straight at the lie. Set it farther
        // along the inside of the rail to show both the ball and the aim.
        const back=Math.atan2(z-ball.z,x-ball.x);
        let best=Infinity;
        for(const length of [3.8,5.1,6.4])for(let i=-9;i<=9;i++){
            const a=back+i*Math.PI/18,px=ball.x+Math.cos(a)*length,pz=ball.z+Math.sin(a)*length;
            if(!clear(px,pz))continue;
            const aim=Math.atan2(tz-pz,tx-px),toBall=Math.atan2(ball.z-pz,ball.x-px);
            const score=Math.abs(angleDelta(aim,toBall))+.016*length;
            if(score<best){best=score;ex=px;ez=pz;wide=true;}
        }
    }
    const bx=ball.x-ex,bz=ball.z-ez,dist=Math.hypot(bx,bz);
    const ey=Math.max(elevation(ex,ez)+.35,Math.min(y,ball.y+Math.max(.68,dist*.81)));
    const look=Math.max(4,Math.hypot(tx-ex,tz-ez));
    const normalYaw=Math.atan2(tz-ez,tx-ex),ballYaw=dist<.025?normalYaw:Math.atan2(bz,bx);
    const offset=angleDelta(normalYaw,ballYaw);
    const yaw=ballYaw+(wide?clamp(offset*.43,-.21,.21):clamp(offset,-.16,.16));
    const ballPitch=Math.atan2(ball.y-ey,Math.max(dist,.12)),aimPitch=Math.atan2(ty-ey,look);
    const pitch=wide?clamp(aimPitch,ballPitch+.17,ballPitch+.24):Math.min(aimPitch,ballPitch+.22);
    return {...camera,...(wide?{lens:.77}:{}),eye:[ex,ey,ez],target:[ex+Math.cos(yaw)*look,ey+Math.tan(pitch)*look,ez+Math.sin(yaw)*look]};
}

const g=(x,z,a,b,w,d)=>Math.exp(-(((x-a)/w)**2+((z-b)/d)**2));
function elevation(x,z){
    const flat=-.66-1.76*g(x,z,75,1,45,52)+.40*Math.sin(z/19)+.15*Math.cos(x/12-z/10);
    const ledges=.8*g(x,z,12,-27,25,9)+.62*g(x,z,155,36,33,14)+1.12*g(x,z,186,5,22,39);
    const dx=x-pin.x;
    // Broad front-center landing area. The back section falls to the left
    // off the right shoulder, with a milder break around the center pin.
    const back=ease((dx+4)/13);
    const greenY=-1.23+.0063*dx+mix(.0025,.019,back)*z
        +.065*Math.cos(dx/7.6)*Math.cos(z/8.4)
        +.075*g(x,z,157,6,7.4,4.8)-.034*g(x,z,140,1,7.4,5.9);
    const greenBlend=x>125&&x<174&&Math.abs(z)<20?
        (containsPoint(greenEdge,x,z)?1:1-ease(edgeDistance(greenEdge,x,z)/6.4)):0;
    return mix(0,mix(flat+ledges,greenY,greenBlend),ease((Math.hypot(x,z)-5.4)/14));
}

const cactus=[[-46,-42],[-27,34],[-36,49],[26,50],[70,57],[124,64],[186,49],[200,27],[205,-37],[154,-61],[107,-59],[67,-59],[4,-47]];
const scrub=Array.from({length:145},(_,i)=>({
    x:-15+((i*163)%145)/145*196,z:-54+((i*89)%149)/149*113,
    r:.18+(i*7%13)*.048
})).filter(({x,z})=>(x>55&&x<106&&Math.abs(z)<22)||(!inside(x,z)&&Math.abs(z)>36));
const palette={
    rough:'#b3956a',tee:'#80a956',teeArea:'#77964f',fairway:'#7fa052',surround:'#6b8e43',
    green:'#a1bd63',sand:'#e8dac0',coastalScrub:'#a1835f'
};

function stadiumMesh({box,quad,ellipsoid}){
    const solid=[],green=[.12,.25,.19],lightGreen=[.20,.39,.29],concrete=[.44,.45,.43],
        deck=[.28,.33,.30],beam=[.67,.70,.66],fabric=[.91,.92,.89],dark=[.10,.16,.14];
    const shirts=[[.91,.91,.83],[.18,.52,.73],[.62,.21,.27],[.23,.32,.34],[.32,.62,.36],[.85,.59,.21],[.20,.24,.38]];
    function section(a,b,type,index){
        const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),u=dx/len,v=dz/len;
        const y=elevation((a[0]+b[0])/2,(a[1]+b[1])/2)-.24;
        const at=(t,d,h)=>[a[0]+u*t+v*d,y+h,a[1]+v*t-u*d];
        const flat=(a,b,d,e,h,c)=>quad(solid,at(a,d,h),at(b,d,h),at(b,e,h),at(a,e,h),c);
        const vertical=(a,b,d,h,H,c)=>quad(solid,at(a,d,h),at(b,d,h),at(b,d,H),at(a,d,H),c);
        const cross=(t,d,e,h,H,c)=>quad(solid,at(t,d,h),at(t,e,h),at(t,e,H),at(t,d,H),c);
        const rows=type==='terrace'?12:6;
        const firstTier=.47;
        vertical(0,len,0,-.25,1.05,green);
        flat(0,len,0,1.1,1.05,deck);
        for(let j=0;j<rows;j++){
            const d=1.05+j*.75,h=1.05+j*firstTier;
            vertical(0,len,d,h,h+firstTier,concrete);
            flat(0,len,d,d+.75,h+firstTier,deck);
            for(let i=1;i<len-1;i+=.78){
                const n=Math.round(i*100)+j*29+index*37;
                if(n%11<2||Math.abs(i%8.6-4.3)<.44)continue;
                const c=shirts[n%shirts.length],q=d+.39,Y=h+firstTier;
                vertical(i-.20,i+.20,q,Y,Y+.39,c);
                vertical(i-.094,i+.094,q-.025,Y+.39,Y+.59,n%5===0?[.83,.67,.52]:[.77,.74,.64]);
                flat(i-.10,i+.10,q-.095,q+.09,Y+.59,n%3?c:fabric);
            }
        }
        const rear=1.05+rows*.75,top=1.05+rows*firstTier;
        for(const t of [0,len])cross(t,0,rear,.06,top,green);
        if(type==='terrace'){
            vertical(0,len,rear,0,top+.36,green);
            vertical(0,len,rear,top+.36,top+.48,beam);
            return;
        }
        const bays=Math.max(1,Math.round(len/5.7));
        for(let k=0;k<3;k++){
            const d=rear+k*1.09,h=top+k*2.45+.05;
            vertical(0,len,d,h-.14,h+.10,beam);
            flat(0,len,d,d+6.8,h,deck);
            vertical(0,len,d+6.8,h-.22,h+2.39,k%2?green:dark);
            vertical(0,len,d+.11,h+.18,h+.79,lightGreen);
            vertical(0,len,d,h+.79,h+.855,beam);
            for(let bay=0;bay<=bays;bay++){
                const t=bay/bays*len;
                vertical(t-.062,t+.062,d,h,h+2.45,beam);
                if(bay!==bays){
                    for(let i=t+.68;i<(bay+1)/bays*len-.4;i+=.75){
                        const n=Math.round(i*100)+k*17+index*43;
                        if(n%8===0)continue;
                        const c=shirts[n%shirts.length];
                        vertical(i-.20,i+.20,d+.36,h+.6,h+1.19,c);
                        vertical(i-.10,i+.10,d+.335,h+1.19,h+1.39,n%3===0?fabric:[.67,.56,.43]);
                    }
                }
            }
        }
        const front=rear+1.78,roofY=top+7.5;
        vertical(0,len,front,roofY-.37,roofY+.03,fabric);
        quad(solid,at(0,front,roofY),at(len,front,roofY),at(len,front+4.2,roofY+1.13),at(0,front+4.2,roofY+1.13),fabric);
        quad(solid,at(0,front+4.2,roofY+1.13),at(len,front+4.2,roofY+1.13),at(len,front+9.2,roofY+.12),at(0,front+9.2,roofY+.12),[.81,.83,.80]);
        for(let k=0;k<=bays;k++){
            const t=k/bays*len;
            flat(t-.035,t+.035,front,front+4.2,roofY+.08,[.77,.8,.77]);
        }
    }
    for(let i=0;i<arena.length;i++)section(arena[i].p,arena[(i+1)%arena.length].p,arena[i].type,i);

    const tower=elevation(183,-.3);
    for(const z of [-5.4,4.8])box(solid,185,tower,z,.66,12.15,.66,beam);
    box(solid,184.6,tower+8.9,-.3,.91,4.8,12.4,dark);
    box(solid,184.02,tower+9.2,-.3,.18,4.15,11.82,green);
    const faceX=183.89,sign=[.95,.92,.77];
    const digits={1:['b','c'],6:['a','b0','g','e','c','d']};
    const strokes={
        a:[2.35,0,1.3,.22],b:[1.82,.72,.22,.96],c:[.75,.72,.22,.96],
        b0:[1.82,-.72,.22,.96],e:[.75,-.72,.22,.96],d:[.51,0,1.3,.22],g:[1.43,0,1.3,.22]
    };
    for(const [digit,z] of [[1,-1.27],[6,1.24]])for(const stroke of digits[digit]){
        const [Y,d,W,H]=strokes[stroke];
        box(solid,faceX,tower+9.43+Y,z+d,.075,H,W,sign);
    }

    for(const [x,z] of cactus){
        const y=elevation(x,z),leaf=[.31,.44,.25];
        const h=1.65+(Math.abs(x*7)%11)*.13;
        ellipsoid(solid,x,y+h*.45,z,.14,h*.55,.15,leaf,6,4);
        for(const [side,tall] of [[-1,.74],[1,.59]]){
            box(solid,x+side*.2,y+h*.27,z,.38,.10,.12,leaf);
            ellipsoid(solid,x+side*.36,y+h*(tall-.17),z,.105,h*.19,.112,leaf,6,4);
        }
    }
    for(const {x,z,r} of scrub){
        const y=elevation(x,z);
        ellipsoid(solid,x,y+.22*r,z,r,.52*r,.83*r,[.37,.42,.23],6,3);
        ellipsoid(solid,x-.32*r,y+.28*r,z+.31*r,.59*r,.39*r,.56*r,[.48,.47,.25],5,3);
    }
    return {solid,mesh:[]};
}

const layout={
    name:'TPC Scottsdale',courseName:'TPC Scottsdale · Stadium Course',
    playTitle:'The Coliseum · No. 16 · Par\u00a03',cardLabel:'TPC Scottsdale',
    id:'tpc-scottsdale-16',number:16,par:3,title:'The Coliseum',
    plan:{metresPerUnit:1},bounds,playBounds,atlasBounds:bounds,renderStep:.86,airClearance:18,
    teeCamera:{back:6.55,height:2.72,look:25,targetRise:-1.05,lens:1.23},
    limitShotCamera,
    teeAimNote:'Carry the front bunkers',
    shapes:{tee:teePad,fairway:shortGrass,surround:collar,green,sand,coastalScrub:landscape},
    palette,scenery:{trees:[],buildings:[]},
    tees:[tee],pins:[pin],aimPoints:[],flyoverPoints:[],
    green:{center:[pin.x,pin.z],blend:[18,14],front:133,depth:32,backToFrontRise:0},
    terrain:{baseRipple:0,rippleLength:1,elevation,bunkerDepth:.86,bunkerBlend:1.19},
    decorate:stadiumMesh
};
export const tpcScottsdale16={...layout,create(){
    const course=createCourse(layout);
    return {...course,isOutOfBounds:(x,z)=>!inside(x,z)};
}};
