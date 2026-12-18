import {test,expect} from '@playwright/test';
import {execFileSync} from 'node:child_process';
const base='f7bf7dbbf27688ab7634d29cc5106000e9519a51',preview='https://gavinolearygh.github.io/TIPOS_V3.0/daily-challenge/';
const baseline=execFileSync('git',['show',base+':daily-challenge/index.html'],{encoding:'utf8'});
const previous='ea75adfc0f8e05de245b28d6913d8fd5287cbdb8';
const beforeRefinement=Object.fromEntries(['daily-challenge/index.html','daily-challenge/daily/tipdaily-home-v1.1.js','daily-challenge/daily/tipdaily-home-v1.1.css'].map(path=>[path,execFileSync('git',['show',previous+':'+path],{encoding:'utf8'})]));
const originalOrder=['.daily-header','#friend-challenge','#today-conditions','#whats-new','.winners-card','#homepage-notice-slot','#home-cta','#install-help','#guide','.challenge-grid','#home-status','.practice-card','#leaderboards','#tgn','.daily-footer','#build-version'];
async function assertOriginalOrder(page){
 const result=await page.evaluate(selectors=>{
   const nodes=selectors.map(selector=>document.querySelector(selector));
   return nodes.every((node,i)=>node&&(!i||Boolean(nodes[i-1].compareDocumentPosition(node)&Node.DOCUMENT_POSITION_FOLLOWING)));
 },originalOrder);
 expect(result,'Original desktop section sequence').toBe(true);
 expect(await page.locator('.challenge-grid>.challenge-card').evaluateAll(nodes=>nodes.map(n=>n.id))).toEqual(['hole-in-one','three-holes','play-nine-card','play-eighteen-card']);
}
async function attach(page,request,legacy=false){
 await page.addInitScript(()=>sessionStorage.setItem('tipdaily-pages-layout:v1','desktop'));
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.origin!=='https://gavinolearygh.github.io'||!url.pathname.startsWith('/TIPOS_V3.0/')){await route.abort();return;}
  const path=url.pathname.slice('/TIPOS_V3.0/'.length);
  if(legacy==='phase2'){
    const key=path==='daily-challenge/'?'daily-challenge/index.html':path;
    if(beforeRefinement[key]){await route.fulfill({status:200,contentType:key.endsWith('.css')?'text/css':key.endsWith('.js')?'application/javascript':'text/html',body:beforeRefinement[key]});return;}
  }
  if(legacy===true&&path==='daily-challenge/'){await route.fulfill({status:200,contentType:'text/html',body:baseline});return;}
  const response=await request.get('http://127.0.0.1:4173/'+path+url.search);await route.fulfill({response});
 });
}
async function ready(page){
 await expect(page.locator('#build-version')).toContainText('0.3.0-8fab16d21f');
 await expect(page.locator('#streak-count')).not.toBeEmpty();
 await expect(page.locator('#conditions-summary')).not.toContainText(/Loading/);
 await expect(page.locator('#tgn')).toBeVisible();
 await expect(page.locator('#whats-new')).toBeVisible();
 await expect(page.locator('#winners-list')).toHaveAttribute('aria-busy','false');
}
const returning=()=>{localStorage.setItem('irish-par-hub-guide','true');localStorage.setItem('irish-par-home-install-dismissed','true');};
async function phone(browser,request,width,height,{first=false}={}){
 const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 const page=await context.newPage();if(!first)await page.addInitScript(returning);
 await attach(page,request);await page.goto(preview);await ready(page);return {context,page};
}
for(const [width,height] of [[320,568],[375,667],[390,844],[430,932],[390,600],[667,375]]){
 test('mobile compact hub '+width+'x'+height,async({browser,request},info)=>{
  const {context,page}=await phone(browser,request,width,height);
  const nav=page.getByRole('navigation',{name:'TIPDaily sections'}),row=page.locator('.tip-app-header__row');
  await expect(nav).toBeVisible();await expect(nav.getByRole('link')).toHaveCount(5);
  expect(await nav.getByRole('link').allTextContents()).toEqual(['Home','Play','Practice','Standings','TGN']);
  await expect(nav.getByRole('link',{name:'Home',exact:true})).toHaveAttribute('aria-current','location');
  expect(Math.abs((await row.boundingBox()).height-64)).toBeLessThanOrEqual(1);
  const bounds=await nav.boundingBox();expect(bounds.x).toBeGreaterThanOrEqual(0);expect(bounds.x+bounds.width).toBeLessThanOrEqual(width+1);expect(bounds.y+bounds.height).toBeGreaterThanOrEqual(height-1);
  const links=await nav.getByRole('link').all();
  for(const link of links){const b=await link.boundingBox();expect(b.width).toBeGreaterThanOrEqual(48);expect(b.height).toBeGreaterThanOrEqual(48);}
  await expect(page.locator('.challenge-card')).toHaveCount(4);
  const cols=await page.locator('.challenge-grid').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length);
  expect(cols).toBe(width===320?1:2);
  for(const key of ['ace','three','nine','eighteen']){await expect(page.locator('#play-'+key)).toBeVisible();await expect(page.locator('#tipdaily-'+key+'-details')).toBeHidden();}
  await assertOriginalOrder(page);
  expect(await page.locator('.winners-card').evaluate(el=>el.getBoundingClientRect().bottom)).toBeLessThanOrEqual(await page.locator('#tipdaily-play').evaluate(el=>el.getBoundingClientRect().top));
  await expect(page.locator('#conditions-title')).toHaveText('Playing Conditions');
  await expect(page.locator('#tipdaily-events')).toBeHidden();
  await page.screenshot({path:info.outputPath('mobile-home.png'),fullPage:true});
  await nav.getByRole('link',{name:'Play',exact:true}).click();await expect(page.locator('#tipdaily-play')).toBeInViewport();
  await context.close();
 });
}
test('navigation, all card detail actions, update, and guidance remain available',async({browser,request},info)=>{
 const {context,page}=await phone(browser,request,390,844);
 const nav=page.getByRole('navigation',{name:'TIPDaily sections'});
 for(const [label,target] of [['Play','#tipdaily-play'],['Standings','#leaderboards-title'],['TGN','#tipsn-title'],['Home','#tipdaily-home'],['Practice','#practice-title']]){
  await nav.getByRole('link',{name:label,exact:true}).click();await expect(page.locator(target)).toBeInViewport();await expect(page.locator(target)).toBeFocused();
  await expect(nav.getByRole('link',{name:label,exact:true})).toHaveAttribute('aria-current','location');
 }
 await expect(page.locator('#tipdaily-events')).toBeHidden();
 await expect(page.locator('#homepage-notice-slot')).toBeHidden();
 await nav.getByRole('link',{name:'Play',exact:true}).click();
 for(const [mode,n] of [['ace',1],['three',3],['nine',9],['eighteen',18]]){
  const button=page.getByRole('button',{name:'Details for Play '+n,exact:true});
  await button.click();await expect(page.locator('#tipdaily-'+mode+'-details')).toBeVisible();
  await expect(page.locator('#tipdaily-'+mode+'-details .rule')).toBeVisible();
  await expect(page.locator('#'+mode+'-setup')).toBeVisible();
  await expect(page.locator('#warmup-'+mode)).toBeVisible();
  await expect(page.locator('#'+mode+'-leader')).toBeVisible();
  await page.getByRole('button',{name:'Hide details for Play '+n,exact:true}).click();
  await expect(page.locator('#tipdaily-'+mode+'-details')).toBeHidden();
 }
 await expect(page.locator('#whats-new')).toBeVisible();
 await page.getByRole('button',{name:'Read update'}).click();await expect(page.locator('#tipdaily-update-details ul')).toBeVisible();
 await page.getByRole('button',{name:'Hide update'}).click();await expect(page.locator('#tipdaily-update-details')).toBeHidden();
 await nav.getByRole('link',{name:'Standings',exact:true}).click();
 await page.locator('#summary-yesterday').click();await expect(page.locator('#summary-yesterday')).toHaveAttribute('aria-pressed','true');
 await page.locator('#jump-standings').click();await expect(page.locator('#leaderboards-title')).toBeFocused();
 await expect(page.locator('#board-yesterday')).toHaveAttribute('aria-pressed','true');
 await page.locator('#tab-nine').click();await expect(page.locator('#tab-nine')).toHaveAttribute('aria-pressed','true');
 await page.locator('#board-yesterday').click();await expect(page.locator('#board-yesterday')).toHaveAttribute('aria-pressed','true');
 await nav.getByRole('link',{name:'TGN',exact:true}).click();
 await page.locator('#tipsn-period button[data-period="7"]').click();await expect(page.locator('#tipsn-period button[data-period="7"]')).toHaveAttribute('aria-pressed','true');
 await nav.getByRole('link',{name:'Practice',exact:true}).click();
 for(const sel of ['#practice-selection','.practice-options a[href="./course/range.html"]','#practice-cross-country'])await expect(page.locator(sel)).toBeVisible();
 await page.locator('#how-play').click();await expect(page.locator('#guide')).toBeVisible();
 await page.locator('#dismiss-guide').click();await expect(page.locator('#guide')).toBeHidden();
 await page.screenshot({path:info.outputPath('practice-and-shortcuts.png'),fullPage:true});
 await context.close();
});
test('published TIPmas fixture remains above challenges; CTA and timed states unchanged',async({browser,request},info)=>{
 const {context,page}=await phone(browser,request,390,844);
 await page.evaluate(()=>{
  const key='tip-homepage-notice-preview:v1',now=Date.now();
  const published={title:'12 Days of TIPmas',label:'',message:'Twelve par 3s. Chase an ace.',button:'View TIPmas',buttonOpen:'Play TIPmas',tipmas:true,theme:'tipmas',url:'events/series.html?series=ser-000000000000000000000000000000002912',start:null,end:null,schedule:{opens:now+86400000,closes:now+86400000*12}};
  localStorage.setItem(key,JSON.stringify({published}));window.dispatchEvent(new StorageEvent('storage',{key}));
 });
 const card=page.locator('#homepage-notice-slot .tipmas-promo');
 await expect(card).toBeVisible();await expect(card).toContainText('Coming Soon');await expect(card.getByRole('link',{name:'View TIPmas'})).toHaveAttribute('href',preview+'events/series.html?series=ser-000000000000000000000000000000002912');
 await assertOriginalOrder(page);
 expect((await page.locator('.winners-card').boundingBox()).y).toBeLessThan((await card.boundingBox()).y);
 expect((await card.boundingBox()).y).toBeLessThan((await page.locator('#tipdaily-play').boundingBox()).y);
 await page.getByRole('navigation',{name:'TIPDaily sections'}).getByRole('link',{name:'Home',exact:true}).click();
 expect(await page.evaluate(()=>window.scrollY)).toBeLessThanOrEqual(1);
 await card.evaluate(el=>window.scrollTo({top:window.scrollY+el.getBoundingClientRect().top-40,behavior:'instant'}));
 await expect(card).toBeInViewport();await expect(page.locator('.tipdaily-section-nav a[aria-current="location"]')).toHaveText('Home');
 // Remove publication and confirm the temporary section disappears without a placeholder.
 await page.screenshot({path:info.outputPath('published-tipmas.png'),fullPage:true});
 await page.evaluate(()=>{const key='tip-homepage-notice-preview:v1',state=JSON.parse(localStorage.getItem(key)),now=Date.now();state.published.schedule.opens=now-1000;localStorage.setItem(key,JSON.stringify(state));window.dispatchEvent(new StorageEvent('storage',{key}));});
 await expect(card).toContainText('Now open');await expect(card.getByRole('link',{name:'Play TIPmas'})).toBeVisible();
 await page.evaluate(()=>{const key='tip-homepage-notice-preview:v1';localStorage.removeItem(key);window.dispatchEvent(new StorageEvent('storage',{key}));});
 await expect(page.locator('#homepage-notice-slot')).toBeHidden();await expect(page.locator('#tipdaily-events')).toBeHidden();
 await page.reload();await ready(page);await expect(page.locator('#tipdaily-events')).toBeHidden();
 await context.close();
});
test('existing saved resume and review states stay prominent without changing data',async({browser,request})=>{
 const {context,page}=await phone(browser,request,390,844);
 await page.evaluate(async()=>{
  const {dayKey,newCompetition}=await import('./course/releases/0.3.0-8fab16d21f/core/competition.mjs');
  const day=dayKey(),build='0.3.0-8fab16d21f';
  const three=newCompetition(day,build,'phase2test-three','three',null,null);
  const nine=newCompetition(day,build,'phase2test-nine','nine',null,null);
  nine.status='completed';nine.results=nine.holes.map(hole=>({hole,strokes:4}));
  localStorage.setItem('irish-par-three:'+day,JSON.stringify(three));localStorage.setItem('irish-par-nine:'+day,JSON.stringify(nine));
 });
 await page.reload();await ready(page);
 await expect(page.locator('#play-three')).toHaveText('Resume Play 3');
 await expect(page.locator('#three-state')).toContainText('Round in progress');
 await expect(page.locator('#play-nine')).toHaveText('Review today’s result');
 await expect(page.locator('#nine-state')).toContainText('Official result');
 await page.getByRole('button',{name:'Details for Play 9'}).click();
 await expect(page.locator('#practice-nine')).toBeVisible();await expect(page.locator('#warmup-nine')).toBeHidden();
 await context.close();
});
for(const [width,height] of [[768,1024],[1363,936]]){
 test('desktop Phase 1 layout preserved '+width+'x'+height,async({browser,request},info)=>{
  const measure=async legacy=>{
   const c=await browser.newContext({viewport:{width,height},serviceWorkers:'block'});
   const p=await c.newPage();await p.addInitScript(returning);await attach(p,request,legacy);await p.goto(preview);await ready(p);
   await expect(p.getByRole('navigation',{name:'TIPDaily sections'})).toHaveCount(0);await assertOriginalOrder(p);
   const out={};for(const sel of ['.daily-home','.daily-header','#streak','#today-conditions','.winners-card','.challenge-grid','.challenge-card','#practice-title','#leaderboards-title','#tipsn-title'])out[sel]=await p.locator(sel).first().boundingBox();
   await p.screenshot({path:info.outputPath(legacy?'desktop-before.png':'desktop-after.png'),fullPage:true});await c.close();return out;
  };
  expect(await measure(false)).toEqual(await measure(true));
 });
}
test('resize returns original desktop DOM and no duplicate controls; 200% text wraps',async({page,request})=>{
 await page.addInitScript(returning);await attach(page,request);await page.setViewportSize({width:390,height:844});await page.goto(preview);await ready(page);
 await expect(page.getByRole('navigation',{name:'TIPDaily sections'})).toBeVisible();
 await page.getByRole('button',{name:'Details for Play 3'}).click();await page.setViewportSize({width:1363,height:936});
 await expect(page.getByRole('navigation',{name:'TIPDaily sections'})).toHaveCount(0);await assertOriginalOrder(page);await expect(page.locator('#conditions-title')).toHaveText('Today’s Playing Conditions');await expect(page.locator('#three-setup')).toBeVisible();await expect(page.locator('#warmup-three')).toBeVisible();
 await expect(page.locator('#homepage-notice-slot')).toBeHidden();expect(await page.locator('#homepage-notice-slot').evaluate(e=>e.parentElement.classList.contains('daily-home'))).toBe(true);
 await page.setViewportSize({width:320,height:568});
 await expect(page.getByRole('navigation',{name:'TIPDaily sections'})).toBeVisible();
 await page.evaluate(()=>document.documentElement.style.fontSize='32px');
 const nav=page.getByRole('navigation',{name:'TIPDaily sections'});const reflow=await nav.evaluate(e=>({client:e.clientWidth,scroll:e.scrollWidth}));
 expect(reflow.scroll).toBeLessThanOrEqual(reflow.client+1);
 expect(await page.locator('.challenge-grid').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length)).toBe(1);
 const ids=await page.locator('[id]').evaluateAll(all=>all.map(e=>e.id));expect(new Set(ids).size).toBe(ids.length);
});

test('approved compact cards and TIPmas card geometry remain identical to Phase 2',async({browser,request},info)=>{
 const measure=async prior=>{
   const c=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
   const p=await c.newPage();await p.addInitScript(returning);
   await p.addInitScript(()=>{
     const now=Date.now(),published={title:'12 Days of TIPmas',label:'',message:'Twelve par 3s. Chase an ace.',button:'View TIPmas',buttonOpen:'Play TIPmas',tipmas:true,theme:'tipmas',url:'events/series.html?series=ser-000000000000000000000000000000002912',start:null,end:null,schedule:{opens:now+86400000,closes:now+86400000*12}};
     localStorage.setItem('tip-homepage-notice-preview:v1',JSON.stringify({published}));
   });
   await attach(p,request,prior?'phase2':false);await p.goto(preview);await ready(p);
   await expect(p.locator('.tipmas-promo')).toBeVisible();
   const shape=await p.evaluate(()=>{
     const shape=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {width:r.width,height:r.height,font:s.fontSize,bg:s.backgroundColor,color:s.color,radius:s.borderRadius}};
     return {cards:[...document.querySelectorAll('.challenge-card')].map(e=>({shape:shape(e),title:e.querySelector('h2').textContent,button:shape(e.querySelector('.primary')),summary:e.querySelector('.personal-status').textContent})),event:shape(document.querySelector('.tipmas-promo')),eventButton:shape(document.querySelector('.tipmas-promo-link')),weather:document.querySelector('#conditions-summary').textContent,source:document.querySelector('#conditions-source').textContent};
   });
   await p.screenshot({path:info.outputPath(prior?'phase2-before.png':'refinement-after.png'),fullPage:true});
   await c.close();return shape;
 };
 expect(await measure(false)).toEqual(await measure(true));
});
test('leader summary and TGN filter contents remain complete, with original order and usable targets',async({browser,request},info)=>{
 const c=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 const p=await c.newPage();await p.addInitScript(returning);await attach(p,request);await p.goto(preview+'?winners=tie&tgn=demo&pinwatch=demo');await ready(p);
 await assertOriginalOrder(p);
 const nav=p.getByRole('navigation',{name:'TIPDaily sections'});
 await nav.getByRole('link',{name:'Standings'}).click();await expect(p.locator('#leaderboards-title')).toBeFocused();
 await expect(p.locator('#winners-list>div')).toHaveCount(4);
 await p.locator('#summary-yesterday').click();await expect(p.locator('#summary-yesterday')).toHaveAttribute('aria-pressed','true');
 await expect(p.locator('#winners-list>div')).toHaveCount(4);
 await p.locator('#jump-standings').click();await expect(p.locator('#board-yesterday')).toHaveAttribute('aria-pressed','true');
 await expect(p.locator('#leaderboards-title')).toBeFocused();
 await nav.getByRole('link',{name:'TGN'}).click();
 const labels=['Shots taken','Ace Attempts','Birdies','Aces','Eagles','Albatrosses'];
 for(const period of ['1','7','0']){
   const button=p.locator('#tipsn-period button[data-period="'+period+'"]');
   await button.click();await expect(button).toHaveAttribute('aria-pressed','true');
   expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(48);
   expect(await p.locator('#tipsn-stats dt').allTextContents()).toEqual(labels);
   await expect(p.locator('#tipsn-stats dd')).toHaveCount(6);
 }
 await expect(p.locator('#pin-watch')).toBeVisible();await expect(p.locator('#tipsn-recent')).toBeVisible();
 await expect(p.locator('#tipsn-feed .tgn-story').first()).toBeVisible();
 await p.screenshot({path:info.outputPath('tgn-full.png'),fullPage:true});
 for(const sel of ['.winners-card','#tipsn-stats','#tipsn-period','.tipdaily-section-nav']){
   const x=await p.locator(sel).evaluate(e=>({client:e.clientWidth,scroll:e.scrollWidth}));expect(x.scroll).toBeLessThanOrEqual(x.client+1);
 }
 // Drain lazy fixture images before test request disposal; block any new network
 // request as the page route is removed, so teardown remains isolated.
 await c.route('**/*',route=>route.abort());await p.unrouteAll({behavior:'wait'});await c.close();
});

test.describe('V1.1 mobile homepage polish',()=>{
 for(const [width,height] of [[320,568],[375,667],[390,844],[430,932],[390,600],[667,375]]){
  test('standings, practice and TGN reflow '+width+'x'+height,async({browser,request},info)=>{
   const c=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
   const p=await c.newPage();await p.addInitScript(returning);await attach(p,request);
   await p.goto(preview+'?winners=sample&tgn=demo&pinwatch=demo');await ready(p);
   await assertOriginalOrder(p);
   const cols=await p.locator('#tipsn-period').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length);
   expect(cols).toBe(3);
   await expect(p.locator('#tgn-numbers-title')).toHaveText('Game Totals');
   await p.locator('#summary-yesterday').click();await p.locator('#jump-standings').click();
   await expect(p.locator('#board-yesterday')).toHaveAttribute('aria-pressed','true');
   for(const [mode,name,header] of [['ace','Alex','Result'],['three','Jordan','tee shot'],['nine','Casey','tee shot'],['eighteen','Casey','tee shot']]){
    await p.locator('#tab-'+mode).click();
    await expect(p.locator('#board-rows tr').first()).toContainText(name);
    await expect(p.locator('#board-head tr')).toContainText(header);
    expect(await p.locator('#board-rows tr').count()).toBeGreaterThan(0);
    for(const label of (mode==='ace'?['Rank']:['Rank','Strokes'])){
     const box=await p.getByRole('columnheader',{name:label,exact:true}).evaluate(e=>{const r=new Range();r.selectNodeContents(e);return {lines:new Set([...r.getClientRects()].map(b=>b.top)).size};});
     expect(box.lines).toBe(1);
    }
    const cells=await p.locator('#board-head th,#board-rows td').evaluateAll(es=>es.map(e=>({scroll:e.scrollWidth,client:e.clientWidth})));
    for(const cell of cells)expect(cell.scroll).toBeLessThanOrEqual(cell.client+1);
   }
   // Layout-only stress case; don't create a new record or change any saved result.
   const longName='APlayerWithAnExtremelyLongUnbrokenName';
   await p.locator('#board-rows tr:first-child td:nth-child(2) span span').first().evaluate((el,name)=>el.textContent=name,longName);
   await expect(p.locator('#board-rows tr:first-child td:nth-child(2)')).toHaveText(longName);
   const nameCell=await p.locator('#board-rows tr:first-child td:nth-child(2)').evaluate(e=>({scroll:e.scrollWidth,client:e.clientWidth}));
   expect(nameCell.scroll).toBeLessThanOrEqual(nameCell.client+1);
   for(const sel of ['#leaderboard-results','.practice-card','#tipsn-period','#tipsn-stats','#pin-watch']){
    const box=await p.locator(sel).evaluate(e=>({client:e.clientWidth,scroll:e.scrollWidth}));expect(box.scroll).toBeLessThanOrEqual(box.client+1);
   }
   for(const sel of ['#board-days button','#leaderboards .board-tabs button','#tipsn-period button','.practice-option']){
    for(const el of await p.locator(sel).all())expect((await el.boundingBox()).height).toBeGreaterThanOrEqual(48);
   }
   await p.locator('[data-pin-demo="near"]').click();await expect(p.locator('#pin-watch-today')).toContainText('Demo Golfer');
   await p.locator('[data-pin-demo="ace"]').click();await expect(p.locator('#pin-watch-today')).toContainText('Ace today');
   await p.locator('[data-pin-demo="reset"]').click();await expect(p.locator('#pin-watch-today')).toContainText('No tee shots posted today yet');
   await p.locator('#tipsn-period [data-period="0"]').click();
   await expect(p.locator('#tipsn-feed .tgn-story').first()).toBeVisible();
   const expandable=p.locator('#tipsn-feed .tgn-story:not(.tgn-event-news) summary').first();
   await expandable.click();await expect(expandable.locator('..')).toHaveAttribute('open','');
   await expandable.click();
   await p.screenshot({path:info.outputPath('homepage-polish.png'),fullPage:true});
   await c.close();
  });
 }
 test('classic notice publication and mobile-only typography; restore desktop attributes',async({page,request},info)=>{
  await page.setViewportSize({width:390,height:844});await page.addInitScript(returning);await attach(page,request);await page.goto(preview);await ready(page);
  await page.evaluate(()=>{
   const key='tip-homepage-notice-preview:v1',published={title:'Springhaven Special Event',label:'Special Event',message:'Published preview event.',button:'View event',tipmas:false,theme:'classic',url:'events/',start:null,end:null,schedule:null};
   localStorage.setItem(key,JSON.stringify({published}));window.dispatchEvent(new StorageEvent('storage',{key}));
  });
  const notice=page.locator('#homepage-notice-slot .notice-classic');
  await expect(notice).toBeVisible();await expect(notice.getByRole('link',{name:'View event'})).toHaveAttribute('href',preview+'events/');
  await page.getByRole('navigation',{name:'TIPDaily sections'}).getByRole('link',{name:'Home',exact:true}).click();
  await notice.evaluate(el=>window.scrollTo({top:window.scrollY+el.getBoundingClientRect().top-40,behavior:'instant'}));await expect(notice).toBeInViewport();
  await expect(page.locator('.tipdaily-section-nav a[aria-current="location"]')).toHaveText('Home');
  expect((await notice.getByRole('link').boundingBox()).height).toBeGreaterThanOrEqual(48);
  await expect(page.getByRole('region',{name:'Leaderboard results'})).toHaveAttribute('tabindex','0');
  await expect(page.locator('#tgn-numbers-title')).toHaveText('Game Totals');
  await page.screenshot({path:info.outputPath('classic-notice.png'),fullPage:true});
  await page.setViewportSize({width:1363,height:936});
  await expect(page.locator('#tgn-numbers-title')).toHaveText('Challenge by the Numbers');
  await expect(page.getByRole('region',{name:'Leaderboard results'})).toHaveCount(0);
  await expect(notice.getByRole('link',{name:'View event'})).toHaveAttribute('href',preview+'events/');
  await assertOriginalOrder(page);
  await page.evaluate(()=>{const key='tip-homepage-notice-preview:v1';localStorage.removeItem(key);window.dispatchEvent(new StorageEvent('storage',{key}));});
  await expect(notice).toHaveCount(0);
 });
});
