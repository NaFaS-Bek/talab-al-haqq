'use strict';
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
    page.setDefaultTimeout(5000);
    const el=s=>page.locator(s);
    await page.goto(process.env.PILOT_URL||'http://127.0.0.1:8765/');
    await el('#screen .hero h1').waitFor({timeout:30000});
    if(offline){
      await page.waitForFunction(()=>navigator.serviceWorker?.controller && document.querySelector('#offlineStatus')?.textContent==='Доступно офлайн',null,{timeout:120000});
      await context.setOffline(true);
      await page.reload({waitUntil:'domcontentloaded'});
      await el('#screen .hero h1').waitFor({timeout:30000});
    }
    await el('#qSearchBtn').click();
    await el('#search').fill('1:7');
    await el('#search').press('Enter');
    await el('[data-commentary="1:7"] a').waitFor({state:'attached'});
    const tools=el('[data-reader-tools]'), toggle=el('.q-fatiha-toggle');
    const open=async()=>{if(!await tools.evaluate(t=>t.open))await tools.locator('summary').click()};
    const line=el('[data-current-ayah] .q-fatiha-hint');
    const original=()=>el('[data-current-ayah] .arabic, [data-current-ayah] .verse-translation').allTextContents();
    const before=await original();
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
    assert.equal(await el('.q-fatiha-hint a[href="https://shuroiulamo.tj/tj/faq/ids/1066"]').count(),1);

    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
    await open();
    await toggle.click();
    assert(!await line.isVisible() && !await lines.count());
    // The full release includes separate, bilingual packs for surahs 2–4.
    for(const n of [2,3,4]){
      await open();
      await el('#q-jump-surah').selectOption(String(n));
      await el('#q-jump-form button').click();
      await el('[data-current-ayah="'+n+':1"]').waitFor();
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
    const guide9=el('.q-fatiha-hint details');
    assert.match(await guide9.textContent(),/бе басмалаи муқаддимавӣ/);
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
