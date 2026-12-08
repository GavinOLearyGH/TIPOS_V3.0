export function localTime(ms,zone){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(ms).map(p=>[p.type,p.value]));
 return parts.year+'-'+parts.month+'-'+parts.day+'T'+parts.hour+':'+parts.minute;
}
export function toInstant(value,zone){
 if(!/^\d{4}-\d{2}-\d{2}T\d\d:\d\d$/.test(value))throw Error('Enter a date and time.');
 const guess=Date.parse(value+'Z'),matches=new Set();
 if(!Number.isFinite(guess))throw Error('Invalid date.');
 for(const delta of [-86400000,0,86400000]){
  const sample=guess+delta,offset=Date.parse(localTime(sample,zone)+'Z')-sample;
  const possible=guess-offset;
  if(localTime(possible,zone)===value)matches.add(possible);
 }
 if(matches.size!==1)throw Error('Choose an unambiguous time outside the daylight-saving clock change.');
 return [...matches][0];
}
