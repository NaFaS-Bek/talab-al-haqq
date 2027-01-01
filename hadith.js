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
  const norm=s=>String(s).toLowerCase().normalize('NFC').replace(/[\u064b-\u065f\u0670ـ]/gu,'').replace(/[أإآ]/g,'ا').replace(/[ٱ]/g,'ا').replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const tokens=s=>norm(s).split(' ');
  function prepare(data){
    const original=new Map(db.wisdom_hadith.items.map(x=>[x.id,x]));
    topics=Object.fromEntries(data.topics.map(t=>[t.id,[t.ru,t.tg]]));
    const visible=data.additions.map(d=>{
      const o=original.get(d.id);
      if(!o || o.hidden || o.published===false || o.reviewStatus==='hold_for_source_review')return null;
      return {...d,...o,commentRu:o.editorialExplanationRu};
    }).concat(data.items).filter(x=>x&&!x.hidden&&x.published!==false&&x.reviewStatus!=='hold_for_source_review');
    for(const x of visible){
      const ids=x.type==='hadith'?x.locator.match(/\d+[a-z]?/gi)||[]:[];
      if(x.locator==='2759a, b')ids.push('2759b');
      x.numbers=new Set(ids.flatMap(i=>[i,i.replace(/[a-z]/g,'')]));
      x.indexText=norm([x.titleRu,x.titleTg,x.meaningRu,x.meaningTg,x.arabicText,x.narratorRu,x.narratorTg,x.commentRu,x.commentTg,
        x.sourceReference,x.collection,...sources[x.collection],...traditions[x.tradition],...x.topics.flatMap(t=>topics[t]),...(x.wisdom?.searchTerms||[]),x.type==='hadith'?'хадис хадисы ҳадис ҳадисҳо':'пояснение шарҳ'].join(' '));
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
    return rows.map(x=>({id:x.id,titleRu:x.titleRu,titleTg:x.titleTg,
      number:x.type==='hadith'?x.locator:'',numbers:[...x.numbers],href:link(x),
      texts:[x.arabicText,x.meaningRu,x.meaningTg,x.narratorRu,x.narratorTg,x.commentRu,x.commentTg,
        x.locator,x.sourceReference,x.inBookReference,...sources[x.collection],...traditions[x.tradition],
        ...x.topics.flatMap(t=>topics[t]),...x.grades.flatMap(g=>[g.scholar,g.value,g.reference])]}));
  }
  function matches(q,local){
    const parts=tokens(q);
    if(!local&&/^\d+\s*:\s*\d+$/.test(q.trim()))return [];
    return rows.filter(x=>(!local||((!filters.topic||x.topics.includes(filters.topic))&&
      (!filters.collection||x.collection===filters.collection)&&(!filters.tradition||x.tradition===filters.tradition)))&&
      parts.every(p=>/^\d+[a-z]?$/.test(p)?x.numbers.has(p):x.indexText.includes(p)));
  }
  const link=x=>'#hadith/'+x.id;
  const name=x=>L(...sources[x.collection])+(x.type==='hadith'?' · '+x.locator:'');
  const note=()=>L('Современное пояснение','Шарҳи муосир');
  function cards(list){
    return '<div class="hl-grid">'+list.map(x=>{
      const words=field(x,'meaning').split(' ');
      return `<article class="hl-card"><small>${x.type==='hadith'?'':note()+' · '}${clean(name(x))}</small>
        <h3>${clean(field(x,'title'))}</h3><p>${clean(words.slice(0,17).join(' '))}${words.length>17?'…':''}</p>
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
    const list=matches(q,false);
    return list.length?'<h2>'+L('Хадисы и пояснения','Ҳадисҳо ва шарҳҳо')+' · '+list.length+'</h2>'+cards(list):'';
  }
  function results(){
    const list=matches(filters.q,true);
    return `<p role="status">${L('Материалов','Шумораи мавод')} · ${list.length}</p>`+
      (list.length?cards(list):L('Ничего не найдено. Измените запрос или сбросьте фильтры.','Чизе ёфт нашуд. Дархостро иваз кунед ё полоишҳоро тоза кунед.'));
  }
  function select(key,label,values){
    return `<label>${label}<select data-h-filter="${key}"><option value="">${L('Все','Ҳама')}</option>${Object.entries(values).map(([v,n])=>`<option value="${v}" ${filters[key]===v?'selected':''}>${L(...n)}</option>`).join('')}</select></label>`;
  }
  function page(){
    load();
    if(!rows)return wait();
    const id=location.hash.match(/^#(?:hadith\/([\w-]+)|(wisdom_[\w-]+))$/)?.slice(1).find(Boolean);
    if(id)return detail(rows.find(x=>x.id===id));
    const label=L('Название, слова или номер','Ном, калима ё рақам');
    return `<section class="hl"><h1>${L('Хадисы','Ҳадисҳо')}</h1>
      <p class="hl-hint">${L('Хадисы и пояснения · Редакционная подборка на проверке','Ҳадисҳо ва шарҳҳо · Маҷмуаи таҳририя дар ҳоли санҷиш аст')}</p>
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
    const related=rows.filter(y=>y!==x&&(x.relatedIds?.includes(y.id)||y.relatedIds?.includes(x.id)||y.topics.some(t=>x.topics.includes(t)))).sort((a,b)=>Number(!!(x.relatedIds?.includes(b.id)||b.relatedIds?.includes(x.id)))-Number(!!(x.relatedIds?.includes(a.id)||a.relatedIds?.includes(x.id)))).slice(0,3);
    return `<article class="hl hl-full">${back}<p class="hl-hint">${h?L('Хадис','Ҳадис'):note()} · ${L(...traditions[x.tradition])}</p>
      <h1>${clean(field(x,'title'))}</h1>
      <p>${L('Черновик · Независимая экспертиза не проведена','Пешнавис · Арзёбии мустақил анҷом нашудааст')}</p>
      ${h?`<h2>${L('Арабский текст','Матни арабӣ')}${x.textKind==='selected_excerpt'?' · '+L('Отрывок','Порча'):''}</h2>${arabic(x.arabicText)}`:''}
      ${block(h?L('Перевод смысла','Тарҷумаи маъно'):L('Пересказ','Бозгӯӣ'),field(x,'meaning'))}
      ${h?block(L('Передатчик','Ровӣ'),field(x,'narrator')):''}
      <h2>${L('Источник','Сарчашма')}</h2><a href="${clean(x.sourceUrl)}">${clean(name(x))} ↗</a>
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
    filters.q=e.target.value;
    $('#hl-results').innerHTML=results();
  });
  document.addEventListener('change',e=>{
    const key=e.target.dataset.hFilter;
    if(!key)return;
    filters[key]=e.target.value;
    $('#hl-results').innerHTML=results();
  });
  document.addEventListener('toggle',e=>{
    if(e.target.id==='hl-options'&&e.target.isConnected)expanded=e.target.open;
  },true);
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-h-reset]')){
      for(const k in filters)filters[k]='';
      render();$('#hl-query').focus();
    }
    if(e.target.closest('[data-h-retry]')){failed=false;load();}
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
  window.addEventListener('hashchange',e=>{
    if(location.hash==='#site-search'||studyCourseFor(location.hash))return;
    if(!visit()&&own(new URL(e.oldURL).hash)){
      if(location.hash==='#beginner'){knowledgeGroup='beginner';tab='library';render();}
      else setTab(isFutureSection(location.hash.slice(1))||location.hash==='#progress'?location.hash.slice(1):'home');
    }
  });
  return {page,own,route,visit,hits,lesson,knowledgeResults,publicSearchRows};
})();