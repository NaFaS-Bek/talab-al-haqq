'use strict';
// Regression for the desktop transition from the main library to standalone lessons.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const base='http://127.0.0.1:8765/';
const pages=fs.readdirSync('.').filter(file=>file.endsWith('.html')&&file!=='index.html').sort();
const widths=[320,375,390,768,1024,1280,1440,1920];

(async()=>{
 const browser=await chromium.launch({headless:true});
 const results=[];
 try{
  for(const width of widths){
   const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});
   const page=await context.newPage();
   for(const file of pages){
    const response=await page.goto(base+file,{waitUntil:'domcontentloaded'});
    assert.equal(response?.status(),200,file);
    await page.evaluate(()=>document.fonts.ready);
    const layout=await page.evaluate(()=>{
     const main=document.querySelector('main'),reading=main.querySelector('.lesson-content'),toc=main.querySelector('.lesson-toc');
     const r=reading.getBoundingClientRect(),t=toc.getBoundingClientRect();
     const anchors=[...toc.querySelectorAll('a[href^="#"]')];
     return {scroll:document.documentElement.scrollWidth,main:main.clientWidth,reading:r.width,readingRight:r.right,toc:t.width,tocLeft:t.left,tocRight:t.right,tocDisplay:getComputedStyle(toc).display,tocPosition:getComputedStyle(toc).position,
      invalid:anchors.filter(a=>!document.getElementById(a.hash.slice(1))).map(a=>a.hash),links:anchors.length};
    });
    assert(layout.scroll<=width+2,`Horizontal overflow: ${file} at ${width}px`);
    assert(layout.links>=2,file+' must have a meaningful contents list');
    assert.deepEqual(layout.invalid,[],file+' has broken contents targets');
    if(width>=1200){
     assert(layout.main>=Math.min(width,1320)-2,file+' desktop layout is too narrow');
     assert(layout.reading<=980.1 && layout.reading>=800,file+' desktop reading span');
     assert(layout.toc>=220 && layout.tocLeft>=layout.readingRight && layout.tocRight<=width+1,file+' contents overlap');
     assert.equal(layout.tocPosition,'sticky');
    }else{
     assert.equal(layout.tocDisplay,'none',file+' contents should not consume narrow-screen space');
     assert(layout.reading>0&&layout.reading<=width);
    }
    results.push({file,width});
   }
   await page.goto(base,{waitUntil:'domcontentloaded'});
   for(const language of ['ru','tg']){
    if(language==='tg')await page.locator('#talab-lang-switch [data-language="tg"]').click();
    await page.locator('#nav [data-tab="home"]').click();
    await page.locator('.hero.hero-library').waitFor();
    const home=await page.locator('.hero.hero-library').boundingBox();
    await page.locator('.hero [data-beginner]').click();
    await page.locator('.beginner-overview').waitFor();
    const beginner=await page.locator('.beginner-overview').boundingBox();
    const phase=await page.locator('.beginner-phase').first().boundingBox();
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Beginner overflow '+width+' '+language);
    assert(Math.abs(home.width-beginner.width)<=2,'Beginner card shrinks library width');assert(Math.abs(home.width-phase.width)<=2,'Beginner list shrinks library width');
   }
   await context.close();
  }
  // Breakpoint edges: tablet-to-desktop navigation change, and the wide lesson TOC threshold.
  const boundary=await browser.newPage({serviceWorkers:'block'});
  for(const width of [999,1000,1199,1200]){
   await boundary.setViewportSize({width,height:900});
   await boundary.goto(base,{waitUntil:'domcontentloaded'});
   await boundary.locator('.hero.hero-library').waitFor();
   const home=await boundary.locator('.hero.hero-library').boundingBox();
   await boundary.locator('.hero [data-beginner]').click();
   const beginner=await boundary.locator('.beginner-overview').boundingBox();
   assert(Math.abs(home.width-beginner.width)<=2&&Math.abs(home.x-beginner.x)<=2,'Width/alignment differs at '+width);
   await boundary.goto(base+'wudu-steps.html',{waitUntil:'domcontentloaded'});
   assert.equal(await boundary.locator('.lesson-toc').isVisible(),width>=1200);
   assert(await boundary.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Wudu breakpoint overflow '+width);
  }
  await boundary.close();
  // Real click, sticky behavior and beginner completion on the wide lesson, in both languages.
  const page=await browser.newPage({viewport:{width:1440,height:900},serviceWorkers:'block'});
  for(const file of ['wudu-steps.html','wudu-steps-tg.html']){
   await page.goto(base+file+'?from=beginner',{waitUntil:'domcontentloaded'});
   const completion=page.locator('.lesson-content > #beginner-lesson-end');
   assert.equal(await completion.count(),1,'Completion must remain in reading column');
   const toc=page.locator('.lesson-toc');
   await toc.locator('a[href="#doubts"]').click();
   await page.waitForURL(url=>url.hash==='#doubts');
   await page.waitForFunction(()=>Math.abs(document.querySelector('.lesson-toc').getBoundingClientRect().top-24)<2);
   assert(await toc.isVisible(),'Contents remain visible while scrolling');
  }
  await page.goto(base+'stories.html',{waitUntil:'domcontentloaded'});
  await page.locator('#story-search').fill('неизвестный-запрос-без-результата');
  assert.equal(await page.locator('.lesson-toc li:visible').count(),0,'Filtered-out stories must not remain in desktop contents');
  await page.locator('#story-reset').click();
  assert.equal(await page.locator('.lesson-toc li:visible').count(),18,'Reset restores contents');
  await page.close();
  const noJs=await browser.newContext({javaScriptEnabled:false,viewport:{width:1440,height:900}});
  const offlinePage=await noJs.newPage();
  await offlinePage.goto(base+'wudu-steps.html');
  assert(await offlinePage.locator('.lesson-toc').isVisible(),'Static contents must work without JavaScript');
  assert.equal(await offlinePage.locator('.lesson-toc a[href="#doubts"]').getAttribute('href'),'#doubts');
  await noJs.close();
  console.log('PASS lesson widths:',results.length,'standalone page/viewport checks; both beginner languages, sticky contents and no-JS navigation');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
