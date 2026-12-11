// Tournament scoring and personal retries are separate projections of the
// same accepted attempts. The penalty exceeds all 12 playable course bounds.
export const tipmasMissFeet=1500;
export const tipmasMissMm=Math.round(tipmasMissFeet*304.8);
export const firstShotFormat=event=>event.scoringFormat==='first-shot';
const completed=shot=>shot.session?.status==='completed';
// Only a placement explicitly retired by a rehearsal is partitioned.
export function rankingShots(record,attempts,pin){
 const challenge=record.event.challenges?.[0];
 return challenge?.archivedPin?attempts.filter(s=>s.session?.setup?.pin===(pin??challenge.setup.pin)):attempts;
}
const ranked=shot=>shot.outcome==='in-play'&&Number.isFinite(shot.mm)&&shot.mm>=0;
export function personalBestShot(shots){
 return shots.reduce((best,s)=>completed(s)&&ranked(s)&&(!best||s.mm<best.mm||(s.mm===best.mm&&s.ace&&!best.ace))?s:best,null);
}
export function tournamentResult(shot){
 if(!shot)return null;
 const penalty=!ranked(shot);
 return {ace:!penalty&&Boolean(shot.ace),mm:penalty?tipmasMissMm:shot.mm,outcome:shot.outcome,penalty};
}
const dayOrder=activity=>activity.event.dayNumber;
const byName=(a,b)=>a.name.localeCompare(b.name);
const compare=(a,b)=>a.totalMm-b.totalMm||b.aces-a.aces;

export function tipmasStandings(activities,total,viewer){
 const days=activities.map(dayOrder),players=new Map();
 for(const record of activities){
  const day=dayOrder(record);
  for(const [id,person] of Object.entries(record.players)){
   if(person.hidden)continue;
   const attempts=Object.values(record.shots[id]??{}).filter(completed);
   if(!attempts.length)continue;
   const player=players.get(id)??{name:person.name,holes:new Map()};
   const current=rankingShots(record,attempts);
   const first=firstShotFormat(record.event)?tournamentResult(current[0]):null;
   const pb=personalBestShot(current);
   const valid=firstShotFormat(record.event)?[]:current.filter(ranked);
   const ace=first?.ace??valid.some(attempt=>attempt.ace);
   const best=first?.mm??(ace?0:valid.reduce((mm,attempt)=>Math.min(mm,attempt.mm),Infinity));
   player.holes.set(day,{ace,best:Number.isFinite(best)?best:null,penalty:first?.penalty??false,pb});
   players.set(id,player);
  }
 }
 const overall=[],inProgress=[];
 let mine={played:0,scored:0,stillToScore:days};
 for(const [id,{name,holes}] of players){
  const results=[...holes.values()],scores=results.filter(h=>h.best!==null);
  const played=holes.size,scored=scores.length,aces=scores.reduce((n,h)=>n+Number(h.ace),0);
  const totalMm=scores.reduce((n,h)=>n+h.best,0);
  const shots=scores.filter(h=>!h.penalty),misses=scored-shots.length;
  const bestMm=shots.length?Math.min(...shots.map(h=>h.best)):null;
  const personalBests=results.flatMap(h=>h.pb?[h.pb]:[]);
  const personalBestMm=personalBests.length?Math.min(...personalBests.map(p=>p.mm)):null;
  const personalBestAce=personalBests.some(p=>p.ace);
  const row={name,played,scored,aces,bestMm,totalMm,averageMm:scored?totalMm/scored:null,misses,personalBestMm,personalBestAce};
  (scored===total?overall:inProgress).push(row);
  if(id===viewer)mine={played,scored,stillToScore:days.filter(day=>holes.get(day)?.best==null)};
 }
 overall.sort((a,b)=>compare(a,b)||byName(a,b));
 let rank=0;
 for(const [i,row] of overall.entries()){
  if(i===0||compare(overall[i-1],row)!==0)rank=i+1;
  row.rank=rank;
 }
 inProgress.sort((a,b)=>b.scored-a.scored||b.played-a.played||byName(a,b));
 return {total,overall,inProgress,mine};
}
