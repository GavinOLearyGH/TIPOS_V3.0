import {clamp,mix} from './physics.mjs';

function axis(outerMin,min,max,outerMax,step,outerStep,details){
    const samples=[];
    const extra=details.filter(([start,end])=>start<min||end>max);
    const stops=[...new Set([outerMin,min,max,outerMax,...extra.flat()]
        .map(point=>clamp(point,outerMin,outerMax)))].sort((a,b)=>a-b);
    for(let i=1;i<stops.length;i++){
        const start=stops[i-1],end=stops[i],middle=(start+end)/2;
        const spacing=(middle>=min&&middle<=max)||extra.some(([start,end])=>middle>=start&&middle<=end)?step:outerStep;
        const count=Math.ceil((end-start)/spacing);
        for(let i=0;i<count;i++)samples.push(start+i*(end-start)/count);
    }
    samples.push(outerMax);
    return samples;
}

function bracket(values,point){
    let low=0,high=values.length-1;
    while(high-low>1){
        const mid=(low+high)>>1;
        if(values[mid]<=point)low=mid;
        else high=mid;
    }
    return low;
}

export function sampleTerrain(viewBounds,playBounds,step,ground,outerStep=3.6,...details){
    const regions=details.filter(Boolean);
    const xs=axis(viewBounds.minX,playBounds.minX,playBounds.maxX,viewBounds.maxX,step,outerStep,regions.map(d=>[d.minX,d.maxX]));
    const zs=axis(viewBounds.minZ,playBounds.minZ,playBounds.maxZ,viewBounds.maxZ,step,outerStep,regions.map(d=>[d.minZ,d.maxZ]));
    const heights=xs.map(x=>Float32Array.from(zs,z=>ground(x,z)));
    const height=(x,z)=>{
        const i=bracket(xs,x),j=bracket(zs,z);
        const tx=clamp((x-xs[i])/(xs[i+1]-xs[i]),0,1);
        const tz=clamp((z-zs[j])/(zs[j+1]-zs[j]),0,1);
        const a=heights[i][j],b=heights[i+1][j],c=heights[i][j+1],d=heights[i+1][j+1];
        // Match the diagonal used by the rendered triangles.
        return tx>=tz?a+(b-a)*tx+(d-b)*tz:a+(d-c)*tx+(c-a)*tz;
    };
    return {xs,zs,heights,height};
}

// Seam strips replace terrain across the retaining wall without changing
// the ground sampled by ball physics.
export function terrainWallSeam({xs,zs,height},wall,waterHeight,step){
    const cuts=new Map(),bank=[],shore=[];
    const edges=wall.map((p,i)=>{
        const a=wall[Math.max(0,i-1)],b=wall[Math.min(i+1,wall.length-1)];
        const length=Math.hypot(b.x-a.x,b.z-a.z);
        const nx=(b.z-a.z)/length,nz=(a.x-b.x)/length;
        const fade=Math.min(1,i/5,(wall.length-1-i)/5);
        const dry=mix(.16,.85,fade),wet=mix(.16,step*Math.SQRT2+.06,fade);
        return {crest:[p.x,p.top,p.z],
            dry:[p.x+nx*dry,0,p.z+nz*dry],
            wet:[p.x-nx*wet,waterHeight,p.z-nz*wet]};
    });
    for(let i=1;i<edges.length;i++){
        const a=edges[i-1],b=edges[i];
        const cut=[a.wet,b.wet,b.dry,a.dry];
        if(side(cut[0],cut[1],cut[2])<0)cut.reverse();
        const fromX=bracket(xs,Math.min(...cut.map(p=>p[0])));
        const toX=bracket(xs,Math.max(...cut.map(p=>p[0])));
        const fromZ=bracket(zs,Math.min(...cut.map(p=>p[2])));
        const toZ=bracket(zs,Math.max(...cut.map(p=>p[2])));
        for(let x=fromX;x<=toX;x++)for(let z=fromZ;z<=toZ;z++){
            const key=x*zs.length+z;
            if(!cuts.has(key))cuts.set(key,[]);
            cuts.get(key).push(cut);
        }
        // Split the grass edge at grid lines and triangle diagonals so the
        // replacement bank meets the existing mesh at the same heights.
        const stops=[0,1];
        const addStops=(grid,axis)=>{
            const lo=Math.min(a.dry[axis],b.dry[axis]),hi=Math.max(a.dry[axis],b.dry[axis]);
            for(let k=bracket(grid,lo)+1;grid[k]<hi;k++){
                stops.push((grid[k]-a.dry[axis])/(b.dry[axis]-a.dry[axis]));
            }
        };
        addStops(xs,0);addStops(zs,2);
        stops.sort((x,y)=>x-y);
        const splits=[];
        for(let j=1;j<stops.length;j++){
            const start=stops[j-1],end=stops[j];
            if(end-start<1e-9)continue;
            splits.push(start);
            const middle=(start+end)/2;
            const x=bracket(xs,mix(a.dry[0],b.dry[0],middle)),z=bracket(zs,mix(a.dry[2],b.dry[2],middle));
            const diagonal=t=>(mix(a.dry[0],b.dry[0],t)-xs[x])/(xs[x+1]-xs[x])-
                (mix(a.dry[2],b.dry[2],t)-zs[z])/(zs[z+1]-zs[z]);
            const first=diagonal(start),last=diagonal(end);
            if(first*last<0)splits.push(mix(start,end,first/(first-last)));
        }
        splits.push(1);
        const grass=t=>{
            const p=between(a.dry,b.dry,t);
            return [p[0],height(p[0],p[2]),p[2]];
        };
        for(let j=1;j<splits.length;j++){
            const start=splits[j-1],end=splits[j];
            bank.push([between(a.crest,b.crest,start),between(a.crest,b.crest,end),grass(end),grass(start)]);
        }
        shore.push([[a.crest[0],waterHeight,a.crest[2]],[b.crest[0],waterHeight,b.crest[2]],b.wet,a.wet]);
    }
    return {cuts,bank,shore};
}

const side=(a,b,p)=>(b[0]-a[0])*(p[2]-a[2])-(b[2]-a[2])*(p[0]-a[0]);
const between=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
function outsideCut(polygon,cut){
    const outside=[];
    for(let i=0;polygon.length>=3&&i<cut.length;i++){
        const a=cut[i],b=cut[(i+1)%cut.length],inside=[],piece=[];
        let p=polygon.at(-1),distance=side(a,b,p);
        for(const q of polygon){
            const next=side(a,b,q);
            if((distance>=0)!==(next>=0)){
                const joint=between(p,q,distance/(distance-next));
                inside.push(joint);piece.push(joint);
            }
            (next>=0?inside:piece).push(q);
            p=q;distance=next;
        }
        if(piece.length>=3)outside.push(piece);
        polygon=inside;
    }
    return outside;
}

export function terrainTiles(viewBounds,playBounds,step,ground,outerStep=3.6,detail){
    return meshTerrain(sampleTerrain(viewBounds,playBounds,step,ground,outerStep,detail));
}

export function* meshTerrain({xs,zs,heights},cuts){
    const tileSize=48;
    for(let firstX=0;firstX<xs.length-1;firstX+=tileSize)for(let firstZ=0;firstZ<zs.length-1;firstZ+=tileSize){
        const lastX=Math.min(firstX+tileSize,xs.length-1),lastZ=Math.min(firstZ+tileSize,zs.length-1);
        const columns=lastZ-firstZ+1;
        const vertices=new Float32Array((lastX-firstX+1)*columns*6);
        const repaired=[];
        const indices=new Uint16Array((lastX-firstX)*(lastZ-firstZ)*6);
        let v=0,t=0,minY=Infinity,maxY=-Infinity;
        for(let i=firstX;i<=lastX;i++)for(let j=firstZ;j<=lastZ;j++){
            const x=xs[i],z=zs[j],y=heights[i][j];
            const x0=Math.max(0,i-1),x1=Math.min(xs.length-1,i+1);
            const z0=Math.max(0,j-1),z1=Math.min(zs.length-1,j+1);
            const gx=(heights[x1][j]-heights[x0][j])/(xs[x1]-xs[x0]);
            const gz=(heights[i][z1]-heights[i][z0])/(zs[z1]-zs[z0]);
            const shade=clamp(1+1.6*(gx*.84+gz*.54)/Math.hypot(1,gx,gz),.69,1.18);
            vertices[v++]=x;vertices[v++]=y;vertices[v++]=z;
            vertices[v++]=shade;vertices[v++]=shade;vertices[v++]=shade;
            minY=Math.min(minY,y);maxY=Math.max(maxY,y);
        }
        for(let i=firstX;i<lastX;i++)for(let j=firstZ;j<lastZ;j++){
            const a=(i-firstX)*columns+j-firstZ,b=a+columns;
            const cellCuts=cuts?.get(i*zs.length+j);
            if(!cellCuts){
                indices[t++]=a;indices[t++]=b;indices[t++]=b+1;
                indices[t++]=a;indices[t++]=b+1;indices[t++]=a+1;
                continue;
            }
            const at=index=>Array.from(vertices.subarray(index*6,index*6+6));
            let pieces=[[at(a),at(b),at(b+1)],[at(a),at(b+1),at(a+1)]];
            for(const cut of cellCuts)pieces=pieces.flatMap(piece=>outsideCut(piece,cut));
            for(const piece of pieces)for(let k=1;k<piece.length-1;k++){
                repaired.push(...piece[0],...piece[k],...piece[k+1]);
            }
        }
        const dx=xs[lastX]-xs[firstX],dz=zs[lastZ]-zs[firstZ],dy=maxY-minY;
        yield {vertices,indices:indices.subarray(0,t),repaired,center:[xs[firstX]+dx/2,minY+dy/2,zs[firstZ]+dz/2],radius:Math.hypot(dx,dy,dz)/2+.01};
    }
}

export function terrainVisible({center,radius},{eye,forward,right,up,ratio,far=700}){
    const x=center[0]-eye[0],y=center[1]-eye[1],z=center[2]-eye[2];
    const depth=x*forward[0]+y*forward[1]+z*forward[2],horizontal=ratio/1.72,vertical=1/1.72;
    if(depth+radius<.07||depth-radius>far)return false;
    return Math.abs(x*right[0]+y*right[1]+z*right[2])<=depth*horizontal+radius*Math.hypot(1,horizontal)&&
        Math.abs(x*up[0]+y*up[1]+z*up[2])<=depth*vertical+radius*Math.hypot(1,vertical);
}
