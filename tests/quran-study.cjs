'use strict';
const assert = require('node:assert/strict');
const db = require('../data/content.json');
const cards = [...db.catalog.entries,...db.catalog_additions.entries];

module.exports = async function checkStudy(page) {
  const panel = page.locator('#detail [data-study]');
  const search = page.locator('#search');
  await page.locator('[data-dua-group="study"]').click();
  assert.equal(await page.locator('[data-open^="dua:"]').count(),3);
  for (const [n, ids] of [[112,[94,926]], [113,[926,94,90]], [114,[926,94]]]) {
    const card = cards.find(c=>c.id==='q_surah_'+n);
    await search.fill(n+':'+card.segments.length);
    assert.equal(await page.locator('[data-open^="dua:"]').count(),1);
    await page.locator('[data-open="dua:'+card.id+'"]').click();
    for (const lang of ['tg','ru']) {
      if (lang==='ru') await page.evaluate(()=>document.querySelector('[data-language="ru"]').click());
      await panel.locator('summary').scrollIntoViewIfNeeded();
      assert.equal(await panel.getAttribute('lang'),lang);
      assert.equal(await panel.evaluate(el=>el.open && el.scrollWidth<=el.clientWidth+2),true);
      assert.deepEqual(await panel.locator('a').evaluateAll(as=>as.map(a=>a.href)),
        ids.map(id=>'https://quran.com/'+n+':1/tafsirs/'+id));
      assert.equal(await panel.locator('h3').count(),3);
      assert.match(await panel.innerText(),lang==='tg'?/Заминаи нузул/:/Контекст ниспослания/);
      assert.deepEqual(await page.locator('#detail .verse-arabic').allTextContents(),card.segments.map(s=>s.arabicText));
      assert.equal(await page.locator('#detail [data-tg-meaning]').count(),lang==='tg'?card.segments.length:0);
    }
    await page.keyboard.press('Escape');
    await page.locator('[data-language="tg"]').click();
  }
  for(const term of ['Қуртубӣ','Куртуби']) {
    await search.fill(term);
    assert.equal(await page.locator('[data-open="dua:q_surah_113"]').count(),1);
  }
  await page.locator('[data-back="dua"]').click();
};
