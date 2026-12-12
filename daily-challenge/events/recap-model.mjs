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

// Read-only example for the static Pages organizer. No browser scores enter this report.
export function sampleTipmasReport(group){
 const days=[
  {players:2,teeShots:3,officialShots:2,totalShots:6,officialAces:0,replayAces:1,leaders:[{rank:1,name:'Sample Player A',mm:820.5}]},
  {players:1,teeShots:1,officialShots:1,totalShots:1,officialAces:0,replayAces:0,leaders:[{rank:1,name:'Sample Player A',mm:1405.2}]}
 ];
 return {status:'live',activities:group.activities.map(a=>({
  id:a.id,dayNumber:a.dayNumber,name:a.activityName,status:a.dayNumber<=2?'live':'upcoming',
  ...(days[a.dayNumber-1]??{players:0,teeShots:0,officialShots:0,totalShots:0,officialAces:0,replayAces:0,leaders:[]})
 })),totals:{players:2,teeShots:4,officialShots:3,totalShots:7,officialAces:0,replayAces:1,completed:0,
  extraShots:4,practiceStrokes:2,playOutStrokes:1}};
}
export function sampleTipmasCsv(r){
 const rows=[['Pages sample only'],['Metric','Count'],...tipmasKpis(r.activities.length).map(([label,key])=>[label,r.totals[key]]),
  ['Practice strokes',r.totals.practiceStrokes],['Play-out strokes',r.totals.playOutStrokes],[],
  ['Day','Activity','Status',...tipmasColumns.map(([label])=>label)],
  ...r.activities.map(a=>[a.dayNumber,a.name,a.status,...tipmasColumns.map(([,key])=>a[key])])];
 return rows.map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n';
}
