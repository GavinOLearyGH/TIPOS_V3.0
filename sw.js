/* Coach Phase 2A: own app shell only; other TIP paths bypass this worker. */
const CACHE_NAME='tip-coach-phase2a-20261217-v1';
const OLD_CACHE='tip-v3-15-2-welcome-refresh-2';
const SHELL=['./','./index.html','./manifest.json','./coach-phase2a/design.css','./coach-phase2a/coach.css','./coach-phase2a/crest.svg','./coach-phase2a/app.js','./coach-phase2a/state.js','./coach-phase2a/journal.js','./coach-phase2a/import-v2.js','./coach-phase2a/topics.js','./coach-phase2a/register.js'];
const ROOT=new URL('./',self.registration.scope);
const allowed=new Set(SHELL.map(path=>new URL(path,ROOT).pathname));
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE_NAME&&(k===OLD_CACHE||k.startsWith('tip-coach-phase2a-'))).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);
  // Other applications (including course/, core/ and daily-challenge/) are never intercepted.
  if(req.method!=='GET'||url.origin!==ROOT.origin||!allowed.has(url.pathname))return;
  if(req.mode==='navigate'&&(url.pathname===ROOT.pathname||url.pathname===new URL('index.html',ROOT).pathname)){
    event.respondWith(fetch(req).catch(()=>caches.open(CACHE_NAME).then(c=>c.match('./index.html'))));
  }else{
    event.respondWith(caches.open(CACHE_NAME).then(async c=>await c.match(req,{ignoreSearch:true})||fetch(req)));
  }
});
