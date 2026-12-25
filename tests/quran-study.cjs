'use strict';
const assert = require('node:assert/strict');
const db = require('../data/content.json');
const cards = [...db.catalog.entries,...db.catalog_additions.entries];

module.exports = async function checkStudy(page) {
  await checkLibrary(page);
  const panel = page.locator('#detail [data-study]');
  const search = page.locator('#search');
  await page.locator('[data-dua-group="study"]').click();
  assert.equal(await page.locator('[data-open^="dua:"]').count(),7);
  for (const [n, ids] of [[1,[94,926,14]], [103,[926,94,90]], [108,[926,94,90]], [109,[15,94,90]], [112,[94,926]], [113,[926,94,90]], [114,[926,94]]]) {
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

async function checkLibrary(page) {
  const menu=page.locator('#nav [data-tab="quran"]');
  assert.equal(await menu.innerText(),'Қуръон');
  await menu.click();
  const search=page.locator('#search');
  const results=page.locator('#screen [data-ayah]');
  assert.equal(await results.count(),7);
  assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').filter(r=>/quran\/.+\.json/.test(r.name)).length),0);
  await page.selectOption('#q-topic','patience');
  assert.equal(await results.count(),1);
  assert.equal(await results.first().getAttribute('data-ayah'),'103:1');
  await page.selectOption('#q-topic','');
  await search.fill('ҳасад');
  assert.equal(await results.first().getAttribute('data-ayah'),'113:1');
  await search.fill('1:8');
  assert.equal(await results.count(),0);
  await page.click('[data-q-clear]');
  const requests=[];
  const onRequest=r=>{if(/quran\/.+\.json/.test(r.url())) requests.push(r.url())};
  page.on('request',onRequest);
  const keys=['1:5','103:3','108:2','109:1','112:1','113:4','114:2'];
  for(const key of keys){
    await search.fill(key);
    await search.press('Enter');
    const card=cards.find(c=>c.id==='q_surah_'+key.split(':')[0]);
    const segment=card.segments.find(s=>s.verseKey===key);
    assert.equal(await page.locator('[data-current-ayah] .arabic').textContent(),segment.arabicText);
    const link=page.locator('[data-commentary] a');
    assert.equal(await link.getAttribute('href'),'https://quran.com/'+key+'/tafsirs/'+({'109:1':15,'114:2':15,'112:1':94}[key]||926));
    const tg=await page.locator('[data-commentary] .bodycopy').textContent();
    await page.click('[data-language="ru"]');
    assert.equal(await page.locator('[data-current-ayah] .verse-translation').textContent(),segment.translationRu);
    assert.notEqual(await page.locator('[data-commentary] .bodycopy').textContent(),tg);
    await page.click('[data-neighbors] summary');
    assert.equal(await page.locator('[data-neighbors] .arabic').count(),['1:5','108:2','113:4','114:2'].includes(key)?2:1);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await page.click('[data-language="tg"]');
    if(key==='1:5'){
      await page.click('.q-topics [data-ayah="1:6"]');
      await page.waitForSelector('[data-commentary="1:6"] a');
    }
    await page.click('[data-q-list]');
    assert.equal(await search.inputValue(),key);
  }
  page.off('request',onRequest);
  assert.equal(requests.length,2,'Each commentary chunk loads only once');
  await page.click('#nav [data-tab="dua"]');
}
const fs = require('node:fs');
const {surahStudies,quranTopics}=require('node:vm').runInNewContext(
  fs.readFileSync('data/quran/catalog.js','utf8')+';({surahStudies,quranTopics})');
const chunks = new Map();
const keys = new Set();
for (const [id,study] of Object.entries(surahStudies)) {
  const card=cards.find(c=>c.id===id);
  assert.equal(card.segments[0].verseKey,study.first);
  assert.equal(card.segments.length,study.count);
  assert(study.topics.length && study.topics.every(t=>quranTopics[t]?.length===2));
  assert.match(study.chunk,/^[a-z0-9-]+$/);
  if(!chunks.has(study.chunk)) chunks.set(study.chunk,require('../data/quran/'+study.chunk+'.json'));
  const notes=chunks.get(study.chunk);
  for(const lang of ['ru','tg']){
    assert.equal(study.review[lang],study.count);
    for(const field of ['tafsir','context','lesson']) assert(study[lang][field]?.trim());
  }
  assert.equal(study.review.tafsir,card.segments.filter(s=>notes[s.verseKey]?.ru && notes[s.verseKey].tg).length);
  for(const {verseKey} of card.segments){
    assert(!keys.has(verseKey));
    keys.add(verseKey);
    const note=notes[verseKey];
    assert.equal(note.source,({'109:1':15,'114:2':15,'112:1':94,'1:1':94}[verseKey]||926));
    assert(note.ru.trim() && note.tg.trim() && note.ru!==note.tg);
  }
}
assert.equal(keys.size,34);
assert.equal([...chunks.values()].reduce((n,c)=>n+Object.keys(c).length,0),keys.size);
