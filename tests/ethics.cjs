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
const {lessons,resources}=require('../data/ethics.json'),db=require('../data/content.json');
assert.equal(lessons.length,12);
const seen=new Set(),used=new Set();
function pair(x){
 assert(x?.ru?.trim()&&x?.tg?.trim()&&/[А-Яа-я]/.test(x.ru)&&/[А-Яа-я]/.test(x.tg));
 assert(!/[a-z]/i.test(x.tg),x.tg);
}
for(const l of lessons){
 assert(/^[a-z-]+$/.test(l.id));assert.equal(l.parts.length,2);
 for(const x of [l.title,l.summary,l.question,l.example,l.practice,l.hadith.narrator,l.hadith.meaning,...l.parts.flatMap(p=>[p.title,p.body])])pair(x);
 if(l.note){pair(l.note.body);pair(l.note.title);assert.equal(new URL(l.note.url).hostname,'www.sistani.org')}
 assert.equal(l.hadith.url,'https://sunnah.com/'+l.hadith.key);
 if(l.hadith.existingId)assert(db.wisdom_hadith.items.some(x=>x.id===l.hadith.existingId));
 for(const s of [l.id,l.hadith.key,...l.verses,...[l.title,l.summary,l.question,l.example,l.practice].flatMap(x=>[x.ru,x.tg])]){assert(!seen.has(s),s);seen.add(s)}
 for(const k of l.links){used.add(k);const r=resources[k];pair(r.title);
  const [type,id]=r.target.split(':');
  if(type==='lib')assert(db.library.items.some(x=>x.id===id),id);
  else if(type==='dua')assert([...db.catalog.entries,...db.catalog_additions.entries].some(x=>x.id===id),id);
  else assert(['#beginner','story'].includes(type));
 }
}
assert.equal(used.size,Object.keys(resources).length);
assert.equal(lessons.flatMap(l=>l.verses).length,21);
console.log('PASS data',lessons.length,used.size);
const errors=[];const watch=p=>{p.setDefaultTimeout(7500);p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})};
const ctx=await browser.newContext({serviceWorkers:'block'}),p=await ctx.newPage();watch(p);
await p.goto(base,{waitUntil:'networkidle'});
await clickNav(p,'library');await p.click('.eth-entry');
await p.waitForSelector('.eth-grid');
assert.equal(await p.locator('.eth-grid a').count(),12);
await p.click('.eth-row a');await p.waitForSelector('.eth-course summary');
await p.click('.eth-course [data-open]');await p.waitForSelector('.sheet');await p.keyboard.press('Escape');
await p.reload();await p.waitForSelector('.eth-course summary');
const go=async(p,id)=>{
 await p.evaluate(id=>location.hash='ethics/'+id,id);
 await p.waitForFunction(id=>document.querySelector('.eth-course [data-q-open-saved]')?.dataset.qOpenSaved===id,lessons.find(x=>x.id===id).verses[0]);
};
for(const width of [320,390,1280]){
 await p.setViewportSize({width,height:820});
 for(const lang of ['tg','ru']){
  await p.click('[data-language='+lang+']');
  for(let mode=0;mode<2;mode++){
   await p.click('#themeBtn');
   await p.evaluate(()=>location.hash='ethics');await p.waitForSelector('.eth-grid');
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   for(const l of lessons){
    await go(p,l.id);
    await p.locator('.eth-course summary').focus();await p.keyboard.press('Enter');
    const r=await p.evaluate(()=>({w:document.documentElement.scrollWidth,body:document.querySelector('.eth-course').innerText,hrefs:[...document.querySelectorAll('.eth-course a')].map(a=>a.getAttribute('href'))}));
    assert(r.w<=width,l.id+': '+r.w);
    for(const s of [l.title,l.summary,l.example,l.practice,l.hadith.narrator,l.question,l.hadith.meaning,...l.parts.map(x=>x.body),...(l.note?[l.note.body]:[])])
      assert(r.body.includes(s[lang]),lang+' '+l.id+' '+s[lang].slice(0,40)+' '+r.body.slice(0,130));
    assert(r.hrefs.includes(l.hadith.url));
    if(l.hadith.narratorSource)assert(r.hrefs.includes(l.hadith.narratorSource));
    if(l.note)assert(r.hrefs.includes(l.note.url));
    for(const k of l.links)assert(r.body.includes(resources[k].title[lang]),k);
    for(const h of r.hrefs.filter(h=>h.includes('.html#'))){const [file,id]=h.split('#');assert.equal(file.includes('-tg.'),lang==='tg');assert(fs.readFileSync(path.join(root,file),'utf8').includes('id="'+id+'"'))}
   }
   console.log('PASS',width,lang,await p.evaluate(()=>document.body.classList.contains('light')?'light':'dark'));
  }
 }
}

const offline=await browser.newContext(),o=await offline.newPage();watch(o);
await o.goto(base);
await o.waitForFunction(()=>navigator.serviceWorker.controller&&performance.getEntriesByType('navigation')[0]?.type==='reload',null,{timeout:90000});
await offline.setOffline(true);
await o.goto(base+'#ethics/speech');await o.reload();
await o.waitForSelector('.eth-course summary');
await o.click('.eth-course summary');await o.click('[data-language=tg]');
assert(await o.locator('.eth-course details').evaluate(d=>d.open));
assert((await o.innerText('.eth-course')).includes(lessons[5].note.body.tg));
for(const lang of ['tg','ru']){
 await o.click('[data-language='+lang+']');
 for(const [key,r] of Object.entries(resources)){
  const l=lessons.find(x=>x.links.includes(key));
  await go(o,l.id);
  if(r.target.startsWith('story:')){
   const selector='#story-'+r.target.split(':')[1];
   const href=await o.getAttribute('.eth-course a[href$="'+selector+'"]','href');
   const story=await offline.newPage();watch(story);
   await story.goto(base+href);await story.waitForSelector(selector);await story.close();
  }else if(r.target==='#beginner'){
   await o.click('.eth-course [data-beginner]');await o.waitForSelector('.beginner-overview');
  }else{
   await o.click('.eth-course [data-open="'+r.target+'"]');await o.waitForSelector('.sheet');
   assert(await o.evaluate(k=>active?.key===k,r.target),r.target);
   await o.keyboard.press('Escape');await o.waitForSelector('.sheet',{state:'hidden'});
   await o.waitForURL('**/#ethics/'+l.id);
  }
 }
 for(const l of lessons)for(const k of l.verses){
  await go(o,l.id);await o.click('.eth-course [data-q-open-saved="'+k+'"]');
  await o.waitForSelector('[data-reading-ayah="'+k+'"]');
 }
 console.log('PASS offline',lang);
}
assert.deepEqual(errors,[]);
} catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
});
