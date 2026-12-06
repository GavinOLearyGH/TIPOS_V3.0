import {containsPoint,geometryPath,sampleGeometryPath} from '../core/geometry.mjs';
import {clamp,ease,mix} from '../core/physics.mjs';

function closest(edge,x,z){
    let best=Infinity,px=x,pz=z,nx=0,nz=0;
    for(let i=1;i<edge.length;i++){
        const a=edge[i-1],b=edge[i],dx=b.x-a.x,dz=b.z-a.z;
        const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);
        const qx=a.x+dx*t,qz=a.z+dz*t,dist=(x-qx)**2+(z-qz)**2;
        if(dist<best){best=dist;px=qx;pz=qz;if(a.nx!==undefined){nx=mix(a.nx,b.nx,t);nz=mix(a.nz,b.nz,t);}}
    }
    return {x:px,z:pz,nx,nz,distance:Math.sqrt(best)};
}

export function bunkerGrassClearance(shape,unit,width){
    const rings=geometryPath(shape),edge=sampleGeometryPath(rings[0],150);
    return (x,z)=>containsPoint(rings,x,z)?0:ease(closest(edge,x,z).distance*unit/width);
}

// Work from the actual sand outline so the face, floor and grass crest
// meet the same footprint. Depth is modeled by a separately authored floor.
export function createBunkerProfile(shape,unit,target,{floor,face,lip,crest,width,entry=0,entryWidth=2.1}){
    const rings=geometryPath(shape),ring=rings[0];
    const last=ring.at(-1),prev=ring.at(-2);
    const edge=sampleGeometryPath(last[0]===prev[0]&&last[1]===prev[1]?ring.slice(0,-1):ring,136);
    const n=edge.length-1,winding=Math.sign(edge.slice(1).reduce((sum,p,j)=>sum+edge[j].x*p.z-p.x*edge[j].z,0));
    for(let j=0;j<edge.length;j++){
        const a=edge[(j+n-1)%n],b=edge[(j+1)%n],dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz)||1;
        edge[j].nx=winding*dz/length;edge[j].nz=-winding*dx/length;
    }
    const margin=Math.max(width,entryWidth)/unit;
    const contains=(x,z)=>containsPoint(rings,x,z);
    function grade(x,z,base,clearance){
        if(x<ring.minX-margin||x>ring.maxX+margin||z<ring.minZ-margin||z>ring.maxZ+margin)return base;
        const p=closest(edge,x,z),meters=p.distance*unit,inside=contains(x,z);
        const gx=target[0]-p.x,gz=target[1]-p.z;
        const facing=(gx*p.nx+gz*p.nz)/(Math.hypot(gx,gz)||1);
        const d=inside?-meters:meters;
        const crown=lip*ease((facing-.24)/.59)*ease((d+1.28)/(1.28+crest))*
            (1-ease((d-crest)/(width-crest)));
        const lowEntry=entry*ease((-facing-.32)/.62)*ease((d+1.12)/1.12)*(1-ease(Math.max(d,0)/entryWidth));
        const rim=base+(crown-lowEntry)*(clearance?clearance(x,z):1);
        return inside?mix(rim,floor(x,z),ease(meters/face)):rim;
    }
    return {contains,grade};
}
