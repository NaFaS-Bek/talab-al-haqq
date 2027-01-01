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
 const p=await browser.newPage({serviceWorkers:'block',viewport:{width:320,height:800}});
 p.setDefaultTimeout(7500);
 await p.goto(base+'#beginner');await p.waitForSelector('[href="#beginner/five-pillars-1"]',{state:'attached'});
 const links=await p.locator('[href^="#beginner/"]').evaluateAll(a=>a.map(x=>x.hash));
 assert.equal(new Set(links).size,23);
 for(const hash of links){
   await p.evaluate(h=>location.hash=h,hash);
   await p.waitForFunction(h=>document.activeElement?.id==='course-'+h.split('/')[1],hash);
 }
 console.log('PASS 23 beginner anchors');
 for(const k of ['name:name_001','caliph:person_abu_bakr','dua:q_surah_112','lib:basics_faith','person:person_khadija','history:event_ghadir_khumm']){
   await p.goto(base+'#favorites');await p.waitForFunction(()=>tab==='favorites'&&db.catalog);
   await p.evaluate(k=>show(k),k);assert.equal(new URL(p.url()).hash,'#material/'+k);
   await p.keyboard.press('Escape');await p.waitForFunction(()=>!active&&tab==='favorites');
   await p.goForward();await p.waitForFunction(k=>active?.key===k,k);
   await p.reload();await p.waitForFunction(k=>active?.key===k,k);
 }
 console.log('PASS 6 card types, escape, forward and reload');
 await p.goto(base+'#quran/2:255');await p.waitForSelector('[data-reading-ayah="2:255"]');
 await p.evaluate(()=>{document.querySelector('[data-ayah="2:256"]').click()});
 await p.waitForURL('**/#quran/2:256');await p.goBack();await p.waitForURL('**/#quran/2:255');
 await p.waitForFunction(()=>qSelection?.verse===255);
 console.log('PASS verse share and back');
 for(const n of ['aqida','ethics','seerah','afterlife']){
   let lessons=JSON.parse(fs.readFileSync(path.join(root,'data',n+'.json'))).lessons;
   for(const l of lessons){
     await p.evaluate(h=>location.hash=h,n+'/'+l.id);
     await p.waitForFunction(t=>document.querySelector('#screen h1')?.textContent.includes(t),l.title.ru);
   }
   console.log('PASS',n,lessons.length);
 }
}catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
});