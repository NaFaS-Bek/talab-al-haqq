const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
let root=path.resolve(process.env.RA_ROOT||'build/website');
const server=require('node:http').createServer((req,res)=>{
 const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();
 res.setHeader('content-type',({'.html':'text/html;charset=utf-8','.css':'text/css','.js':'application/javascript','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2'})[path.extname(f)]||'application/octet-stream');
 fs.createReadStream(f).pipe(res);
});
server.listen(0,'127.0.0.1',async()=>{
 const base='http://127.0.0.1:'+server.address().port+'/';
 const channel=process.env.CHROME_CHANNEL;
 let browser;
 try{
 const engine=process.argv[2]||'chrome',ff=engine==='firefox';
 const api=ff?require('playwright').firefox:chromium;
 const opts=ff||!channel?{}:{channel};
 const cases=['beginner','progress','library','library/events','library/people','library/caliphs','library/family','library/prophet','library/education/prayer','dua','dua/surahs','favorites','names','quran','quran/2:255','hadith','hadith/wisdom_h_bukhari_6014','wisdom_h_bukhari_6014','aqida/shahada','seerah/arabia','ethics/intention','afterlife/life','beginner/five-pillars-1','material/dua:q_surah_112','material/lib:basics_faith','material/person:person_khadija','material/history:event_ghadir_khumm/paragraph-when_where','site-search','prayer-calendar','check-yourself','review','caliphs'];
 const errors=[];
 if(engine!=='update'){
 browser=await api.launch(opts);
 const ctx=await browser.newContext({serviceWorkers:ff?'block':'allow'});
 const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(9000);
 await p.goto(base);
 if(!ff)await p.waitForFunction(()=>navigator.serviceWorker.controller&&performance.getEntriesByType('navigation')[0]?.type==='reload',null,{timeout:100000});
 await p.waitForFunction(()=>db.catalog);await p.evaluate(()=>location.hash='beginner');
 await p.waitForSelector('.beginner-overview');await p.goBack();await p.waitForFunction(()=>tab==='home');
 await p.click('[data-beginner]');await p.waitForSelector('.beginner-overview');await p.goBack();await p.waitForFunction(()=>tab==='home');
 console.log('PASS home + beginner');
 async function check(h){
  await p.waitForFunction(h=>{
    if(location.hash!=='#'+h||!db.catalog||!document.querySelector('#screen')?.textContent.trim())return false;
    const [k,v,w]=h.split('/');
    if(k==='material')return active?.key===v&&(!w||document.getElementById(w));
    if(active)return false;
    if(k==='library')return tab===k&&knowledgeGroup===(v||null)&&educationTopic===(w||null);
    if(k==='beginner')return !!document.querySelector(v?'#course-'+v:'.beginner-overview');
    if(k==='hadith'||k.startsWith('wisdom_'))return !!document.querySelector(h==='hadith'?'.hl-card':'.hl-full');
    if(k==='quran')return tab===k&&(v?qSelection?.verse===255&&!!document.querySelector('.q-reader'):!qSelection);
    if(['seerah','afterlife','aqida','ethics'].includes(k))return knowledgeGroup===k&&document.querySelector('#screen').innerText.length>250;
    return tab===k&&(!v||duaGroup===v);
  },h);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'width '+h);
 }
 for(const [idx,h] of cases.entries()){
   const width=[320,390,1280,1920][(idx+(ff?1:0))%4];
   await p.setViewportSize({width,height:830});
   if(!ff&&idx===0)await ctx.setOffline(true);
   console.log(engine,width,h);
   await p.goto('about:blank');await p.goto(base+'#'+h);await check(h);
   await p.reload();await check(h);
   if(!h.startsWith('material/')){
    await p.click('#themeBtn');
    for(const l of ['tg','ru']){await p.click('[data-language='+l+']');await check(h);assert.equal(await p.evaluate(()=>TalabI18n.language()),l);}
   }else{for(const l of ['tg','ru']){await p.evaluate(l=>document.querySelector('[data-language='+l+']').click(),l);await check(h);}}
   await p.evaluate(()=>location.hash='progress');if(h==='progress')await p.evaluate(()=>location.hash='beginner');
   const target=h==='progress'?'beginner':'progress';
   await check(target);await p.goBack();await check(h);await p.goForward();await check(target);
 }
 assert.deepEqual(errors,[]);console.log('PASS',engine,cases.length);
 }else{
 const profile=fs.mkdtempSync(path.join(require('os').tmpdir(),'talab-nav-'));
 const launch=()=>chromium.launchPersistentContext(profile,opts);
 const updated=root;assert(process.env.NAV_PREVIOUS);root=path.resolve(process.env.NAV_PREVIOUS);
 browser=await launch();let p=await browser.newPage();await p.goto(base+'#quran/2:255');
 await p.waitForFunction(()=>navigator.serviceWorker.controller&&performance.getEntriesByType('navigation')[0]?.type==='reload',null,{timeout:100000});
 await p.waitForSelector('.q-reader');
 const data={nfs_favs:['lib:basics_faith'],nfs_counts:{'dua:q_surah_112':2},nfs_reading:{last:'lib:basics_faith','lib:basics_faith':150},nfs_quran_bookmarks_v1:['2:255'],nfs_beginner_read_v1:['five-pillars'],nfs_theme:'light',nfs_lang:'tg',nfs_quran_last:{number:2,verse:255}};
 await p.evaluate(d=>{for(const [k,v] of Object.entries(d))localStorage.setItem(k,JSON.stringify(v))},data);
 root=updated;await p.evaluate(async()=>{await (await navigator.serviceWorker.ready).update()});
 await p.waitForSelector('#reloadUpdate',{timeout:110000});
 await Promise.all([p.waitForEvent('load'),p.click('#reloadUpdate')]);
 await p.waitForFunction(()=>typeof followAddress==='function'&&db.catalog);
 async function verify(){
  await p.waitForSelector('.q-reader');
  assert.deepEqual(await p.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,JSON.parse(localStorage.getItem(k))])),Object.keys(data)),data);
 }
 await verify();console.log('PASS PWA update');await browser.close();
 browser=await launch();await browser.setOffline(true);p=await browser.newPage();await p.goto(base);await p.waitForFunction(()=>db.catalog);
 assert.deepEqual(await p.evaluate(()=>quranResume()?.verse),255);
 await p.evaluate(()=>location.hash='quran/2:255');
 await verify();assert(!await p.evaluate(()=>navigator.onLine));console.log('PASS restart offline',Object.keys(data).length);
 }
}catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
});