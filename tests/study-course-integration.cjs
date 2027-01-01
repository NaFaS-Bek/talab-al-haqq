'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve('build/website');
const server=require('node:http').createServer((req,res)=>{
 const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();
 res.setHeader('content-type',({'.html':'text/html;charset=utf-8','.css':'text/css','.js':'application/javascript','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2'})[path.extname(f)]||'application/octet-stream');
 fs.createReadStream(f).pipe(res);
});
const courses={aqida:'.aq-course',ethics:'.eth-course',seerah:'.sir-course',afterlife:'.af-course'};
const docs=Object.fromEntries(Object.keys(courses).map(c=>[c,require('../data/'+c+'.json')]));
const totals=[9,12,14,12];
assert.deepEqual(Object.values(docs).map(d=>d.lessons.length),totals);
const initial={nfs_favs:'["lib:prophet_muhammad"]',nfs_quran_bookmarks_v1:'["2:255"]',nfs_beginner_read_v1:'["five-pillars"]'};
server.listen(0,'127.0.0.1',async()=>{
 let browser;const errors=[];
 try{
 browser=await chromium.launch(process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{});
 const base='http://127.0.0.1:'+server.address().port+'/';
 const ctx=await browser.newContext({viewport:{width:1280,height:820}}),p=await ctx.newPage();
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(20000);
 await p.addInitScript(s=>{for(const [k,v] of Object.entries(s))if(!localStorage.getItem(k))localStorage.setItem(k,v)},initial);
 await p.goto(base);
 await p.waitForFunction(()=>navigator.serviceWorker.controller&&performance.getEntriesByType('navigation')[0]?.type==='reload',null,{timeout:120000});
 await ctx.setOffline(true);
 async function go(c,id){
   await p.goto(base+'#'+c+'/'+id);
   await p.waitForSelector(courses[c]+' details[data-topic="'+id+'"]');
 }
 for(const lang of ['ru','tg']){
   await p.click('[data-language='+lang+']');
   for(const [c,doc] of Object.entries(docs)){
     for(const l of doc.lessons){
       await go(c,l.id);
       assert((await p.locator(courses[c]+' h1').innerText()).includes(l.title[lang]),c+'/'+l.id+' '+lang);
       assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
     }
     const l=doc.lessons[0];
     await p.click('#qSearchBtn');
     await p.selectOption('#site-filter',c);
     await p.fill('#search',l.title[lang]);
     await p.press('#search','Enter');
     const hit=p.locator('.site-hit[href="#'+c+'/'+l.id+'"]');
     await hit.waitFor();await hit.click();
     await p.waitForSelector(courses[c]+' details[data-topic="'+l.id+'"]');
     await p.goBack();await p.waitForSelector('#site-filter');
     assert.equal(await p.locator('#site-filter').inputValue(),c);
     assert.equal(await p.locator('#search').inputValue(),l.title[lang]);
   }
   for(const c of ['seerah','afterlife']){
     for(const [id,r] of Object.entries(docs[c].resources).filter(([_,r])=>r.target.startsWith('#'))){
       const l=docs[c].lessons.find(x=>x.links.includes(id));await go(c,l.id);
       const a=p.locator(courses[c]+' a[href="'+r.target+'"]');await a.waitFor();await a.click();
       const [target,lesson]=r.target.slice(1).split('/');
       if(courses[target])await p.waitForSelector(courses[target]+' details[data-topic="'+lesson+'"]');
       else if(target==='hadith')await p.waitForSelector('.hl-full');
       else throw Error('Unexpected public target '+r.target);
       await p.goBack();await p.waitForSelector(courses[c]+' details[data-topic="'+l.id+'"]');
     }
   }
 }
 for(const [k,v] of Object.entries(initial))assert.equal(await p.evaluate(k=>localStorage.getItem(k),k),v);
 assert.deepEqual(errors,[]);
 console.log('PASS 94 offline direct course routes, 8 bilingual search/back paths, every course-to-course and live hadith link, saved content');
 await ctx.close();
 }catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
});
