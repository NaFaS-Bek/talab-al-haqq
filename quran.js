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
  return `<aside class="q-tools"><details class="q-tools-box" data-reader-tools ${wide?'open':''}><summary><span>${qLabel('Инструменты чтения','Абзорҳои қироат')}</span><span class="q-tools-chevron" aria-hidden="true">⌄</span></summary>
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
    <p class="attribution">${qLabel('Хафс от Асима · приближённая запись с остановкой в конце аята. Она не заменяет арабский текст и занятия с преподавателем.','Ҳафс аз Осим · сабти тахминӣ бо ист дар охири оят. Он ҷойи матни арабӣ ва омӯзиш бо устодро намегирад.')}</p>
    <details class="source-inline"><summary>${qLabel('Как читать обозначения','Тарзи хондани аломатҳо')}</summary>
      ${tips.map(t=>`<p class="bodycopy">${clean(t)}</p>`).join('')}
      <p class="bodycopy">${qLabel('Обычная долгота — 2 счёта. В 1:7 аа⁶ тянется 6 счётов перед двойным л. Во всех семи окончаниях при полной остановке тяните ии (в 1:6 — ыы) на 2, 4 или 6 счётов. После последней согласной гласной нет.','О, ии ва уу дарозии одӣ — 2 ҳаракат аст. Дар 1:7 о⁶ пеш аз л-и дучанд 6 ҳаракат аст. Дар охири ҳар ҳафт оят ҳангоми исти пурра ии-ро 2, 4 ё 6 ҳаракат кашед. Пас аз ҳамсадои охир садонок нест.')}</p>
    <p class="attribution">${isTajik()?'Намунаҳои қоидаи навишти тоҷикӣ (на тасдиқи мустақили ин сабт): <a href="https://shuroiulamo.tj/tj/faq/ids/1066" target="_blank" rel="noopener noreferrer">Маркази исломии Тоҷикистон</a> · <a href="https://quran.tj/surah/1" target="_blank" rel="noopener noreferrer">Quran.tj</a> · <a href="https://islamvoice.net/storage/contents/9067/tg_Education_prayer.pdf#page=8" target="_blank" rel="noopener noreferrer">Омӯзиши намоз</a>':'Пример русской передачи задних гласных, не экспертиза нашей записи: <a href="https://muslim.kz/ru/namaz/man/15" target="_blank" rel="noopener noreferrer">muslim.kz</a>'}</p>
    </details></div>`;
}

// Reviewed editorial pronunciation packs are separate assets and loaded only in the reader.
// Do not derive missing Cyrillic from legacy dua cards, Arabic, or the other language.
const shortReadingFiles = {85:'85',86:'86',87:'87',88:'88',89:'89',90:'90',91:'91',92:'92',93:'93',94:'94-95',95:'94-95',96:'96',97:'97-98',98:'97-98',99:'99-100',100:'99-100',101:'101-102',102:'101-102',103:'103-105',104:'103-105',105:'103-105',106:'106-108',107:'106-108',108:'106-108',109:'109-111',110:'109-111',111:'109-111',112:'112-114',113:'112-114',114:'112-114'};
const shortReadingCounts = {85:22,86:17,87:19,88:26,89:30,90:20,91:15,92:21,93:11,94:8,95:8,96:19,97:5,98:8,99:8,100:11,101:11,102:8,103:3,104:9,105:5,106:4,107:7,108:3,109:6,110:3,111:5,112:4,113:5,114:6};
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
function shortReadingGuide(number) {
  const tips=isTajik() ? [
    'Аломати ‘ айн ва ʼ ҳамза аст. Ҳ барои ҳавои озод, ҳ̣ барои садои миёнаи ҳалқ ва х барои садои خ аст. Ғ ва қ чун дар ғайр ва қалам, ҷ чун дар ҷой. З̱ ва с̱ бо нӯги забон миёни дандонҳо садо медиҳанд; з̱ ҷарангдор ва с̱ беҷаранг. С̣ ғафс аст.',
    'Дар ин сабт о ба алифи дарози арабӣ (ā) ишора мекунад; онро ҳамчун о-и гирдлаб нахонед. Ии ва уу як садои дарозанд. В бо лабҳои гирд, бе расидани дандон ба лаб талаффуз мешавад. Дарозии одӣ ду ҳаракат аст.',
    'Дефис ҷойи ист нест. Ду ҳамсадои яксонро ҳатто бо дефис якҷо нигоҳ доред. Дар «мин шарри» н бо ғуннаи носӣ, бе бархӯрдани пурраи забон, талаффуз мешавад; н-и дучанд низ ғуннаи ду ҳаракат дорад.'
  ] : [
    'Знак ‘ передаёт айн, ʼ — хамзу. Х — лёгкий выдох, х̣ — звук из середины глотки, х̱ — другой, более задний звук خ. К̣ произносится глубже к, г̣ с трением в горле, с̣ — эмфатическое с. З̱ — звонкий, с̱ — глухой межзубный звук. Дж обозначает один согласный.',
    'Аа, ии и уу — одна долгая гласная. Ы рядом с к̣ приближённо передаёт более заднее звучание арабского и, а не отдельный арабский звук ы. В «ху-уа», «куфу-уан», «йу-уа» первый у короткий, следующий у обозначает губной согласный /w/, а не второй слог; обычная долгота — два счёта.',
    'Дефис не означает паузу. Две одинаковые согласные удерживайте слитно. В «мин шарри» н обозначает место ихфа: носовое звучание, без полного смыкания для н. Удвоенный н произносится с гунной, два счёта.'
  ];
  const additional=number>=85&&number<=111;
  const ending=number===85?qLabel(
    'Перед последней согласной во всех 22 аятах долгота ии или уу на 2, 4 или 6 счётов при остановке. В 85:11 тонкое р без калькаля, в 85:22 з̣ (ظ) без калькаля; в остальных аятах конечная согласная с калькаля, без добавочной гласной.',
    'Дар ҳамаи 22 оят ҳангоми ист ии ё уу пеш аз ҳамсадои охир 2, 4 ё 6 ҳаракат шуда метавонад. Дар 85:11 р-и борик бе қалқала, дар 85:22 з̣ (ظ) бе қалқала; дар оятҳои дигар ҳамсадои охир бо қалқала, бе садоноки иловагӣ.'
  ):number===86?qLabel(
    'В 86:1–3 и 5–7 конечное к̣ или б с калькаля; в 86:4 конечное з̣ (ظ) без калькаля. В 86:8–10 тонкое р, в 86:11–12 айн, в 86:13–14 л, без конечной гласной. В 86:15–17 вместо танвина долгий а на два счёта.',
    'Дар 86:1–3 ва 5–7 қ ё б-и охир бо қалқала; дар 86:4 з̣ (ظ) бе қалқала. Дар 86:8–10 р-и борик, дар 86:11–12 айн, дар 86:13–14 л, бе садоноки охир. Дар 86:15–17 ба ҷойи танвин алифи дароз (о дар ин сабт) ду ҳаракат.'
  ):number===87?qLabel(
    'Во всех 19 аятах при полной остановке конечный долгий а на два счёта. Если читать без остановок между аятами, долгота может измениться.',
    'Дар ҳамаи 19 оят ҳангоми исти пурра алифи дарози охир (о дар ин сабт) ду ҳаракат аст. Ҳангоми қироати пайваста миёни оятҳо дарозӣ метавонад тағйир ёбад.'
  ):number===88?qLabel(
    'В 88:1–5 и 8–16 при остановке конечная та-марбута звучит как лёгкое х (ه), без гласной и танвина. В 88:6–7 перед конечным айн долгота ии или уу на 2, 4 или 6 счётов. В 88:17–20 остановка на т без калькаля. В 88:21–22 р тонкое, в 88:23–24 твёрдое. В 88:25–26 м без добавочной гласной.',
    'Дар 88:1–5 ва 8–16 ҳангоми ист то-марбутаи охир ҳамчун ҳ-и сабук (ه), бе садонок ва танвин. Дар 88:6–7 ии ё уу пеш аз айни охир 2, 4 ё 6 ҳаракат шуда метавонад. Дар 88:17–20 ист дар т бе қалқала. Дар 88:21–22 р борик, дар 88:23–24 ғафс. Дар 88:25–26 м бе садоноки иловагӣ.'
  ):number===89?qLabel(
    'В 89:1–3 конечное р твёрдое, в 89:5 тонкое; в 89:4 допускаются оба варианта, тонкое предпочтительно по указанному пособию. В 89:6–14 и 17–18 при остановке долгота перед последней согласной 2, 4 или 6 счётов. В 89:6–14 есть конечная калькаля, в 89:25–26 на д тоже. В 89:15–16 конечное н без и, в 89:19–23 долгий а на два счёта, в 89:24 и 29–30 долгий ии на два, в 89:27–28 та-марбута звучит как лёгкое х.',
    'Дар 89:1–3 р-и охир ғафс, дар 89:5 борик; дар 89:4 ҳар ду тарз ҷоизанд, борик аз рӯйи дастури зикршуда афзал аст. Дар 89:6–14 ва 17–18 ҳангоми ист дарозии пеш аз ҳамсадои охир 2, 4 ё 6 ҳаракат. Дар 89:6–14 қалқалаи охир, дар 89:25–26 низ дар д. Дар 89:15–16 н бе и, дар 89:19–23 алифи дароз ду ҳаракат, дар 89:24 ва 29–30 ии-и дароз ду ҳаракат, дар 89:27–28 то-марбута ҳамчун ҳ-и сабук талаффуз мешавад.'
  ):number===90?qLabel(
    'В 90:1–5 и 7 при остановке конечное д с калькаля. В 90:6 вместо танвина долгий а на два счёта. В 90:8–10 остановка на н после сочетания ай (мадд лин); в 90:11–20 конечная та-марбута произносится как лёгкое х (ه), без гласной и танвина.',
    'Дар 90:1–5 ва 7 ҳангоми ист д-и охир бо қалқала. Дар 90:6 ба ҷойи танвин алифи дароз (о дар ин сабт) ду ҳаракат. Дар 90:8–10 ист дар н пас аз ай (мадди лин); дар 90:11–20 то-марбутаи охир ҳамчун ҳ-и сабук (ه), бе садонок ва танвин талаффуз мешавад.'
  ):number===91?qLabel(
    'Все 15 аятов при полной остановке заканчиваются на лёгкое х (ه) с долгим а на два счёта. Предыдущее долгое а также на два счёта; произносите согласный между гласными. При чтении без остановки между аятами долгота может измениться.',
    'Ҳар 15 оят ҳангоми исти пурра бо ҳ-и сабук (ه) ва алифи дароз (о дар ин сабт) ба ду ҳаракат анҷом меёбад. Алифи дарози пеш аз ҳ низ ду ҳаракат аст; ҳамсадоро миёни садонокҳо талаффуз кунед. Дар қироати пайваста миёни оятҳо дарозӣ метавонад тағйир ёбад.'
  ):number===92?qLabel(
    'Все 21 аят при полной остановке заканчиваются долгим а на два счёта. При чтении без остановок между аятами долгота может измениться; не склеивайте строки механически.',
    'Ҳар 21 оят ҳангоми исти пурра бо алифи дароз (о дар ин сабт) ба ду ҳаракат анҷом меёбад. Ҳангоми қироати пайваста миёни оятҳо дарозӣ метавонад тағйир ёбад; сатрҳоро танҳо ба ҳам напайвандед.'
  ):number===93?qLabel(
    'В 93:1–8 при полной остановке конечный долгий а на два счёта. В 93:9–10 остановка на твёрдом р, в 93:11 на глухом межзубном с̱, без добавочной гласной. В 93:7 знак ⁶ означает обязательные шесть счётов долгого а перед лл, а не произносимую цифру.',
    'Дар 93:1–8 ҳангоми исти пурра алифи дарози охир (о дар ин сабт) ду ҳаракат аст. Дар 93:9–10 ист дар р-и ғафс, дар 93:11 дар с̱-и бесадои байни дандонҳо, бе садоноки иловагӣ. Дар 93:7 ⁶ шаш ҳаракати ҳатмии алифи дароз пеш аз лл аст, рақам талаффуз намешавад.'
  ):number===94?qLabel(
    'В 94:1–4 остановка на к без калькаля и без добавочной гласной. В 94:5–6 вместо танвина долгий а на два счёта. В 94:7–8 конечное б с калькаля, без добавочной гласной.',
    'Дар 94:1–4 ист дар к бе қалқала ва садоноки иловагӣ. Дар 94:5–6 ба ҷойи танвин алифи дароз (о дар ин сабт) ду ҳаракат. Дар 94:7–8 б-и охир бо қалқала, бе садоноки иловагӣ.'
  ):number===95?qLabel(
    'При остановке в 95:1 и 95:6 долгота уу перед н на 2, 4 или 6 счётов; в остальных аятах ии на 2, 4 или 6 счётов перед н, кроме 95:4, где последняя согласная м. Танвин и конечная гласная отпадают.',
    'Ҳангоми ист дар 95:1 ва 95:6 уу-и дароз пеш аз н 2, 4 ё 6 ҳаракат; дар дигар оятҳо ии пеш аз н 2, 4 ё 6 ҳаракат, ба ҷуз 95:4, ки ҳамсадои охир м аст. Танвин ва садоноки охир ҳазф мешаванд.'
  ):number===96?qLabel(
    'При остановке в 96:1–2 конечное к̣ с калькаля, в 96:3–5 — м без гласной. В 96:6–14 конечное долгое а на два счёта. В 96:15–16 и 18 та-марбута при остановке звучит как лёгкое х (ه), в 96:17 конечное местоименное ه также без гласной и удлинения. В 96:19 конечное б с калькаля; знак земного поклона ۩ не произносится.',
    'Ҳангоми ист дар 96:1–2 қ-и охир бо қалқала, дар 96:3–5 м бе садонок. Дар 96:6–14 алифи дарози охир (о дар ин сабт) ду ҳаракат аст. Дар 96:15–16 ва 18 то-марбутаи охир ҳамчун ҳ-и сабук (ه) талаффуз мешавад, дар 96:17 ҳ-и замир низ бе садонок ва дарозӣ аст. Дар 96:19 б-и охир бо қалқала; аломати саҷда ۩ хонда намешавад.'
  ):number===97?qLabel(
    'Все пять аятов Аль-Кадр при остановке заканчиваются на р без добавочной гласной. В 97:1–3 на д перед р внутри слова малая калькаля, в 97:5 — на т̣ и дж внутри слов.',
    'Ҳар панҷ ояти Ал-Қадр ҳангоми ист бо р, бе садоноки иловагӣ, анҷом меёбад. Дар 97:1–3 д пеш аз р дар дохили калима бо қалқалаи хурд аст, дар 97:5 бошад т̣ ва ҷ дар дохили калима.'
  ):number===98?qLabel(
    'В 98:1–7 при полной остановке конечная та-марбута произносится как лёгкое х (ه), без гласной и танвина, в том числе в 98:2. В 98:8 конечное местоименное ه также без гласной и удлинения.',
    'Дар 98:1–7 ҳангоми исти пурра то-марбутаи охир ҳамчун ҳ-и сабук (ه), бе садонок ва танвин талаффуз мешавад, аз ҷумла дар 98:2. Дар 98:8 ҳ-и замир дар охир низ бе садонок ва дарозӣ аст.'
  ):number===99?qLabel(
    'В 99:1–5 при остановке сохраняется конечный долгий а на два счёта. В 99:6 остановка на м; в 99:7–8 на лёгкое х (ه), без добавочной гласной.',
    'Дар 99:1–5 ҳангоми ист алифи дарози охир (о дар ин сабт) ду ҳаракат нигоҳ дошта мешавад. Дар 99:6 ист дар м, дар 99:7–8 дар ҳ-и сабук (ه), бе садоноки иловагӣ.'
  ):number===100?qLabel(
    'В 100:1–5 при остановке вместо танвина произносится долгий а на два счёта. В 100:6–8 долгота перед д на 2, 4 или 6 счётов, затем д с калькаля. В 100:9–11 те же возможные долготы перед р; в 100:9–10 р твёрдое, в 100:11 тонкое.',
    'Дар 100:1–5 ҳангоми ист ба ҷойи танвин алифи дароз (о дар ин сабт) ду ҳаракат талаффуз мешавад. Дар 100:6–8 дарозии пеш аз д 2, 4 ё 6 ҳаракат шуда метавонад, сипас д бо қалқала. Дар 100:9–11 дарозии пеш аз р низ 2, 4 ё 6 ҳаракат: дар 100:9–10 р ғафс, дар 100:11 борик аст.'
  ):number===101?qLabel(
    'При остановке в 101:1–3, 7, 9 и 11 конечная та-марбута произносится как лёгкое х (ه), без гласной и танвина. В 101:6 и 8 местоименное ه также без гласной, в 101:10 конечное هْ — особый знак остановки, не та-марбута. В 101:4–5 долгое уу перед последней согласной на 2, 4 или 6 счётов.',
    'Дар 101:1–3, 7, 9 ва 11 ҳангоми ист то-марбутаи охир ҳамчун ҳ-и сабук (ه), бе садонок ва танвин талаффуз мешавад. Дар 101:6 ва 8 ҳ-и замир низ бе садонок, дар 101:10 هْ-и охир аломати махсуси ист аст, на то-марбута. Дар 101:4–5 уу-и дароз пеш аз ҳамсадои охир 2, 4 ё 6 ҳаракат шуда метавонад.'
  ):number===102?qLabel(
    'В 102:1 при остановке конечное р после у твёрдое, в 102:2 после и тонкое. В 102:3–8 долгота перед последним н или м может составлять 2, 4 или 6 счётов. После последней согласной гласной нет.',
    'Дар 102:1 ҳангоми ист р-и охир пас аз у ғафс, дар 102:2 пас аз и борик аст. Дар 102:3–8 дарозии пеш аз н ё м-и охир 2, 4 ё 6 ҳаракат шуда метавонад. Пас аз ҳамсадои охир садонок нест.'
  ):number===103?qLabel(
    'Все три аята Аль-Аср при остановке заканчиваются на твёрдое р. Не вставляйте гласную между последними согласными; в 103:3 на б перед р малая калькаля.',
    'Ҳар се ояти Ал-Аср ҳангоми ист бо р-и ғафс анҷом меёбад. Миёни ҳамсадоҳои охир садонок илова накунед; дар 103:3 б пеш аз р бо қалқалаи хурд аст.'
  ):number===104?qLabel(
    'При остановке в 104:1, 104:4–9 конечная та-марбута произносится как лёгкое х (ه), без конечной гласной и танвина. В 104:2–3 на конце исходное ه, также без гласной. В 104:4 перед б н переходит в скрытое м с гунной (икляб).',
    'Ҳангоми ист дар 104:1, 104:4–9 то-марбутаи охир ҳамчун ҳ-и сабук (ه), бе садонок ва танвин талаффуз мешавад. Дар 104:2–3 ҳ-и аслӣ дар охир аст, низ бе садонок. Дар 104:4 н пеш аз б ба м-и пинҳон бо ғунна мегузарад (иқлоб).'
  ):number===105?qLabel(
    'Все пять аятов Аль-Филь заканчиваются на л; при остановке долгота перед л на 2, 4 или 6 счётов: ии в 105:1–4, уу в 105:5. После л гласной нет.',
    'Ҳар панҷ ояти Ал-Фил бо л ба анҷом мерасад; ҳангоми ист дарозии пеш аз л 2, 4 ё 6 ҳаракат шуда метавонад: ии дар 105:1–4, уу дар 105:5. Пас аз л садонок нест.'
  ):number===106?qLabel(
    'При остановке в 106:1–3 сохраняется ай, в 106:4 — ау. Мягкое сочетание (мадд лин) допускается тянуть на 2, 4 или 6 счётов, не превращая его в долгий а, и или у. После последней согласной гласной и танвина нет.',
    'Ҳангоми ист дар 106:1–3 ай, дар 106:4 ав нигоҳ дошта мешавад. Садои нарм (мадди лин) 2, 4 ё 6 ҳаракат шуда метавонад; онро ба о, и ё у-и дароз табдил надиҳед. Пас аз ҳамсадои охир садонок ва танвин нест.'
  ):number===107?qLabel(
    'Во всех семи аятах Аль-Маун при остановке допускается долгота перед последней согласной на 2, 4 или 6 счётов: ии в 107:1–4, уу в 107:5–7. После неё гласной нет.',
    'Дар ҳар ҳафт ояти Ал-Моун ҳангоми ист дарозии пеш аз ҳамсадои охир 2, 4 ё 6 ҳаракат шуда метавонад: ии дар 107:1–4, уу дар 107:5–7. Пас аз ҳамсадои охир садонок нест.'
  ):number===108?qLabel(
    'Все три аята Аль-Каусар заканчиваются на р без добавочной гласной. В 108:1 сочетание ау внутри слова не растягивается как при остановке в 106:4.',
    'Ҳар се ояти Ал-Кавсар бо р, бе садоноки иловагӣ, анҷом меёбад. Дар 108:1 ав дар дохили калима мисли ав ҳангоми ист дар 106:4 дароз карда намешавад.'
  ):number===109?qLabel(
    'В 109:1, 109:2 и 109:6 при остановке допускается долгота перед н на 2, 4 или 6 счётов. В 109:3 и 109:5 конечное д с калькаля; в 109:4 остановка на м без добавочной гласной.',
    'Дар 109:1, 109:2 ва 109:6 ҳангоми ист садоноки дароз пеш аз н 2, 4 ё 6 ҳаракат шуда метавонад. Дар 109:3 ва 109:5 д-и охир бо қалқала; дар 109:4 ист дар м, бе садоноки иловагӣ.'
  ):number===110?qLabel(
    'В 110:1 остановка на х̣ без калькаля. В 110:2 и 110:3 при остановке вместо танвина произносится долгий а на два счёта. В 110:3 выбрано связное чтение внутри аята.',
    'Дар 110:1 ист дар ҳ̣, бе қалқала. Дар 110:2 ва 110:3 ҳангоми ист ба ҷойи танвин алифи дароз (о дар ин сабт) ду ҳаракат талаффуз мешавад. Дар 110:3 қироати пайваста дар дохили оят интихоб шудааст.'
  ):number===111?qLabel(
    'В 111:1–4 конечное б с калькаля; в 111:1 удвоенное бб удерживается перед одним отчётливым отскоком. В 111:5 конечное д с калькаля. После последней согласной гласной нет.',
    'Дар 111:1–4 б-и охир бо қалқала; дар 111:1 бб-и дучанд бо як ҷаҳиши возеҳ талаффуз мешавад. Дар 111:5 д-и охир бо қалқала. Пас аз ҳамсадои охир садонок нест.'
  ):number===114?qLabel(
    'В конце всех шести аятов Ан-Нас при остановке допускается долгота перед с на 2, 4 или 6 счётов. После с гласная не добавляется.',
    'Дар охири ҳар шаш ояти Ан-Нос ҳангоми ист садоноки дароз пеш аз с 2, 4 ё 6 ҳаракат шуда метавонад. Пас аз с садонок илова нашавад.'
  ):qLabel(
    'При остановке в конце этих аятов произносится калькаля (отскок согласного), без добавочной гласной.',
    'Ҳангоми ист дар охири ин оятҳо қалқала (ҷаҳиши ҳамсадо) талаффуз мешавад, бе садоноки иловагӣ.'
  );
  return `<div class="q-fatiha-hint">
    <p class="attribution">${qLabel('Хафс от Асима · приближённая редакционная запись с остановкой в конце каждого аята. Не заменяет арабский текст, слушание и занятия с преподавателем. Независимая экспертная и слуховая проверка ещё не проведена.','Ҳафс аз Осим · сабти тахминии таҳрирӣ бо ист дар охири ҳар оят. Ҷойи матни арабӣ, шунидан ва омӯзиш бо устодро намегирад. Санҷиши мустақили коршиносон ва санҷиш аз рӯйи шунидани қироат ҳанӯз гузаронида нашудааст.')}</p>
    <details class="source-inline"><summary>${qLabel('Как читать обозначения','Тарзи хондани аломатҳо')}</summary>
      ${tips.map(t=>`<p class="bodycopy">${clean(t)}</p>`).join('')}
      <p class="bodycopy">${clean(ending)}</p>
      ${additional?`<p class="bodycopy">${qLabel('Т̣ и д̣ — эмфатические согласные. Для д̣ важна работа края языка у верхних коренных зубов. Редакционные обозначения: ⁴ после долгой гласной (например, аа или ии) означает всего четыре счёта долготы перед хамзой (выбранный вариант по пути аш-Шатыбийи, также допускается пять). Не произносите цифру. У̯-у̯ в 110:3 — удвоенный губной согласный /w/, не долгий уу. ⁿ в 104:2, 106:4 и 111:1 обозначает гунну при слиянии танвина с /w/ на два счёта, а не отдельный н. ‘-‘ в 107:2 — удвоенный айн без вставной гласной.','Т̣ ва д̣ ҳамсадоҳои ғафсанд. Барои д̣ канори забон ба дандонҳои курсии боло мерасад. Аломатҳои таҳрирӣ: ⁴ пас аз садоноки дароз (масалан, о ё ии) яъне дарозии умумӣ чор ҳаракат пеш аз ҳамза (варианти интихобшуда аз тариқи Шотибия, панҷ ҳаракат низ ҷоиз аст). Рақам хонда намешавад. В-в дар 110:3 як ҳамсадои дучанди лабӣ /w/ аст, на садоноки дарози уу. ⁿ дар 104:2, 106:4 ва 111:1 ғуннаи ду ҳаракат ҳангоми идғоми танвин бо /w/ аст, на н-и алоҳида. ‘-‘ дар 107:2 айни дучанд аст, бе садоноки иловагӣ.')}</p><p class="attribution">${qLabel('Правило мадда','Қоидаи мадд')}: <a href="https://d1.islamhouse.com/data/en/ih_books/single2/en_Tajweed_Rules_of_the_Quran_Part_01.pdf#page=71" target="_blank" rel="noopener noreferrer">Tajweed Rules of the Qur’an (IslamHouse)</a></p>`:''}
      ${number===85?`<p class="bodycopy">${qLabel('В 85:16 два знака ‘‘ обозначают один удвоенный айн, а не кавычки и не хамзу. В 85:22 з̣ — тяжёлый звонкий межзубный ظ. При остановке в 85:20 и 22 надстрочное мим не создаёт конечное м: это знак икляба при соединении. Внутри 85:9 разрешена остановка после «…уа-л-ʼард̣ы» (при остановке «…уа-л-ʼард̣»), в 85:11 после «…анхаару» (при остановке «…анхаар»); в основных строках выбрано продолжение.','Дар 85:16 ду аломати ‘‘ як айни дучандро нишон медиҳанд, на нохунак ё ҳамзаро. Дар 85:22 з̣ — ظ-и ғафси садодори байни дандонҳо. Ҳангоми ист дар 85:20 ва 22 мими хурд м-и охир намесозад: ин аломати иқлоб ҳангоми пайвастшавӣ аст. Дар 85:9 пас аз «…ва-л-ʼард̣и» ист ҷоиз аст («…ва-л-ʼард̣»), дар 85:11 пас аз «…анҳору» («…анҳор»); дар сатрҳои асосӣ қироати пайваста интихоб шудааст.')}</p><p class="attribution"><a href="https://corpus.quran.com/documentation/pausemarks.jsp" target="_blank" rel="noopener noreferrer">Quranic Arabic Corpus</a></p>`:''}
      ${number===86?`<p class="bodycopy">${qLabel('В 86:4–5 з̣ обозначает тяжёлый звонкий межзубный ظ, отличный от з̱ (ذ) и д̣ (ض). В 86:10 «к̣у-у̯у̯атиⁿ»: после к̣ короткое у, затем один удержанный губной согласный /w/; два знака у̯ не являются долгой гласной. ⁿ обозначает гунну при слиянии со следующим /w/. В 86:17 при полной остановке нет конечных н и м, вместо танвина долгий а на два счёта.','Дар 86:4–5 з̣ аломати ظ-и ғафси садодори байни дандонҳо аст, аз з̱ (ذ) ва д̣ (ض) фарқ мекунад. Дар 86:10 «қувватиⁿ»: пас аз қ у-и кӯтоҳ, сипас як ҳамсадои дучанди лабии /w/ бе расидани лаб ба дандон. ⁿ ғуннаи идғом бо /w/-и баъдӣ аст. Дар 86:17 ҳангоми исти пурра н ва м-и охир нестанд, ба ҷойи танвин алифи дароз ду ҳаракат аст.')}</p><p class="attribution"><a href="https://khzanah.com/books/12754/text/ar/3" target="_blank" rel="noopener noreferrer">العميد في علم التجويد</a></p>`:''}
      ${number===87?`<p class="bodycopy">${qLabel('В 87:2 «фасау-уаа» содержит удвоенное согласное /w/ (обе у по сторонам дефиса согласные), не долгий уу. В 87:16 н перед й внутри одного слова «дунйаа» произносится ясно, в отличие от слияния в 87:10. В 87:7 знак ۚ в издании quran.ai допускает остановку после имени Аллаха: «…ллаах» без у, затем отдельное начало «ʼиннахуу…». В основной строке выбрано продолжение.','Дар 87:2 «фасавво» як ҳамсадои дучанди лабии /w/ дорад, бе расидани лаб ба дандон. Дар 87:16 н пеш аз й дар дохили «дунйо» равшан аст, бар хилофи идғоми 87:10. Дар 87:7 аломати ۚ дар нашри quran.ai ист пас аз номи Аллоҳро ҷоиз медонад: «…ллоҳ» бе у, баъд оғози ҷудогона «ʼиннаҳуу…». Дар сатри асосӣ қироати пайваста интихоб шудааст.')}</p><p class="attribution"><a href="https://www.islamarchive.cc/ketab_content/1417/p-22" target="_blank" rel="noopener noreferrer">العميد في علم التجويد</a> · <a href="https://corpus.quran.com/documentation/pausemarks.jsp" target="_blank" rel="noopener noreferrer">Quranic Arabic Corpus</a></p>`:''}
      ${number===88?`<p class="bodycopy">${qLabel('В 88:2,8 начальное У̯у — губной согласный /w/, за ним короткое у, не долгий уу. При самостоятельном начале 88:6,7,9,11,22 л одиночное, так как танвин предыдущего аята не произносится при остановке. В 88:17 з̣ обозначает ظ. В 88:22 читается с̣ (ص) по пути аш-Шатыбийи.','Дар 88:2,8 Ву — ҳамсадои лабии /w/ ва пас аз он у-и кӯтоҳ, на уу-и дароз. Ҳангоми оғози ҷудогонаи 88:6,7,9,11,22 л якка аст, зеро танвини ояти пешин ҳангоми ист талаффуз намешавад. Дар 88:17 з̣ аломати ظ аст. Дар 88:22 с̣ (ص) аз тариқи Шотибия хонда мешавад.')}</p><p class="attribution"><a href="https://drive.uqu.edu.sa/_/bhlehyani/files/الواضح%20في%20أحكام%20التجويد-%20القضاة.pdf#page=175" target="_blank" rel="noopener noreferrer">الواضح في أحكام التجويد</a></p>`:''}
      ${number===89?`<p class="bodycopy">${qLabel('В 89:4 при полной остановке в «йаср» допустимы тонкое и утолщённое р; тонкий вариант предпочтителен согласно пособию Атыйи Кабиля Насра. Не добавляйте и или мягкий знак. В 89:15 «на‘‘ама» — один удержанный удвоенный айн, не две хамзы. В 89:18 внутри «тах̣аа⁶д̣д̣ууна» аа перед удвоенным ض обязательно на шесть счётов, отдельно от конечной долготы. В 89:17 знак ۖ после «Каллаа» предпочитает продолжение; в 89:23 ۚ позволяет остановиться на «би-джаханнам» без а и затем начать «йаумаʼиз̱и…». Основная строка дана без остановки.','Дар 89:4 ҳангоми исти пурра дар «йаср» р-и борик ва ғафс ҷоизанд; тарзи борик аз рӯйи дастури Атийя Қобил Наср афзал аст. И ё аломати нармӣ илова накунед. Дар 89:15 «на‘‘ама» як айни дучанд аст, на ду ҳамза. Дар 89:18 дохили «таҳ̣о⁶д̣д̣ууна» о пеш аз ض-и дучанд ҳатман шаш ҳаракат аст, ҷудо аз дарозии охир. Дар 89:17 ۖ пас аз «Калло» идомаро афзал медонад; дар 89:23 ۚ ист дар «би-ҷаҳаннам» бе а ва баъд оғоз «йавмаʼиз̱и…» ҷоиз аст. Сатри асосӣ пайваста аст.')}</p><p class="attribution"><a href="https://khzanah.com/books/7311/text/ar/10" target="_blank" rel="noopener noreferrer">غاية المريد في علم التجويد</a> · <a href="https://corpus.quran.com/documentation/pausemarks.jsp" target="_blank" rel="noopener noreferrer">Quranic Arabic Corpus</a></p>`:''}
      ${number===90?`<p class="bodycopy">${qLabel('В 90:8–10 последнее ай при остановке допускает удлинение (мадд лин). В 90:8 речь только о втором ай. Кратчайший вариант в пособиях объясняется по-разному: два счёта или сохранение сочетания как при связном чтении; также допускаются четыре и шесть счётов. В записи нет числовой пометы. Не превращайте ай в другой долгий гласный; точную длительность изучайте с преподавателем.','Дар 90:8–10 ай-и охир ҳангоми ист метавонад дароз шавад (мадди лин). Дар 90:8 фақат ай-и дуюм дар назар аст. Варианти кӯтоҳтаринро дар китобҳо гуногун мефаҳмонанд: ду ҳаракат ё нигоҳ доштани ай мисли қироати пайваста; чор ва шаш ҳаракат низ ҷоизанд. Дар сабт рақам нест. Ай-ро ба садоноки дигари дароз табдил надиҳед; дарозии дақиқро бо устод омӯзед.')}</p><p class="attribution">${qLabel('Различные объяснения кратчайшего мадда лин','Шарҳҳои гуногуни кӯтоҳтарин мадди лин')}: <a href="https://khzanah.com/books/7311/text/ar/7" target="_blank" rel="noopener noreferrer">غاية المريد في علم التجويد</a></p>`:''}
      ${number===91?`<p class="bodycopy">${qLabel('В 91:7 и 91:14 «сау-уаа» обозначает удержанный удвоенный губной согласный /w/ перед долгим а, не гласное уу и не два слога. Обе у по сторонам дефиса здесь согласные. В 91:7 ⁿ отдельно обозначает носовое слияние танвина с /w/ на два счёта, а не самостоятельное н. В 91:14 две разные гунны: скрытое м перед б, затем икляб н перед б.','Дар 91:7 ва 91:14 «савво» як ҳамсадои дучанди лабии /w/ пеш аз алифи дароз аст: лабҳо гирд мешаванд, ба дандон намерасанд. Вв-ро ҳамчун садонок ё ду ҳиҷо нахонед. Дар 91:7 ⁿ ғуннаи ду ҳаракат ҳангоми идғоми танвин бо /w/ аст, на н-и алоҳида. Дар 91:14 ду ғуннаи ҷудогона аст: м-и пинҳон пеш аз б ва иқлоби н пеш аз б.')}</p><p class="attribution">${qLabel('Правила скрытия и гуна','Қоидаҳои ихфо ва ғунна')}: <a href="https://khzanah.com/books/7311/text/ar/5" target="_blank" rel="noopener noreferrer">غاية المريد في علم التجويد</a></p>`:''}
      ${number===92?`<p class="bodycopy">${qLabel('В 92:14 з̣з̣ обозначает один удержанный удвоенный тяжёлый звонкий межзубный ظّ без промежуточной гласной; не путайте его с з̱з̱ (ذّ), обычным з (ز) и д̣ (ض). В 92:11 после местоименного х перед хамзой выбранная долгота уу⁴ составляет четыре счёта, а в 92:7, 10, 18, 19 при соединении после х уу на два. В 92:8 н перед б переходит в скрытое м с гунной.','Дар 92:14 з̣з̣ як ҳамсадои дучанди ғафси садодори байни дандонҳо ظّ аст, бе садонок дар миён; бо з̱з̱ (ذّ), з (ز) ва д̣ (ض) омехта накунед. Дар 92:11 пас аз ҳ-и замир пеш аз ҳамза уу⁴ чор ҳаракат аст, дар 92:7, 10, 18, 19 ҳангоми пайвастшавӣ пас аз ҳ уу ду ҳаракат аст. Дар 92:8 н пеш аз б ба м-и пинҳон бо ғунна мегузарад.')}</p><p class="attribution">${qLabel('Различение ض и ظ и правила местоименного ه','Фарқи ض ва ظ ва қоидаҳои ҳ-и замир')}: <a href="https://khzanah.com/books/38104/text/ar/6" target="_blank" rel="noopener noreferrer">الميزان في أحكام تجويد القرآن</a> · <a href="https://khzanah.com/books/7311/text/ar/13" target="_blank" rel="noopener noreferrer">غاية المريد في علم التجويد</a></p>`:''}
      ${number===93?`<p class="bodycopy">${qLabel('В 93:5 т̣ыы приблизительно обозначает один долгий арабский и после тяжёлого ط, не отдельную русскую гласную ы. В 93:6 два долгих а разделены губным согласным /w/; у перед вторым аа не создаёт ещё одного слога. В 93:9 на к̣ перед х малая калькаля, в 93:10 н перед х звучит ясно.','Дар 93:5 т̣ии як и-и дарози арабӣ пас аз ط-и ғафс аст. Дар 93:6 ду алифи дарозро ҳамсадои лабии /w/ ҷудо мекунад: в бе расидани лаб ба дандон, о бе гирд кардани лабҳо. Дар 93:9 қ пеш аз ҳ бо қалқалаи хурд, дар 93:10 н пеш аз ҳ равшан талаффуз мешавад.')}</p><p class="attribution">${qLabel('Обязательная долгота перед удвоением','Дарозии ҳатмӣ пеш аз ҳамсадои дучанд')}: <a href="https://khzanah.com/books/7311/text/ar/7" target="_blank" rel="noopener noreferrer">غاية المريد في علم التجويد</a></p>`:''}
      ${number===94?`<p class="bodycopy">${qLabel('В 94:3 з̣ — редакционное обозначение тяжёлого звонкого межзубного ظ: кончик языка у верхних резцов. Не путать с обычным з (ز), з̱ (ذ) или д̣ (ض, работает край языка у верхних коренных зубов). Между ض и ظ в этом аяте не добавляйте паузу или звук.','Дар 94:3 з̣ аломати таҳририи ظ-и ғафси садодори байни дандонҳост: нӯги забон назди дандонҳои пеши боло. Бо з (ز), з̱ (ذ) ё д̣ (ض, канори забон назди дандонҳои курсии боло) омехта накунед. Миёни ض ва ظ дар ин оят ист ё садои иловагӣ накунед.')}</p><p class="attribution">${qLabel('Различение ض и ظ (не подтверждение нашей записи)','Фарқи ض ва ظ (на тасдиқи сабти мо)')}: <a href="https://khzanah.com/books/38104/text/ar/6" target="_blank" rel="noopener noreferrer">الميزان في أحكام تجويد القرآن</a></p>`:''}
      ${number===96?`<p class="bodycopy"><strong>${qLabel('Особенности 96:15–16','Хусусиятҳои 96:15–16')}</strong></p><p class="bodycopy">${qLabel('Основные строки записаны с полной остановкой. Если читать без остановки между аятами, окончания меняются; простое склеивание строк неверно. Ниже только фрагменты связного чтения, не добавляйте их к строкам с остановкой.','Сатрҳои асосӣ бо исти пурра сабт шудаанд. Агар байни оятҳо бе ист қироат кунед, анҷоми калимаҳо тағйир меёбад; сатрҳоро танҳо ба ҳам пайвастан дуруст нест. Поён фақат порчаҳои қироати пайваста аст, онҳоро ба сатрҳои бо ист илова накунед.')}</p><ul class="bodycopy">${(isTajik()?[
        '96:15 → 96:16: …би-н-нос̣и-йати нос̣и-йатин коз̱ибатин… . Дар охири 96:15 т бо и-и кӯтоҳ, бе танвин; н-и аввали 96:16 якка аст.',
        '96:16 → 96:17: …хот̣иʼатин фал-йад‘у… . Н-и танвин пеш аз ф пинҳон бо ғунна аст.',
        'Дар 96:15 ланасфа‘ам би-… н-и сабуки таъкид пеш аз б ба м-и пинҳон бо ғунна мегузарад (иқлоб). Н-н дар калимаи баъдӣ ғуннаи алоҳида аст. Инро ҳамчун ҷои исти дохили оят пешниҳод намекунем.'
      ]:[
        '96:15 → 96:16: …би-н-наас̣ы-йати наас̣ы-йатин кааз̱ибатин… . В конце 96:15 т с кратким и без танвина, в начале 96:16 одинарное н.',
        '96:16 → 96:17: …х̱аат̣ыʼатин фал-йад‘у… . Н танвина перед ф скрывается с гунной.',
        'В 96:15 ланасфа‘ам би-… облегчённый нун усиления перед б переходит в скрытое м с гунной (икляб). Н-н в следующем слове — отдельная гунна. Это не предлагаемое место остановки внутри аята.'
      ]).map(t=>`<li>${clean(t)}</li>`).join('')}</ul><p class="attribution">${qLabel('Грамматика и правило остановки (не подтверждение нашей записи)','Грамматика ва қоидаи ист (на тасдиқи сабти мо)')}: <a href="https://corpus.quran.com/grammar.jsp?chapter=96&amp;verse=15" target="_blank" rel="noopener noreferrer">Quranic Arabic Corpus</a> · <a href="https://islamhouse.com/ar/books/394886" target="_blank" rel="noopener noreferrer">IslamHouse</a></p>`:''}
      ${number===98?`<p class="bodycopy"><strong>${qLabel('Если нужно сделать паузу в длинном аяте','Агар дар ояти дароз ист кардан лозим шавад')}</strong></p><p class="bodycopy">${qLabel('В строках выбран вариант связного чтения. Ниже только четыре отдельно отмеченных в издании Хафса quran.ai места. В исходном арабском файле проекта эти знаки отсутствуют; текст не изменён. Остальные места вдоха и возобновления чтения нужно изучать с преподавателем.','Дар сатрҳо қироати пайваста интихоб шудааст. Поён танҳо чор ҷои аломатгузоришуда дар нашри Ҳафс аз quran.ai оварда шудааст. Дар файли арабии лоиҳа ин аломатҳо нестанд; матн тағйир наёфтааст. Дигар ҷойҳои ист ва оғози қироатро бо устод омӯзед.')}</p><ul class="bodycopy">${(isTajik()?[
        '98:5 пас аз «закота» (ۚ): агар ист кунед — «закоҳ», баъд «ва-з̱олика».',
        '98:6 пас аз «фииҳо⁴» (ۚ): ҳангоми ист «фииҳо» бо о-и ду ҳаракат, баъд «ʼуло⁴ʼика».',
        '98:8 пас аз «ʼабада» (ۖ): пайваста хондан афзал аст. Агар ист кунед — «ʼабадо» (ду ҳаракат), баъд «рад̣и-йа» бо р-и якка.',
        '98:8 пас аз «‘анҳу» (ۚ): ҳангоми ист «‘анҳ», баъд «з̱олика».'
      ]:[
        '98:5 после «закаата» (ۚ): при остановке «закаах», затем «уа-з̱аалика».',
        '98:6 после «фиихаа⁴» (ۚ): при остановке «фиихаа» с а на два счёта, затем «ʼулаа⁴ʼика».',
        '98:8 после «ʼабада» (ۖ): продолжение предпочтительно. При остановке «ʼабадаа» (два счёта), затем «рад̣ы-йа» с одинарным р.',
        '98:8 после «‘анху» (ۚ): при остановке «‘анх», затем «з̱аалика».'
      ]).map(t=>`<li>${clean(t)}</li>`).join('')}</ul><p class="attribution">${qLabel('Знаки остановки','Аломатҳои ист')}: <a href="https://corpus.quran.com/documentation/pausemarks.jsp" target="_blank" rel="noopener noreferrer">Quranic Arabic Corpus</a> · <a href="https://quran.com/98" target="_blank" rel="noopener noreferrer">Quran.com</a></p>`:''}
      ${number===99||number===100?`<p class="bodycopy">${number===99?qLabel('В 99:6–8 знак ⁿ перед й указывает на носовое звучание при неполном слиянии (идгам с гунной, два счёта). Отдельное н не произносится. Это то же обозначение, что перед губным /w/ в других сурах.','Дар 99:6–8 аломати ⁿ пеш аз й ғуннаи ду ҳаракатро дар идғоми нопурра нишон медиҳад. Н-и алоҳида талаффуз намешавад. Ин ҳамон аломатест, ки пеш аз /w/ дар сураҳои дигар истифода шудааст.'):qLabel('В 100:3 г̣ыы обозначает долгую арабскую касру после г̣, а в 100:10 с̣с̣ы — короткую после удвоенного с̣. Не заменяйте их русским ы. В 100:1–5 калькаля внутри аята на б, д, б, к̣, т̣ соответственно, без вставной гласной.','Дар 100:3 ғии касраи дароз пас аз ғ, дар 100:10 с̣с̣и касраи кӯтоҳ пас аз с̣-и дучанд аст. Дар 100:1–5 қалқалаи дохили оят мувофиқан дар б, д, б, қ ва т̣ аст; садонок илова нашавад.')}</p><p class="attribution">${qLabel('Правило идгама с гунной','Қоидаи идғом бо ғунна')}: <a href="https://d1.islamhouse.com/data/en/ih_books/single2/en-tajweed-sahih-international.pdf#page=37" target="_blank" rel="noopener noreferrer">IslamHouse</a></p>`:''}
      ${number===101||number===102?`<p class="bodycopy">${number===101?qLabel('В 101:7 д̣ы — один эмфатический согласный и короткая арабская касра, а не русский ы и не долгий гласный. В 101:9–11 различайте лёгкое х (ه) и глоточное х̣ (ح).','Дар 101:7 д̣и як ҳамсадои ғафс ва касраи кӯтоҳ аст. Дар 101:9–11 ҳ-и сабук (ه) ва ҳ̣-и ҳалқӣ (ح)-ро фарқ кунед.'):qLabel('В 102:6–7 у̯у перед нн — губной согласный /w/ и одно краткое у, не долгий уу. В таджикской записи это ву, с округлением губ без контакта зубов с губой. В 102:5 и 7 к̣ыы означает долгую арабскую касру после к̣, не русский ы.','Дар 102:6–7 ву пеш аз нн як ҳамсадои лабӣ /w/ ва як у-и кӯтоҳ аст, на уу-и дароз. В-ро бо лабҳои гирд, бе расидани дандон ба лаб гӯед. Дар 102:5 ва 7 қии як садоноки дарози арабӣ пас аз қ аст.')}</p>`:''}
      ${number===112?`<p class="bodycopy">${qLabel('В 112:3 первая д также с калькаля внутри аята. В 112:4 н переходит в л без гунны.','Дар 112:3 д-и аввал дар дохили оят низ қалқала дорад. Дар 112:4 н ба л мегузарад, бе ғунна.')}</p>`: ''}
      <p class="attribution">${qLabel('Рекомендации по таджвиду (не подтверждение нашей кириллицы)','Қоидаҳои таҷвид (на тасдиқи сабти кириллии мо)')}: <a href="https://d1.islamhouse.com/data/en/ih_books/single2/en-tajweed-sahih-international.pdf#page=33" target="_blank" rel="noopener noreferrer">IslamHouse</a> · <a href="https://download.understandquran.com/fileadmin/user_upload/courses/RQ-with-Tajweed/LessonSheets_English/RQ_Asan_Qaidah_Lesson_22_Eng.pdf#page=2" target="_blank" rel="noopener noreferrer">Understand Quran</a></p>
      <p class="attribution" data-short-reading-sources></p>
    </details>
    <p class="attribution" data-short-reading-status role="status">${qLabel('Загрузка произношения…','Талаффуз бор мешавад…')}</p>
    </div>`;
}
function refreshShortReading(container,number,v) {
  const status=container.querySelector('[data-short-reading-status]');
  if(!status) return;
  status.textContent=qLabel('Загрузка произношения…','Талаффуз бор мешавад…');
  loadShortReading(number).then(()=>{
    if(!container.isConnected) return;
    for(const card of container.querySelectorAll('[data-reading-ayah]')) {
      const match=card.dataset.readingAyah.split(':').map(Number);
      if(match[0]!==number || card.querySelector('.q-fatiha-hint')) continue;
      card.querySelector('.verse-translation')?.insertAdjacentHTML('beforebegin',fatihaLine(number,match[1]));
    }
    const row=getShortReading(number,v);
    const sources=container.querySelector('[data-short-reading-sources]');
    if(row&&sources) {
      // Fixed URL construction for this known ayah; no arbitrary URLs from pack.
      const doc='https://quran.com/'+number+'/'+v;
      const corpus='https://corpus.quran.com/wordbyword.jsp?chapter='+number+'&verse='+v;
      sources.innerHTML=`${qLabel('Основания для сверки аята','Асосҳо барои санҷиши оят')}: <a href="${clean(doc)}" target="_blank" rel="noopener noreferrer">Quran.com</a> · <a href="${clean(corpus)}" target="_blank" rel="noopener noreferrer">Quranic Arabic Corpus</a>`;
    }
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
  return line ? `<p class="bodycopy q-fatiha-hint" dir="ltr" lang="${lang}">${clean(line)}</p>` : '';
}

function verseHtml(number,i,verse) {
  return `<section class="verse-card" data-reading-ayah="${number}:${i}">
    <div class="verse-heading">${qLabel('Аят','Оят')} ${number}:${i}</div>
    <div class="arabic verse-arabic" lang="ar" dir="rtl">${clean(verse.ar)}</div>
    ${fatihaLine(number,i)}
    <p class="verse-translation">${clean(isTajik()?verse.tg:verse.ru)}</p>
    </section>`;
}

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
    ${hasCyrillicReading(number)?`<div class="q-fatiha-control"><span>${qLabel('Произношение кириллицей','Талаффуз бо хатти кириллӣ')}</span><button type="button" class="action q-fatiha-toggle" aria-label="${qLabel('Произношение кириллицей','Талаффуз бо хатти кириллӣ')}" aria-pressed="${showFatihaReading}">${showFatihaReading?qLabel('Скрыть','Пинҳон кардан'):qLabel('Показать','Нишон додан')}</button></div>${number===1?fatihaGuide():shortReadingGuide(number)}`:''}
    <div data-current-ayah="${key}">${legacy?verseHtml(number,v,quranCore[key]):''}</div>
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
  if(shortReadingFiles[row.number]) refreshShortReading(container,row.number,v);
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
  if('qResume' in b.dataset) { const resume=quranResume(); if(!resume) return; setTab('quran'); qSelection={index:quranIndex().indexOf(resume.row),verse:resume.verse}; render(); $('[aria-current="true"]')?.focus(); return; }
  if(b.dataset.qOpenSaved) {
    const ref=quranVerseRef(b.dataset.qOpenSaved);
    if(!ref)return;
    setTab('quran');qSelection={index:quranIndex().indexOf(ref.row),verse:ref.verse};render();window.scrollTo(0,0);return;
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
