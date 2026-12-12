// Mount under <game root>/api/custom-events/. Do not register it on the TIPmas or Daily routes.
export function sharedEventHTTP(service,{origin,authorize}={}){
 const respond=(res,status,body)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(body));};
 async function payload(req){
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']??''))throw Object.assign(Error('Expected JSON.'),{status:415});
  let size=0;const chunks=[];
  for await(const chunk of req){size+=chunk.length;if(size>16000)throw Object.assign(Error('Request too large.'),{status:413});chunks.push(chunk);}
  const body=JSON.parse(Buffer.concat(chunks));
  if(!body||typeof body!=='object'||Array.isArray(body))throw Object.assign(Error('Expected a JSON object.'),{status:400});
  return body;
 }
 return async(req,res,route)=>{
  try{
   const allowedOrigin=origin??'http://'+req.headers.host;
   if(req.headers.origin&&req.headers.origin!==allowedOrigin||req.method==='POST'&&req.headers.origin!==allowedOrigin)
    return respond(res,403,{error:'Open the event on this site.'});
   if(route==='admin'&&req.method==='POST'){
    if(!await (authorize?authorize(req):service.checkAdmin(req.headers.authorization?.replace(/^Bearer /,''))))return respond(res,401,{error:'Organizer key not accepted.'});
    const body=await payload(req);return respond(res,200,await service.admin(body.action,body));
   }
   if(route==='series'&&req.method==='POST')return respond(res,200,await service.action('series-view',await payload(req)));
   const match=route.match(/^events\/(evt-[a-f0-9]{36})\/(board|player|join|start|shot)$/);
   if(match&&req.method===(match[2]==='board'?'GET':'POST')){
    const data=req.method==='GET'?{}:await payload(req);
    return respond(res,200,await service.action(match[2],{...data,id:match[1]}));
   }
   respond(res,404,{error:'Unknown shared event route.'});
  }catch(err){
   const status=err.status??(err instanceof SyntaxError?400:500);
   if(status===500)console.error('Shared event request failed',err.code??err.name);
   respond(res,status,{error:status===500?'Shared event scoring is temporarily unavailable.':err.message});
  }
 };
}
