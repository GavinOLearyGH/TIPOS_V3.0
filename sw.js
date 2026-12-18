/* Coach Phase 3D.3: own app shell only; other TIP paths bypass this worker. */
const CACHE_NAME='tip-coach-phase3d3-preview-1-design-v1.1.0-tipcore-0.1.3-menu-1.1.0';
const OLD_CACHE='tip-v3-15-2-welcome-refresh-2';
const SHELL=['./','./index.html','./manifest.json','./coach-phase2a/design.css','./coach-phase2a/coach.css','./coach-phase2a/crest.svg','./coach-phase2a/app.js','./coach-phase2a/state.js','./coach-phase2a/journal.js','./coach-phase2a/import-v2.js','./coach-phase2a/topics.js','./coach-phase2a/register.js','./coach-phase2a/tip-shell-v1.1.css','./coach-phase2a/product-nav.js','./coach-phase2a/identity/favicon.ico','./coach-phase2a/identity/favicon-32.png','./coach-phase2a/identity/favicon-48.png','./coach-phase2a/identity/apple-touch-icon.png','./coach-phase2a/identity/icon-192.png','./coach-phase2a/identity/icon-512.png','./coach-phase2a/identity/icon-maskable-512.png','./coach-phase2a/drills.js','./coach-phase2a/drill-view.js','./coach-phase2a/ask-guidance.js','./coach-phase2a/developed-drills.js','./coach-phase2a/pilot-drills.js','./coach-phase2a/swing-originals.js','./coach-phase2a/swing-families-01-04.js','./coach-phase2a/swing-families-05-08.js','./coach-phase2a/swing-families-09-12.js','./coach-phase2a/swing-search-metadata.js','./coach-phase2a/skill-originals.js','./coach-phase2a/skill-families-01-03.js','./coach-phase2a/skill-families-04-06.js','./coach-phase2a/skill-families-07-09.js','./coach-phase2a/skill-families-10-12.js','./coach-phase2a/skill-families-13-15.js','./coach-phase2a/skill-families-16-18.js','./coach-phase2a/skill-search-metadata.js','./coach-phase2a/stretch-originals.js','./coach-phase2a/stretch-tip7-movements.js','./coach-phase2a/stretch-families-01-03.js','./coach-phase2a/stretch-families-04-07.js','./coach-phase2a/stretch-search-metadata.js','./js/coach/library.js','./js/coach/legacy-library-data.js','./js/coach/library-search-signals.js','./js/tip7/tip7-data.js'];
SHELL.push(...["./tipcore-panel-phase5.mjs","./tipcore-entry-phase5.mjs","./vendor/tipcore-0.1.3/design/tokens.css","./vendor/tipcore-0.1.3/registry/registry.mjs","./vendor/tipcore-0.1.3/registry/products.json","./vendor/tipcore-0.1.3/components/product-menu/product-menu.mjs","./vendor/tipcore-0.1.3/registry/products.generated.mjs","./vendor/tipcore-0.1.3/assets/identity/provenance.json","./vendor/tipcore-0.1.3/components/app-header/tip-shell-v1.1.css","./vendor/tipcore-0.1.3/components/product-menu/menu.css"]);
SHELL.push("./vendor/tipcore-0.1.3/registry/preview-routing.mjs");
const ROOT=new URL('./',self.registration.scope);
const allowed=new Set(SHELL.map(path=>new URL(path,ROOT).pathname));
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE_NAME&&(k===OLD_CACHE||k.startsWith('tip-coach-phase2a-')||k.startsWith('tip-coach-phase2b-')||k.startsWith('tip-coach-phase2c-')||k.startsWith('tip-coach-phase3b-')||k.startsWith('tip-coach-phase3c-')||k.startsWith('tip-coach-phase3d1-')||k.startsWith('tip-coach-phase3d2-')||k.startsWith('tip-coach-phase3d3-'))).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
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
