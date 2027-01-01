'use strict';
const {clickNav}=require('./navigation-action.cjs');
// The exact integrated candidate, including explicit site themes independent of system color scheme.
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const base='http://127.0.0.1:8765/';
const expectedNav=['home','quran','hadith','names','dua','prayer-calendar','library','check-yourself','progress','favorites'];
const pages=fs.readdirSync('.').filter(p=>p.endsWith('.html')&&p!=='index.html').sort();
assert.equal(pages.length,48);
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const theme of ['light','dark']){
   const context=await browser.newContext({colorScheme:theme==='light'?'dark':'light',viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
   await context.addInitScript(theme=>localStorage.setItem('nfs_theme',JSON.stringify(theme)),theme);
   const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   for(const name of pages){
    await p.goto(base+name,{waitUntil:'domcontentloaded'});
    await p.waitForFunction(t=>document.documentElement.getAttribute('data-talab-theme')===t,theme);
    const sample=await p.evaluate(()=>{
      const rgb=getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g).slice(0,3).map(Number);
      return {brightness:.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2],fit:document.documentElement.scrollWidth<=innerWidth+1};
    });
    assert(theme==='light'?sample.brightness>180:sample.brightness<100,name+' manual '+theme);
    assert(sample.fit,name+' horizontal overflow');
   }
   assert.deepEqual(errors,[]);await context.close();
   console.log('PASS all 48 standalone pages explicit '+theme+' against opposite system setting');
  }
  for(const lang of ['ru','tg']){
   const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
   await context.addInitScript(lang=>localStorage.setItem('nfs_lang',JSON.stringify(lang)),lang);
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!db.catalog);
   assert.deepEqual(await page.locator('#nav [data-tab]').evaluateAll(nodes=>nodes.map(el=>el.dataset.tab)),expectedNav);
   for(const width of [320,390,768,1280,1920]){
    await page.setViewportSize({width,height:844});
    if(width<1000){
     await page.locator('#navMore').focus();await page.keyboard.press('Enter');
     assert.equal(await page.evaluate(()=>document.activeElement.dataset.tab),'hadith');
     const bad=await page.evaluate(()=>[...document.querySelectorAll('#nav button')].filter(x=>x.offsetWidth).filter(x=>{
       const r=x.getBoundingClientRect();return x.scrollHeight>x.clientHeight+3||!x.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
     }).map(x=>x.dataset.tab));
     assert.deepEqual(bad,[],lang+' '+width+' menu overlaps');
     await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>document.activeElement.id),'navMore');
    }
    const fit=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
    // Compare the shared card outer edge with the app content area.
    async function tab(id){
      if(width<1000&&['hadith','names','prayer-calendar','check-yourself','progress','favorites'].includes(id))await page.locator('#navMore').click();
      await clickNav(page,id);
    }
    await tab('home');assert(await fit());
    await tab('dua');assert(await fit());
    await tab('library');assert(await fit());
    await tab('names');assert(await fit());
    await tab('progress');assert(await fit());
    if(width>=1280){
      const size=await page.locator('.personal-progress').evaluate(e=>({width:e.getBoundingClientRect().width,available:document.querySelector('#screen').clientWidth-parseFloat(getComputedStyle(document.querySelector('#screen')).paddingLeft)-parseFloat(getComputedStyle(document.querySelector('#screen')).paddingRight)}));
      assert(size.width>=size.available*.96,'Progress fills shared content');
    }
    await tab('prayer-calendar');await page.locator('talab-prayer .pc-live').waitFor();
    const gap=await page.locator('talab-prayer').evaluate(el=>el.querySelector('.pc-pair').getBoundingClientRect().top-el.querySelector('.pc-live').getBoundingClientRect().bottom);
    assert(gap>=15,'Prayer card gap '+gap);assert(await fit());
    await tab('hadith');await page.locator('.hl-card').first().waitFor();assert(await fit());
    await page.locator('#qSearchBtn').click();await page.locator('#site-filter').waitFor();assert(await fit());
   }
   for(const width of [320,390,1920]){
    await page.setViewportSize({width,height:844});
    for(const theme of ['light','dark']){
     if(await page.locator('body').evaluate(el=>el.classList.contains('light'))!==(theme==='light'))await page.locator('#themeBtn').click();
     for(const [surah,verse] of [[1,5],[85,6],[85,16],[41,44],[2,282]]){
      const key=surah+':'+verse;
      await page.locator('#qSearchBtn').click();await page.locator('#site-filter').selectOption('quran');
      await page.locator('#search').fill(key);await page.locator('#search').press('Enter');
      const line=page.locator('[data-current-ayah="'+key+'"] p.q-fatiha-hint');
      await line.waitFor();await line.locator('.q-cyrillic-sign').first().waitFor();
      const raw=surah===1?await page.evaluate(lang=>fatihaReading[lang][4],lang):require('../data/pronunciation/'+surah+'.json').find(row=>row.ayah===verse)[lang];
      assert.equal(await line.textContent(),raw,key+' unchanged Cyrillic');
      assert.deepEqual(await line.locator('.q-cyrillic-sign').allTextContents(),[...raw].filter(c=>c==='‘'||c==='ʼ'));
      await page.evaluate(()=>document.fonts.ready);
      // An async waitForFunction predicate can return a truthy Promise before
      // its eventual false result is known. Await each two-frame sample itself,
      // and only accept a stable, actually magnified sign on the current line.
      const measurementDeadline=Date.now()+5000;
      let sizes=null,lastSample=null;
      do {
        lastSample=await page.evaluate(async key=>{
          const selector='[data-current-ayah="'+key+'"] p.q-fatiha-hint';
          const measure=()=>{
            const el=document.querySelector(selector),sign=el?.querySelector('.q-cyrillic-sign');
            if(!sign)return null;
            return {el,line:parseFloat(getComputedStyle(el).fontSize),symbol:parseFloat(getComputedStyle(sign).fontSize),width:el.clientWidth,scroll:el.scrollWidth};
          };
          const before=measure();
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
          const after=measure();
          const stable=Boolean(before&&after&&after.el===before.el&&before.symbol/before.line>=1.45&&after.symbol/after.line>=1.45);
          if(!after)return {stable:false};
          const {el,...dimensions}=after;return {stable,...dimensions};
        },key);
        if(lastSample?.stable){sizes=lastSample;break;}
        await page.waitForTimeout(20);
      } while(Date.now()<measurementDeadline);
      assert(sizes&&sizes.symbol/sizes.line>=1.45,key+' magnified: '+JSON.stringify(lastSample));
      assert(sizes.scroll<=sizes.width+1,key+' wrap');
      if(key==='41:44')assert(raw.includes('ʼа-а‘'),'Tasheel notation unchanged');
      if(key==='2:282'&&width===320){
        const scaled=await line.evaluate(el=>{const before=el.style.fontSize;el.style.fontSize=(parseFloat(getComputedStyle(el).fontSize)*2)+'px';const result=el.scrollWidth<=el.clientWidth+1;el.style.fontSize=before;return result});assert(scaled,'Long Cyrillic line reflows at 200%');
      }
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),key+' overflow');
     }
    }
   }
   assert.deepEqual(errors,[]);await context.close();console.log('PASS combined menu, widths, calendar spacing, Cyrillic signs '+lang);
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
