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
server.listen(0,'127.0.0.1',async()=>{
 let browser;
 try{
 browser=await chromium.launch(process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{});
 const base='http://127.0.0.1:'+server.address().port+'/';
// Synthetic publication in memory only. Do not edit the bank or approve real entries.
const ctx=await browser.newContext({serviceWorkers:'block'}),p=await ctx.newPage();
p.setDefaultTimeout(7500);
const first={id:'sample',title:{ru:'Тестовый пример',tg:'Мисоли санҷишӣ'},topic:'demo',lesson:'faith',refs:['2:260'],published:true,reviewStatus:'approved'};
for(const k of ['answer','evidence','discussion','limit'])first[k]=first.title;
const items=[first,{...first,id:'draft',reviewStatus:'pending'},{...first,id:'hidden',hidden:true},{...first,id:'unlisted'},{...first,id:'held',reviewStatus:'hold_for_source_review'},{...first,id:'private',published:false}];
const release={ids:items.map(x=>x.id).filter(k=>k!=='unlisted'),preview:false};
const js=fs.readFileSync(path.join(root,'complexQuestions.js'),'utf8').replace(/const release = .*?;/,'const release = '+JSON.stringify(release)+';');
await p.route('**/complexQuestions.js',r=>r.fulfill({body:js,contentType:'application/javascript'}));
await p.route('**/complexQuestions.json',r=>r.fulfill({json:{topics:{demo:first.title},items,sources:{}}}));
await p.goto(base+'#questions/held');await p.waitForSelector('.cq-grid');
assert.equal(await p.locator('.cq-grid a').count(),1);
await p.click('#qSearchBtn');await p.selectOption('#site-filter','questions');
for(const q of ['Тестовый пример','Мисоли санҷишӣ']){
 await p.fill('#search',q);await p.press('#search','Enter');
 await p.click('.site-hit[href="#questions/sample"]');
 await p.waitForSelector('details[data-id="sample"]');
 await p.goBack();await p.waitForSelector('#site-filter');assert.equal(await p.inputValue('#search'),q);
}
assert.equal(await p.evaluate(()=>siteSearch.stats(true).categories.questions),1);
console.log('PASS provider RU/TG, back, preview excluded, hidden/draft/hold/unlisted/private excluded');
} catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
});
