import {writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildSheets, dayAt, rehearsalSpeeds} from '../daily-challenge/pin-review/rotation.mjs';

const YD = .9144, FT = .3048, edgeFloor = 4.5, rotationEdge = 5, minSpacing = 5.5;
const speedMap = [[9,.8],[10,.9],[11,1],[12,1.1],[13,1.24],[14,1.34]];
const directions = Array.from({length:16},(_,i)=>[Math.cos(i*Math.PI/8),Math.sin(i*Math.PI/8)]);
const round = (v, places=1)=>Number(v.toFixed(places));
const dist = (a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const sum = list=>list.reduce((a,b)=>a+b,0);
const rotateNames = ['front','middle','back'];
const args = process.argv.slice(2);
const enginePath = pathToFileURL(resolve(args[0] ?? 'daily-challenge/course/releases/0.3.0-8aba67a8d8')+'/');
const output = resolve(args[1] ?? 'daily-challenge/pin-review/data.json');
const first = args[2] ?? '2026-12-12';
const [physics, connected, geometry, competition, build] = await Promise.all([
    'core/physics.mjs','course/connected-view.mjs','core/geometry.mjs','core/competition.mjs','core/build-info.mjs'
].map(path=>import(new URL(path,enginePath))));
const {groundGradient,newBall,advance,stepTime} = physics;
const {geometryPath} = geometry;
const isGreen = (course,x,z)=>course.surface(x,z)==='green'&&!course.isOutOfBounds(x,z);
const isHazard = (course,x,z)=>['sand','water'].includes(course.surface(x,z))||course.isOutOfBounds(x,z);

function plan(course,kind) {
    return course.shapes[kind] ? geometryPath(course.shapes[kind]).map(p=>p.map(([x,z])=>({x:x*course.plan.metresPerUnit,z:z*course.plan.metresPerUnit}))) : [];
}
function edgeDistance(p,paths) {
    let best=Infinity;
    for(const poly of paths) for(let i=1;i<poly.length;i++) {
        const a=poly[i-1],b=poly[i],dx=b.x-a.x,dz=b.z-a.z,len=dx*dx+dz*dz;
        const t=len?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/len)):0;
        best=Math.min(best,Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz));
    }
    return best/YD;
}
function axes(course,green) {
    const pin=course.greenAnchor??course.pins.find(p=>['center','middle'].includes(p.id))??course.pins[0];
    const line=course.par===3?course.tees[0]:(course.flyoverPoints?.at(-1)??course.aimPoints?.at(-1)??course.tees[0]);
    const angle=Math.atan2(pin.z-line.z,pin.x-line.x), f={x:Math.cos(angle),z:Math.sin(angle)}, r={x:-f.z,z:f.x};
    const toMap=({x,z})=>({u:((x-pin.x)*r.x+(z-pin.z)*r.z)/YD,v:-((x-pin.x)*f.x+(z-pin.z)*f.z)/YD});
    const toWorld=(u,v)=>({x:round(pin.x+(r.x*u-f.x*v)*YD,3),z:round(pin.z+(r.z*u-f.z*v)*YD,3)});
    const pts=green.flat().map(toMap);
    const extent={u0:Math.min(...pts.map(p=>p.u)),u1:Math.max(...pts.map(p=>p.u)),v0:Math.min(...pts.map(p=>p.v)),v1:Math.max(...pts.map(p=>p.v))};
    function zone(p) {
        const {u,v}=toMap(p);
        const sx=(u-extent.u0)/(extent.u1-extent.u0), sy=(v-extent.v0)/(extent.v1-extent.v0);
        const depth=sy>.64?'front':sy<.36?'back':'middle';
        const side=sx<.36?'left':sx>.64?'right':'center';
        return {depth,side,zone:depth+'-'+side};
    }
    return {toMap,toWorld,extent,zone};
}
function dynamicHold(course,p,speed,offsets) {
    // A putt that has nearly stopped just outside the cup must not restart
    // and run away. The full engine handles the local slope and surface.
    for(const {x,z,dx,dz} of offsets){
        const ball=newBall({x,z},course.ground);
        Object.assign(ball,{mode:'roll',putted:true,vx:.04*dx,vz:.04*dz});
        const setup={pin:{...p},greenSpeed:speed,wind:{x:0,z:0}};
        let ticks=0;
        while(ball.mode==='roll'&&ticks++<240*2) {
            advance(ball,course,setup,stepTime);
            if(Math.hypot(ball.x-x,ball.z-z)>FT) return false;
        }
        if(ball.mode!=='rest'&&ball.mode!=='holed'&&ball.mode!=='drop')return false;
    }
    return true;
}
function describe(course,green,geo,p,{deep=false}={}) {
    const edge=edgeDistance(p,green);
    const onGreen=isGreen(course,p.x,p.z);
    const here=geo.zone(p);
    let hazard=Infinity, landing=0, peak=0;
    const patch=[{x:p.x,z:p.z}];
    for(const [x,z] of directions){
        patch.push({x:p.x+x*1.5*FT,z:p.z+z*1.5*FT},{x:p.x+x*3*FT,z:p.z+z*3*FT});
        for(let d=3;d<=9&&d<hazard;d++) if(isHazard(course,p.x+x*d*YD,p.z+z*d*YD))hazard=d;
    }
    const aim=geo.toMap(p);
    // Count reachable green along the incoming line, three yards wide.
    for(let d=1;d<=9;d++){
        if([-1.5,0,1.5].every(offset=>{const q=geo.toWorld(aim.u+offset,aim.v+d);return isGreen(course,q.x,q.z);}))landing++;
        else break;
    }
    const issue=[];
    if(!onGreen||edge<edgeFloor||directions.some(([x,z])=>!isGreen(course,p.x+x*edgeFloor*YD,p.z+z*edgeFloor*YD))) issue.push('Green-edge buffer');
    const landingFloor=course.par===3?3:4;
    if(landing<landingFloor)issue.push('Approach landing room');
    if(hazard<=5)issue.push('Hazard or boundary too close');
    for(const q of patch){
        const g=groundGradient(course.ground,q.x,q.z);
        peak=Math.max(peak,Math.hypot(g.x,g.z));
    }
    if(!patch.every(q=>isGreen(course,q.x,q.z)))issue.push('Putting circle leaves the green');
    const offsets=directions.filter((_,i)=>i%2===0).flatMap(([dx,dz])=>[FT,2*FT,3*FT].map(d=>({x:p.x+dx*d,z:p.z+dz*d,dx,dz})));
    let maxStimp=null;
    if(!issue.length) {
        // Design margin below the game’s runaway threshold. Then stress the
        // retained points with live physics at every permitted preset.
        for(const [stimp,speed] of speedMap) {
            const critical=1.83**2/(2*FT*stimp*7);
            if(peak>.80*critical||(deep&&!dynamicHold(course,p,speed,offsets)))break;
            maxStimp=stimp;
        }
        if(maxStimp===null)issue.push('Cup area too steep');
    }
    const attack = landing>=7 && edge>=6 && (hazard>8) && peak<.034;
    const tucked = edge<5.35 || hazard<=7 || landing===landingFloor || peak>=.042;
    return {...p,...here,edge:round(edge),edgeReview:edge<rotationEdge,slope:round(100*peak),hazard:hazard===Infinity?null:hazard,landing,
        maxStimp,style:tucked?'Tucked':attack?'Open':'Standard',issue};
}
const labelFor=({depth,side})=>{
    if(depth==='middle'&&side==='center')return 'Middle';
    const a=depth==='middle'?'':depth+' ';
    return (a+(side==='center'?'':side)).trim().replace(/^./,c=>c.toUpperCase());
};
function compact(points,max=95) {
    const step=Math.max(1,Math.ceil(points.length/max));
    return points.filter((_,i)=>i%step===0||i===points.length-1);
}
function mapData(course,geo,outline) {
    const {u0,u1,v0,v1}=geo.extent, pad=5;
    const project=path=>compact(path).map(p=>{const {u,v}=geo.toMap(p);return [round(u),round(v)];});
    const layers={green:outline.map(project)};
    for(const name of ['sand','water']){
        layers[name]=plan(course,name).filter(path=>{
            const p=path.map(geo.toMap);
            return Math.min(...p.map(q=>q.u))<=u1+pad&&Math.max(...p.map(q=>q.u))>=u0-pad&&
                Math.min(...p.map(q=>q.v))<=v1+pad&&Math.max(...p.map(q=>q.v))>=v0-pad;
        }).map(project);
    }
    return {box:[round(u0-pad),round(v0-pad),round(u1-u0+pad*2),round(v1-v0+pad*2)],layers};
}

function review(number) {
    const c=connected.createConnectedCourse(number), green=plan(c,'green'), geo=axes(c,green);
    const audit=c.pins.map(p=>describe(c,green,geo,{...p,label:p.name??p.id.replace(/([A-Z])/g,' $1').replace(/^./,s=>s.toUpperCase())},{deep:true}));
    const {u0,u1,v0,v1}=geo.extent, grid=[];
    for(let v=Math.ceil(v0+edgeFloor);v<=v1-edgeFloor;v+=1.5)
        for(let u=Math.ceil(u0+edgeFloor);u<=u1-edgeFloor;u+=1.5){
            const p=geo.toWorld(u,v);
            if(!isGreen(c,p.x,p.z)||edgeDistance(p,green)<edgeFloor)continue;
            const m=describe(c,green,geo,{...p,source:'Proposed'});
            if(m.maxStimp!==null) grid.push(m);
        }
    const pool=[...audit.filter(p=>p.maxStimp!==null).map(p=>({...p,source:'Existing'})),...grid];
    const accepted=[], zones=new Set();
    const valid=p=>!zones.has(p.zone)&&accepted.every(old=>dist(old,p)/YD>=minSpacing);
    const stability=p=>Math.min(p.edge,8)*.45-p.slope*.35;
    const track=(candidatePool,score,n,minStimp)=>{
        const sorted=[...candidatePool].sort((a,b)=>score(b)-score(a)||a.x-b.x||a.z-b.z);
        let remaining=n;
        while(remaining>0){
            const k=sorted.findIndex(p=>p.maxStimp>=minStimp&&valid(p));
            if(k<0)break;
            const p=sorted.splice(k,1)[0];
            const v=describe(c,green,geo,p,{deep:true});
            if(v.maxStimp>=minStimp){accepted.push(v);zones.add(v.zone);remaining--;}
        }
    };
    // Prefer the lower-risk member of each front/middle/back shelf, and
    // reuse a good authored cup rather than moving it for a trivial gain.
    for(const depth of ['middle','front','back']) track(pool.filter(p=>p.depth===depth),
        p=>stability(p)+(p.source==='Existing'?1.7:0)-(p.style==='Tucked'?2:0),1,14);
    track(pool,p=>stability(p)+(p.source==='Existing'?1.7:0)-(p.style==='Tucked'?2:0),Math.max(0,3-accepted.length),14);
    if(accepted.length<3)throw new Error('Hole '+number+' has fewer than three all-speed candidates');
    track(pool.filter(p=>p.style!=='Tucked'),p=>stability(p)+(p.source==='Existing'?1.2:0),1,14);
    track(pool.filter(p=>p.style==='Tucked'),p=>stability(p)+(p.source==='Existing'?1.3:0)+p.maxStimp/5,1,11);
    // Preserve a conditional-only alternate when one grades well enough.
    if(!accepted.some(p=>p.maxStimp<14))track(pool.filter(p=>p.maxStimp<14&&p.style==='Tucked'),
        p=>stability(p)+(p.source==='Existing'?1.3:0)+p.maxStimp/5,1,11);
    const coordinate=p=>{const {u,v}=geo.toMap(p);return {u:round(u,2),v:round(v,2)};};
    const candidates=accepted.sort((a,b)=>rotateNames.indexOf(a.depth)-rotateNames.indexOf(b.depth)||a.side.localeCompare(b.side)).map(p=>({
        id:(p.source==='Existing'?'existing-'+p.id:'proposed-'+p.zone), label:labelFor(p), x:p.x,z:p.z,...coordinate(p),
        depth:p.depth,side:p.side,style:p.style,edge:p.edge,edgeReview:p.edgeReview,slope:p.slope,landing:p.landing,hazard:p.hazard,maxStimp:p.maxStimp,source:p.source,
        ...(p.source==='Existing'?{originalId:p.id}:{})
    }));
    return {number,par:c.par,title:c.title,map:mapData(c,geo,green),candidates,
        audit:audit.map(p=>({id:p.id,label:p.label,...coordinate(p),edge:p.edge,edgeReview:p.edgeReview,slope:p.slope,landing:p.landing,hazard:p.hazard,maxStimp:p.maxStimp,
            issue:p.issue,shortlisted:candidates.some(c=>c.originalId===p.id)}))};
}

const holes=Array.from({length:18},(_,i)=>review(i+1));
const seed='springhaven-pin-rehearsal-v1';
const start=dayAt(first,-7);
const setup=(date,offset)=>({stimp:rehearsalSpeeds[offset%rehearsalSpeeds.length],
    play1:competition.dailyAceHole(date),play3:competition.dailyLineup(date,'three')});
const days=buildSheets({holes,start,length:21,setup,seed}).slice(7);
const data={title:'Springhaven daily pin rehearsal',sourceBuild:build.buildId,first,seed,
    criteria:{edgeFloor,rotationEdge,minSpacing,areaFeet:3,approachRoomPar3:3,approachRoomOther:4,holdFeet:1},
    holes,days};
await writeFile(output,JSON.stringify(data)+'\n');
console.log(build.buildId,holes.map(h=>[h.number,h.audit.length,h.candidates.length,h.candidates.filter(p=>p.maxStimp===14).length]));
console.log('Audited',sum(holes.map(h=>h.audit.length)),'existing cups;',sum(holes.map(h=>h.candidates.length)),'shortlisted,',
    sum(holes.map(h=>h.candidates.filter(p=>p.source==='Proposed').length)),'proposed.');
console.log('Rehearsal dates',days[0].date,'through',days.at(-1).date);
