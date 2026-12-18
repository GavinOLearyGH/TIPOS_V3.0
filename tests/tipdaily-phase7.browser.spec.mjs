import {test,expect} from '@playwright/test';
const root='https://gavinolearygh.github.io/TIPOS_V3.0/daily-challenge/';
const layouts=[[320,568],[375,667],[390,844],[430,932],[390,600],[667,375]];
const targets=[['Home','#tipdaily-home'],['Play','#tipdaily-play'],['Practice','#practice-title'],['Standings','#leaderboards-title'],['TGN','#tipsn-title']];
const assertOrd=async p=>expect(await p.locator('nav.tipdaily-section-nav a').allTextContents()).toEqual(targets.map(([name])=>name));
async function open(browser,request,width,height,desktop=false){
 const c=await browser.newContext({viewport:{width,height},isMobile:!desktop,hasTouch:!desktop,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'});
 await c.addInitScript(()=>sessionStorage.setItem('tipdaily-pages-layout:v1','desktop'));
 const blocked=[],errors=[];let closing=false;
 await c.route('**/*',async route=>{
  try{
   const req=route.request(),u=new URL(req.url());
   if(req.method()!=='GET'){blocked.push(req.method()+' '+u.href);return route.abort();}
   if(u.origin!==new URL(root).origin||!u.pathname.startsWith('/TIPOS_V3.0/'))return route.abort();
   if(u.pathname.includes('/api/')){blocked.push(u.href);return route.abort();}
   return await route.fulfill({response:await request.get('http://127.0.0.1:4173/'+u.pathname.slice('/TIPOS_V3.0/'.length)+u.search)});
  }catch(e){if(!closing)throw e;}
 });
 await c.addInitScript(()=>{localStorage.setItem('irish-par-hub-guide','true');localStorage.setItem('irish-par-home-install-dismissed','true');});
 const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));return {p,blocked,errors,close:async()=>{closing=true;await c.close();}};
}
const selected=p=>p.locator('nav.tipdaily-section-nav a[aria-current="location"]');
async function jump(p,selector,top){
 await p.locator(selector).evaluate((el,top)=>window.scrollTo({top:window.scrollY+el.getBoundingClientRect().top-top,behavior:'instant'}),top);
 await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
}
for(const [width,height] of layouts){
 test('ordered stable section navigation '+width+'x'+height,async({browser,request},info)=>{
  const {p,blocked,errors,close}=await open(browser,request,width,height);
  try{
   await p.goto(root+'?tgn=demo&pinwatch=demo');await expect(p.locator('#tipsn-stats dd')).toHaveCount(6);
   await assertOrd(p);await expect(selected(p)).toHaveText('Home');
   await expect(p.locator('#tipdaily-events')).toBeHidden();
   await expect(p.locator('#today-conditions')).toBeVisible();await expect(p.locator('.winners-card')).toBeVisible();
   const before=await p.locator('.challenge-grid>.challenge-card').evaluateAll(els=>els.map(el=>el.id));
   expect(before).toEqual(['hole-in-one','three-holes','play-nine-card','play-eighteen-card']);
   // Every permanent destination, including Home, navigates and focuses correctly.
   for(const [name,selector] of targets){
    await p.locator('nav.tipdaily-section-nav').getByRole('link',{name,exact:true}).click();
    await expect(p.locator(selector)).toBeFocused();await expect(selected(p)).toHaveText(name);
    await expect(p.locator(selector)).toBeInViewport();
   }
   // Return all the way up from the deepest destination, without changing filters or opening notices.
   await p.locator('nav.tipdaily-section-nav').getByRole('link',{name:'Home',exact:true}).click();
   await expect(p.locator('#tipdaily-home')).toBeFocused();await expect(selected(p)).toHaveText('Home');
   expect(await p.evaluate(()=>window.scrollY)).toBeLessThanOrEqual(1);
   for(const selector of ['#today-conditions','#whats-new','.winners-card']){
    if(await p.locator(selector).isVisible()){await jump(p,selector,40);await expect(selected(p)).toHaveText('Home');}
   }
   // Scroll through permanent destinations; the leader summary is not a second Standings anchor.
   await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));await expect(selected(p)).toHaveText('Home');
   for(const [name,selector] of targets){await jump(p,selector,40);await expect(selected(p)).toHaveText(name);}
   for(const [name,selector] of [...targets].reverse()){await jump(p,selector,40);await expect(selected(p)).toHaveText(name);}
   await jump(p,'#practice-title',130);await expect(selected(p)).toHaveText('Play');
   await jump(p,'#practice-title',100);await expect(selected(p)).toHaveText('Play');
   await jump(p,'#practice-title',70);await expect(selected(p)).toHaveText('Practice');
   await jump(p,'#practice-title',101);await expect(selected(p)).toHaveText('Practice');
   await jump(p,'#practice-title',130);await expect(selected(p)).toHaveText('Play');
   await p.locator('#summary-yesterday').click();await p.locator('#jump-standings').click();
   await expect(p.locator('#leaderboards-title')).toBeFocused();await expect(selected(p)).toHaveText('Standings');await expect(p.locator('#board-yesterday')).toHaveAttribute('aria-pressed','true');
   await expect(p.locator('nav.tipdaily-section-nav a')).toHaveCount(5);
   await p.locator('nav.tipdaily-section-nav').getByRole('link',{name:'Home',exact:true}).click();
   await expect(selected(p)).toHaveText('Home');expect(await p.evaluate(()=>window.scrollY)).toBeLessThanOrEqual(1);
   await expect(p.locator('#summary-yesterday')).toHaveAttribute('aria-pressed','true');
   await expect(p.locator('#board-yesterday')).toHaveAttribute('aria-pressed','true');
   expect(await p.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
   await p.screenshot({path:info.outputPath('ordered-nav.png')});expect(blocked).toEqual([]);expect(errors).toEqual([]);
  }finally{await close();}
 });
}
for(const [width,height] of [[768,1024],[1363,936]]){
 test('protected administration and Hole Catalog '+width+'x'+height,async({browser,request},info)=>{
  const {p,blocked,errors,close}=await open(browser,request,width,height,true);
  try{
   await p.goto(root+'admin/');await expect(p.locator('h1')).toContainText('Daily Challenge Admin');
   await p.locator('a[data-view="hole-catalog"]').click();
   await expect(p.locator('#view-hole-catalog')).toBeVisible();await expect(p.locator('#hole-catalog-count')).not.toBeEmpty();
   await expect(p.locator('#hole-catalog-rows li').first()).toBeVisible();
   await p.screenshot({path:info.outputPath('hole-catalog.png')});
   await p.locator('a[data-view="results-recap"]').click();await expect(p.locator('#view-results-recap')).toBeVisible();
   await expect(p.locator('#recap-scope')).toBeVisible();
   await p.goto(root+'?tgn=demo');await expect(p.locator('#tgn')).toBeVisible();await expect(p.locator('.tipdaily-section-nav')).toHaveCount(0);await expect(p.locator('.tipdaily-mobile-header')).toBeHidden();
   expect(blocked).toEqual([]);expect(errors).toEqual([]);
  }finally{await close();}
 });
}
