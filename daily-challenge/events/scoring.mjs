import {DatabaseSync} from 'node:sqlite';
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {buildId} from '../core/build-info.mjs';
import {playableHoles} from '../course/catalog.mjs';
import {createConnectedCourse} from '../course/connected-view.mjs';
import {applyCompetitionShot,newEventAceCompetition} from '../core/competition.mjs';
import {localTime,toInstant} from './time.mjs';

const eventBuild=buildId+'-event-v1';
const token=()=>randomBytes(18).toString('hex');
const parse=row=>row&&JSON.parse(row.data);
const clean=(value,max)=>String(value??'').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim().replace(/\s+/g,' ').slice(0,max);
const bad=(message,status=400)=>Object.assign(Error(message),{status});
const key=/^[a-f0-9]{36}$/;
const holes=playableHoles.filter(h=>h.par===3).map(h=>({number:h.number,label:'Springhaven No. '+h.number,tees:h.tees.map(t=>({id:t.id,name:t.name,yards:t.yards})),pins:createConnectedCourse(h.number).pins.map(p=>p.id)}));
const fields=(event)=>({id:event.id,name:event.name,brand:event.brand,logo:event.logo,opens:event.opens,closes:event.closes,zone:event.zone,maxAttempts:event.maxAttempts,published:event.published,closed:event.closed,build:event.build,challenges:event.challenges});
const compare=(a,b)=>Number(b.ace)-Number(a.ace)||a.mm-b.mm;
const csvCell=x=>{const s=String(x??'');return '"'+(/^[=+@\-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"';};
export function makeScoring({file=':memory:',adminToken,clock=Date.now}={}){
 if(typeof adminToken!=='string'||adminToken.length<20)throw Error('EVENT_ADMIN_TOKEN must contain at least 20 characters.');
 const db=new DatabaseSync(file);
 db.exec(`PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS event(id TEXT PRIMARY KEY,data TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS player(event TEXT NOT NULL,id TEXT NOT NULL,name TEXT NOT NULL,hidden INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(event,id));
 CREATE TABLE IF NOT EXISTS shot(event TEXT NOT NULL,player TEXT NOT NULL,id TEXT NOT NULL,stamp INTEGER NOT NULL,data TEXT NOT NULL,PRIMARY KEY(event,player,id));`);
 const query=(sql,...args)=>db.prepare(sql).all(...args);
 const get=(sql,...args)=>db.prepare(sql).get(...args);
 const run=(sql,...args)=>db.prepare(sql).run(...args);
 const save=e=>run('INSERT INTO event VALUES(?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data',e.id,JSON.stringify(e));
 const read=id=>parse(get('SELECT data FROM event WHERE id=?',id));
 const checkAdmin=provided=>{const a=Buffer.from(provided??''),b=Buffer.from(adminToken);return a.length===b.length&&timingSafeEqual(a,b);};
 const status=(e,now)=>!e.published?'draft':e.closed||now>=e.closes?'closed':now<e.opens?'upcoming':'live';
 const publicEvent=e=>({...fields(e),status:status(e,clock()),serverTime:clock()});
 function board(e,all=false){
  const players=query('SELECT id,name,hidden FROM player WHERE event=?',e.id);
  const attempts=query('SELECT player, data FROM shot WHERE event=? ORDER BY stamp, rowid',e.id);
  const count=new Map(),best=new Map();let aces=0;
  for(const row of attempts){const s=parse(row);count.set(row.player,(count.get(row.player)??0)+1);
   if(s.ace)aces++;
   if(s.mm!==null&&(!best.has(row.player)||compare(s,best.get(row.player))<0))best.set(row.player,s);
  }
  const leaders=players.filter(p=>!p.hidden&&best.has(p.id)).map(p=>({name:p.name,mm:best.get(p.id).mm,ace:best.get(p.id).ace,attempts:count.get(p.id)})).sort(compare);
  let rank=0;leaders.forEach((row,i)=>{if(i===0||compare(leaders[i-1],row)!==0)rank=i+1;row.rank=rank;});
  return {leaders,players:count.size,attempts:attempts.length,aces,...(all?{entries:players.map(p=>({id:p.id,name:p.name,hidden:Boolean(p.hidden),attempts:count.get(p.id)??0,best:best.get(p.id)?.mm??null}))}:{})};
 }
 function saveDraft(input,old){
  if(old?.published)throw bad('Published playing conditions are locked.',409);
  const name=clean(input.name,70),brand=clean(input.brand,60),logo=clean(input.logo,320),zone=clean(input.zone,80);
  if(!name)throw bad('Enter an event name.');
  if(logo){let valid=false;try{valid=new URL(logo).protocol==='https:';}catch{}if(!valid)throw bad('Use an HTTPS logo URL.');}
  let opens,closes;
  try{opens=toInstant(input.openLocal,zone);closes=toInstant(input.closeLocal,zone);}catch(err){throw bad(err.message);}
  if(closes<=opens||input.openLocal.slice(0,10)!==input.closeLocal.slice(0,10))throw bad('Choose an opening and later closing time on the same local day.');
  const maxAttempts=input.maxAttempts===''||input.maxAttempts==null?null:Number(input.maxAttempts);
  if(maxAttempts!==null&&(!Number.isInteger(maxAttempts)||maxAttempts<1||maxAttempts>100))throw bad('Enter 1 to 100 attempts or leave it unlimited.');
  const hole=holes.find(h=>h.number===Number(input.hole));
  const mph=Number(input.mph),angle=Number(input.angle),speed=Number(input.speed),firmness=input.firmness;
  if(!hole||!hole.tees.some(t=>t.id===input.tee)||!hole.pins.includes(input.pin)||!Number.isFinite(mph)||mph<0||mph>25||
     !Number.isFinite(angle)||angle<0||angle>=360||![.8,.9,1,1.1,1.24,1.34].includes(speed)||!['soft','neutral','firm'].includes(firmness))throw bad('Invalid hole or playing conditions.');
  const id=old?.id??'evt-'+token(),challengeId=old?.challenges[0].id??'hole-'+token();
  const setup={tee:input.tee,pin:input.pin,mph:String(mph),speed:String(speed),windAngle:String(angle),windSeed:challengeId,
   windModel:'fixed',weather:{eventTurf:firmness,sky:'clear',temperature:62,mph,from:angle,gust:null,recentPrecipMm:firmness==='soft'?12:0}};
  const event={id,name,brand,logo,zone,opens,closes,day:input.openLocal.slice(0,10),maxAttempts,published:false,closed:false,build:eventBuild,
   challenges:[{id:challengeId,hole:hole.number,label:hole.label,setup}]};
  save(event);return publicEvent(event);
 }
 function admin(action,data){
  if(action==='list')return {events:query('SELECT data FROM event ORDER BY rowid DESC').map(row=>publicEvent(parse(row))),holes};
  const old=data.id?read(data.id):null;
  if(data.id&&!old)throw bad('Event not found.',404);
  if(action==='save')return saveDraft(data,old);
  if(!old)throw bad('Event not found.',404);
  if(action==='duplicate'){
   const id='evt-'+token(),challengeId='hole-'+token(),c=old.challenges[0];
   const event={...old,id,name:clean(old.name+' · Copy',70),published:false,closed:false,
    challenges:[{...c,id:challengeId,setup:{...c.setup,windSeed:challengeId}}]};
   save(event);return publicEvent(event);
  }
  if(action==='publish'){
   if(old.published||old.closes<=clock())throw bad('Choose a closing time in the future and publish a draft.',409);
   old.published=true;save(old);return publicEvent(old);
  }
  if(action==='close'){
   if(!old.published)throw bad('Publish this event first.',409);
   old.closed=true;save(old);return publicEvent(old);
  }
  if(action==='entries')return board(old,true);
  if(action==='moderate'){
   const changed=run('UPDATE player SET hidden=? WHERE event=? AND id=?',data.hidden===true?1:0,old.id,data.player);
   if(!changed.changes)throw bad('Player not found.',404);
   return board(old,true);
  }
  if(action==='csv'){
   return {csv:[['Rank','Player','Result','Distance (ft)','Attempts'],...board(old).leaders.map(r=>[r.rank,r.name,r.ace?'Ace':'In play',(r.mm/304.8).toFixed(1),r.attempts])].map(r=>r.map(csvCell).join(',')).join('\r\n')};
  }
  if(action==='preview')return {session:sessionFor(old,key.test(data.attempt)?data.attempt:token()),event:publicEvent(old)};
  throw bad('Unknown organizer action.',404);
 }
 function sessionFor(event,id){
  if(event.build!==eventBuild)throw bad('This event requires its original replay build.',409);
  const challenge=event.challenges[0];
  return newEventAceCompetition({day:event.day,build:event.build,id,hole:challenge.hole,setup:challenge.setup});
 }
 function playerSummary(e,id){
  const results=query('SELECT data FROM shot WHERE event=? AND player=? ORDER BY rowid',e.id,id).map(parse);
  const best=results.reduce((a,b)=>b.mm!==null&&(a===null||compare(b,a)<0)?b:a,null);
  return {attempts:results.length,remaining:e.maxAttempts===null?null:Math.max(0,e.maxAttempts-results.length),best,last:results.at(-1)??null};
 }
 function action(e,op,data){
  if(op==='board')return {...publicEvent(e),...board(e)};
  if(!key.test(data.player))throw bad('Open the event link and join first.');
  const player=get('SELECT name FROM player WHERE event=? AND id=?',e.id,data.player);
  if(op==='player')return {...playerSummary(e,data.player),name:player?.name??null};
  if(['start','shot'].includes(op)&&key.test(data.attempt)&&player){
   const found=parse(get('SELECT data FROM shot WHERE event=? AND player=? AND id=?',e.id,data.player,data.attempt));
   if(found)return {...playerSummary(e,data.player),result:found,name:player.name,...(op==='start'?{session:found.session,event:publicEvent(e)}:{})};
  }
  if(status(e,clock())!=='live')throw bad('This event is not open for ranked play.',409);
  if(op==='join'){
   const name=clean(data.name,28);if(!name)throw bad('Enter a display name.');
   run('INSERT OR IGNORE INTO player(event,id,name) VALUES(?,?,?)',e.id,data.player,name);
   return {...playerSummary(e,data.player),name:get('SELECT name FROM player WHERE event=? AND id=?',e.id,data.player).name};
  }
  if(!player||!key.test(data.attempt))throw bad('Join the event before taking a shot.');
  const progress=playerSummary(e,data.player);
  if(progress.remaining===0)throw bad('All ranked attempts have been used.',409);
  if(op==='start')return {event:publicEvent(e),session:sessionFor(e,data.attempt),...progress,name:player.name};
  if(op==='shot'){
   const shot=data.shot??{},input={hole:shot.hole,club:shot.club,power:shot.power,heading:shot.heading,position:shot.position,releaseTick:shot.releaseTick,shotType:shot.shotType??''};
   let session;try{session=applyCompetitionShot(sessionFor(e,data.attempt),input);}catch(err){throw bad(err.message);}
   const result={attempt:data.attempt,ace:session.ace,outcome:session.outcome,mm:session.mm,last:session.state.history.at(-1),session};
   run('INSERT INTO shot VALUES(?,?,?,?,?)',e.id,data.player,data.attempt,clock(),JSON.stringify(result));
   return {...playerSummary(e,data.player),result,name:player.name};
  }
  throw bad('Unknown event action.',404);
 }
 return {close:()=>db.close(),checkAdmin,admin,localTime,action(id,op,data={}){
  const e=read(id);if(!e?.published)throw bad('Event not found.',404);
  return action(e,op,data);
 }};
}
