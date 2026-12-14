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
const page=await browser.newPage({viewport:{width:390,height:844},acceptDownloads:true});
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
    const tipsn=page.getByRole('region',{name:'TIPSN'});
    await tipsn.waitFor();
    assert.equal(await page.locator('#leaderboards + #tipsn').count(),1);
    assert.match(await tipsn.locator('#tipsn-stats').innerText(),/Ace Attempts\s+720/);
    assert.equal(await tipsn.locator('tbody tr').count(),4,'The recent feed has posted results only');
    assert.match(await tipsn.locator('#tipsn-closest').innerText(),/1\.5 ft/);
    await tipsn.getByRole('button',{name:'All Time'}).click();
    assert.match(await tipsn.locator('#tipsn-stats').innerText(),/Ace Attempts\s+1,731/);
    assert.match(await tipsn.locator('#tipsn-closest').innerText(),/0\.3 ft/);
    assert.equal(await tipsn.locator('tbody tr').count(),5);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390,'TIPSN should not overflow on mobile');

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
    console.log('Mobile Overview sync, TIPSN period tabs, posted-only highlights, Closest Call, and three card downloads passed.');
}finally{await browser.close();server.close();}
