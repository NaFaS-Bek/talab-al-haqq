'use strict';
const {clickNav}=require('./navigation-action.cjs');
// Opt-in only. Synthetic rows exist solely on a loopback server in this process.
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {chromium}=require('playwright');
const lengths=require('./fixtures/quran-lengths.json');
const root=path.resolve(process.argv[2]||'build/website');
const sha=x=>createHash('sha256').update(x).digest('hex');
const declaration=/^const RELEASE = (\{[^\r\n]+\});\r?$/m;
const read=file=>fs.readFileSync(path.join(root,file));

function simulate(files) {
  assert.equal(lengths.length,114);
  assert.equal(lengths.flat().length,6236);
  let seed=127;
  function sample(alphabet,n) {
    let value='TEST ';
    while(value.length<n){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      value+=alphabet[seed%alphabet.length];
    }
    return value;
  }
  const ru=n=>sample('абвгдеёжзийклмнопрстуфхцчшщыьэюя     ',n);
  const tg=n=>sample('абвгғдеёжзиӣйкқлмнопрстуӯфхҳчҷшъя     ',n);
  const ar=n=>sample('ابتثجحخدذرزسشصضطظعغفقكلمنهويََََُُُُِِِِّّّّْْْْٰ      ',n);
  const catalog='data/quran/catalog.js';
  const real=require('node:vm').runInNewContext(files.get(catalog)+';surahStudies');
  const extra={}, chunks=[];
  let added=0, sentinel;
  lengths.forEach((profile,i)=>{
    const number=i+1, id='q_surah_'+number, count=profile.length;
    if(real[id]) { assert.equal(real[id].count,count); return; }
    const ranges=[];
    profile.forEach((n,j)=>{
      const key=number+':'+(j+1);
      const block=Math.floor(added++/200);
      const file='test-'+block;
      if(j%20===0 || ranges.at(-1)?.file!==file) ranges.push({from:j+1,file});
      ranges.at(-1).to=j+1;
      const verses=chunks[block]??={};
      verses[key]={ar:ar(n),ru:ru(Math.ceil(n*1.35)),tg:tg(Math.ceil(n*1.35)),
        note:{ru:ru(100),tg:tg(100),source:0}};
      sentinel=key;
    });
    const details={tafsir:ru(180),context:ru(180),lesson:ru(130)};
    extra[id]={first:number+':1',count,ranges,title:{ru:'TEST '+number,tg:'TEST '+number},
      topics:[],sources:[],ru:details,tg:details,review:{ru:0,tg:0,tafsir:0}};
  });
  assert.equal(added+Object.values(real).reduce((n,s)=>n+s.count,0),6236);
  if(sentinel) chunks.at(-1)[sentinel].tg+=' санҷишохир';
  files.set(catalog,Buffer.from(files.get(catalog)+'\nObject.assign(surahStudies,'+JSON.stringify(extra)+');'));
  chunks.forEach((verses,i)=>files.set('data/quran/test-'+i+'.json',
    Buffer.from(JSON.stringify({verses},null,2))));
  return sentinel;
}

async function serve(model) {
  const sw=read('sw.js').toString();
  const release=JSON.parse(sw.match(declaration)[1]);
  const files=new Map();
  for(const [name,hash] of Object.entries(release.resources)){
    files.set(name,read(name));
    assert.equal(sha(files.get(name)),hash,name);
  }
  const sentinel=model?simulate(files):undefined;
  const expectedReads=[...files.keys()].filter(k=>/^data\/quran\/(batch|test-).*\.json$/.test(k)).length;
  const resources=Object.fromEntries([...files.keys()].sort().map(k=>[k,sha(files.get(k))]));
  const version=sha(JSON.stringify(resources));
  if(!model) assert.equal(version,release.version);
  const sizes={assets:files.size,bytes:[...files.values()].reduce((s,b)=>s+b.length,0)};
  files.set('sw.js',Buffer.from(model?sw.replace(declaration,()=> 'const RELEASE = '+JSON.stringify({resources,version})+';'):sw));
  const types={js:'text/javascript',html:'text/html',css:'text/css',json:'application/json',svg:'image/svg+xml',webmanifest:'application/manifest+json'};
  const server=http.createServer((req,res)=>{
    const k=decodeURIComponent(new URL(req.url,'http://localhost').pathname.slice(1))||'index.html';
    if(!files.has(k)) return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':types[k.split('.').pop()]||'application/octet-stream','Cache-Control':'no-store'});
    res.end(files.get(k));
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  return {server,sizes,sentinel,expectedReads,origin:'http://127.0.0.1:'+server.address().port};
}

// Measure input dispatch through ready result DOM, excluding automation round trips.
async function query(q) {
  const field=document.querySelector('#search');
  const ready=()=>document.querySelector('[data-verse-results][data-ready]');
  const start=performance.now();
  field.value=q;
  field.dispatchEvent(new Event('input',{bubbles:true}));
  if(!ready()) await new Promise((resolve,reject)=>{
    const observer=new MutationObserver(()=>{
      if(ready()){observer.disconnect();clearTimeout(timer);resolve();}
    });
    const timer=setTimeout(()=>{observer.disconnect();reject(Error('Search timeout'));},15000);
    observer.observe(document.querySelector('#screen'),{childList:true,attributes:true,subtree:true});
  });
  return {ms:performance.now()-start,key:ready().querySelector('.verse-hit')?.dataset.ayah};
}

async function run(browser,model,offline){
  const {server,sizes,sentinel,expectedReads,origin}=await serve(model);
  const context=await browser.newContext({serviceWorkers:offline?'allow':'block'});
  try {
    const page=await context.newPage();
    const cdp=await context.newCDPSession(page);
    const heap=async()=>{
      await cdp.send('HeapProfiler.collectGarbage');
      return (await cdp.send('Runtime.getHeapUsage')).usedSize;
    };
    await page.goto(origin);
    if(offline){
      await page.waitForFunction(()=>navigator.serviceWorker.controller &&
        document.querySelector('#offlineStatus')?.textContent==='Доступно офлайн',null,{timeout:120000});
      await context.setOffline(true);
    }
    const cold=[],warm=[],memory=[];
    const reads=()=>page.evaluate(()=>performance.getEntriesByType('resource').filter(r=>/quran\/.*\.json/.test(r.name)).length);
    for(let i=0;i<(process.env.SEARCH_SMOKE?1:5);i++){
      await page.reload({waitUntil:'networkidle'});
      await clickNav(page,'quran');
      assert.equal(await reads(),0);
      const before=await heap();
      const first=await page.evaluate(query,'واسجد واقترب');
      assert.equal(first.key,'96:19');
      cold.push(first.ms);
      const after=await heap();
      const chunks=await reads();
      assert.equal(chunks,expectedReads);
      const cases=[['а'],['ال'],['ӯ'],['инжиром','95:1'],['шаби қадр аз','97:3'],
        ['واسجد واقترب','96:19'],['санҷишохир',sentinel],['неттакогорезультата',undefined]];
      for(let j=0;j<(process.env.SEARCH_SMOKE?8:40);j++){
        const pair=cases[j%cases.length];
        const hit=await page.evaluate(query,pair[0]);
        if(pair.length===2) assert.equal(hit.key,pair[1]);
        warm.push(hit.ms);
      }
      assert.equal(await reads(),chunks);
      memory.push([before,after,await heap()]);
    }
    if(offline){
      const active=await page.evaluate(async()=>{
        const names=await caches.keys();
        if(names.some(k=>k.includes(':pending:'))) throw Error('Installation in progress');
        const cache=await caches.open(names.find(k=>k.includes(':content:')));
        let bytes=0, assets=0;
        for(const request of await cache.keys()){
          if(request.url.endsWith('__nfs_pwa_ready__')) continue;
          bytes+=(await (await cache.match(request)).arrayBuffer()).byteLength;
          assets++;
        }
        return {assets,bytes};
      });
      assert.deepEqual(active,sizes);
      const {usageBreakdown}=await cdp.send('Storage.getUsageAndQuota',{origin});
      sizes.cacheBytes=usageBreakdown.find(x=>x.storageType==='cache_storage').usage;
      assert(sizes.cacheBytes>0);
    }
    const pct=(a,p)=>[...a].sort((a,b)=>a-b)[Math.ceil(a.length*p)-1];
    const median=a=>pct(a,.5);
    console.log(JSON.stringify({model,offline,sizes,cold,median:median(cold),
      repeat:{n:warm.length,median:median(warm),p95:pct(warm,.95),max:Math.max(...warm)},
      heap:[0,1,2].map(j=>median(memory.map(m=>m[j]))),delta:median(memory.map(m=>m[1]-m[0]))}));
  } finally {await context.close();server.close();}
}

(async()=>{
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||undefined});
  try {
    console.log(browser.version(),process.version,require('node:os').cpus()[0].model);
    for(const model of [false,true]) for(const offline of [false,true]) await run(browser,model,offline);
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
