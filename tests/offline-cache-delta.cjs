'use strict';
// Exercise the real service-worker install code with an isolated CacheStorage
// and deterministic fetch, including a failed download followed by a resume.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {webcrypto,createHash}=require('node:crypto');
const source=fs.readFileSync('sw.js','utf8');
const scope='https://test.invalid/';
const hash=s=>createHash('sha256').update(s).digest('hex');
const release=content=>{const resources=Object.fromEntries(Object.entries(content).map(([p,s])=>[p,hash(s)]));return {resources,version:hash(JSON.stringify(resources))}};
const storage=new Map();
const caches={
  keys:async()=>[...storage.keys()],
  delete:async name=>storage.delete(name),
  open:async name=>{
    if(!storage.has(name)) storage.set(name,new Map());
    const cache=storage.get(name);
    return {match:async url=>cache.get(String(url))?.clone(),
      put:async (url,response)=>{cache.set(String(url),response.clone())},
      keys:async()=>[...cache.keys()].map(url=>({url})),
      delete:async url=>cache.delete(String(url))};
  }
};
let requested=[],fail=null;
function worker(content){
  const manifest=release(content);
  const c={URL,Response,Headers,Uint8Array,crypto:webcrypto,caches,navigator:{onLine:true},
    self:{registration:{scope},clients:{matchAll:async()=>[]},addEventListener(){}},
    fetch:async url=>{
      const path=new URL(url).pathname.slice(1);requested.push(path);
      if(path===fail) throw Error('interrupted network');
      return new Response(content[path]??'',{status:path in content?200:404});
    }};
  vm.createContext(c);
  vm.runInContext(source.replace(/^const RELEASE = \{[^\r\n]+\};\r?$/m,'const RELEASE = '+JSON.stringify(manifest)+';'),c);
  return {version:manifest.version,install:()=>vm.runInContext('installRelease()',c)};
}
(async()=>{
  const base=Object.fromEntries(Array.from({length:30},(_,i)=>['file-'+i,'data '+i]));
  const first=worker(base);await first.install();
  assert.equal(requested.length,30);
  requested=[];await first.install();assert.deepEqual(requested,[]);
  const oldName=[...storage.keys()].find(n=>n.endsWith(':content:'+first.version));
  await (await caches.open(oldName)).put(scope+'file-1',new Response('wrong bytes'));
  const next=worker({...base,'file-0':'updated','new':'new file'});
  requested=[];await next.install();
  assert.deepEqual(requested.sort(),['file-0','file-1','new']);
  assert(storage.has(oldName),'previous verified release must remain available');
  const currentName=[...storage.keys()].find(n=>n.endsWith(':content:'+next.version));
  assert.equal(await (await (await caches.open(currentName)).match(scope+'file-1')).text(),'data 1');
  const thirdContent={...base,'changed-1':'extra 1','changed-2':'extra 2','changed-3':'extra 3'};
  const third=worker(thirdContent);
  fail='changed-3';requested=[];await assert.rejects(third.install());
  assert(![...storage.keys()].some(n=>n.endsWith(':content:'+third.version)),'failure must not commit an incomplete version');
  assert([...storage.keys()].some(n=>n.endsWith(':pending:'+third.version)),'verified partial cache is retained for retry');
  fail=null;requested=[];await third.install();
  assert(requested.includes('changed-3'));
  assert(!requested.includes('file-0'),'unchanged files should never be fetched when retrying');
  assert(![...storage.keys()].some(n=>n.endsWith(':pending:'+third.version)),'successful commit removes partial cache');
  console.log('PASS: unchanged revisit (0 requests), incremental delta, corrupted cache repair, interrupted install resume, previous release retained');
})().catch(err=>{console.error(err);process.exit(1)});
