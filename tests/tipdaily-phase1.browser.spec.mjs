import {test,expect} from '@playwright/test';
import {execFileSync} from 'node:child_process';
const base='359a274a6a14ffd7c30fc5673a676391ec3ce7c6';
const preview='https://gavinolearygh.github.io/TIPOS_V3.0/daily-challenge/';
const baseline=execFileSync('git',['show',base+':daily-challenge/index.html'],{encoding:'utf8'});
// Mock only the preview origin with real repository bytes. No live or external API requests.
async function attach(page,request,legacy=false){
 await page.route('**/*',async route=>{
   const url=new URL(route.request().url());
   if(url.origin!=='https://gavinolearygh.github.io'||!url.pathname.startsWith('/TIPOS_V3.0/')){await route.abort();return;}
   const path=url.pathname.slice('/TIPOS_V3.0/'.length);
   if(legacy&&path==='daily-challenge/'){await route.fulfill({status:200,contentType:'text/html',body:baseline});return;}
   const response=await request.get('http://127.0.0.1:4173/'+path+url.search);
   await route.fulfill({response});
 });
}
async function ready(page){await expect(page.locator('#build-version')).toContainText('0.3.0-8fab16d21f');await expect(page.locator('#streak-count')).not.toBeEmpty();await expect(page.locator('#conditions-summary')).not.toContainText(/Loading/);await expect(page.locator('#tgn')).toBeVisible();await expect(page.locator('#whats-new')).toBeVisible();await expect(page.locator('#winners-list')).toHaveAttribute('aria-busy','false');}
const sizes=[[320,568],[375,667],[390,844],[430,932],[390,600],[667,375]];
for(const [width,height] of sizes){
 test('mobile '+width+'x'+height+' V1.1 header and menu',async({browser,request},testInfo)=>{
   const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
   const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await attach(page,request);await page.goto(preview);await ready(page);
   await expect(page).toHaveTitle('TIPDaily — Daily Challenge | The Irish Par');
   const row=page.locator('.tip-app-header__row'),mark=page.locator('.tip-app-header__mark'),menu=page.getByRole('button',{name:'Explore TIP products'});
   await expect(row).toBeVisible();await expect(page.locator('.daily-header>div:first-child')).toBeHidden();
   const r=await row.boundingBox(),m=await mark.boundingBox(),b=await menu.boundingBox();
   expect(Math.abs(r.height-64)).toBeLessThanOrEqual(1);expect(m.width).toBe(36);expect(m.height).toBe(36);expect(b.width).toBe(48);expect(b.height).toBe(48);
   expect(await row.evaluate(el=>getComputedStyle(el).paddingLeft)).toBe('16px');
   expect(await page.locator('.tip-app-header__name').evaluate(el=>getComputedStyle(el).fontSize)).toBe('20px');
   expect(await page.locator('.tip-app-header__descriptor').evaluate(el=>getComputedStyle(el).fontSize)).toBe('12px');
   expect(await page.locator('.daily-header').evaluate(el=>Math.round(el.getBoundingClientRect().top))).toBe(88);
   await expect(page.locator('#streak')).toBeVisible();
   await expect(page.locator('.challenge-card')).toHaveCount(4);
   for(const id of ['play-ace','play-three','play-nine','play-eighteen','practice-selection','practice-cross-country','leaderboards','summary-today','summary-yesterday'])await expect(page.locator('#'+id)).toBeAttached();
   await page.screenshot({path:testInfo.outputPath('mobile-home.png')});
   await menu.click();
   const nav=page.getByRole('navigation',{name:'TIP products'});
   await expect(nav).toBeVisible();await expect(menu).toHaveAttribute('aria-expanded','true');
   await expect(nav.locator('[aria-current="page"]')).toContainText('TIPDaily');
   await expect(nav.getByRole('link',{name:/TIPCoach/})).toHaveAttribute('href','https://gavinolearygh.github.io/TIPOS_V3.0/');
   const n=await nav.boundingBox();expect(n.x).toBeGreaterThanOrEqual(0);expect(n.x+n.width).toBeLessThanOrEqual(width+1);
   await page.screenshot({path:testInfo.outputPath('mobile-menu.png'),fullPage:true});
   await page.keyboard.press('Escape');await expect(nav).toBeHidden();await expect(menu).toBeFocused();
   await menu.click();await nav.getByRole('button',{name:'Close product navigation'}).click();await expect(menu).toBeFocused();
   // Temporary simulated pending start establishes that discovery doesn't abandon it.
   await page.locator('#play-three').evaluate(el=>el.disabled=true);
   await menu.click();await nav.getByRole('link',{name:/TIPCoach/}).click();await expect(page.locator('#tipdaily-product-status')).toBeVisible();await expect(page).toHaveURL(preview);
   await page.locator('#play-three').evaluate(el=>el.disabled=false);
   await page.keyboard.press('Escape');expect(errors).toEqual([]);
   await context.close();
 });
}
for(const [width,height] of [[768,1024],[1363,936]]){
 test('desktop geometry unchanged '+width+'x'+height,async({browser,request},testInfo)=>{
   const measure=async legacy=>{
     const c=await browser.newContext({viewport:{width,height},serviceWorkers:'block'});
     const p=await c.newPage();await attach(p,request,legacy);await p.goto(preview+'?layout=desktop');await ready(p);
     if(!legacy)await expect(p.locator('.tipdaily-mobile-header')).toBeHidden();
     const out={};
     for(const s of ['.daily-home','.daily-header','.daily-header h1','#streak','#today-conditions','.challenge-grid','.challenge-card'])out[s]=await p.locator(s).first().boundingBox();
     await p.screenshot({path:testInfo.outputPath(legacy?'desktop-before.png':'desktop-after.png')});
     await c.close();return out;
   };
   expect(await measure(false)).toEqual(await measure(true));
 });
}
test('identity assets and enlarged mobile text',async({page,request})=>{
 await attach(page,request);await page.setViewportSize({width:320,height:568});await page.goto(preview);await ready(page);
 const manifest=await (await request.get('http://127.0.0.1:4173/daily-challenge/manifest.webmanifest')).json();
 for(const src of [...manifest.icons.map(i=>i.src),'identity/favicon.ico','identity/favicon-32.png','identity/favicon-48.png','identity/apple-touch-icon.png','identity/master-crest.png']){
   const r=await request.get('http://127.0.0.1:4173/daily-challenge/'+src);expect(r.ok()).toBeTruthy();expect((await r.body()).length).toBeGreaterThan(0);
 }
 await page.evaluate(()=>document.documentElement.style.fontSize='32px');
 await page.getByRole('button',{name:'Explore TIP products'}).click();
 const width=await page.locator('.tip-app-header__row').evaluate(e=>({client:e.clientWidth,scroll:e.scrollWidth}));expect(width.scroll).toBeLessThanOrEqual(width.client+1);
 await expect(page.getByRole('navigation',{name:'TIP products'})).toBeVisible();
});
