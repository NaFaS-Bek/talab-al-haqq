'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base='http://127.0.0.1:8765/';
(async()=>{
 const browser=await chromium.launch({headless:true});
 try {
  for(const width of [320,390,768,1280,1920]){
   const context=await browser.newContext({viewport:{width,height:900}});
   let baseline;
   for(const file of ['wudu-steps.html','wudu-steps-tg.html']){
    const page=await context.newPage();
    await page.goto(base+file+'#doubts');
    const panels=page.locator('details.source-explainer');
    assert.equal(await panels.count(),30);
    const info=await panels.evaluateAll(nodes=>nodes.map(node=>({
     key:node.dataset.sourceExplainer,urls:[...node.querySelectorAll('[data-source-url]')].map(li=>li.dataset.sourceUrl),
     links:[...(node.dataset.sourceExplainer.startsWith('doubts-')||node.dataset.sourceExplainer.startsWith('guide-')?node.previousElementSibling:node.closest('section')).querySelectorAll('a[href^="http"]')].map(a=>a.href).filter(url=>!url.startsWith('https://quran.com/')),open:node.open
    })));
    assert.deepEqual(info.filter(({key})=>!key.startsWith('ghusl-')&&!key.startsWith('tayammum-')).map(({urls})=>urls),info.filter(({key})=>!key.startsWith('ghusl-')&&!key.startsWith('tayammum-')).map(({links})=>links));
    assert.deepEqual(info.filter(({key})=>key.startsWith('ghusl-')).flatMap(({urls})=>urls),await page.locator('#ghusl a[href^=http]').evaluateAll(els=>els.map(a=>a.href)));
    assert.deepEqual(info.filter(({key})=>key.startsWith('tayammum-')).flatMap(({urls})=>urls),await page.locator('#tayammum a[href^=http]').evaluateAll(els=>els.map(a=>a.href).filter(url=>!url.startsWith('https://quran.com/'))));
    const expected=await page.locator('main a[href^=http]').evaluateAll(els=>els.map(a=>a.href).filter(url=>!url.startsWith('https://quran.com/')));
    const coverage=info.flatMap(({urls})=>urls);
    assert.deepEqual([...coverage,'https://sunnah.com/bukhari:214'].sort(),expected.sort());
    assert(info.every(({open})=>!open));
    if(baseline)assert.deepEqual(info,baseline);else baseline=info;
    for(const panel of await panels.all()){
     await panel.evaluate(n=>{const parent=n.parentElement.closest('details');if(parent)parent.open=true;});
     await panel.locator('summary').focus();
     await page.keyboard.press('Enter');
     assert(await panel.evaluate(n=>n.open));
    }
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Overflow '+width+' '+file);
    await page.close();
   }
   let salahBaseline;
   for(const file of ['salah-steps.html','salah-steps-tg.html']){
    const page=await context.newPage();
    await page.goto(base+file);
    const panels=page.locator('details.source-explainer');
    assert.equal(await panels.count(),4);
    const info=await panels.evaluateAll(nodes=>nodes.map(node=>({key:node.dataset.sourceExplainer,urls:[...node.querySelectorAll('[data-source-url]')].map(li=>li.dataset.sourceUrl)})));
    const expected=await page.locator('main a[href^=http]').evaluateAll(els=>els.map(a=>a.href).filter(url=>!url.startsWith('https://quran.com/')));
    assert.deepEqual(info.flatMap(({urls})=>urls).sort(),expected.sort());
    if(salahBaseline)assert.deepEqual(info,salahBaseline);else salahBaseline=info;
    for(const panel of await panels.all()){
     await panel.evaluate(n=>{const parent=n.parentElement.closest('details');if(parent)parent.open=true;});
     await panel.locator('summary').focus();
     await page.keyboard.press('Enter');
     assert(await panel.evaluate(n=>n.open));
    }
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Overflow '+width+' '+file);
    await page.close();
   }
   for(const [lesson,count] of [['five-pillars',6],['pillar-shahada',1],['pillar-salah',1],['pillar-zakat',1],['pillar-hajj',3],['family-nikah',2],['family-mahr',1],['family-rights',5],['family-child-rights',4],['family-prophetic-example',4],['family-children',12],['family-parent-duties',6],['family-teen-dialogue',10],['family-custody',9],['family-child-safety',13],['family-difficult-passages',13],['family-filial-duties',8]]){
    let pillarBaseline;
    for(const suffix of ['','-tg']){
     const page=await context.newPage();
     await page.goto(base+lesson+suffix+'.html');
     const panels=page.locator('.source-explainer');
     const info=await panels.evaluateAll(nodes=>nodes.map(node=>({key:node.dataset.sourceExplainer,urls:[...node.querySelectorAll('[data-source-url]')].map(li=>li.dataset.sourceUrl)})));
     const expected=await page.locator('main a[href^=http]').evaluateAll(els=>els.map(a=>a.href).filter(url=>!url.startsWith('https://quran.com/')));
     assert.equal(expected.length,count,lesson+suffix);
     assert.deepEqual(info.flatMap(({urls})=>urls).sort(),expected.sort());
     if(pillarBaseline)assert.deepEqual(info,pillarBaseline);else pillarBaseline=info;
     for(const panel of await panels.all()){
      const summary=await panel.evaluate(n=>{const parent=n.parentElement.closest('details');if(parent)parent.open=true;return n.tagName==='DETAILS';});
      if(summary){
       await panel.locator(':scope > summary').focus();
       await page.keyboard.press('Enter');
       assert(await panel.evaluate(n=>n.open));
      }
      assert(await panel.isVisible());
     }
     assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Overflow '+width+' '+lesson+suffix);
     await page.close();
    }
   }
   for(const [lesson,count] of [['arabic-reading-signs',7],['stories',3]]){
    let paired;
    for(const suffix of ['','-tg']){
     const page=await context.newPage();
     await page.goto(base+lesson+suffix+'.html');
     const expected=await page.locator('main a[href^=http]').evaluateAll(els=>els.map(a=>a.href).filter(url=>!url.startsWith('https://quran.com/')));
     assert.equal(expected.length,count);
     const urls=await page.locator('main [data-source-url]').evaluateAll(els=>els.map(el=>el.dataset.sourceUrl));
     assert.deepEqual([...urls].sort(),expected.sort());
     if(paired)assert.deepEqual(urls,paired);else paired=urls;
     for(const panel of await page.locator('details.source-explainer').all()){
      await panel.locator(':scope > summary').focus();
      await page.keyboard.press('Enter');
      assert(await panel.evaluate(n=>n.open));
     }
     assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Overflow '+width+' '+lesson+suffix);
     await page.close();
    }
   }
   await context.close();
  }
  console.log('PASS source explainers: wudu panels including separate Nizari scope + existing self-check explanation; 11/11 salah references; 12/12 pillars references; 87/87 family references; 10/10 reading/story references, identical RU/TG mapping, keyboard expansion, widths 320–1920');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1)});
