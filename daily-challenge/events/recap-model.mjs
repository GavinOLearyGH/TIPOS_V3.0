// Labels and fields match the hosted TIPmas CSV and existing organizer.
export const tipmasKpis=total=>[
 ['Players','players'],['Tee Shots Hit','teeShots'],['Official Shots','officialShots'],
 ['Total Shots','totalShots'],['Official Aces','officialAces'],['Replay Aces','replayAces'],
 ['Completed All '+total,'completed']
];
export const tipmasColumns=[
 ['Players','players'],['Tee shots hit','teeShots'],['Official shots','officialShots'],
 ['Total shots','totalShots'],['Official aces','officialAces'],['Replay aces','replayAces']
];
export const tipmasShotNote=t=>t.extraShots+' extra shots beyond the official first shots. Total Shots includes '+
 t.practiceStrokes+' practice and '+t.playOutStrokes+' play-out strokes. Penalty strokes aren’t counted.';
export function copyTipmasRecap(name,recap,leaderLabel){
 return [name,...tipmasKpis(recap.activities.length).map(([label,key])=>label+' '+recap.totals[key]),
  tipmasShotNote(recap.totals),
  ...recap.activities.map(a=>'Day '+a.dayNumber+' · '+a.name+' · '+tipmasColumns.map(([label,key])=>label+' '+a[key]).join(' · ')+' · '+leaderLabel(a))
 ].join('\n');
}

// Clock inputs for the three Pages sample states. Eastern midnight is UTC 05:00 through this winter event.
const sampleOpens=Date.UTC(2026,11,25,5),sampleCloses=Date.UTC(2027,0,6,5),dayMs=86400000;
export function sampleTipmasSchedule(group,stage='after'){
 const sampleStage=['before','after','closed'].includes(stage)?stage:'after';
 const now=sampleStage==='before'?sampleOpens-1:sampleStage==='closed'?sampleCloses:sampleOpens+dayMs;
 const statusAt=opens=>now<opens?'upcoming':now>=sampleCloses?'closed':'live';
 return {...group,sampleStage,opens:sampleOpens,closes:sampleCloses,zone:'America/New_York',status:statusAt(sampleOpens),
  activities:group.activities.map(a=>{
   const opens=sampleOpens+(a.dayNumber-1)*dayMs;
   return {...a,opens,closes:sampleCloses,status:statusAt(opens)};
  })
 };
}

// Read-only example for the static Pages organizer. No browser scores enter this report.
export function sampleTipmasReport(group){
 const days=group.sampleStage==='before'?[]:[
  {players:2,teeShots:3,officialShots:2,totalShots:6,officialAces:0,replayAces:1,leaders:[{rank:1,name:'Sample Player A',mm:820.5}]},
  {players:1,teeShots:1,officialShots:1,totalShots:1,officialAces:0,replayAces:0,leaders:[{rank:1,name:'Sample Player A',mm:1405.2}]}
 ];
 const totals=days.length?{players:2,teeShots:4,officialShots:3,totalShots:7,officialAces:0,replayAces:1,completed:0,extraShots:4,practiceStrokes:2,playOutStrokes:1}:
  {players:0,teeShots:0,officialShots:0,totalShots:0,officialAces:0,replayAces:0,completed:0,extraShots:0,practiceStrokes:0,playOutStrokes:0};
 return {status:group.status,activities:group.activities.map(a=>({
  id:a.id,dayNumber:a.dayNumber,name:a.activityName,status:a.status,
  ...(days[a.dayNumber-1]??{players:0,teeShots:0,officialShots:0,totalShots:0,officialAces:0,replayAces:0,leaders:[]})
 })),totals};
}
export function sampleTipmasCsv(r){
 const rows=[['Pages sample only'],['Metric','Count'],...tipmasKpis(r.activities.length).map(([label,key])=>[label,r.totals[key]]),
  ['Practice strokes',r.totals.practiceStrokes],['Play-out strokes',r.totals.playOutStrokes],[],
  ['Day','Activity','Status',...tipmasColumns.map(([label])=>label)],
  ...r.activities.map(a=>[a.dayNumber,a.name,a.status,...tipmasColumns.map(([,key])=>a[key])])];
 return rows.map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n';
}
