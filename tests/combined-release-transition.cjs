'use strict';
// Run with: node tests/combined-release-transition.cjs <previous-built-site> <candidate-built-site>
// Both builds must be independently made by the real packager, not modified copies.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {createHash}=require('node:crypto');
const {chromium}=require('playwright');
const [previous,candidate]=process.argv.slice(2).map(p=>path.resolve(p));
assert(previous&&candidate&&previous!==candidate,'Supply separate complete builds');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
function release(dir){
  const found=fs.readFileSync(path.join(dir,'sw.js'),'utf8').match(/^const RELEASE = (\{[^\r\n]+\});\r?$/m);
  assert(found,'Missing release manifest '+dir);
  const r=JSON.parse(found[1]);
  assert.equal(digest(JSON.stringify(r.resources)),r.version);
  for(const [name,sha] of Object.entries(r.resources))assert.equal(digest(fs.readFileSync(path.join(dir,name))),sha,name);
  return r;
}
const oldRelease=release(previous),newRelease=release(candidate);
assert.notEqual(oldRelease.version,newRelease.version);
const courseRelease=process.env.COURSE_RELEASE==='1';
for(const name of (courseRelease?['app.js','style.css','index.html']:['app.js','data/content.json']))assert.notEqual(oldRelease.resources[name],newRelease.resources[name],name);
const mime={'.html':'text/html;charset=utf-8','.css':'text/css;charset=utf-8','.js':'application/javascript;charset=utf-8','.json':'application/json;charset=utf-8','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff','.png':'image/png','.txt':'text/plain;charset=utf-8'};
let root=previous;
const server=http.createServer((req,res)=>{
  let p;
  try { p=decodeURIComponent(new URL(req.url,'http://localhost').pathname); }
  catch { return res.writeHead(400).end(); }
  if(p.endsWith('/'))p+='index.html';
  let f=path.resolve(root,'.'+p);
  if(!f.startsWith(root+path.sep))return res.writeHead(403).end();
  if(!fs.existsSync(f)&&!path.extname(p))f+='.html';
  if(!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();
  res.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});
  if(req.method==='HEAD')return res.end();
  fs.createReadStream(f).pipe(res);
});
const ready=page=>page.waitForFunction(()=>document.querySelector('#offlineStatus')?.textContent==='Доступно офлайн',null,{timeout:120000});
async function active(page,expected){
  await page.waitForFunction(async version=>{
    if(!navigator.serviceWorker.controller)return false;
    const r=await new Promise(resolve=>{
      const c=new MessageChannel(),timer=setTimeout(()=>{c.port1.close();resolve(null)},3000);
      c.port1.onmessage=e=>{clearTimeout(timer);c.port1.close();resolve(e.data)};
      navigator.serviceWorker.controller.postMessage({type:'NFS_PWA_STATUS'},[c.port2]);
    });
    return r?.state==='ready'&&r.activeVersion===version;
  },expected,{timeout:120000});
}
const keys=['nfs_favs','nfs_counts','nfs_theme','nfs_reading','nfs_beginner_read_v1','nfs_beginner_path_v1','nfs_quran_bookmarks_v1'];
const storage=page=>page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),keys);
async function cachedSha(page,name){
  return page.evaluate(async name=>{
    const r=await fetch('./'+name);
    if(!r.ok)throw Error(name+' status '+r.status);
    const h=await crypto.subtle.digest('SHA-256',await r.arrayBuffer());
    return [...new Uint8Array(h)].map(n=>n.toString(16).padStart(2,'0')).join('');
  },name);
}
async function seed(page){
  await page.locator('.bottom [data-tab="library"]').click();
  await page.locator('#search').fill('Адам');
  await page.locator('[data-open="lib:prophet_adam"]').first().click();
  await page.locator('#detail [data-fav]').click();
  await page.keyboard.press('Escape');
  await page.locator('#themeBtn').click();
  await page.locator('.bottom [data-tab="dua"]').click();
  await page.locator('[data-dua-group="morning"]').click();
  const dua=page.locator('[data-open^="dua:"]').first();
  const countId=(await dua.getAttribute('data-open')).split(':')[1];
  await dua.click();
  await page.locator('#detail [data-count="plus"]').click();
  await page.keyboard.press('Escape');
  await page.locator('#nav [data-tab="home"]').click();
  await page.locator('.hero [data-beginner]').click();
  await page.locator('[data-beginner-mark="five-pillars"]').click();
  await page.locator('[data-course-count]').waitFor();
  await page.locator('[data-course-stage="five-pillars"] > summary').click();
  await page.locator('[data-course-mark="five-pillars-1"]').click();
  assert.equal(await page.locator('[data-course-count]').textContent(),'1 / 23');
  await page.locator('#nav [data-tab="home"]').click();
  await page.locator('#nav [data-tab="quran"]').click();
  await page.locator('#search').fill('113:4');
  await page.locator('#search').press('Enter');
  await page.waitForSelector('[data-commentary="113:4"] a');
  await page.locator('[data-q-bookmark="113:4"]').click();
  await page.locator('#nav [data-tab="home"]').click();
  const saved=await storage(page);
  assert(saved.nfs_favs?.includes('lib:prophet_adam'));
  assert(saved.nfs_counts?.includes(countId));
  assert(saved.nfs_reading?.includes('last'));
  assert(saved.nfs_quran_bookmarks_v1?.includes('113:4'));
  for(const k of keys)assert.notEqual(saved[k],null,'Missing seeded '+k);
  return saved;
}
async function run(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try{
    browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
    const base='http://127.0.0.1:'+server.address().port+'/';
    const ctx=await browser.newContext({serviceWorkers:'allow',viewport:{width:390,height:844}});
    const page=await ctx.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base,{waitUntil:'domcontentloaded'});
    await page.locator('#screen .hero h1').waitFor();
    await active(page,oldRelease.version);await ready(page);
    const saved=await seed(page);
    // Verify that the installed old version serves the exact old bytes offline.
    await ctx.setOffline(true);
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#screen .hero h1').waitFor();
    await active(page,oldRelease.version);
    for(const name of ['app.js','data/content.json'])assert.equal(await cachedSha(page,name),oldRelease.resources[name],name);
    assert.deepEqual(await storage(page),saved,'Old offline reload erased saved data');
    // Keep the same origin, context and live page. No SW unregister or storage reset.
    root=candidate;
    await ctx.setOffline(false);
    await page.waitForFunction(()=>document.querySelector('#updateBanner')&&!document.querySelector('#updateBanner').hidden,null,{timeout:120000});
    const navigation=page.waitForNavigation({waitUntil:'domcontentloaded',timeout:120000});
    await page.locator('#reloadUpdate').click();
    await navigation;
    await page.locator('#screen .hero h1').waitFor();
    await active(page,newRelease.version);await ready(page);
    assert.deepEqual(await storage(page),saved,'Combined update erased saved data');
    await ctx.setOffline(true);
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#screen .hero h1').waitFor();
    await active(page,newRelease.version);
    for(const name of ['app.js','data/content.json'])assert.equal(await cachedSha(page,name),newRelease.resources[name],name);
    assert.deepEqual(await storage(page),saved,'New offline reload erased saved data');
    // Real public routes on the new offline release, using the reader's saved data.
    await page.locator('.hero [data-beginner]').click();
    assert.equal(await page.locator('[data-beginner-count]').textContent(),'1 / 9');
    await page.locator('[data-course-count]').waitFor();
    assert.equal(await page.locator('[data-course-count]').textContent(),'1 / 23');
    await page.locator('#nav [data-tab="quran"]').click();
    await page.locator('#navMore').click();
    await page.locator('#nav [data-tab="progress"]').click();
    await page.locator('.progress-bookmarks [data-q-open-saved="113:4"]').click();
    await page.waitForSelector('[data-commentary="113:4"] a');
    assert.equal(await page.locator('[data-q-bookmark="113:4"]').getAttribute('aria-pressed'),'true');
    const search=async(category,term)=>{
      await page.locator('#qSearchBtn').click();
      await page.locator('#site-filter').selectOption(category);
      await page.locator('#search').fill(term);
      await page.locator('#search').press('Enter');
    };
    await search('history','аль-Джухфы');
    await page.locator('.site-hit[data-result*="event_ghadir_khumm"][data-result*="paragraph-when_where"]').first().click();
    await page.waitForSelector('#detail #paragraph-when_where:focus');
    assert.match(await page.locator('#detail .detailtitle').textContent(),/Гадир/i);
    await page.goBack();await page.waitForSelector('#site-filter');
    await page.locator('[data-language="tg"]').click();
    await search('people','Хадиҷа');
    await page.locator('.site-hit[data-result*="person_khadija"]').first().click();
    await page.waitForSelector('#detail [data-tg-history-person]');
    assert.equal(await page.locator('#detail [data-tg-untranslated]').count(),0);
    await page.goBack();await page.waitForSelector('#site-filter');
    await page.locator('[data-language="ru"]').click();
    await search('hadith','6014');
    await page.locator('.site-hit[href="#hadith/wisdom_h_bukhari_6014"]').click();
    await page.waitForSelector('.hl-full');
    await page.locator('a[href="#quran/4:36"]').click();
    await page.waitForSelector('[data-reading-ayah="4:36"] .verse-arabic');
    await search('hadith','wisdom_history_zayd_review');
    await page.waitForFunction(()=>!siteSearch.stats().pending.length);
    assert.deepEqual(await page.evaluate(()=>siteSearch.stats().errors),[]);
    assert.equal(await page.locator('.site-hit').count(),0);
    await page.goto(base+'#hadith/wisdom_history_zayd_review',{waitUntil:'domcontentloaded'});
    await page.locator('#screen a[href="#hadith"]').waitFor();
    assert.equal(await page.locator('.hl-full').count(),0);
    if(courseRelease){
      for(const [id,lesson,selector] of [['aqida','shahada','.aq-course'],['ethics','intention','.eth-course'],['seerah','khumm','.sir-course'],['afterlife','sirat','.af-course']]){
        await page.goto(base+'#'+id+'/'+lesson);await page.locator(selector+' details').waitFor();
        assert.equal(await cachedSha(page,'data/'+id+'.json'),newRelease.resources['data/'+id+'.json'],id);
      }
    }
    assert.deepEqual(errors,[]);
    console.log('PASS real combined offline transition, exact changed assets, retained state, offline public routes');
    await ctx.close();
  }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
