import {ease} from '../core/physics.mjs';

// Interpolate regularly ordered terrain stations without creating new peaks
// between surveyed points. Additional columns share the same station positions.
export function createTerrainProfile(stations){
    const last=stations.length-1;
    const widths=stations.slice(1).map(([x],i)=>x-stations[i][0]);
    const grades=widths.map((width,i)=>stations[i+1].slice(1)
        .map((end,column)=>(end-stations[i][column+1])/width));
    const tangents=stations.map((station,i)=>{
        if(i===0)return grades[0];
        if(i===last)return grades[last-1];
        const previous=widths[i-1],next=widths[i];
        const a=2*next+previous,b=next+2*previous;
        return grades[i-1].map((left,column)=>{
            const right=grades[i][column];
            return left*right>0?(a+b)/(a/left+b/right):0;
        });
    });
    return x=>{
        if(x<=stations[0][0])return stations[0].slice(1);
        if(x>=stations[last][0])return stations[last].slice(1);
        let low=0,high=last;
        while(high-low>1){
            const mid=(low+high)>>1;
            if(stations[mid][0]<=x)low=mid;
            else high=mid;
        }
        const [start,...left]=stations[low];
        const span=widths[low],t=(x-start)/span;
        const blend=t*t*(3-2*t);
        return left.map((value,column)=>
            value+(stations[high][column+1]-value)*blend+
            span*t*(1-t)*((1-t)*tangents[low][column]-t*tangents[high][column]));
    };
}

// Fit the gradient of one smooth height surface to the book's measured
// slopes. Damping shares small discrepancies between nearby readings.
export function createPuttingContours(samples,width,baseGrade){
    const invVariance=1/(width*width);
    const matrix=samples.flatMap(([x,z,gx,gz],i)=>{
        const across=[],forward=[];
        for(const [j,[cx,cz]] of samples.entries()){
            const dx=x-cx,dz=z-cz;
            const weight=Math.exp(-(dx*dx+dz*dz)*invVariance/2);
            const cross=-dx*dz*invVariance*weight;
            const damping=i===j?.018:0;
            across.push((1-dx*dx*invVariance)*weight+damping,cross);
            forward.push(cross,(1-dz*dz*invVariance)*weight+damping);
        }
        return [[...across,gx],[...forward,gz-baseGrade]];
    });
    const count=matrix.length;
    for(let k=0;k<count;k++){
        // Damped Gaussian derivative covariance is positive definite.
        const pivot=matrix[k][k];
        for(let i=k+1;i<count;i++){
            const scale=matrix[i][k]/pivot;
            for(let j=k+1;j<=count;j++)matrix[i][j]-=scale*matrix[k][j];
        }
    }
    const coefficients=new Float64Array(count);
    for(let i=count-1;i>=0;i--){
        let remaining=matrix[i][count];
        for(let j=i+1;j<count;j++)remaining-=matrix[i][j]*coefficients[j];
        coefficients[i]=remaining/matrix[i][i];
    }
    return (x,z)=>{
        let height=baseGrade*z;
        for(let i=0;i<samples.length;i++){
            const dx=x-samples[i][0],dz=z-samples[i][1];
            height+=(coefficients[2*i]*dx+coefficients[2*i+1]*dz)*
                Math.exp(-(dx*dx+dz*dz)*invVariance/2);
        }
        return height;
    };
}

// Ridges use half-length and cross-section width in metres. The falloff
// reaches zero smoothly so adjoining terrain can share the same surface.
export function createTerrainRidges(unit,stations){
    const ridges=stations.map(([x,z,angle,length,width,height])=>({
        x,z,c:Math.cos(angle),s:Math.sin(angle),length,width,height
    }));
    return (x,z)=>{
        let height=0;
        for(const ridge of ridges){
            const dx=(x-ridge.x)*unit,dz=(z-ridge.z)*unit;
            const along=(dx*ridge.c+dz*ridge.s)/ridge.length;
            const across=(-dx*ridge.s+dz*ridge.c)/ridge.width;
            const distance=along*along+across*across;
            if(distance<9)height+=ridge.height*Math.exp(-distance/2)*(1-ease((distance-5)/4));
        }
        return height;
    };
}
