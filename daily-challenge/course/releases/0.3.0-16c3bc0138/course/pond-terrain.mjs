import {containsPoint, geometryPath} from '../core/geometry.mjs';
import {clamp, ease, mix} from '../core/physics.mjs';

export function createPond(shape,unit,waterHeight,{reach=17,depth=.7}={}){
    const shore=geometryPath(shape)[0];
    const waterBounds={minX:shore.minX*unit,maxX:shore.maxX*unit,minZ:shore.minZ*unit,maxZ:shore.maxZ*unit};
    function pondGrade(x,z,grade){
        if(x<shore.minX-reach||x>shore.maxX+reach||z<shore.minZ-reach||z>shore.maxZ+reach)return grade;
        let distance=Infinity;
        for(let i=1;i<shore.length;i++){
            const [ax,az]=shore[i-1],dx=shore[i][0]-ax,dz=shore[i][1]-az;
            const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1);
            distance=Math.min(distance,Math.hypot(x-ax-t*dx,z-az-t*dz));
        }
        const edge=waterHeight-.04;
        return containsPoint([shore],x,z)?edge-depth*ease(distance/(reach+1)):mix(edge,grade,ease(distance/reach));
    }
    return {waterHeight,waterBounds,pondGrade};
}
