import {ease} from '../core/physics.mjs';

export const overviewDuration=13000;
const tilt=77*Math.PI/180,sin=Math.sin(tilt),cos=Math.cos(tilt);
const glideX=28,glideZ=20;

// Frame in the atlas's north-up coordinates, then convert back to the
// active hole. The eye and target move together without changing heading.
export function courseOverviewCamera({bounds,local,scale},aspect,progress){
    const x=(bounds.minX+bounds.maxX)/2,z=(bounds.minZ+bounds.maxZ)/2;
    const halfX=(bounds.maxX-bounds.minX)/2+glideX,halfZ=(bounds.maxZ-bounds.minZ)/2+glideZ;
    let distance=0;
    for(const y of [-12,28])for(const dz of [-halfZ,halfZ]){
        // Solve the perspective fit for the same field of view as the renderer.
        const depth=-y*sin-dz*cos,vertical=y*cos-dz*sin;
        distance=Math.max(distance,Math.max(1.72*halfX/(.84*aspect),1.72*Math.abs(vertical)/.84)-depth);
    }
    const t=2*ease(progress)-1,atX=x+t*glideX,atZ=z-t*glideZ;
    const at=local(atX,atZ),eye=local(atX,atZ+distance*cos);
    return {eye:[eye.x,distance*sin/scale,eye.z],target:[at.x,0,at.z],
        overviewFar:(distance+Math.hypot(halfX,halfZ)+240)/scale};
}
