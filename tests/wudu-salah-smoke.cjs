'use strict';
const {clickNav}=require('./navigation-action.cjs');
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({headless:true});
  try {
    for (const viewport of [{width:390,height:844},{width:1280,height:900}]) {
      const page=await browser.newPage({viewport,serviceWorkers:'block'});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto('http://127.0.0.1:8765/',{waitUntil:'networkidle'});
      await clickNav(page,'library');
      await page.locator('[data-knowledge-group="education"]').click();
      await page.locator('[data-education-topic="prayer"]').click();
      assert.equal(await page.locator('a[href="wudu-steps.html"]').count(),1,'Wudu linked from Education prayer topic');
      assert.equal(await page.locator('a[href="salah-steps.html"]').count(),1,'Salah linked from Education prayer topic');
      await page.locator('a[href="wudu-steps.html"]').click();
      await page.waitForURL('**/wudu-steps.html');
      assert.match(await page.locator('h1').textContent(),/Омовение/);
      assert.equal(await page.locator('#sunni [data-steps="sunni"] .step').count(),6,'Sunni ablution example has six steps');
      assert.equal(await page.locator('#jafari [data-steps="jafari"] .step').count(),5,'Jafari ablution example has five steps');
      assert.match(await page.locator('#sunni').innerText(),/Вымойте стопы/);
      assert.match(await page.locator('#jafari').innerText(),/Протрите верхнюю поверхность стоп/);
      assert(await page.locator('section[aria-labelledby="basis"] a[href="https://quran.com/5:6"]').count()===1);
      assert(await page.locator('#sunni a[href="https://sunnah.com/bukhari:164"]').count()===1);
      assert.equal(await page.locator('#jafari a[href="https://www.sistani.org/english/book/48/2154/"]').count(),1,'Jafari wudu source');
      assert.equal(await page.locator('#jafari a[href="https://www.sistani.org/english/book/48/8295/"]').count(),1,'Jafari validity and precaution source');
      for(const school of ['hanafi','maliki','shafii','hanbali']){
        assert.equal(await page.locator('#sunni [data-school="'+school+'"] a[href^="https://"]').count(),1,school+' source');
      }
      const feetFAQ=page.locator('#faq details').first();
      await feetFAQ.locator('summary').click();
      assert(await feetFAQ.evaluate(x=>x.open),'Wudu difference FAQ must open');
      await page.screenshot({path:'wudu-guide-'+viewport.width+'.png',fullPage:true});
      await page.locator('a[href="salah-steps.html"]').first().click();
      await page.waitForURL('**/salah-steps.html');
      assert.match(await page.locator('h1').textContent(),/Намаз по шагам/);
      assert.equal(await page.locator('#first-rakah .steps .step').count(),6,'First rakah must have six learning steps');
      assert.equal(await page.locator('#second-rakah .steps .step').count(),5,'Second rakah and completion must have five steps');
      assert.equal(await page.locator('#differences > details').count(),3,'Salah differences must be described');
      assert(await page.locator('#sources a[href^="https://"]').count()>=5);
      await page.locator('#differences summary').first().click();
      assert(await page.locator('#differences > details').first().evaluate(x=>x.open),'Salah differences must expand');
      await page.screenshot({path:'salah-guide-'+viewport.width+'.png',fullPage:true});
      const dims=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:innerWidth}));
      assert(dims.scroll<=dims.width+1,'Horizontal overflow on salah '+viewport.width);
      await page.goto('http://127.0.0.1:8765/wudu-steps.html');
      const wd=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:innerWidth}));
      assert(wd.scroll<=wd.width+1,'Horizontal overflow on wudu '+viewport.width);
      const expectedSchools=['hanafi','maliki','shafii','hanbali','jafari'];
      const sourceSets=[];
      for(const path of ['wudu-steps.html','wudu-steps-tg.html']){
        await page.goto('http://127.0.0.1:8765/'+path,{waitUntil:'networkidle'});
        assert.equal(await page.locator('html').getAttribute('lang'),path.includes('-tg')?'tg':'ru');
        for(const id of ['when-needed','school-guides','nullifiers','ghusl','tayammum','practical','doubts','self-check']){
          assert.equal(await page.locator('#'+id).count(),1,'Unique section '+id);
          assert.equal(await page.locator('nav a[href="#'+id+'"]').count(),1,'Local jump '+id);
        }
        assert.deepEqual(await page.locator('[data-wudu-guide]').evaluateAll(els=>els.map(x=>x.dataset.wuduGuide)),expectedSchools);
        assert.deepEqual(await page.locator('[data-wudu-nullifiers]').evaluateAll(els=>els.map(x=>x.dataset.wuduNullifiers)),expectedSchools);
        assert.deepEqual(await page.locator('[data-ghusl-guide]').evaluateAll(els=>els.map(x=>x.dataset.ghuslGuide)),expectedSchools);
        assert.deepEqual(await page.locator('[data-tayammum-guide]').evaluateAll(els=>els.map(x=>x.dataset.tayammumGuide)),expectedSchools);
        for (const id of ['school-guides','ghusl','tayammum']) {
          const choice=page.locator(`[data-purity-choice] a[href="#${id}"]`);
          assert.equal(await choice.count(),1);
          await choice.click();
          assert.equal(new URL(page.url()).hash,'#'+id);
        }
        assert.match(await page.locator('#school-guides-heading').innerText(),path.includes('-tg')?/панҷ.*чор суннӣ ва ҷаъфарӣ/i:/пяти.*четыре суннитские и джафаритская/i);
        assert.equal(await page.locator('[data-ghusl-example="sunni"] .step').count(),4);
        for(const school of expectedSchools){
          for(const attr of ['data-wudu-guide','data-wudu-nullifiers','data-ghusl-guide','data-tayammum-guide']){
            const section=page.locator(`[${attr}="${school}"]`);
            await section.locator(':scope > summary').click();
            assert(await section.evaluate(el=>el.open),'Expandable '+school+' '+attr);
            assert(await section.locator('a[href^="https://"]').count()>0,'School-specific sources');
          }
        }
        assert.equal(await page.locator('#nizari-scope').count(),1);
        assert.equal(await page.locator('nav a[href="#nizari-scope"]').count(),1);
        assert.equal(await page.locator('#nizari-scope a[href^="https://"]').count(),2);
        assert.equal(await page.locator('#nizari-scope [data-source-url]').count(),2);
        const prayerLink=page.locator('#nizari-scope a[href="salah-comparison'+(path.includes('-tg')?'-tg':'')+'.html#nizari"]');
        assert.equal(await prayerLink.count(),1);
        assert.equal(await page.locator('#self-check details').count(),6);
        for (const el of await page.locator('#self-check details').all()) {
          await el.locator('summary').click();
          assert(await el.evaluate(x=>x.open),'Self-check answer opens');
        }
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'No horizontal overflow with all five schools expanded');
        const sourceList=await page.locator('main a[href^="https://"]').evaluateAll(els=>els.map(x=>x.getAttribute('href')).sort());
        assert(sourceList.length>=40,'Expanded citations');sourceSets.push(sourceList);
        await page.evaluate(()=>{scrollTo(0,800)});
        await page.locator('#talab-scroll-top').waitFor({state:'visible'});
        await page.locator('#talab-scroll-top').click();await page.waitForFunction(()=>scrollY<1);
        await page.screenshot({path:'wudu-expanded-'+viewport.width+'-'+path.replace('.html','')+'.png',fullPage:false});
      }
      assert.deepEqual(sourceSets[0],sourceSets[1],'Both versions have identical source link inventories');
      // Fragment targets must survive a locale switch for both new lessons.
      for (const id of ['ghusl','tayammum']) {
        await page.goto('http://127.0.0.1:8765/wudu-steps-tg.html#'+id,{waitUntil:'networkidle'});
        await page.locator('#talab-lang-switch [data-language="ru"]').click();
        await page.waitForURL('**/wudu-steps.html#'+id);
        assert.equal(await page.locator('#'+id).count(),1);
        await page.locator('#talab-lang-switch [data-language="tg"]').click();
        await page.waitForURL('**/wudu-steps-tg.html#'+id);
      }
      assert.deepEqual(errors,[],'Browser JavaScript errors');
      await page.close();
    }
  } finally {await browser.close();}
  console.log('PASS wudu and salah guides: navigation, source separation, ordered steps, responsive views, five school-specific wudu, ghusl and tayammum guides, choice links, five nullifier lists, bilingual sources, six self-checks and return to top');
})().catch(error=>{console.error(error);process.exit(1)});
