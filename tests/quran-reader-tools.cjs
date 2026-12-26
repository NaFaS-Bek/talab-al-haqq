'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base='http://127.0.0.1:8765/';
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const width of [320,390,768,1280,1920]){
   const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',err=>errors.push(err.message));
   await page.goto(base,{waitUntil:'networkidle'});
   await page.locator('#qSearchBtn').click();
   await page.locator('#search').fill('113:4');await page.locator('#search').press('Enter');
   await page.waitForSelector('[data-commentary="113:4"] a');
   const original=await page.locator('[data-current-ayah] .arabic').textContent();
   const details=page.locator('[data-reader-tools]'), summary=details.locator('summary');
   const fit=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2);
   assert.equal(await details.evaluate(el=>el.open),width>=1200);
   if(width>=1200){
    const reader=await page.locator('.q-reader-main').boundingBox(),tools=await page.locator('.q-tools').boundingBox();
    assert(reader.x+reader.width<=tools.x,'Tools located to the right of reader');
   }else{
    assert(!(await page.locator('#q-jump-surah').isVisible()),'Collapsed settings are hidden');
    if(width===390)await page.screenshot({path:'navigation-reader-tools-390-collapsed.png',fullPage:true});
    await summary.click();
   }
   assert(await fit(),'Reader and tools fit '+width);
   assert.equal(await page.locator('#q-jump-surah').inputValue(),'113');
   assert.equal(await page.locator('#q-jump-verse').inputValue(),'4');
   const catalogCount=await page.evaluate(()=>quranIndex().length);
   assert.equal(await page.locator('#q-jump-surah option').count(),catalogCount);
   assert.equal(await page.locator('#q-jump-verse').getAttribute('max'),'5');
   await page.locator('#q-jump-verse').fill('6');
   assert.equal(await page.locator('#q-jump-verse').evaluate(el=>el.checkValidity()),false);
   await page.locator('#q-jump-form button[type=submit]').click();
   assert.equal(await page.locator('[data-current-ayah]').getAttribute('data-current-ayah'),'113:4');
   await page.locator('#q-jump-surah').selectOption('104');
   assert.equal(await page.locator('#q-jump-verse').inputValue(),'1');
   assert.equal(await page.locator('#q-jump-verse').getAttribute('max'),'9');
   await page.locator('#q-jump-verse').fill('3');
   await page.locator('#q-jump-form button[type=submit]').click();
   await page.waitForSelector('[data-commentary="104:3"] a');
   assert.equal(await page.locator('[data-current-ayah]').getAttribute('data-current-ayah'),'104:3');
   if(width<1200)await summary.click();
   await page.locator('#q-jump-surah').selectOption('113');
   await page.locator('#q-jump-verse').fill('4');
   await page.locator('#q-jump-verse').press('Enter');
   await page.waitForSelector('[data-commentary="113:4"] a');
   assert.equal(await page.locator('[data-current-ayah] .arabic').textContent(),original);
   if(width<1200)await summary.click();
   await page.locator('#q-reader-size').selectOption('large');
   await page.locator('#q-reader-mode').selectOption('compact');
   assert(await fit(),'Large type must fit '+width);
   assert(!(await page.locator('[data-commentary]').isVisible()));
   await page.locator('#q-reader-mode').selectOption('study');
   await page.locator('#q-reader-size').selectOption('normal');
   await page.locator('[data-q-bookmark="113:4"]').click();
   assert.equal(await page.locator('[data-q-bookmark="113:4"]').getAttribute('aria-pressed'),'true');
   if(width===1280||width===390)await page.screenshot({path:'navigation-reader-tools-'+width+'-dark.png',fullPage:true});
   await page.locator('[data-language="tg"]').click();
   await page.waitForSelector('[data-commentary="113:4"] a');
   assert.match(await summary.textContent(),/Абзорҳои қироат/);
   assert.equal(await page.locator('[data-current-ayah] .arabic').textContent(),original);
   await page.locator('#themeBtn').click();
   if(width<1200)await summary.click();
   assert(await fit(),'Light/Tajik reader and tools must fit '+width);
   if(width<=480){
    const select=await page.locator('#q-reader-mode').boundingBox();
    const settings=await page.locator('.q-reader-settings').boundingBox();
    assert(select.width>=settings.width-2,'Full-width mode field prevents Tajik label clipping');
   }
   if(width===1280||width===390)await page.screenshot({path:'navigation-reader-tools-'+width+'-tg-light.png',fullPage:true});
   await page.locator('.q-tools-progress').click();
   await page.locator('.personal-progress').waitFor();
   assert.equal(await page.locator('.progress-bookmarks [data-q-open-saved="113:4"]').count(),1);
   await page.locator('.progress-bookmarks [data-q-open-saved="113:4"]').click();
   await page.waitForSelector('[data-commentary="113:4"] a');
   assert.equal(await page.locator('[data-current-ayah] .arabic').textContent(),original);
   if(width===1280){
    await page.setViewportSize({width:390,height:900});
    await page.waitForFunction(()=>!document.querySelector('[data-reader-tools]').open);
    await page.setViewportSize({width:1280,height:900});
    await page.waitForFunction(()=>document.querySelector('[data-reader-tools]').open);
   }
   assert.deepEqual(errors,[]);await context.close();
  }
  console.log('PASS Quran reader tools: 5 widths, right placement, fold, responsive resize, bounds, catalog-derived jump, RU/TG, themes, exact Arabic, bookmark and progress');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
