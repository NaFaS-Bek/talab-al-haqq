'use strict';
const studyTitle = () => isTajik() ? 'Омӯзиши Қуръон' : 'Изучение Корана';

function studyFor(x) {
  const study = surahStudies[x.id];
  if (!study || x.excerptKind !== 'full_surah' || !tajikMeaning(x)) return null;
  const number = study.first.split(':')[0];
  return x.segments?.length === study.count &&
    x.segments.every((s,i) => s.verseKey === number+':'+(i+1) && s.id === x.id+'_a'+(i+1)) ? study : null;
}

function studyPanel(x) {
  const study = studyFor(x);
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
function quranIndex() {
  if (!qIndex) qIndex = entries.filter(studyFor).map(card=>{
    const meta=studyFor(card), tg=tajikMeaning(card);
    const number=Number(meta.first.split(':')[0]);
    const terms=normalizeQuery([card.titleRu,tg.title,...meta.topics.flatMap(id=>quranTopics[id]),
      ...Object.values(meta.ru),...Object.values(meta.tg),card.translationRu,tg.meaning,card.arabicText].join(' '));
    return {number,card,meta,tg,terms};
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
    ${results.map(r=>groupButton(title(r.card,'dua'),
      (ref?.[2]?qLabel('Аят ','Оят ')+r.number+':'+verse+' · ':'')+r.meta.topics.map(qTopic).join(' · '),
      'data-ayah',r.number+':'+verse,r.meta.count)).join('') || `<button class="action" data-q-clear>${qLabel('Сбросить поиск и фильтры','Пок кардани ҷустуҷӯ ва полоишҳо')}</button>`}
    </div>`;
}

function renderAyah(row,v) {
  const {card,number,meta,tg}=row;
  const key=number+':'+v;
  const verseLabel=qLabel('Аят','Оят');
  const button=(i,label)=>`<button class="action" data-ayah="${number}:${i}" ${i===v?'aria-current="true"':''}>${label}</button>`;
  const verseHtml=i=>{
    const s=card.segments[i-1];
    return `<section class="verse-card">
      <div class="verse-heading">${verseLabel} ${s.verseKey}</div>
      <div class="arabic verse-arabic" lang="ar" dir="rtl">${clean(s.arabicText)}</div>
      <p class="verse-translation">${clean(isTajik()?tg.segments[s.id].meaning:s.translationRu)}</p>
      </section>`;
  };
  const nav=i=>quranIndex()[i] ? `<button class="action" data-ayah="${quranIndex()[i].number}:1">${i<qSelection.index?'← ':''}${clean(title(quranIndex()[i].card,'dua'))}${i>qSelection.index?' →':''}</button>` : '';
  return `<div class="q-library">
    <button class="action" data-q-list>← ${qLabel('К списку сур','Ба рӯйхати сураҳо')}</button>
    ${section(title(card,'dua'))}
    <div class="q-topics" role="group" aria-label="${verseLabel}">${card.segments.map((_,i)=>button(i+1,i+1)).join('')}</div>
    <p class="attribution">${qLabel('Арабский текст','Матни арабӣ')} · <a href="https://tanzil.net/" target="_blank" rel="noopener noreferrer">Tanzil Project</a> · <a href="TANZIL-LICENSE.txt">CC BY 3.0</a><br>
      ${qLabel('Редакционный перевод смысла','Тарҷумаи таҳририи маъно')}</p>
    <div data-current-ayah="${key}">${verseHtml(v)}</div>
    <div class="q-actions">${v>1?button(v-1,'← '+verseLabel+' '+(v-1)):''}${v<meta.count?button(v+1,verseLabel+' '+(v+1)+' →'):''}</div>
    <section class="review-card" data-commentary="${key}" aria-live="polite">${qLabel('Загрузка пояснения…','Шарҳ бор мешавад…')}</section>
    <details class="source-inline" data-neighbors><summary>${qLabel('Контекст · соседние аяты','Замина · оятҳои ҳамсоя')}</summary>
      ${v>1?verseHtml(v-1):''}${v<meta.count?verseHtml(v+1):''}</details>
    ${studyPanel(card)}
    <button class="action" data-open="dua:${card.id}">${qLabel('Читать всю суру','Хондани тамоми сура')}</button>
    <div class="q-actions">${nav(qSelection.index-1)}${nav(qSelection.index+1)}</div>
  </div>`;
}

const commentaryCache=new Map();
async function loadCommentary() {
  const box=$('[data-commentary]');
  if(!box || !qSelection) return;
  const key=box.dataset.commentary;
  const chunk=quranIndex()[qSelection.index].meta.chunk;
  try {
    if(!commentaryCache.has(chunk)) {
      const request=fetch('data/quran/'+chunk+'.json').then(r=>{
        if(!r.ok) throw Error('commentary');
        return r.json();
      });
      commentaryCache.set(chunk,request);
      if(commentaryCache.size>3) commentaryCache.delete(commentaryCache.keys().next().value);
    }
    const note=(await commentaryCache.get(chunk))[key];
    if(!box.isConnected) return;
    const author=commentaryAuthors()[note.source];
    if(!author || !note.ru || !note.tg) throw Error('missing note');
    box.innerHTML=`<h3 class="subheading">${qLabel('Тафсир · краткий пересказ','Тафсир · нақли мухтасар')}</h3>
      <p class="bodycopy">${clean(isTajik()?note.tg:note.ru)}</p>
      <a href="https://quran.com/${key}/tafsirs/${note.source}" target="_blank" rel="noopener noreferrer">${author} · ${key} ↗</a>
      <p class="attribution">${qLabel('Редакционный пересказ выбранного фрагмента. Независимая экспертиза не проводилась.','Нақли таҳририи порчаи интихобшуда. Санҷиши мустақили коршиносон гузаронида нашудааст.')}</p>`;
  } catch {
    commentaryCache.delete(chunk);
    box.innerHTML=`<button class="action" data-q-retry>${qLabel('Пояснение недоступно. Повторить','Шарҳ дастрас нест. Такрор кардан')}</button>`;
  }
}

document.addEventListener('click',event=>{
  const b=event.target.closest('button');
  if(!b || tab!=='quran') return;
  const d=b.dataset;
  if('qRetry' in d) return loadCommentary();
  if(d.ayah) {
    const [n,verse]=d.ayah.split(':').map(Number);
    const index=quranIndex().findIndex(r=>r.number===n);
    if(!quranIndex()[index]?.card.segments[verse-1]) return;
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
