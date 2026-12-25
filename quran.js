'use strict';
const studyTitle = () => isTajik() ? 'Омӯзиши Қуръон' : 'Изучение Корана';

function studyFor(x) {
  const study = surahStudies[x.id];
  if (!study || x.excerptKind !== 'full_surah' || !tajikMeaning(x)) return null;
  const number = study.first.split(':')[0];
  return x.segments?.length === study.count &&
    x.segments.every((s,i) => s.verseKey === number+':'+(i+1) && s.id === x.id+'_a'+(i+1)) ? study : null;
}

function studyPanel(x,study=studyFor(x)) {
  if (!study) return '';
  const lang = isTajik() ? 'tg' : 'ru';
  const tg = lang === 'tg';
  const note = study[lang];
  const authors = commentaryAuthors();
  const links = study.sources.map(id => `<a href="https://quran.com/${study.first}/tafsirs/${id}" target="_blank" rel="noopener noreferrer">${authors[id]} · ${study.first}</a>`).join(' · ');
  return `<details class="source-inline" data-study lang="${lang}" ${duaGroup==='study'?'open':''}>
    <summary>${studyTitle()} · ${study.first}–${study.count}</summary>
    <h3 class="subheading">${tg?'Тафсир · нақли мухтасар':'Тафсир · краткий пересказ'} · ${study.first}</h3>
    <p class="bodycopy">${clean(note.tafsir)}</p>
    <h3 class="subheading">${tg?'Заминаи нузул':'Контекст ниспослания'}</h3>
    <p class="bodycopy">${clean(note.context)}</p>
    <p class="attribution">${tg?'Сарчашмаҳо ба арабӣ':'Источники на арабском'} · ${links}</p>
    <h3 class="subheading">${tg?'Саволи таҳририя барои андеша':'Вопрос редакции для размышления'}</h3>
    <p class="bodycopy">${clean(note.lesson)}</p>
    <p class="attribution">${tg?'Тарҷумаи маъно ва шарҳҳо кори таҳририяанд. Санҷиши мустақили динӣ гузаронида нашудааст.':'Перевод смысла и пояснения подготовлены редакцией. Независимая богословская проверка не проводилась.'}</p>
  </details>`;
}


function commentaryAuthors() {
  return isTajik()
    ? {14:'Ибни Касир',15:'Табарӣ',94:'Бағавӣ',926:'Ҷалолайн',90:'Қуртубӣ'}
    : {14:'Ибн Касир',15:'Ат-Табари',94:'Аль-Багави',926:'Аль-Джалалайн',90:'Аль-Куртуби'};
}

const qLabel = (ru,tg) => isTajik() ? tg : ru;
const qTopic = key => quranTopics[key][isTajik()?1:0];
const normalizeQuery = s => s.toLowerCase().replace(/ё/g,'е').replace(/[-‑ʼ’‘']/g,'').trim();
let qSelection = null, qFilter = '', qIndex;
function resetQuran() { qSelection=null; qFilter=''; }

// Build search keys once, only on the first visit. Never transform displayed Arabic.
function qTitle(row) { return isTajik()?row.meta.title.tg:row.meta.title.ru; }
function quranIndex() {
  if (qIndex) return qIndex;
  const coreTerms=new Map();
  for(const [key,verse] of Object.entries(quranCore)){
    const n=Number(key.split(':')[0]);
    if(!coreTerms.has(n)) coreTerms.set(n,[]);
    coreTerms.get(n).push(verse.ru,verse.tg,verse.ar);
  }
  qIndex = Object.values(surahStudies).map(meta=>{
    const number=Number(meta.first.split(':')[0]);
    const terms=normalizeQuery([meta.title.ru,meta.title.tg,...meta.topics.flatMap(id=>quranTopics[id]),
      ...Object.values(meta.ru),...Object.values(meta.tg),
      ...(coreTerms.get(number)||[])].join(' '));
    return {number,meta,terms};
  }).sort((a,b)=>a.number-b.number);
  return qIndex;
}

function quranProgress(rows) {
  const count=rows.reduce((n,r)=>n+r.meta.count,0);
  const sum=field=>rows.reduce((n,r)=>n+r.meta.review[field],0);
  return `<details class="source-inline q-progress">
    <summary>${qLabel('Добавлено сур','Сураҳои иловашуда')} · ${rows.length} / 114</summary>
    <p>${qLabel('Редакционная сверка переводов по аятам','Санҷиши таҳририи тарҷумаҳо аз рӯи оятҳо')}<br>
    RU ${sum('ru')} / ${count} · TG ${sum('tg')} / ${count}</p>
    <p>${qLabel('Аяты с пересказом тафсира','Оятҳо бо нақли мухтасари тафсир')} · ${sum('tafsir')} / ${count}</p>
    <p class="attribution">${qLabel('Доли рассчитаны по добавленным аятам. Независимая экспертиза не проводилась.','Ҳисоб аз рӯи оятҳои иловашуда аст. Санҷиши мустақили коршиносон гузаронида нашудааст.')}</p>
  </details>`;
}

function renderQuran() {
  const rows=quranIndex();
  if(qSelection) return renderAyah(rows[qSelection.index],qSelection.verse);
  const input=normalizeQuery(query);
  const ref=input.match(/^(\d+)(?:\s*:\s*(\d+))?$/);
  const verse=ref?.[2]===undefined ? 1 : Number(ref[2]);
  const placeholder=qLabel('Сура, тема или 1:5','Сура, мавзӯъ ё 1:5');
  const results=rows.filter(r=>(!qFilter||r.meta.topics.includes(qFilter)) &&
    (ref ? r.number===Number(ref[1]) && verse>=1 && verse<=r.meta.count : r.terms.includes(input)));
  const options=['',...Object.keys(quranTopics)].map(key=>
    `<option value="${key}" ${key===qFilter?'selected':''}>${key?qTopic(key):qLabel('Все темы','Ҳамаи мавзӯъҳо')}</option>`).join('');
  return `<div class="q-library">${section(studyTitle())}
    ${quranProgress(rows)}
    <label class="search"><span aria-hidden="true">⌕</span><input id="search" type="search" placeholder="${placeholder}" aria-label="${placeholder}" value="${clean(query)}"></label>
    <select class="action" id="q-topic" aria-label="${qLabel('Тема','Мавзӯъ')}">${options}</select>
    <p class="lead" role="status">${qLabel('Найдено сур','Сураҳои ёфтшуда')} · ${results.length}</p>
    ${results.map(r=>groupButton(qTitle(r),
      (ref?.[2]?qLabel('Аят ','Оят ')+r.number+':'+verse+' · ':'')+r.meta.topics.map(qTopic).join(' · '),
      'data-ayah',r.number+':'+verse,r.meta.count)).join('') || `<button class="action" data-q-clear>${qLabel('Сбросить поиск и фильтры','Пок кардани ҷустуҷӯ ва полоишҳо')}</button>`}
    </div>`;
}

function rangeFor(row,v) {
  return row.meta.ranges.find(r=>r.from<=v && v<=r.to);
}

const rangeCache=new Map();
async function fetchRange(row,v) {
  const {file,from,to}=rangeFor(row,v);
  let request=rangeCache.get(file);
  if(!request) {
    request=fetch('data/quran/'+file+'.json').then(r=>{
      if(!r.ok) throw Error(file);
      return r.json();
    });
    rangeCache.set(file,request);
    if(rangeCache.size>3) rangeCache.delete(rangeCache.keys().next().value);
  }
  try {
    const data=await request;
    const verses=new Map();
    for(let i=from;i<=to;i++) {
      const key=row.number+':'+i;
      const verse=quranCore[key] || data.verses?.[key];
      const note=verse?.note || data[key];
      if(!verse?.ar || !verse.ru || !verse.tg || !note?.ru || !note.tg || !commentaryAuthors()[note.source]) throw Error(key);
      verses.set(i,{...verse,note});
    }
    return verses;
  } catch(err) {
    if(rangeCache.get(file)===request) rangeCache.delete(file);
    throw err;
  }
}

function verseHtml(number,i,verse) {
  return `<section class="verse-card">
    <div class="verse-heading">${qLabel('Аят','Оят')} ${number}:${i}</div>
    <div class="arabic verse-arabic" lang="ar" dir="rtl">${clean(verse.ar)}</div>
    <p class="verse-translation">${clean(isTajik()?verse.tg:verse.ru)}</p>
    </section>`;
}

function renderAyah(row,v) {
  const {number,meta}=row;
  const key=number+':'+v;
  const range=rangeFor(row,v);
  const verseLabel=qLabel('Аят','Оят');
  const button=(i,label)=>`<button class="action" data-ayah="${number}:${i}" ${i===v?'aria-current="true"':''}>${label}</button>`;
  const nav=i=>quranIndex()[i] ? `<button class="action" data-ayah="${quranIndex()[i].number}:1">${i<qSelection.index?'← ':''}${clean(qTitle(quranIndex()[i]))}${i>qSelection.index?' →':''}</button>` : '';
  const pageSize=10;
  const start=Math.floor((v-1)/pageSize)*pageSize+1;
  const end=Math.min(start+pageSize-1,meta.count);
  const pages=meta.count>pageSize ? `<select id="q-page" class="action" aria-label="${qLabel('Диапазон аятов','Фосилаи оятҳо')}">
    ${Array.from({length:Math.ceil(meta.count/pageSize)},(_,i)=>{
      const first=1+i*pageSize;
      return `<option value="${first}" ${first===start?'selected':''}>${first}–${Math.min(first+pageSize-1,meta.count)}</option>`;
    }).join('')}</select>` : '';
  const legacy=quranCore[meta.first];
  const full=`<details class="source-inline" data-range><summary>${meta.ranges.length===1?qLabel('Читать всю суру','Хондани тамоми сура'):qLabel('Читать по частям','Хондан ба қисмҳо')}</summary>
      <div class="q-actions">${meta.ranges.map(r=>`<button class="action" data-range-start="${r.from}" aria-pressed="${r===range}">${r.from}–${r.to}</button>`).join('')}</div>
      <div data-range-body></div></details>`;
  return `<div class="q-library">
    <button class="action" data-q-list>← ${qLabel('К списку сур','Ба рӯйхати сураҳо')}</button>
    ${section(qTitle(row))}
    <div class="q-topics" role="group" aria-label="${verseLabel}">${pages}${Array.from({length:end-start+1},(_,i)=>button(start+i,start+i)).join('')}</div>
    <p class="attribution">${qLabel('Арабский текст','Матни арабӣ')} · <a href="https://tanzil.net/" target="_blank" rel="noopener noreferrer">Tanzil Project</a> · <a href="TANZIL-LICENSE.txt">CC BY 3.0</a><br>
      ${qLabel('Редакционный перевод смысла','Тарҷумаи таҳририи маъно')}</p>
    <div data-current-ayah="${key}">${legacy?verseHtml(number,v,quranCore[key]):''}</div>
    <div class="q-actions">${v>1?button(v-1,'← '+verseLabel+' '+(v-1)):''}${v<meta.count?button(v+1,verseLabel+' '+(v+1)+' →'):''}</div>
    <section class="review-card" data-commentary="${key}" aria-live="polite">${qLabel('Загрузка пояснения…','Шарҳ бор мешавад…')}</section>
    <details class="source-inline" data-neighbors ${key==='107:4'?'open':''}><summary>${qLabel('Контекст · соседние аяты','Замина · оятҳои ҳамсоя')}</summary>
      <div data-adjacent></div></details>
    ${studyPanel(null,meta)}
    ${full}
    ${legacy && db.catalog ? `<button class="action" data-open="dua:q_surah_${number}">${qLabel('Карточка чтения и избранное','Корти қироат ва дӯстдоштаҳо')}</button>` : ''}
    <div class="q-actions">${nav(qSelection.index-1)}${nav(qSelection.index+1)}</div>
  </div>`;
}

function retryButton() {
  return `<button class="action" data-q-retry>${qLabel('Не удалось загрузить. Повторить','Бор нашуд. Такрор кардан')}</button>`;
}

async function loadCommentary() {
  const box=$('[data-commentary]');
  if(!box || !qSelection) return;
  const {index,verse:v}=qSelection;
  const row=quranIndex()[index], key=box.dataset.commentary;
  const container=box.closest('.q-library');
  const neighbors=container.querySelector('[data-neighbors]');
  const adjacent=neighbors.querySelector('[data-adjacent]');
  const full=container.querySelector('[data-range]');
  try {
    const verses=await fetchRange(row,v);
    if(!box.isConnected) return;
    const current=verses.get(v), note=current.note;
    container.querySelector('[data-current-ayah]').innerHTML=verseHtml(row.number,v,current);
    const author=commentaryAuthors()[note.source];
    box.innerHTML=`<h3 class="subheading">${qLabel('Тафсир · краткий пересказ','Тафсир · нақли мухтасар')}</h3>
      <p class="bodycopy">${clean(isTajik()?note.tg:note.ru)}</p>
      <a href="https://quran.com/${key}/tafsirs/${note.source}" target="_blank" rel="noopener noreferrer">${author} · ${key} ↗</a>
      <p class="attribution">${qLabel('Редакционный пересказ выбранного фрагмента. Независимая экспертиза не проводилась.','Нақли таҳририи порчаи интихобшуда. Санҷиши мустақили коршиносон гузаронида нашудааст.')}</p>`;
    const showRange=()=>{
      if(full.open) full.querySelector('[data-range-body]').innerHTML=Array.from(verses,([i,s])=>verseHtml(row.number,i,s)).join('');
    };
    full.ontoggle=showRange;
    showRange();
    const context=async()=>{
      if(!neighbors.open) return;
      try {
        const html=await Promise.all([v-1,v+1].filter(i=>i>0&&i<=row.meta.count).map(async i=>{
          const verse=verses.get(i) || (await fetchRange(row,i)).get(i);
          return verseHtml(row.number,i,verse);
        }));
        adjacent.innerHTML=html.join('');
      } catch { adjacent.innerHTML=retryButton(); }
    };
    neighbors.ontoggle=context;
    context();
  } catch {
    if(box.isConnected) box.innerHTML=retryButton();
  }
}


document.addEventListener('click',event=>{
  const b=event.target.closest('button');
  if(!b || tab!=='quran') return;
  const d=b.dataset;
  if('qRetry' in d) return loadCommentary();
  if(d.rangeStart) {
    qSelection.verse=Number(d.rangeStart);
    render();
    $('[data-range]').open=true;
    $('[data-range-start][aria-pressed=true]').focus();
    return;
  }
  if(d.ayah) {
    const [n,verse]=d.ayah.split(':').map(Number);
    const index=quranIndex().findIndex(r=>r.number===n);
    if(index<0 || !Number.isInteger(verse) || verse<1 || verse>quranIndex()[index].meta.count) return;
    qSelection={index,verse};
  } else if('qList' in d) qSelection=null;
  else if('qClear' in d) { resetQuran(); query=''; }
  else return;
  render();
  const focus=d.ayah?'[aria-current="true"]':'#search';
  $(focus)?.focus({preventScroll:true});
  window.scrollTo(0,0);
});


document.addEventListener('change',event=>{
  if(event.target.id==='q-page') {
    qSelection.verse=Number(event.target.value);
    render();
    $('.q-topics [aria-current="true"]').focus();
    return;
  }
  if(event.target.id!=='q-topic') return;
  qFilter=event.target.value;
  render();
  $('#q-topic').focus({preventScroll:true});
});
document.addEventListener('keydown',event=>{
  if(tab==='quran' && event.target.id==='search' && event.key==='Enter' && !event.isComposing) {
    const matches=document.querySelectorAll('#screen [data-ayah]');
    if(matches.length===1) matches[0].click();
  }
});
