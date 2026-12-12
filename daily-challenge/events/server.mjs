import {createServer} from 'node:http';
import {createReadStream,statSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {makeScoring} from './scoring.mjs';
import {localTime} from './time.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg'};
function respond(res,value,status=200){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(value));}
async function payload(req){
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']??''))throw Object.assign(Error('Expected JSON.'),{status:415});
 const chunks=[];let length=0;
 for await(const chunk of req){length+=chunk.length;if(length>12000)throw Object.assign(Error('Request too large.'),{status:413});chunks.push(chunk);}
 const data=JSON.parse(Buffer.concat(chunks));
 if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Expected a JSON object.');
 return data;
}
export function eventServer({scoring,origins=[],serveFiles=false,shared=null}){
 return createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');
  const url=new URL(req.url,'http://localhost');
  const sharedRoot='/daily-challenge/api/custom-events/';
  if(shared&&url.pathname.startsWith(sharedRoot))return shared(req,res,url.pathname.slice(sharedRoot.length));
  if(url.pathname.startsWith('/event-api/')){
   res.setHeader('Vary','Origin');
   const origin=req.headers.origin;
   if(origin){
    const sameLocal=serveFiles&&(origin==='http://'+req.headers.host||origin==='https://'+req.headers.host);
    if(!origins.includes(origin)&&!sameLocal){respond(res,{error:'This origin is not configured for scoring.'},403);return;}
    res.setHeader('Access-Control-Allow-Origin',origin);
   }
   if(req.method==='OPTIONS'){res.writeHead(204,{'Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'GET, POST, OPTIONS'});res.end();return;}
   try{
    if(!scoring){respond(res,{error:'Legacy rehearsal scoring is not enabled.'},404);return;}
    if(url.pathname==='/event-api/health'&&req.method==='GET'){respond(res,{service:'tip-event-preview',status:'ready'});return;}
    if(url.pathname==='/event-api/admin'&&req.method==='POST'){
     if(!scoring.checkAdmin(req.headers.authorization?.replace(/^Bearer /,''))){respond(res,{error:'Organizer key not accepted.'},401);return;}
     const data=await payload(req);respond(res,scoring.admin(data.action,data));return;
    }
    const match=url.pathname.match(/^\/event-api\/events\/(evt-[a-f0-9]{36})\/(board|player|join|start|shot)$/);
    if(match&&req.method===(match[2]==='board'?'GET':'POST')){respond(res,scoring.action(match[1],match[2],req.method==='POST'?await payload(req):{}));return;}
    respond(res,{error:'Unknown event scoring route.'},404);
   }catch(err){
    const status=err.status??(err instanceof SyntaxError?400:500);
    if(status===500)console.error(err);
    respond(res,{error:status===500?'The test scoring service could not complete this request.':err.message},status);
   }
   return;
  }
  // Optional same-origin test server. Do not serve files outside the standalone game tree.
  if(!serveFiles||!['GET','HEAD'].includes(req.method)||!url.pathname.startsWith('/daily-challenge/')){res.writeHead(404).end();return;}
  let pathname;try{pathname=decodeURIComponent(url.pathname);}catch{res.writeHead(400).end();return;}
  const game=resolve(root,'daily-challenge'),path=resolve(root,'.'+pathname+(pathname.endsWith('/')?'index.html':''));
  if(!path.startsWith(game+sep)||!types[extname(path)]||path.endsWith('/server.mjs')||path.endsWith('/scoring.mjs')){res.writeHead(404).end();return;}
  if(path.includes(sep+'events'+sep+'shared'+sep)){res.writeHead(404).end();return;}
  if(shared&&path===resolve(game,'events/config.mjs')){
   res.writeHead(200,{'Content-Type':types['.mjs'],'Cache-Control':'no-store'});
   res.end(req.method==='HEAD'?undefined:"export const scoringOrigin='',pilotEvent='',sharedEvents=true;");
   return;
  }
  try{
   const stat=statSync(path);if(!stat.isFile())throw Error('not a file');
   res.writeHead(200,{'Content-Type':types[extname(path)],'Content-Length':stat.size,'Cache-Control':'no-store'});
   if(req.method==='HEAD')res.end();else createReadStream(path).pipe(res);
  }catch{res.writeHead(404).end();}
 });
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const scoring=makeScoring({adminToken:process.env.EVENT_ADMIN_TOKEN,file:process.env.EVENT_DB??':memory:'});
 if(process.env.EVENT_SEED_NO6==='1'&&!scoring.admin('list',{}).events.length){
  const zone='America/New_York',now=Date.now(),open=localTime(now,zone);
  const day=open.slice(0,10);
  let close=day+'T23:59',start=open;
  if(open>=close){const next=localTime(now+86400000,zone).slice(0,10);start=next+'T00:00';close=next+'T23:59';}
  const hole=scoring.admin('list',{}).holes.find(h=>h.number===6);
  const e=scoring.admin('save',{name:'Springhaven No. 6 · Hole-in-One Challenge',hole:6,
   tee:hole.tees.find(t=>t.id==='forward')?.id??hole.tees[0].id,pin:hole.pins.includes('middle')?'middle':hole.pins[0],zone,openLocal:start,closeLocal:close,
   mph:0,angle:0,speed:1,firmness:'neutral',maxAttempts:''});
  scoring.admin('publish',{id:e.id});console.log('Seed event: '+e.id);
 }
 const server=eventServer({scoring,origins:(process.env.EVENT_ORIGINS??'').split(',').map(s=>s.trim()).filter(Boolean),serveFiles:process.env.EVENT_SERVE_FILES==='1'});
 server.listen(Number(process.env.PORT??8787),process.env.HOST??'127.0.0.1',()=>console.log('Isolated event scoring listening on port '+server.address().port));
}
