'use strict';
const {clickNav}=require('./navigation-action.cjs');
// Visual and interaction regressions for the library design; no content mutations.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try {
  for(const width of [320,390,768,1280,1920]){
   const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});
   const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:8765/',{waitUntil:'networkidle'});
   await page.locator('.hero h1').waitFor({state:'visible'});
   const fit=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2);
   assert(await fit(),'Home overflow: '+width);
   await page.emulateMedia({reducedMotion:'reduce'});
   const motion=()=>page.locator('#nav [data-tab="home"]').evaluate(el=>getComputedStyle(el).transitionDuration.split(',').map(x=>parseFloat(x)));
   assert((await motion()).every(n=>n===0),'No new nav transition with reduced motion');
   await page.emulateMedia({reducedMotion:'no-preference'});
   assert((await motion()).some(n=>n>0&&n<=0.15),'Short nav transition in default mode');

   assert.equal(await page.locator('#navMore').isVisible(),width<1000);
   assert.equal(await page.locator('#nav [data-tab="names"]').isVisible(),false);
   assert.equal(await page.locator('#drawerToggle').isVisible(),width>=1000);
   if(width>=1000){
    await page.locator('#drawerToggle').click();
    assert(await page.locator('#sectionDrawer [data-drawer-tab=names]').isVisible());
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#drawerToggle').getAttribute('aria-expanded'),'false');
   }
   if(width<1000){
    await page.locator('#navMore').click();
    assert.equal(await page.locator('#navMore').getAttribute('aria-expanded'),'true');
    assert(await page.locator('#nav [data-tab="names"]').isVisible());
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#navMore').getAttribute('aria-expanded'),'false');
   }
   assert.equal(await page.locator('#screen .hero [data-tab="quran"]').count(),1);
   if([390,1280].includes(width)) await page.screenshot({path:`navigation-redesign-home-${width}-dark.png`,fullPage:true});
   await page.locator('#themeBtn').click();
   assert(await page.locator('body').evaluate(el=>el.classList.contains('light')));
   assert(await fit(),'Light home overflow: '+width);
   if([390,1280].includes(width)) await page.screenshot({path:`navigation-redesign-home-${width}-light.png`,fullPage:true});
   await page.locator('#qSearchBtn').click();
   assert.equal(await page.locator('#search').evaluate(el=>el===document.activeElement),true);
   await page.locator('#search').fill('113:4');await page.locator('#search').press('Enter');
   await page.waitForSelector('[data-commentary="113:4"] a');
   const verse=page.locator('[data-current-ayah] .verse-arabic');const initial=await verse.textContent();
   assert(await fit(),'Reader overflow: '+width);
   assert.equal(await page.locator('[data-reader-tools]').evaluate(el=>el.open),width>=1200);
   if(width<1200)await page.locator('[data-reader-tools] summary').click();
   assert.equal(await page.locator('#q-reader-mode').inputValue(),'study');
   assert(await page.locator('[data-commentary]').isVisible());
   await page.locator('#q-reader-mode').selectOption('compact');
   assert(!(await page.locator('[data-commentary]').isVisible()));
   assert(await page.locator('[data-current-ayah] .verse-translation').isVisible());
   await page.locator('#q-reader-mode').selectOption('arabic');
   assert(!(await page.locator('[data-current-ayah] .verse-translation').isVisible()));
   assert.equal(await verse.textContent(),initial);
   await page.locator('#q-reader-size').selectOption('large');
   assert(await fit(),'Large Arabic overflow: '+width);
   await page.locator('[data-language="tg"]').click();
   await page.waitForSelector('[data-commentary="113:4"] a',{state:'attached'});
   assert.equal(await verse.textContent(),initial);
   assert.equal(await page.locator('#q-reader-mode').inputValue(),'arabic');
   assert.equal(await page.locator('#q-reader-size').inputValue(),'large');
   await clickNav(page,'home');
   assert.equal(await page.locator('.hero h1').innerText(),'Исломро омӯзед. Ҳақиқатро бишносед.');
   assert(await page.locator('[data-q-resume]').isVisible());
   await page.reload({waitUntil:'networkidle'});
   await page.locator('[data-q-resume]').click();
   await page.waitForSelector('[data-current-ayah="113:4"] .arabic');
   assert.equal(await verse.textContent(),initial);
   if(width<1200)await page.locator('[data-reader-tools] summary').click();
   await page.locator('#q-reader-mode').selectOption('study');
   await page.locator('#q-reader-size').selectOption('normal');
   await page.waitForSelector('[data-commentary="113:4"] a');
   assert(await page.locator('[data-commentary]').isVisible());
   assert(await fit(),'Tajik reader overflow: '+width);
   if([390,1280].includes(width)) await page.screenshot({path:`navigation-redesign-quran-${width}-tg.png`,fullPage:true});
   for(const [route,tg,ru] of [['prayer-calendar','Вақти намоз ва тақвим','Намаз и календарь'],['check-yourself','Худро бисанҷ','Проверь себя']]){
     if(width<1000)await page.locator('#navMore').click();
     await clickNav(page,route);
     await page.waitForURL('**/#'+route);
     await page.locator(route==='prayer-calendar'?'talab-prayer .pc-day':'[data-future-section="'+route+'"] [data-quiz-start]').waitFor();
     assert.equal(await page.locator('[data-future-section] h1').innerText(),tg);
     if(route==='prayer-calendar'){assert.equal(await page.locator('talab-prayer .pc-time').count(),6);assert.equal(await page.locator('[data-choice=mode]').inputValue(),'official');}else {assert.equal(await page.locator('[data-section-slot]').count(),3);assert.equal(await page.locator('talab-quiz input[type=checkbox]').count(),6);assert(await page.locator('[data-quiz-start]').isEnabled())}
     await page.locator('[data-language="ru"]').click();
     assert.equal(await page.locator('[data-future-section] h1').innerText(),ru);
     assert(await fit(),'Section overflow: '+width);
     await page.locator('[data-language="tg"]').click();
     await page.reload({waitUntil:'domcontentloaded'});
     await page.locator(route==='prayer-calendar'?'talab-prayer .pc-day':'[data-quiz-start]').waitFor();
     assert.equal(await page.locator('[data-future-section] h1').innerText(),tg);
   }
   await clickNav(page,'home');
   await page.locator('.hero h1').waitFor();
   assert(!await page.locator('[data-future-section]').count());
   assert.deepEqual(errors,[],'JS errors at '+width);await context.close();
  }
  console.log('PASS library redesign: 5 widths, 2 themes, RU/TG, mobile navigation, reader preferences, exact Arabic, and resume after reload');
 }finally{await browser.close()}
 require('node:child_process').execFileSync(process.execPath,['tests/prayer-calendar-browser.cjs'],{stdio:'inherit'});
 require('node:child_process').execFileSync(process.execPath,['tests/check-yourself-browser.cjs'],{stdio:'inherit'});
})().catch(err=>{console.error(err);process.exitCode=1;});
