'use strict';
// Only public text, never an index of user state or raw JSON.
const siteSearch=(()=>{
 const labels={
  quran:['Коран','Қуръон'],dua:['Дуа и азкары','Дуо ва зикрҳо'],name:['Имена Аллаха','Номҳои Аллоҳ'],
  history:['История','Таърих'],people:['Люди','Шахсиятҳо'],hadith:['Хадисы','Ҳадисҳо'],caliph:['Халифы','Халифаҳо'],prophet:['Пророки','Паёмбарон'],
  beginner:['Путь новичка','Роҳи навомӯз'],study:['Уроки и поклонение','Дарсҳо ва ибодат'],
  family:['Семья','Оила'],story:['Поучительные истории','Ҳикояҳои ибратомӯз'],
  tools:['Инструменты','Абзорҳо'],about:['О проекте','Дар бораи лоиҳа']
 };
 const L=(a,b)=>qLabel(a,b),title=r=>L(...r.title),pair=(a,b)=>[a||b,b||a];
 const books=[
  "about-tg.html",
  "about.html",
  "arabic-reading-signs-tg.html",
  "arabic-reading-signs.html",
  "family-child-rights-tg.html",
  "family-child-rights.html",
  "family-child-safety-tg.html",
  "family-child-safety.html",
  "family-children-tg.html",
  "family-children.html",
  "family-custody-tg.html",
  "family-custody.html",
  "family-difficult-passages-tg.html",
  "family-difficult-passages.html",
  "family-filial-duties-tg.html",
  "family-filial-duties.html",
  "family-mahr-tg.html",
  "family-mahr.html",
  "family-nikah-tg.html",
  "family-nikah.html",
  "family-parent-duties-tg.html",
  "family-parent-duties.html",
  "family-prophetic-example-tg.html",
  "family-prophetic-example.html",
  "family-rights-tg.html",
  "family-rights.html",
  "family-teen-dialogue-tg.html",
  "family-teen-dialogue.html",
  "five-pillars-tg.html",
  "five-pillars.html",
  "pillar-hajj-tg.html",
  "pillar-hajj.html",
  "pillar-salah-tg.html",
  "pillar-salah.html",
  "pillar-sawm-tg.html",
  "pillar-sawm.html",
  "pillar-shahada-tg.html",
  "pillar-shahada.html",
  "pillar-zakat-tg.html",
  "pillar-zakat.html",
  "salah-comparison-tg.html",
  "salah-comparison.html",
  "salah-steps-tg.html",
  "salah-steps.html",
  "stories-tg.html",
  "stories.html",
  "wudu-steps-tg.html",
  "wudu-steps.html"
];
 const numbers=v=>v.replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)%16));
 const normalize=s=>verseSearch.normalize(numbers(s).replace(/[’‘ʼ']/g,'')).replace(/قرءان/g,'قران');
 const fold=s=>s.replace(/ъ/g,'').replace(/[қҳғҷӯӣ]/g,c=>({'қ':'к','ҳ':'х','ғ':'г','ҷ':'ч','ӯ':'у','ӣ':'и'})[c]);
 const registered=new Map(),sets=new Map(),pending=new Map(),failed=new Set();
 const state={text:'',category:'',limits:{},y:0,focus:''};
 let timer,selection=[],restore=false,focusNext=false;
 const visible=x=>x&&!x.hidden&&x.published!==false&&x.reviewStatus!=='hold_for_source_review';
 function record(category,title,target,values,number=''){
   const fields=[];
   for(const text of new Set([...title,...values].filter(x=>typeof x==='string'&&x.trim()))){
     const key=normalize(text);
     if(!key)continue;
     const simple=fold(key);
     fields.push({text,key,alt:simple===key?null:simple});
   }
   return {category,title,target,fields,number:String(number)};
 }
 function duaRecord(x){
     const t=tajikMeaning(x);
     return record('dua',pair(x.titleRu,t?.title),{card:'dua:'+x.id},
       [...(typeof hardshipKeywords==="function"?hardshipKeywords(x):[]),x.arabicText,x.transliterationRu,x.translationRu,x.contextRu,x.explanationRu,t?.meaning,t?.context,
        ...(x.segments||[]).flatMap(s=>[s.arabicText,s.translationRu,s.transliterationRu,t?.segments?.[s.id]?.meaning])]);
 }
 function matchesDua(x,query){
   const key=normalize(query);
   return !key||!!match(duaRecord(x),key,fold(key));
 }
 function core(){
   const out=[];
   for(const x of entries.filter(visible)){
     out.push(duaRecord(x));
   }
   for(const x of db.names.names.filter(visible)){
     const t=tajikName(x),s=x.supplication;
     out.push(record('name',pair(x.transliterationRu),{card:'name:'+x.id},
      [x.arabic,x.meaningRu,x.explanationRu,t?.meaning,t?.explanation,s?.arabic,s?.meaningRu,s?.transliterationRu],x.number));
   }
   for(const [kind,items] of [['lib',library],['history',history],['person',publicHistoryPeople()],['caliph',caliphs?.profiles||[]]]){
     for(const x of items.filter(visible)){
       const t=kind==='lib'?tajikLibraryProfile(x):kind==='caliph'?tajikCaliphProfile(x):null;
       const category=kind==='lib'?(['family','prophet'].includes(x.kind)?x.kind:'study'):kind==='person'?'people':kind;
       const target={card:kind+':'+x.id};
       out.push(record(category,pair(x.titleRu,x.titleTg||t?.title),target,[x.dateRu,x.dateTg,x.placeRu,x.placeTg,x.arabicName,x.reignRu,x.summaryRu,x.summaryTg,x.lessonRu,x.lessonTg,x.hasanStatusNoteRu,t?.summary,t?.hasanStatusNote]));
       for(const [i,s] of (x.paragraphs||x.sections||[]).entries()){
         if(!visible(s))continue;
         const st=t?.sections?.[i];
         const fields=[s.textRu,s.disputeRu,s.uncertaintyRu,s.arabicText,s.transliterationRu,s.textTg,s.disputeTg,s.uncertaintyTg,st?.text,st?.uncertainty,st?.dispute,
          ...(s.views||[]).flatMap(v=>[v.titleRu,v.textRu]),...(st?.views||[]).flatMap(v=>[v.title,v.text])];
         if(kind==='lib')for(const k of ['detailsRu','rulingRu','traditionRu'])fields.push(s[k],libraryExtra(x,s,k,true));
         const row=record(category,pair(s.headingRu||s.titleRu,s.headingTg||s.titleTg||st?.title),{...target,part:kind==='lib'?'lib-part-'+i:'paragraph-'+s.id},fields);
         row.title=[x.titleRu+' · '+(s.headingRu||s.titleRu||''),(x.titleTg||t?.title||x.titleRu)+' · '+(s.headingTg||s.titleTg||st?.title||s.headingRu||s.titleRu||'')];
         out.push(row);
       }
       if(kind==='person')for(const story of historyStoriesFor(x).filter(visible)){
         const row=record('story',pair(story.titleRu,story.titleTg),{...target,part:'story-'+story.id},
           [story.textRu,story.textTg,story.reflectionRu,story.reflectionTg,story.attributionRu,story.attributionTg,story.gradeRu,story.gradeTg]);
         out.push(row);
       }
     }
   }
   return out;
 }
 async function hadith(){
   return (await hadithLibrary.publicSearchRows()).map(x=>{
     const row=record('hadith',pair(x.titleRu,x.titleTg),{url:x.href},x.texts,x.number);
     row.numbers=x.numbers.map(normalize);
     return row;
   });
 }
 function surahs(){
   return quranIndex().map(({number,meta})=>record('quran',pair(meta.title.ru,meta.title.tg),{verse:number+':1'},
    [String(number),...meta.topics.flatMap(id=>quranTopics[id]),...Object.values(meta.ru),...Object.values(meta.tg)],number));
 }
 async function parallel(jobs,n){
   let i=0;
   await Promise.all(Array.from({length:n},async()=>{while(i<jobs.length)await jobs[i++]();}));
 }
 async function verses(){
   const rows=[],jobs=[],ranges=new Map();
   for(const {number,meta} of quranIndex())for(const {file,from,to} of meta.ranges){
     if(!ranges.has(file))ranges.set(file,[]);
     ranges.get(file).push({number,meta,from,to});
   }
   for(const [file,blocks] of ranges){
     jobs.push(async()=>{
       const response=await fetch('data/quran/'+file+'.json');
       if(!response.ok)throw Error(file);
       const data=await response.json();
       for(const {number,meta,from,to} of blocks)for(let v=from;v<=to;v++){
         const key=number+':'+v,x=quranCore[key]||data.verses[key],note=x.note||data[key];
         if(!x.ar||!x.ru||!x.tg||!note?.ru||!note.tg)throw Error(key);
         const row=record('quran',[],{verse:key},[x.ar,x.ru,x.tg,note.ru,note.tg],key);
         row.fields[0].alt=verseSearch.expanded(x.ar).replace(/قرءان/g,'قران');
         if(row.fields[0].alt===row.fields[0].key)row.fields[0].alt=null;
         row.title=[meta.title.ru+' · '+key,meta.title.tg+' · '+key];
         rows.push(row);
       }
     });
   }
   await parallel(jobs,6);
   const collator=new Intl.Collator('en',{numeric:true});
   return rows.sort((a,b)=>collator.compare(a.number,b.number));
 }
 async function lessons(){
   loadBeginnerCourse();
   await beginnerCourseRequest;
   const out=[];
   for(const stage of beginnerCoursePlan.stages){
     out.push(record('beginner',pair(stage.title.ru,stage.title.tg),{lesson:stage.lessons[0].id},[...labels.beginner]));
     for(const l of stage.lessons)out.push(record('beginner',pair(l.title.ru,l.title.tg),{lesson:l.id},
       [l.goal.ru,l.goal.tg,l.practice.ru,l.practice.tg,...l.links.flatMap(a=>[a.ru.label,a.tg.label])]));
   }
   return out;
 }
 function tools(){
   return [record('tools',['Проверь себя','Худро бисанҷ'],{quiz:true},['викторина тест санҷиш']),...[['Намаз и календарь','Вақти намоз ва тақвим','','расписание время молитвы восход намоза'],
    ['Направление киблы','Самти қибла','.pc-q','кибла қибла компас Кааба Каъба'],
    ['Исламский календарь','Тақвими исломӣ','.pc-month','хиджра ҳиҷрӣ календарь'],
    ['Важные даты','Санаҳои муҳим','.pc-events','рамадан рамазон праздники ид']].map(([ru,tg,tool,terms])=>record('tools',[ru,tg],{tool},[terms]))];
 }
 async function pages(){
   const groups=new Array(books.length);
   await parallel(books.map((file,index)=>async()=>{
     // Founder attribution remains accessible on the About page, but is not
     // surfaced as a searchable snippet on the project's storefront.
     if(file.startsWith('about')){
       const tg=file.endsWith('-tg.html');
       groups[index]=[record('about',['О проекте','Дар бораи лоиҳа'],{url:file},
        [tg?'Ҳадафҳо, сарчашмаҳо, манбаъ ва шартҳои истифода':'Цели, источники и условия использования'])];
       return;
     }
     const response=await fetch(file);
     if(!response.ok)throw Error(file);
     const doc=new DOMParser().parseFromString(await response.text(),'text/html');
     const main=doc.querySelector('main')||doc.body,heading=main.querySelector('h1')?.textContent.trim()||doc.title;
     const category=file.startsWith('family')?'family':file.startsWith('stories')?'story':file.startsWith('about')?'about':'study';
     const out=[record(category,pair(heading),{url:file},[])];
     for(const [i,el] of [...main.querySelectorAll('p,li,h2,h3,h4,td,th,blockquote,summary,dt,dd')].entries()){
       if(el.closest('[hidden],script,style,template,nav,form,footer,[aria-hidden="true"]')||el.querySelector('p,li'))continue;
       const text=el.textContent.replace(/\s+/g,' ').trim();
       if(!text)continue;
       const section=el.closest('article,section')?.querySelector('h2,h3')?.textContent.trim();
       const row=record(category,[],{url:file+'#site-part-'+i},[text]);
       row.title=pair(heading+(section?' · '+section:''));
       out.push(row);
     }
     groups[index]=out;
   }),4);
   return groups.flat();
 }
 function ref(){
   const key=numbers(state.text).replace(/\s/g,'');
   return /^\d{1,3}:\d{1,3}$/.test(key)?key:'';
 }
 function match(row,n,simple){
   if(row.number===n||row.numbers?.includes(n))return {row,score:0,field:row.fields[0],at:0};
   // Bare transmission numbers in the Hadith filter search the actual locator, not incidental references in comments.
   if(state.category==='hadith'&&row.category==='hadith'&&/^\d+[a-z]?$/.test(n))return;
   let best;
   for(const field of row.fields){
     let at=field.key.indexOf(n),score;
     if(at>=0){
       if(n===field.key)score=1;
       else if((' '+field.key+' ').includes(' '+n+' ')){
         score=2;at=(' '+field.key+' ').indexOf(' '+n+' ');
       }else score=4;
     }else{
       at=(field.alt||field.key).indexOf(simple);
       if(at<0)continue;
       score=5;
     }
     if(!best||best.score>score)best={row,score,field,at};
     if(score===1)break;
   }
   return best;
 }
 function snippet({field,at}){
   const text=field.text;
   if(text.length<142)return text;
   let start=Math.max(0,at-52);
   if(at&&text.length!==field.key.length){
     let i=0;
     while(i<text.length&&normalize(text.slice(0,i)).length<at)i+=24;
     start=Math.max(0,i-73);
   }
   return (start?'…':'')+text.slice(start,start+142)+(text.length>start+142?'…':'');
 }
 function draw(){
   const box=$('#site-results');
   if(tab!=='site-search'||!box)return;
   const n=normalize(state.text),simple=fold(n),key=ref();
   selection=[];
   if(!n){box.innerHTML='';return;}
   const groups=new Map();
   if(key){
     const verse=quranVerseRef(key);
     if(verse&&(!state.category||state.category==='quran')){
       const row=record('quran',pair(verse.row.meta.title.ru,verse.row.meta.title.tg),{verse:key},[]);
       groups.set('quran',[{row,score:0,field:{text:key},at:0}]);
     }
   }else for(const rows of sets.values())for(const row of rows){
     if(state.category&&row.category!==state.category)continue;
     const hit=match(row,n,simple);
     if(!hit)continue;
     const id=(hit.score>=4?'~':'')+row.category;
     if(!groups.has(id))groups.set(id,[]);
     groups.get(id).push(hit);
   }
   const parts=[];
   for(const [id,hits] of groups){
     hits.sort((a,b)=>a.score-b.score||Number(!!b.row.target.part)-Number(!!a.row.target.part));
     parts.push({id,hits,score:hits[0].score});
   }
   parts.sort((a,b)=>a.score-b.score);
   const count=parts.reduce((s,p)=>s+p.hits.length,0);
   const busy=!key&&(pending.size||(!db.catalog&&!catalogFailure));
   const saved=document.activeElement?.dataset.result;
   let html='<p role="status">'+(count?L('Совпадений','Мувофиқатҳо')+' · '+count:busy?'':L('Ничего не найдено. Измените запрос или раздел.','Чизе ёфт нашуд. Дархост ё бахшро иваз кунед.'))+
     (busy?' '+L('Продолжается поиск…','Ҷустуҷӯ идома дорад…'):'')+'</p>';
   if(!key&&(failed.size||catalogFailure||db.catalog&&!caliphs))html+='<p>'+L('Некоторые материалы недоступны.','Баъзе мавод дастрас нест.')+' <button class="action" data-site-retry>'+L('Повторить','Такрор кардан')+'</button></p>';
   let more=false;
   for(const {id,hits} of parts){
     if(id.startsWith('~')&&!more){more=true;html+='<h2>'+L('Частичные совпадения и варианты написания','Мувофиқати қисмӣ ва шаклҳои дигари навишт')+'</h2>';}
     const size=state.limits[id]||5;
     html+='<section><h3>'+clean(L(...labels[id.replace('~','')]))+' · '+hits.length+'</h3>';
     for(const hit of hits.slice(0,size)){
       const {row}=hit,i=selection.push(hit)-1;
       const identity=JSON.stringify(row.target);
       const body='<strong>'+clean(title(row))+'</strong><span dir="auto">'+clean(snippet(hit))+'</span>';
       const attrs=' class="site-hit" data-site-hit="'+i+'" data-result="'+clean(identity)+'"';
       html+=row.target.url?'<a'+attrs+' href="'+clean(row.target.url)+'">'+body+'</a>':'<button'+attrs+'>'+body+'</button>';
     }
     if(hits.length>size)html+='<button class="action" data-site-more="'+id+'">'+L('Показать ещё','Боз нишон диҳед')+'</button>';
     html+='</section>';
   }
   box.innerHTML=html;
   const focus=restore?state.focus:saved;
   const target=focus&&[...box.querySelectorAll('[data-result]')].find(x=>x.dataset.result===focus);
   if(target)target.focus({preventScroll:true});
   if(focusNext&&selection.length&&document.activeElement?.id==='search'){
     focusNext=false;box.querySelector('[data-site-hit]')?.focus();
   }
   if(restore&&!busy){restore=false;window.scrollTo(0,state.y);}
 }
 function ensure(id,make){
   if(sets.has(id)||pending.has(id)||failed.has(id))return;
   const job=Promise.resolve().then(make).then(rows=>sets.set(id,rows)).catch(()=>failed.add(id))
    .finally(()=>{pending.delete(id);draw()});
   pending.set(id,job);
 }
 function run(){
   clearTimeout(timer);
   if(tab!=='site-search')return;
   if(normalize(state.text)&&!ref()){
     const want=(...ids)=>!state.category||ids.includes(state.category);
     if(want('tools')&&!sets.has('tools'))sets.set('tools',tools());
     if(want('quran')){
       if(!sets.has('surahs'))sets.set('surahs',surahs());
       if(!/^\d+$/.test(normalize(state.text)))ensure('verses',verses);
     }
     if(want('beginner'))ensure('beginner',lessons);
     if(want('study','story','family','about'))ensure('pages',pages);
     if(db.catalog&&want('history','people','story','prophet','caliph','name','dua','study','family'))ensure('core',core);
     if(db.catalog&&want('hadith'))ensure('hadith',hadith);
     for(const [id,provider] of registered)if(want(id))ensure(id,provider);
   }
   draw();
 }
 function page(){
   const label=L('Поиск по сайту','Ҷустуҷӯ дар сомона');
   return '<section class="site-search"><h1>'+label+'</h1><div class="site-fields">'+
     '<label class="search">'+uiIcon('search')+'<input autocomplete="off" type="search" dir="auto" id="search" aria-label="'+label+'" placeholder="'+L('Слово, имя или 2:255','Калима, ном ё 2:255')+'" value="'+clean(state.text)+'"></label>'+
     '<select class="action" id="site-filter" aria-label="'+L('Раздел','Бахш')+'"><option value="">'+L('Все разделы','Ҳамаи бахшҳо')+'</option>'+
     Object.entries(labels).map(([id,name])=>'<option value="'+id+'" '+(state.category===id?'selected':'')+'>'+clean(L(...name))+'</option>').join('')+
     '</select></div><button class="action" data-tab="quran">'+L('Поиск по Корану','Ҷустуҷӯ дар Қуръон')+'</button>'+
     '<div id="site-results"></div></section>';
 }
 function remember(){
   window.history.replaceState({...window.history.state,siteFind:{...state}},'',location.pathname+location.search+'#site-search');
 }
 function resume(){
   const last=window.history.state?.siteFind;
   if(last&&typeof last.text==='string'){
     state.text=last.text;
     state.category=Object.hasOwn(labels,last.category)?last.category:'';
     state.limits=last.limits||{};
     state.focus=last.focus;state.y=last.y;restore=true;
   }
 }
 function reveal(el){
   if(!el)return;
   for(let p=el;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
   el.tabIndex=-1;
   el.focus({preventScroll:true});
   el.scrollIntoView({block:'center'});
 }
 function waitFor(selector){
   const origin=tab;
   let count=0;
   function attempt(){
     if(tab!==origin||tab==='library'&&knowledgeGroup!=='beginner')return;
     const el=document.querySelector(selector);
     if(el)reveal(el);
     else if(count++<100)setTimeout(attempt,60);
   }
   attempt();
 }
 function open(hit){
   const t=hit.row.target;
   state.y=scrollY;state.focus=JSON.stringify(t);remember();
   if(t.url)return;
   if(t.verse){
     const result=quranVerseRef(t.verse);
     if(!result)return;
     tab='quran';query='';resetQuran();
     qSelection={index:quranIndex().indexOf(result.row),verse:result.verse};
     render();window.scrollTo(0,0);$('#screen').focus({preventScroll:true});
     if(!hit.row.number.includes(':')&&hit.row.fields.indexOf(hit.field)>1)reveal($('[data-study]'));
     if(hit.row.fields.indexOf(hit.field)>=3&&hit.row.number.includes(':'))waitFor('[data-commentary="'+t.verse+'"] .bodycopy');
   }else if(t.card){
     show(t.card,false,0,t.part);
     if(t.part){
       const el=document.querySelector('#detail #'+CSS.escape(t.part));
       if(el){
         const original=[...el.querySelectorAll('details[lang=ru]')].find(d=>d.textContent.includes(hit.field.text));
         reveal(original||el);
       }
     }
   }else if(t.lesson){
     openBeginner(t.lesson);waitFor('#course-'+CSS.escape(t.lesson));
   }else if(t.quiz){setTab('check-yourself');
   }else if('tool' in t){
     setTab('prayer-calendar');if(t.tool)waitFor('talab-prayer '+t.tool);
   }
 }
 document.addEventListener('input',e=>{
   if(tab!=='site-search'||e.target.id!=='search')return;
   focusNext=false;state.text=e.target.value;state.limits={};state.focus='';state.y=0;restore=false;
   clearTimeout(timer);
   selection=[];$('#site-results').replaceChildren();
   if(!e.isComposing)timer=setTimeout(run,130);
 });
 document.addEventListener('change',e=>{
   if(e.target.id!=='site-filter')return;
   state.category=e.target.value;state.limits={};restore=false;run();
 });
 document.addEventListener('click',e=>{
   const hit=e.target.closest('[data-site-hit]');
   if(hit&&selection[+hit.dataset.siteHit])open(selection[+hit.dataset.siteHit]);
   const more=e.target.closest('[data-site-more]');
   if(more){
     const key=more.dataset.siteMore;
     state.limits[key]=(state.limits[key]||5)+15;
     const index=[...document.querySelectorAll('[data-site-hit]')].indexOf(more.previousElementSibling);
     draw();document.querySelector('[data-site-hit="'+(index+1)+'"]')?.focus();
   }
   if(e.target.closest('[data-site-retry]')){failed.clear();run();}
 });
 document.addEventListener('keydown',e=>{
   if(tab!=='site-search'||active||e.isComposing)return;
   if(e.target.id==='search'&&e.key==='Enter'){
     e.preventDefault();run();
     if(ref()&&selection.length)open(selection[0]);
     else if(selection.length)document.querySelector('[data-site-hit]')?.focus();
     else focusNext=!!pending.size||!db.catalog;
   }else if(['ArrowDown','ArrowUp'].includes(e.key)&&(e.target.id==='search'||e.target.closest('[data-site-hit]'))){
     e.preventDefault();
     const index=e.target.id==='search'?0:Number(e.target.closest('[data-site-hit]').dataset.siteHit)+(e.key==='ArrowDown'?1:-1);
     if(index<0)$('#search').focus();
     else document.querySelector('[data-site-hit="'+index+'"]')?.focus();
   }
 });
 window.addEventListener('pageshow',e=>{
   if(e.persisted&&location.hash==='#site-search'){resume();run();}
 });
 // Future catalogs opt in explicitly, after publication. No scanning of draft files.
 function register(id,names,provider){
   if(!/^[a-z][a-z-]+$/.test(id)||Object.hasOwn(labels,id)||['core','verses','surahs','pages'].includes(id))throw Error('category');
   labels[id]=names;
   registered.set(id,async()=>{
     const items=await provider();
     return items.filter(x=>visible(x)&&x.published===true&&['approved','editorial_public'].includes(x.reviewStatus)&&/^#[a-z-]+\/[\w-]+$/.test(x.href))
       .map(x=>record(id,[x.titleRu,x.titleTg],{url:x.href},x.texts,x.number));
   });
   if(tab==='site-search')render();
 }
 function stats(measure=false){
   const counts={},categories={};
   let bytes=0;
   const encoder=new TextEncoder();
   if(measure)for(const rows of sets.values())for(const row of rows){categories[row.category]=(categories[row.category]||0)+1;for(const f of row.fields)bytes+=encoder.encode(f.key+(f.alt||'')).length;}
   for(const [id,rows] of sets)counts[id]=rows.length;
   return {counts,categories,normalizedUTF8:bytes,errors:[...failed],pending:[...pending.keys()]};
 }
 return {page,run,resume,register,stats,matchesDua};
})();
