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
