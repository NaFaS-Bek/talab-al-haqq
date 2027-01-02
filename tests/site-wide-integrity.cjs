'use strict';
// Audit local site structure and links, NOT theology, external HTTP reachability,
// full browser accessibility compliance, security pentesting or production deploy.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=process.cwd();
const pages=fs.readdirSync(root).filter(n=>/\.html$/i.test(n)).sort();
assert(pages.includes('index.html'),'Entry point index.html missing');
assert(pages.includes('about.html'),'Russian project information missing');
assert(pages.includes('about-tg.html'),'Tajik project information missing');
assert(pages.includes('stories-tg.html'),'Tajik Quran story pilot missing');
const tajik=fs.readFileSync('about-tg.html','utf8');
const i18n=fs.readFileSync('i18n.js','utf8');
for(const phrase of ['Дар бораи лоиҳа','Тарҷумаи тоҷикӣ','фатво','сарчашмаҳо']) assert(tajik.includes(phrase),'Missing Tajik editorial disclosure: '+phrase);
assert(i18n.includes('nfs_lang') && i18n.includes('talab-language-change'),'Persistent language switching missing');
assert(i18n.includes('Never translate religious source text automatically'),'Arabic safety guard missing');
const about=fs.readFileSync('about.html','utf8');
const appNavigation=fs.readFileSync('app.js','utf8');
const entry=fs.readFileSync('index.html','utf8');
for(const fragment of ['Для кого этот сайт','Как мы работаем с источниками','Важные ограничения','Независимая богословская экспертиза','не являются фетвами','из разных стран']){
 assert(about.includes(fragment),'About page must honestly explain '+fragment);
}
assert(appNavigation.includes('href="about.html"'),'Home or review navigation should link to About page');
assert(entry.includes('href="about.html"'),'No-JavaScript homepage should link to About page');
// The public homepage presents the project, not the personal founder name.
// Keep attribution and reuse terms in both dedicated About pages.
const homeMarkup=appNavigation.slice(appNavigation.indexOf('function home() {'),appNavigation.indexOf('function dua() {'));
assert(homeMarkup.includes('data-project-name') && homeMarkup.includes('Talab al-Haqq'));
assert(!/NaFaS-Bek|data-project-founder/i.test(homeMarkup),'Founder name must not be on the homepage');
assert(!/NaFaS-Bek/i.test(entry),'No personal founder name in homepage HTML or metadata');
assert(homeMarkup.includes('about-tg.html') && homeMarkup.includes('about.html') && homeMarkup.includes('#rights'),'Keep RU/TG About and usage terms links');
for(const [page,html] of [['about.html',about],['about-tg.html',tajik]]){
 assert(/NaFaS-Bek/.test(html) && /id="rights"/.test(html) && /Talab al-Haqq · NaFaS-Bek/.test(html),page+': founder attribution and reuse terms must remain');
}


assert(pages.length>=22,'Unexpected decrease in static page inventory');
const paths=new Set();
function visit(dir=''){
 for(const ent of fs.readdirSync(path.join(root,dir),{withFileTypes:true})){
   const p=path.posix.join(dir,ent.name);
   if(ent.isDirectory())visit(p);
   else if(ent.isFile())paths.add(p);
 }
}
visit();
const issues=[], stats={pages:pages.length,localLinks:0,externalLinks:0,anchorLinks:0,images:0,buttons:0};
const htmls=new Map(pages.map(p=>[p,fs.readFileSync(p,'utf8')]));
for(const [p,html] of htmls){
 assert.match(html,/<script\b[^>]*\bsrc=["']i18n\.js["']/i,p+': shared report/language script missing');
 assert.doesNotMatch(html,/<audio\b|\bspeechSynthesis\b|\bSpeechSynthesisUtterance\b/i,p+': audio must remain disabled');
}
assert.match(htmls.get('index.html'),/class="report-error"/,'Homepage report link missing');
const cleanHtml=new Map(pages.map(p=>[p,htmls.get(p)
 .replace(/(<script\b[^>]*>)[\s\S]*?(<\/script>)/gi,'$1$2')
 .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'')]));
const anchorMap=new Map(pages.map(p=>[p,new Set(
 [...cleanHtml.get(p).matchAll(/\bid\s*=\s*["']([^"']+)["']/gi)].map(m=>m[1])
)]));
function issue(location,msg){issues.push(location+': '+msg)}
// Only the documented hadith SPA routes are valid, and only for visible, existing IDs.
const hadithData=JSON.parse(fs.readFileSync('data/hadith.json','utf8'));
const originalHadith=new Map(JSON.parse(fs.readFileSync('data/content.json','utf8')).wisdom_hadith.items.map(x=>[x.id,x]));
const hadithRouteIds=new Set([...hadithData.additions.filter(x=>originalHadith.has(x.id)&&originalHadith.get(x.id).reviewStatus!=='hold_for_source_review'),...hadithData.items.filter(x=>x.reviewStatus!=='hold_for_source_review')].map(x=>x.id));
assert.equal(hadithRouteIds.size,68);
for(const x of hadithData.directory||[]){
 assert(x.published===true&&x.reviewStatus==='editorial_reviewed'&&x.expertReview===null&&x.publicationApproval);
 assert(!hadithRouteIds.has(x.id));hadithRouteIds.add(x.id);
}
assert.equal(hadithRouteIds.size,68+(hadithData.directory||[]).length);
assert(hadithRouteIds.has('wisdom_h_bukhari_5999'));
assert.equal(hadithRouteIds.size,119);
function knownDynamicFragment(target,id){return target==='index.html'&&/^hadith\/[\w-]+$/.test(id)&&hadithRouteIds.has(id.slice(7));}
assert(knownDynamicFragment('index.html','hadith/wisdom_h_bukhari_5997'));
assert(!knownDynamicFragment('index.html','hadith/wisdom_history_zayd_review'));
assert(!knownDynamicFragment('index.html','hadith/nonexistent'));
assert(!knownDynamicFragment('family-children.html','hadith/wisdom_h_bukhari_5997'));

function checkLocal(value,base,kind){
 if(!value||value==='#')return;
 if(/^(?:mailto:|tel:|sms:|data:|blob:)/i.test(value))return;
 if(/^(?:javascript:|vbscript:)/i.test(value)){issue(base,'dangerous URL '+value);return;}
 let url;
 try{url=new URL(value,'https://audit.invalid/'+base)}
 catch{issue(base,'malformed '+kind+' URL '+value);return}
 if(url.origin!=='https://audit.invalid'){stats.externalLinks++;return}
 let target=decodeURIComponent(url.pathname).replace(/^\//,'');
 if(!target||target.endsWith('/'))target+='index.html';
 target=path.posix.normalize(target);
 if(target.startsWith('../')){issue(base,'link escapes repository '+value);return}
 stats.localLinks++;
 if(!paths.has(target)){issue(base,'missing '+kind+' target '+value+' -> '+target);return}
 if(url.hash && target.endsWith('.html')){
   stats.anchorLinks++;
   const id=decodeURIComponent(url.hash.slice(1));
   if(!anchorMap.get(target)?.has(id)&&!knownDynamicFragment(target,id))issue(base,'missing fragment '+value+' -> #'+id);
 }
}
for(const p of pages){
 const html=cleanHtml.get(p);
 if(!html.includes('lang="'+(p.endsWith('-tg.html')?'tg':'ru')+'"'))issue(p,'missing document language');
 if(!/<meta\s+charset=["']?utf-8/i.test(html))issue(p,'missing utf-8 meta');
 if(!/<meta\b[^>]*name=["']viewport["']/i.test(html))issue(p,'missing viewport meta');
 const title=html.match(/<title>([^<]*)<\/title>/i)?.[1]||'';
 if(!title.trim())issue(p,'missing title');
 const h1Count=(html.match(/<h1\b/gi)||[]).length;
 if(h1Count!==1)issue(p,'expected one static h1; got '+h1Count);
 if(p==='index.html' && !/<section\b[^>]*id="homeHero"[^>]*>[\s\S]*?<h1\b[^>]*>[^<]+<\/h1>/i.test(html))issue(p,'homepage must include its real heading in the static hero');
 if(!/<main\b/i.test(html))issue(p,'no main landmark');
 const allIds=[...html.matchAll(/\bid\s*=\s*["']([^"']+)["']/gi)].map(m=>m[1]);
 const seen=new Set();
 for(const id of allIds){if(seen.has(id))issue(p,'duplicate DOM id '+id);seen.add(id)}
 for(const tag of html.match(/<(?:a|img|link|script)\b[^>]*>/gi)||[]){
   const href=tag.match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1];
   const src=tag.match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1];
   if(href)checkLocal(href,p,'href');
   if(src)checkLocal(src,p,'src');
   if(/^<a\b/i.test(tag)&&/^https?:/i.test(href||'')){
     const target=tag.match(/\btarget=["']([^"']+)["']/i)?.[1];
     const rel=tag.match(/\brel=["']([^"']+)["']/i)?.[1]||'';
     if(target==='_blank'&&!/\bnoopener\b/.test(rel))issue(p,'external link without noopener: '+href);
     if(target==='_blank'&&!/\bnoreferrer\b/.test(rel))issue(p,'external link without noreferrer: '+href);
     if(/^http:/.test(href))issue(p,'insecure outbound http link: '+href);
   }
   if(/^<img\b/i.test(tag)){
     stats.images++;
     if(!/\balt\s*=/.test(tag))issue(p,'img lacks alt text or decorative alt');
   }
 }
 for(const tag of html.match(/<button\b[^>]*>[\s\S]*?<\/button>/gi)||[]){
   stats.buttons++;
   const text=tag.replace(/<[^>]+>/g,'').trim();
   if(!text&&!/\baria-label\s*=/.test(tag))issue(p,'unlabeled button');
 }
}
for(const css of ['style.css','pillars-common.css','lesson-layout.css']){
 const s=fs.readFileSync(css,'utf8');
 for(const m of s.matchAll(/url\(\s*["']?([^"'\)]+)["']?\s*\)/gi)){
   const url=m[1].trim();
   if(url.startsWith('data:'))continue;
   checkLocal(url,css,'css url');
 }
}
const manifest=JSON.parse(fs.readFileSync('manifest.webmanifest','utf8'));
assert.equal(manifest.lang,'ru');
for(const f of ['start_url','scope'])checkLocal(manifest[f],'manifest.webmanifest',f);
for(const icon of manifest.icons||[])checkLocal(icon.src,'manifest.webmanifest','manifest icon');
for(const asset of ['app.js','sw.js','style.css','data/content.json','data/caliph_history.json','icon.svg','manifest.webmanifest']){
 if(!paths.has(asset))issue('site','missing essential asset '+asset);
}
// Static Workers security rules are source-controlled and must not silently disappear.
const workerHeaders=fs.readFileSync('_headers','utf8');
assert(workerHeaders.includes('/*\n'),'Cloudflare header rules must cover site paths');
for(const required of [
 'X-Content-Type-Options: nosniff',
 'Referrer-Policy: no-referrer',
 'X-Frame-Options: DENY',
 "Content-Security-Policy: base-uri 'none'; object-src 'none'; frame-ancestors 'none'",
 'Strict-Transport-Security: max-age=31536000'
])assert(workerHeaders.includes(required),'Missing Workers security rule '+required);
assert(!/script-src\s+[^\n]*'none'/.test(workerHeaders),
 'Unexpected strict CSP: existing educational pages include inline JavaScript');
const app=fs.readFileSync('app.js','utf8');
for(const m of app.matchAll(/href=["']([^"'<>]+\.html(?:#[^"'<>]*)?)["']/g)){
 if(!m[1].includes('${'))checkLocal(m[1],'index.html','app template link');
}
// The checked-in SW explicitly contains RELEASE=null: no PWA claim is allowed.
const sw=fs.readFileSync('sw.js','utf8');
if(/^const RELEASE\s*=\s*null;\s*$/m.test(sw)){
 if(!app.includes("Онлайн-версия: офлайн-режим доступен только в подготовленной PWA-сборке."))
   issue('app.js','unprepared offline build must be disclosed');
 if(!app.includes("fetch('./sw.js',{cache:'no-store'})"))
   issue('app.js','must preflight the unprepared SW before attempting registration');
}
if(!fs.existsSync('tool/prepare_website.py')&&fs.readFileSync('README.txt','utf8').includes('python tool/prepare_website.py'))
 issue('README.txt','refers to nonexistent PWA release packager');
console.log(JSON.stringify({...stats,missingOrInvalid:issues.length,issues},null,2));
assert.deepEqual(issues,[],'Site-wide local page, asset, link and landmark integrity failed');
console.log('PASS site-wide static integrity; NOT CERTIFIED: external URLs, runtime behavior, PWA offline readiness or accessibility compliance');


// Bilingual reading-note contract: test the actual renderer without a browser.
{
 const vm=require('node:vm');
 const db=JSON.parse(fs.readFileSync('data/content.json','utf8'));
 const prophetIds=[...new Set(db.library.items.filter(x=>x.kind.includes('prophet')).flatMap(x=>x.duaEntryIds||[]))].sort();
 const entries=[...db.catalog.entries,...db.catalog_additions.entries];
 const ids=[...new Set(entries.map(x=>x.id))].sort();
 assert.equal(prophetIds.length,16);
 assert(prophetIds.every(id=>ids.includes(id)),'All prophet-related cards must remain covered');
 const match=app.match(/const tajikReadingNotes = Object\.freeze\((\{[\s\S]*?\n\})\);/);
 assert(match,'Reading-note dictionary must exist');
 const notes=JSON.parse(match[1]);
 assert.equal(ids.length,43);
 assert.deepEqual(Object.keys(notes).sort(),ids);
 const renderer=app.slice(app.indexOf('function readingSchemeInfo(x) {'),app.indexOf('function sourceInfo(x) {'));
 assert(renderer.startsWith('function readingSchemeInfo(x) {'),'Reading-note renderer missing');
 const context={language:'tg',brandMetadata:s=>s,clean:s=>s,para:(label,value)=>'<p>'+label+' '+value+'</p>'};
 context.isTajik=()=>context.language==='tg';
 vm.createContext(context);
 vm.runInContext('const tajikReadingNotes = Object.freeze('+JSON.stringify(notes)+');\n'+renderer,context);
 for(const id of ids){
  const e=entries.find(x=>x.id===id),n=notes[id];
  assert(e&&n.tg.trim(),id);
  assert.equal(n.ru,e.transliterationScheme,id+': stale localized note');
  context.language='tg';
  const translated=context.readingSchemeInfo(e);
  assert(translated.includes('lang="tg" data-tg-reading-note')&&translated.includes(n.tg),id);
  assert(translated.includes('<details lang="ru">')&&translated.includes(n.ru),id+': Russian original missing');
  const stale=context.readingSchemeInfo({...e,transliterationScheme:e.transliterationScheme+' [updated]'});
  assert(stale.includes('lang="ru" data-reading-note-fallback')&&!stale.includes('data-tg-reading-note'),id+': stale note must fall back to Russian');
  context.language='ru';
  const original=context.readingSchemeInfo(e);
  assert(original.includes(n.ru)&&!original.includes('data-tg-reading-note'),id+': Russian view');
 }
 context.language='tg';
 assert(context.readingSchemeInfo({id:'__unknown__',transliterationScheme:'untranslated'}).includes('data-reading-note-fallback'));
 assert.equal(context.readingSchemeInfo({id:'__unknown__'}),'');
 console.log('PASS: 43 exact bilingual reading notes, Russian original, language switch and stale/missing translation fallback');
}

 // Tajik learning-card snapshot contract: foundations and existing prophets.
{
 const vm=require('node:vm');
 const db=JSON.parse(fs.readFileSync('data/content.json','utf8'));
 const dict=app.match(/const tajikLibraryProfiles = Object\.freeze\((\{[\s\S]*?\n\})\);/);
 assert(dict,'Tajik library dictionary missing');
 const profiles=JSON.parse(dict[1]);
 const cards=db.library.items;
 assert.equal(cards.filter(x=>x.kind==='family').length,18);
 assert.equal(cards.filter(x=>x.kind==='prayer').length,20);
 assert.equal(Object.keys(profiles).length,75);
 assert.equal(cards.filter(x=>x.kind==='basics').length,5);
 assert.equal(cards.filter(x=>x.kind==='prophet').length,25);
 assert.equal(cards.filter(x=>x.kind==='surah').length,7);
 assert.equal(cards.length,75);
 const functions=app.slice(app.indexOf('function libraryProfileSnapshot(p)'),app.indexOf('const localizedLibrary='));
 assert(functions.startsWith('function libraryProfileSnapshot(p)'));
 const ctx=vm.createContext({});
 vm.runInContext('const tajikLibraryProfiles = Object.freeze('+JSON.stringify(profiles)+');\n'+functions,ctx);
 for(const card of cards){
  const t=ctx.tajikLibraryProfile(card);
  assert(t&&t.title.trim()&&t.summary.trim(),card.id+': missing translation');
  assert.deepEqual(Array.from(t.sections,s=>s.id),card.sections.map(s=>s.id),card.id+': sections');
  assert(t.sections.every(s=>s.title.trim()&&s.text.trim()),card.id+': empty section');
  assert.equal(ctx.tajikLibraryProfile({...card,summaryRu:card.summaryRu+' [changed]'}),null,card.id+': stale original');
  const sections=JSON.parse(JSON.stringify(card.sections));
  sections[0].sourceRefs[0].url+='?changed=1';
  assert.equal(ctx.tajikLibraryProfile({...card,sections}),null,card.id+': stale source');
 }
 assert.equal(ctx.tajikLibraryProfile({id:'__unknown__',sections:[]}),null);
 console.log('PASS: 75 Tajik learning cards, all sections and stale source fallback; not an expert translation certification');
}

// Additional library fields must match the exact source and preserve Russian fallback.
{
 const vm=require('node:vm');
 const db=JSON.parse(fs.readFileSync('data/content.json','utf8'));
 const start=app.indexOf('const tajikLibraryExtras = Object.freeze(');
 const end=app.indexOf('const localizedLibrary=',start);
 assert(start>=0&&end>start);
 const ctx=vm.createContext({});
 vm.runInContext(app.slice(start,end),ctx);
 let count=0;
 for(const [file,key] of [['details','detailsRu'],['rulings','rulingRu'],['traditions','traditionRu']]){
  const draft=JSON.parse(fs.readFileSync('docs/tajik-library-'+file+'-draft.json','utf8'));
  for(const [id,sections] of Object.entries(draft)) for(const [sid,v] of Object.entries(sections)){
   const p=db.library.items.find(x=>x.id===id);const s=p.sections.find(x=>x.id===sid);
   assert.equal(s[key],v.original);assert.equal(ctx.libraryExtra(p,s,key,true),v.translation);assert.equal(ctx.libraryExtra(p,s,key,false),v.original);
   assert.equal(ctx.libraryExtra(p,{...s,[key]:v.original+' changed'},key,true),v.original+' changed');count++;
  }
 }
 assert.equal(count,350);console.log('PASS: 350 additional Tajik library fields and exact Russian fallback');
}

// Source UI localization preserves Arabic and exact destination.
{
 const vm=require('node:vm');const ctx={language:'tg',clean:s=>String(s),brandMetadata:s=>s};ctx.isTajik=()=>ctx.language==='tg';vm.createContext(ctx);
 vm.runInContext(app.slice(app.indexOf('function arabic(v)'),app.indexOf('function sourceById('))+app.slice(app.indexOf('function sourceCard(r)'),app.indexOf('function inlineSources(')),ctx);
 const source={reference:'Exact original',locationRu:'Русский оригинал',arabicText:'بِسْمِ اللَّهِ',url:'https://example.org/source'};
 const tg=ctx.sourceCard(source);assert(tg.includes('Нашр')&&tg.includes('Ҷой дар сарчашма')&&tg.includes('Матни аслӣ дар сомонаи сарчашма'));
 ctx.language='ru';const ru=ctx.sourceCard(source);assert(ru.includes('Издание')&&ru.includes('Оригинал на сайте источника'));
 for(const h of [tg,ru]){assert(h.includes(source.reference)&&h.includes(source.locationRu)&&h.includes(source.arabicText)&&h.includes(source.url));assert(h.includes('lang="ar" dir="rtl"'));}
 const historicalCards={
  'https://www.emaanlibrary.com/wp-content/uploads/2016/08/Tabari_Volume_15.pdf':'https://www.jstor.org/stable/jj.18254627',
  'https://www.emaanlibrary.com/wp-content/uploads/2016/08/Tabari_Volume_16.pdf':'https://www.jstor.org/stable/jj.18255430',
  'https://www.emaanlibrary.com/wp-content/uploads/2016/08/Tabari_Volume_17.pdf':'https://www.jstor.org/stable/jj.18252726',
  'https://www.emaanlibrary.com/wp-content/uploads/2016/08/Tabari_Volume_19.pdf':'https://www.jstor.org/stable/jj.18253447',
  'https://era.ed.ac.uk/bitstream/handle/1842/20487/AlUthayminAAS_1972redux.pdf?isAllowed=y&sequence=1':'https://era.ed.ac.uk/items/d795ec6f-572c-4825-bad5-a154a503c12c/full'
 };
 for(const [url,card] of Object.entries(historicalCards)) for(const lang of ['ru','tg']){
   ctx.language=lang;const result=ctx.sourceCard({reference:'original',location:'exact locator',url});
   assert(result.includes('href="'+url+'"')&&result.includes('href="'+card+'"')&&result.includes('data-historical-catalog-link lang="'+lang+'"')&&result.includes('exact locator'));
   if(url.includes('emaanlibrary'))assert(result.includes(lang==='ru'?'полная постраничная сверка ещё не выполнена':'саҳифаҳои пурра ҳанӯз аз нав санҷида нашудаанд'));
 }
 assert(!ctx.sourceCard(source).includes('data-historical-catalog-link'));
 console.log('PASS: localized source labels, preserved Arabic and citation URL');
}
