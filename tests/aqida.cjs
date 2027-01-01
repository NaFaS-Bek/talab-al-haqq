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
const {lessons,voices}=require('../data/aqida.json');
assert.equal(lessons.length,9);
assert.equal(new Set([...lessons,...voices].map(x=>x.id)).size,lessons.length+voices.length);
const seen=new Set();
function pairs(x){
 if(!x||typeof x!=='object')return;
 if('ru'in x||'tg'in x){
  for(const lang of ['ru','tg'])assert(x[lang]?.trim()&&/[а-я]/i.test(x[lang]));
  return;
 }
 Object.values(x).forEach(pairs);
}
for(const v of voices){assert(lessons.some(l=>l.id===v.lesson));assert.equal(new URL(v.url).protocol,'https:');pairs(v)}
for(const l of lessons){
 assert(/^[a-z-]+$/.test(l.id));assert.equal(l.parts.length,2);
 for(const x of [l.title,l.summary,l.question,l.terms,l.hadith.narrator,l.hadith.meaning,...l.parts.flatMap(p=>[p.title,p.body])])assert(x.ru&&x.tg);
 pairs(l);assert.equal(l.hadith.url,'https://sunnah.com/'+l.hadith.key);
 for(const s of [l.summary.ru,l.summary.tg,l.hadith.key,...l.verses]){assert(!seen.has(s));seen.add(s)}
}
const db=require('../data/content.json');
for(const id of ['basics_faith','basics_intention','prophet_muhammad']) assert(db.library.items.some(x=>x.id===id));
assert.equal(lessons.flatMap(l=>l.verses).length,22);
assert.equal(voices.length,8);
const errors=[];const watch=p=>{p.setDefaultTimeout(7500);p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})};
const ctx=await browser.newContext({serviceWorkers:'block'}),p=await ctx.newPage();watch(p);
await p.goto(base,{waitUntil:'networkidle'});
await clickNav(p,'library');await p.click('.aq-entry');
await p.waitForSelector('.aq-grid');
assert.equal(await p.locator('.aq-grid a').count(),9);
await p.click('.aq-row a');await p.waitForSelector('.aq-course summary');
await p.click('.aq-course [data-open]');await p.waitForSelector('.sheet');await p.keyboard.press('Escape');
await p.reload();await p.waitForSelector('.aq-course summary');
const go=async(p,id)=>{
 await p.evaluate(id=>location.hash='aqida/'+id,id);
 await p.waitForFunction(id=>document.querySelector('.aq-course [data-q-open-saved]')?.dataset.qOpenSaved===id,lessons.find(x=>x.id===id).verses[0]);
};
for(const width of [320,390,1280]){
 await p.setViewportSize({width,height:820});
 for(const lang of ['tg','ru']){
  await p.click('[data-language='+lang+']');
  for(let mode=0;mode<2;mode++){
   await p.click('#themeBtn');
   await p.evaluate(()=>location.hash='aqida');await p.waitForSelector('.aq-grid');
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   for(const l of lessons){
    await go(p,l.id);
    await p.locator('.aq-course summary').focus();await p.keyboard.press('Enter');
    const r=await p.evaluate(()=>({w:document.documentElement.scrollWidth,body:document.querySelector('.aq-course').innerText,hrefs:[...document.querySelectorAll('.aq-course a')].map(a=>a.getAttribute('href'))}));
    assert(r.w<=width,l.id+': '+r.w);
    for(const s of [l.title,l.summary,l.terms,l.question,l.hadith.meaning,...l.parts.map(x=>x.body),...voices.filter(v=>v.lesson===l.id).map(v=>v.body)])
      assert(r.body.includes(s[lang]),lang+' '+l.id+' '+s[lang].slice(0,40)+' '+r.body.slice(0,130));
    assert(r.hrefs.includes(l.hadith.url));
    for(const h of r.hrefs.filter(h=>h.includes('.html#'))){const [file,id]=h.split('#');assert.equal(file.includes('-tg.'),lang==='tg');assert(fs.readFileSync(path.join(root,file),'utf8').includes('id="'+id+'"'))}
   }
   console.log('PASS',width,lang,await p.evaluate(()=>document.body.classList.contains('light')?'light':'dark'));
  }
 }
}
for(const l of lessons)for(const k of l.verses){
 await go(p,l.id);await p.click('.aq-course [data-q-open-saved="'+k+'"]');
 await p.waitForSelector('[data-reading-ayah="'+k+'"]');
}
console.log('PASS verse routes');
for(const l of lessons){
 await go(p,l.id);
 const links=await p.locator('.aq-course .aq-row').nth(1).locator('a,button').count();
 assert(links>=l.links.length);
}
await go(p,'prophets');await p.click('[data-open="lib:prophet_muhammad"]');await p.waitForSelector('.sheet');await p.keyboard.press('Escape');
await go(p,'qadar');await p.click('[data-open="lib:basics_intention"]');await p.waitForSelector('.sheet');await p.keyboard.press('Escape');
await go(p,'tawhid');await p.click('.aq-course [data-tab=names]');await p.waitForSelector('.aq-course',{state:'detached'});
await go(p,'knowledge');await p.click('.aq-course [data-beginner]');await p.waitForSelector('.beginner-overview');
const offline=await browser.newContext(),o=await offline.newPage();watch(o);
await o.goto(base);
await o.waitForFunction(()=>navigator.serviceWorker.controller&&performance.getEntriesByType('navigation')[0]?.type==='reload',null,{timeout:90000});
await offline.setOffline(true);
await o.goto(base+'#aqida/tawhid');await o.reload();
await o.waitForSelector('.aq-course summary');
await o.click('.aq-course summary');await o.click('[data-language=tg]');
assert(await o.locator('.aq-course details').evaluate(d=>d.open));
assert((await o.innerText('.aq-course')).includes(lessons[1].hadith.meaning.tg));
await o.click('.aq-course [data-q-open-saved="42:11"]');await o.waitForSelector('[data-reading-ayah="42:11"]');
assert.deepEqual(errors,[]);console.log('PASS offline');
} catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
});
