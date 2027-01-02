const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
let root=path.resolve(process.env.RA_ROOT||'.');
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
const modified=root;assert(process.env.BASE_ROOT);
for(const width of [320,390,768,999]){
 const results=[];
 for(const dir of [path.resolve(process.env.BASE_ROOT),modified]){
  root=dir;
  const p=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'});
  p.setDefaultTimeout(4500);await p.goto(base);await p.waitForFunction(()=>db.catalog);await p.evaluate(()=>document.fonts.ready);
  if(dir===modified){
   assert(!await p.isVisible('#drawerToggle'));assert(!await p.isVisible('#sectionDrawer'));
   await p.evaluate(()=>document.querySelector('#drawerToggle').click());
   assert(await p.locator('#sectionDrawer').evaluate(x=>x.inert));
  }
  const snapshots=[];
  for(const lang of ['ru','tg']){
   await p.click('[data-language='+lang+']');
   for(let i=0;i<2;i++){
    await p.click('#themeBtn');await p.click('#navMore');
    await p.waitForSelector('#nav.more-open .nav-secondary');
    await p.evaluate(()=>document.fonts.ready);
    await p.evaluate(()=>Promise.allSettled(document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished)));
    snapshots.push(await p.evaluate(()=>[document.documentElement.scrollWidth,...[...document.querySelectorAll('.brand,.top,.header-actions,#screen,#nav,#nav button')].map(e=>{
      const r=e.getBoundingClientRect();return [e.dataset.tab,e.innerText.slice(0,40),r.x,r.y,r.width,r.height];
    })]));
    await p.click('#navMore');
   }
  }
  await p.click('#navMore');await p.click('#nav [data-tab=progress]');await p.waitForSelector('.personal-progress');
  results.push(snapshots);await p.close();
 }
 assert.deepEqual(results[1],results[0]);console.log('PASS mobile matches base, More and Progress RU/TG both themes',width);
}
}catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
});