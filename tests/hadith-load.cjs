'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const d=require('../data/hadith.json'),old=require('../data/content.json').wisdom_hadith.items;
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
 const ctx=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];
 p.setDefaultTimeout(30000);
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 const {partition}=await import('../tool/pack_hadith.mjs');
 const inputs=Array.from({length:10000},(_,i)=>{
 const locator=['132b','10','2','132a','1'][i]||String(50000+i);
 return {id:'wisdom_h_mock_'+i,canonicalKey:'test:'+i,type:'hadith',collection:'muslim',locator,
 titleRu:'Тест '+i,titleTg:'Санҷиш '+i,topics:['character'],tradition:'sunni',
 meaningRu:'Строка для проверки '.repeat(8),meaningTg:'Матни санҷишӣ '.repeat(8),
 commentRu:'Проверка '.repeat(10)+'needle'+i,commentTg:'Санҷиш '.repeat(10),
 arabicText:'اختبار '.repeat(15),sourceUrl:'https://example.invalid/'+i,
 grades:[{value:'TEST',scholar:'TEST',sourceUrl:'https://example.invalid/'+i}],quran:{ayahs:[]},published:true,reviewStatus:'approved'};
 });
 const {catalog,index,chunks}=partition({topics:d.topics,additions:d.additions,items:d.items},inputs);
 const files={'hadith.json':catalog,'hadith-search.json':index};
 chunks.forEach((v,i)=>files['hadith-'+(i+1)+'.json']=v);
 const requests=[];
 await p.route('**/data/hadith*.json',r=>{
  const k=r.request().url().split('/').pop();requests.push(k);
  return r.fulfill({json:files[k]});
 });
 const bytes=x=>Buffer.byteLength(JSON.stringify(x));
 const log={browser:browser.version(),synthetic:inputs.length,existing:68,directoryBytes:bytes(catalog),indexBytes:bytes(index),totalBytes:Object.values(files).reduce((a,x)=>a+bytes(x),0)};
 await p.goto(base,{waitUntil:'networkidle'});
 const now=()=>performance.now();let t=now();
 await p.evaluate(()=>location.hash='hadith');await p.waitForSelector('.hl-card');
 log.catalogMs=now()-t;
 assert.deepEqual(requests,['hadith.json']);assert.equal(await p.locator('.hl-card').count(),24);
 await p.click('[data-h-mode=books]');await p.click('[data-h-book=muslim]');
 const first=await p.locator('.hl-card small').allTextContents();
 const positions=['1','2','10','132a','132b'].map(n=>first.findIndex(s=>s.endsWith(' · '+n)));
 assert(positions.every((p,i)=>p>=0&&(!i||p>positions[i-1])),JSON.stringify(first));
 await p.fill('#hl-query','59999');assert.equal(await p.locator('.hl-card').count(),1);
 assert.equal(requests.length,1);
 t=now();await p.fill('#hl-query','needle9999');await p.waitForSelector('.hl-card a[href="#hadith/wisdom_h_mock_9999"]');
 log.firstTextMs=now()-t;
 assert.equal(requests.length,2);
 log.warmMs=await p.evaluate(()=>{
 const q=document.querySelector('#hl-query');
 return Array.from({length:21},(_,i)=>{
  const t=performance.now();q.value=['needle9999','тест','اختبار','санҷиш','59999','zeroresults','needle1234'][i%7];
  q.dispatchEvent(new Event('input',{bubbles:true}));void document.body.offsetHeight;return performance.now()-t;
 }).sort((a,b)=>a-b);
 });
 log.medianMs=log.warmMs[10];log.p95Ms=log.warmMs[19];
 await p.fill('#hl-query','needle9999');await p.click('.hl-card a');await p.waitForSelector('.hl-full h1');
 assert(requests.includes('hadith-20.json'));assert.equal(requests.length,3);
 log.requests=requests;
 t=now();const n=await p.evaluate(async()=>(await hadithLibrary.publicSearchRows()).length);
 assert.equal(n,10068);log.globalProviderMs=now()-t;
 assert.deepEqual(errors,[]);console.log(JSON.stringify(log));
 }catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
});
