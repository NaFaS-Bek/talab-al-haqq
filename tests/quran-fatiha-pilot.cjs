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
    const page=await browser.newPage({viewport:{width:360,height:800},serviceWorkers:'block'});
    page.setDefaultTimeout(5000);
    const el=s=>page.locator(s);
    await page.goto(process.env.PILOT_URL||'http://127.0.0.1:8765/');
    await el('#qSearchBtn').click();
    await el('#search').fill('1:7');
    await el('#search').press('Enter');
    await el('[data-commentary="1:7"] a').waitFor({state:'attached'});
    const tools=el('[data-reader-tools]'), toggle=el('.q-fatiha-toggle');
    const open=async()=>{if(!await tools.evaluate(t=>t.open))await tools.locator('summary').click()};
    const line=el('[data-current-ayah] .q-fatiha-hint');
    const original=()=>el('[data-current-ayah] .arabic, [data-current-ayah] .verse-translation').allTextContents();
    const before=await original();
    await open();
    assert.equal(await toggle.getAttribute('aria-pressed'),'false');
    assert(!await line.isVisible());
    await toggle.click();
    assert(await line.isVisible());
    assert.match(await line.textContent(),/г̣айри.*д̣аа⁶ллиин$/);
    assert.deepEqual(await original(),before);
    await el('[data-q-bookmark="1:7"]').click();
    await open();
    await el('#q-reader-mode').selectOption('arabic');
    assert(!await toggle.isVisible() && !await line.isVisible() && !await el('.q-fatiha-hint:visible').count());
    await el('#q-reader-mode').selectOption('compact');
    assert(await line.isVisible());
    await el('[data-language="tg"]').click();
    await el('[data-commentary="1:7"] a').waitFor({state:'attached'});
    assert.match(await line.textContent(),/алайҳим ғайри.*д̣аа⁶ллиин$/);
    assert.equal(await el('[data-q-bookmark="1:7"]').getAttribute('aria-pressed'),'true');
    await el('[data-range] summary').click();
    const lines=el('[data-range-body] .q-fatiha-hint:visible');
    await lines.first().waitFor();
    assert.equal(await lines.count(),7);
    assert.match(await lines.nth(5).textContent(),/мустақиим$/);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
    await open();
    await toggle.click();
    assert(!await line.isVisible() && !await lines.count());
    for(const n of [2,9]){
      await open();
      await el('#q-jump-surah').selectOption(String(n));
      await el('#q-jump-form button').click();
      await el('[data-current-ayah="'+n+':1"]').waitFor();
      assert.equal(await el('.q-fatiha-toggle,.q-fatiha-hint').count(),0);
    }
    console.log('PASS Fatiha pilot RU/TG, modes, bookmark, range, 2:1, 9:1 and 34 legacy segments');
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
