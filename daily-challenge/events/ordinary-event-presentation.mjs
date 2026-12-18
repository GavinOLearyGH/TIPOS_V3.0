// Presentation classification only; never use for scheduling, scoring or access.
const seasonalSeries = new Set(['12','1712','2612','2712','2912'].map(n=>'ser-'+n.padStart(36,'0')));
const seasonalText = value => typeof value==='string' && /tipmas/i.test(value);
export function ordinaryEventPresentation(item){
    if(!item || item.pilot || item.tipmas || item.theme==='tipmas' || item.link?.site==='tipmas')return false;
    if([item.id,item.seriesId,item.link?.series].some(id=>seasonalSeries.has(id)))return false;
    return ![item.name,item.publicTitle,item.title,item.event,item.context,item.seriesName,item.cover,item.seriesCover,item.brand,item.url].some(seasonalText);
}
export function ordinaryEventNotice(notice,base){
    if(!ordinaryEventPresentation(notice)||notice.theme!=='classic'||!notice.url)return false;
    try{
        const url=new URL(notice.url,base);
        return /\/events\/(?:index\.html|series\.html)?$/.test(url.pathname)&&
            !seasonalSeries.has(url.searchParams.get('series'))&&
            Boolean(url.searchParams.get('event')||url.searchParams.get('series'));
    }catch{return false;}
}
