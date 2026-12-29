'use strict';
// Focused startup test. Serve the repo root on localhost as for the other browser tests.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.P0_URL || 'http://127.0.0.1:8765/';
const gate=()=>{ let release; const wait=new Promise(resolve=>{release=resolve}); return {wait,release}; };

(async()=>{
  const browser=await chromium.launch(process.env.P0_CHROME ? {channel:'chrome'} : {});
  try {
    for(const route of ['home','quran','ayah','beginner','#beginner','#progress','error']) {
      const context=await browser.newContext({viewport:{width:320,height:740},isMobile:true,serviceWorkers:'block'});
      const page=await context.newPage(), errors=[];
      page.setDefaultTimeout(5000);
      page.on('pageerror',err=>errors.push(err.message));
      const app=gate(),data=gate(),i18n=gate();
      if(route==='home') await page.route('**/i18n.js',async r=>{await i18n.wait; await r.continue()});
      await page.route('**/app.js',async r=>{await app.wait; await r.continue()});
      let catalogRequests=0;
      await page.route('**/data/content.json',async r=>{
        catalogRequests++;
        await data.wait;
        if(route==='error') await r.fulfill({status:503,body:'Unavailable'});
        else await r.continue();
      });
      await page.addInitScript(()=>{
        new MutationObserver((_,observer)=>{
          if(document.querySelector('link[rel="preload"][href="data/content.json"]')) {
            window.catalogPreloadAt=performance.now();
            observer.disconnect();
          }
        }).observe(document,{childList:true,subtree:true});
        localStorage.setItem('nfs_lang','"tg"');
        localStorage.setItem('nfs_theme','"light"');
      });
      const el=s=>page.locator(s);
      await page.goto(base+(route.startsWith('#')?route:''),{waitUntil:'commit'});
      if(route==='home') {
        await page.waitForFunction(()=>window.homeShell);
        assert.equal(await el('#homeHero h1').innerText(),'Исломро омӯзед. Ҳақиқатро бишносед.');
        await el('[data-language="ru"]').click();
        assert.match(await el('#homeHero h1').innerText(),/Изучайте ислам/);
        await el('[data-language="tg"]').click();
        i18n.release();
      }
      await page.waitForFunction(()=>window.homeShell && window.TalabI18n);
      assert(await el('body.light').count());
      assert.equal(await el('html').getAttribute('lang'),'tg');
      assert.equal(await el('#talab-lang-switch').count(),1);
      assert.equal(await el('#qSearchBtn svg').count(),1);
      if(route.startsWith('#')) {
        assert(!(await el('#homeHero').isVisible()));
      } else {
        assert.equal(await el('#homeHero h1').innerText(),'Исломро омӯзед. Ҳақиқатро бишносед.');
        await page.evaluate(()=>window.initialH1=document.querySelector('#homeHero h1'));
        await el('[data-language="ru"]').click();
        assert.match(await el('#homeHero h1').innerText(),/Изучайте ислам/);
        await el('#themeBtn').click();
        assert(!await el('body.light').count());
        if(route==='quran' || route==='ayah') await el('#homeHero [data-tab=quran]').click();
        if(route==='beginner') await el('#homeHero [data-beginner]').click();
        if(route==='home') await el('#homeHero [data-tab=quran]').focus();
      }
      if(route==='home') {
        // app.js is still gated. Only the post-paint preload can start this request.
        await page.waitForFunction(()=>window.catalogPreloadAt);
        assert(await page.evaluate(()=>window.catalogPreloadAt>=1995),'Preload started before the two-second window');
        assert(await page.evaluate(()=>performance.getEntriesByName('first-contentful-paint').length>0));
      }
      if(route==='quran' || route==='beginner') {
        // Keep app.js gated beyond the timer while the hero action is queued.
        await page.waitForFunction(()=>performance.now()>2200);
        assert.equal(await page.evaluate(()=>window.catalogPreloadAt),undefined);
        assert.equal(catalogRequests,0);
      }
      if(route.startsWith('#')) assert.equal(catalogRequests,0);
      app.release();
      await page.waitForLoadState('domcontentloaded');
      if(route==='quran') {
        await el('#search').fill('1:7');
        await el('#search').focus();
      }
      if(route.endsWith('beginner')) await el('.beginner-overview').waitFor();
      if(route==='ayah') {
        await el('[data-ayah="1:1"]').first().click();
        await el('[data-current-ayah="1:1"]').waitFor();
        assert(!await el('[data-await-catalog]').isVisible());
      }
      data.release();
      if(route==='error') {
        await el('#screen .warning').waitFor();
        assert(await el('#homeHero').isVisible());
      } else {
        await page.waitForFunction(()=>!!db.catalog);
      }
      if(route==='ayah') await el('[data-await-catalog]').waitFor();
      if(route==='home') {
        assert.equal(catalogRequests,1,'Catalog preload must be reused');
        await el('.home-feature-grid').waitFor();
        assert(await page.evaluate(()=>document.activeElement===document.querySelector('#homeHero [data-tab=quran]')));
        await el('[data-language="tg"]').click();
        assert(await page.evaluate(()=>initialH1===document.querySelector('#screen h1')));
        assert.equal(await el('#screen h1').count(),1);
        assert.equal(await el('#screen h1').innerText(),'Исломро омӯзед. Ҳақиқатро бишносед.');
        await el('.report-error').click();
        await el('#talab-feedback-dialog').waitFor();
        assert(await el('[data-feedback-kind]').count()>1);
        await page.keyboard.press('Escape');
        assert(await el('.report-error').evaluate(x=>document.activeElement===x));
        await page.evaluate(()=>document.documentElement.style.fontSize='200%');
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      }
      if(route==='quran') {
        assert.equal(await el('#search').inputValue(),'1:7');
        assert(await el('#search').evaluate(x=>document.activeElement===x));
      }
      if(route.endsWith('beginner')) assert(page.url().endsWith('#beginner'));
      if(route==='#progress') await el('.personal-progress').waitFor();
      assert.deepEqual(errors,[]);
      await context.close();
    }
    console.log('PASS slow startup, RU/TG, theme, heading identity, early navigation, feedback, routes and focus');
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
