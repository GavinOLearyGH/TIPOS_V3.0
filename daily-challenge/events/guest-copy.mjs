export const singleTitle='Springhaven Hole-in-One Challenge';
export const multiTitle='Springhaven Multi-Hole Challenge';
export const exampleSeriesTitle='TIPmas Two-Hole Challenge';
export const virtualIntro='Play a virtual Springhaven par 3 right on your phone.';
export function guestTitle(event){
 return event.publicTitle||(event.seriesId?'Day '+event.dayNumber+' · '+event.challenges[0].label:singleTitle);
}
export function attemptsCopy(limit,{each=false}={}){
 const end=each?' per hole':'';
 return limit==null?'Take as many shots as you like'+end:
  limit===1?'Take one shot'+end:'Take up to '+limit+' shots'+end;
}
export function eventTime(ms,zone){
 return new Intl.DateTimeFormat('en-US',{timeZone:zone,month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(ms);
}
