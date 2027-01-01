'use strict';
const {clickNav}=require('./navigation-action.cjs');
const fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const bank=JSON.parse(fs.readFileSync('data/check-yourself.json','utf8')),key='nfs_self_study_v1';
const assets=JSON.parse(fs.readFileSync('sw.js','utf8').match(/^const RELEASE = (.*);/m)[1]).resources;
const server=http.createServer((req,res)=>{
 const file=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
 if(!Object.hasOwn(assets,file)&&file!=='sw.js')return res.writeHead(404).end();
 res.setHeader('content-type',({js:'text/javascript',html:'text/html',css:'text/css',json:'application/json',woff2:'font/woff2',svg:'image/svg+xml',webmanifest:'application/manifest+json',mp3:'audio/mpeg'})[file.split('.').pop()]||'application/octet-stream');
 res.end(fs.readFileSync(file));
});
server.listen(0,'127.0.0.1',async()=>{
 let browser;try{
 browser=await chromium.launch({headless:true});console.log(browser.version());
 const base='http://127.0.0.1:'+server.address().port+'/',route=base+'#check-yourself';
 for(const lang of ['ru','tg'])for(const width of [320,390,1280]){
  const offline=width===390;
  const c=await browser.newContext({viewport:{width,height:830},serviceWorkers:offline?'allow':'block'});
  const p=await c.newPage(),errors=[],requests=[];p.setDefaultTimeout(7500);
  p.on('pageerror',err=>errors.push(err.message));p.on('request',req=>requests.push(req.url()));
  await p.addInitScript(l=>localStorage.setItem('nfs_lang',JSON.stringify(l)),lang);
  const el=s=>p.locator('talab-quiz '+s), action=id=>el('[data-sq='+id+']');
  const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
    [...document.querySelectorAll('talab-quiz *')].every(e=>!e.clientWidth||e.scrollWidth<=e.clientWidth+1)));
  const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  if(!offline){
    await p.goto(base,{waitUntil:'networkidle'});assert(!requests.some(r=>/check-yourself\.(json|js)/.test(r)));
    if(width<1000)await p.click('#navMore');
    await clickNav(p,'check-yourself');await action('start').waitFor();
    assert.equal(p.url(),route);
  }else{
    await p.goto(route);
    await p.waitForFunction(()=>navigator.serviceWorker.controller&&['Доступно офлайн','Бе интернет дастрас аст'].includes(document.querySelector('#offlineStatus').textContent),null,{timeout:60000});
    await c.setOffline(true);
  }
  await p.goto(base+'?direct=1#check-yourself');await action('start').waitFor();
  assert.equal(await p.locator('html').getAttribute('lang'),lang);
  assert.equal(await el('input').count(),6);
  for(const light of [false,true]){
    if(await p.evaluate(()=>document.body.classList.contains('light'))!==light)await p.click('#themeBtn');
    await p.emulateMedia({reducedMotion:light?'reduce':'no-preference'});
    await fit();
    for(const box of await el('input').all())if(await box.isChecked())await box.uncheck();
    assert(await action('start').isDisabled());
    await el('input').first().focus();await p.keyboard.press('Space');await action('start').focus();
    await p.keyboard.press('Enter');await el('[data-answer="?"]').waitFor();await fit();
    let x=await state(),id=x.current.id,q=bank.questions.find(row=>row.id===id);
    assert.equal(q.topic,'faith');assert.equal(q.level,1);
    assert.equal(await el('h2').textContent(),q.prompt[lang]);
    await el('[data-answer="?"]').focus();await p.keyboard.press('Enter');
    assert.equal((await state()).current.id,id);
    assert.equal(await el('.sq-good').count(),1);assert.equal(await el('.sq-good').getAttribute('data-answer'),q.accepted[0]);
    assert.equal(await action('next').evaluate(x=>getComputedStyle(x).animationName),light?'none':'sq-arrive');
    await el('summary').focus();await p.keyboard.press('Enter');await fit();
    await p.reload();await action('next').waitFor();assert.equal((await state()).current.id,id);
    await el('summary').click();await el('[data-q-open-saved]').click();
    await p.waitForSelector('[data-current-ayah] .arabic');await p.goto(route.replace('/#','/?back='+Number(light)+'#'));
    await action('next').click();assert.notEqual((await state()).current.id,id);
    await action('topics').click();
    p.once('dialog',d=>d.dismiss());await action('reset').click();assert(await state());
    p.once('dialog',d=>d.accept());await action('reset').click();assert.equal(await state(),null);
  }
  assert.deepEqual(errors,[]);assert(!requests.some(u=>u.startsWith('http')&&!u.startsWith(base)));
  console.log('PASS',lang,width,offline?'offline':'online');await c.close();
 }
 for(const lang of ['ru','tg']){
   const p=await browser.newPage({viewport:{width:320,height:820},serviceWorkers:'block'});
   await p.addInitScript(l=>localStorage.setItem('nfs_lang',JSON.stringify(l)),lang);
   await p.goto(route);await p.waitForSelector('[data-quiz-start]');
   const seen=await p.evaluate(({lang,bank,key})=>{
     const root=document.querySelector('talab-quiz'),get=s=>root.querySelector(s),click=s=>get(s).click();
     const seen=new Set();
     const fit=()=>{if(document.documentElement.scrollWidth>innerWidth)throw Error('overflow')};
     for(const topic of bank.topics){
       for(const el of root.querySelectorAll('input'))if(el.checked!==(el.value===topic.id))el.click();
       click('[data-quiz-start]');
       for(let n=0;n<10;n++){
         const state=JSON.parse(localStorage.getItem(key)), q=bank.questions.find(row=>row.id===state.current.id);
         if(q.topic!==topic.id||seen.has(q.id)||get('h2').textContent!==q.prompt[lang])throw Error(q.id);
         seen.add(q.id);fit();
         for(const o of q.options)if(get('[data-answer="'+o.id+'"]').textContent.trim()!==o.label[lang])throw Error('label '+q.id);
         click('[data-answer="'+q.accepted[0]+'"]');click('summary');fit();
         if(!get('.sq-good')||!get('details').textContent.includes(q.explanation[lang]))throw Error('explanation '+q.id);
         if(q.material.verse?get('[data-q-open-saved]').dataset.qOpenSaved!==q.material.verse:get('details a').getAttribute('href')!==q.material[lang])throw Error('link '+q.id);
         if(n<9)click('[data-sq=next]');
       }
       click('[data-sq=topics]');
     }
     return seen.size;
   },{lang,bank,key});
   assert.equal(seen,60);console.log('PASS',lang,seen,'unique questions and links');await p.close();
 }
 for(const mode of ['broken','denied','quota','retry']){
  const p=await browser.newPage({serviceWorkers:'block'});p.setDefaultTimeout(5000);
  await p.addInitScript(([k,m])=>{
    if(m==='broken')localStorage.setItem(k,'{bad');
    for(const method of ['getItem','setItem','removeItem']){
      const orig=Storage.prototype[method];
      Storage.prototype[method]=function(n,...args){if(n===k&&(m==='denied'||m==='quota'&&method==='setItem'))throw new DOMException('Denied');return orig.call(this,n,...args)};
    }
  },[key,mode]);
  if(mode==='retry')await p.route('**/data/check-yourself.json',r=>r.abort(),{times:1});
  await p.goto(route);
  if(mode==='retry')await p.click('[data-sq=retry]');
  await p.click('[data-quiz-start]');await p.click('[data-answer="?"]');await p.click('[data-sq=next]');
  if(mode==='quota'||mode==='denied')assert(await p.locator('.sq-warning').textContent());
  await p.close();console.log('PASS',mode);
 }
 }catch(err){console.error(err);process.exitCode=1}finally{await browser?.close();server.close()}
});
