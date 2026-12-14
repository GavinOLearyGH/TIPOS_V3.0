export function overviewRows(rows,period){
    return period===0?rows:rows.slice(-period);
}
export function overviewChart(rows,period){
    const chunk=period!==0?1:rows.length>90?30:7;
    const bars=[];
    for(let start=0;start<rows.length;start+=chunk){
        const days=rows.slice(start,start+chunk);
        bars.push({date:days[0].date,end:days.at(-1).date,days});
    }
    return bars;
}
