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
const {lessons,resources,views,stages}=require('../data/afterlife.json'),db=require('../data/content.json');
assert.equal(lessons.length,12);assert.equal(Object.keys(stages).length,4);
const seen=new Set(),used=new Set();
function pair(x){assert(x?.ru?.trim()&&x?.tg?.trim()&&/[А-Яа-я]/.test(x.ru)&&/[А-Яа-я]/.test(x.tg),JSON.stringify(x))}
for(const v of views){
 assert(lessons.some(l=>l.id===v.lesson));pair(v.title);pair(v.work);pair(v.body);
 assert.equal(new URL(v.url).protocol,'https:');assert(!seen.has(v.id));seen.add(v.id)
}
for(const l of lessons){
 assert(/^[a-z-]+$/.test(l.id));assert.equal(l.parts.length,2);
 for(const x of [stages[l.stage],l.title,l.summary,l.life,l.term,l.hadith.meaning,l.hadith.narrator,...l.parts.flatMap(p=>[p.title,p.body])])pair(x);
 for(const s of [l.id,l.hadith.key,...l.verses,...[l.title,l.summary,l.life].flatMap(x=>[x.ru,x.tg])]){assert(!seen.has(s),s);seen.add(s)}
 assert.equal(l.hadith.url,'https://sunnah.com/'+l.hadith.key);
 for(const k of l.links){used.add(k);const r=resources[k];pair(r.title);
  if(r.deferred)assert(/^#(ethics|aqida|seerah)\/[a-z-]+$/.test(r.target));
  else if(!r.target.startsWith('#hadith/'))assert(db.library.items.some(x=>'lib:'+x.id===r.target));
 }
}
assert.equal(used.size,Object.keys(resources).length);
assert.equal(lessons.flatMap(l=>l.verses).length,33);
console.log('PASS data',lessons.length,used.size,views.length);
const errors=[];const watch=p=>{p.setDefaultTimeout(14000);p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})};
const ctx=await browser.newContext({serviceWorkers:'block'}),p=await ctx.newPage();watch(p);
const state={nfs_favs:'["lib:prophet_muhammad"]',nfs_quran_bookmarks_v1:'["2:255"]',nfs_beginner_read_v1:'["five-pillars"]'};
await p.addInitScript(s=>{for(const [k,v] of Object.entries(s))if(!localStorage.getItem(k))localStorage.setItem(k,v)},state);
await p.goto(base,{waitUntil:'networkidle'});
await clickNav(p,'library');await p.click('.af-entry');
await p.waitForSelector('.af-grid');
assert.equal(await p.locator('.af-grid a').count(),12);
await p.click('.af-row a');await p.waitForSelector('.af-course summary');
await p.click('.af-course [data-open]');await p.waitForSelector('.sheet');await p.keyboard.press('Escape');
await p.reload();await p.waitForSelector('.af-course summary');
await p.evaluate(()=>afterlife.connect([]));
const go=async(p,id)=>{
 await p.evaluate(id=>location.hash='afterlife/'+id,id);
 await p.waitForFunction(id=>document.querySelector('.af-course details')?.dataset.topic===id,id);
};
for(const width of [320,390,1280,1920]){
 await p.setViewportSize({width,height:820});
 for(const lang of ['tg','ru']){
  await p.click('[data-language='+lang+']');
  for(let mode=0;mode<2;mode++){
   await p.click('#themeBtn');
   await p.evaluate(()=>location.hash='afterlife');await p.waitForSelector('.af-grid');
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   for(const l of lessons){
    await go(p,l.id);
    await p.locator('.af-course summary').focus();await p.keyboard.press('Enter');
    const r=await p.evaluate(()=>({w:document.documentElement.scrollWidth,body:document.querySelector('.af-course').innerText,hrefs:[...document.querySelectorAll('.af-course a')].map(a=>a.getAttribute('href'))}));
    assert(r.w<=width,l.id+': '+r.w);
    for(const s of [l.title,l.summary,l.term,l.life,l.hadith.meaning,l.hadith.narrator,...l.parts.flatMap(x=>[x.title,x.body]),...views.filter(v=>v.lesson===l.id).flatMap(v=>[v.title,v.work,v.body])])
      assert(r.body.includes(s[lang]),lang+' '+l.id+' '+s[lang].slice(0,40)+' '+r.body.slice(0,130));
    assert(r.hrefs.includes(l.hadith.url));
    for(const v of views.filter(v=>v.lesson===l.id))assert(r.hrefs.includes(v.url));
    for(const k of l.verses)assert(r.hrefs.includes('#quran/'+k));
    for(const k of l.links)if(resources[k].deferred)assert(!r.hrefs.includes(resources[k].target));
    for(const k of l.links)if(!resources[k].target.startsWith('#'))assert(r.body.includes(resources[k].title[lang]),k);
   }
   console.log('PASS',width,lang,await p.evaluate(()=>document.body.classList.contains('light')?'light':'dark'));
  }
 }
}


for(const r of Object.values(resources).filter(x=>x.deferred)){
 const l=lessons.find(x=>x.links.some(k=>resources[k]===r));
 await go(p,l.id);
 const sel='.af-course a[href="'+r.target+'"]';
 assert.equal(await p.locator(sel).count(),0);
 await p.evaluate(href=>afterlife.connect([{href,published:true,reviewStatus:'approved'}]),r.target);
 assert.equal(await p.locator(sel).count(),1);
 await p.evaluate(href=>afterlife.connect([{href,published:true,reviewStatus:'hold_for_source_review'}]),r.target);
 assert.equal(await p.locator(sel).count(),0);
}
const offline=await browser.newContext(),o=await offline.newPage();watch(o);
await o.goto(base);
await o.waitForFunction(()=>navigator.serviceWorker.controller&&performance.getEntriesByType('navigation')[0]?.type==='reload',null,{timeout:90000});
await offline.setOffline(true);
await o.goto(base+'#afterlife/sirat');await o.reload();
await o.waitForSelector('.af-course summary');
await o.click('.af-course summary');await o.click('[data-language=tg]');
assert(await o.locator('.af-course details').evaluate(d=>d.open));
assert((await o.innerText('.af-course')).includes(lessons[8].life.tg));
for(const lang of ['tg','ru']){
 await o.click('[data-language='+lang+']');
 for(const [key,r] of Object.entries(resources)){
  const l=lessons.find(x=>x.links.includes(key));
  await go(o,l.id);
  if(r.target.startsWith('#hadith/')){
   await o.click('.af-course a[href="'+r.target+'"]');await o.waitForSelector('.hl-full');
   assert((await o.innerText('.hl-full')).includes(r.target.split('_').at(-1)));
   await o.goBack();await o.waitForSelector('.af-course details[data-topic="'+l.id+'"]',{state:'attached'});
  }else if(!r.deferred){
   await o.click('.af-course [data-open="'+r.target+'"]');await o.waitForSelector('.sheet');
   assert(await o.evaluate(k=>active?.key===k,r.target),r.target);
   await o.keyboard.press('Escape');await o.waitForSelector('.sheet',{state:'hidden'});
  }
 }
 for(const l of lessons)for(const k of l.verses){
  await go(o,l.id);await o.click('.af-course a[href="#quran/'+k+'"]');
  await o.waitForSelector('[data-reading-ayah="'+k+'"]');
  await o.goBack();await o.waitForSelector('.af-course details[data-topic="'+l.id+'"]',{state:'attached'});
 }
 console.log('PASS offline',lang);
}
await go(p,'life');for(const l of lessons.slice(1)){await p.click('.af-course nav a[href="#afterlife/'+l.id+'"]');await p.waitForSelector('.af-course details[data-topic="'+l.id+'"]',{state:'attached'})}
for(const [k,v] of Object.entries(state))assert.equal(await p.evaluate(k=>localStorage.getItem(k),k),v);
assert.deepEqual(errors,[]);console.log('PASS stored state');
} catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
});
