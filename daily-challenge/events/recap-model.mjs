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
