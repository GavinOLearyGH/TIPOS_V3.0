import {test,expect} from '@playwright/test';
const root='https://gavinolearygh.github.io/TIPOS_V3.0/daily-challenge/';
const shell=root+'mobile-preview.html';
const nav='nav.tipdaily-section-nav';
async function setup(browser,request,width,height,mobile=false){
 const c=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'});
 const forbidden=[];let closing=false;
 await c.addInitScript(()=>{localStorage.setItem('irish-par-hub-guide','true');localStorage.setItem('irish-par-home-install-dismissed','true');});
 await c.route('**/*',async route=>{
  try{
   const r=route.request(),u=new URL(r.url());
   if(r.method()!=='GET'||u.pathname.includes('/api/')){forbidden.push(r.method()+' '+u.href);return route.abort();}
   if(!['gavinolearygh.github.io','www.theirishpar.com'].includes(u.hostname)||!u.pathname.startsWith('/TIPOS_V3.0/'))return route.abort();
   return await route.fulfill({response:await request.get('http://127.0.0.1:4173/'+u.pathname.slice('/TIPOS_V3.0/'.length)+u.search)});
  }catch(e){if(!closing)throw e;}
 });
 const p=await c.newPage();return {p,forbidden,close:async()=>{closing=true;await c.close();}};
}
async function checkHome(p,frame){
 await expect(frame.locator(nav+' a')).toHaveCount(5);
 expect(await frame.locator(nav+' a').allTextContents()).toEqual(['Home','Play','Practice','Standings','TGN']);
 expect(Math.round((await frame.locator('#tipdaily-home .tip-app-header__row').boundingBox()).height)).toBe(64);
 await expect(frame.locator(nav+' a[aria-current="location"]')).toHaveText('Home');
 await frame.locator(nav).getByRole('link',{name:'Standings',exact:true}).click();
 await expect(frame.locator(nav+' a[aria-current="location"]')).toHaveText('Standings');
 await frame.locator(nav).getByRole('link',{name:'Home',exact:true}).click();
 await expect(frame.locator(nav+' a[aria-current="location"]')).toHaveText('Home');
 expect(await frame.locator('html').evaluate(()=>window.scrollY)).toBeLessThanOrEqual(1);
 await frame.locator('#tip-products-toggle').click();
 await expect(frame.locator('#tip-product-navigation [data-tip-clubhouse]')).toHaveAttribute('href','https://gavinolearygh.github.io/TIPClubhouse/');
 await expect(frame.locator('#tip-product-navigation h3')).toHaveText(['TIPGolf · Play the Course','TIPGames · Play the Game','TIPStudio · Build the Bag','TIPTraining · Build the Player']);
 const items=await frame.locator('#tip-product-navigation .tip-product-nav__link:not([data-tip-clubhouse]) > span:first-child').evaluateAll(els=>els.map(e=>e.firstChild.textContent.trim()));
 expect(items).toEqual(['TIPLinks','TIPDaily Springhaven','TIPWars','TIPDots','TIPPuzzle','TIPStudio','TIPCoach','TIP7','TIP9']);
 await frame.locator('#tip-products-close').click();
}
for(const [w,h] of [[768,1024],[1363,936],[667,375]]){
 test('desktop defaults to centered mobile viewport '+w+'x'+h,async({browser,request})=>{
  const {p,forbidden,close}=await setup(browser,request,w,h);
  try{
   await p.goto(root+'?tgn=demo&pinwatch=demo');
   await expect(p).toHaveURL(/mobile-preview\.html/);
   const frame=p.frameLocator('#tipdaily-preview-frame');
   await checkHome(p,frame);
   const box=await p.locator('#tipdaily-preview-frame').boundingBox();
   expect(box.width).toBe(560);expect(Math.abs(box.x-(w-560)/2)).toBeLessThanOrEqual(1);
   await p.locator('#legacy-preview').click();
   await expect(p).toHaveURL(/layout=desktop/);await expect(p.locator('#tipdaily-preview-frame')).toHaveCount(0);
   await expect(p.locator(nav)).toBeHidden();await expect(p.locator('#tipdaily-home')).toBeHidden();
   await p.goto(root);await expect(p.locator('#tipdaily-preview-frame')).toHaveCount(0);
   await p.goto(root+'?layout=mobile');await expect(p).toHaveURL(/mobile-preview\.html/);
   await expect(p.frameLocator('#tipdaily-preview-frame').locator(nav)).toBeVisible();
   expect(forbidden).toEqual([]);
  }finally{await close();}
 });
}
for(const [w,h] of [[320,568],[375,667],[390,844],[430,932],[390,600]]){
 test('native mobile unchanged '+w+'x'+h,async({browser,request})=>{
  const {p,forbidden,close}=await setup(browser,request,w,h,true);
  try{await p.goto(root+'?tgn=demo');await expect(p.locator('#tipdaily-preview-frame')).toHaveCount(0);await checkHome(p,p);expect(forbidden).toEqual([]);}
  finally{await close();}
 });
}
test('desktop mouse plays a real local-only driving range shot',async({browser,request})=>{
 const {p,forbidden,close}=await setup(browser,request,1363,936);
 try{
  await p.goto(root+'course/releases/0.3.0-8fab16d21f/course/range.html?theme=springhaven');
  await expect(p).toHaveURL(/mobile-preview\.html/);
  const f=p.frameLocator('#tipdaily-preview-frame');
  await expect(f.locator('#ball-ring')).toBeVisible({timeout:55000});
  await expect(f.locator('#range-club')).toBeEnabled();
  await expect(f.locator('#range-render-error')).toBeHidden();
  await expect(f.locator(nav)).toHaveCount(0);
  const ball=await f.locator('#ball-ring').boundingBox(),scene=await f.locator('#scene').boundingBox();
  const x=ball.x+ball.width/2,y=ball.y+ball.height/2,dy=Math.min(80,scene.y+scene.height-y-8);
  expect(dy).toBeGreaterThan(15);
  await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x,y+dy,{steps:12});
  await expect(f.locator('#power-label')).not.toHaveText('0%');await p.mouse.up();
  await expect(f.locator('#last-shot-toggle')).toBeVisible({timeout:85000});await f.locator('#last-shot-toggle').click();
  await expect(f.locator('#shot-summary')).toBeVisible();await expect(f.locator('#range-total')).not.toHaveText('—');
  expect(forbidden).toEqual([]);
 }finally{await close();}
});
test('preview bootstrap does not run on production hostname',async({browser,request})=>{
 const {p,close}=await setup(browser,request,1363,936);
 try{
  // Simulated production hostname: every request is intercepted; no production network access.
  await p.goto(root.replace('gavinolearygh.github.io','www.theirishpar.com')+'?layout=mobile',{waitUntil:'domcontentloaded'});
  await expect(p.locator('#tipdaily-preview-frame')).toHaveCount(0);await expect(p).not.toHaveURL(/mobile-preview\.html/);
 }finally{await close();}
});
test('preview shell rejects external and seasonal targets',async({browser,request})=>{
 const {p,forbidden,close}=await setup(browser,request,1363,936);
 try{
  for(const destination of ['https://www.theirishpar.com/DailyChallenge/',root+'events/tipmas.html',root+'events/series.html?series=ser-000000000000000000000000000000000012']){
   await p.goto(shell+'?page='+encodeURIComponent(destination));
   await expect(p.frameLocator('#tipdaily-preview-frame').locator('#tipdaily-home')).toBeVisible();
  }
  expect(forbidden).toEqual([]);
 }finally{await close();}
});
