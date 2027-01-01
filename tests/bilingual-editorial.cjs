const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(process.env.RA_ROOT||'build/website');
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
 browser=await chromium.launch(channel?{channel}:{});
 const ctx=await browser.newContext(),p=await ctx.newPage();
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(7500);
 const state={nfs_favs:'["lib:basics_faith"]',nfs_quran_bookmarks_v1:'["2:255"]',nfs_beginner_read_v1:'["five-pillars"]'};
 await p.goto(base);
 await p.waitForFunction(()=>navigator.serviceWorker.controller&&performance.getEntriesByType('navigation')[0]?.type==='reload',null,{timeout:90000});
 await p.evaluate(s=>Object.assign(localStorage,s),state);
 await ctx.setOffline(true);await p.reload();
 assert(!await p.evaluate(()=>navigator.onLine));
 async function fits(){assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'width '+p.url())}
 for(const width of [320,390,1280,1920]){
  await p.setViewportSize({width,height:840});
  for(const lang of ['tg','ru']){
   const tg=lang==='tg';
   await p.click('[data-language='+lang+']');
   for(const light of [false,true]){
    if(await p.evaluate(()=>document.body.classList.contains('light'))!==light)await p.click('#themeBtn');
    assert.equal(await p.evaluate(()=>document.body.classList.contains('light')),light);
    await p.evaluate(()=>setTab('review'));
    const info=p.locator('#screen details.source-info');
    assert.equal(await info.count(),4);
    await info.evaluateAll(a=>a.forEach(x=>x.open=true));
    assert((await info.allTextContents()).join(' ').includes(tg?'Иҷозатномаи матни Қуръон':'Лицензия текста Корана'));
    await fits();
    for(const [key,needle] of [['dua:q_surah_112',tg?'ҳар дафъа 3 бор':'3 раза в каждый период'],['person:person_khadija',tg?'соли 620':'620 году'],['history:event_first_revelation',tg?'донише, ки ба ӯ':'дарованном ему знании']]){
     await p.evaluate(k=>show(k),key);
     await p.waitForFunction(v=>document.querySelector('.sheet')?.textContent.includes(v),needle);
     await fits();await p.keyboard.press('Escape');
    }
    console.log('PASS',width,lang,light?'light':'dark');
   }
   await p.click('#qSearchBtn');await p.selectOption('#site-filter','hadith');
   await p.fill('#search','6014');await p.press('#search','Enter');
   await p.click('.site-hit[href="#hadith/wisdom_h_bukhari_6014"]');
   await p.waitForSelector('.hl-full');assert((await p.locator('.hl-full').textContent()).includes(tg?'интизории худи Паёмбар':'ожидание Пророка'));
   await fits();await p.goto(base);
  }
 }
 await p.reload();
 for(const [k,v] of Object.entries(state))assert.equal(await p.evaluate(k=>localStorage.getItem(k),k),v);
 assert.deepEqual(errors,[]);console.log('PASS offline, search, data');
}catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
});