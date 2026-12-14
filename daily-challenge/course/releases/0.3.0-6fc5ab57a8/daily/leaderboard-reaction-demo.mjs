// Explicit Pages demo. These sample results never enter the real boards or Pin Watch.
export function demoBoard(kind,date,historical){
    const modes={
        ace:[{mm:457,ace:false},{mm:899,ace:false},{mm:1600,ace:false}],
        three:[{total:9,tieMM:1800,tieValid:true},{total:11,tieMM:2950,tieValid:true},{total:12,tieMM:4100,tieValid:true}],
        nine:[{total:29,tieMM:2100,tieValid:true},{total:33,tieMM:4100,tieValid:true},{total:35,tieMM:3750,tieValid:true}],
        eighteen:[{total:62,tieMM:2500,tieValid:true},{total:68,tieMM:3100,tieValid:true},{total:72,tieMM:5990,tieValid:true}]
    };
    const names=historical?['Casey','Avery','Rory']:['Morgan','Jamie','Taylor'];
    const seeds=[{cap:2,fire:1},{target:1},{banter:1}];
    const leaders=modes[kind].map((result,i)=>({...result,...(historical?kind==='ace'?{mm:result.mm+148}:{total:result.total+1}:{}),
        name:names[i],device:i===1?'computer':'mobile',reactionId:'demo-'+i,reactionCount:seeds[i]}));
    return {day:date,total:leaders.length,leaders,counts:[0,2,1,0,0],
        distribution:leaders.map(({total})=>({total,count:1}))};
}
