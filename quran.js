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
let qSelection = null, qFilter = '', qIndex, qReturnHit;
function resetQuran() { qSelection=null; qFilter=''; qReturnHit=null; }

// Build search keys once, only on the first visit. Never transform displayed Arabic.
function qTitle(row) { return isTajik()?row.meta.title.tg:row.meta.title.ru; }
function quranIndex() {
  if (qIndex) return qIndex;
  qIndex = Object.values(surahStudies).map(meta=>{
    const number=Number(meta.first.split(':')[0]);
    const terms=normalizeQuery([meta.title.ru,meta.title.tg,...meta.topics.flatMap(id=>quranTopics[id]),
      ...Object.values(meta.ru),...Object.values(meta.tg)].join(' '));
    return {number,meta,terms};
  }).sort((a,b)=>a.number-b.number);
  return qIndex;
}

function quranResume() {
  const last=get('quran_last',null);
  if (!last || !Number.isInteger(last.number) || !Number.isInteger(last.verse)) return null;
  const row=quranIndex().find(r=>r.number===last.number);
  return row && last.verse>=1 && last.verse<=row.meta.count ? {row,verse:last.verse} : null;
}
function quranVerseRef(key) {
  if(typeof key!=='string' || !/^\d{1,3}:\d{1,3}$/.test(key))return null;
  const [number,verse]=key.split(':').map(Number);
  const row=quranIndex().find(r=>r.number===number);
  return row&&Number.isInteger(verse)&&verse>=1&&verse<=row.meta.count&&key===number+':'+verse?{row,verse}:null;
}
function quranBookmarks() {
  const saved=get('quran_bookmarks_v1',[]);
  return Array.isArray(saved)?[...new Set(saved.filter(key=>quranVerseRef(key)))]:[];
}
function quranBookmarkButton(key) {
  const marked=quranBookmarks().includes(key);
  return `<button class="action q-bookmark" data-q-bookmark="${key}" aria-pressed="${marked}">${marked?qLabel('✓ В закладках','✓ Дар хатчӯбҳо'):qLabel('＋ Добавить закладку','＋ Иловаи хатчӯб')}</button>`;
}
function readerPrefs() {
  const saved=get('quran_reader',{});
  return {mode:['study','compact','arabic'].includes(saved?.mode)?saved.mode:'study',size:['small','normal','large'].includes(saved?.size)?saved.size:'normal'};
}
function readerSettings(prefs) {
  const option=(value,label,current)=>`<option value="${value}" ${current===value?'selected':''}>${label}</option>`;
  return `<div class="q-reader-settings"><label>${qLabel('Режим чтения','Реҷаи қироат')}<select id="q-reader-mode" class="action">${option('study',qLabel('Изучение с пояснениями','Омӯзиш бо шарҳҳо'),prefs.mode)}${option('compact',qLabel('Компактное чтение','Қироати мухтасар'),prefs.mode)}${option('arabic',qLabel('Только арабский текст','Танҳо матни арабӣ'),prefs.mode)}</select></label><label>${qLabel('Размер текста','Андозаи матн')}<select id="q-reader-size" class="action">${option('small',qLabel('Меньше','Хурдтар'),prefs.size)}${option('normal',qLabel('Обычный','Муқаррарӣ'),prefs.size)}${option('large',qLabel('Больше','Калонтар'),prefs.size)}</select></label></div>`;
}

// The catalog is the single source for the tools, also when more suras are added.
const readerWideQuery = '(min-width: 1200px)';
function readerTools(row,verse,prefs) {
  const rows=quranIndex();
  const options=rows.map(r=>`<option value="${r.number}" ${r.number===row.number?'selected':''}>${r.number} · ${clean(qTitle(r).replace(/^.*?\d+\s*·\s*/,''))}</option>`).join('');
  const wide=typeof matchMedia==='function' && matchMedia(readerWideQuery).matches;
  return `<aside class="q-tools">${readingGuideButton('q-guide-desktop')}<details class="q-tools-box" data-reader-tools ${wide?'open':''}><summary><span>${qLabel('Инструменты чтения','Абзорҳои қироат')}</span><span class="q-tools-chevron" aria-hidden="true">⌄</span></summary>
    <div class="q-tools-content">
    <form id="q-jump-form" class="q-jump-form">
      <h3>${qLabel('Перейти к аяту','Гузаштан ба оят')}</h3>
      <label>${qLabel('Сура','Сура')}<select id="q-jump-surah" class="action" required>${options}</select></label>
      <label>${qLabel('Номер аята','Рақами оят')}<input id="q-jump-verse" class="action" type="number" inputmode="numeric" min="1" max="${row.meta.count}" step="1" value="${verse}" required aria-describedby="q-jump-hint"></label>
      <small id="q-jump-hint">${qLabel('Допустимые номера','Рақамҳои мувофиқ')}: 1–${row.meta.count}</small>
      <button type="submit" class="q-jump-submit">${qLabel('Открыть аят','Оятро кушодан')} →</button>
    </form>
    <div class="q-tools-divider"></div>
    <h3>${qLabel('Настройки отображения','Танзимоти намоиш')}</h3>
    ${readerSettings(prefs)}
    <div class="q-tools-divider"></div>
    <button class="action q-tools-progress" data-tab="progress">${qLabel('Мои закладки и прогресс','Хатчӯбҳо ва пешрафти ман')} →</button>
    </div></details></aside>`;
}
if(typeof matchMedia==='function') matchMedia(readerWideQuery).addEventListener('change',event=>{
  const tools=document.querySelector('[data-reader-tools]');
  if(tools) tools.open=event.matches;
});

function quranProgress(rows) {
  const count=rows.reduce((n,r)=>n+r.meta.count,0);
  const sum=field=>rows.reduce((n,r)=>n+r.meta.review[field],0);
  return `<details class="source-inline q-progress">
    <summary>${qLabel('Добавлено сур','Сураҳои иловашуда')} · ${rows.length} / 114</summary><progress max="114" value="${rows.length}" aria-label="${qLabel('Добавлено сур','Сураҳои иловашуда')}"></progress>
    <p>${qLabel('Редакционная сверка переводов по аятам','Санҷиши таҳририи тарҷумаҳо аз рӯи оятҳо')}<br>
    RU ${sum('ru')} / ${count} · TG ${sum('tg')} / ${count}</p>
    <p>${qLabel('Аяты с пересказом тафсира','Оятҳо бо нақли мухтасари тафсир')} · ${sum('tafsir')} / ${count}</p>
    <p class="attribution">${qLabel('Доли рассчитаны по добавленным аятам. Независимая экспертиза не проводилась.','Ҳисоб аз рӯи оятҳои иловашуда аст. Санҷиши мустақили коршиносон гузаронида нашудааст.')}</p>
  </details>`;
}

function renderVerseMatches(box,hits,rows,limit=15) {
  const byNumber=new Map(rows.map(row=>[row.number,row]));
  const html=hits.slice(0,limit).map(hit=>{
    const title=qTitle(byNumber.get(hit.number));
    return `<button class="item verse-hit" data-ayah="${hit.key}" data-match-lang="${hit.lang}">
      <span class="itembody"><strong>${clean(title)} · ${hit.key}</strong>
      <span class="verse-excerpt" lang="${hit.lang}" dir="${hit.lang==='ar'?'rtl':'ltr'}">${clean(hit.text)}</span></span></button>`;
  }).join('');
  box.innerHTML=`<p class="lead" role="status">${qLabel('Найдено аятов','Оятҳои ёфтшуда')} · ${hits.length}</p>${html}`;
  if(hits.length>limit){
    const more=document.createElement('button');
    more.className='action';
    more.textContent=qLabel('Показать ещё','Боз нишон додан');
    more.onclick=()=>{
      renderVerseMatches(box,hits,rows,limit+15);
      box.querySelectorAll('.verse-hit')[limit].focus();
    };
    box.append(more);
  }
  box.dataset.ready='true';
  if(box.dataset.enter) openSingleResult(box);
}

function openSingleResult(box) {
  if(box && !box.dataset.ready) { box.dataset.enter='1'; return; }
  const hits=document.querySelectorAll('#screen .verse-hit');
  const matches=hits.length?hits:document.querySelectorAll('#screen [data-ayah]');
  if(matches.length===1) matches[0].click();
}

async function searchVerses(box) {
  const input=query, rows=quranIndex();
  const allowed=new Set(rows.filter(r=>!qFilter||r.meta.topics.includes(qFilter)).map(r=>r.number));
  try {
    const index=await verseSearch.getIndex(rows);
    if(!box.isConnected) return;
    const hits=verseSearch.find(index,input,allowed,isTajik()?'tg':'ru');
    const restore=hits.findIndex(hit=>hit.key===qReturnHit);
    qReturnHit=null;
    renderVerseMatches(box,hits,rows,15*Math.max(1,Math.ceil((restore+1)/15)));
    if(restore>=0 && box.isConnected) box.querySelectorAll('.verse-hit')[restore].focus();
  } catch {
    if(!box.isConnected) return;
    box.innerHTML=`<button class="action">${qLabel('Не удалось загрузить поиск по аятам. Повторить','Ҷустуҷӯи оятҳо бор нашуд. Такрор кардан')}</button>`;
    box.firstElementChild.onclick=()=>searchVerses(box);
  }
}


function renderQuran() {
  const rows=quranIndex();
  if(qSelection) return renderAyah(rows[qSelection.index],qSelection.verse);
  const input=normalizeQuery(query);
  const ref=input.match(/^(\d+)(?:\s*:\s*(\d+))?$/);
  const verse=ref?.[2]===undefined ? 1 : Number(ref[2]);
  const placeholder=qLabel('Слово, фраза или 1:5','Калима, ибора ё 1:5');
  const fullText=query.trim() && !ref && verseSearch.normalize(query);
  const results=rows.filter(r=>(!qFilter||r.meta.topics.includes(qFilter)) &&
    (ref ? r.number===Number(ref[1]) && verse>=1 && verse<=r.meta.count : r.terms.includes(input)));
  const options=['',...Object.keys(quranTopics)].map(key=>
    `<option value="${key}" ${key===qFilter?'selected':''}>${key?qTopic(key):qLabel('Все темы','Ҳамаи мавзӯъҳо')}</option>`).join('');
  return `<div class="q-library q-catalog"><div class="q-page-intro"><span class="hero-kicker">${qLabel('Библиотека Корана','Китобхонаи Қуръон')}</span>${section(studyTitle())}<p>${qLabel('Найдите суру или аят, прочитайте оригинал и изучите смысл с указанием источников.','Сура ё оятро ёфта, матни аслӣ ва маънои онро бо сарчашмаҳо омӯзед.')}</p></div>
    ${quranProgress(rows)}
    <label class="search"><span aria-hidden="true">⌕</span><input id="search" type="search" dir="auto" placeholder="${placeholder}" aria-label="${placeholder}" value="${clean(query)}"></label>
    <p class="attribution">${qLabel('Ищите по арабскому тексту, русскому или таджикскому переводу.','Аз матни арабӣ, тарҷумаи русӣ ё тоҷикӣ ҷустуҷӯ кунед.')}</p>
    <select class="action" id="q-topic" aria-label="${qLabel('Тема','Мавзӯъ')}">${options}</select>
    ${fullText?`<div data-verse-results><p class="lead" role="status">${qLabel('Поиск по аятам…','Ҷустуҷӯи оятҳо…')}</p></div>`:''}
    <p class="lead" role="status">${qLabel('Найдено сур','Сураҳои ёфтшуда')} · ${results.length}</p>
    ${results.map(r=>groupButton(qTitle(r),
      (ref?.[2]?qLabel('Аят ','Оят ')+r.number+':'+verse+' · ':'')+r.meta.topics.map(qTopic).join(' · '),
      'data-ayah',r.number+':'+verse,r.meta.count)).join('') || `<button class="action" data-q-clear>${qLabel('Сбросить поиск и фильтры','Пок кардани ҷустуҷӯ ва полоишҳо')}</button>`}
    </div>`;
}

function rangeFor(row,v) {
  return row.meta.ranges.find(r=>r.from<=v && v<=r.to);
}

// Keep the original reading ranges unless a study packs several pages per file.
function readingRanges(meta) {
  const size=meta.readingPageSize;
  if(!Number.isInteger(size) || size<1) return meta.ranges;
  return meta.ranges.flatMap(({from,to})=>Array.from(
    {length:Math.ceil((to-from+1)/size)},(_,i)=>({
      from:from+i*size,to:Math.min(to,from+(i+1)*size-1)
    })));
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

// Hand-edited Hafs readings, joined inside each ayah, full stop at its end.
// No fallback to dua cards or automatic conversion between languages.
const fatihaReading = {
  ru: [
    'Бисмиллаахи-р-рах̣маани-р-рах̣иим',
    'Ал-х̣амду лиллаахи рабби-л-‘ааламиин',
    'Ар-рах̣маани-р-рах̣иим',
    'Маалики йауми-д-диин',
    'ʼИййаака на‘буду уа-ʼиййаака наста‘иин',
    'Ихдина-с̣-с̣ыраат̣а-л-мустак̣ыым',
    'С̣ыраат̣а-л-лаз̱иина ʼан‘амта ‘алайхим г̣айри-л-маг̣д̣ууби ‘алайхим уа-ла-д̣-д̣аа⁶ллиин'
  ],
  tg: [
    'Бисмиллоҳи-р-раҳ̣мони-р-раҳ̣иим',
    'Ал-ҳ̣амду лиллоҳи рабби-л-‘оламиин',
    'Ар-раҳ̣мони-р-раҳ̣иим',
    'Молики йавми-д-диин',
    'ʼИййока на‘буду ва-ʼиййока наста‘иин',
    'Иҳдина-с̣-с̣ирот̣а-л-мустақиим',
    'С̣ирот̣а-л-лаз̱иина ʼан‘амта ‘алайҳим ғайри-л-мағд̣ууби ‘алайҳим ва-ла-д̣-д̣о⁶ллиин'
  ]
};
let showFatihaReading=true;

// Preserve the editorial sentences; present one idea per list row.
function readingTipGroup(title, text) {
  const sentences=text.split(/(?<=\.)\s+(?=[А-ЯЁҒҚҲҶӢӮ])/u).map(s=>s.trim()).filter(Boolean);
  return `<section class="q-sign-group"><h4>${clean(title)}</h4><ul class="q-sign-tip-list">${sentences.map(t=>`<li>${clean(t)}</li>`).join('')}</ul></section>`;
}
function readingTipGroups(tips, fatiha=false) {
  const headings=fatiha?[
    qLabel('Звуки и буквы','Садоҳо ва ҳарфҳо'),
    qLabel('Тяжёлые звуки и долгота','Садоҳои ғафс ва дарозӣ'),
    qLabel('Удвоение и соединение','Дучандӣ ва пайвастшавӣ')
  ]:[
    qLabel('Звуки и буквы','Садоҳо ва ҳарфҳо'),
    qLabel('Долгота и гласные','Дарозӣ ва садонокҳо'),
    qLabel('Удвоение, гунна и дефисы','Дучандӣ, ғунна ва дефисҳо')
  ];
  return `<div class="q-sign-groups">${tips.map((t,i)=>readingTipGroup(headings[i],t)).join('')}</div>`;
}

function fatihaGuide() {
  const tips=isTajik() ? [
    'Аломати ‘ барои айн ва ʼ барои ҳамза аст. Ҳавои ҳ озодтар мебарояд, ҳ̣ аз миёнаи ҳалқ аст. Ғ ва қ чун дар ғайр ва қалам, в бо лабҳои гирд, бе расидани дандон ба лаб. З̱ бо нӯги забон миёни дандонҳо садо медиҳад.',
    'С̣, т̣ ва д̣ ғафсанд. Барои д̣ канори забон ба дандонҳои курсии боло мерасад. Дар ин сабти тоҷикӣ о ба алифи дарози арабӣ (ā) ишора мекунад, аммо набояд онро ҳамчун о-и гирдлаб хонед. Ии ва уу низ як садои дарозанд. Л дар номи Аллоҳ пас аз и борик аст.',
    'Ду ҳамсадои яксонро ҳатто бо дефис якҷо нигоҳ доред. Дефис ҷойи ист нест. Дар 1:6 садои а дар «иҳдина» ва дар 1:7 дар «ла» ҳангоми пайваст кӯтоҳ аст.'
  ] : [
    'Знак ‘ передаёт айн, ʼ — хамзу. Х — лёгкий выдох, х̣ — звук из середины глотки. К̣ произносится глубже к, г̣ — с трением в горле. З̱ — звонкий межзубный звук. В «уа» и «йау» у краткое, не образует слога.',
    'С̣, т̣ и д̣ — эмфатические согласные. Для д̣ край языка касается верхних коренных зубов. Аа, ии, ыы и уу — один долгий гласный. Ы возле тяжёлых с̣ и к̣ приближённо передаёт более заднее звучание арабского и; это не отдельный арабский звук ы. Аа передаёт долгий а, в том числе более задний звук после тяжёлого согласного, а не чистое круглое о. Л в имени Аллаха после и произносится тонко.',
    'Две одинаковые согласные, даже через дефис, удерживайте слитно. Дефис не означает паузу. В 1:6 конечное а в «ихдина» и в 1:7 а в «ла» при соединении краткие.'
  ];
  return `<div class="q-fatiha-hint">
    <p class="attribution">${qLabel('Хафс от Асима · приближённая запись с остановкой в конце аята. Она не заменяет арабский текст, слушание и занятия с преподавателем. Независимая экспертная и слуховая проверка ещё не проведена.','Ҳафс аз Осим · сабти тахминӣ бо ист дар охири оят. Он ҷойи матни арабӣ, шунидан ва омӯзиш бо устодро намегирад. Санҷиши мустақили коршиносон ва санҷиш аз рӯйи шунидани қироат ҳанӯз гузаронида нашудааст.')}</p>
    <details class="source-inline"><summary>${qLabel('Как читать обозначения','Тарзи хондани аломатҳо')}</summary>
      ${readingTipGroups(tips,true)}
      <div class="q-sign-groups">${readingTipGroup(qLabel('Особенности этой суры','Хусусиятҳои ин сура'),qLabel('Обычная долгота — 2 счёта. В 1:7 аа⁶ тянется 6 счётов перед двойным л. Во всех семи окончаниях при полной остановке тяните ии (в 1:6 — ыы) на 2, 4 или 6 счётов. После последней согласной гласной нет.','О, ии ва уу дарозии одӣ — 2 ҳаракат аст. Дар 1:7 о⁶ пеш аз л-и дучанд 6 ҳаракат аст. Дар охири ҳар ҳафт оят ҳангоми исти пурра ии-ро 2, 4 ё 6 ҳаракат кашед. Пас аз ҳамсадои охир садонок нест.'))}</div>
    <h4 class="q-sign-heading">${qLabel('Источники','Манбаъҳо')}</h4>
    <p class="attribution">${isTajik()?'Намунаҳои қоидаи навишти тоҷикӣ (на тасдиқи мустақили ин сабт): <a href="https://shuroiulamo.tj/tj/faq/ids/1066" target="_blank" rel="noopener noreferrer">Маркази исломии Тоҷикистон</a> · <a href="https://quran.tj/surah/1" target="_blank" rel="noopener noreferrer">Quran.tj</a> · <a href="https://islamvoice.net/storage/contents/9067/tg_Education_prayer.pdf#page=8" target="_blank" rel="noopener noreferrer">Омӯзиши намоз</a>':'Пример русской передачи задних гласных, не экспертиза нашей записи: <a href="https://muslim.kz/ru/namaz/man/15" target="_blank" rel="noopener noreferrer">muslim.kz</a>'}</p>
    </details></div>`;
}

// Reviewed editorial pronunciation packs are separate assets and loaded only in the reader.
// Do not derive missing Cyrillic from legacy dua cards, Arabic, or the other language.
const shortReadingFiles = {2:'2',3:'3',4:'4',5:'5',6:'6',7:'7',8:'8',9:'9',10:'10',11:'11',12:'12',13:'13',14:'14',15:'15',16:'16',17:'17',18:'18',19:'19',20:'20',21:'21',22:'22',23:'23',24:'24',25:'25',26:'26',27:'27',28:'28',29:'29',30:'30',31:'31',32:'32',33:'33',34:'34',35:'35',36:'36',37:'37',38:'38',39:'39',40:'40',41:'41',42:'42',43:'43',44:'44',45:'45',46:'46',47:'47',48:'48',49:'49',50:'50',51:'51',52:'52',53:'53',54:'54',55:'55',56:'56',57:'57',58:'58',59:'59',60:'60',61:'61',62:'62',63:'63',64:'64',65:'65',66:'66',67:'67',68:'68',69:'69',70:'70',71:'71',72:'72',73:'73',74:'74',75:'75',76:'76',77:'77',78:'78',79:'79',80:'80',81:'81',82:'82',83:'83',84:'84',85:'85',86:'86',87:'87',88:'88',89:'89',90:'90',91:'91',92:'92',93:'93',94:'94-95',95:'94-95',96:'96',97:'97-98',98:'97-98',99:'99-100',100:'99-100',101:'101-102',102:'101-102',103:'103-105',104:'103-105',105:'103-105',106:'106-108',107:'106-108',108:'106-108',109:'109-111',110:'109-111',111:'109-111',112:'112-114',113:'112-114',114:'112-114'};
const shortReadingCounts = {2:286,3:200,4:176,5:120,6:165,7:206,8:75,9:129,10:109,11:123,12:111,13:43,14:52,15:99,16:128,17:111,18:110,19:98,20:135,21:112,22:78,23:118,24:64,25:77,26:227,27:93,28:88,29:69,30:60,31:34,32:30,33:73,34:54,35:45,36:83,37:182,38:88,39:75,40:85,41:54,42:53,43:89,44:59,45:37,46:35,47:38,48:29,49:18,50:45,51:60,52:49,53:62,54:55,55:78,56:96,57:29,58:22,59:24,60:13,61:14,62:11,63:11,64:18,65:12,66:12,67:30,68:52,69:52,70:44,71:28,72:28,73:20,74:56,75:40,76:31,77:50,78:40,79:46,80:42,81:29,82:19,83:36,84:25,85:22,86:17,87:19,88:26,89:30,90:20,91:15,92:21,93:11,94:8,95:8,96:19,97:5,98:8,99:8,100:11,101:11,102:8,103:3,104:9,105:5,106:4,107:7,108:3,109:6,110:3,111:5,112:4,113:5,114:6};
const shortReadingCache = new Map(), shortReadingRequests = new Map();
const hasCyrillicReading = number => number===1 || Object.hasOwn(shortReadingFiles,number);
function getShortReading(number,i) {
  return shortReadingCache.get(shortReadingFiles[number])?.get(number+':'+i);
}
function loadShortReading(number) {
  const name=shortReadingFiles[number];
  if(!name) return Promise.resolve(null);
  if(shortReadingCache.has(name)) return Promise.resolve(shortReadingCache.get(name));
  if(!shortReadingRequests.has(name)) {
    const request=fetch('data/pronunciation/'+name+'.json').then(r=>{
      if(!r.ok) throw Error(name);
      return r.json();
    }).then(rows=>{
      const expected=Object.entries(shortReadingFiles).filter(([,file])=>file===name)
        .flatMap(([s])=>Array.from({length:shortReadingCounts[s]},(_,i)=>s+':'+(i+1)));
      if(!Array.isArray(rows)||rows.length!==expected.length) throw Error(name);
      const map=new Map();
      for(const row of rows) {
        const key=row.surah+':'+row.ayah;
        if(!expected.includes(key)||map.has(key)||typeof row.ru!=='string'||!row.ru.trim()||
           typeof row.tg!=='string'||!row.tg.trim()) throw Error(key);
        map.set(key,row);
      }
      shortReadingCache.set(name,map);
      return map;
    }).finally(()=>shortReadingRequests.delete(name));
    shortReadingRequests.set(name,request);
  }
  return shortReadingRequests.get(name);
}
// Reader-only asset: keep the large editorial guide off the initial home path.
let readingGuideRequest;
function ensureReadingGuide() {
  if(typeof renderSurahReadingGuide==='function' && typeof commonReadingGuide==='function') return Promise.resolve();
  if(!readingGuideRequest) readingGuideRequest=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='quran-reading-guide.js';
    script.onload=()=>typeof renderSurahReadingGuide==='function'&&typeof commonReadingGuide==='function'?resolve():reject(Error('guide'));
    script.onerror=()=>{script.remove();reject(Error('guide'));};
    document.head.append(script);
  }).catch(err=>{readingGuideRequest=null;throw err;});
  return readingGuideRequest;
}
function readingWarning(){
  return qLabel('Хафс от Асима · приближённая редакционная запись. Не заменяет арабский текст, слушание и занятия с преподавателем. Независимая экспертная и слуховая проверка ещё не проведена.','Ҳафс аз Осим · сабти тахминии таҳрирӣ. Ҷойи матни арабӣ, шунидан ва омӯзиш бо устодро намегирад. Санҷиши мустақили коршиносон ва санҷиш аз рӯйи шунидани қироат ҳанӯз гузаронида нашудааст.');
}
function shortReadingGuide(number){
  const guidance=typeof renderSurahReadingGuide==='function'?renderSurahReadingGuide(number):
    `<div class="q-fatiha-hint" data-reading-guide-placeholder><p class="attribution">${readingWarning()}</p>
      <p class="attribution" data-guide-load-status role="status">${qLabel('Пояснения загружаются…','Шарҳҳо бор мешаванд…')}</p></div>`;
  // The pronunciation status must survive replacement of the lazy guide.
  return guidance+`<p class="attribution q-fatiha-hint" data-short-reading-status role="status">${qLabel('Загрузка произношения…','Талаффуз бор мешавад…')}</p>`;
}
async function refreshSurahGuide(container,number,v){
  const placeholder=container.querySelector('[data-reading-guide-placeholder]');
  if(!placeholder)return;
  try {
    await ensureReadingGuide();
    if(!container.isConnected||!placeholder.isConnected)return;
    placeholder.outerHTML=renderSurahReadingGuide(number);
    populateShortReadingSources(container,number,v);
  } catch {
    if(!placeholder.isConnected)return;
    placeholder.querySelector('[data-guide-load-status]').innerHTML=`<button type="button" class="action" data-guide-retry>${qLabel('Пояснения не загрузились. Повторить','Шарҳҳо бор нашуданд. Такрор кардан')}</button>`;
  }
}
function readingGuideButton(extra=''){
  return `<button type="button" class="action q-guide-open ${extra}" data-guide-open aria-haspopup="dialog">${qLabel('Как читать','Тарзи хондан')}</button>`;
}
async function openReadingGuide(button){
  const current=button.closest('.q-reader');
  if(!current)return;
  let dialog=current.querySelector('.q-guide-dialog');
  if(!dialog){
    current.insertAdjacentHTML('beforeend',`<dialog class="q-guide-dialog" aria-labelledby="q-guide-title"><header class="q-guide-header"><h2 id="q-guide-title">${qLabel('Как читать','Тарзи хондан')}</h2><button class="action" type="button" data-guide-close>${qLabel('Закрыть','Пӯшидан')}</button></header><div class="q-guide-body" data-guide-content aria-live="polite"></div></dialog>`);
    dialog=current.querySelector('.q-guide-dialog');
  }
  const position={x:window.scrollX,y:window.scrollY};
  const content=dialog.querySelector('[data-guide-content]');
  const closer=dialog.querySelector('[data-guide-close]');
  const previousOverflow=document.body.style.overflow;
  dialog.addEventListener('close',()=>{
    document.body.style.overflow=previousOverflow;
    if(button.isConnected){button.focus({preventScroll:true});window.scrollTo(position.x,position.y);}
    dialog.remove();
  },{once:true});
  dialog.showModal();
  document.body.style.overflow='hidden';
  closer.focus({preventScroll:true});
  content.innerHTML=`<p class="attribution">${readingWarning()}</p><p role="status">${qLabel('Загрузка памятки…','Бор шудани ёддошт…')}</p>`;
  try{
    await ensureReadingGuide();
    if(dialog.isConnected&&dialog.open)content.innerHTML=commonReadingGuide();
  }catch{
    if(dialog.isConnected&&dialog.open)content.innerHTML=`<p class="attribution">${readingWarning()}</p><p role="alert">${qLabel('Памятка не загрузилась. Закройте окно и откройте снова.','Ёддошт бор нашуд. Равзанаро пӯшед ва боз кушоед.')}</p>`;
  }
}
function populateShortReadingSources(container,number,v){
  const row=getShortReading(number,v);
  const sources=container.querySelector('[data-short-reading-sources]');
  if(row&&sources) {
    // Fixed URL construction for this known ayah; no arbitrary URLs from pack.
    const doc='https://quran.com/'+number+'/'+v;
    const corpus='https://corpus.quran.com/wordbyword.jsp?chapter='+number+'&verse='+v;
    sources.innerHTML=`${qLabel('Основания для сверки аята','Асосҳо барои санҷиши оят')}: <a href="${clean(doc)}" target="_blank" rel="noopener noreferrer">Quran.com</a> · <a href="${clean(corpus)}" target="_blank" rel="noopener noreferrer">Quranic Arabic Corpus</a>`;
  }
}
function refreshShortReading(container,number,v) {
  const status=container.querySelector('[data-short-reading-status]');
  if(!status) return;
  status.hidden=false;
  status.textContent=qLabel('Загрузка произношения…','Талаффуз бор мешавад…');
  loadShortReading(number).then(()=>{
    if(!container.isConnected) return;
    for(const card of container.querySelectorAll('[data-reading-ayah]')) {
      const match=card.dataset.readingAyah.split(':').map(Number);
      if(match[0]!==number || card.querySelector('.q-fatiha-hint')) continue;
      card.querySelector('.verse-translation')?.insertAdjacentHTML('beforebegin',fatihaLine(number,match[1]));
    }
    populateShortReadingSources(container,number,v);
    status.textContent='';
    status.hidden=true;
  }).catch(()=>{
    if(!container.isConnected) return;
    status.hidden=false;
    status.innerHTML=`<button class="action" data-short-reading-retry>${qLabel('Не удалось загрузить произношение. Повторить','Талаффуз бор нашуд. Такрор кардан')}</button>`;
  });
}

function fatihaLine(number,i) {
  const lang=isTajik()?'tg':'ru';
  const line=number===1?fatihaReading[lang][i-1]:getShortReading(number,i)?.[lang];
  const note=number===2&&i===2?qLabel("Парные ۛ после رَيْبَ и فِيهِ: можно связать оба места или остановиться на одном, но не на обоих. На رَيْبَ при паузе калькаля на б.","Аломатҳои ҷуфти ۛ пас аз رَيْبَ ва فِيهِ: ҳар дуро пайвастан ё дар яке ист кардан мумкин аст, на дар ҳар ду. Ҳангоми ист бар رَيْبَ дар б қалқала аст."):number===2&&i===26?qLabel("У ۘ на مَثَلًا остановиться с долгим а, завершив танвин; далее начать يُضِلُّ отдельно.","Дар ۘ бар مَثَلًا исти лозим бо садоноки дароз, бе н-и танвин; сипас аз يُضِلُّ ҷудогона оғоз кунед."):number===2&&i===118?qLabel("Необходимая остановка ۘ после قَوْلِهِمْ; далее начать تَشَـٰبَهَتْ отдельно.","Исти лозим ۘ пас аз قَوْلِهِمْ; сипас аз تَشَـٰبَهَتْ ҷудогона оғоз кунед."):number===2&&i===195?qLabel("Парные ۛ после ٱلتَّهْلُكَةِ и وَأَحْسِنُوٓا۟: не делать обе паузы. При первой остановке конечный ه, при второй у на два счёта.","Аломатҳои ҷуфти ۛ пас аз ٱلتَّهْلُكَةِ ва وَأَحْسِنُوٓا۟: дар ҳар ду ҷой ист накунед. Дар исти аввал ه-и охир, дар дуюм у ду ҳаракат аст."):number===2&&i===212?qLabel("Необходимая остановка ۘ после ءَامَنُوا۟ на долгом у; затем начать وَٱلَّذِينَ отдельно.","Исти лозим ۘ пас аз ءَامَنُوا۟ бар у-и дароз; сипас аз وَٱلَّذِينَ ҷудогона оғоз кунед."):number===2&&i===245?qLabel("Малый син в وَيَبْصُۜطُ указывает обычный с на выбранном пути аш-Шатыбийи, это не сакт.","Сини хурд дар وَيَبْصُۜطُ ба с-и одӣ тибқи тариқи аш-Шотибия ишора мекунад, ин сакт нест."):number===2&&i===253?qLabel("Необходимая остановка ۘ после بَعْضٍ: убрать танвин, следующий مِّنْهُم отдельно с одного м.","Исти лозим ۘ пас аз بَعْضٍ: н-и танвин бардошта мешавад, м-и аввали مِّنْهُم ҷудогона якто хонда мешавад."):number===2&&i===255?qLabel("При паузе на نَوْمٌ снять танвин, далее لَّهُۥ с одного л. На بِإِذْنِهِۦ при паузе снять сылу. После ٱلْأَرْضِ у ۗ предпочтительна остановка.","Ҳангоми ист бар نَوْمٌ н-и танвин бардошта мешавад, сипас لَّهُۥ бо як л хонда мешавад. Ҳангоми ист бар بِإِذْنِهِۦ сила бардошта мешавад. Пас аз ٱلْأَرْضِ назди ۗ ист бартарӣ дорад."):number===2&&i===259?qLabel("В يَتَسَنَّهْ конечный ه без гласной при связи и остановке.","Дар يَتَسَنَّهْ ه-и охир ҳам ҳангоми пайвастан ва ҳам ҳангоми ист бе садонок аст."):number===2&&i===282?qLabel("Не требуется читать на одном выдохе. Возможные паузы: فَٱكْتُبُوهُۚ, شَيْـًٔاۚ, второе بِٱلْعَدْلِۚ, ٱلْأُخْرَىٰۚ, أَجَلِهِۦۚ, شَهِيدٌۚ. Предпочтительные остановки после تَكْتُبُوهَاۗ, بِكُمْۗ и последнего ٱللَّهُۗ. При паузах конечные краткие гласные и танвин снимаются по правилам; в يُضَآرَّ шесть счётов до удвоенного р.","Бо як нафас хондан шарт нест. Истҳои мумкин: فَٱكْتُبُوهُۚ, شَيْـًٔاۚ, بِٱلْعَدْلِۚ-и дуюм, ٱلْأُخْرَىٰۚ, أَجَلِهِۦۚ, شَهِيدٌۚ. Истҳои бартаридошта пас аз تَكْتُبُوهَاۗ, بِكُمْۗ ва ٱللَّهُۗ-и охир. Ҳангоми ист садонокҳои кӯтоҳи охир ва танвин тибқи қоидаҳо бардошта мешаванд; дар يُضَآرَّ пеш аз р-и мушаддад шаш ҳаракат аст."):number===3&&i===7?qLabel("У ۗ после تَأْوِيلِهِۦ, ٱللَّهُ и رَبِّنَا предпочтительны паузы. Это ориентиры чтения конкретного издания, не толкование аята.","Назди ۗ пас аз تَأْوِيلِهِۦ, ٱللَّهُ ва رَبِّنَا ист бартарӣ дорад. Ин нишондоди хондани нашри интихобшуда аст, на тафсири оят."):number===3&&i===181?qLabel("У ۘ после أَغْنِيَآءُ остановиться на хамзе без у; перед ней четыре счёта. Далее начать سَنَكْتُبُ.","Назди ۘ пас аз أَغْنِيَآءُ бар ҳамза бе у ист кунед; пеш аз он чор ҳаракат. Сипас аз سَنَكْتُبُ оғоз кунед."):number===4&&i===11?qLabel("Предпочтительные остановки ۗ после دَيْنٍ и ٱللَّهِ; возобновить с ءَابَآؤُكُمْ и إِنَّ соответственно.","Истҳои бартаридошта ۗ пас аз دَيْنٍ ва ٱللَّهِ; мувофиқан аз ءَابَآؤُكُمْ ва إِنَّ идома диҳед."):number===4&&i===12?qLabel("В مُضَآرٍّ шесть счётов перед удвоенным р. При паузе убрать танвин, удержать удвоение.","Дар مُضَآرٍّ пеш аз р-и мушаддад шаш ҳаракат аст. Ҳангоми ист н-и танвин бардошта мешавад, ташдид мемонад."):number===4&&i===43?qLabel("Внутренние паузы после تَغْتَسِلُوا۟ۚ и وَأَيْدِيكُمْۗ; это ориентиры чтения, не правовое заключение.","Истҳои дохилӣ пас аз تَغْتَسِلُوا۟ۚ ва وَأَيْدِيكُمْۗ; ин нишондоди хондан аст, на хулосаи фиқҳӣ."):number===4&&i===102?qLabel("У ۗ после وَأَسْلِحَتَهُمْ и حِذْرَكُمْ предпочтительны остановки, далее начать وَدَّ и إِنَّ.","Назди ۗ пас аз وَأَسْلِحَتَهُمْ ва حِذْرَكُمْ ист бартарӣ дорад, сипас аз وَدَّ ва إِنَّ оғоз кунед."):number===4&&i===118?qLabel("Необходимая остановка ۘ после ٱللَّهُ, Конечный ه без у, затем начать وَقَالَ.","Исти лозим ۘ пас аз ٱللَّهُ, ه-и охир бе у, сипас аз وَقَالَ оғоз кунед."):number===4&&i===171?qLabel("При связи ثَلَـٰثَةٌ ٱنتَهُوا۟ после н танвина краткое и. При паузе на ثَلَـٰثَةٌ оставить конечный ه. У ۘ на وَلَدٌ необходимая остановка с калькаля на д, затем لَّهُۥ с одного л.","Ҳангоми пайвастани ثَلَـٰثَةٌ ٱنتَهُوا۟ пас аз н-и танвин и-и кӯтоҳ аст. Ҳангоми ист бар ثَلَـٰثَةٌ ه-и охир мемонад. Назди ۘ бар وَلَدٌ исти лозим бо қалқала дар д аст, сипас لَّهُۥ бо як л."):number===4&&i===176?qLabel("После ٱلْأُنثَيَيْنِ и تَضِلُّوا۟ у ۗ предпочтительны паузы.","Пас аз ٱلْأُنثَيَيْنِ ва تَضِلُّوا۟ назди ۗ ист бартарӣ дорад."):number===5&&i===2?qLabel("Необходимая остановка ۘ после تَعْتَدُوا۟, далее начать отдельно.","Исти лозим ۘ пас аз تَعْتَدُوا۟, сипас ҷудогона оғоз кунед."):number===5&&i===3?qLabel("Паузы возможны после بِٱلْأَزْلَـٰمِ, وَٱخْشَوْنِ и دِينًا; после فِسْقٌ предпочтительна остановка с калькаля на ق. При связи после н танвина краткое и.","Пас аз بِٱلْأَزْلَـٰمِ, وَٱخْشَوْنِ ва دِينًا ист мумкин аст; пас аз فِسْقٌ исти бо қалқала дар ق бартарӣ дорад. Ҳангоми пайвастан пас аз н-и танвин и-и кӯтоҳ аст."):number===5&&i===6?qLabel("В وَأَرْجُلَكُمْ у Хафса фатха на ل. Это огласовка выбранного чтения, не правовой вывод. Внутренние паузы после ٱلْكَعْبَيْنِ, فَٱطَّهَّرُوا۟ и مِّنْهُ.","Дар وَأَرْجُلَكُمْ тибқи Ҳафс фатҳа дар ل аст. Ин ҳаракатгузории қироати интихобшуда аст, на хулосаи фиқҳӣ. Истҳои дохилӣ пас аз ٱلْكَعْبَيْنِ, فَٱطَّهَّرُوا۟ ва مِّنْهُ."):number===5&&i===26?qLabel("У парных ۛ после عَلَيْهِمْ и سَنَةً можно остановиться на одном месте, но не на обоих.","Дар аломатҳои ҷуфти ۛ пас аз عَلَيْهِمْ ва سَنَةً дар як ҷой ист мумкин аст, на дар ҳар ду."):number===5&&i===27?qLabel("В ٱبْنَىْ ءَادَمَ мягкое сочетание ай перед хамзой другого слова. Дополнительная долгота не выбрана; автоматическая метка расходится. Нужна слуховая сверка.","Дар ٱبْنَىْ ءَادَمَ пеш аз ҳамзаи калимаи дигар ай-и нарм аст. Мадди иловагӣ интихоб нашудааст; аломатгузории худкор фарқ дорад. Санҷиш аз рӯйи шунидан лозим аст."):number===5&&i===41?qLabel("У парных ۛ после قُلُوبُهُمْ и هَادُوا۟ не останавливаться на обоих местах.","Дар аломатҳои ҷуфти ۛ пас аз قُلُوبُهُمْ ва هَادُوا۟ дар ҳар ду ҷой ист накунед."):number===5&&i===51?qLabel("Необходимая остановка ۘ на أَوْلِيَآءَ с сохранением хамзы. Далее начать بَعْضُهُمْ отдельно.","Исти лозим ۘ бар أَوْلِيَآءَ бо нигоҳ доштани ҳамза. Сипас аз بَعْضُهُمْ ҷудогона оғоз кунед."):number===5&&i===64?qLabel("Необходимая остановка ۘ после قَالُوا۟; затем начать بَلْ отдельно.","Исти лозим ۘ пас аз قَالُوا۟; сипас аз بَلْ ҷудогона оғоз кунед."):number===5&&i===73?qLabel("Необходимая остановка ۘ на ثَلَـٰثَةٍ с конечным ه, без танвина; далее начать وَمَا отдельно.","Исти лозим ۘ бар ثَلَـٰثَةٍ бо ه-и охир, бе танвин; сипас аз وَمَا ҷудогона оғоз кунед."):number===6&&i===20?qLabel("Необходимая остановка ۘ после أَبْنَآءَهُمُ, снять конечное у. Далее ٱلَّذِينَ с самостоятельным началом.","Исти лозим ۘ пас аз أَبْنَآءَهُمُ, у-и охир бардошта мешавад. Сипас ٱلَّذِينَ ҷудогона оғоз мешавад."):number===6&&i===36?qLabel("Необходимая остановка ۘ после يَسْمَعُونَ; затем отдельно начать وَٱلْمَوْتَىٰ.","Исти лозим ۘ пас аз يَسْمَعُونَ; сипас аз وَٱلْمَوْتَىٰ ҷудогона оғоз кунед."):number===6&&i===90?qLabel("В ٱقْتَدِهْ конечный ه без гласной и при связи, и при паузе.","Дар ٱقْتَدِهْ ه-и охир ҳам ҳангоми пайвастан ва ҳам ҳангоми ист бе садонок аст."):number===6&&i===124?qLabel("Необходимая остановка ۘ после رُسُلُ ٱللَّهِ; затем отдельно начать ٱللَّهُ أَعْلَمُ.","Исти лозим ۘ пас аз رُسُلُ ٱللَّهِ; сипас аз ٱللَّهُ أَعْلَمُ ҷудогона оғоз кунед."):number===6&&i===143?qLabel("В ءَآلذَّكَرَيْنِ выбран ибдаль на шесть счётов перед удвоенным ذ. Допустим также тасхиль без этого мадда.","Дар ءَآلذَّكَرَيْنِ ибдоли шашҳаракатӣ пеш аз ذ-и мушаддад интихоб шудааст. Тасҳили бе ин мадд низ ҷоиз аст."):number===6&&i===144?qLabel("В ءَآلذَّكَرَيْنِ тот же ибдаль на шесть счётов, что в 6:143; возможен также тасхиль, не совмещать варианты.","Дар ءَآلذَّكَرَيْنِ ҳамон ибдоли шашҳаракатии 6:143 аст; тасҳил ҳам мумкин аст, вариантҳоро якҷо накунед."):number===7&&i===69?qLabel("Малый син в بَصْۜطَةً указывает чтение с вместо ص по аш-Шатыбийе. Это не сакт.","Сини хурд дар بَصْۜطَةً ба хондани с ба ҷойи ص тибқи аш-Шотибия ишора мекунад. Ин сакт нест."):number===7&&i===148?qLabel("Необходимая остановка ۘ на سَبِيلًا с долгим а; ٱتَّخَذُوهُ начать отдельно.","Исти лозим ۘ бар سَبِيلًا бо садоноки дароз; ٱتَّخَذُوهُ-ро ҷудогона оғоз кунед."):number===7&&i===172?qLabel("Парные ۛ после بَلَىٰ и شَهِدْنَآ: можно остановиться на одном месте либо связать оба, не делать две паузы подряд.","Аломатҳои ҷуфти ۛ пас аз بَلَىٰ ва شَهِدْنَآ: дар яке ист кардан ё ҳар дуро пайвастан мумкин аст, ду ист пайи ҳам накунед."):number===7&&i===176?qLabel("При связи يَلْهَث ۚ ذَّٰلِكَ произносится удвоенное ذ; при паузе сохраняется ث, далее отдельное начало с ذ.","Ҳангоми пайвастани يَلْهَث ۚ ذَّٰلِكَ ذ-и мушаддад талаффуз мешавад; ҳангоми ист ث нигоҳ дошта мешавад, сипас аз ذ ҷудогона оғоз кунед."):number===8&&i===75?qLabel("При полной остановке на عَلِيمٌۢ танвин снимается. При переходе к 9:1 допустимы остановка, сакт или связное чтение с иклябом перед ب; без басмалы.","Ҳангоми исти пурра бар عَلِيمٌۢ танвин бардошта мешавад. Ҳангоми гузариш ба 9:1 ист, сакт ё пайвастан бо иқлоб пеш аз ب ҷоиз аст; бе басмала."):number===9&&i===19?qLabel("В ٱلْحَآجِّ шесть счётов до удвоенного ج.","Дар ٱلْحَآجِّ пеш аз ج-и мушаддад шаш ҳаракат аст."):number===9&&i===36?qLabel("В обоих كَآفَّةً шесть счётов перед удвоенным ф; при остановке на слове завершить на ه без гласной.","Дар ҳар ду كَآفَّةً пеш аз ф-и мушаддад шаш ҳаракат; ҳангоми ист бар калима дар ه бе садонок анҷом диҳед."):number===10&&i===15?qLabel("В تِلْقَآئِ четыре счёта перед хамзой, хотя цветовая метка отсутствует. Требуется слуховая сверка.","Дар تِلْقَآئِ пеш аз ҳамза чор ҳаракат аст, ҳарчанд аломати рангӣ нест. Санҷиш аз рӯйи шунидан лозим аст."):number===10&&i===51?qLabel("В ءَآلْـَٔـٰنَ выбран ибдаль на шесть счётов до л; допустим тасхиль без мадда первой долготы. Сохранить хамзу после л.","Дар ءَآلْـَٔـٰنَ ибдоли шашҳаракатӣ то л интихоб шудааст; тасҳили бе мадди аввал низ ҷоиз аст. Ҳамзаи пас аз л нигоҳ дошта мешавад."):number===10&&i===59?qLabel("В ءَآللَّهُ — ибдаль на шесть счётов перед удвоенным л; допустим также тасхиль без этого мадда.","Дар ءَآللَّهُ — ибдоли шашҳаракатӣ пеш аз л-и мушаддад; тасҳили бе ин мадд низ ҷоиз аст."):number===10&&i===65?qLabel("Необходимая остановка ۘ после قَوْلُهُمْ, затем начать إِنَّ отдельно.","Исти лозим ۘ пас аз قَوْلُهُمْ, сипас аз إِنَّ ҷудогона оғоз кунед."):number===10&&i===91?qLabel("В ءَآلْـَٔـٰنَ выбран ибдаль на шесть счётов до л; допустим тасхиль без мадда первой долготы. После л отчётливая хамза.","Дар ءَآلْـَٔـٰنَ ибдоли шашҳаракатӣ то л интихоб шудааст; тасҳили бе мадди аввал низ ҷоиз аст. Пас аз л ҳамзаи равшан аст."):number===11&&i===20?qLabel("Необходимая остановка ۘ после أَوْلِيَآءَ; оставить хамзу, перед ней четыре счёта. Далее начать يُضَـٰعَفُ отдельно.","Исти лозим ۘ пас аз أَوْلِيَآءَ; ҳамза мемонад, пеш аз он чор ҳаракат. Сипас аз يُضَـٰعَفُ ҷудогона оғоз кунед."):number===11&&i===41?qLabel("Обязательно читать с ималей в مَجْر۪ىٰهَا: первая долгая гласная после р склоняется к и без полного перехода, р не утяжеляется. Кириллица не передаёт точный тембр. Нужен показ преподавателя.","Дар مَجْر۪ىٰهَا имола ҳатмист: садоноки дарози аввал пас аз р ба и майл мекунад, бе пурра гузаштан ба и, р ғафс намешавад. Хатти кириллӣ оҳанги дақиқро намедиҳад. Нишон додани устод лозим аст."):number===11&&i===42?qLabel("В ٱرْكَب مَّعَنَا при связи б полностью сливается с м; отдельной калькаля на б нет.","Дар ٱرْكَب مَّعَنَا ҳангоми пайвастан б пурра бо м якҷо мешавад; дар б қалқалаи ҷудогона нест."):number===12&&i===11?qLabel("В تَأْمَ۫نَّا ишмам: округление губ при гунне н без добавочного звука у. Другой вариант — ихтиляс (также называют румом), сокращённая дамма первой н; не совмещать. Нужна демонстрация преподавателя.","Дар تَأْمَ۫نَّا ишмом: гирд кардани лабҳо ҳангоми ғуннаи н бе садои иловагии у. Варианти дигар ихтилос (рум ҳам меноманд), заммаи кӯтоҳшудаи н-и аввал; якҷоя накунед. Нишон додани устод лозим аст."):number===12&&i===80?qLabel("В فَرَّطتُمْ неполное слияние ط в ت сохраняет тяжесть первого без отдельного отскока и гласной.","Дар فَرَّطتُمْ идғоми нопурраи ط ба ت ғафсии аввалро бе қалқалаи ҷудогона ва садонок нигоҳ медорад."):number===13&&i===31?qLabel("В двух местах جَمِيعًا при остановке сохранить долгий а без н танвина.","Дар ду ҷойи جَمِيعًا ҳангоми ист садоноки дароз бе н-и танвин мемонад."):number===14&&i===9?qLabel("Парные ۛ после وَثَمُودَ и بَعْدِهِمْ: можно остановиться на одном из двух мест, не на обоих; допустима связь в обоих.","Аломатҳои ҷуфти ۛ пас аз وَثَمُودَ ва بَعْدِهِمْ: дар яке аз ду ҷой ист кардан мумкин аст, на дар ҳар ду; пайвастан дар ҳар ду ҷо ҷоиз аст."):number===14&&i===24?qLabel("В ٱلسَّمَآءِ при остановке сохранить хамзу; выбран мадд четыре, возможны пять и шесть при остановке.","Дар ٱلسَّمَآءِ ҳангоми ист ҳамза мемонад; мадди чорҳаракатӣ интихоб шудааст, панҷ ва шаш ҳам ҳангоми ист ҷоиз аст."):number===15&&i===2?qLabel("При отдельном начале رُّبَمَا один р; удвоение относится к переходу от предыдущего аята.","Ҳангоми оғози ҷудогонаи رُّبَمَا як р; ташдид ба гузариш аз ояти пешин тааллуқ дорад."):number===15&&i===27?qLabel("В ٱلْجَآنَّ шесть счётов перед удвоенным н с гунной.","Дар ٱلْجَآنَّ пеш аз н-и мушаддади бо ғунна шаш ҳаракат аст."):number===15&&i===56?qLabel("В ٱلضَّآلُّونَ шесть счётов перед удвоенным л; конечную долготу при остановке учитывать отдельно.","Дар ٱلضَّآلُّونَ пеш аз л-и мушаддад шаш ҳаракат; мадди охир ҳангоми ист ҷудо ҳисоб мешавад."):number===16&&i===76?qLabel("В يُوَجِّههُّ после удвоенного ج и краткого и — один удвоенный ه с кратким у.","Дар يُوَجِّههُّ пас аз ج-и мушаддад ва и-и кӯтоҳ як ه-и мушаддад бо у-и кӯтоҳ аст."):number===16&&i===90?qLabel("В وَإِيتَآئِ и ٱلْفَحْشَآءِ по четыре счёта перед хамзой. Цветовая разметка неполна; нужна слуховая сверка.","Дар وَإِيتَآئِ ва ٱلْفَحْشَآءِ пеш аз ҳамза чор ҳаракат аст. Аломатгузории рангӣ нопурра аст; санҷиш аз рӯйи шунидан лозим аст."):number===16&&i===128?qLabel("В ٱتَّقَوا۟ وَّٱلَّذِينَ два вав сливаются без вставной гласной.","Дар ٱتَّقَوا۟ وَّٱلَّذِينَ ду вов бе садоноки иловагӣ якҷо мешаванд."):number===7&&i===206?qLabel("۩ — место земного поклона в данном мусхафе; знак не произносится. Это не выбор правовой позиции.","۩ — ҷои саҷдаи тиловат дар ин мусҳаф; аломат талаффуз намешавад. Ин интихоби мавқеи фиқҳӣ нест."):number===13&&i===15?qLabel("۩ — место земного поклона в данном мусхафе; знак не произносится. Это не выбор правовой позиции.","۩ — ҷои саҷдаи тиловат дар ин мусҳаф; аломат талаффуз намешавад. Ин интихоби мавқеи фиқҳӣ нест."):number===16&&i===50?qLabel("۩ — место земного поклона в данном мусхафе; знак не произносится. Это не выбор правовой позиции.","۩ — ҷои саҷдаи тиловат дар ин мусҳаф; аломат талаффуз намешавад. Ин интихоби мавқеи фиқҳӣ нест."):number===17&&i===8?qLabel("Необходимая остановка ۘ после عُدْنَا, два счёта на а, затем начать وَجَعَلْنَا отдельно.","Исти лозим ۘ пас аз عُدْنَا, садоноки дароз ду ҳаракат; сипас وَجَعَلْنَا-ро ҷудогона оғоз кунед."):number===17&&i===97?qLabel("При паузе на وَصُمًّا сохраняется гунна на удвоенном м; при возобновлении не переносить слияние танвина.","Ҳангоми ист бар وَصُمًّا ғунна дар м-и мушаддад нигоҳ дошта мешавад; ҳангоми оғоз аз нав идғоми танвинро нагузаронед."):number===17&&i===109?qLabel("۩ — место земного поклона в данном мусхафе; знак не произносится. Это не выбор правовой позиции.","۩ — ҷои саҷдаи тиловат дар ин мусҳаф; аломат талаффуз намешавад. Ин интихоби мавқеи фиқҳӣ нест."):number===18&&i===2?qLabel("После полной остановки на 18:1 начать قَيِّمًا отдельно. При связном переходе по аш-Шатыбийе — сакт после алифа в عِوَجَا без вдоха; не делать оба вида паузы подряд.","Пас аз исти пурра дар 18:1 аз قَيِّمًا ҷудогона оғоз кунед. Ҳангоми пайвастан тибқи аш-Шотибия пас аз алиф дар عِوَجَا сакти бе нафас аст; ҳар ду навъи истро пайи ҳам иҷро накунед."):number===18&&i===38?qLabel("В لَّٰكِنَّا۠ конечный а краткий при связи с هُوَ, при остановке долгий.","Дар لَّٰكِنَّا۠ а-и охир ҳангоми пайвастан бо هُوَ кӯтоҳ, ҳангоми ист дароз аст."):number===18&&i===63?qLabel("В أَنسَىٰنِيهُ у Хафса при связи краткое у на ه без сылы.","Дар أَنسَىٰنِيهُ тибқи Ҳафс ҳангоми пайвастан у-и кӯтоҳ дар ه бе сила аст."):number===19&&i===58?qLabel("۩ — место земного поклона в данном мусхафе; знак не произносится. Это не выбор правовой позиции. При паузе на وَٱجْتَبَيْنَآ остаётся долгота два.","۩ — ҷои саҷдаи тиловат дар ин мусҳаф; аломат талаффуз намешавад. Ин интихоби мавқеи фиқҳӣ нест. Ҳангоми ист бар وَٱجْتَبَيْنَآ мадди дуҳаракатӣ мемонад."):number===19&&i===72?qLabel("В ٱتَّقَوا۟ وَّنَذَرُ два вав сливаются без вставной гласной.","Дар ٱتَّقَوا۟ وَّنَذَرُ ду вов бе садоноки иловагӣ якҷо мешаванд."):number===20&&i===63?qLabel("В إِنْ هَٰذَٰنِ лексическая огласовка Хафса: н без шадды перед ه, два долгих а в هَٰذَٰنِ.","Дар إِنْ هَٰذَٰنِ ҳаракатгузории Ҳафс: н бе ташдид пеш аз ه, ду садоноки дароз дар هَٰذَٰنِ."):number===20&&i===130?qLabel("В ءَانَآئِ четыре счёта перед второй хамзой, хотя автоматическая метка неполна. Требуется слуховая сверка.","Дар ءَانَآئِ пеш аз ҳамзаи дуюм чор ҳаракат, ҳарчанд аломати худкор нопурра аст. Санҷиш аз рӯйи шунидан лозим аст."):number===21&&i===87?qLabel("В إِذ ذَّهَبَ один удвоенный ذ; в أَن لَّن نَّقْدِرَ сначала слияние в л без гунны, затем в н с гунной.","Дар إِذ ذَّهَبَ як ذ-и мушаддад; дар أَن لَّن نَّقْدِرَ аввал идғом ба л бе ғунна, сипас ба н бо ғунна аст."):number===21&&i===88?qLabel("В نُـۨجِى второй н перед ج скрывается с гунной. При связи с артиклем следующего слова после ج краткое и. Не удваивать ج.","Дар نُـۨجِى н-и дуюм пеш аз ج бо ғунна пинҳон мешавад. Ҳангоми пайвастан бо артикли калимаи баъдӣ пас аз ج и-и кӯтоҳ аст. ج-ро мушаддад накунед."):number===21&&i===90?qLabel("На زَوْجَهُ при связи с إِنَّهُمْ четыре счёта на у, при остановке только ه без гласной.","Дар زَوْجَهُ ҳангоми пайвастан бо إِنَّهُمْ у чор ҳаракат, ҳангоми ист танҳо ه бе садонок мемонад."):number===21&&i===104?qLabel("При паузе на لِلْكُتُبِ калькаля на б; на نُعِيدُهُ убрать сылу; на عَلَيْنَا оставить долгий а на два счёта.","Ҳангоми ист бар لِلْكُتُبِ дар б қалқала; бар نُعِيدُهُ сила бардошта мешавад; бар عَلَيْنَا садоноки дароз ду ҳаракат мемонад."):number===22&&i===18?qLabel("۩ — место земного поклона в данном мусхафе; знак не произносится. Это не выбор правовой позиции. На يَشَاءُ при остановке сохраняется хамза, в строке выбрана долгота четыре счёта.","۩ — ҷои саҷдаи тиловат дар ин мусҳаф; аломат талаффуз намешавад. Ин интихоби мавқеи фиқҳӣ нест. Дар يَشَاءُ ҳангоми ист ҳамза мемонад, дар сабт мадди чорҳаракатӣ интихоб шудааст."):number===22&&i===25?qLabel("В سَوَاءً ٱلْعَاكِفُ при связи после н танвина краткое и перед артиклем.","Дар سَوَاءً ٱلْعَاكِفُ ҳангоми пайвастан пас аз н-и танвин пеш аз артикл и-и кӯтоҳ аст."):number===22&&i===36?qLabel("В صَوَافَّ шесть счётов перед двойным ф; при остановке удержать ф без фатхи.","Дар صَوَافَّ пеш аз ф-и мушаддад шаш ҳаракат; ҳангоми ист ф бе фатҳа нигоҳ дошта мешавад."):number===22&&i===77?qLabel("۩ — место земного поклона в данном мусхафе; знак не произносится. Это не выбор правовой позиции.","۩ — ҷои саҷдаи тиловат дар ин мусҳаф; аломат талаффуз намешавад. Ин интихоби мавқеи фиқҳӣ нест."):number===22&&i===78?qLabel("При остановке на حَرَجٍ калькаля на ج, при возобновлении с مِلَّةَ один м; при связи танвин переходит в м с гунной.","Ҳангоми ист бар حَرَجٍ дар ج қалқала, ҳангоми оғоз аз مِلَّةَ як м; ҳангоми пайвастан танвин ба м бо ғунна мегузарад."):number===23&&i===44?qLabel("В تَتْرَا у Хафса долгий а без танвина.","Дар تَتْرَا тибқи Ҳафс садоноки дароз бе танвин аст."):number===23&&i===60?qLabel("Два вав в ءَاتَوا۟ وَّقُلُوبُهُمْ сливаются. «у-у» в RU и «в-в» в TG передают один удержанный согласный без вставной гласной.","Ду вов дар ءَاتَوا۟ وَّقُلُوبُهُمْ якҷо мешаванд: дар RU «у-у» ва дар TG «в-в» як ҳамсадои нигоҳдоштаро бе садоноки иловагӣ нишон медиҳанд."):number===23&&i===106?qLabel("Шесть счётов перед удвоенным л в ضَآلِّينَ; конечная долгота при остановке учитывается отдельно.","Дар ضَآلِّينَ пеш аз л-и мушаддад шаш ҳаракат; мадди охир ҳангоми ист ҷудо ҳисоб мешавад."):number===23&&i===113?qLabel("В ٱلْعَآدِّينَ шесть счётов перед удвоенным д.","Дар ٱلْعَآدِّينَ пеш аз д-и мушаддад шаш ҳаракат аст."):number===23&&i===118?qLabel("В قُل رَّبِّ л сливается с р без гунны; при связи в رَبِّ ٱغْفِرْ после краткого и сразу غ.","Дар قُل رَّبِّ л бо р бе ғунна якҷо мешавад; ҳангоми пайвастани رَبِّ ٱغْفِرْ пас аз и-и кӯтоҳ бевосита ғ меояд."):number===24&&i===31?qLabel("В окончаниях هِنَّ и هُنَّ удерживают н с гунной. При остановке на زِينَتِهِنَّ снять конечную гласную, сохранив удвоение.","Дар пасвандҳои هِنَّ ва هُنَّ н бо ғунна нигоҳ дошта мешавад. Ҳангоми ист бар زِينَتِهِنَّ садоноки охир бардошта мешавад, ташдид мемонад."):number===24&&i===33?qLabel("В يُكْرِههُّنَّ один удвоенный ه, в إِكْرَاهِهِنَّ два ه с отдельными гласными.","Дар يُكْرِههُّنَّ як ه-и мушаддад, дар إِكْرَاهِهِنَّ ду ه бо садонокҳои ҷудогона аст."):number===24&&i===35?qLabel("При связи на مِصْبَاحٌ ٱلْمِصْبَاحُ и زُجَاجَةٍ ٱلزُّجَاجَةُ после н танвина краткое и. При паузе не переносить слияние или эту гласную на начало следующего слова.","Ҳангоми пайвастани مِصْبَاحٌ ٱلْمِصْبَاحُ ва زُجَاجَةٍ ٱلزُّجَاجَةُ пас аз н-и танвин и-и кӯтоҳ аст. Ҳангоми ист идғом ё ин садонокро ба оғози калимаи баъдӣ нагузаронед."):number===24&&i===52?qLabel("В وَيَتَّقْهِ у Хафса ق с сукуном и калькаля, затем ه с кратким и без сылы.","Дар وَيَتَّقْهِ тибқи Ҳафс ق бо сукун ва қалқала, сипас ه бо и-и кӯтоҳ бе сила аст."):number===25&&i===17?qLabel("В конце ٱلسَّبِيلَ при остановке л без конечной гласной.","Дар охири ٱلسَّبِيلَ ҳангоми ист л бе садоноки охир аст."):number===25&&i===49?qLabel("В لِّنُحْـِۧىَ после ح два й с разными гласными; при отдельном начале один л.","Дар لِّنُحْـِۧىَ пас аз ح ду й бо садонокҳои гуногун аст; ҳангоми оғози ҷудогона як л."):number===25&&i===60?qLabel("۩ — место земного поклона в данном мусхафе; знак не произносится. Это не выбор правовой позиции.","۩ — ҷои саҷдаи тиловат дар ин мусҳаф; аломат талаффуз намешавад. Ин интихоби мавқеи фиқҳӣ нест."):number===25&&i===69?qLabel("В فِيهِۦ مُهَانًا у Хафса сыла на ه при связи, несмотря на предшествующий долгий и. При остановке на فِيهِ оставить ه без сылы.","Дар فِيهِۦ مُهَانًا тибқи Ҳафс ҳангоми пайвастан дар ه сила аст, новобаста аз и-и дарози пешина. Ҳангоми ист бар فِيهِ ه бе сила мемонад."):number===26&&i===22?qLabel("В عَبَّدتَّ удерживают удвоенное б, затем د полностью сливается с ت; отдельной калькаля на д нет.","Дар عَبَّدتَّ б-и мушаддад нигоҳ дошта мешавад, сипас د пурра ба ت ҳамроҳ мешавад; дар д қалқалаи ҷудогона нест."):number===26&&i===36?qLabel("В أَرْجِهْ у Хафса ه без гласной даже при связи.","Дар أَرْجِهْ тибқи Ҳафс ه ҳатто ҳангоми пайвастан бе садонок аст."):number===26&&i===63?qLabel("В فِرْقٍ при связи допустимы тонкое и тяжёлое р; по «Ан-Нашр» тонкое предпочтительно. Нужен показ преподавателя.","Дар فِرْقٍ ҳангоми пайвастан р-и борик ва ғафс ҷоизанд; тибқи «Ан-Нашр» борик бартарӣ дорад. Нишон додани устод лозим аст."):number===26&&i===227?qLabel("На ظُلِمُوا предпочтительна остановка ۗ; при связи ظَلَمُوا أَيَّ четыре счёта на у перед хамзой.","Дар ظُلِمُوا ист ۗ бартарӣ дорад; ҳангоми пайвастани ظَلَمُوا أَيَّ пеш аз ҳамза у чор ҳаракат аст."):number===27&&i===22?qLabel("«т̣т» в أَحَطتُ — неполное слияние ط в ت без отдельной калькаля; в تُحِطْ перед ب калькаля сохраняется.","«т̣т» дар أَحَطتُ — идғоми нопурраи ط ба ت бе қалқалаи ҷудогона; дар تُحِطْ пеш аз ب қалқала нигоҳ дошта мешавад."):number===27&&i===26?qLabel("۩ — место земного поклона в данном мусхафе; знак не произносится. Это не выбор правовой позиции.","۩ — ҷои саҷдаи тиловат дар ин мусҳаф; аломат талаффуз намешавад. Ин интихоби мавқеи фиқҳӣ нест."):number===27&&i===28?qLabel("В فَأَلْقِهْ перед إِلَيْهِمْ согласный ه без гласной и сылы.","Дар فَأَلْقِهْ пеш аз إِلَيْهِمْ ҳамсадои ه бе садонок ва сила аст."):number===27&&i===30?qLabel("Басмала входит в сам аят; это не отдельный добавленный текст.","Басмала қисми худи оят аст; ин матни ҷудогонаи иловагӣ нест."):number===27&&i===36?qLabel("В ءَاتَىٰنِۦَ при связи йа с фатхой. При остановке допустимы сохранение йа (предпочтительно) или остановка на н; во втором случае допустимы 2, 4 или 6 счётов при полном сукуне.","Дар ءَاتَىٰنِۦَ ҳангоми пайвастан йо бо фатҳа аст. Ҳангоми ист нигоҳ доштани йо (бартарӣ дорад) ё ист бар н ҷоиз аст; дар ҳолати дуюм бо сукуни пурра 2, 4 ё 6 ҳаракат ҷоиз аст."):number===27&&i===59?qLabel("Перед ءَآللَّهُ предпочтительна пауза ۗ. Выбран ибдаль второй хамзы на шесть счётов; допустим также тасхиль без мадда. Нужен показ преподавателя.","Пеш аз ءَآللَّهُ ист ۗ бартарӣ дорад. Ибдоли ҳамзаи дуюм ба шаш ҳаракат интихоб шудааст; тасҳили бе мадд низ ҷоиз аст. Нишон додани устод лозим аст."):number===27&&i===62?qLabel("В ٱلْمُضْطَرَّ сохраняется протяжённость ض; не добавлять калькаля и не сливать с ط.","Дар ٱلْمُضْطَرَّ сифати иститолаи ض нигоҳ дошта мешавад; қалқала илова накунед ва бо ط ҳамроҳ насозед."):number===27&&i===63?qLabel("При паузе на رَحْمَتِهِ сыла исчезает, при связи с أَءِلَٰهٌ четыре счёта.","Ҳангоми ист бар رَحْمَتِهِ сила бардошта мешавад, ҳангоми пайвастан ба أَءِلَٰهٌ чор ҳаракат аст."):number===28&&i===88?qLabel("Точка обозначает необходимую остановку ۘ в данном мусхафе, далее отдельное начало.","Нуқта исти лозим ۘ-ро дар ин мусҳаф нишон медиҳад, сипас аз нав оғоз кунед."):number===29&&i===26?qLabel("Точка обозначает необходимую остановку ۘ после لُوطٌ: конечный ط с калькаля без гласной. Далее отдельное начало.","Нуқта исти лозим ۘ-ро баъди لُوطٌ нишон медиҳад: ط-и охир бо қалқала, бе садонок. Сипас аз нав оғоз кунед."):number===30&&i===8?qLabel("В بِلِقَآئِ четыре счёта перед хамзой внутри слова, несмотря на отсутствующую цветовую метку. Требуется слуховая сверка.","Дар بِلِقَآئِ пеш аз ҳамзаи дохили калима чор ҳаракат аст, ҳарчанд аломати рангӣ нест. Санҷиш аз рӯйи шунидан лозим аст."):number===30&&i===16?qLabel("В وَلِقَآئِ четыре счёта перед хамзой внутри слова, несмотря на отсутствующую цветовую метку. Требуется слуховая сверка.","Дар وَلِقَآئِ пеш аз ҳамзаи дохили калима чор ҳаракат аст, ҳарчанд аломати рангӣ нест. Санҷиш аз рӯйи шунидан лозим аст."):number===30&&i===54?qLabel("По Хафсу в трёх случаях ضَعْف допустимы фатха и дамма. Здесь сохранена фатха согласно данному мусхафу. Варианты не чередуются.","Тибқи Ҳафс дар се мавриди ضَعْف фатҳа ва замма ҷоизанд. Дар ин ҷо мувофиқи мусҳаф фатҳа нигоҳ дошта шудааст. Вариантҳо навбат ба навбат иваз намешаванд."):number===32&&i===15?qLabel("۩ — место земного поклона в данном мусхафе; знак не произносится. Это не выбор правовой позиции.","۩ — ҷои саҷдаи тиловат дар ин мусҳаф; аломат талаффуз намешавад. Ин интихоби мавқеи фиқҳӣ нест."):number===33&&i===10?qLabel("При полной остановке конечный алиф сохраняют на два счёта, при связи а краткое.","Ҳангоми исти пурра алифи охир ду ҳаракат нигоҳ дошта мешавад, ҳангоми пайвастан а кӯтоҳ аст."):number===33&&i===66?qLabel("При полной остановке конечный алиф сохраняют на два счёта, при связи а краткое.","Ҳангоми исти пурра алифи охир ду ҳаракат нигоҳ дошта мешавад, ҳангоми пайвастан а кӯтоҳ аст."):number===33&&i===67?qLabel("При полной остановке конечный алиф сохраняют на два счёта, при связи а краткое.","Ҳангоми исти пурра алифи охир ду ҳаракат нигоҳ дошта мешавад, ҳангоми пайвастан а кӯтоҳ аст."):number===34&&i===16?qLabel("В ذَوَاتَىْ أُكُلٍ перед хамзой мягкая йа после фатхи; выбрано обычное ай согласно «Аль-Иткан», с. 20. Автоматическая разметка расходится; требуется слуховая сверка.","Дар ذَوَاتَىْ أُكُلٍ пеш аз ҳамза ё-и лоина баъди фатҳа аст; мувофиқи «Ал-Итқон», саҳ. 20, ай-и одӣ интихоб шудааст. Аломатгузории худкор фарқ дорад; санҷиш аз рӯйи шунидан лозим аст."):number===36&&i===52?qLabel("ۜ — краткая пауза без вдоха при продолжении по аш-Шатыбийе. Можно вместо неё сделать полную остановку с дыханием; не выполнять обе подряд. Знак не произносится.","ۜ — сакти кӯтоҳи бе нафас ҳангоми идома тибқи аш-Шотибия. Ба ҷои он исти пурра бо нафас мумкин аст; ҳар дуро пайи ҳам иҷро накунед. Аломат талаффуз намешавад."):number===36&&i===76?qLabel("Точка обозначает необходимую остановку после قَوْلُهُمْ в данном мусхафе. Далее начать с отчётливой хамзы в إِنَّا.","Нуқта исти лозимро баъди قَوْلُهُمْ дар ин мусҳаф нишон медиҳад. Сипас إِنَّا-ро бо ҳамзаи равшан оғоз кунед."):number===37&&i===130?qLabel("Имя إِلْ يَاسِينَ по Хафсу читается слитно; графическое разделение не обозначает паузу. Не путать с названием буквы в 36:1.","Номи إِلْ يَاسِينَ тибқи Ҳафс пайваста хонда мешавад; ҷудоии хаттӣ маънои исти хонданро надорад. Бо номи ҳарф дар 36:1 омехта нашавад."):number===38&&i===24?qLabel("۩ — место земного поклона в данном мусхафе; знак не произносится. Это не выбор правовой позиции.","۩ — ҷои саҷдаи тиловат дар ин мусҳаф; аломат талаффуз намешавад. Ин интихоби мавқеи фиқҳӣ нест."):number===39&&i===7?qLabel("У Хафса в يَرْضَهُ лексическое исключение: краткое у, без сылы.","Дар ривояти Ҳафс дар يَرْضَهُ истисно аст: у кӯтоҳ, бе сила."):number===39&&i===56?qLabel("«т̣т» — неполное слияние ط в ت; сохраняются качества ط без отдельной калькаля и без вставной гласной. Нужен показ преподавателя.","«т̣т» — идғоми нопурраи ط ба ت; сифатҳои ط бе қалқалаи ҷудогона ва бе садоноки иловагӣ нигоҳ дошта мешаванд. Нишон додани устод лозим аст."):number===40&&i===47?qLabel("В يَتَحَاجُّونَ шесть счётов перед удвоенным дж; это один удерживаемый согласный, без добавочной гласной.","Дар يَتَحَاجُّونَ пеш аз ҷ-и мушаддад шаш ҳаракат; як ҳамсадои нигоҳдошташуда, бе садоноки иловагӣ."):number===41&&i===38?qLabel("۩ — место земного поклона в данном мусхафе; знак не произносится. Не является правовым предписанием о месте поклона.","۩ — ҷои саҷдаи тиловат дар ин мусҳаф; аломат талаффуз намешавад. Ин ҳукми фиқҳӣ дар бораи ҷои саҷда нест."):number===41&&i===44?qLabel("«ʼа-а‘» — условная подсказка для тасхиля: вторая хамза облегчена, не долгий а и не второй полный приступ. Нужен показ преподавателя.","«ʼа-а‘» — ишораи шартӣ барои тасҳил: ҳамзаи дуюм сабук аст, на а-и дароз ва на басташавии пурраи дуюм. Нишон додани устод лозим аст."):number===42&&i===51?qLabel("В وَرَآئِ четыре счёта перед хамзой; автоматическая метка отсутствует. Требуется слуховая сверка.","Дар وَرَآئِ пеш аз ҳамза чор ҳаракат; аломатгузории худкор нест. Санҷиш аз рӯйи шунидан лозим аст."):number===47&&i===31?qLabel("В 47:31 в وَنَبْلُوَا۟ последний алиф немой; выбран краткий а после вав. Автоматическая разметка расходится с огласовкой, требуется слуховая сверка.","Дар 47:31 дар وَنَبْلُوَا۟ алифи охир талаффуз намешавад; пас аз вов а-и кӯтоҳ интихоб шудааст. Аломатгузории худкор бо ҳаракатҳо фарқ дорад; санҷиш аз рӯйи шунидан лозим аст."):number===48&&i===10?qLabel("В «‘алайху-ллааха» краткое у, без сылы.","Дар «‘алайҳу-ллоҳа» у-и кӯтоҳ, бе сила."):number===53&&i===62?qLabel('۩ — место земного поклона при чтении; знак не произносится.','۩ — ҷои саҷдаи тиловат; аломат талаффуз намешавад.'):number===54&&i===6?qLabel('Точка после «анхум» обозначает необходимую остановку (вакф лязим, ۘ). После паузы начните «Йаума».','Нуқта пас аз «анҳум» исти лозим (вақфи лозим, ۘ)-ро нишон медиҳад. Пас аз ист «Йавма» оғоз кунед.'):number===65&&i===6?qLabel('Связная запись, не требование читать весь аят на одном дыхании. Помета ⁶ перед рр обозначает обязательные шесть счётов.','Сабти пайваста аст, на талаб барои хондани тамоми оят бо як нафас. ⁶ пеш аз рр шаш ҳаракати ҳатмиро нишон медиҳад.'):number===66&&i===8?qLabel('Связная запись, не требование читать весь аят на одном дыхании. При остановке окончания могут измениться.','Сабти пайваста аст, на талаб барои хондани тамоми оят бо як нафас. Ҳангоми ист охири калимаҳо метавонад тағйир ёбад.'):number===69&&i===28?qLabel('При переходе непосредственно к 69:29 допустим сакт без вдоха (предпочтительный) или слияние двух ه. Здесь записана полная остановка.','Ҳангоми гузариши бевосита ба 69:29 сакт бе нафас гирифтан (бартар) ё идғоми ду ه ҷоиз аст. Ин ҷо исти пурра сабт шудааст.'):number===73&&i===20?qLabel('Связная запись, не требование читать весь аят на одном дыхании. При остановке используйте правила паузы и возобновления чтения.','Сабти пайваста аст, на талаб барои хондани тамоми оят бо як нафас. Ҳангоми ист қоидаҳои ист ва оғозро риоя кунед.'):number===74&&i===31?qLabel('Связная запись, не требование читать аят на одном дыхании. Допустимые паузы учитывают знаки остановки и правила возобновления.','Сабти пайваста аст, на талаб барои хондани оят бо як нафас. Истҳои ҷоиз аломатҳои ист ва қоидаҳои оғозро ба назар мегиранд.'):number===75&&i===27?qLabel('После «ман» — короткая пауза без вдоха (сакт); н и р не сливаются. ۜ не произносится.','Пас аз «ман» — таваққуфи кӯтоҳ бе нафас гирифтан (сакт); н ва р идғом намешаванд. ۜ талаффуз намешавад.'):number===76&&i===4?qLabel('При связи «салаасила»; при остановке на этом слове допустимы «салаасил» и «салаасилаа» (два счёта).','Ҳангоми пайвастшавӣ «салосила»; ҳангоми ист дар ин калима «салосил» ва «салосило» (ду ҳаракат) ҷоизанд.'):number===76&&i===15?qLabel('При остановке первое «к̣ауаариираа» имеет долгий а; при связи со следующим аятом а краткое.','Ҳангоми ист «қаворииро» алифи дарози охир дорад; ҳангоми пайвастшавӣ бо ояти баъдӣ а кӯтоҳ аст.'):number===76&&i===16?qLabel('На первом слове при остановке: «к̣ауаариир» без конечного а; при связи в строке а краткое.','Ҳангоми ист дар калимаи аввал «қавориир» бе а-и охир; ҳангоми пайвастшавӣ дар сатр а кӯтоҳ аст.'):number===83&&i===14?qLabel('После «бал» — короткая пауза без вдоха (сакт); л и р не сливаются.','Пас аз «бал» — таваққуфи кӯтоҳ бе нафас гирифтан (сакт); л ва р идғом намешаванд.'):number===84&&i===21?qLabel('۩ — место земного поклона при чтении; знак не произносится.','۩ — ҷои саҷдаи тиловат; аломат талаффуз намешавад.'):'';
  return line ? `<p class="bodycopy q-fatiha-hint" dir="ltr" lang="${lang}">${clean(line).replace(/[‘ʼ]/g,c=>'<span class="q-cyrillic-sign">'+c+'</span>').replace(/ۜ/g,'<span class="q-sakt-mark" lang="ar" aria-hidden="true">ۜ</span>')}</p>${note?`<p class="attribution q-reading-note" dir="ltr" lang="${lang}">${clean(note)}</p>`:''}` : '';
}

function verseHtml(number,i,verse) {
  return `<section class="verse-card" data-reading-ayah="${number}:${i}">
    <div class="verse-heading">${qLabel('Аят','Оят')} ${number}:${i}</div>
    <div class="arabic verse-arabic" lang="ar" dir="rtl">${clean(verse.ar)}</div>
    ${fatihaLine(number,i)}
    <p class="verse-translation">${clean(isTajik()?verse.tg:verse.ru)}</p>
    </section>`;
}

// Pilot: one stream for the whole surah. No local recording, no automatic fetch.
// Official links and rounded seconds from https://quranicaudio.com/quran/5 (recitation 5).
const surahAudioCatalog = [
  {"surah":1,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/001.mp3","duration":52},
  {"surah":2,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/002.mp3","duration":7555},
  {"surah":3,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/003.mp3","duration":4725},
  {"surah":4,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/004.mp3","duration":4797},
  {"surah":5,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/005.mp3","duration":3781},
  {"surah":6,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/006.mp3","duration":4350},
  {"surah":7,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/007.mp3","duration":4995},
  {"surah":8,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/008.mp3","duration":1838},
  {"surah":9,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/009.mp3","duration":3625},
  {"surah":10,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/010.mp3","duration":2691},
  {"surah":11,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/011.mp3","duration":2786},
  {"surah":12,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/012.mp3","duration":2525},
  {"surah":13,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/013.mp3","duration":1231},
  {"surah":14,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/014.mp3","duration":1227},
  {"surah":15,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/015.mp3","duration":955},
  {"surah":16,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/016.mp3","duration":2544},
  {"surah":17,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/017.mp3","duration":1997},
  {"surah":18,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/018.mp3","duration":2010},
  {"surah":19,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/019.mp3","duration":1283},
  {"surah":20,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/020.mp3","duration":1628},
  {"surah":21,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/021.mp3","duration":1585},
  {"surah":22,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/022.mp3","duration":1772},
  {"surah":23,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/023.mp3","duration":1500},
  {"surah":24,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/024.mp3","duration":1841},
  {"surah":25,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/025.mp3","duration":1102},
  {"surah":26,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/026.mp3","duration":1847},
  {"surah":27,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/027.mp3","duration":1572},
  {"surah":28,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/028.mp3","duration":1904},
  {"surah":29,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/029.mp3","duration":1285},
  {"surah":30,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/030.mp3","duration":1171},
  {"surah":31,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/031.mp3","duration":715},
  {"surah":32,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/032.mp3","duration":524},
  {"surah":33,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/033.mp3","duration":1757},
  {"surah":34,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/034.mp3","duration":1143},
  {"surah":35,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/035.mp3","duration":1057},
  {"surah":36,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/036.mp3","duration":1060},
  {"surah":37,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/037.mp3","duration":1464},
  {"surah":38,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/038.mp3","duration":1070},
  {"surah":39,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/039.mp3","duration":1630},
  {"surah":40,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/040.mp3","duration":1582},
  {"surah":41,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/041.mp3","duration":1160},
  {"surah":42,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/042.mp3","duration":1170},
  {"surah":43,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/043.mp3","duration":1228},
  {"surah":44,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/044.mp3","duration":591},
  {"surah":45,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/045.mp3","duration":651},
  {"surah":46,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/046.mp3","duration":957},
  {"surah":47,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/047.mp3","duration":738},
  {"surah":48,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/048.mp3","duration":722},
  {"surah":49,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/049.mp3","duration":515},
  {"surah":50,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/050.mp3","duration":560},
  {"surah":51,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/051.mp3","duration":545},
  {"surah":52,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/052.mp3","duration":485},
  {"surah":53,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/053.mp3","duration":461},
  {"surah":54,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/054.mp3","duration":483},
  {"surah":55,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/055.mp3","duration":679},
  {"surah":56,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/056.mp3","duration":717},
  {"surah":57,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/057.mp3","duration":823},
  {"surah":58,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/058.mp3","duration":613},
  {"surah":59,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/059.mp3","duration":627},
  {"surah":60,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/060.mp3","duration":451},
  {"surah":61,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/061.mp3","duration":293},
  {"surah":62,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/062.mp3","duration":214},
  {"surah":63,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/063.mp3","duration":258},
  {"surah":64,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/064.mp3","duration":325},
  {"surah":65,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/065.mp3","duration":361},
  {"surah":66,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/066.mp3","duration":372},
  {"surah":67,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/067.mp3","duration":455},
  {"surah":68,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/068.mp3","duration":456},
  {"surah":69,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/069.mp3","duration":406},
  {"surah":70,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/070.mp3","duration":318},
  {"surah":71,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/071.mp3","duration":281},
  {"surah":72,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/072.mp3","duration":335},
  {"surah":73,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/073.mp3","duration":244},
  {"surah":74,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/074.mp3","duration":324},
  {"surah":75,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/075.mp3","duration":212},
  {"surah":76,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/076.mp3","duration":315},
  {"surah":77,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/077.mp3","duration":299},
  {"surah":78,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/078.mp3","duration":292},
  {"surah":79,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/079.mp3","duration":256},
  {"surah":80,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/080.mp3","duration":220},
  {"surah":81,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/081.mp3","duration":158},
  {"surah":82,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/082.mp3","duration":137},
  {"surah":83,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/083.mp3","duration":310},
  {"surah":84,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/084.mp3","duration":160},
  {"surah":85,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/085.mp3","duration":198},
  {"surah":86,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/086.mp3","duration":100},
  {"surah":87,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/087.mp3","duration":108},
  {"surah":88,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/088.mp3","duration":134},
  {"surah":89,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/089.mp3","duration":213},
  {"surah":90,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/090.mp3","duration":120},
  {"surah":91,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/091.mp3","duration":84},
  {"surah":92,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/092.mp3","duration":112},
  {"surah":93,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/093.mp3","duration":65},
  {"surah":94,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/094.mp3","duration":43},
  {"surah":95,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/095.mp3","duration":65},
  {"surah":96,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/096.mp3","duration":95},
  {"surah":97,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/097.mp3","duration":45},
  {"surah":98,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/098.mp3","duration":126},
  {"surah":99,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/099.mp3","duration":60},
  {"surah":100,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/100.mp3","duration":70},
  {"surah":101,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/101.mp3","duration":63},
  {"surah":102,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/102.mp3","duration":63},
  {"surah":103,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/103.mp3","duration":27},
  {"surah":104,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/104.mp3","duration":58},
  {"surah":105,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/105.mp3","duration":49},
  {"surah":106,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/106.mp3","duration":43},
  {"surah":107,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/107.mp3","duration":58},
  {"surah":108,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/108.mp3","duration":25},
  {"surah":109,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/109.mp3","duration":54},
  {"surah":110,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/110.mp3","duration":35},
  {"surah":111,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/111.mp3","duration":42},
  {"surah":112,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/112.mp3","duration":22},
  {"surah":113,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/113.mp3","duration":33},
  {"surah":114,"url":"https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/114.mp3","duration":50}
];
function surahAudioPanel(number){
  const track=surahAudioCatalog[number-1];
  if(!Number.isInteger(number)||track?.surah!==number)return '';
  return `<section class="q-audio-panel" data-q-surah-audio="${number}" aria-label="${qLabel('Аудиочтение всей суры','Қироати савтии тамоми сура')}">
    <h3>${qLabel('Слушать всю суру','Тамоми сураро шунидан')}</h3>
    <p class="attribution">${qLabel('Мишари Рашид аль-Афаси','Мишорӣ Рошид ал-Афосӣ')} · <a href="https://quranicaudio.com/quran/5" target="_blank" rel="noopener noreferrer">QuranicAudio / Quran Foundation</a></p>
    <div class="q-audio-controls"><button type="button" class="action" data-q-audio-play>${qLabel('▶ Слушать','▶ Шунидан')}</button><output data-q-audio-time aria-live="off" dir="ltr">${audioClock(0,track.duration>=3600)} / ${audioClock(track.duration)}</output></div>
    <input type="range" min="0" max="0" step="0.1" value="0" disabled data-q-audio-seek aria-label="${qLabel('Положение в записи','Ҷой дар сабти овоз')}">
    <p class="attribution">${qLabel('Переключайте аяты вручную: запись продолжится. Для аудио нужен интернет.','Оятҳоро дастӣ иваз кунед: қироат идома меёбад. Барои аудио интернет лозим аст.')}</p>
    <p class="attribution" data-q-audio-status role="status" hidden></p>
  </section>`;
}
// Keep the pilot's fatihaAudio binding for existing reader integrations and tests.
let fatihaAudio=null, audioSurah=0, audioStatus='', playAttempt=0;
function audioClock(seconds,long){
  const n=Math.max(0,Math.floor(seconds));
  const pad=value=>String(value).padStart(2,'0');
  return (long||n>=3600?pad(Math.floor(n/3600))+':':'')+pad(Math.floor(n/60)%60)+':'+pad(n%60);
}
function releaseSurahAudio(){
  const old=fatihaAudio;
  fatihaAudio=null;
  audioStatus='';
  audioSurah=0;
  playAttempt++;
  if(!old)return;
  old.pause();
  old.removeAttribute('src');
  old.load();
}
function syncSurahAudio(){
  const panel=document.querySelector('[data-q-surah-audio]');
  const number=Number(panel?.dataset.qSurahAudio);
  if(!panel||audioSurah!==number){
    releaseSurahAudio();
    if(!panel)return;
    audioSurah=number;
  }
  const track=surahAudioCatalog[number-1];
  if(!track)return;
  const button=panel.querySelector('[data-q-audio-play]');
  const seek=panel.querySelector('[data-q-audio-seek]');
  const time=panel.querySelector('[data-q-audio-time]');
  const status=panel.querySelector('[data-q-audio-status]');
  const a=fatihaAudio, playing=!!a&&!a.paused&&!a.ended&&!a.error;
  const label=playing?qLabel('Ⅱ Пауза','Ⅱ Таваққуф'):qLabel('▶ Слушать','▶ Шунидан');
  if(button.textContent!==label)button.textContent=label;
  button.setAttribute('aria-label',playing?qLabel('Приостановить чтение','Қироатро боздоред'):qLabel('Слушать всю суру','Тамоми сураро шунидан'));
  const ready=!!a&&!a.error&&Number.isFinite(a.duration)&&a.duration>0;
  const total=ready?Math.round(a.duration):track.duration;
  const elapsed=ready?(a.ended?total:a.currentTime):0;
  const display=audioClock(elapsed,total>=3600)+' / '+audioClock(total);
  seek.disabled=!ready;
  seek.max=ready?String(a.duration):'0';
  if(!seek.matches(':active'))seek.value=String(elapsed);
  seek.setAttribute('aria-valuetext',display);
  if(time.textContent!==display)time.textContent=display;
  const msg=!navigator.onLine?qLabel('Для воспроизведения нужен интернет. Текст доступен офлайн.','Барои шунидан интернет лозим аст. Матн бе интернет дастрас аст.'):
    audioStatus==='error'?qLabel('Не удалось воспроизвести. Проверьте соединение и нажмите «Слушать» снова.','Сабт садо надод. Пайвастшавиро санҷида, «Шунидан»-ро боз пахш кунед.'):
    audioStatus==='loading'?qLabel('Загрузка аудио…','Боргирии аудио…'):'';
  if(status.textContent!==msg)status.textContent=msg;
  status.hidden=!msg;
}
async function toggleSurahAudio(){
  syncSurahAudio();
  const track=surahAudioCatalog[audioSurah-1];
  if(!track)return;
  if(fatihaAudio&&!fatihaAudio.paused&&!fatihaAudio.ended&&!fatihaAudio.error){
    playAttempt++;
    fatihaAudio.pause();
    audioStatus='';
    syncSurahAudio();
    return;
  }
  if(!navigator.onLine)return;
  if(!fatihaAudio||fatihaAudio.error){
    releaseSurahAudio();
    audioSurah=track.surah;
    const a=new Audio();
    a.preload='none';
    fatihaAudio=a;
    for(const name of ['loadedmetadata','durationchange','timeupdate','play','playing','pause','ended','error','waiting']){
      a.addEventListener(name,()=>{
        if(fatihaAudio!==a)return;
        if(a.error||name==='error')audioStatus='error';
        else if(name==='waiting'&&!a.paused)audioStatus='loading';
        else if(['playing','pause','ended'].includes(name))audioStatus='';
        syncSurahAudio();
      });
    }
    a.src=track.url;
  }
  const a=fatihaAudio, attempt=++playAttempt;
  audioStatus='loading';
  try{
    const pending=a.play();
    syncSurahAudio();
    await pending;
    if(attempt===playAttempt&&a===fatihaAudio){audioStatus='';syncSurahAudio();}
  }catch{
    if(attempt===playAttempt&&a===fatihaAudio){audioStatus='error';syncSurahAudio();}
  }
}
document.addEventListener('DOMContentLoaded',()=>{
  const screen=document.getElementById('screen');
  if(!screen)return;
  // Replacing an ayah preserves the stream only while its surah remains visible.
  new MutationObserver(syncSurahAudio).observe(screen,{childList:true});
  syncSurahAudio();
  window.addEventListener('online',syncSurahAudio);
  window.addEventListener('offline',syncSurahAudio);
  window.addEventListener('pagehide',releaseSurahAudio);
  window.addEventListener('pageshow',syncSurahAudio);
});
document.addEventListener('click',e=>{if(e.target.closest('[data-q-audio-play]'))toggleSurahAudio();});
document.addEventListener('input',e=>{
  if(!e.target.matches('[data-q-audio-seek]')||!fatihaAudio||!Number.isFinite(fatihaAudio.duration))return;
  const n=Number(e.target.value);
  if(Number.isFinite(n))fatihaAudio.currentTime=Math.max(0,Math.min(n,fatihaAudio.duration));
  syncSurahAudio();
});



function renderAyah(row,v) {
  const {number,meta}=row;
  const prefs=readerPrefs();
  const key=number+':'+v;
  const parts=readingRanges(meta);
  const range=parts.find(r=>r.from<=v && v<=r.to);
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
  const full=`<details class="source-inline" data-range><summary>${parts.length===1?qLabel('Читать всю суру','Хондани тамоми сура'):qLabel('Читать по частям','Хондан ба қисмҳо')}</summary>
      <div class="q-actions">${parts.map(r=>`<button class="action" data-range-start="${r.from}" aria-pressed="${r===range}">${r.from}–${r.to}</button>`).join('')}</div>
      <div data-range-body></div></details>`;
  return `<div class="q-library q-reader" data-reader-mode="${prefs.mode}" data-reader-size="${prefs.size}" ${hasCyrillicReading(number) && showFatihaReading?'data-fatiha-on':''}>
    <header class="q-reader-heading"><button class="action q-back" data-q-list>← ${qLabel('К списку сур','Ба рӯйхати сураҳо')}</button>
    ${section(qTitle(row))}</header>
    ${readerTools(row,v,prefs)}
    <div class="q-reader-main">
    <div class="q-topics" role="group" aria-label="${verseLabel}">${pages}${Array.from({length:end-start+1},(_,i)=>button(start+i,start+i)).join('')}</div>
    <p class="attribution">${qLabel('Арабский текст','Матни арабӣ')} · <a href="https://tanzil.net/" target="_blank" rel="noopener noreferrer">Tanzil Project</a> · <a href="TANZIL-LICENSE.txt">CC BY 3.0</a><br>
      ${qLabel('Редакционный перевод смысла','Тарҷумаи таҳририи маъно')}</p>
    ${hasCyrillicReading(number)?`<div class="q-fatiha-control"><span>${qLabel('Произношение кириллицей','Талаффуз бо хатти кириллӣ')}</span><button type="button" class="action q-fatiha-toggle" aria-label="${qLabel('Произношение кириллицей','Талаффуз бо хатти кириллӣ')}" aria-pressed="${showFatihaReading}">${showFatihaReading?qLabel('Скрыть','Пинҳон кардан'):qLabel('Показать','Нишон додан')}</button>${readingGuideButton('q-guide-mobile')}</div>${number===1?fatihaGuide():shortReadingGuide(number)}`:''}
    <div data-current-ayah="${key}">${legacy?verseHtml(number,v,quranCore[key]):''}</div>
    ${surahAudioPanel(number)}
    <div class="q-bookmark-row">${quranBookmarkButton(key)}</div>
    <div class="q-actions">${v>1?button(v-1,'← '+verseLabel+' '+(v-1)):''}${v<meta.count?button(v+1,verseLabel+' '+(v+1)+' →'):''}</div>
    <section class="review-card" data-commentary="${key}" aria-live="polite">${qLabel('Загрузка пояснения…','Шарҳ бор мешавад…')}</section>
    <details class="source-inline" data-neighbors ${key==='107:4'?'open':''}><summary>${qLabel('Контекст · соседние аяты','Замина · оятҳои ҳамсоя')}</summary>
      <div data-adjacent></div></details>
    ${studyPanel(null,meta)}
    ${full}
    ${legacy ? `<button class="action" data-await-catalog ${db.catalog?'':'hidden'} data-open="dua:q_surah_${number}">${qLabel('Карточка чтения и избранное','Корти қироат ва дӯстдоштаҳо')}</button>` : ''}
    <div class="q-actions">${nav(qSelection.index-1)}${nav(qSelection.index+1)}</div>
    </div>
  </div>`;
}

function retryButton() {
  return `<button class="action" data-q-retry>${qLabel('Не удалось загрузить. Повторить','Бор нашуд. Такрор кардан')}</button>`;
}

async function loadCommentary() {
  const results=$('[data-verse-results]');
  if(results) return searchVerses(results);
  const box=$('[data-commentary]');
  if(!box || !qSelection) return;
  const {index,verse:v}=qSelection;
  const row=quranIndex()[index], key=box.dataset.commentary;
  const container=box.closest('.q-library');
  const neighbors=container.querySelector('[data-neighbors]');
  const adjacent=neighbors.querySelector('[data-adjacent]');
  const full=container.querySelector('[data-range]');
  if(shortReadingFiles[row.number]) {
    refreshShortReading(container,row.number,v);
    if(container.querySelector('[data-reading-guide-placeholder]')) refreshSurahGuide(container,row.number,v);
  }
  if(!box.isConnected)return;
  try {
    const verses=await fetchRange(row,v);
    if(!box.isConnected) return;
    const current=verses.get(v), note=current.note;
    window.TalabI18n?.rememberReading('verse',key);
    const last=get('quran_last',null);
    if(last?.number!==row.number || last?.verse!==v) save('quran_last',{number:row.number,verse:v});
    container.querySelector('[data-current-ayah]').innerHTML=verseHtml(row.number,v,current);
    const match=qSelection.matchLang;
    if((match==='tg'&&!isTajik()) || (match==='ru'&&isTajik())) {
      const section=container.querySelector('[data-current-ayah] .verse-card');
      section.insertAdjacentHTML('beforeend',`<p class="attribution" data-match-translation lang="${match}">${match.toUpperCase()} · ${clean(current[match])}</p>`);
    }
    const author=commentaryAuthors()[note.source];
    box.innerHTML=`<h3 class="subheading">${qLabel('Тафсир · краткий пересказ','Тафсир · нақли мухтасар')}</h3>
      <p class="bodycopy">${clean(isTajik()?note.tg:note.ru)}</p>
      <a href="https://quran.com/${key}/tafsirs/${note.source}" target="_blank" rel="noopener noreferrer">${author} · ${key} ↗</a>
      <p class="attribution">${qLabel('Редакционный пересказ выбранного фрагмента. Независимая экспертиза не проводилась.','Нақли таҳририи порчаи интихобшуда. Санҷиши мустақили коршиносон гузаронида нашудааст.')}</p>`;
    const showRange=()=>{
      if(!full.open) return;
      const {from,to}=readingRanges(row.meta).find(r=>r.from<=v && v<=r.to);
      full.querySelector('[data-range-body]').innerHTML=Array.from({length:to-from+1},
        (_,i)=>verseHtml(row.number,from+i,verses.get(from+i))).join('');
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
  if(typeof tab==='undefined') return; // Reader bundle may precede app.js.
  const openGuide=event.target.closest('[data-guide-open]');
  if(openGuide){openReadingGuide(openGuide);return;}
  const closeGuide=event.target.closest('[data-guide-close]');
  if(closeGuide){closeGuide.closest('dialog')?.close();return;}
  const guideRetry=event.target.closest('[data-guide-retry]');
  if(guideRetry&&qSelection){const row=quranIndex()[qSelection.index];refreshSurahGuide(guideRetry.closest('.q-reader'),row.number,qSelection.verse);return;}
  const retry=event.target.closest('[data-short-reading-retry]');
  if(retry && qSelection) {
    const row=quranIndex()[qSelection.index];
    refreshShortReading(retry.closest('.q-reader'),row.number,qSelection.verse);
    return;
  }
  const toggle=event.target.closest('.q-fatiha-toggle');
  if(toggle) {
    showFatihaReading=!showFatihaReading;
    toggle.setAttribute('aria-pressed',String(showFatihaReading));
    toggle.textContent=showFatihaReading?qLabel('Скрыть','Пинҳон кардан'):qLabel('Показать','Нишон додан');
    toggle.closest('.q-reader').toggleAttribute('data-fatiha-on',showFatihaReading);
    return;
  }
  const b=event.target.closest('button');
  if(!b) return;
  if('qResume' in b.dataset) { const resume=quranResume(); if(!resume) return; tab='quran';query='';resetQuran(); qSelection={index:quranIndex().indexOf(resume.row),verse:resume.verse}; render(); $('[aria-current="true"]')?.focus(); return; }
  if(b.dataset.qOpenSaved) {
    const ref=quranVerseRef(b.dataset.qOpenSaved);
    if(!ref)return;
    tab='quran';query='';resetQuran();qSelection={index:quranIndex().indexOf(ref.row),verse:ref.verse};render();window.scrollTo(0,0);return;
  }
  if(b.dataset.qBookmark) {
    const key=b.dataset.qBookmark;
    if(!quranVerseRef(key)) return;
    const saved=quranBookmarks(), marked=saved.includes(key);
    if(save('quran_bookmarks_v1',marked?saved.filter(x=>x!==key):[key,...saved])) {
      if(tab==='progress'){render();document.querySelector('.progress-bookmarks')?.focus({preventScroll:true});}
      else {b.setAttribute('aria-pressed',String(!marked));b.textContent=!marked?qLabel('✓ В закладках','✓ Дар хатчӯбҳо'):qLabel('＋ Добавить закладку','＋ Иловаи хатчӯб');}
    }
    return;
  }
  if(tab!=='quran') return;
  const d=b.dataset;
  if('qRetry' in d) return loadCommentary();
  if(d.rangeStart) {
    qSelection={index:qSelection.index,verse:Number(d.rangeStart)};
    render();
    $('[data-range]').open=true;
    $('[data-range-start][aria-pressed=true]').focus();
    return;
  }
  if(d.ayah) {
    const [n,verse]=d.ayah.split(':').map(Number);
    const index=quranIndex().findIndex(r=>r.number===n);
    if(index<0 || !Number.isInteger(verse) || verse<1 || verse>quranIndex()[index].meta.count) return;
    if(d.matchLang) qReturnHit=d.ayah;
    qSelection={index,verse,matchLang:d.matchLang};
  } else if('qList' in d) qSelection=null;
  else if('qClear' in d) { resetQuran(); query=''; }
  else return;
  render();
  const focus=d.ayah?'[aria-current="true"]':'#search';
  $(focus)?.focus({preventScroll:true});
  window.scrollTo(0,0);
});


document.addEventListener('submit',event=>{
  if(event.target.id!=='q-jump-form')return;
  event.preventDefault();
  if(tab!=='quran')return;
  const number=Number($('#q-jump-surah').value),verse=Number($('#q-jump-verse').value);
  const ref=quranVerseRef(number+':'+verse);
  if(!ref)return;
  qSelection={index:quranIndex().indexOf(ref.row),verse:ref.verse};
  render();
  $('.q-topics [aria-current="true"]')?.focus({preventScroll:true});
  window.scrollTo(0,0);
});
document.addEventListener('change',event=>{
  if(event.target.id==='q-jump-surah') {
    const row=quranIndex().find(r=>r.number===Number(event.target.value));
    if(!row)return;
    const input=$('#q-jump-verse');input.max=String(row.meta.count);input.value='1';
    $('#q-jump-hint').textContent=qLabel('Допустимые номера','Рақамҳои мувофиқ')+': 1–'+row.meta.count;
    return;
  }
  if(['q-reader-mode','q-reader-size'].includes(event.target.id)) {
    const prefs=readerPrefs(), field=event.target.id==='q-reader-mode'?'mode':'size';
    const allowed=field==='mode'?['study','compact','arabic']:['small','normal','large'];
    if(!allowed.includes(event.target.value)) return;
    prefs[field]=event.target.value; save('quran_reader',prefs);
    const reader=$('.q-reader'); if(reader) reader.dataset[field==='mode'?'readerMode':'readerSize']=prefs[field]; return;
  }
  if(event.target.id==='q-page') {
    qSelection={index:qSelection.index,verse:Number(event.target.value)};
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
  if(event.target.id==='search' && tab==='quran' && event.key==='Enter' && !event.isComposing) {
    event.preventDefault();
    openSingleResult($('[data-verse-results]'));
  }
});
