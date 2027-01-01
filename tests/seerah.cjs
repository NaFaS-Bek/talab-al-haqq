'use strict';
const {clickNav}=require('./navigation-action.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve('build/website');
const server=require('node:http').createServer((req,res)=>{
 const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();
 res.setHeader('content-type',({'.html':'text/html;charset=utf-8','.css':'text/css','.js':'application/javascript','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2'})[path.extname(f)]||'application/octet-stream');
 fs.createReadStream(f).pipe(res);
});
server.listen(0,'127.0.0.1',async()=>{
 let browser;
 try{
 browser=await chromium.launch(process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{});
 const base='http://127.0.0.1:'+server.address().port+'/';
const {lessons,resources,sources,stages}=require('../data/seerah.json'),db=require('../data/content.json'),caliphs=require('../data/caliph_history.json');
assert.equal(lessons.length,14);assert.equal(Object.keys(stages).length,4);
const seen=new Set(),used=new Set(),refs=new Set();
function pair(x){assert(x?.ru?.trim()&&x?.tg?.trim()&&/[А-Яа-я]/.test(x.ru)&&/[А-Яа-я]/.test(x.tg),JSON.stringify(x))}
for(const l of lessons){
 assert(/^[a-z-]+$/.test(l.id));assert.equal(l.parts.length,2);
 for(const x of [stages[l.stage],l.title,l.summary,l.life,l.time,...l.parts.flatMap(p=>[p.title,p.body])])pair(x);
 for(const s of [l.id,...l.verses,...[l.title,l.summary,l.life].flatMap(x=>[x.ru,x.tg])]){assert(!seen.has(s),s);seen.add(s)}
 for(const k of l.sources){
  refs.add(k);const s=sources[k];pair(s.title);pair(s.detail);assert.equal(new URL(s.url).protocol,'https:');
  if(s.type==='hadith')assert.equal(s.url,'https://sunnah.com/'+s.ref);
 }
 for(const k of l.links){used.add(k);const r=resources[k];pair(r.title);
  if(r.target.startsWith('#')){assert(/^#(ethics|aqida|hadith)\/[a-z_0-9-]+$/.test(r.target));continue}
  const [type,id]=r.target.split(':');
  assert(({lib:db.library.items,history:db.history.events,caliph:caliphs.profiles})[type].some(x=>x.id===id),id);
 }
}
assert.equal(used.size,Object.keys(resources).length);
assert.equal(refs.size,Object.keys(sources).length);
assert.equal(lessons.flatMap(l=>l.verses).length,32);
console.log('PASS data',lessons.length,used.size,refs.size);
const errors=[];const watch=p=>{p.setDefaultTimeout(7500);p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})};
const ctx=await browser.newContext({serviceWorkers:'block'}),p=await ctx.newPage();watch(p);
const state={nfs_favs:'["lib:prophet_muhammad"]',nfs_quran_bookmarks_v1:'["2:255"]',nfs_beginner_read_v1:'["five-pillars"]'};
await p.addInitScript(s=>{for(const [k,v] of Object.entries(s))if(!localStorage.getItem(k))localStorage.setItem(k,v)},state);
await p.goto(base,{waitUntil:'networkidle'});
await clickNav(p,'library');await p.click('.sir-entry');
await p.waitForSelector('.sir-grid');
assert.equal(await p.locator('.sir-grid a').count(),14);
await p.click('.sir-row a');await p.waitForSelector('.sir-course summary');
await p.click('.sir-course [data-open]');await p.waitForSelector('.sheet');await p.keyboard.press('Escape');
await p.reload();await p.waitForSelector('.sir-course summary');
await p.evaluate(()=>seerah.connect([]));
const go=async(p,id)=>{
 await p.evaluate(id=>location.hash='seerah/'+id,id);
 await p.waitForFunction(id=>document.querySelector('.sir-course [data-q-open-saved]')?.dataset.qOpenSaved===id,lessons.find(x=>x.id===id).verses[0]);
};
for(const width of [320,390,1280]){
 await p.setViewportSize({width,height:820});
 for(const lang of ['tg','ru']){
  await p.click('[data-language='+lang+']');
  for(let mode=0;mode<2;mode++){
   await p.click('#themeBtn');
   await p.evaluate(()=>location.hash='seerah');await p.waitForSelector('.sir-grid');
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   for(const l of lessons){
    await go(p,l.id);
    await p.locator('.sir-course summary').focus();await p.keyboard.press('Enter');
    const r=await p.evaluate(()=>({w:document.documentElement.scrollWidth,body:document.querySelector('.sir-course').innerText,hrefs:[...document.querySelectorAll('.sir-course a')].map(a=>a.getAttribute('href'))}));
    assert(r.w<=width,l.id+': '+r.w);
    for(const s of [l.title,l.summary,l.time,l.life,...l.parts.flatMap(x=>[x.title,x.body]),...l.sources.flatMap(k=>[sources[k].title,sources[k].detail])])
      assert(r.body.includes(s[lang]),lang+' '+l.id+' '+s[lang].slice(0,40)+' '+r.body.slice(0,130));
    for(const k of l.sources)assert(r.hrefs.includes(sources[k].url),k);
    for(const k of l.links)if(!resources[k].target.startsWith('#'))assert(r.body.includes(resources[k].title[lang]),k);
   }
   console.log('PASS',width,lang,await p.evaluate(()=>document.body.classList.contains('light')?'light':'dark'));
  }
 }
}


for(const r of Object.values(resources).filter(x=>x.target.startsWith('#'))){
 const l=lessons.find(x=>x.links.some(k=>resources[k]===r));
 await go(p,l.id);
 const sel='.sir-course a[href="'+r.target+'"]';
 assert.equal(await p.locator(sel).count(),0);
 await p.evaluate(href=>seerah.connect([{href,published:true,reviewStatus:'approved'}]),r.target);
 assert.equal(await p.locator(sel).count(),1);
 await p.evaluate(href=>seerah.connect([{href,published:true,reviewStatus:'hold_for_source_review'}]),r.target);
 assert.equal(await p.locator(sel).count(),0);
}
const offline=await browser.newContext(),o=await offline.newPage();watch(o);
await o.goto(base);
await o.waitForFunction(()=>navigator.serviceWorker.controller&&performance.getEntriesByType('navigation')[0]?.type==='reload',null,{timeout:90000});
await offline.setOffline(true);
await o.goto(base+'#seerah/khumm');await o.reload();
await o.waitForSelector('.sir-course summary');
await o.click('.sir-course summary');await o.click('[data-language=tg]');
assert(await o.locator('.sir-course details').evaluate(d=>d.open));
assert((await o.innerText('.sir-course')).includes(lessons[12].life.tg));
for(const lang of ['tg','ru']){
 await o.click('[data-language='+lang+']');
 for(const [key,r] of Object.entries(resources)){
  const l=lessons.find(x=>x.links.includes(key));
  await go(o,l.id);
  if(!r.target.startsWith('#')){
   await o.click('.sir-course [data-open="'+r.target+'"]');await o.waitForSelector('.sheet');
   assert(await o.evaluate(k=>active?.key===k,r.target),r.target);
   await o.keyboard.press('Escape');await o.waitForSelector('.sheet',{state:'hidden'});
  }
 }
 for(const l of lessons)for(const k of l.verses){
  await go(o,l.id);await o.click('.sir-course [data-q-open-saved="'+k+'"]');
  await o.waitForSelector('[data-reading-ayah="'+k+'"]');
 }
 console.log('PASS offline',lang);
}
for(const [k,v] of Object.entries(state))assert.equal(await p.evaluate(k=>localStorage.getItem(k),k),v);
assert.deepEqual(errors,[]);console.log('PASS stored state');
} catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
});
