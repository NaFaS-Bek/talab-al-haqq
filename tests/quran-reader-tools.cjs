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
    const rootLayout=await page.evaluate(()=>{
     const app=document.querySelector('#app'),bar=document.querySelector('.reading-tools'),main=document.querySelector('#screen');
     const toolbar=bar.getBoundingClientRect(),screen=main.getBoundingClientRect();
     return {areas:getComputedStyle(app).gridTemplateAreas,readingY:toolbar.bottom,mainY:screen.top};
    });
    assert.match(rootLayout.areas,/reading/,'Desktop grid retains the independent reading controls row');
    assert(rootLayout.readingY<=rootLayout.mainY+1,'Reading size controls remain above the content, not in an implicit trailing row');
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
  // Reproduce the reported short sura at desktop widths, including a low viewport.
  for(const [width,height] of [[1920,920],[1280,600],[390,800]]){
   const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',serviceWorkers:'block'});
   const page=await context.newPage(),errors=[];page.on('pageerror',err=>errors.push(err.message));
   await page.goto(base,{waitUntil:'networkidle'});
   await page.locator('#qSearchBtn').click();
   await page.locator('#search').fill('106:1');await page.locator('#search').press('Enter');
   await page.waitForSelector('[data-commentary="106:1"] a');
   const top=page.locator('#talab-scroll-top'),tools=page.locator('.q-tools'),details=page.locator('[data-reader-tools]');
   const summary=details.locator('summary');
   assert(!(await top.isVisible()),'Back to top is hidden at the start');
   assert.equal(await top.getAttribute('aria-label'),'К началу страницы');
   if(width>=1200){
    const heading=await page.locator('.q-reader-heading').boundingBox(),panel=await tools.boundingBox();
    assert(Math.abs(heading.y-panel.y)<3,'Tools begin alongside the reader heading');
   }
   await page.evaluate(()=>window.scrollTo(0,320));await top.waitFor({state:'visible'});
   if(width>=1200){
    const getLayout=()=>page.evaluate(()=>{const t=document.querySelector('.q-tools').getBoundingClientRect(),h=document.querySelector('#app > .top').getBoundingClientRect(),b=document.querySelector('#talab-scroll-top').getBoundingClientRect();return {y:scrollY,top:t.top,bottom:t.bottom,header:h.bottom,button:b.top};});
    const first=await getLayout();
    assert(first.top>=first.header && first.top-first.header<20,'Tools pin directly beneath the header');
    assert(first.bottom<=first.button,'Tools do not cover the back-to-top button');
    await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
    const last=await getLayout();
    assert(Math.abs(last.top-first.top)<4,'Tools remain pinned at the end of the sura');
    if(height===600){
     assert(await details.evaluate(el=>el.scrollHeight>el.clientHeight),'Low viewport has an independent scroll area');
     const before=await details.evaluate(el=>({pageY:scrollY,summary:el.querySelector('summary').getBoundingClientRect().top}));
     const panel=await tools.boundingBox();await page.mouse.move(panel.x+panel.width/2,panel.y+100);await page.mouse.wheel(0,280);
     await page.waitForFunction(()=>document.querySelector('[data-reader-tools]').scrollTop>0);
     const after=await details.evaluate(el=>({pageY:scrollY,summary:el.querySelector('summary').getBoundingClientRect().top}));
     assert.equal(after.pageY,before.pageY,'Panel scroll never moves the ayahs');
     assert(Math.abs(after.summary-before.summary)<3,'Panel heading stays visible while controls scroll');
    }
   }else{
    const nav=await page.locator('#nav').boundingBox(),button=await top.boundingBox();
    assert(button.y+button.height<=nav.y,'Mobile button stays above the bottom navigation');
    assert(!(await details.evaluate(el=>el.open)),'Mobile tools remain collapsible and in flow');
   }
   await top.click();await page.waitForFunction(()=>window.scrollY===0);
   await top.waitFor({state:'hidden'});
   assert.equal(await page.locator('[data-current-ayah]').getAttribute('data-current-ayah'),'106:1','Scroll does not change the selected ayah');
   await page.locator('[data-language="tg"]').click();
   await page.waitForSelector('[data-commentary="106:1"] a');
   await page.evaluate(()=>window.scrollTo(0,320));await top.waitFor({state:'visible'});
   assert.equal(await top.getAttribute('aria-label'),'Ба болои саҳифа');
   await page.locator('#themeBtn').click();
   await page.evaluate(()=>window.scrollTo(0,320));await top.waitFor({state:'visible'});
   await top.focus();await top.press('Enter');await page.waitForFunction(()=>window.scrollY===0);await top.waitFor({state:'hidden'});
   assert.deepEqual(errors,[]);await context.close();
  }
  // Shared i18n entry point also mounts the control on standalone lessons.
  for(const [path,label] of [['wudu-steps.html','К началу страницы'],['wudu-steps-tg.html','Ба болои саҳифа']]){
   const page=await browser.newPage({viewport:{width:390,height:800},reducedMotion:'reduce',serviceWorkers:'block'});
   await page.goto(base+path,{waitUntil:'networkidle'});
   const top=page.locator('#talab-scroll-top');assert.equal(await top.getAttribute('aria-label'),label);
   await page.evaluate(()=>window.scrollTo(0,700));await top.waitFor({state:'visible'});
   await top.click();await page.waitForFunction(()=>scrollY===0);await top.waitFor({state:'hidden'});
   assert(page.url().endsWith(path),'Scroll to top never navigates away from the lesson');await page.close();
  }
  console.log('PASS Quran reader tools: 5 widths, right placement, fold, responsive resize, bounds, catalog-derived jump, RU/TG, themes, exact Arabic, bookmark, progress, sticky panel, independent scroll, bilingual back to top');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
