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
 console.log(browser.version());
const widths=[320,390,768,1024,1280,1366,1920];
const screenshots=path.join(root,'build','sidebar-edge-screens');fs.mkdirSync(screenshots,{recursive:true});
const p=await (await browser.newContext({viewport:{width:1280,height:844}})).newPage();
p.setDefaultTimeout(6000);
await p.goto(base);
await p.waitForFunction(()=>navigator.serviceWorker.controller && document.querySelector('#offlineStatus')?.textContent==='Доступно офлайн',null,{timeout:100000});
await p.context().setOffline(true);
await p.reload();await p.waitForFunction(()=>db.catalog);
console.log('PASS offline reload');
const files=fs.readdirSync(root).filter(x=>x.endsWith('.html')&&x!='index.html');
assert.equal(files.length,48);
const staticRun=async()=>{
 const issues=[];
 await Promise.all([0].map(async n=>{
 const t=await p.context().newPage();
 for(const f of files.filter((_,i)=>i%1===n)){
 await t.goto(base+f);await t.evaluate(()=>document.fonts.ready);
 assert(!await t.locator('#drawerToggle').count());
 for(const theme of ['dark','light']){
 await t.evaluate(value=>{
 localStorage.setItem('nfs_theme',JSON.stringify(value));
 window.dispatchEvent(new StorageEvent('storage',{key:'nfs_theme'}));
 },theme);
 for(const width of widths){
 await t.setViewportSize({width,height:844});
 const [lang,mode,w,title]=await t.evaluate(()=>[document.documentElement.lang,document.documentElement.dataset.talabTheme,document.documentElement.scrollWidth,document.title]);
 if(!title||mode!==theme||lang!==(f.includes('-tg.')?'tg':'ru')||w>width)issues.push([f,width,theme,mode,w,lang]);
 }
 }
 }
 await t.close();
 }));
 console.log('static 672',issues.length,JSON.stringify(issues.slice(0,6)));assert.equal(issues.length,0);
};
if(!process.env.STATIC_ONLY){
const btn=p.locator('#drawerToggle');
assert.equal(await p.locator('#drawerClose').count(),0);
const frame=async(open)=>{
 await p.evaluate(()=>{
 window.samples=[];const until=performance.now()+430;
 window.complete=new Promise(resolve=>{
 function measure(){
 const rect=s=>document.querySelector(s).getBoundingClientRect();
 const b=rect('#drawerToggle'),d=rect('#sectionDrawer'),s=rect('#screen');
 samples.push([b.x,b.y+b.height/2,d.right,s.left,s.right,document.documentElement.scrollWidth,getComputedStyle(document.querySelector('#sectionDrawer')).visibility,document.querySelector('#sectionDrawer').scrollWidth]);
 if(performance.now()<until)requestAnimationFrame(measure);else resolve(samples)
 }
 measure()
 });
 });
 await btn.click();
 const a=await p.evaluate(()=>complete);
 const width=p.viewportSize().width;
 for(const [x,y,r,l,end,w,v,pw] of a){
 assert(Math.abs(y-422)<1&&Math.abs(x-r)<1.2&&l>=x+27&&end<=width+1&&w<=width&&pw<=212&&(x<1||v==='visible'),JSON.stringify([width,x,y,r,l,end,w,v,pw]));
 }
 assert.equal(a.at(-1)[0],open?212:0);
 assert(a.some(([x])=>x>0&&x<212));
 console.log(width,open?'open':'close',a.length,'frames');
};
for(const width of widths){
 await p.setViewportSize({width,height:844});
 for(const lang of ['ru','tg']){
 await p.click('[data-language='+lang+']');
 for(let i=0;i<2;i++){
 await p.click('#themeBtn');
 assert.equal(await btn.isVisible(),width>=1000);
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 if(width<1000){
 await p.click('#navMore');await p.waitForSelector('#nav.more-open');await p.click('#navMore');
 if(width===390&&!i&&lang==='ru')await p.screenshot({path:path.join(screenshots,'mobile.png')});
 continue;
 }
 const shot=width===1280&&lang==='ru'&&!i;
 if(shot)await p.screenshot({path:path.join(screenshots,'closed.png')});
 await frame(true);
 if(shot)await p.screenshot({path:path.join(screenshots,'open.png')});
 await frame(false);
 }
 }
}
await p.emulateMedia({reducedMotion:'reduce'});
await btn.click();
assert(await p.evaluate(()=>document.querySelector('#drawerToggle').getBoundingClientRect().x===212));
await p.waitForTimeout(6500);await p.keyboard.press('Tab');await p.waitForTimeout(6200);
assert.equal(await btn.getAttribute('aria-expanded'),'true');
await p.waitForFunction(()=>document.querySelector('#sectionDrawer').inert,null,{timeout:7100});
console.log('PASS reduced motion, idle reset and close');
}
await staticRun();
}catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
});