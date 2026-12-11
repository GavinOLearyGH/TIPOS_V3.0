import {seriesPage} from './client.mjs?v=49-tipmas-unlock';

export const tipmasDayId=day=>'tipmas-day-'+day;
export function tipmasEventURL(series,day){
 const url=seriesPage(series);
 if(day)url.hash=tipmasDayId(day);
 return url;
}
export function tipmasBoardURL(series,{view='board',day,pin,returnDay}={}){
 const url=seriesPage(series);
 url.searchParams.set('view',view);
 if(day)url.searchParams.set('day',day);
 if(pin)url.searchParams.set('pin',pin);
 if(returnDay)url.searchParams.set('returnDay',returnDay);
 return url;
}
