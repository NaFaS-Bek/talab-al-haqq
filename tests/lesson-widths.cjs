'use strict';
const {clickNav}=require('./navigation-action.cjs');
// Regression for the desktop transition from the main library to standalone lessons.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const base='http://127.0.0.1:8765/';
const pages=fs.readdirSync('.').filter(file=>file.endsWith('.html')&&file!=='index.html').sort();
const widths=[320,375,390,768,1024,1280,1440,1920];
// A lazy course load replaces the beginner DOM. Wait for the complete
// route and measure all visible elements in one browser task so a rerender
// cannot detach a locator between waitFor() and boundingBox().
async function measureRoute(page,selectors,courseReady=false){
 const handle=await page.waitForFunction(({selectors,courseReady})=>{
  if(courseReady && document.querySelectorAll('[data-course-stage]').length!==9)return false;
  // clickNav closes the desktop drawer, whose 280 ms CSS transition also
  // changes the content width. Measure the settled reading layout, not a
  // frame where the home/lesson width is still in motion.
  const toggle=document.querySelector('#drawerToggle'),drawer=document.querySelector('#sectionDrawer');
  if(toggle&&getComputedStyle(toggle).display!=='none'){
   if(toggle.getAttribute('aria-expanded')!=='false'||(drawer&&!drawer.inert))return false;
   // Force the current style before observing CSS transitions. This also
   // works with reduced motion and the earlier non-pushing drawer.
   getComputedStyle(document.body).marginLeft;
   if([document.body,toggle,drawer].filter(Boolean).some(el=>el.getAnimations().some(a=>a.playState==='running'||a.pending)))return false;
  }
  const boxes=selectors.map(selector=>{
   const node=document.querySelector(selector);
   if(!node||!node.isConnected||getComputedStyle(node).visibility==='hidden')return null;
   const {x,y,width,height}=node.getBoundingClientRect();
   return width>0&&height>0?{x,y,width,height}:null;
  });
  return boxes.every(Boolean)?{boxes,scroll:document.documentElement.scrollWidth}:false;
 },{selectors,courseReady});
 try{return await handle.jsonValue();}finally{await handle.dispose();}
}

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
    await clickNav(page,'home');
    const {boxes:[home]}=await measureRoute(page,['.hero.hero-library']);
    await page.locator('.hero [data-beginner]').click();
    const {boxes:[beginner,phase],scroll}=await measureRoute(page,['.beginner-overview','.beginner-phase'],true);
    assert(home&&beginner&&phase,'Missing route geometry '+width+' '+language);
    assert(scroll<=width+2,'Beginner overflow '+width+' '+language);
    assert(Math.abs(home.width-beginner.width)<=2,'Beginner card shrinks library width '+width+' '+language);assert(Math.abs(home.width-phase.width)<=2,'Beginner list shrinks library width '+width+' '+language);
   }
   await context.close();
  }
  // Breakpoint edges: tablet-to-desktop navigation change, and the wide lesson TOC threshold.
  const boundary=await browser.newPage({serviceWorkers:'block'});
  for(const width of [999,1000,1199,1200]){
   await boundary.setViewportSize({width,height:900});
   await boundary.goto(base,{waitUntil:'domcontentloaded'});
   const {boxes:[home]}=await measureRoute(boundary,['.hero.hero-library']);
   await boundary.locator('.hero [data-beginner]').click();
   const {boxes:[beginner]}=await measureRoute(boundary,['.beginner-overview'],true);
   assert(home&&beginner,'Missing breakpoint route geometry '+width);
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
