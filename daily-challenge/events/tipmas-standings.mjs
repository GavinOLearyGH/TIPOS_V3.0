// Rank official tee shots and personal retries separately. A miss has no
// measured distance. Its Overall score is derived from the day's field.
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
 return {ace:!penalty&&Boolean(shot.ace),mm:penalty?null:shot.mm,outcome:shot.outcome,penalty};
}
export const compareOfficialDay=(a,b)=>Number(Boolean(a.penalty))-Number(Boolean(b.penalty))||
 Number(b.ace)-Number(a.ace)||a.mm-b.mm;
const dayOrder=activity=>activity.event.dayNumber;
const byName=(a,b)=>a.name.localeCompare(b.name);
// The ranked players all have the same denominator, so compare exact totals
// instead of rounded averages.
const compare=(a,b)=>b.aces-a.aces||a.totalMm-b.totalMm||a.misses-b.misses;

export function tipmasStandings(activities,total,viewer,{final=false}={}){
 const days=activities.map(dayOrder),players=new Map(),benchmarks=new Map();
 for(const record of activities){
  const day=dayOrder(record);
  let hadOfficialShot=false,worst=null;
  for(const [id,person] of Object.entries(record.players)){
   if(person.hidden)continue;
   const attempts=Object.values(record.shots[id]??{}).filter(completed);
   if(!attempts.length)continue;
   const player=players.get(id)??{name:person.name,holes:new Map()};
   const current=rankingShots(record,attempts);
   const result=firstShotFormat(record.event)?tournamentResult(current[0]):tournamentResult(personalBestShot(current));
   player.holes.set(day,result);
   players.set(id,player);
   if(!result)continue;
   hadOfficialShot=true;
   if(!result.penalty&&(worst===null||worst<result.mm))worst=result.mm;
  }
  if(hadOfficialShot)benchmarks.set(day,worst);
 }
 const required=final?total:days.length;
 const overall=[],inProgress=[];
 let mine={played:0,scored:0,stillToScore:days};
 for(const [id,{name,holes}] of players){
  let aces=0,misses=0,scored=0,averaged=0,totalMm=0,bestMm=null;
  for(const [day,shot] of holes){
   if(!shot)continue;
   scored++;
   aces+=Number(shot.ace);
   misses+=Number(shot.penalty);
   if(!shot.penalty&&(bestMm===null||shot.mm<bestMm))bestMm=shot.mm;
   const mm=shot.penalty?benchmarks.get(day):shot.mm;
   if(mm!==null){
    totalMm+=mm;
    averaged++;
   }
  }
  const played=holes.size;
  const row={name,played,scored,aces,bestMm,totalMm,averageMm:averaged?totalMm/averaged:null,misses};
  (required>0&&scored===required?overall:inProgress).push(row);
  if(id===viewer)mine={played,scored,stillToScore:days.filter(day=>!holes.get(day))};
 }
 overall.sort((a,b)=>compare(a,b)||byName(a,b));
 let rank=0;
 for(const [i,row] of overall.entries()){
  if(i===0||compare(overall[i-1],row)!==0)rank=i+1;
  row.rank=rank;
 }
 inProgress.sort((a,b)=>b.scored-a.scored||b.played-a.played||byName(a,b));
 return {total,required,final,holesWithoutDistance:[...benchmarks.values()].filter(mm=>mm===null).length,overall,inProgress,mine};
}
