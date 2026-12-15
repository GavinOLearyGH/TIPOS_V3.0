import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
const {chromium}=await import(process.env.TIP_PLAYWRIGHT_MODULE||'@playwright/test');
const root=resolve(fileURLToPath(new URL('../',import.meta.url)));
const server=createServer(async (req,res)=>{
    try{
        let pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
        if(pathname.endsWith('/'))pathname+='index.html';
        const file=resolve(root,'.'+pathname);
        if(!file.startsWith(root+'/'))throw Error();
        const mime={'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.webp':'image/webp'};
        const bytes=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)]??'application/octet-stream'});res.end(bytes);
    }catch{res.writeHead(404);res.end();}
}).listen(0,'127.0.0.1');
await new Promise(resolve=>server.once('listening',resolve));
const host='http://127.0.0.1:'+server.address().port;
const packaged=process.env.TIP_CHROMIUM_PACKAGE?(await import(process.env.TIP_CHROMIUM_PACKAGE)).default:null;
const browser=await chromium.launch({executablePath:packaged?await packaged.executablePath():undefined,headless:true,args:packaged?.args??['--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});
const page=await context.newPage();
const errors=[];page.on('pageerror',e=>errors.push(String(e)));
try{
    await page.goto(host+'/daily-challenge/admin/#overview');
    const section=page.locator('#scoring-highlights');
    await section.getByRole('heading',{name:'Scoring highlights'}).waitFor();
    const metric=label=>section.locator('.performance-metric').filter({has:page.getByText(label,{exact:true})}).locator('strong').textContent();
    assert.equal(await metric('Ace attempts'),'720');assert.equal(await metric('Eagles'),'5');
    const period=page.getByRole('group',{name:'Overview reporting period'});
    await period.getByRole('button',{name:'All Time'}).click();
    assert.equal(await metric('Ace attempts'),'1,731');assert.equal(await metric('Eagles'),'8');
    assert.equal(await page.locator('#chart button').count(),5);
    assert.equal(await section.locator('tbody tr').count(),8);
    assert.match(await section.getByRole('status').innerText(),/62 confirmed.*8 ambiguous/);
    await section.getByLabel('Play type').selectOption('event');
    assert.equal(await metric('Ace attempts'),'6');
    await section.getByLabel('Play type').selectOption('retry');
    assert.equal(await metric('Par-3 ace rate'),'—');
    await section.getByLabel('Play type').selectOption('eighteen');
    assert.equal(await metric('Eagles'),'1');
    await period.getByRole('button',{name:'Today',exact:true}).click();
    assert.equal(await metric('Eagles'),'0');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390,'Overview should not overflow on mobile');
    await page.goto(host+'/daily-challenge/');
    const tipsn=page.getByRole('region',{name:'TGN'});
    await tipsn.waitFor();
    assert.equal(await page.locator('#leaderboards + #tgn').count(),1);
    const tgnToday=tipsn.getByRole('button',{name:'Today',exact:true});
    assert.equal(await tgnToday.getAttribute('aria-pressed'),'true');
    const dailyStories=tipsn.locator('#tipsn-feed > li:not(.tgn-tipmas-news)');
    assert.equal(await dailyStories.count(),0);
    await tipsn.getByRole('button',{name:'Last 7 Days',exact:true}).click();
    assert.match(await tipsn.locator('#tipsn-stats').innerText(),/Ace Attempts\s+720/);
    assert.match(await tipsn.innerText(),/TIP GOLF NEWS/);
    assert.match(await tipsn.locator('#tipsn-stats').innerText(),/Shots taken\s+8,617/);
    assert.match(await tipsn.locator('#tipsn-stats').innerText(),/Birdies\s+385/);
    assert.doesNotMatch(await tipsn.innerText(),/Ace attempts count par-3 tee shots/);
    assert.equal(await dailyStories.count(),32,'The recent feed includes the archive’s posted qualifying stories');
    const watch=tipsn.getByRole('complementary',{name:'Pin Watch'});
    assert.match(await watch.innerText(),/No tee shots posted today yet/);
    assert.match(await watch.locator('#pin-watch-mark').innerText(),/Yesterday’s mark to beat · Sample\s+4\.0 ft/);
    const key=await page.evaluate(async()=>{
        const {dayKey,aceKey}=await import('/daily-challenge/core/daily-client.mjs');
        const day=dayKey(),yesterday=new Date(Date.parse(day+'T12:00:00Z')-86400000).toISOString().slice(0,10);
        localStorage.setItem(aceKey(yesterday),JSON.stringify({name:'Yesterday Golfer',outcome:'in-play',status:'completed',hole:9,mm:1220,ace:false}));
        localStorage.setItem(aceKey(day),JSON.stringify({name:null,outcome:'in-play',status:'completed',hole:6,mm:1,ace:false}));
        window.dispatchEvent(new Event('focus'));
        return aceKey(day);
    });
    assert.doesNotMatch(await watch.locator('#pin-watch-mark').innerText(),/Sample/);
    await tipsn.getByRole('button',{name:'Today',exact:true}).click();
    assert.match(await tipsn.locator('#tipsn-stats').innerText(),/Shots taken\s+415/);
    assert.match(await tipsn.locator('#tipsn-stats').innerText(),/Ace Attempts\s+38/);
    assert.match(await tipsn.locator('#tipsn-stats').innerText(),/Birdies\s+13/);
    assert.equal(await dailyStories.count(),0);
    assert.match(await watch.locator('#pin-watch-mark').innerText(),/4\.0 ft · Yesterday Golfer/);
    assert.match(await watch.innerText(),/No tee shots posted today yet/);
    const second=await page.context().newPage();
    await second.goto(host+'/daily-challenge/');
    const post=(mm,ace)=>second.evaluate(({key,mm,ace})=>{
        localStorage.setItem(key,JSON.stringify({name:'Today Golfer',outcome:'in-play',status:'completed',hole:6,mm,ace}));
    },{key,mm,ace});
    await post(750,false);
    await watch.getByText('2.5 ft',{exact:true}).waitFor();
    await post(467,false);
    await watch.getByText('1.5 ft',{exact:true}).waitFor();
    assert.match(await watch.innerText(),/inside yesterday’s mark/);
    await tipsn.getByRole('button',{name:'All Time'}).click();
    assert.match(await tipsn.locator('#tipsn-stats').innerText(),/Ace Attempts\s+1,731/);
    assert.match(await tipsn.locator('#tipsn-stats').innerText(),/Shots taken\s+18,867/);
    assert.match(await tipsn.locator('#tipsn-stats').innerText(),/Birdies\s+669/);
    await watch.getByText('1.5 ft',{exact:true}).waitFor();
    assert.equal(await dailyStories.count(),56);
    await post(0,true);
    await watch.getByText('Ace today',{exact:true}).waitFor();
    assert.match(await watch.locator('#pin-watch-mark').innerText(),/4\.0 ft/);
    assert.equal(await dailyStories.count(),56);
    await second.close();
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390,'TGN should not overflow on mobile');

    await page.goto(host+'/daily-challenge/?reactions=demo#leaderboards');
    const board=page.locator('#leaderboards');
    await board.getByText('Today Golfer',{exact:true}).waitFor();
    assert.equal(await board.getByRole('columnheader',{name:'React',exact:true}).count(),0);
    assert.equal(await board.getByRole('button',{name:/React to|Tip the Cap/}).count(),0);
    assert.equal(await page.locator('#leaderboard-reaction-tray').count(),0);
    const yesterdayButton=board.getByRole('button',{name:'Yesterday',exact:true});
    await yesterdayButton.click();
    assert.equal(await yesterdayButton.getAttribute('aria-pressed'),'true');
    assert.equal(await board.getByRole('columnheader',{name:'React',exact:true}).count(),0);

    await page.goto(host+'/daily-challenge/?tgn=demo#tgn');
    await tipsn.getByText('Today demo · Includes a verified replay',{exact:true}).waitFor();
    const sampleStory=tipsn.locator('#tipsn-feed > li').filter({hasText:'Replay example'});
    const sampleDetails=sampleStory.locator('details');
    assert.equal(await sampleDetails.getAttribute('open'),null);
    await sampleStory.locator('summary').press('Enter');
    assert.match(await sampleDetails.innerText(),/19\.4 ft.*Putter/s);
    assert.match(await sampleStory.innerText(),/Play 3 · No\. 12/);
    assert.match(await sampleStory.innerText(),/3 on a par 5/);
    assert.equal(await sampleStory.locator('.tgn-details-icon').count(),1);
    const albatross=tipsn.locator('#tipsn-feed > li').filter({hasText:'Sample Taylor'});
    await albatross.locator('.tgn-details-icon').click();
    assert.match(await albatross.locator('.tgn-shot-details').innerText(),/218 yds.*3 Wood/s);
    const streak=tipsn.locator('#tipsn-feed > li').filter({hasText:'Sample Jordan'});
    assert.equal(await streak.locator('.tgn-details-icon').count(),1);
    await streak.locator('summary').press('Enter');
    assert.match(await streak.locator('.tgn-shot-details').innerText(),/No\. 7.*3 on a par 4.*No\. 8.*4 on a par 5.*No\. 9.*2 on a par 3/s);
    const round=tipsn.locator('#tipsn-feed > li').filter({hasText:'Round of the Day'});
    await round.locator('summary').press('Enter');
    assert.match(await round.innerText(),/67 \(−3\) · Bogey-free/);
    assert.equal(await round.locator('.tgn-round-scorecard dt').count(),18);
    assert.match(await tipsn.getByRole('link',{name:'View TIPmas',exact:true}).getAttribute('href'),/events\/series\.html\?series=/);
    assert.equal(await tipsn.locator('#tipsn-feed > li').count(),8);
    await tipsn.getByRole('button',{name:'Last 7 Days',exact:true}).click();
    assert.equal(await sampleStory.count(),0);

    await page.goto(host+'/daily-challenge/?tgn=tipmas#tgn');
    await tipsn.getByText('TIPmas rehearsal · Sample event results',{exact:true}).waitFor();
    assert.match(await tipsn.getByRole('link',{name:'View final standings'}).getAttribute('href'),/view=tournament/);
    await tipsn.getByRole('button',{name:'Last 7 Days',exact:true}).click();
    const aceLink=tipsn.getByRole('link',{name:'View Day 3 leaderboard'});
    assert.equal(await aceLink.count(),0);
    await tipsn.getByRole('button',{name:'All Time'}).click();
    assert.match(await aceLink.getAttribute('href'),/view=board&day=3/);
    assert.equal(await tipsn.getByText('Sample Sam',{exact:false}).count(),0);
    assert.equal(await tipsn.locator('.tgn-tipmas-news').count(),3);
    assert.match(await tipsn.locator('#tipsn-stats').innerText(),/Aces\s+0/);

    for(const [kind,label,query,hole,score] of [
        ['ace','Ace','aceCardDemo=1',6,/Hole in one/i],
        ['eagle','Eagle','scoreCardDemo=eagle',2,/3 on a Par 5/i],
        ['albatross','Albatross','scoreCardDemo=albatross',2,/2 on a Par 5/i]
    ]){
        await page.goto(host+'/daily-challenge/course/play.html?hole='+hole+'&'+query);
        const dialog=page.getByRole('dialog',{name:label+' Card'});
        await dialog.waitFor({timeout:17000});
        assert.match(await dialog.locator('#ace-card-summary').textContent(),score);
        await dialog.getByRole('textbox',{name:/Name on card/}).fill('Test Golfer');
        assert.match(await dialog.locator('#ace-card-summary').textContent(),/Test Golfer/);
        const [png]=await Promise.all([page.waitForEvent('download'),dialog.getByRole('button',{name:'Save Card'}).click()]);
        assert.equal(png.suggestedFilename(),'springhaven-'+kind+'-demo.png');
        assert.equal(await page.evaluate(()=>localStorage.getItem('springhaven-last-ace-card:v1')),null);
        await dialog.getByRole('button',{name:'Close '+label+' Card'}).click();
        assert.equal(await dialog.isVisible(),false);
    }
    assert.deepEqual(errors,[]);
    console.log('Mobile Overview sync, TGN period tabs, posted-only highlights, Pin Watch, leaderboard cleanup, and three card downloads passed.');
}finally{await browser.close();server.close();}
