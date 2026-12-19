import {test,expect,webkit,devices} from '@playwright/test';
const url='/#/home';
const seed={version:'3.0',journal:[{id:'historical',type:'tip7',source:'tip7',title:'Legacy circuit',createdAt:'2026-01-01T00:00:00.000Z',activity:{durationSeconds:480},reflection:{text:'Original movement'},custom:{preserve:true}},{id:'note1',type:'note',source:'manual',title:'Previous note',createdAt:'2026-01-02T00:00:00.000Z',reflection:{text:'Prior reflection'}}],tip7:{completed:[1]},tip9:{practices:{practice:9}},unknown:{important:true}};
test('mobile routes, no page overflow, curated content and navigation',async({page})=>{
 for(const width of [320,375,390,430,768,1280]){
  await page.setViewportSize({width,height:844});
  await page.goto(url);
  await expect(page.getByRole('heading',{name:'Ask TIP'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 }
 await page.getByRole('link',{name:'Common golf questions'}).click();
 await page.getByRole('link',{name:/Why do my irons feel different/}).click();
 await expect(page.getByRole('heading',{name:'Your next step'})).toBeVisible();
 await expect(page.getByRole('link',{name:/Explore TIP9/})).toHaveAttribute('href','https://gavinolearygh.github.io/TIP9_v0.1/');
 await page.getByRole('link',{name:'TIPCoach home'}).click();
 await page.locator('.explore-entry').click();
 await page.getByRole('link',{name:'Golf development topics'}).click();
 await page.getByRole('link',{name:/Mobility & preparation/}).click();
 await expect(page.getByRole('link',{name:/Explore TIP7/})).toBeVisible();
});
test('historical data preserved, reflection save/edit/reload/delete',async({page})=>{
 await page.goto(url);
 await page.evaluate(seed=>{localStorage.setItem('TIP_V3_STATE',JSON.stringify(seed));localStorage.setItem('tip7_v02','untouched')},seed);
 await page.reload();
 await page.getByRole('link',{name:/^My Golf/}).click();
 await expect(page.getByRole('heading',{name:'Legacy circuit',exact:true})).toBeVisible();
 await expect(page.getByText('Previous note')).toBeVisible();
 await page.getByRole('link',{name:'Add note'}).click();
 await page.getByRole('textbox',{name:/What would you like Coach/}).fill('A purposeful practice');
 await page.getByRole('button',{name:'Save to My Golf'}).click();
 await expect(page.getByText('A purposeful practice')).toBeVisible();
 await page.reload();
 await expect(page.getByText('A purposeful practice')).toBeVisible();
 const row=page.locator('article').filter({hasText:'A purposeful practice'});
 await row.getByRole('button',{name:'Edit'}).click();
 await page.getByRole('dialog').getByRole('textbox',{name:'Note',exact:true}).fill('Updated practice reflection');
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
 await expect(page.getByText('No notes yet')).toBeVisible();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('TIP_V3_STATE')))).toEqual(seed);
 await page.goto('/#/settings');page.once('dialog',d=>d.accept());await page.locator('#restoreFile').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('invalid')});
 await expect(page.getByRole('status')).toContainText('not valid JSON');
});

test('Ask issue matching, full detail, saved drill and linked practice reflection',async({page})=>{
 await page.goto('/#/ask');
 await page.getByLabel('What’s on your mind about your golf?').fill('I hit my irons fat and thin');
 await page.getByRole('button',{name:'Ask TIP',exact:true}).click();
 await expect(page.getByText('Related topics: Strike & low point')).toBeVisible();
 await expect(page.locator('.drill-row').first()).toContainText('Brush After Ball');
 await page.locator('.drill-row').first().click();
 await expect(page.getByRole('heading',{name:'Brush After Ball',exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'What to do'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Success criteria'})).toBeVisible();
 await page.getByRole('button',{name:/Save drill/}).click();
 await expect(page.getByRole('button',{name:/Remove from saved drills/})).toHaveAttribute('aria-pressed','true');
 await page.reload();
 await expect(page.getByRole('button',{name:/Remove from saved drills/})).toBeVisible();
 await page.getByRole('link',{name:'Add note'}).click();
 await page.getByRole('textbox',{name:/What would you like Coach/}).fill('Contact felt more predictable.');
 await page.getByRole('button',{name:'Save to My Golf'}).click();
 await expect(page.getByRole('heading',{name:'Brush After Ball',exact:true})).toBeVisible();
 await expect(page.getByRole('link',{name:'View practiced drill'})).toBeVisible();
 const data=await page.evaluate(()=>JSON.parse(localStorage.getItem('TIP_COACH_PHASE2A_STATE')));
 expect(data.journal[0].activity.drillId).toBe('v2:SW-021');
 expect(data.journal[0].type).toBe('practice');
 expect(data.coachDrillFavorites).toEqual(['v2:SW-021']);
 await page.getByRole('link',{name:'TIPCoach home'}).click();
 await page.locator('.explore-entry').click();
 await page.getByRole('navigation',{name:'Explore drills'}).getByRole('link',{name:'Saved drills (1)'}).click();
 await expect(page.locator('.drill-row')).toHaveCount(1);
 await page.locator('.drill-row').click();
 await page.getByRole('button',{name:/Remove from saved drills/}).click();
 await page.getByRole('link',{name:'← Saved drills'}).click();
 await expect(page.getByText(/No saved drills yet\./)).toBeVisible();
 await expect(page.getByRole('navigation',{name:'Explore drills'}).getByRole('link',{name:'Saved drills (0)'})).toHaveAttribute('aria-current','page');
});
test('Explore all 477 items, pagination and combined filters',async({page})=>{
 await page.setViewportSize({width:320,height:700});
 await page.goto('/#/explore');
 await expect(page.getByText('477 matches',{exact:true})).toBeVisible();
 await expect(page.locator('.drill-row')).toHaveCount(24);
 await page.getByRole('button',{name:/Show more/}).click();
 await expect(page.locator('.drill-row')).toHaveCount(48);
 await page.getByLabel('Dimension',{exact:true}).selectOption('Skill');
 await page.getByLabel('Location',{exact:true}).selectOption('green');
 await page.getByLabel('Time available').selectOption('5');
 await page.getByRole('button',{name:'Search catalog'}).click();
 expect(await page.locator('.drill-row').count()).toBeGreaterThan(0);
 for(const row of await page.locator('.drill-row').all())await expect(row).toContainText('Skill');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.getByRole('button',{name:'Clear search & filters'}).click();
 await expect(page.getByText('477 matches',{exact:true})).toBeVisible();
});
test('Tell reflection and existing Journal connect to issue search, no false diagnosis',async({page})=>{
 await page.goto('/#/tell');
 await page.getByRole('textbox',{name:/What would you like Coach/}).fill('I drove well but I miss short putts.');
 await page.getByRole('button',{name:'Save to My Golf'}).click();
 await page.getByRole('button',{name:'Find related drills'}).click();
 await expect(page.getByLabel('What’s on your mind about your golf?')).toHaveValue('I drove well but I miss short putts.');
 await expect(page.getByText('Related topics: Short-putt start line')).toBeVisible();
 await expect(page.locator('.drill-row').first()).toContainText('Gate Putting Narrow');
 await page.getByLabel('What’s on your mind about your golf?').fill('zzzzunlikely');
 await page.getByRole('button',{name:'Ask TIP',exact:true}).click();
 await expect(page.getByText(/No drills match this search/)).toBeVisible();
 await page.getByLabel('What’s on your mind about your golf?').fill('I have knee pain');
 await page.getByRole('button',{name:'Ask TIP',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Start with professional advice'})).toBeVisible();
 await expect(page.locator('.drill-row')).toHaveCount(0);
});
test('Coach service worker caches original curriculum for offline use',async({browser})=>{
 const context=await browser.newContext({serviceWorkers:'allow'});
 const page=await context.newPage();
 try{
  await page.goto('http://127.0.0.1:4173/#/explore');
  await expect(page.getByText('477 matches',{exact:true})).toBeVisible();
  await page.evaluate(()=>navigator.serviceWorker.ready);
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText('477 matches',{exact:true})).toBeVisible();
  await page.getByLabel('Search drills').fill('Brush After Ball');
  await page.getByRole('button',{name:'Search catalog'}).click();
  await page.locator('.drill-row').first().click();
  await expect(page.getByRole('heading',{name:'Brush After Ball',exact:true})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Set up',exact:true})).toBeVisible();
  await expect(page.locator('.developed-score')).toContainText('6 of 9');
  await page.goto('http://127.0.0.1:4173/#/drill/v2%3ASK-001/explore');
  await expect(page.getByRole('heading',{name:'Gate Putting Narrow',exact:true})).toBeVisible();
  await expect(page.locator('.developed-score')).toContainText('12 of 15');
  await page.goto('http://127.0.0.1:4173/#/drill/v2%3AST-010/explore');
  await expect(page.getByRole('heading',{name:'Glute Bridge',exact:true})).toBeVisible();
  await expect(page.locator('.developed-score')).toContainText('2 × 8');
  await page.goto('http://127.0.0.1:4173/#/drill/v2%3ASWX-09-04/explore');
  await expect(page.getByRole('heading',{name:'Driver Launch — Three-Level Variation',exact:true})).toBeVisible();
  await expect(page.locator('.developed-score')).toContainText('6 of 9');
  await page.goto('http://127.0.0.1:4173/#/drill/v2%3ASKX-13-01/explore');
  await expect(page.getByRole('heading',{name:'Green Reading — Landing or Start Window',exact:true})).toBeVisible();
  await expect(page.locator('.developed-score')).toContainText('4 of 6');
  await page.goto('http://127.0.0.1:4173/#/drill/v2%3ASTX-01-01/explore');
  await expect(page.getByRole('heading',{name:'Hip Rotation — Supported Mobility',exact:true})).toBeVisible();
  await expect(page.locator('.developed-score')).toContainText('2 × 6 per side');
  await page.goto('http://127.0.0.1:4173/#/drill/v2%3ASRX-06-04/explore');
  await expect(page.getByRole('heading',{name:'Rotational Power — Power Progression',exact:true})).toBeVisible();
  await expect(page.locator('.developed-score')).toContainText('4 × 3 preparation reps');
  await page.getByRole('link',{name:'TIPCoach home'}).click();
  await page.locator('#askTipQuery').fill('I hit my irons fat');await page.getByRole('button',{name:'Ask TIP',exact:true}).click();
  await expect(page.getByRole('heading',{name:'TIP Says'})).toBeVisible();
  await expect(page.locator('.drill-row').first()).toContainText('Brush After Ball');
 } finally {await context.close()}
});

test('V1.1 normal-mode header geometry and optional product navigation',async({page})=>{
  for(const [width,height] of [[320,568],[375,667],[390,844],[430,932],[768,1024],[1363,936],[390,600],[667,375]]){
    await page.setViewportSize({width,height});
    await page.goto(url);
    await expect(page).toHaveTitle('TIPCoach | The Irish Par');
    await expect(page.getByRole('heading',{name:'Ask TIP'})).toBeVisible();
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
  await expect(menu.getByRole('link',{name:/TIPDots/})).toHaveAttribute('href','https://gavinolearygh.github.io/TIPDots/');
  await expect(menu.getByRole('heading',{name:'TIP Studio · Build the Bag'})).toBeVisible();
  await expect(menu.getByRole('link',{name:/TIP7/})).toHaveAttribute('href','https://gavinolearygh.github.io/TIP7_v0.1/');
  await expect(menu.getByRole('link',{name:/TIP9/})).toHaveAttribute('href','https://gavinolearygh.github.io/TIP9_v0.1/');
  await page.keyboard.press('Escape');await expect(menu).toBeHidden();await expect(trigger).toBeFocused();
  await page.getByRole('link',{name:/^My Golf/}).click();
  await page.getByRole('link',{name:'Add note'}).click();
  const draft=page.getByRole('textbox',{name:/What would you like Coach/});await draft.fill('Unsubmitted reflection');
  await trigger.click();page.once('dialog',d=>d.dismiss());
  await menu.getByRole('link',{name:/TIP7/}).click();
  await expect(draft).toHaveValue('Unsubmitted reflection');await expect(menu).toBeVisible();
  await page.getByRole('button',{name:'Close product navigation'}).click();
  await expect(trigger).toBeFocused();
  await expect(page.getByRole('navigation',{name:'Primary navigation'})).toHaveCount(0);
});
test('V1.1 favicon, touch icon and install manifest resolve',async({page,request})=>{
 await page.goto(url);
 const paths=await page.locator('link[rel="icon"],link[rel="apple-touch-icon"],link[rel="manifest"]').evaluateAll(els=>els.map(e=>e.getAttribute('href').replace(/^\.\//,'/')));
 for(const path of paths){expect((await request.get(path)).ok()).toBeTruthy();}
 const m=await (await request.get('/manifest.json')).json();
 expect(m.id).toBe('./');expect(m.scope).toBe('./');expect(m.start_url).toBe('./#/home');expect(m.short_name).toBe('TIPCoach');
 for(const i of m.icons){expect((await request.get(i.src.replace(/^\.\//,'/'))).ok()).toBeTruthy();}
});

test('Ask TIP first on mobile, answer in place and expand real drills without changing the Journal',async({page})=>{
 await page.setViewportSize({width:320,height:568});await page.goto(url);
 const ask=page.locator('#askTipForm'),button=ask.getByRole('button',{name:'Ask TIP',exact:true}),explore=page.locator('.explore-entry');
 await expect(ask.getByRole('textbox')).toHaveCount(1);
 await expect(ask.locator('select')).toHaveCount(0);
 await expect(button).toBeInViewport();
 expect((await button.boundingBox()).y).toBeLessThan((await explore.boundingBox()).y);
 await expect(page.getByRole('heading',{name:'Tell Coach'})).toHaveCount(0);
 await expect(page.getByRole('link',{name:'Add note'})).toHaveCount(0);
 await expect(page.getByRole('link',{name:/^My Golf/})).toBeVisible();
 await expect(page.getByRole('link',{name:'Share your experience'})).toHaveCount(0);
 await page.evaluate(seed=>{localStorage.setItem('TIP_COACH_PHASE2A_STATE',JSON.stringify(seed));localStorage.setItem('TIP_V3_STATE',JSON.stringify(seed));},seed);
 const before=await page.evaluate(()=>[localStorage.getItem('TIP_COACH_PHASE2A_STATE'),localStorage.getItem('TIP_V3_STATE')]);
 await ask.getByRole('textbox').fill('I hit my irons fat');await button.click();
 await expect(page.getByRole('heading',{name:'TIP Says'})).toBeVisible();
 await expect(page.locator('.ask-answer')).toContainText('Your next step');
 await expect(page.locator('.drill-row')).toHaveCount(3);
 await expect(page.locator('.drill-row').first()).toContainText('Brush After Ball');
 await expect(page).toHaveURL(/#\/home$/);
 await page.getByRole('button',{name:/See more related drills/}).click();
 expect(await page.locator('.drill-row').count()).toBeGreaterThan(3);
 await page.locator('.drill-row').first().click();
 await expect(page.getByRole('heading',{name:'Brush After Ball',exact:true})).toBeVisible();
 await page.getByRole('link',{name:'← Ask TIP'}).click();
 await expect(ask.getByRole('textbox')).toHaveValue('I hit my irons fat');
 await expect(page.getByRole('heading',{name:'TIP Says'})).toBeVisible();
 expect(await page.evaluate(()=>[localStorage.getItem('TIP_COACH_PHASE2A_STATE'),localStorage.getItem('TIP_V3_STATE')])).toEqual(before);
 await ask.getByRole('textbox').fill('I have knee pain');await button.click();
 await expect(page.getByRole('heading',{name:'Start with professional advice'})).toBeVisible();await expect(page.locator('.drill-row')).toHaveCount(0);
 await ask.getByRole('textbox').fill('???');await button.click();
 await expect(page.getByText(/I don’t have a specific answer/)).toBeVisible();await expect(page.locator('.drill-row')).toHaveCount(0);
});
test('Homepage examples deliver curated answers and general questions stay useful',async({page})=>{
 await page.goto(url);
 await page.getByRole('button',{name:'Why am I slicing?'}).click();
 await expect(page.locator('.ask-answer')).toContainText('clubface');
 await expect(page.locator('.drill-row')).toHaveCount(3);
 await page.locator('#askTipQuery').fill('How can I make better decisions on the course?');
 await page.getByRole('button',{name:'Ask TIP',exact:true}).click();
 await expect(page.locator('.ask-answer')).toContainText('typical miss');
 await expect(page.locator('.drill-row')).toHaveCount(0);
 await page.getByRole('link',{name:'Read more'}).click();
 await expect(page.getByRole('heading',{name:'How can I make better decisions on the course?'})).toBeVisible();
});
test('Mobile safe-area inset sits outside the unchanged V1.1 header',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto(url);
 await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content',/viewport-fit=contain/);
 await expect(page.locator('meta[name="apple-mobile-web-app-status-bar-style"]')).toHaveAttribute('content','default');
 const header=page.locator('.tip-app-header'),row=page.locator('.tip-app-header__row');
 await header.evaluate(el=>el.style.setProperty('--coach-header-safe-top','47px'));
 const h=await header.boundingBox(),r=await row.boundingBox(),mark=await page.locator('.tip-app-header__mark').boundingBox();
 expect(Math.abs(r.y-h.y-47)).toBeLessThanOrEqual(1);expect(Math.abs(r.height-64)).toBeLessThanOrEqual(1);
 expect(mark.y).toBeGreaterThanOrEqual(h.y+47);
 await expect(page.getByRole('button',{name:'Explore TIP products'})).toBeInViewport();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});

test('iPhone-sized WebKit: safe header, Ask TIP before secondary actions, and immediate answer',async()=>{
 const browser=await webkit.launch();
 const context=await browser.newContext({...devices['iPhone 13'],serviceWorkers:'block'});
 const page=await context.newPage();
 try{
  await page.goto('http://127.0.0.1:4173/#/home');
  await expect(page.getByRole('heading',{name:'Ask TIP'})).toBeVisible();
  const row=await page.locator('.tip-app-header__row').boundingBox();
  expect(Math.abs(row.height-64)).toBeLessThanOrEqual(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  await expect(page.locator('#askTipForm button[type="submit"]')).toBeInViewport();
  await page.locator('#askTipQuery').fill('I keep three-putting');await page.getByRole('button',{name:'Ask TIP',exact:true}).click();
  await expect(page.getByRole('heading',{name:'TIP Says'})).toBeVisible();
  await expect(page.locator('.drill-row')).toHaveCount(3);
  await expect(page.locator('.drill-row').first()).toContainText('Lag Ladder');
  for(const [id,title,score] of [['v2:SW-021','Brush After Ball','6 of 9'],['v2:SK-001','Gate Putting Narrow','12 of 15']]){
    await page.goto('http://127.0.0.1:4173/#/drill/'+encodeURIComponent(id)+'/explore');
    await expect(page.getByRole('heading',{name:title,exact:true})).toBeVisible();
    await expect(page.locator('.developed-score')).toContainText(score);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  }
 }finally{await context.close();await browser.close();}
});

test('3B Brush After Ball: detailed preview, readable mobile layout and unchanged existing data',async({page})=>{
 await page.setViewportSize({width:320,height:568});await page.goto(url);
 const existing={...seed,coachDrillFavorites:['v2:SW-021','v2:SK-001'],journal:[...seed.journal,{id:'old-practice',type:'practice',source:'coach-drill',title:'Brush After Ball',createdAt:'2026-12-01T10:00:00.000Z',activity:{kind:'drill',drillId:'v2:SW-021'},reflection:{text:'Old saved practice'},extra:{retain:true}}]};
 await page.evaluate(existing=>{localStorage.setItem('TIP_COACH_PHASE2A_STATE',JSON.stringify(existing));localStorage.setItem('TIP_V3_STATE',JSON.stringify(existing));},existing);
 const before=await page.evaluate(()=>[localStorage.getItem('TIP_COACH_PHASE2A_STATE'),localStorage.getItem('TIP_V3_STATE')]);
 await page.locator('#askTipQuery').fill('I hit my irons fat');await page.getByRole('button',{name:'Ask TIP',exact:true}).click();
 await expect(page.locator('.drill-row').first()).toContainText('Updated instructions · Preview');
 await page.locator('.drill-row').first().click();
 await expect(page.getByRole('heading',{name:'Brush After Ball',exact:true})).toBeVisible();
 await expect(page.getByText('Developed preview · Professional review pending.',{exact:true})).toBeVisible();
 for(const name of ['Why this drill?','Practice plan','What you need','Before you start','Set up','What to do','Success criteria','If it goes wrong','Adjust the practice','Take it to the course']){
   await expect(page.getByRole('heading',{name,exact:true})).toBeVisible();
 }
 await expect(page.locator('.setup-steps li')).toHaveCount(3);
 await expect(page.locator('.execution-steps li')).toHaveCount(4);
 await expect(page.locator('.developed-score')).toContainText('6 of 9');
 await expect(page.locator('.developed-cue')).toContainText('Don’t force a divot.');
 await expect(page.getByRole('button',{name:/Remove from saved drills/})).toHaveAttribute('aria-pressed','true');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.getByRole('link',{name:'Add note'}).click();
 await expect(page.getByRole('textbox',{name:/What would you like Coach/})).toHaveAttribute('placeholder',/How many of nine/);
 expect(await page.evaluate(()=>[localStorage.getItem('TIP_COACH_PHASE2A_STATE'),localStorage.getItem('TIP_V3_STATE')])).toEqual(before);
 await page.getByRole('link',{name:'TIPCoach home'}).click();
 await page.getByRole('link',{name:/^My Golf/}).click();
 await expect(page.getByText('Old saved practice')).toBeVisible();
 await page.getByRole('link',{name:'View practiced drill'}).click();
 await expect(page.locator('.developed-score')).toContainText('6 of 9');
 expect(await page.evaluate(()=>[localStorage.getItem('TIP_COACH_PHASE2A_STATE'),localStorage.getItem('TIP_V3_STATE')])).toEqual(before);
});
test('3B Gate Putting Narrow: precise ball gate, old ID, new practice reflection, and complete catalog detail',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto(url);
 const existing={...seed,coachDrillFavorites:['v2:SK-001']};
 await page.evaluate(existing=>{localStorage.setItem('TIP_COACH_PHASE2A_STATE',JSON.stringify(existing));localStorage.setItem('TIP_V3_STATE',JSON.stringify(existing));},existing);
 await page.locator('#askTipQuery').fill('I miss short putts');await page.getByRole('button',{name:'Ask TIP',exact:true}).click();
 await expect(page.locator('.drill-row').first()).toContainText('Gate Putting Narrow');
 await expect(page.locator('.drill-row').first()).toContainText('Updated instructions · Preview');
 await page.locator('.drill-row').first().click();
 await expect(page.getByRole('heading',{name:'Gate Putting Narrow',exact:true})).toBeVisible();
 await expect(page.locator('.setup-steps')).toContainText('6–12 inches');
 await expect(page.locator('.setup-steps')).toContainText('a gate for the ball, not the putter head');
 await expect(page.locator('.execution-steps')).toContainText('Record each result');
 await expect(page.locator('.developed-score')).toContainText('12 of 15');
 await expect(page.locator('.developed-score')).toContainText('not holes made');
 await expect(page.getByRole('button',{name:/Remove from saved drills/})).toHaveAttribute('aria-pressed','true');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.getByRole('link',{name:'Add note'}).click();
 await expect(page.getByRole('textbox',{name:/What would you like Coach/})).toHaveAttribute('placeholder',/How many of fifteen/);
 await page.getByRole('textbox',{name:/What would you like Coach/}).fill('12/15 clean gate starts.');
 await page.getByRole('button',{name:'Save to My Golf'}).click();
 await expect(page.getByText('12/15 clean gate starts.')).toBeVisible();
 const saved=await page.evaluate(()=>({original:JSON.parse(localStorage.getItem('TIP_V3_STATE')),coach:JSON.parse(localStorage.getItem('TIP_COACH_PHASE2A_STATE'))}));
 expect(saved.original).toEqual(existing);
 expect(saved.coach.journal[0].activity.drillId).toBe('v2:SK-001');
 expect(saved.coach.journal.slice(1)).toEqual(existing.journal);
 expect(saved.coach.coachDrillFavorites).toEqual(existing.coachDrillFavorites);
 expect(saved.coach.unknown).toEqual(existing.unknown);
 await page.goto('/#/explore');
 await expect(page.getByText('477 matches',{exact:true})).toBeVisible();
 await page.getByLabel('Search drills').fill('Bottoms Up Carry');await page.getByRole('button',{name:'Search catalog'}).click();
 await page.locator('.drill-row').first().click();
 await expect(page.getByRole('heading',{name:'Bottoms Up Carry',exact:true})).toBeVisible();
 await expect(page.locator('[data-content-revision]')).toHaveAttribute('data-content-revision','3D.4');
 await expect(page.getByText('Professional review pending.',{exact:false})).toBeVisible();
});

test('4A: Explore contains saved drills and history remains accessible without any footer or data changes',async({page})=>{
 await page.setViewportSize({width:320,height:568});await page.goto(url);
 const existing={...seed,coachDrillFavorites:['v2:SW-021','v2:SK-001']};
 await page.evaluate(existing=>{localStorage.setItem('TIP_COACH_PHASE2A_STATE',JSON.stringify(existing));localStorage.setItem('TIP_V3_STATE',JSON.stringify(existing));},existing);
 const before=await page.evaluate(()=>[localStorage.getItem('TIP_COACH_PHASE2A_STATE'),localStorage.getItem('TIP_V3_STATE')]);
 const noFooter=async()=>{await expect(page.locator('.bottom-nav, footer')).toHaveCount(0);await expect(page.getByRole('navigation',{name:'Primary navigation'})).toHaveCount(0);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();};
 await noFooter();
 await page.locator('.explore-entry').click();
 await expect(page.getByRole('heading',{name:'Explore',exact:true})).toBeVisible();
 const nav=page.getByRole('navigation',{name:'Explore drills'});
 const active=async(label)=>{await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);await expect(nav.getByRole('link',{name:label,exact:true})).toHaveAttribute('aria-current','page');await noFooter();};
 await active('All drills');
 await expect(page.getByText('477 matches',{exact:true})).toBeVisible();
 for(const link of await nav.getByRole('link').all()){
   const box=await link.boundingBox();expect(box.width).toBeGreaterThanOrEqual(48);expect(box.height).toBeGreaterThanOrEqual(48);
 }
 await nav.getByRole('link',{name:'Saved drills (2)'}).click();await active('Saved drills (2)');
 await expect(page).toHaveURL(/#\/explore\/saved$/);
 await expect(page.locator('.drill-row')).toHaveCount(2);
 await page.locator('.drill-row').filter({hasText:'Brush After Ball'}).click();await noFooter();
 await page.getByRole('link',{name:'Add note'}).click();await noFooter();
 await expect(page.getByRole('heading',{name:'Add note',exact:true})).toBeVisible();
 await page.getByRole('link',{name:'← Back to drill'}).click();await noFooter();
 await page.getByRole('link',{name:'← Saved drills'}).click();await active('Saved drills (2)');
 // Existing bookmarks must show the same saved tab and records.
 await page.goto('/#/favorites');await active('Saved drills (2)');
 await expect(page.locator('.drill-row')).toHaveCount(2);
 await nav.getByRole('link',{name:'All drills'}).click();await active('All drills');
 await page.getByRole('link',{name:'← Ask TIP'}).click();await noFooter();
 await page.getByRole('link',{name:/^My Golf/}).click();await noFooter();
 await expect(page.getByText('Prior reflection')).toBeVisible();
 await page.getByRole('link',{name:'Settings & backups'}).click();await noFooter();
 await expect(page.getByRole('button',{name:'Export My Golf',exact:true})).toBeVisible();
 await page.getByRole('link',{name:'← My Golf'}).click();await noFooter();
 await page.getByRole('link',{name:'Add note'}).click();await noFooter();
 await expect(page.getByRole('link',{name:'← My Golf'})).toBeVisible();
 expect(await page.evaluate(()=>[localStorage.getItem('TIP_COACH_PHASE2A_STATE'),localStorage.getItem('TIP_V3_STATE')])).toEqual(before);
});

test('3C: all 30 individual pilot details, mobile layout, note prompts and original saved IDs',async({page})=>{
 test.setTimeout(120000);
 await page.setViewportSize({width:320,height:700});await page.goto(url);
 const ids=["v2:SW-021","v2:SW-022","v2:SW-024","v2:SW-015","v2:SW-018","v2:SW-026","v2:SW-027","v2:SW-025","v2:SW-003","v2:SW-006","v2:SW-011","v2:SWX-12-01","v2:SK-001","v2:SK-004","v2:SK-009","v2:SK-012","v2:SK-016","v2:SK-041","v2:SK-027","v2:SK-045","v2:SK-047","v2:SK-061","v2:SK-053","v2:SK-070","v2:MB-005","v2:MB-002","v3:movement:ankle-rocks","v2:ST-001","v2:ST-010","v2:ST-004"];
 const existing={...seed,coachDrillFavorites:ids};
 await page.evaluate(existing=>{localStorage.setItem('TIP_COACH_PHASE2A_STATE',JSON.stringify(existing));localStorage.setItem('TIP_V3_STATE',JSON.stringify(existing));},existing);
 const before=await page.evaluate(()=>[localStorage.getItem('TIP_COACH_PHASE2A_STATE'),localStorage.getItem('TIP_V3_STATE')]);
 for(const id of ids){
   await page.goto('/#/drill/'+encodeURIComponent(id)+'/favorites');
   await expect(page.locator('[data-content-revision]')).toHaveCount(1);
   await expect(page.locator('.setup-steps li')).toHaveCount(3);
   await expect(page.locator('.execution-steps li')).toHaveCount(4);
   await expect(page.locator('.developed-score')).toBeVisible();
   await expect(page.getByRole('heading',{name:'Before you start'})).toBeVisible();
   await expect(page.getByRole('button',{name:/Remove from saved drills/})).toHaveAttribute('aria-pressed','true');
   await expect(page.getByRole('link',{name:'← Saved drills'})).toHaveAttribute('href','#/favorites');
   await expect(page.locator('.bottom-nav')).toHaveCount(0);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
   await page.getByRole('link',{name:'Add note'}).click();
   await expect(page.getByRole('textbox',{name:/What would you like Coach/})).toHaveAttribute('placeholder',/\S+/);
   await expect(page.getByRole('link',{name:'← Back to drill'})).toHaveAttribute('href','#/drill/'+encodeURIComponent(id)+'/favorites');
 }
 expect(await page.evaluate(()=>[localStorage.getItem('TIP_COACH_PHASE2A_STATE'),localStorage.getItem('TIP_V3_STATE')])).toEqual(before);
 await page.goto('/#/explore');await expect(page.getByText('477 matches',{exact:true})).toBeVisible();
});
test('3C: movement note links original activity and does not modify existing journal or saved drills',async({page})=>{
 await page.goto(url);
 const existing={...seed,coachDrillFavorites:['v3:movement:ankle-rocks']};
 await page.evaluate(existing=>{localStorage.setItem('TIP_COACH_PHASE2A_STATE',JSON.stringify(existing));localStorage.setItem('TIP_V3_STATE',JSON.stringify(existing));},existing);
 await page.goto('/#/drill/v3%3Amovement%3Aankle-rocks/favorites');
 await expect(page.getByRole('heading',{name:'Ankle Rocks',exact:true})).toBeVisible();
 await expect(page.locator('.developed-score')).toContainText('30 seconds');
 await page.getByRole('link',{name:'Add note'}).click();
 await page.getByRole('textbox',{name:/What would you like Coach/}).fill('Both heels stayed down with support.');
 await page.getByRole('button',{name:'Save to My Golf'}).click();
 await expect(page.getByText('Both heels stayed down with support.')).toBeVisible();
 const after=await page.evaluate(()=>({coach:JSON.parse(localStorage.getItem('TIP_COACH_PHASE2A_STATE')),legacy:JSON.parse(localStorage.getItem('TIP_V3_STATE'))}));
 expect(after.legacy).toEqual(existing);
 expect(after.coach.journal.slice(1)).toEqual(existing.journal);
 expect(after.coach.journal[0].activity.drillId).toBe('v3:movement:ankle-rocks');
 expect(after.coach.coachDrillFavorites).toEqual(existing.coachDrillFavorites);
 expect(after.coach.unknown).toEqual(existing.unknown);
});

test('3D.1 all 102 Swing details display on 320px mobile and preserve historical saved IDs',async({page})=>{
 test.setTimeout(180000);
 await page.setViewportSize({width:320,height:700});await page.goto(url);
 const ids=["v2:SW-011","v2:SW-006","v2:SWX-08-01","v2:SWX-08-03","v2:SWX-08-02","v2:SWX-08-05","v2:SWX-08-06","v2:SWX-08-04","v2:SW-008","v2:SW-015","v2:SW-021","v2:SWX-03-01","v2:SWX-03-03","v2:SWX-03-02","v2:SWX-03-05","v2:SWX-03-06","v2:SWX-03-04","v2:SWX-05-01","v2:SWX-05-03","v2:SWX-05-02","v2:SWX-05-05","v2:SWX-05-06","v2:SWX-05-04","v2:SW-027","v2:SWX-09-01","v2:SWX-09-03","v2:SWX-09-02","v2:SWX-09-05","v2:SWX-09-06","v2:SWX-09-04","v2:SW-026","v2:SW-028","v2:SW-009","v2:SW-029","v2:SW-024","v2:SW-005","v2:SW-019","v2:SW-007","v2:SW-010","v2:SW-014","v2:SW-020","v2:SWX-04-01","v2:SWX-04-03","v2:SWX-04-02","v2:SWX-04-05","v2:SWX-04-06","v2:SWX-04-04","v2:SW-017","v2:SW-002","v2:SW-001","v2:SWX-02-01","v2:SWX-02-03","v2:SWX-02-02","v2:SWX-02-05","v2:SWX-02-06","v2:SWX-02-04","v2:SWX-11-01","v2:SWX-11-03","v2:SWX-11-02","v2:SWX-11-05","v2:SWX-11-06","v2:SWX-11-04","v2:SW-016","v2:SW-003","v2:SWX-12-01","v2:SWX-12-03","v2:SWX-12-02","v2:SWX-12-05","v2:SWX-12-06","v2:SWX-12-04","v2:SW-013","v2:SW-018","v2:SW-004","v2:SW-012","v2:SW-023","v2:SWX-06-01","v2:SWX-06-03","v2:SWX-06-02","v2:SWX-06-05","v2:SWX-06-06","v2:SWX-06-04","v2:SW-022","v2:SW-025","v2:SWX-01-01","v2:SWX-01-03","v2:SWX-01-02","v2:SWX-01-05","v2:SWX-01-06","v2:SWX-01-04","v2:SW-030","v2:SWX-10-01","v2:SWX-10-03","v2:SWX-10-02","v2:SWX-10-05","v2:SWX-10-06","v2:SWX-10-04","v2:SWX-07-01","v2:SWX-07-03","v2:SWX-07-02","v2:SWX-07-05","v2:SWX-07-06","v2:SWX-07-04"];
 const existing={...seed,coachDrillFavorites:ids};
 await page.evaluate(existing=>{localStorage.setItem('TIP_COACH_PHASE2A_STATE',JSON.stringify(existing));localStorage.setItem('TIP_V3_STATE',JSON.stringify(existing));},existing);
 const before=await page.evaluate(()=>[localStorage.getItem('TIP_COACH_PHASE2A_STATE'),localStorage.getItem('TIP_V3_STATE')]);
 for(const id of ids){
   await page.goto('/#/drill/'+encodeURIComponent(id)+'/favorites');
   await expect(page.locator('[data-content-revision]')).toHaveCount(1);
   await expect(page.locator('.setup-steps li')).toHaveCount(3);
   await expect(page.locator('.execution-steps li')).toHaveCount(4);
   await expect(page.locator('.developed-score')).toBeVisible();
   await expect(page.getByRole('heading',{name:'Before you start'})).toBeVisible();
   await expect(page.getByRole('button',{name:/Remove from saved drills/})).toHaveAttribute('aria-pressed','true');
   await expect(page.getByRole('link',{name:'Add note'})).toHaveAttribute('href','#/tell/'+encodeURIComponent(id)+'/favorites');
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 }
 expect(await page.evaluate(()=>[localStorage.getItem('TIP_COACH_PHASE2A_STATE'),localStorage.getItem('TIP_V3_STATE')])).toEqual(before);
 await page.goto('/#/explore');
 await expect(page.getByText('477 matches',{exact:true})).toBeVisible();
 await page.getByLabel('Dimension',{exact:true}).selectOption('Swing');
 await page.getByRole('button',{name:'Search catalog'}).click();
 await expect(page.getByText('102 matches',{exact:true})).toBeVisible();
});
test('3D.1 family variant note retains original route, favorites and old journal',async({page})=>{
 await page.goto(url);const id='v2:SWX-06-05';
 const existing={...seed,coachDrillFavorites:[id,'v2:SW-021']};
 await page.evaluate(existing=>{localStorage.setItem('TIP_COACH_PHASE2A_STATE',JSON.stringify(existing));localStorage.setItem('TIP_V3_STATE',JSON.stringify(existing));},existing);
 await page.goto('/#/drill/'+encodeURIComponent(id)+'/favorites');
 await expect(page.getByRole('heading',{name:'Swing Path — One-Ball Transfer',exact:true})).toBeVisible();
 await expect(page.locator('.developed-score')).toContainText('4 of 6');
 await page.getByRole('link',{name:'Add note'}).click();
 await page.getByRole('textbox',{name:/What would you like Coach/}).fill('Four playable shots using my normal curve.');
 await page.getByRole('button',{name:'Save to My Golf'}).click();
 await expect(page.getByText('Four playable shots using my normal curve.')).toBeVisible();
 const saved=await page.evaluate(()=>({coach:JSON.parse(localStorage.getItem('TIP_COACH_PHASE2A_STATE')),legacy:JSON.parse(localStorage.getItem('TIP_V3_STATE'))}));
 expect(saved.legacy).toEqual(existing);
 expect(saved.coach.journal.slice(1)).toEqual(existing.journal);
 expect(saved.coach.journal[0].activity.drillId).toBe(id);
 expect(saved.coach.coachDrillFavorites).toEqual(existing.coachDrillFavorites);
 expect(saved.coach.unknown).toEqual(existing.unknown);
});

test('3D.2 all 183 Skill details display on 320px mobile and preserve historical saved IDs',async({page})=>{
 test.setTimeout(240000);
 await page.setViewportSize({width:320,height:700});await page.goto(url);
 const ids=["v2:SK-065","v2:SK-005","v2:SK-004","v2:SK-021","v2:SKX-03-03","v2:SKX-03-01","v2:SKX-03-05","v2:SKX-03-06","v2:SKX-03-04","v2:SKX-03-02","v2:SK-066","v2:SKX-02-03","v2:SKX-02-01","v2:SKX-02-05","v2:SKX-02-06","v2:SKX-02-04","v2:SKX-02-02","v2:SK-006","v2:SK-015","v2:SK-040","v2:SK-074","v2:SK-073","v2:SK-061","v2:SKX-09-03","v2:SKX-09-01","v2:SKX-09-05","v2:SKX-09-06","v2:SKX-09-04","v2:SKX-09-02","v2:SK-075","v2:SK-034","v2:SK-053","v2:SKX-04-03","v2:SKX-04-01","v2:SKX-04-05","v2:SKX-04-06","v2:SKX-04-04","v2:SKX-04-02","v2:SK-003","v2:SK-027","v2:SKX-08-03","v2:SKX-08-01","v2:SKX-08-05","v2:SKX-08-06","v2:SKX-08-04","v2:SKX-08-02","v2:SK-022","v2:SKX-15-03","v2:SKX-15-01","v2:SKX-15-05","v2:SKX-15-06","v2:SKX-15-04","v2:SKX-15-02","v2:SK-059","v2:SK-051","v2:SK-012","v2:SK-070","v2:SK-068","v2:SK-018","v2:SK-071","v2:SK-054","v2:SK-043","v2:SK-064","v2:SK-039","v2:SK-013","v2:SK-050","v2:SK-025","v2:SK-001","v2:SK-002","v2:SKX-13-03","v2:SKX-13-01","v2:SKX-13-05","v2:SKX-13-06","v2:SKX-13-04","v2:SKX-13-02","v2:SK-023","v2:SK-063","v2:SK-028","v2:SK-016","v2:SK-009","v2:SKX-11-03","v2:SKX-11-01","v2:SKX-11-05","v2:SKX-11-06","v2:SKX-11-04","v2:SKX-11-02","v2:SK-041","v2:SK-042","v2:SK-026","v2:SK-010","v2:SK-014","v2:SK-029","v2:SK-019","v2:SK-058","v2:SK-046","v2:SK-038","v2:SK-007","v2:SK-037","v2:SK-030","v2:SK-024","v2:SK-056","v2:SK-035","v2:SKX-06-03","v2:SKX-06-01","v2:SKX-06-05","v2:SKX-06-06","v2:SKX-06-04","v2:SKX-06-02","v2:SK-045","v2:SKX-07-03","v2:SKX-07-01","v2:SKX-07-05","v2:SKX-07-06","v2:SKX-07-04","v2:SKX-07-02","v2:SK-069","v2:SKX-01-03","v2:SKX-01-01","v2:SKX-01-05","v2:SKX-01-06","v2:SKX-01-04","v2:SKX-01-02","v2:SKX-18-03","v2:SKX-18-01","v2:SKX-18-05","v2:SKX-18-06","v2:SKX-18-04","v2:SKX-18-02","v2:SK-020","v2:SK-057","v2:SKX-12-03","v2:SKX-12-01","v2:SKX-12-05","v2:SKX-12-06","v2:SKX-12-04","v2:SKX-12-02","v2:SK-048","v2:SKX-10-03","v2:SKX-10-01","v2:SKX-10-05","v2:SKX-10-06","v2:SKX-10-04","v2:SKX-10-02","v2:SK-008","v2:SK-044","v2:SKX-14-03","v2:SKX-14-01","v2:SKX-14-05","v2:SKX-14-06","v2:SKX-14-04","v2:SKX-14-02","v2:SK-032","v2:SK-017","v2:SK-067","v2:SK-055","v2:SK-031","v2:SK-033","v2:SK-072","v2:SK-060","v2:SK-052","v2:SKX-17-03","v2:SKX-17-01","v2:SKX-17-05","v2:SKX-17-06","v2:SKX-17-04","v2:SKX-17-02","v2:SK-036","v2:SK-011","v2:SK-062","v2:SKX-05-03","v2:SKX-05-01","v2:SKX-05-05","v2:SKX-05-06","v2:SKX-05-04","v2:SKX-05-02","v2:SK-049","v2:SK-047","v2:SKX-16-03","v2:SKX-16-01","v2:SKX-16-05","v2:SKX-16-06","v2:SKX-16-04","v2:SKX-16-02"];
 const existing={...seed,coachDrillFavorites:ids};
 await page.evaluate(existing=>{localStorage.setItem('TIP_COACH_PHASE2A_STATE',JSON.stringify(existing));localStorage.setItem('TIP_V3_STATE',JSON.stringify(existing));},existing);
 const before=await page.evaluate(()=>[localStorage.getItem('TIP_COACH_PHASE2A_STATE'),localStorage.getItem('TIP_V3_STATE')]);
 for(const id of ids){
   await page.goto('/#/drill/'+encodeURIComponent(id)+'/favorites');
   await expect(page.locator('[data-content-revision]')).toHaveCount(1);
   await expect(page.locator('.setup-steps li')).toHaveCount(3);
   await expect(page.locator('.execution-steps li')).toHaveCount(4);
   await expect(page.locator('.developed-score')).toBeVisible();
   await expect(page.getByRole('heading',{name:'Before you start'})).toBeVisible();
   await expect(page.getByRole('button',{name:/Remove from saved drills/})).toHaveAttribute('aria-pressed','true');
   await expect(page.getByRole('link',{name:'Add note'})).toHaveAttribute('href','#/tell/'+encodeURIComponent(id)+'/favorites');
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 }
 expect(await page.evaluate(()=>[localStorage.getItem('TIP_COACH_PHASE2A_STATE'),localStorage.getItem('TIP_V3_STATE')])).toEqual(before);
 await page.goto('/#/explore');
 await expect(page.getByText('477 matches',{exact:true})).toBeVisible();
 await page.getByLabel('Dimension',{exact:true}).selectOption('Skill');
 await page.getByRole('button',{name:'Search catalog'}).click();
 await expect(page.getByText('183 matches',{exact:true})).toBeVisible();
});

test('3D.2 Skill family note retains original ID, saved drill and journal',async({page})=>{
 await page.goto(url);const id='v2:SKX-13-01';
 const existing={...seed,coachDrillFavorites:[id,'v2:SK-001']};
 await page.evaluate(existing=>{localStorage.setItem('TIP_COACH_PHASE2A_STATE',JSON.stringify(existing));localStorage.setItem('TIP_V3_STATE',JSON.stringify(existing));},existing);
 await page.goto('/#/drill/'+encodeURIComponent(id)+'/favorites');
 await expect(page.getByRole('heading',{name:'Green Reading — Landing or Start Window',exact:true})).toBeVisible();
 await expect(page.locator('.developed-score')).toContainText('4 of 6');
 await page.getByRole('link',{name:'Add note'}).click();
 await page.getByRole('textbox',{name:/What would you like Coach/}).fill('Four good reads, two low-side misses.');
 await page.getByRole('button',{name:'Save to My Golf'}).click();
 await expect(page.getByText('Four good reads, two low-side misses.')).toBeVisible();
 const saved=await page.evaluate(()=>({coach:JSON.parse(localStorage.getItem('TIP_COACH_PHASE2A_STATE')),legacy:JSON.parse(localStorage.getItem('TIP_V3_STATE'))}));
 expect(saved.legacy).toEqual(existing);
 expect(saved.coach.journal.slice(1)).toEqual(existing.journal);
 expect(saved.coach.journal[0].activity.drillId).toBe(id);
 expect(saved.coach.coachDrillFavorites).toEqual(existing.coachDrillFavorites);
 expect(saved.coach.unknown).toEqual(existing.unknown);
});

test('3D.3 all 93 Stretch details display on 320px mobile and preserve historical saved IDs',async({page})=>{
 test.setTimeout(180000);
 await page.setViewportSize({width:320,height:700});await page.goto(url);
 const ids=["v3:movement:90-90-hip-switches","v2:MB-005","v2:MB-010","v2:STX-04-03","v2:STX-04-02","v2:STX-04-05","v2:STX-04-06","v2:STX-04-04","v2:STX-04-01","v2:MB-018","v3:movement:ankle-rock","v2:MB-024","v3:movement:ankle-rocks","v2:MB-013","v2:MB-032","v2:MB-001","v3:movement:child-s-pose-reach","v2:MB-027","v2:MB-033","v3:movement:figure-4-glute-stretch","v2:MB-004","v2:MB-020","v2:MB-017","v3:movement:full-golf-turn","v3:movement:golf-posture-separation","v3:movement:half-kneeling-hip-flexor","v3:movement:half-kneeling-rotation","v2:STX-05-03","v2:STX-05-02","v2:STX-05-05","v2:STX-05-06","v2:STX-05-04","v2:STX-05-01","v2:MB-031","v2:MB-008","v2:MB-006","v2:MB-007","v2:MB-009","v2:STX-01-03","v2:STX-01-02","v2:STX-01-05","v2:STX-01-06","v2:STX-01-04","v2:STX-01-01","v2:MB-029","v2:MB-021","v2:MB-023","v3:movement:open-book","v2:MB-002","v2:STX-07-03","v2:STX-07-02","v2:STX-07-05","v2:STX-07-06","v2:STX-07-04","v2:STX-07-01","v2:MB-014","v3:movement:shoulder-circles","v2:STX-03-03","v2:STX-03-02","v2:STX-03-05","v2:STX-03-06","v2:STX-03-04","v2:STX-03-01","v2:MB-011","v3:movement:slow-golf-turn","v2:MB-022","v3:movement:standing-side-bend","v3:movement:standing-torso-rotation","v2:MB-025","v2:MB-026","v2:STX-02-03","v2:STX-02-02","v2:STX-02-05","v2:STX-02-06","v2:STX-02-04","v2:STX-02-01","v2:MB-003","v3:movement:thread-the-needle","v2:MB-019","v2:MB-030","v2:MB-012","v2:STX-06-03","v2:STX-06-02","v2:STX-06-05","v2:STX-06-06","v2:STX-06-04","v2:STX-06-01","v3:movement:world-s-greatest-stretch","v2:MB-028","v3:movement:wrist-forearm-stretch","v2:MB-016","v2:MB-015","v3:movement:wrist-rocks"];
 const existing={...seed,coachDrillFavorites:ids};
 await page.evaluate(existing=>{localStorage.setItem('TIP_COACH_PHASE2A_STATE',JSON.stringify(existing));localStorage.setItem('TIP_V3_STATE',JSON.stringify(existing));},existing);
 const before=await page.evaluate(()=>[localStorage.getItem('TIP_COACH_PHASE2A_STATE'),localStorage.getItem('TIP_V3_STATE')]);
 for(const id of ids){
   await page.goto('/#/drill/'+encodeURIComponent(id)+'/favorites');
   await expect(page.locator('[data-content-revision]')).toHaveCount(1);
   await expect(page.locator('.setup-steps li')).toHaveCount(3);
   await expect(page.locator('.execution-steps li')).toHaveCount(4);
   await expect(page.locator('.developed-score')).toBeVisible();
   await expect(page.getByRole('heading',{name:'Before you start'})).toBeVisible();
   await expect(page.getByRole('button',{name:/Remove from saved drills/})).toHaveAttribute('aria-pressed','true');
   await expect(page.getByRole('link',{name:'Add note'})).toHaveAttribute('href','#/tell/'+encodeURIComponent(id)+'/favorites');
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 }
 expect(await page.evaluate(()=>[localStorage.getItem('TIP_COACH_PHASE2A_STATE'),localStorage.getItem('TIP_V3_STATE')])).toEqual(before);
 await page.goto('/#/explore');
 await expect(page.getByText('477 matches',{exact:true})).toBeVisible();
 await page.getByLabel('Dimension',{exact:true}).selectOption('Stretch');
 await page.getByRole('button',{name:'Search catalog'}).click();
 await expect(page.getByText('93 matches',{exact:true})).toBeVisible();
});


test('3D.3 Stretch family note keeps original ID, saved drill and journal',async({page})=>{
 await page.goto(url);const id='v2:STX-01-01';
 const existing={...seed,coachDrillFavorites:[id,'v3:movement:ankle-rocks']};
 await page.evaluate(existing=>{localStorage.setItem('TIP_COACH_PHASE2A_STATE',JSON.stringify(existing));localStorage.setItem('TIP_V3_STATE',JSON.stringify(existing));},existing);
 await page.goto('/#/drill/'+encodeURIComponent(id)+'/favorites');
 await expect(page.getByRole('heading',{name:'Hip Rotation — Supported Mobility',exact:true})).toBeVisible();
 await expect(page.locator('.developed-score')).toContainText('2 × 6 per side');
 await page.getByRole('link',{name:'Add note'}).click();
 await page.getByRole('textbox',{name:/What would you like Coach/}).fill('Smaller switches with hands supported felt comfortable.');
 await page.getByRole('button',{name:'Save to My Golf'}).click();
 await expect(page.getByText('Smaller switches with hands supported felt comfortable.')).toBeVisible();
 const saved=await page.evaluate(()=>({coach:JSON.parse(localStorage.getItem('TIP_COACH_PHASE2A_STATE')),legacy:JSON.parse(localStorage.getItem('TIP_V3_STATE'))}));
 expect(saved.legacy).toEqual(existing);
 expect(saved.coach.journal.slice(1)).toEqual(existing.journal);
 expect(saved.coach.journal[0].activity.drillId).toBe(id);
 expect(saved.coach.coachDrillFavorites).toEqual(existing.coachDrillFavorites);
 expect(saved.coach.unknown).toEqual(existing.unknown);
});

test('3D.4 all 99 Strength details display on 320px mobile and preserve historical saved IDs',async({page})=>{
 test.setTimeout(180000);
 await page.setViewportSize({width:320,height:700});await page.goto(url);
 const ids=["v3:movement:balance-reach","v2:ST-012","v2:ST-003","v3:movement:bird-dog-pause","v3:movement:bodyweight-squat","v2:ST-015","v2:ST-020","v3:movement:calf-raise","v2:SRX-01-05","v2:SRX-01-02","v2:SRX-01-06","v2:SRX-01-01","v2:SRX-01-04","v2:SRX-01-03","v2:ST-001","v2:ST-014","v2:ST-016","v3:movement:forearm-plank","v2:ST-023","v2:SRX-02-05","v2:SRX-02-02","v2:SRX-02-06","v2:SRX-02-01","v2:SRX-02-04","v2:SRX-02-03","v2:ST-010","v3:movement:glute-bridge-march","v2:ST-029","v3:movement:golf-posture-balance","v3:movement:golf-posture-ground-press","v3:movement:golf-posture-squat","v2:SRX-08-05","v2:SRX-08-02","v2:SRX-08-06","v2:SRX-08-01","v2:SRX-08-04","v2:SRX-08-03","v2:SRX-05-05","v2:SRX-05-02","v2:SRX-05-06","v2:SRX-05-01","v2:SRX-05-04","v2:SRX-05-03","v2:ST-011","v2:ST-027","v3:movement:lateral-lunge","v2:ST-025","v2:SRX-07-05","v2:SRX-07-02","v2:SRX-07-06","v2:SRX-07-01","v2:SRX-07-04","v2:SRX-07-03","v3:movement:march-in-place","v2:ST-018","v2:ST-004","v2:ST-017","v2:ST-032","v2:ST-008","v2:ST-006","v2:SRX-06-05","v2:SRX-06-02","v2:SRX-06-06","v2:SRX-06-01","v2:SRX-06-04","v2:SRX-06-03","v2:ST-002","v3:movement:side-plank-knees","v2:ST-026","v2:ST-009","v3:movement:single-leg-glute-bridge","v3:movement:single-leg-hinge","v2:SRX-03-05","v2:SRX-03-02","v2:SRX-03-06","v2:SRX-03-01","v2:SRX-03-04","v2:SRX-03-03","v3:movement:sit-to-stand","v2:ST-005","v3:movement:split-squat-rotation","v2:ST-024","v3:movement:standing-y-t-i","v2:ST-019","v2:ST-007","v2:ST-021","v2:ST-022","v2:ST-031","v2:ST-028","v2:SRX-04-05","v2:SRX-04-02","v2:SRX-04-06","v2:SRX-04-01","v2:SRX-04-04","v2:SRX-04-03","v3:movement:wall-push-up","v3:movement:wall-sit","v2:ST-030","v2:ST-013"];
 const existing={...seed,coachDrillFavorites:ids};
 await page.evaluate(existing=>{localStorage.setItem('TIP_COACH_PHASE2A_STATE',JSON.stringify(existing));localStorage.setItem('TIP_V3_STATE',JSON.stringify(existing));},existing);
 const before=await page.evaluate(()=>[localStorage.getItem('TIP_COACH_PHASE2A_STATE'),localStorage.getItem('TIP_V3_STATE')]);
 for(const id of ids){
   await page.goto('/#/drill/'+encodeURIComponent(id)+'/favorites');
   await expect(page.locator('[data-content-revision]')).toHaveCount(1);
   await expect(page.locator('.setup-steps li')).toHaveCount(3);
   await expect(page.locator('.execution-steps li')).toHaveCount(4);
   await expect(page.locator('.developed-score')).toBeVisible();
   await expect(page.getByRole('heading',{name:'Before you start'})).toBeVisible();
   await expect(page.getByRole('button',{name:/Remove from saved drills/})).toHaveAttribute('aria-pressed','true');
   await expect(page.getByRole('link',{name:'Add note'})).toHaveAttribute('href','#/tell/'+encodeURIComponent(id)+'/favorites');
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 }
 expect(await page.evaluate(()=>[localStorage.getItem('TIP_COACH_PHASE2A_STATE'),localStorage.getItem('TIP_V3_STATE')])).toEqual(before);
 await page.goto('/#/explore');
 await expect(page.getByText('477 matches',{exact:true})).toBeVisible();
 await page.getByLabel('Dimension',{exact:true}).selectOption('Strength');
 await page.getByRole('button',{name:'Search catalog'}).click();
 await expect(page.getByText('99 matches',{exact:true})).toBeVisible();
});



test('3D.4 Strength family note keeps original ID, saved drill and journal',async({page})=>{
 await page.goto(url);const id='v2:SRX-06-04';
 const existing={...seed,coachDrillFavorites:[id,'v2:ST-001']};
 await page.evaluate(existing=>{localStorage.setItem('TIP_COACH_PHASE2A_STATE',JSON.stringify(existing));localStorage.setItem('TIP_V3_STATE',JSON.stringify(existing));},existing);
 await page.goto('/#/drill/'+encodeURIComponent(id)+'/favorites');
 await expect(page.getByRole('heading',{name:'Rotational Power — Power Progression',exact:true})).toBeVisible();
 await expect(page.locator('.developed-score')).toContainText('4 × 3 preparation reps');
 await expect(page.getByText('Before you start',{exact:true})).toBeVisible();
 await page.getByRole('link',{name:'Add note'}).click();
 await page.getByRole('textbox',{name:/What would you like Coach/}).fill('Slow rehearsals finished in balance, no added speed.');
 await page.getByRole('button',{name:'Save to My Golf'}).click();
 await expect(page.getByText('Slow rehearsals finished in balance, no added speed.')).toBeVisible();
 const saved=await page.evaluate(()=>({coach:JSON.parse(localStorage.getItem('TIP_COACH_PHASE2A_STATE')),legacy:JSON.parse(localStorage.getItem('TIP_V3_STATE'))}));
 expect(saved.legacy).toEqual(existing);
 expect(saved.coach.journal.slice(1)).toEqual(existing.journal);
 expect(saved.coach.journal[0].activity.drillId).toBe(id);
 expect(saved.coach.coachDrillFavorites).toEqual(existing.coachDrillFavorites);
 expect(saved.coach.unknown).toEqual(existing.unknown);
});

test('4B metadata-driven Ask: context, first drill, original routes and no data writes',async({page})=>{
 await page.setViewportSize({width:320,height:568});await page.goto(url);
 const existing={...seed,coachDrillFavorites:['v2:SW-021','v2:SK-001']};
 await page.evaluate(existing=>{localStorage.setItem('TIP_COACH_PHASE2A_STATE',JSON.stringify(existing));localStorage.setItem('TIP_V3_STATE',JSON.stringify(existing));},existing);
 const before=await page.evaluate(()=>[localStorage.getItem('TIP_COACH_PHASE2A_STATE'),localStorage.getItem('TIP_V3_STATE')]);
 const ask=async(q)=>{await page.locator('#askTipQuery').fill(q);await page.getByRole('button',{name:'Ask TIP',exact:true}).click();};
 await ask('I keep slicing my driver to the right');
 await expect(page.locator('.drill-row').first()).toContainText('Driver Start Line');
 await expect(page.locator('.drill-row').first()).toContainText('Start here');
 await expect(page.locator('.drill-row').first()).toContainText('Practice goal:');
 await ask('My downhill putts go too far');await expect(page.locator('.drill-row').first()).toContainText('Downhill Lag');
 await ask('I keep three-putting');await expect(page.locator('.drill-row').first()).toContainText('Lag Ladder');
 await ask('I want gentle spine mobility at home');await expect(page.locator('.drill-row').first()).toContainText('Cat Cow');
 await ask('I want controlled core strength at home without weights in five minutes');
 await expect(page.locator('.drill-row').first()).toContainText('Dead Bug');
 await expect(page.getByText('Practice constraints: At home · 5 min or less · No added weight')).toBeVisible();
 await ask('I have five minutes at home for my slice');await expect(page.locator('.drill-row')).toHaveCount(0);
 await expect(page.getByText(/No drills match this search with those practice constraints/)).toBeVisible();
 await ask('I feel numbness in my hand');await expect(page.getByRole('heading',{name:'Start with professional advice'})).toBeVisible();await expect(page.locator('.drill-row')).toHaveCount(0);
 await ask('I hit my irons fat');await expect(page.locator('.drill-row').first()).toContainText('Brush After Ball');
 await page.locator('.drill-row').first().click();await expect(page.getByRole('heading',{name:'Brush After Ball',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:/Remove from saved drills/})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('link',{name:'← Ask TIP'}).click();await expect(page.locator('#askTipQuery')).toHaveValue('I hit my irons fat');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await expect(page.locator('.bottom-nav')).toHaveCount(0);
 expect(await page.evaluate(()=>[localStorage.getItem('TIP_COACH_PHASE2A_STATE'),localStorage.getItem('TIP_V3_STATE')])).toEqual(before);
});

test('4C coaching answer, optional clarification, detail return and immutable stored data',async({page})=>{
 await page.goto(url);
 await page.evaluate(seed=>{localStorage.setItem('TIP_V3_STATE',JSON.stringify(seed));localStorage.setItem('TIP_COACH_PHASE2A_STATE',JSON.stringify({...seed,coachDrillFavorites:['v2:SW-021']}));localStorage.setItem('tip7_v02','untouched');localStorage.setItem('tip9StateV2','untouched');},seed);
 await page.reload();
 const before=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
 const ask=async(q)=>{await page.locator('#askTipQuery').fill(q);await page.getByRole('button',{name:'Ask TIP',exact:true}).click();};
 await ask('I struggle with putting');
 await expect(page.getByRole('heading',{name:'One quick question'})).toBeVisible();
 await expect(page.locator('.drill-row')).toHaveCount(0);
 await page.getByRole('button',{name:'I miss short putts',exact:true}).click();
 const primary=page.locator('.primary-practice');
 await expect(primary).toHaveCount(1);
 await expect(primary).toContainText('Gate Putting Narrow');
 for(const label of ['Why this drill?','Your next step','Practice goal:','View drill'])await expect(primary).toContainText(label);
 await expect(page.locator('#askTipQuery')).toHaveValue('I struggle with putting');
 await primary.locator('.drill-row').click();
 await expect(page.getByRole('heading',{name:'Gate Putting Narrow',exact:true})).toBeVisible();
 await page.getByRole('link',{name:'← Ask TIP'}).click();
 await expect(primary).toContainText('Gate Putting Narrow');
 await expect(page.getByText('Your focus: I miss short putts')).toBeVisible();
 await page.getByRole('button',{name:'Change',exact:true}).click();
 await page.getByRole('button',{name:'I struggle to read the break'}).click();
 await expect(primary).toContainText('High/Low Read Drill');
 await ask('I am inconsistent with my irons');
 await page.getByRole('button',{name:/ground before the ball/}).click();
 await expect(primary).toContainText('Brush After Ball');
 await expect(primary).toContainText('Saved');
 await ask('My driver goes right');
 await page.getByRole('button',{name:'Contact varies across the clubface'}).click();
 await expect(primary).toContainText('Driver Contact Drill');
 await ask('Improve my putting');
 await page.getByRole('button',{name:/Not sure — show me a starting point/}).click();
 await expect(primary).toHaveCount(1);
 await expect(page.getByText('Starting with a general observation')).toBeVisible();
 await ask('I struggle with putting at home in five minutes');
 await page.getByRole('button',{name:'I miss short putts',exact:true}).click();
 await expect(page.locator('.drill-row')).toHaveCount(0);
 await expect(page.getByText(/Practice constraints: At home · 5 min or less/)).toBeVisible();
 await ask('I have knee pain and struggle with putting');
 await expect(page.getByRole('heading',{name:'Start with professional advice'})).toBeVisible();
 await expect(page.locator('.drill-row')).toHaveCount(0);
 await ask('I hit my irons fat');
 await expect(primary).toContainText('Brush After Ball');
 await expect(page.getByRole('heading',{name:'TIP Says'})).toBeFocused();
 for(const width of [320,375,390,430,768]){await page.setViewportSize({width,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();}
 expect(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)))).toEqual(before);
 await page.getByRole('link',{name:/^My Golf/}).click();
 await expect(page.getByRole('heading',{name:'Legacy circuit',exact:true})).toBeVisible();
 await expect(page.getByText('Previous note')).toBeVisible();
});

test('4D relevant practice connections are optional, stable and constraint-aware',async({page})=>{
 await page.goto(url);
 await page.evaluate(seed=>localStorage.setItem('TIP_V3_STATE',JSON.stringify(seed)),seed);
 await page.reload();
 const before=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
 const ask=async(q)=>{await page.locator('#askTipQuery').fill(q);await page.getByRole('button',{name:'Ask TIP',exact:true}).click();};
 await expect(page.locator('.tipos-handoff')).toHaveCount(0);
 await ask('I miss short putts');
 await expect(page.locator('.tipos-handoff')).toHaveCount(1);
 await expect(page.getByRole('link',{name:/Open TIP9 practice/})).toHaveAttribute('href','https://gavinolearygh.github.io/TIP9_v0.1/#coach=SK01&context=green');
 await page.locator('.drill-row').first().click();
 await expect(page.getByRole('link',{name:/Open TIP9 practice/})).toHaveAttribute('href','https://gavinolearygh.github.io/TIP9_v0.1/#coach=SK01&context=green');
 await page.getByRole('link',{name:'← Ask TIP'}).click();
 await ask('I hit my irons fat');
 await expect(page.getByRole('link',{name:/Open TIP9 practice/})).toHaveAttribute('href','https://gavinolearygh.github.io/TIP9_v0.1/#coach=SW03&context=range');
 await ask('I want controlled core strength at home without weights');
 await expect(page.getByRole('link',{name:/View TIP7 Foundation/})).toHaveAttribute('href','https://gavinolearygh.github.io/TIP7_v0.1/#coach=dead-bug');
 await ask('I want controlled core strength at home without weights in five minutes');
 await expect(page.locator('.tipos-handoff')).toHaveCount(0);
 await ask('I have knee pain');await expect(page.locator('.tipos-handoff')).toHaveCount(0);
 expect(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)))).toEqual(before);
});
