import {ease} from '../core/physics.mjs';

export const overviewDuration=13000;
const tilt=77*Math.PI/180,sin=Math.sin(tilt),cos=Math.cos(tilt);
const sweep=40*Math.PI/180;

// Fit the whole orbit once for this viewport so the lens never zooms
// during the turn. Work in atlas coordinates, independent of the active hole.
export function courseOverviewCamera({bounds,outline,local,scale},aspect){
    const x=(bounds.minX+bounds.maxX)/2,z=(bounds.minZ+bounds.maxZ)/2;
    const at=local(x,z),points=outline.map(p=>[p.x-x,p.z-z]);
    const radius=Math.max(...points.map(([dx,dz])=>Math.hypot(dx,dz)))+14;
    let distance=0;
    for(let i=0;i<=20;i++){
        const angle=sweep*i/20,s=Math.sin(angle),c=Math.cos(angle);
        // Solve the perspective fit for the same field of view as the renderer.
        for(const [dx,dz] of points)for(const y of [-12,28]){
            const along=dx*s+dz*c,side=dx*c-dz*s;
            const depth=-y*sin-along*cos,vertical=y*cos-along*sin;
            distance=Math.max(distance,Math.max(1.72*Math.abs(side)/(.84*aspect),1.72*Math.abs(vertical)/.84)-depth);
        }
    }
    distance+=8;
    return progress=>{
        const angle=sweep*ease(progress),s=Math.sin(angle),c=Math.cos(angle);
        const eye=local(x+s*distance*cos,z+c*distance*cos);
        // CSS screen angle of atlas north, including the foreshortening from tilt.
        const northAngle=Math.atan2(s,sin*c)*180/Math.PI;
        return {eye:[eye.x,distance*sin/scale,eye.z],target:[at.x,0,at.z],northAngle,
            overviewCenter:[at.x,at.z],overviewRadius:radius/scale,overviewFar:(distance+radius+240)/scale};
    };
}
