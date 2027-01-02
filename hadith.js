const hadithLibrary = (() => {
  const sources = {
    bukhari:['Сахих аль-Бухари','Саҳеҳи Бухорӣ'],
    muslim:['Сахих Муслима','Саҳеҳи Муслим'],
    al_kafi:['Аль-Кафи','Ал-Кофӣ'],
    itreb:['The Ismaili · ITREB UK','The Ismaili · ITREB UK']
  };
  const traditions = {
    sunni:['Суннитская','Аҳли суннат'],
    imami:['Имамитская','Имомия'],
    nizari_ismaili:['Исмаилитская низаритская','Исмоилияи низорӣ']
  };
  const authors = {'Мухаммад ибн Исмаил аль-Бухари':'Муҳаммад ибни Исмоили Бухорӣ','Муслим ибн аль-Хаджжадж':'Муслим ибни Ҳаҷҷоҷ','Мухаммад Бакир аль-Маджлиси':'Муҳаммад Боқири Маҷлисӣ','Бакир аль-Бехбуди':'Боқири Беҳбудӣ'};
  const lessons = {basics_intention:['1','2449'],basics_character:['6018','2449'],basics_relationships:['6018','2449']};
  const L=(a,b)=>qLabel(a,b), field=(x,k)=>x[k+(isTajik()?'Tg':'Ru')];
  let rows, topics, loading=false, failed=false, expanded, restore;
  const filters={topic:'',collection:'',tradition:'',q:''};
  const norm=s=>String(s).toLowerCase().normalize('NFC').replace(/[\u064b-\u065f\u0670ـ]/gu,'').replace(/[أإآ]/g,'ا').replace(/[ٱ]/g,'ا').replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)%16)).replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const tokens=s=>norm(s).split(' ');
  // A future release can add a small directory without embedding its full reports.
  const editorial=x=>x?.reviewStatus==='editorial_reviewed'&&x.expertReview===null&&/^owner_editorial_release_\d{4}-\d{2}-\d{2}$/.test(x.publicationApproval||'');
  const allowed=x=>x?.published===true&&!x.hidden&&(x.reviewStatus==='approved'||editorial(x));
  const reviewLabel=()=>L('Редакционно проверено · Независимая экспертиза не проведена','Аз ҷониби таҳририя санҷида шудааст · Арзёбии мустақил анҷом нашудааст');
  const packs=new Map();
  let extraSearch,indexPromise,indexError=false,packError=false;
  async function json(path){
    const r=await fetch(path);
    if(!r.ok)throw Error('catalog');
    return r.json();
  }
  function ensureIndex(){
    if(!rows.some(x=>x.pack)||extraSearch)return Promise.resolve();
    if(!indexPromise)indexPromise=json('data/hadith-search.json').then(index=>{
      const extras=rows.filter(x=>x.pack);
      if(extras.some(x=>!Object.hasOwn(index,x.id)||!Array.isArray(index[x.id])))throw Error('index');
      for(const x of extras)x.indexText+=' '+norm(index[x.id].join(' '));
      extraSearch=index;
    }).catch(e=>{indexPromise=null;indexError=true;throw e;});
    return indexPromise;
  }
  function waiting(q){
    if(extraSearch||!rows.some(x=>x.pack)||!tokens(q).some(t=>t&&!/^\d+[a-z]?$/.test(t)))return '';
    if(indexError)return control('retry','index',L('Повторить поиск','Ҷустуҷӯи дубора'));
    if(!indexWaiting){
      indexWaiting=true;
      ensureIndex().catch(()=>{}).finally(()=>{
        indexWaiting=false;
        if(tab==='hadith'&&$('#hl-results'))$('#hl-results').innerHTML=results();
        else if($('#hadith-hits'))$('#hadith-hits').innerHTML=hits(query)||empty();
      });
    }
    return wait();
  }
  let indexWaiting=false;
  function openRow(x){
    if(!x?.pack)return detail(x);
    const cached=packs.get(x.pack);
    if(cached instanceof Map)return detail(cached.get(x.id));
    if(packError)return control('retry','pack',L('Загрузить снова','Аз нав бор кунед'));
    if(!cached){
      packs.set(x.pack,json('data/hadith-'+x.pack+'.json').then(chunk=>{
        const values=new Map(chunk.filter(allowed).map(item=>[item.id,item]));
        packs.set(x.pack,values);
        for(const [k,v] of packs)if(packs.size>3&&k!==x.pack&&v instanceof Map)packs.delete(k);
      }).catch(()=>{packs.delete(x.pack);packError=true;}).finally(()=>{
        if(tab==='hadith'&&rows.some(r=>r.pack===x.pack&&(link(r)===location.hash||'#'+r.id===location.hash)))render();
      }));
    }
    return wait();
  }
  function prepare(data){
    const original=new Map(db.wisdom_hadith.items.map(x=>[x.id,x]));
    topics=Object.fromEntries(data.topics.map(t=>[t.id,[t.ru,t.tg]]));
    const visible=data.additions.map(d=>{
      const o=original.get(d.id);
      if(!o || o.hidden || o.published===false || o.reviewStatus==='hold_for_source_review')return null;
      return {...d,...o,commentRu:o.editorialExplanationRu};
    }).concat(data.items).filter(x=>x&&!x.hidden&&x.published!==false&&x.reviewStatus!=='hold_for_source_review');
    const known=new Set(visible.flatMap(x=>[x.canonicalKey,x.id]));
    for(const x of data.directory||[]){
      if(!allowed(x)||known.has(x.id)||known.has(x.canonicalKey)||!Number.isInteger(x.pack)||x.pack<1||x.pack>data.packCount)continue;
      visible.push(x);known.add(x.id);known.add(x.canonicalKey);
    }
    for(const x of visible){
      const ids=x.collection==='al_kafi'?[norm(x.locator)]:x.type==='hadith'?x.locator.match(/\d+[a-z]?/gi)||[]:[];
      if(x.locator==='2759a, b')ids.push('2759b');
      x.numbers=new Set(ids.flatMap(i=>[i,i.replace(/[a-z]/g,'')]));
      x.indexText=norm([x.titleRu,x.titleTg,x.meaningRu,x.meaningTg,x.arabicText,x.narratorRu,x.narratorTg,x.commentRu,x.commentTg,
        x.locator,x.sourceReference,x.collection,...sources[x.collection],...traditions[x.tradition],...x.topics.flatMap(t=>topics[t]),...(x.wisdom?.searchTerms||[]),x.type==='hadith'?'хадис хадисы ҳадис ҳадисҳо':'пояснение шарҳ'].join(' '));
    }
    rows=visible;
  }
  let loadRequest;
  function load(){
    if(rows||failed||!db.catalog)return Promise.resolve();
    if(loadRequest)return loadRequest;
    loading=true;
    loadRequest=(async()=>{
      try{
        const response=await fetch('data/hadith.json');
        if(!response.ok)throw Error('catalog');
        prepare(await response.json());
      }catch{failed=true;}
      finally{loading=false;loadRequest=null;}
      if(tab==='hadith')render();
      else if($('#hadith-hits')){const box=$('#hadith-hits');box.innerHTML=hits(query)||(box.hasAttribute('data-empty')?empty():'');}
    })();
    return loadRequest;
  }
  // The searchable material is exactly the currently public reader catalog.
  // Editorial drafts are still explicitly labelled in the reader, and are not
  // the same as hidden/held records. Never read an unapproved archive.
  async function publicSearchRows(){
    if(failed)failed=false;
    await load();
    if(!rows)throw Error('hadith catalog');
    await ensureIndex();
    return rows.map(x=>({id:x.id,titleRu:x.titleRu,titleTg:x.titleTg,
      number:x.type==='hadith'?x.locator:'',numbers:[...x.numbers],href:link(x),
      texts:[x.arabicText,x.meaningRu,x.meaningTg,x.narratorRu,x.narratorTg,x.commentRu,x.commentTg,
        x.locator,x.sourceReference,x.inBookReference,...sources[x.collection],...traditions[x.tradition],
        ...x.topics.flatMap(t=>topics[t]),...(extraSearch?.[x.id]||[]),...(x.grades||[]).flatMap(g=>[g.scholar,g.value,g.reference])]}));
  }
  function matches(q,local,ignoreBook=false){
    const parts=tokens(q);
    const compound=/^\d+(?:\s*\/\s*\d+){3}$/.test(q.trim().replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)%16)));
    if(!local&&/^\d+\s*:\s*\d+$/.test(q.trim()))return [];
    return rows.filter(x=>(!local||((!filters.topic||x.topics.includes(filters.topic))&&
      (ignoreBook||!filters.collection||x.collection===filters.collection)&&(!filters.tradition||x.tradition===filters.tradition)))&&
      (compound?x.numbers.has(parts.join(" ")):parts.every(p=>/^\d+[a-z]?$/.test(p)?x.numbers.has(p):x.indexText.includes(p))));
  }
  const link=x=>'#hadith/'+x.id;
  const name=x=>L(...sources[x.collection])+(x.type==='hadith'?' · '+x.locator:'');
  const note=()=>L('Современное пояснение','Шарҳи муосир');
  function cards(list){
    return '<div class="hl-grid">'+list.map(x=>{
      const words=field(x,'meaning').split(' ');
      return `<article class="hl-card"><small>${x.type==='hadith'?'':note()+' · '}${clean(name(x))}</small>
        <h3>${clean(field(x,'title'))}</h3>${editorial(x)?'<p class="hl-review-status">'+reviewLabel()+'</p>':''}<p>${clean(words.slice(0,17).join(' '))}${words.length>17?'…':''}</p>
        <a href="${link(x)}" aria-label="${clean(L('Читать полностью','Пурра хонед')+' · '+field(x,'title'))}">${L('Читать полностью','Пурра хонед')} →</a></article>`;
    }).join('')+'</div>';
  }
  function wait(){
    return failed?`<button class="action" data-h-retry>${L('Повторить загрузку','Боз боргирӣ кунед')}</button>`:L('Загрузка…','Боргирӣ…');
  }
  function knowledgeResults(html,q){
    return html+'<div id="hadith-hits"'+(html?'':' data-empty')+'>'+(hits(q)||(html?'':empty()))+'</div>';
  }
  function hits(q){
    if(!norm(q))return '';
    if(!rows){load();return wait();}
    const w=waiting(q);if(w)return w;
    const list=matches(q,false);
    return list.length?'<h2>'+L('Хадисы и пояснения','Ҳадисҳо ва шарҳҳо')+' · '+list.length+'</h2>'+cards(list.slice(0,68))+(list.length>68?control('all','1',L('Все результаты','Ҳамаи натиҷаҳо')):''):'';
  }
  let mode='topic',pageNo=1;
  const descriptions={
    bukhari:['Подборка из сборника имама аль-Бухари. Номера передач по Sunnah.com, включая парные ссылки.','Гузида аз маҷмуаи Имом Бухорӣ. Рақамҳои ривоятҳо аз рӯйи Sunnah.com, аз ҷумла истинодҳои ҷуфт.'],
    muslim:['Подборка из сборника имама Муслима. Буква после номера различает варианты в указателе Sunnah.com.','Гузида аз маҷмуаи Имом Муслим. Ҳарфи пас аз рақам дар феҳристи Sunnah.com вариантҳои ривоятро фарқ мекунад.'],
    al_kafi:['Подборка из труда аль-Кулайни. Адрес Thaqalayn читается по порядку — том / книга / глава / хадис.','Гузида аз асари Кулайнӣ. Тартиби нишонии Thaqalayn — ҷилд / китоб / боб / ҳадис.'],
    itreb:['Современное пояснение для семей. Указаны название публикации и абзац.','Шарҳи муосир барои оилаҳо. Номи мақола ва банди он оварда шудаанд.']
  };
  const natural=new Intl.Collator('en',{numeric:true,sensitivity:'base'});
  const byLocator=(a,b)=>natural.compare(a.locator,b.locator)||natural.compare(a.id,b.id);
  const control=(key,value,label,on)=>'<button type="button" class="action" data-h-'+key+'="'+value+'"'+(on===undefined?'':' aria-pressed="'+on+'"')+'>'+label+'</button>';
  function books(list){
    const choices=Object.keys(sources).map(key=>{
      const all=rows.filter(x=>x.collection===key);
      if(!all.length)return '';
      const count=list.filter(x=>x.collection===key).length;
      return '<section class="hl-book">'+(key==='itreb'?'<strong>'+note()+'</strong>':'')+
        '<h2>'+L(...sources[key])+'</h2><small>'+L(...traditions[all[0].tradition])+' · '+L('На сайте','Дар сомона')+' '+all.length+'</small>'+
        '<p>'+L(...descriptions[key])+'</p>'+control('book',key,L('Открыть','Кушодан')+' · '+count,filters.collection===key)+'</section>';
    });
    return '<div class="hl-books">'+choices.join('')+'</div>';
  }
  function results(){
    const w=waiting(filters.q);if(w)return w;
    const grouping=mode==='books';
    const list=matches(filters.q,true,grouping);
    const header=grouping?books(list):'';
    const selected=grouping&&filters.collection?list.filter(x=>x.collection===filters.collection).sort(byLocator):list;
    const total=selected.length;
    const status='<p id="hl-count" tabindex="-1" role="status">'+L('Материалов','Шумораи мавод')+' · '+total+'</p>';
    if(grouping&&!filters.collection)return header+status+'<p>'+L('Выберите источник выше. Число на кнопке учитывает фильтры.','Манбаъро аз боло интихоб кунед. Рақами тугма ба полоишҳо вобаста аст.')+'</p>';
    if(!total)return header+status+L('Ничего не найдено. Измените запрос или сбросьте фильтры.','Чизе ёфт нашуд. Дархостро иваз кунед ё полоишҳоро тоза кунед.');
    // Preserve the small original topic view. Bound every larger release.
    const size=grouping||rows.length>68?24:68;
    const pages=Math.ceil(total/size);
    pageNo=Math.min(pages,Math.max(pageNo,1));
    const start=(pageNo-1)*size;
    const nav=pages<2?'':'<nav class="hl-pager" aria-label="'+L('Страницы','Саҳифаҳо')+'">'+
      (pageNo>1?control('page',pageNo-1,L('Назад','Қафо')):'')+
      '<label>'+L('Страница','Саҳифа')+' <input id="hl-page" type="number" min="1" max="'+pages+'" value="'+pageNo+'"> / '+pages+'</label>'+
      control('page',0,L('Перейти','Гузаред'))+
      (pageNo<pages?control('page',pageNo+1,L('Далее','Баъдӣ')):'')+'</nav>';
    return header+(grouping?'<h2>'+L(...sources[filters.collection])+'</h2>':'')+status+nav+cards(selected.slice(start,start+size));
  }
  function jump(n){
    if(n===0){
      const input=$('#hl-page');
      if(!input.reportValidity()||!input.value)return;
      n=input.valueAsNumber;
    }
    pageNo=n;
    $('#hl-results').innerHTML=results();
    $('#hl-count').focus({preventScroll:true});
    $('#hl-count').scrollIntoView({block:'center'});
  }
  function select(key,label,values){
    return `<label>${label}<select data-h-filter="${key}"><option value="">${L('Все','Ҳама')}</option>${Object.entries(values).map(([v,n])=>`<option value="${v}" ${filters[key]===v?'selected':''}>${L(...n)}</option>`).join('')}</select></label>`;
  }
  function page(){
    load();
    if(!rows)return wait();
    const id=location.hash.match(/^#(?:hadith\/([\w-]+)|(wisdom_[\w-]+))$/)?.slice(1).find(Boolean);
    if(id)return openRow(rows.find(x=>x.id===id));
    const label=L('Название, слова или номер','Ном, калима ё рақам');
    return `<section class="hl"><h1>${L('Хадисы','Ҳадисҳо')}</h1>
      <p class="hl-hint">${L('Хадисы и пояснения · Редакционная подборка на проверке','Ҳадисҳо ва шарҳҳо · Маҷмуаи таҳририя дар ҳоли санҷиш аст')}</p>
      <div class="hl-modes">${control('mode','topic',L('По темам','Аз рӯйи мавзуъҳо'),mode==='topic')}${control('mode','books',L('По сборникам','Аз рӯйи маҷмуаҳо'),mode==='books')}</div>
      <label class="search">${uiIcon('search')}<input id="hl-query" type="search" dir="auto" aria-label="${label}" placeholder="${label}" value="${clean(filters.q)}"></label>
      <details id="hl-options" ${(expanded??matchMedia('(min-width:760px)').matches)?'open':''}>
      <summary>${L('Темы и фильтры','Мавзуъҳо ва полоишҳо')}</summary><div class="hl-options">
      ${select('topic',L('Тема','Мавзуъ'),topics)}${select('collection',L('Сборник или издание','Маҷмуа ё нашрия'),sources)}
      ${select('tradition',L('Традиция','Анъана'),traditions)}</div></details>
      <button class="action" data-h-reset>${L('Сбросить всё','Ҳамаро тоза кунед')}</button>
      <div id="hl-results">${results()}</div></section>`;
  }
  function detail(x){
    const back=`<a href="#hadith">← ${L('К каталогу','Ба феҳрист')}</a>`;
    if(!x)return back+'<p>'+L('Материал недоступен.','Мавод дастрас нест.')+'</p>';
    const h=x.type==='hadith', block=(title,text)=>`<h2>${title}</h2><p>${clean(text)}</p>`;
    const grades=x.grades.map(g=>`<p><b>${g.value==='صحيح'?L('Сахих','Саҳеҳ')+' · ':''} <span lang="ar">${clean(g.value)}</span></b> — ${clean(isTajik()?authors[g.scholar]||g.scholar:g.scholar)}<br>
      ${g.basis==='collection_inclusion'?`<a href="${g.methodUrl}">${L('По включению составителем в «Сахих». Отдельная оценка иснада не приводится.','Аз рӯйи ворид кардани мураттиб ба «Саҳеҳ». Баҳои алоҳидаи санад оварда нашудааст.')}</a>`:
      `<a href="${g.sourceUrl}">${L('По указателю','Аз рӯйи феҳристи')} Thaqalayn · ${clean(isTajik()?g.reference.replace('Миръат аль-укуль','Миръот ал-уқул').replace('Сахих аль-Кафи, т.','Саҳеҳи Кофӣ, ҷ.'):g.reference)}</a>`}</p>`).join('');
    const related=rows.filter(y=>y.id!==x.id&&(x.relatedIds?.includes(y.id)||y.relatedIds?.includes(x.id)||y.topics.some(t=>x.topics.includes(t)))).sort((a,b)=>Number(!!(x.relatedIds?.includes(b.id)||b.relatedIds?.includes(x.id)))-Number(!!(x.relatedIds?.includes(a.id)||a.relatedIds?.includes(x.id)))).slice(0,3);
    return `<article class="hl hl-full">${back}<p class="hl-hint">${h?L('Хадис','Ҳадис'):note()} · ${L(...traditions[x.tradition])}</p>
      <h1>${clean(field(x,'title'))}</h1>
      <p class="hl-review-status">${editorial(x)?reviewLabel():L('Черновик · Независимая экспертиза не проведена','Пешнавис · Арзёбии мустақил анҷом нашудааст')}</p>
      ${h?`<h2>${L('Арабский текст','Матни арабӣ')}${x.textKind==='selected_excerpt'?' · '+L('Отрывок','Порча'):''}</h2>${arabic(x.arabicText)}`:''}
      ${block(h?L('Перевод смысла','Тарҷумаи маъно'):L('Пересказ','Бозгӯӣ'),field(x,'meaning'))}
      ${h?block(L('Передатчик','Ровӣ'),field(x,'narrator')):''}
      <h2>${L('Источник','Сарчашма')}</h2><a href="${clean(x.sourceUrl)}">${clean(name(x))} ↗</a>
      ${h&&x.inBookReference&&x.collection!=='al_kafi'?'<p>'+clean(x.inBookReference.replace('Book ',L('Книга ','Китоб ')).replace('Hadith ',L('хадис ','ҳадис ')))+'</p>':''}
      ${editorial(x)?`<p>${L('Учебный отрывок; перевод смысла и комментарий — редакционные. Связи с Кораном тематические и не удостоверяют хадис.','Порчаи таълимӣ; тарҷумаи маъно ва шарҳ аз таҳририя мебошанд. Пайвандҳо бо Қуръон мавзуӣ ҳастанд ва эътимоднокии ҳадисро тасдиқ намекунанд.')}</p>
      ${x.collection==='al_kafi'?`<p>${L('Аль-Кулайни, «Аль-Кафи». Цифровой источник: Stichting Thaqalayn. Изменения: выбран отрывок, подготовлена собственная передача смысла на русском и таджикском; оценки приведены по указателю, печатные страницы отдельно не сверены.','Кулайнӣ, «Ал-Кофӣ». Сарчашмаи рақамӣ: Stichting Thaqalayn. Тағйирот: порча интихоб шуда, тарҷумаи маъно ба русӣ ва тоҷикӣ таҳия шудааст; баҳоҳо аз феҳрист оварда шудаанд, саҳифаҳои чопӣ ҷудогона санҷида нашудаанд.')} <a href="${clean(x.sourceLicense)}">CC BY 4.0</a> · <a href="${clean(x.sourceTerms)}">${L('Условия','Шартҳо')}</a></p>`:`<p>${L('Цифровой источник: Sunnah.com, учебная подборка.','Сарчашмаи рақамӣ: Sunnah.com, гузидаи таълимӣ.')} <a href="${clean(x.sourceTerms)}">${L('Условия использования','Шартҳои истифода')}</a></p>`}
      ${x.sourceEdition?.url?`<p><a href="${clean(x.sourceEdition.url)}">${clean(isTajik()?x.sourceEdition.tg:x.sourceEdition.ru)} ↗</a></p>`:''}
      ${(x.additionalSources||[]).length?`<p>${L('Дополнительные источники','Сарчашмаҳои иловагӣ')}: ${(x.additionalSources||[]).map((u,i)=>`<a href="${clean(u)}">${i+1} ↗</a>`).join(' · ')}</p>`:''}`:''}
      ${h?'':' · Guidance for Parents / Preparing for Ramadan'}
      ${h?'<h2>'+L('Степень достоверности','Дараҷаи эътимоднокӣ')+'</h2>'+grades:''}
      ${block(L('Пояснение редакции','Шарҳи таҳририя'),field(x,'comment'))}
      <h2>${L('По теме в Коране','Оятҳои ҳаммавзуъ')}</h2>
      <div class="hl-links">${x.quran.ayahs.map(k=>`<a href="#quran/${k}">${k}</a>`).join('')}</div>
      <h2>${L('Читайте также','Инчунин бихонед')}</h2>
      ${related.map(y=>`<p><a href="${link(y)}">${clean(field(y,'title'))}</a></p>`).join('')}</article>`;
  }
  function lesson(id){
    return (lessons[id]||[]).map(n=>`<p><a href="#hadith/wisdom_h_bukhari_${n}">${L('Читать хадис полностью','Ҳадисро пурра хонед')} · ${L('аль-Бухари','Бухорӣ')} ${n}</a></p>`).join('');
  }
  document.addEventListener('input',e=>{
    if(e.target.id!=='hl-query')return;
    pageNo=1;filters.q=e.target.value;
    $('#hl-results').innerHTML=results();
  });
  document.addEventListener('change',e=>{
    const key=e.target.dataset.hFilter;
    if(!key)return;
    pageNo=1;filters[key]=e.target.value;
    $('#hl-results').innerHTML=results();
  });
  document.addEventListener('toggle',e=>{
    if(e.target.id==='hl-options'&&e.target.isConnected)expanded=e.target.open;
  },true);
  document.addEventListener('keydown',e=>{
    if(e.target.id==='hl-page'&&e.key==='Enter'){e.preventDefault();jump(0);}
  });
  document.addEventListener('click',e=>{
    const ctrl=e.target.closest('[data-h-mode],[data-h-page],[data-h-book]')?.dataset;
    if(e.target.closest('[data-h-all]')){
      Object.assign(filters,{topic:'',tradition:'',collection:'',q:query});mode='topic';pageNo=1;location.hash='hadith';return;
    }
    if(ctrl?.hMode){
      mode=ctrl.hMode;pageNo=1;render();
      document.querySelector('[data-h-mode="'+mode+'"]').focus();return;
    }
    if(ctrl?.hPage!==undefined){jump(+ctrl.hPage);return;}
    if(ctrl?.hBook){
      filters.collection=ctrl.hBook;
      document.querySelector('[data-h-filter="collection"]').value=filters.collection;
      jump(1);return;
    }
    if(e.target.closest('[data-h-reset]')){
      pageNo=1;for(const k in filters)filters[k]='';
      render();$('#hl-query').focus();
    }
    if(e.target.closest('[data-h-retry]')){failed=false;packError=false;indexError=false;if(rows)render();else load();}
    const a=e.target.closest('a[href^="#hadith/"]');
    if(a&&location.hash==='#hadith')restore={y:scrollY,href:a.hash};
  });
  const own=s=>/^#(?:hadith(?:\/[\w-]+)?|wisdom_[\w-]+|quran\/\d+:\d+)$/.test(s);
  function route(){
    if(tab==='hadith')return own(location.hash)&&!location.hash.startsWith('#quran/')?location.hash:'#hadith';
    if(tab==='quran'&&qSelection&&location.hash.startsWith('#quran/'))return '#quran/'+quranIndex()[qSelection.index].number+':'+qSelection.verse;
    return '';
  }
  function visit(){
    if(!own(location.hash))return false;
    while(active)close();
    closeNavMore();
    const match=location.hash.match(/^#quran\/(\d+):(\d+)$/);
    if(match){
      resetQuran();
      const index=quranIndex().findIndex(r=>r.number===Number(match[1])),verse=Number(match[2]);
      if(index>=0&&verse>0&&verse<=quranIndex()[index].meta.count)qSelection={index,verse};
      tab='quran';
    }else tab='hadith';
    query='';knowledgeGroup=null;educationTopic=null;duaGroup=null;
    render();
    const last=location.hash==='#hadith'&&restore;
    const target=last&&[...document.querySelectorAll('.hl-card a')].find(a=>a.hash===last.href);
    (target||$('#screen')).focus({preventScroll:true});
    window.scrollTo(0,target?last.y:0);
    return true;
  }
  return {page,own,route,visit,hits,lesson,knowledgeResults,publicSearchRows};
})();