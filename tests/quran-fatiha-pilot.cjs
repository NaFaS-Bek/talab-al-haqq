'use strict';
const {clickNav}=require('./navigation-action.cjs');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const data=require('../data/content.json');
const cards=[...data.catalog.entries,...data.catalog_additions.entries].filter(x=>x.id.startsWith('q_surah_'));
assert.equal(cards.length,7);
assert.equal(cards.flatMap(x=>x.segments).length,34);
for(const card of cards){
  assert.equal(card.segments.map(s=>s.transliterationRu).join(' '),card.transliterationRu);
  card.segments.forEach((s,i)=>assert.equal(s.verseKey,card.id.slice(8)+':'+(i+1)));
}
(async()=>{
  const browser=await chromium.launch(process.env.PILOT_CHROME?{channel:'chrome'}:{});
  try {
    const offline=process.env.PILOT_OFFLINE==='1';
    const widths=offline?[390]:[320,390,1280];
    for(const width of widths){
    const context=await browser.newContext({viewport:{width,height:844},serviceWorkers:offline?'allow':'block'});
    const page=await context.newPage();
    const errors=[];page.on('pageerror',err=>errors.push(err.message));
    let guideRequests=0;page.on('request',req=>{if(req.url().endsWith('/quran-reading-guide.js'))guideRequests++;});
    let audioRequests=0;
    const audioUrl='https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/001.mp3';
    if(!offline){
      // A silent test WAV avoids external network and verifies actual browser media playback.
      const sampleRate=8000, length=sampleRate*20*2, sample=Buffer.alloc(44+length);
      sample.write('RIFF',0);sample.writeUInt32LE(36+length,4);sample.write('WAVEfmt ',8);
      sample.writeUInt32LE(16,16);sample.writeUInt16LE(1,20);sample.writeUInt16LE(1,22);
      sample.writeUInt32LE(sampleRate,24);sample.writeUInt32LE(sampleRate*2,28);
      sample.writeUInt16LE(2,32);sample.writeUInt16LE(16,34);sample.write('data',36);sample.writeUInt32LE(length,40);
      await page.route(audioUrl,route=>{audioRequests++;return route.fulfill({status:200,contentType:'audio/wav',body:sample});});
    }
    page.setDefaultTimeout(5000);
    const el=s=>page.locator(s);
    await page.goto(process.env.PILOT_URL||'http://127.0.0.1:8765/');
    await el('#screen .hero h1').waitFor({timeout:30000});
    if(offline){
      await page.waitForFunction(()=>navigator.serviceWorker?.controller && document.querySelector('#offlineStatus')?.textContent==='Доступно офлайн',null,{timeout:120000});
      await context.setOffline(true);
      await page.reload({waitUntil:'domcontentloaded'});
      await el('#screen .hero h1').waitFor({timeout:30000});
      for(const route of ['prayer-calendar','check-yourself']){
        await el('#navMore').click();
        await clickNav(page,route);
        await el(route==='prayer-calendar'?'talab-prayer .pc-day':'[data-future-section="'+route+'"] [data-quiz-start]').waitFor();
        if(route==='prayer-calendar')assert.equal(await el('talab-prayer .pc-time').count(),6);else assert.equal(await el('[data-section-slot]').count(),3);
      }
      await clickNav(page,'home');
      await el('#screen .hero h1').waitFor();
    }
    if(!offline)assert.equal(guideRequests,0,'Reading guide must not load on the home page');
    await el('#qSearchBtn').click();
    await el('#search').fill('1:7');
    await el('#search').press('Enter');
    await el('[data-commentary="1:7"] a').waitFor({state:'attached'});
    const tools=el('[data-reader-tools]'), toggle=el('.q-fatiha-toggle');
    const open=async()=>{if(!await tools.evaluate(t=>t.open))await tools.locator('summary').click()};
    const line=el('[data-current-ayah] .q-fatiha-hint');
    const original=()=>el('[data-current-ayah] .arabic, [data-current-ayah] .verse-translation').allTextContents();
    const player=el('[data-q-surah-audio="1"]');
    assert(await player.isVisible());
    assert.equal(audioRequests,0,'No audio request on initial page or surah load');
    assert.equal(await page.evaluate(()=>fatihaAudio),null);
    if(offline){
      await player.locator('[data-q-audio-play]').click();
      assert.match(await player.locator('[data-q-audio-status]').textContent(),/интернет/);
      assert.equal(await page.evaluate(()=>fatihaAudio),null,'No offline stream attempt');
    }else{
      await player.locator('[data-q-audio-play]').click();
      await page.waitForFunction(()=>fatihaAudio&&!fatihaAudio.paused&&fatihaAudio.currentTime>0.15);
      const first=await page.evaluate(()=>{window.__testSurahAudio=fatihaAudio;return fatihaAudio.currentTime;});
      await el('.q-topics [data-ayah="1:2"]').click();
      await el('[data-current-ayah="1:2"]').waitFor();
      assert(await page.evaluate(t=>fatihaAudio===window.__testSurahAudio&&!fatihaAudio.paused&&fatihaAudio.currentTime>=t,first),'Same playing media and position after changing ayah');
      await el('.q-topics [data-ayah="1:7"]').click();
      assert(await page.evaluate(()=>fatihaAudio===window.__testSurahAudio&&!fatihaAudio.paused),'Changing back does not restart playback');
      await player.locator('[data-q-audio-play]').click();
      assert(await page.evaluate(()=>fatihaAudio.paused),'Explicit pause');
      assert.equal(audioRequests,1,'One source request for same surah across ayahs');
      await player.locator('[data-q-audio-play]').click();
      await page.waitForFunction(()=>fatihaAudio&&!fatihaAudio.paused);
    }
    const before=await original();
    if(!offline)assert.equal(guideRequests,0,'Fatiha reads without loading the common guide');
    const checkGuide=async (language)=>{
      const trigger=el('.q-guide-open:visible');
      assert.equal(await trigger.count(),1);
      await trigger.scrollIntoViewIfNeeded();
      const position=await page.evaluate(()=>scrollY);
      const ref=await el('[data-current-ayah]').getAttribute('data-current-ayah');
      const mode=await el('.q-reader').getAttribute('data-reader-mode');
      const size=await el('.q-reader').getAttribute('data-reader-size');
      await trigger.click();
      const dialog=el('.q-guide-dialog[open]');
      await dialog.locator('.q-guide-rules').waitFor();
      assert.equal(await dialog.locator('.q-guide-header h2').textContent(),language==='tg'?'Тарзи хондан':'Как читать');
      assert.match(await dialog.locator('.q-guide-warning').textContent(),language==='tg'?/Санҷиши мустақили/:/Независимая экспертная/);
      assert.equal(await dialog.locator('.q-guide-rules section').count(),4);
      await dialog.locator('.q-guide-details summary').first().click();
      assert.equal(await dialog.locator('.q-guide-signs>div').count(),16);
      assert.equal(await dialog.locator('.q-sign-group').count(),5);
      assert.equal(await dialog.locator('.q-sign-group h4').count(),5);
      await dialog.locator('.q-guide-details summary').nth(1).click();
      assert.match(await dialog.locator('.q-guide-examples').textContent(),/83:14/);
      assert(await dialog.evaluate(d=>d.getBoundingClientRect().width<=innerWidth && d.getBoundingClientRect().height<=innerHeight));
      if(language==='ru')await page.keyboard.press('Escape');
      else await dialog.locator('[data-guide-close]').click();
      await dialog.waitFor({state:'detached'});
      assert.equal(await el('[data-current-ayah]').getAttribute('data-current-ayah'),ref);
      assert.equal(await el('.q-reader').getAttribute('data-reader-mode'),mode);
      assert.equal(await el('.q-reader').getAttribute('data-reader-size'),size);
      assert(await trigger.evaluate(b=>document.activeElement===b));
      assert(Math.abs((await page.evaluate(()=>scrollY))-position)<=2,'Scroll position restored');
    };
    await checkGuide('ru');
    assert.equal(guideRequests,1,'One request for lazy guide');

    assert.equal(await toggle.getAttribute('aria-pressed'),'true');
    assert(await toggle.isVisible() && await line.isVisible());
    assert.equal(await toggle.textContent(),'Скрыть');
    assert.equal(await tools.locator('.q-fatiha-toggle').count(),0);
    if(width<1200) assert.equal(await tools.evaluate(t=>t.open),false);
    assert.deepEqual(await el('[data-current-ayah] .verse-card').evaluate(node=>Array.from(node.children).slice(1).map(n=>n.className)),['arabic verse-arabic','bodycopy q-fatiha-hint','verse-translation']);
    await toggle.click();
    assert.equal(await toggle.textContent(),'Показать');
    assert(!await line.isVisible());
    await toggle.click();
    assert(await line.isVisible());
    assert.match(await line.textContent(),/г̣айри.*д̣аа⁶ллиин$/);
    assert.deepEqual(await original(),before);
    await el('[data-range] summary').click();
    const ruLines=el('[data-range-body] .q-fatiha-hint:visible');await ruLines.first().waitFor();
    assert.equal(await ruLines.count(),7);
    const arExpected=await page.evaluate(()=>Array.from({length:7},(_,i)=>quranCore['1:'+(i+1)].ar));
    assert.deepEqual(await el('[data-range-body] .verse-arabic').allTextContents(),arExpected);
    const ruTexts=await ruLines.allTextContents();
    assert(ruTexts.every(x=>x.length>5));assert(ruTexts.every(x=>!/[қҳғ]/i.test(x)));
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
    await el('[data-range] summary').click();
    await el('[data-q-bookmark="1:7"]').click();
    await open();
    await el('#q-reader-mode').selectOption('arabic');
    assert(!await toggle.isVisible() && !await line.isVisible() && !await el('.q-fatiha-hint:visible').count());
    await el('#q-reader-mode').selectOption('compact');
    assert(await line.isVisible());
    await el('[data-language="tg"]').click();
    await el('[data-commentary="1:7"] a').waitFor({state:'attached'});
    assert.match(await line.textContent(),/алайҳим ғайри.*д̣о⁶ллиин$/);
    await checkGuide('tg');
    assert.equal(guideRequests,1,'Changing language reuses loaded guide');
    assert.equal(await toggle.textContent(),'Пинҳон кардан');
    assert.equal(await el('[data-q-bookmark="1:7"]').getAttribute('aria-pressed'),'true');
    await el('[data-range] summary').click();
    const lines=el('[data-range-body] .q-fatiha-hint:visible');
    await lines.first().waitFor();
    assert.equal(await lines.count(),7);
    assert.match(await lines.nth(5).textContent(),/мустақиим$/);
    assert.deepEqual(await el('[data-range-body] .verse-arabic').allTextContents(),arExpected);
    const tgTexts=await lines.allTextContents();assert(tgTexts.every(x=>x.length>5));
    assert.equal(tgTexts.filter((x,i)=>x!==ruTexts[i]).length,7);
    assert(tgTexts.some(x=>x.includes('қ')) && tgTexts.some(x=>x.includes('ғ')) && tgTexts.some(x=>x.includes('ҳ')));
    // Native Tajik vowel convention: Arabic long ā is written о, not аа.
    const expectedLongA=['лоҳи-р-раҳ̣мони','лиллоҳи рабби-л-‘олам','раҳ̣мони','Молики','Иййока','с̣ирот̣а','С̣ирот̣а'];
    expectedLongA.forEach((value,i)=>assert(tgTexts[i].includes(value),'TG 1:'+(i+1)+' native long-a spelling'));
    assert.equal(tgTexts.join('').match(/о/g)?.length,11,'Eleven long ā positions use о');
    assert(tgTexts.every(x=>!x.includes('аа')));
    assert(tgTexts[6].includes('д̣о⁶ллиин'));
    assert(ruTexts[5].includes('с̣ыраат̣а-л-мустак̣ыым'));
    assert(ruTexts[6].startsWith('С̣ыраат̣а'));
    assert((await el('.q-fatiha-hint details').textContent()).includes('о⁶'));
    assert.equal(await el('.q-fatiha-hint details .q-sign-group').count(),4);
    assert.equal(await el('.q-fatiha-hint a[href="https://shuroiulamo.tj/tj/faq/ids/1066"]').count(),1);

    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
    await open();
    await toggle.click();
    assert(!await line.isVisible() && !await lines.count());
    assert(await player.isVisible(),'Player persists after RU/TG switch');
    if(!offline){
      assert(await page.evaluate(()=>fatihaAudio===window.__testSurahAudio),'Same Audio object after language switch');
      if(await page.evaluate(()=>fatihaAudio.paused))await player.locator('[data-q-audio-play]').click();
      await page.waitForFunction(()=>fatihaAudio&&!fatihaAudio.paused);
    }
    // The full release includes separate, bilingual packs for surahs 2–4.
    for(const n of [2,3,4]){
      await open();
      await el('#q-jump-surah').selectOption(String(n));
      await el('#q-jump-form button').click();
      await el('[data-current-ayah="'+n+':1"]').waitFor();
      assert.equal(await player.count(),0,'Player stops on leaving Fatiha');
      if(n===2&&!offline)await page.waitForFunction(()=>fatihaAudio===null&&window.__testSurahAudio.paused);

      await toggle.waitFor({state:'attached'});
      assert.equal(await toggle.getAttribute('aria-pressed'),'false');
      await toggle.click();
      await line.waitFor({state:'visible'});
      const row=require('../data/pronunciation/'+n+'.json')[0];
      assert.equal(await line.textContent(),row.tg);
      await el('[data-language="ru"]').click();
      await line.waitFor({state:'visible'});
      assert.equal(await line.textContent(),row.ru);
      await el('[data-language="tg"]').click();
      await line.waitFor({state:'visible'});
      assert.equal(await line.textContent(),row.tg);
      await toggle.click();
      assert(!await line.isVisible());
    }
    // Surah 9 now has a dedicated, bilingual pronunciation pack.
    await open();
    await el('#q-jump-surah').selectOption('9');
    await el('#q-jump-form button').click();
    await el('[data-current-ayah="9:1"]').waitFor();
    await toggle.waitFor({state:'attached'});
    assert.equal(await toggle.getAttribute('aria-pressed'),'false');
    if(await toggle.getAttribute('aria-pressed')==='false')await toggle.click();
    await line.waitFor({state:'visible'});
    const row9=require('../data/pronunciation/9.json')[0];
    assert.equal(await line.textContent(),row9.tg);
    assert.equal(await player.count(),0,'No Fatiha player outside its surah');
    if(!offline){await page.waitForFunction(()=>fatihaAudio===null&&window.__testSurahAudio.paused);}
    const guide9=el('.q-fatiha-hint details');
    assert.match(await guide9.textContent(),/бе басмалаи муқаддимавӣ/);
    assert.equal(await guide9.locator('.q-sign-group').count(),5);
    const before9=await original();
    await toggle.click();
    assert(!await line.isVisible());
    await toggle.click();
    assert(await line.isVisible());
    assert.deepEqual(await original(),before9);
    await el('[data-language="ru"]').click();
    await line.waitFor({state:'visible'});
    assert.equal(await line.textContent(),row9.ru);
    assert.match(await guide9.textContent(),/без вводной басмалы/);
    assert.deepEqual(errors,[]);
    console.log('PASS Fatiha pilot '+width+'px '+(offline?'true offline':'online')+' RU/TG, modes, bookmark, range, 2–4:1 RU/TG, 9:1 RU/TG and 34 legacy segments');
    await context.close();
    }
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
