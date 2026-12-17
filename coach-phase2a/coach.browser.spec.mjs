import {test,expect} from '@playwright/test';
const url='/#/home';
const seed={version:'3.0',journal:[{id:'historical',type:'tip7',source:'tip7',title:'Legacy circuit',createdAt:'2026-01-01T00:00:00.000Z',activity:{durationSeconds:480},reflection:{text:'Original movement'},custom:{preserve:true}},{id:'note1',type:'note',source:'manual',title:'Previous note',createdAt:'2026-01-02T00:00:00.000Z',reflection:{text:'Prior reflection'}}],tip7:{completed:[1]},tip9:{practices:{practice:9}},unknown:{important:true}};
test('mobile routes, no page overflow, curated content and navigation',async({page})=>{
 for(const width of [320,375,390,430,768,1280]){
  await page.setViewportSize({width,height:844});
  await page.goto(url);
  await expect(page.getByRole('heading',{name:'Understand your game. Find your next step.'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 }
 await page.getByRole('link',{name:'Browse questions'}).click();
 await page.getByRole('link',{name:/Why do my irons feel different/}).click();
 await expect(page.getByRole('heading',{name:'Your next step'})).toBeVisible();
 await expect(page.getByRole('link',{name:/Explore TIP9/})).toHaveAttribute('href','https://gavinolearygh.github.io/TIP9_v0.1/');
 await page.getByRole('navigation').getByRole('link',{name:'Home'}).click();
 await page.getByRole('link',{name:'Explore topics'}).click();
 await page.getByRole('link',{name:/Mobility & preparation/}).click();
 await expect(page.getByRole('link',{name:/Explore TIP7/})).toBeVisible();
});
test('historical data preserved, reflection save/edit/reload/delete',async({page})=>{
 await page.goto(url);
 await page.evaluate(seed=>{localStorage.setItem('TIP_V3_STATE',JSON.stringify(seed));localStorage.setItem('tip7_v02','untouched')},seed);
 await page.reload();
 await page.getByRole('navigation').getByRole('link',{name:'My Golf'}).click();
 await expect(page.getByRole('heading',{name:'Legacy circuit',exact:true})).toBeVisible();
 await expect(page.getByText('Previous note')).toBeVisible();
 await page.getByRole('link',{name:'Add a reflection'}).click();
 await page.getByRole('textbox',{name:/What would you like Coach/}).fill('A purposeful practice');
 await page.getByRole('button',{name:'Save to My Golf'}).click();
 await expect(page.getByText('A purposeful practice')).toBeVisible();
 await page.reload();
 await expect(page.getByText('A purposeful practice')).toBeVisible();
 const row=page.locator('article').filter({hasText:'A purposeful practice'});
 await row.getByRole('button',{name:'Edit'}).click();
 await page.getByRole('dialog').getByRole('textbox',{name:'Reflection',exact:true}).fill('Updated practice reflection');
 await page.getByRole('button',{name:'Save changes'}).click();
 await expect(page.getByText('Updated practice reflection')).toBeVisible();
 const saved=await page.evaluate(()=>({old:JSON.parse(localStorage.getItem('TIP_V3_STATE')),coach:JSON.parse(localStorage.getItem('TIP_COACH_PHASE2A_STATE')),tip7:localStorage.getItem('tip7_v02')}));
 expect(saved.old).toEqual(seed);expect(saved.coach.tip7).toEqual(seed.tip7);expect(saved.coach.tip9).toEqual(seed.tip9);expect(saved.coach.unknown).toEqual(seed.unknown);expect(saved.tip7).toBe('untouched');
 page.once('dialog',d=>d.accept());await page.locator('article').filter({hasText:'Updated practice reflection'}).getByRole('button',{name:'Delete'}).click();
 await expect(page.getByText('Updated practice reflection')).toHaveCount(0);
});
test('backup restore preserves original data and rejects corrupt files',async({page})=>{
 await page.goto(url);await page.evaluate(seed=>localStorage.setItem('TIP_V3_STATE',JSON.stringify(seed)),seed);
 await page.goto('/#/settings');
 const download=page.waitForEvent('download');await page.getByRole('button',{name:'Export My Golf',exact:true}).click();expect((await download).suggestedFilename()).toBe('tip-coach-golfer.json');
 page.once('dialog',d=>d.accept());await page.locator('#restoreFile').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...seed,journal:[]}))});
 await expect(page.getByText('No reflections yet')).toBeVisible();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('TIP_V3_STATE')))).toEqual(seed);
 await page.goto('/#/settings');page.once('dialog',d=>d.accept());await page.locator('#restoreFile').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('invalid')});
 await expect(page.getByRole('status')).toContainText('not valid JSON');
});

test('V1.1 normal-mode header geometry and optional product navigation',async({page})=>{
  for(const [width,height] of [[320,568],[375,667],[390,844],[430,932],[768,1024],[1363,936],[390,600],[667,375]]){
    await page.setViewportSize({width,height});
    await page.goto(url);
    await expect(page).toHaveTitle('TIPCoach | The Irish Par');
    await expect(page.getByRole('heading',{name:'Understand your game. Find your next step.'})).toBeVisible();
    const row=await page.locator('.tip-app-header__row').boundingBox(),mark=await page.locator('.tip-app-header__mark').boundingBox(),button=await page.getByRole('button',{name:'Explore TIP products'}).boundingBox();
    expect(Math.abs(row.height-64)).toBeLessThanOrEqual(1);
    expect(mark.width).toBe(36);expect(mark.height).toBe(36);
    expect(button.width).toBeGreaterThanOrEqual(48);expect(button.height).toBeGreaterThanOrEqual(48);
    const actual=await page.locator('.tip-app-header__row').evaluate(el=>({padding:getComputedStyle(el).paddingLeft,fontsize:getComputedStyle(el.querySelector('.tip-app-header__name')).fontSize,overflow:document.documentElement.scrollWidth>innerWidth}));
    expect(actual).toEqual({padding:'16px',fontsize:'20px',overflow:false});
  }
  await page.setViewportSize({width:390,height:844});await page.goto(url);
  const trigger=page.getByRole('button',{name:'Explore TIP products'});
  await trigger.click();
  const menu=page.getByRole('navigation',{name:'TIP products'});
  await expect(menu).toBeVisible();
  await expect(trigger).toHaveAttribute('aria-expanded','true');
  await expect(menu.locator('[aria-current="page"]')).toContainText('TIPCoach');
  await expect(menu.getByRole('link',{name:/TIPDaily/})).toHaveAttribute('href','https://www.theirishpar.com/DailyChallenge/');
  await expect(menu.getByRole('link',{name:/TIPWars/})).toHaveAttribute('href','https://gavinolearygh.github.io/TIPWars/');
  await expect(menu.getByRole('link',{name:/TIP7/})).toHaveAttribute('href','https://gavinolearygh.github.io/TIP7_v0.1/');
  await expect(menu.getByRole('link',{name:/TIP9/})).toHaveAttribute('href','https://gavinolearygh.github.io/TIP9_v0.1/');
  await page.keyboard.press('Escape');await expect(menu).toBeHidden();await expect(trigger).toBeFocused();
  await page.getByRole('link',{name:'Share your experience'}).click();
  const draft=page.getByRole('textbox',{name:/What would you like Coach/});await draft.fill('Unsubmitted reflection');
  await trigger.click();page.once('dialog',d=>d.dismiss());
  await menu.getByRole('link',{name:/TIP7/}).click();
  await expect(draft).toHaveValue('Unsubmitted reflection');await expect(menu).toBeVisible();
  await page.getByRole('button',{name:'Close product navigation'}).click();
  await expect(trigger).toBeFocused();
  await expect(page.getByRole('navigation',{name:'Primary navigation'}).getByRole('link',{name:'Settings'})).toBeVisible();
});
test('V1.1 favicon, touch icon and install manifest resolve',async({page,request})=>{
 await page.goto(url);
 const paths=await page.locator('link[rel="icon"],link[rel="apple-touch-icon"],link[rel="manifest"]').evaluateAll(els=>els.map(e=>e.getAttribute('href').replace(/^\.\//,'/')));
 for(const path of paths){expect((await request.get(path)).ok()).toBeTruthy();}
 const m=await (await request.get('/manifest.json')).json();
 expect(m.id).toBe('./');expect(m.scope).toBe('./');expect(m.start_url).toBe('./#/home');expect(m.short_name).toBe('TIPCoach');
 for(const i of m.icons){expect((await request.get(i.src.replace(/^\.\//,'/'))).ok()).toBeTruthy();}
});
