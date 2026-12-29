'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base='http://127.0.0.1:8765/';
const options=['error','complaint','suggestion'];
(async()=>{
 const browser=await chromium.launch();
 try {
  for(const width of [320,390,1280]){
   const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'});
   const errors=[];page.on('pageerror',err=>errors.push(err.message));
   const dialog=page.locator('#talab-feedback-dialog');
   async function check(trigger,lang,expectedPath,expectedAnchor='',ayah=''){
    const label=lang==='tg'?'Алоқаи бозгашт':'Обратная связь';
    assert.equal(await trigger.getAttribute('aria-label'),label);
    await trigger.click();
    assert(await dialog.isVisible());
    assert.equal(await dialog.locator('h2').textContent(),label);
    const links=dialog.locator('[data-feedback-kind]');
    assert.deepEqual(await links.evaluateAll(xs=>xs.map(x=>x.dataset.feedbackKind)),options);
    const subjects=[];
    for(const entry of await links.all()){
     const url=new URL(await entry.getAttribute('href'));
     assert.equal(url.protocol,'mailto:');assert.equal(url.pathname,'talabalhaqq.support@gmail.com');
     subjects.push(url.searchParams.get('subject'));
     assert(url.searchParams.get('body').includes(expectedPath+expectedAnchor));
     assert(!url.searchParams.get('body').includes('secret='));
     if(ayah)assert(url.searchParams.get('body').includes(ayah));
    }
    assert.equal(new Set(subjects).size,3);
    assert.equal(await dialog.locator('a[href="mailto:talabalhaqq.support@gmail.com"]').count(),1);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'detached'});
    assert(await trigger.evaluate(e=>document.activeElement===e));
   }
   await page.goto(base+'?secret=hidden');
   await page.locator('#screen .hero h1').waitFor();
   await page.locator('#talab-lang-switch [data-language="ru"]').click();
   await check(page.locator('.report-error'),'ru',base);
   await page.locator('#qSearchBtn').click();
   await page.locator('#search').fill('1:7');
   await page.locator('#search').press('Enter');
   await page.locator('[data-current-ayah="1:7"]').waitFor();
   await check(page.locator('.report-error'),'ru',base,'','1:7');
   await page.locator('#talab-lang-switch [data-language="tg"]').click();
   await check(page.locator('.report-error'),'tg',base,'','1:7');
   for(const lang of ['ru','tg']){
    const file='salah-comparison'+(lang==='tg'?'-tg':'')+'.html';
    await page.goto(base+file+'?secret=hidden#nizari');
    await check(page.locator('#talab-static-report'),lang,base+file,'#nizari');
   }
   assert.deepEqual(errors,[]);
   await page.close();
  }
  const context=await browser.newContext({javaScriptEnabled:false,serviceWorkers:'block'});
  const page=await context.newPage();await page.goto(base);
  assert.equal(await page.locator('.report-error').getAttribute('href'),'mailto:talabalhaqq.support@gmail.com');
  await context.close();
  console.log('PASS RU/TG feedback across homepage, Quran verse, static lessons, 320/390/1280px, focus, Escape and safe no-JS mailto fallback');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
