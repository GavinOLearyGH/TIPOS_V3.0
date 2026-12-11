import {groundGradient,mix} from '../core/physics.mjs';

export function puttingRead(ball,pin,ground,onGreen=()=>true){
    const span=Math.hypot(pin.x-ball.x,pin.z-ball.z);
    const elevation=Math.round((ground(pin.x,pin.z)-ground(ball.x,ball.z))/.0254);
    const elevationLabel=elevation===0?'Cup level':
        'Cup '+Math.abs(elevation)+' in '+(elevation>0?'uphill':'downhill');
    const point=progress=>{
        const x=mix(ball.x,pin.x,progress),z=mix(ball.z,pin.z,progress);
        return {x,y:ground(x,z),z};
    };
    let start=0;
    const fromGreen=onGreen(ball);
    if(!fromGreen){
        // Follow the final stretch of putting surface back from the cup.
        const steps=Math.ceil(span/.25);
        start=1;
        for(let i=1;i<=steps;i++){
            const progress=1-i/steps;
            if(!onGreen(point(progress)))break;
            start=progress;
        }
    }
    const stations=(1-start)*span<=.9144?[['Near the cup',.5]]:
        [[fromGreen?'Near the ball':'Green entry',.08],[fromGreen?'Mid-putt':'Mid-green',.5],['Near the cup',.92]];
    const slopes=stations.map(([label,progress])=>{
        const at=point(mix(start,1,progress));
        return slopeReading(label,at,ground);
    });
    return {summary:(span/.3048).toFixed(1)+' ft · '+elevationLabel,slopes};
}

function slopeReading(label,at,ground){
    const grade=groundGradient(ground,at.x,at.z),size=Math.hypot(grade.x,grade.z);
    const degrees=(Math.atan(size)*180/Math.PI).toFixed(1);
    if(degrees==='0.0')return {label,at,degrees};
    const x=at.x-grade.x/size*.25,z=at.z-grade.z/size*.25;
    return {label,at,degrees,downhill:{x,y:ground(x,z),z}};
}

// Sample landing areas, not a line from the tee to the cup. The interior
// check keeps readings clear of fringes, runoff and in-green hazards.
export function landingRead(tee,pin,ground,{bounds,contains}){
    const {minX,maxX,minZ,maxZ}=bounds;
    const heading=Math.atan2(pin.z-tee.z,pin.x-tee.x),dx=Math.cos(heading),dz=Math.sin(heading);
    const safe=(x,z)=>[[0,0],[.65,0],[-.65,0],[0,.65],[0,-.65]].every(([a,b])=>contains(x+a,z+b));
    const candidates=[];
    for(let i=1;i<16;i++)for(let j=1;j<16;j++){
        const x=mix(minX,maxX,i/16),z=mix(minZ,maxZ,j/16);
        if(Math.hypot(x-pin.x,z-pin.z)>2.1&&safe(x,z))
            candidates.push({x,z,along:x*dx+z*dz,across:-x*dz+z*dx});
    }
    if(!candidates.length)return {slopes:[]};
    const a=Math.min(...candidates.map(p=>p.along)),b=Math.max(...candidates.map(p=>p.along));
    const c=Math.min(...candidates.map(p=>p.across)),d=Math.max(...candidates.map(p=>p.across));
    const selected=[],spacing=Math.max(1.8,Math.min(b-a,d-c)*.24);
    const slopes=[];
    for(const [label,depth,side] of [['Front green',.19,.39],['Middle green',.50,.68],['Back green',.81,.36]]){
        const u=mix(a,b,depth),v=mix(c,d,side);
        const error=p=>(p.along-u)**2+(p.across-v)**2;
        const at=candidates.filter(p=>selected.every(q=>Math.hypot(p.x-q.x,p.z-q.z)>=spacing)).sort((p,q)=>error(p)-error(q))[0];
        if(at){selected.push(at);slopes.push(slopeReading(label,{x:at.x,y:ground(at.x,at.z),z:at.z},ground));}
    }
    return {slopes};
}
