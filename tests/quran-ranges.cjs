'use strict';
const {clickNav}=require('./navigation-action.cjs');
const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');

// Exercise long pagination with metadata only. No synthetic scripture or commentary.
const ctx=vm.createContext({
  document:{addEventListener(){}}, clean:String, section:()=>'', isTajik:()=>false,
  quranCore:{}, surahStudies:{}, quranTopics:{}, duaGroup:null, get:(_key,fallback)=>fallback
});
vm.runInContext(fs.readFileSync('quran.js','utf8'),ctx);
const ranges=Array.from({length:15},(_,i)=>({from:20*i+1,to:Math.min(286,20*i+20),file:'test-'+i}));
ctx.row={number:0,meta:{title:{ru:'Тест'},topics:[],count:286,first:'0:1',ranges,sources:[],ru:{}}};
for(const v of [1,10,11,20,21,280,281,286]){
  ctx.v=v;
  const html=vm.runInContext('qSelection={index:0,verse:v};renderAyah(row,v)',ctx);
  const pageSelector=html.match(/<select id="q-page"[\s\S]*?<\/select>/)?.[0]||'';
  assert.equal((pageSelector.match(/<option /g)||[]).length,29,'All 29 page ranges must remain selectable');
  assert.equal((html.match(/aria-current="true"/g)||[]).length,1);
  assert(!html.includes('data-q-surah-audio'), 'Synthetic pagination must not expose an audio panel');
  assert(html.includes('data-ayah="0:'+v+'" aria-current="true"'));
  assert((html.match(/data-ayah=/g)||[]).length<=12);
  assert.equal(ctx.rangeFor(ctx.row,v).file,'test-'+Math.floor((v-1)/20));
}
assert.equal(ctx.rangeFor(ctx.row,287),undefined);

module.exports=async function checkIndependence(browser){
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width:390,height:844}});
  try {
    await page.route('**/data/content.json',route=>route.abort());
    await page.goto('http://127.0.0.1:8765/',{waitUntil:'networkidle'});
    await clickNav(page,'quran');
    assert.equal(await page.locator('#screen [data-ayah]').count(),114);
    for(const key of ['1:1','107:4','111:5','89:30','90:11','92:12','84:25','85:22','86:17','87:19','88:26','79:46','80:42','81:29','82:19','83:36','76:31','77:50','78:40','73:20','74:56','75:40','70:44','71:28','72:28','67:30','68:52','69:52','64:18','65:12','66:12','61:14','62:11','63:11','60:13','59:24','58:22','57:29','56:96','55:78','54:55','53:62','52:49','51:60','50:45','49:18','48:29','47:38','46:35','45:37','44:59','43:89','42:53','41:54','40:85','39:75','38:88','37:182','36:83','35:45','34:54','33:73','32:30','31:34','30:60','29:69','28:88','27:93','26:227','25:77','24:64','23:118','22:78','21:112','20:135','19:10','19:11','19:20','19:21','19:98','18:20','18:21','18:110','17:20','17:21','17:111','16:20','16:21','16:128','15:20','15:21','15:99','14:20','14:21','14:52','13:20','13:21','13:43','12:20','12:21','12:111','11:20','11:21','11:123','10:20','10:21','10:109','9:1','9:20','9:21','9:129','8:75','7:206','6:165','5:6','5:120','4:1','4:20','4:21','4:43','4:176','3:1','3:20','3:21','3:200','2:1','2:20','2:21','2:80','2:81','2:249','2:255','2:281','2:286']){
      await page.fill('#search',key);
      await page.press('#search','Enter');
      await page.waitForSelector('[data-commentary] a');
      assert.equal(await page.locator('[data-current-ayah]').getAttribute('data-current-ayah'),key);
      await page.click('[data-range] summary');
      await page.waitForSelector('[data-range-body] .arabic');
      if(key.startsWith('19:') || key.startsWith('2:')){
        const v=Number(key.split(':')[1]);
        const start=Math.floor((v-1)/10)*10+1;
        assert.equal(await page.locator('[data-range-start]').count(),key.startsWith('2:')?29:10);
        assert.equal(await page.locator('[data-range-start][aria-pressed=true]').getAttribute('data-range-start'),String(start));
        assert.equal(await page.locator('[data-range-body] .arabic').count(),key.startsWith('2:')?(start===281?6:10):(start===91?8:10));
        assert((await page.locator('[data-range-body] .arabic').allTextContents()).includes(await page.locator('[data-current-ayah] .arabic').textContent()));
      }
      await page.click('[data-q-list]');
    }
    await page.click('[data-language="tg"]');
    assert.equal(await page.locator('#screen h2').innerText(),'Омӯзиши Қуръон');
  } finally { await page.close(); }
};
