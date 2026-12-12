// Future cPanel organizer adapter. Only enrich the existing authenticated list;
// public unlock/reveal routes and all scoring paths continue to use the original service.
export function enrichHostedTipmasAdmin(hostedAdmin,{series,events}){
 const byId=new Map(events.filter(e=>e.seriesId===series.id).map(e=>[e.id,e]));
 return async request=>{
  const response=await hostedAdmin(request);
  if(request.action!=='series-list')return response;
  return {...response,series:response.series.map(group=>group.id!==series.id?group:{
   ...group,activities:group.activities.map(row=>{
    const activity=byId.get(row.id);
    if(!activity)return row;
    return {...row,closes:activity.closes,challenge:activity.challenges[0],maxAttempts:activity.maxAttempts};
   })
  })};
 };
}
