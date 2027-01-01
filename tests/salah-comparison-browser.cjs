'use strict';
const {clickNav}=require('./navigation-action.cjs');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const data=require('../docs/salah-comparison-draft.json');
const base=process.env.SALAH_URL||'http://127.0.0.1:8765/';
(async()=>{
 const browser=await chromium.launch();
 try {
  for(const width of [390,1199,1200,1440]){
   const page=await browser.newPage({viewport:{width,height:900},serviceWorkers:'block'});
   const errors=[];page.on('pageerror',err=>errors.push(err.message));
   for(const lang of ['ru','tg']){
    const suffix=lang==='tg'?'-tg':'';
    await page.goto(base+'salah-steps'+suffix+'.html');
    await page.locator('#differences a[href="salah-comparison'+suffix+'.html"]').click();
    await page.waitForURL('**/salah-comparison'+suffix+'.html');
    assert.equal(await page.locator('html').getAttribute('lang'),lang);
    assert.equal(await page.locator('.comparison-block').count(),39);
    assert.equal(await page.locator('#sources li').count(),19);
    for(const s of data.sections){
     assert.equal(await page.locator('#'+s.id+' > h2').textContent(),s.title[lang]);
     for(const b of s.blocks){
      const el=page.locator('#'+s.id+'-'+b.id);
      assert.equal(await el.locator(':scope > p').first().textContent(),b[lang]);
      assert.deepEqual(await el.locator('a').evaluateAll(a=>a.map(x=>x.getAttribute('href'))),b.sources.map(i=>data.sources[i].url));
     }
    }
    assert.equal(await page.locator('.lesson-toc').isVisible(),width>=1200);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Horizontal overflow '+width+' '+lang);
    await page.locator('.comparison-nav a[href="#nizari"]').click();
    await page.waitForURL(url=>url.hash==='#nizari');
    assert.equal(await page.locator('#nizari .comparison-block').count(),4);
    const target=lang==='ru'?'tg':'ru';
    await page.locator('#talab-lang-switch [data-language="'+target+'"]').click();
    await page.waitForURL(url=>url.pathname.endsWith('salah-comparison'+(target==='tg'?'-tg':'')+'.html')&&url.hash==='#nizari');
   }
   assert.deepEqual(errors,[]);
   await page.close();
  }
  for(const lang of ['ru','tg']){
   const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
   await page.goto(base);
   await page.locator('#talab-lang-switch [data-language="'+lang+'"]').click();
   await clickNav(page,'library');
   await page.locator('[data-knowledge-group="education"]').click();
   await page.locator('[data-education-topic="prayer"]').click();
   const suffix=lang==='tg'?'-tg':'';
   const entry=page.locator('a[href="salah-comparison'+suffix+'.html"]');
   assert.equal(await entry.count(),1);
   await entry.click();
   await page.waitForURL('**/salah-comparison'+suffix+'.html');
   await page.close();
  }
  console.log('PASS 39 bilingual content blocks with original sources, mobile and desktop widths, prayer navigation, Nizari jump and language-switch anchor');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
