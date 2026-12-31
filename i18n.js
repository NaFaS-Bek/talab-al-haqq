/* Language UI foundation. Never translate religious source text automatically. */
(function () {
  'use strict';
  const KEY = 'nfs_lang';
  const LOCALES = ['ru', 'tg'];
  // The standalone lessons share the reader's explicitly selected theme.
  function syncStandaloneTheme(){
    if(window.homeShell)return;
    let selected;
    try{selected=JSON.parse(localStorage.getItem('nfs_theme'));}catch(_){}
    if(selected!=='light'&&selected!=='dark')selected=typeof window.matchMedia==='function'&&window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';
    document.documentElement.setAttribute('data-talab-theme',selected);
    document.body.classList.toggle?.('light',selected==='light');
  }
  if(!window.homeShell){syncStandaloneTheme();window.addEventListener('storage',e=>{if(e.key==='nfs_theme')syncStandaloneTheme()});}

  // Local reading checklist only; never infer or score faith or religious practice.
  const beginnerLessons = Object.freeze([
    ['five-pillars','Пять столпов ислама','Панҷ рукни ислом','Введение','Шиносоӣ'],
    ['pillar-shahada','Шахада','Шаҳодат','Основа веры','Асоси имон'],
    ['wudu-steps','Омовение по шагам','Таҳорат қадам ба қадам','Подготовка к молитве','Омодагӣ ба намоз'],
    ['pillar-salah','Намаз: основные понятия','Намоз: мафҳумҳои асосӣ','Знакомство с молитвой','Шиносоӣ бо намоз'],
    ['salah-steps','Намаз по шагам','Намоз қадам ба қадам','Практический урок с различиями традиций','Дарси амалӣ бо фарқиятҳои анъанаҳо'],
    ['arabic-reading-signs','Арабские буквы и огласовки','Ҳарфҳо ва ҳаракатҳои арабӣ','Знакомство с арабским письмом','Шиносоӣ бо хатти арабӣ'],
    ['pillar-sawm','Пост','Рӯза','Знакомство с постом','Шиносоӣ бо рӯза'],
    ['pillar-zakat','Закят','Закот','Знакомство с закятом','Шиносоӣ бо закот'],
    ['pillar-hajj','Хадж','Ҳаҷ','Знакомство с паломничеством','Шиносоӣ бо ҳаҷ']
  ].map(Object.freeze));
  const beginnerIds = beginnerLessons.map(row => row[0]);
  const beginnerKey = 'nfs_beginner_read_v1';
  function beginnerProgress() {
    try {
      const value = JSON.parse(localStorage.getItem(beginnerKey));
      return Array.isArray(value) ? [...new Set(value.filter(id => beginnerIds.includes(id)))] : [];
    } catch (_) { return []; }
  }
  function markBeginner(id, read) {
    if (!beginnerIds.includes(id) || typeof read !== 'boolean') return false;
    const next = new Set(beginnerProgress());
    if (read) next.add(id); else next.delete(id);
    try { localStorage.setItem(beginnerKey, JSON.stringify([...next])); return true; }
    catch (_) { return false; }
  }
  const recentKey = 'nfs_study_recent_v1';
  function validRecent(type,id) {
    return typeof id==='string' && (type==='lesson' ? beginnerIds.includes(id) :
      type==='verse' ? /^(?:[1-9]|[1-9]\d|10\d|11[0-4]):(?:[1-9]|[1-9]\d|[12]\d\d)$/.test(id) :
      type==='material' ? /^(?:dua|lib|name|history|person|caliph):[a-z0-9_-]{1,100}$/i.test(id) : false);
  }
  function recentReading() {
    try {
      const raw=JSON.parse(localStorage.getItem(recentKey));
      if(!Array.isArray(raw)) return [];
      const unique=new Map();
      for(const row of raw) if(row && validRecent(row.type,row.id) && !unique.has(row.type+':'+row.id))
        unique.set(row.type+':'+row.id,{type:row.type,id:row.id});
      return [...unique.values()].slice(0,12);
    } catch (_) { return []; }
  }
  function rememberReading(type,id) {
    if(!validRecent(type,id))return false;
    const rows=recentReading();
    if(rows[0]?.id===id && rows[0]?.type===type)return true;
    try { localStorage.setItem(recentKey,JSON.stringify([{type,id},...rows.filter(x=>x.type!==type||x.id!==id)].slice(0,12)));return true; }
    catch (_) { return false; }
  }
  function clearRecentReading() {
    try {
      localStorage.setItem(recentKey,'[]');
      // Clear only the course's resume pointer; preserve lesson and page marks.
      const courseKey='nfs_beginner_path_v1';
      let course;
      try { course=JSON.parse(localStorage.getItem(courseKey)); } catch (_) { course=null; }
      if(course&&typeof course==='object'&&course.v===1){course.last=null;localStorage.setItem(courseKey,JSON.stringify(course));}
      document.dispatchEvent(new CustomEvent('talab-course-clear-history'));
      return true;
    } catch (_) { return false; }
  }
  function mountProgressReturn() {
    const id=pageKind();
    if(location.search!=='?from=progress' || !beginnerIds.includes(id))return;
    const header=document.querySelector('body > header');
    if(header){const link=document.createElement('a');link.href='./#progress';link.textContent=currentLanguage()==='tg'?'← Пешрафти ман':'← Мой прогресс';header.appendChild(link);}
  }
  function mountBeginnerReturn() {
    const id = pageKind();
    if (location.search !== '?from=beginner' || !beginnerIds.includes(id)) return;
    const main = document.querySelector('main > .lesson-content') || document.querySelector('main');
    if (!main || document.getElementById('beginner-lesson-end')) return;
    const tg = currentLanguage() === 'tg';
    const box = document.createElement('section');
    box.id = 'beginner-lesson-end'; box.className = 'beginner-lesson-end';
    const title = document.createElement('h2');
    title.textContent = tg ? 'Қадами навбатӣ' : 'Следующий шаг'; box.appendChild(title);
    const note = document.createElement('p');
    note.textContent = tg ? 'Агар дарсро хонда бошед, онро қайд кунед ва ба рӯйхат баргардед.' : 'Если прочитали урок, отметьте его и вернитесь к плану.'; box.appendChild(note);
    const button = document.createElement('button'); button.type = 'button';
    button.textContent = tg ? 'Хондам — бозгашт' : 'Прочитал — к плану';
    const link = document.createElement('a'); link.href = './#beginner';
    link.textContent = tg ? 'Бозгашт бе қайд' : 'Вернуться без отметки';
    const status = document.createElement('p'); status.setAttribute('role','status');
    button.addEventListener('click', () => {
      if (markBeginner(id,true)) location.assign('./#beginner');
      else status.textContent = tg ? 'Қайд сабт нашуд. Дастрасӣ ба захираи браузерро санҷед.' : 'Отметка не сохранена. Проверьте доступ к хранилищу браузера.';
    });
    box.append(button, link, status); main.appendChild(box);
    const header = document.querySelector('body > header');
    if (header) { const back = document.createElement('a'); back.href = './#beginner'; back.textContent = tg ? '← Роҳи омӯзиш' : '← К плану обучения'; header.appendChild(back); }
  }
  const translations = Object.freeze({
    'Мой прогресс': 'Пешрафти ман',
    'Ещё': 'Дигар', 'К содержанию': 'Ба муҳтаво', 'Поиск по сайту':'Ҷустуҷӯ дар сомона', 'Поиск по Корану': 'Ҷустуҷӯ дар Қуръон', 'Поиск': 'Ҷустуҷӯ',
    'Двуязычная библиотека': 'Китобхонаи дузабона',
    'Изучайте ислам. Познавайте истину.': 'Исломро омӯзед. Ҳақиқатро бишносед.',
    'Коран, дуа и исламские знания с опорой на источники. Учитесь в своём темпе на русском и таджикском языках.': 'Қуръон, дуоҳо ва донишҳои исломӣ бо такя ба сарчашмаҳо. Бо суръати худ ба забонҳои русӣ ва тоҷикӣ омӯзед.',
    'Изучать Коран →': 'Омӯзиши Қуръон →', 'Библиотека знаний': 'Китобхонаи дониш',
    'Арабский текст, переводы смысла, тафсиры и поиск по аятам.': 'Матни арабӣ, тарҷумаҳои маъно, тафсирҳо ва ҷустуҷӯ аз рӯи оятҳо.',
    'Открыть библиотеку': 'Китобхонаро кушоед', 'Основы ислама, пророки, история и повседневная практика.': 'Асосҳои ислом, паёмбарон, таърих ва амалҳои рӯзмарра.',
    'Выбрать направление': 'Самтро интихоб кунед', 'Каждый день': 'Ҳар рӯз', 'Люди, история и семья': 'Шахсиятҳо, таърих ва оила',
    'Дуа в трудные моменты': 'Дуоҳо дар лаҳзаҳои душвор', 'Открытость и достоверность': 'Шаффофият ва эътимоднокӣ',
    'Арабский оригинал, перевод смысла, источники и редакционные пояснения отделены друг от друга.': 'Матни аслии арабӣ, тарҷумаи маъно, сарчашмаҳо ва шарҳҳои таҳрирӣ аз ҳам ҷудо шудаанд.',
    'Главная': 'Асосӣ', 'Коран': 'Қуръон', 'Дуа': 'Дуо', 'Имена': 'Номҳо', 'Имена Аллаха': 'Номҳои Аллоҳ', 'Знания': 'Дониш',
    'Избранное': 'Дӯстдоштаҳо', 'Источники и проверка': 'Сарчашмаҳо ва санҷиш',
    'Пусть каждый день начинается с доброго': 'Бигзор ҳар рӯз бо некӣ оғоз шавад',
    'Дуа, утренние и вечерние азкары, имена Аллаха и исламские знания — в одном месте.':
      'Дуоҳо, зикрҳои субҳу шом, номҳои Аллоҳ ва донишҳои исломӣ — дар як ҷой.',
    'Открыть молитвы →': 'Дуоҳоро кушодан →',
    'Продолжить чтение': 'Идомаи мутолиа', 'Разделы': 'Бахшҳо',
    'Утренние азкары': 'Зикрҳои субҳ', 'Начать день с поминания': 'Рӯзро бо зикр оғоз кунед',
    'Вечерние азкары': 'Зикрҳои шом', 'Мольбы перед ночью': 'Дуоҳо пеш аз шаб',
    'Дуа по ситуациям': 'Дуоҳо барои ҳолатҳои гуногун', 'Обращения к Аллаху': 'Муроҷиат ба Аллоҳ',
    '99 имён Аллаха': '99 номи Аллоҳ', 'Значения и размышления': 'Маъноҳо ва андешаҳо',
    'Исламские знания': 'Донишҳои исломӣ', 'Вера, пророки, люди и события': 'Имон, паёмбарон, шахсиятҳо ва рӯйдодҳо',
    'История халифов': 'Таърихи халифаҳо', 'Биографии и источники': 'Зиндагиномаҳо ва сарчашмаҳо',
    'Поучительные истории': 'Қиссаҳои ибратомӯз',
    'Восемнадцать рассказов о семье, милосердии и мудрости': '18 аз 18 қисса ба тоҷикӣ: оила, меҳрубонӣ ва хирад',
    'Восемнадцать историй: Коран, хадисы и выводы': 'Ҳаждаҳ қисса: Қуръон, ҳадисҳо ва хулосаҳо',
    'О проекте': 'Дар бораи лоиҳа',
    'Для кого сайт, источники и границы образовательных материалов':
      'Мақсади сомона, сарчашмаҳо ва ҳудуди маводи омӯзишӣ',
    'Муж и жена: права и обязанности': 'Зану шавҳар: ҳуқуқ ва уҳдадориҳо',
    'Взаимные права и примеры': 'Ҳуқуқи мутақобил ва мисолҳо',
    'Никах: заключение брака': 'Никоҳ: бастани ақди никоҳ',
    'Согласие и договор': 'Розигӣ ва ақди никоҳ',
    'Махр: брачный дар жене': 'Маҳр: ҳадияи никоҳ ба зан',
    'Воспитание детей': 'Тарбияи фарзандон',
    'Забота, милосердие и ответственность': 'Ғамхорӣ, меҳрубонӣ ва масъулият',
    'Коран, хадисы и жизненные примеры': 'Қуръон, ҳадисҳо ва мисолҳои зиндагӣ',
    'С чего начать': 'Аз куҷо оғоз кунем', 'Основы ислама': 'Асосҳои ислом',
    'Вера, поклонение и повседневная практика': 'Имон, ибодат ва амалҳои рӯзмарра',
    'Истории пророков': 'Қиссаҳои паёмбарон', 'Биографии и уроки историй': 'Зиндагиномаҳо ва пандҳои қиссаҳо',
    'Исторические события': 'Рӯйдодҳои таърихӣ',
    'Хронология исламской истории': 'Пайдарҳамии таърихи ислом',
    'Часто ищут': 'Бештар ҷустуҷӯ мекунанд', 'Смотреть всё →': 'Ҳамаро дидан →',
    'Дуа в историях пророков': 'Дуоҳои паёмбарон',
    'Дуа на каждый день': 'Дуоҳои ҳаррӯза',
    "Болезнь и боль": "Беморӣ ва дард",
    "Тревога и печаль": "Изтироб ва андӯҳ",
    "Усталость и нехватка сил": "Хастагӣ ва камбуди нерӯ",
    "Трудности и испытания": "Душвориҳо ва озмоишҳо",
    "Долги и нужда": "Қарзҳо ва муҳтоҷӣ",
    "Утрата и несчастье": "Мусибат ва талафот",
    "Семья, дети и родители": "Оила, фарзандон ва падару модар",
    "Защита и благополучие": "Муҳофизат ва беҳбудӣ",
    "Прощение и работа над собой": "Омурзиш ва ислоҳи худ",
    "Благодарность, знания и верное руководство": "Шукргузорӣ, дониш ва ҳидоят",
    "Пробуждение": "Бедор шудан",
    "Еда": "Хӯрок",
    "Выход из дома": "Аз хона баромадан",
    "Возвращение домой": "Ба хона баргаштан",
    "Дорога": "Сафар",
    "Сон": "Хоб",
    'Дуа и азкары': 'Дуоҳо ва зикрҳо', 'Суры для чтения': 'Сураҳо барои қироат',
    'Выберите тему. Материалы появятся только внутри выбранного раздела.':
      'Мавзӯъро интихоб кунед. Мавод танҳо дар бахши интихобшуда нишон дода мешавад.',
    'Открыть материалы раздела': 'Маводи бахшро кушоед',
    'Материалов:': 'Шумораи мавод:', 'Назад к разделам': 'Бозгашт ба бахшҳо',
    'Подходящих материалов нет. Попробуйте другой запрос или откройте каталог тем.':
      'Маводи мувофиқ ёфт нашуд. Дархости дигарро санҷед ё феҳристи мавзӯъҳоро кушоед.',
    'Написание, значение и примеры личной мольбы.':
      'Навишт, маъно ва намунаҳои дуои шахсӣ.',
    'Обучение исламу': 'Омӯзиши ислом',
    'Намаз, тахарат, арабский алфавит, чтение и основы':
      'Намоз, таҳорат, алифбои арабӣ, қироат ва асосҳо',
    'Жизнь пророков и уроки их историй':
      'Зиндагии паёмбарон ва пандҳои қиссаҳои онҳо',
    'Семья и отношения': 'Оила ва муносибатҳо',
    'Права, обязанности и уважение': 'Ҳуқуқ, уҳдадориҳо ва эҳтиром',
    'Хронология и важные события': 'Пайдарҳамӣ ва рӯйдодҳои муҳим',
    'Выберите направление. Все учебные материалы собраны в разделе «Обучение исламу».':
      'Самтро интихоб кунед. Ҳамаи маводи дарсӣ дар бахши «Омӯзиши ислом» ҷамъ шудаанд.',
    'Пять столпов ислама': 'Панҷ рукни ислом',
    'Открыть урок: пять столпов ислама': 'Дарсро кушоед: панҷ рукни ислом',
    'Простое введение, источники и проверка знаний': 'Шиносоӣ, сарчашмаҳо ва санҷиши дониш',
    '← К урокам': '← Ба дарсҳо',
    'Первый шаг: шахада, намаз, закят, пост и хадж':
      'Қадами аввал: шаҳодат, намоз, закот, рӯза ва ҳаҷ',
    'Намаз и омовение (тахарат)': 'Намоз ва таҳорат',
    'Как совершать поклонение и очищение': 'Чӣ гуна ибодат ва покӣ анҷом дода мешавад',
    'Арабский алфавит и огласовки': 'Алифбои арабӣ ва ҳаракатҳо',
    'Открыть урок: алфавит и огласовки': 'Дарсро кушоед: алифбо ва ҳаракатҳо',
    'Буквы и огласовки в одном контейнере, интерактивные задания': 'Ҳарфҳо, ҳаракатҳо ва машқҳои интерактивӣ',
    '3. Намаз в разных традициях': '3. Намоз дар анъанаҳои гуногун',
    'Пять мазхабов и отдельный раздел о низаритской молитве': 'Панҷ мазҳаб ва бахши ҷудогона дар бораи ибодати низорӣ',
    'Начните с практических уроков': 'Аз дарсҳои амалӣ оғоз кунед',
    'Омовение и молитва разобраны отдельно, с источниками и пояснениями различий школ.': 'Таҳорат ва намоз ҷудогона бо сарчашмаҳо ва шарҳи фарқи мазҳабҳо оварда шудаанд.',
    '1. Омовение (тахарат): по шагам': '1. Таҳорат: қадам ба қадам',
    'Суннитский и джафаритский примеры без смешения правил': 'Намунаҳои суннӣ ва ҷаъфарӣ бе омехтани қоидаҳо',
    '2. Намаз: два ракаата по шагам': '2. Намоз: ду ракаат қадам ба қадам',
    'Начало молитвы, руку‘, суджуд, ташаххуд, салям': 'Оғози намоз, рукуъ, саҷда, ташаҳҳуд, салом',
    '28 букв, фатха, касра, дамма, тренировка':
      '28 ҳарф, фатҳа, касра, дамма ва машқ',
    'Вера, намерение и нравственность': 'Имон, ният ва ахлоқ',
    'Короткие суры': 'Сураҳои кӯтоҳ',
    'Материалы для изучения и чтения': 'Мавод барои омӯзиш ва қироат',
    'Начните с пяти столпов ислама, затем изучайте намаз, омовение, арабское письмо и чтение.':
      'Аз панҷ рукни ислом оғоз карда, сипас намоз, таҳорат, хатти арабӣ ва қироатро омӯзед.',
    'Найти материал': 'Ҷустуҷӯи мавод', 'Найти материал…': 'Маводро ҷустуҷӯ кунед…',
    'Подготовлен; проверка не завершена': 'Омода шудааст; санҷиш ҳанӯз анҷом наёфтааст',
    'Сверен с указанными источниками': 'Бо сарчашмаҳои овардашуда муқоиса шудааст',
    'Экспертная проверка:': 'Санҷиши коршиносӣ:',
    'не отмечена': 'қайд нашудааст', 'Сведения о материалах': 'Маълумот дар бораи мавод',
    'Сохранённые материалы в этом браузере.': 'Маводи захирашуда дар ин браузер.',
    'Здесь будет избранное': 'Маводи дӯстдошта дар ин ҷо пайдо мешавад',
    'Откройте материал и нажмите «В избранное».':
      'Маводро кушоед ва «Ба дӯстдоштаҳо» -ро пахш кунед.',
    'Нет отдельной отметки': 'Нишонаи ҷудогона вуҷуд надорад',
    "← Назад к разделам": "← Бозгашт ба бахшҳо",
    "Учебные материалы": "Маводи омӯзишӣ",
    "Пошаговые уроки намаза": "Дарсҳои қадам ба қадами намоз",
    "Материалы ещё не загружены. Подготовьте полную версию сайта.": "Мавод ҳанӯз бор нашудааст. Нусхаи пурраи сомонаро омода кунед.",
    "О проекте: наша цель, принципы и ограничения →": "Дар бораи лоиҳа: ҳадаф, принсипҳо ва маҳдудиятҳои мо →",
    "Как читать сведения о проверке": "Чӣ гуна маълумоти санҷишро хондан лозим аст",
    "Сверка с указанным источником и экспертная проверка — разные этапы. Сведения об арабском тексте, транскрипции, переводе и содержании показываются отдельно, если они есть в исходном каталоге. Отсутствие записи о проверке не означает одобрение.": "Муқоиса бо сарчашмаи зикршуда ва санҷиши коршиносӣ марҳилаҳои гуногунанд. Маълумот дар бораи матни арабӣ, транскрипсия, тарҷума ва муҳтаво, агар дар феҳристи аслӣ мавҷуд бошад, ҷудогона нишон дода мешавад. Набудани сабти санҷиш маънои тасдиқро надорад.",
    "Подготовленные материалы могут требовать дополнительной проверки. Для религиозно-правовых вопросов учитывайте указанную традицию и контекст конкретных текстов.": "Маводи омодашуда метавонад санҷиши иловагиро талаб кунад. Дар масъалаҳои динию ҳуқуқӣ анъанаи зикршуда ва заминаи матнҳои мушаххасро ба назар гиред.",
    "Семейные уроки: редакционный статус": "Дарсҳои оилавӣ: вазъи таҳрирӣ",
    "В семейном разделе представлены десять тематических уроков: о браке, махре, воспитании детей, их правах и безопасности, обязанностях родителей, опеке, общении с подростками, почтении к родителям и семейном примере Пророка ﷺ. Материалы прошли редакционную сверку и автоматические технические проверки. Независимая содержательная проверка всех семейных уроков пока не проводилась; экспертное одобрение не заявляется.": "Дар бахши оила даҳ дарси мавзӯӣ пешниҳод шудааст: дар бораи никоҳ, маҳр, тарбияи фарзандон, ҳуқуқу амнияти онҳо, уҳдадориҳои падару модар, парасторӣ, муошират бо наврасон, эҳтироми падару модар ва намунаи оилавии Паёмбар ﷺ. Мавод аз муқоисаи таҳрирӣ ва санҷишҳои худкори техникӣ гузаштааст. Санҷиши мустақили муҳтавои ҳамаи дарсҳои оилавӣ ҳанӯз анҷом наёфтааст; тасдиқи коршиносӣ эълон намешавад.",
    "Основа уроков — ссылки на Коран и хадисы. Пересказы смысла, педагогические примеры и различия правовых школ требуют внимательной сверки. Редакционные замечания и история последующих исправлений ведутся централизованно, а не внизу учебных страниц.": "Асоси дарсҳо истинод ба Қуръон ва ҳадисҳост. Баёни маъно, мисолҳои тарбиявӣ ва фарқиятҳои мазҳабҳои фиқҳӣ муқоисаи бодиққатро талаб мекунанд. Эродҳои таҳрирӣ ва таърихи ислоҳоти минбаъда ба таври мутамарказ нигоҳ дошта мешаванд, на дар поёни саҳифаҳои омӯзишӣ.",
    "Внутренний документ контроля:": "Ҳуҷҷати дохилии назорат:",
    "Сверка первоисточников семейного раздела": "Муқоисаи сарчашмаҳои аслии бахши оила",
    "Загружаем материалы…": "Мавод бор мешавад…"
  });
  function language() {
    try { const v = JSON.parse(localStorage.getItem(KEY)); return LOCALES.includes(v) ? v : 'ru'; }
    catch (_) { return 'ru'; }
  }
  const pairedLessons = ['five-pillars','pillar-shahada','pillar-salah','pillar-zakat','pillar-sawm','pillar-hajj','wudu-steps','salah-steps','salah-comparison','arabic-reading-signs','family-rights','family-nikah','family-mahr','family-children','family-child-rights','family-parent-duties','family-custody','family-child-safety','family-teen-dialogue','family-filial-duties','family-prophetic-example','family-difficult-passages'];
  // Static Workers can serve the same lesson at /lesson and /lesson.html.
  // Resolve the page and its locale from either pathname, not stored preference.
  function pageName() {
    return location.pathname.split('/').pop().replace(/\.html$/, '');
  }
  function pageKind() {
    const stem = pageName().replace(/-tg$/, '');
    return stem === 'about' || stem === 'stories' || pairedLessons.includes(stem) ? stem : 'other';
  }
  function currentLanguage() {
    return pageKind() === 'other' ? language() : (pageName().endsWith('-tg') ? 'tg' : 'ru');
  }
  function setLanguage(lang) {
    if (!LOCALES.includes(lang)) return;
    try { localStorage.setItem(KEY, JSON.stringify(lang)); } catch (_) {}
    const kind = pageKind();
    if (kind !== 'other' && currentLanguage() !== lang) {
      const destination = kind + (lang === 'tg' ? '-tg' : '') + '.html';
      location.assign(destination + location.search + location.hash);
      return;
    }
    renderSwitcher();
    document.dispatchEvent(new CustomEvent('talab-language-change', { detail: { lang } }));
    apply();
  }
  function renderSwitcher() {
    const slot = document.getElementById('talab-lang-switch');
    if (!slot) return;
    const lang = currentLanguage();
    slot.querySelectorAll('button[data-language]').forEach(btn => {
      const selected = btn.dataset.language === lang;
      btn.setAttribute('aria-pressed', String(selected));
      btn.classList.toggle('is-selected', selected);
    });
  }
  function mountSwitcher() {
    let slot = document.getElementById('talab-lang-switch');
    if (!slot) {
      const header = document.querySelector('.header-actions') || document.querySelector('body > header');
      if (!header) return;
      slot = document.createElement('div');
      slot.id = 'talab-lang-switch';
      slot.className = 'talab-lang-switch';
      slot.setAttribute('role', 'group');
      slot.setAttribute('aria-label', 'Язык сайта / Забони сомона');
      slot.innerHTML = '<button type="button" data-language="ru" lang="ru">Русский</button>' +
        '<button type="button" data-language="tg" lang="tg">Тоҷикӣ</button>';
      header.insertBefore(slot, header.firstChild);
    }
    slot.addEventListener('click', e => {
      const target = e.target.closest('button[data-language]');
      if (target) setLanguage(target.dataset.language);
    });
    renderSwitcher();
  }
  const blocked = '.arabic, [lang="ar"], [lang="ru"], .verse-translation, .bodycopy, .source-record, .reading-note, .attribution, .source-info';
  function translateUIValue(key) {
    if (Object.prototype.hasOwnProperty.call(translations,key)) return translations[key];
    const count = key.match(/^Материалов:\s*(\d+)$/);
    if (count) return 'Шумораи мавод: '+count[1];
    // These are catalog review badges, not religious source text.
    const badge = key.match(/^(.*?) · Экспертная проверка: (см\. сведения|не отмечена)$/);
    if (badge && Object.prototype.hasOwnProperty.call(translations,badge[1])) {
      return translations[badge[1]]+' · Санҷиши коршиносӣ: '+(badge[2]==='см. сведения'?'ба маълумот нигаред':'қайд нашудааст');
    }
    return key;
  }
  function translateNodes(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      if (node.parentElement?.closest(blocked)) continue;
      const old = node.nodeValue;
      const key = old.trim();
      const translated = translateUIValue(key);
      if (translated !== key) node.nodeValue = old.replace(key,translated);
    }
    root.querySelectorAll('[placeholder],[aria-label]').forEach(el => {
      if (el.closest(blocked)) return;
      for (const attr of ['placeholder','aria-label']) {
        const before = el.getAttribute(attr);
        if (before) {
          const after = translateUIValue(before);
          if (after !== before) el.setAttribute(attr,after);
        }
      }
    });
  }
  // Only permanent interface chrome: do not walk lesson or source text.
  const chromeTranslations = Object.freeze({
    "Talab al-Haqq · Поиск истины": "Talab al-Haqq · Ҷустуҷӯи ҳақиқат",
    "Талаб аль-Хакк — главная": "Талаб ал-Ҳаққ — саҳифаи асосӣ",
    "Источники и проверка": "Сарчашмаҳо ва санҷиш",
    "Открыть «Источники и проверка»": "Кушодани «Сарчашмаҳо ва санҷиш»",
    "Закрыть «Источники и проверка»": "Пӯшидани «Сарчашмаҳо ва санҷиш»",
    "Сменить тему": "Иваз кардани мавзӯи ранг",
    "Поиск по сайту":"Ҷустуҷӯ дар сомона", "Поиск по Корану": "Ҷустуҷӯ дар Қуръон", "Поиск": "Ҷустуҷӯ", "К содержанию": "Ба муҳтаво",
    "Доступно обновление": "Навсозӣ дастрас аст",
    "Обновить": "Навсозӣ кардан",
    "Отложить обновление": "Ба таъхир гузоштани навсозӣ",
    "Основная навигация": "Паймоиши асосӣ",
    "Материал": "Мавод",
    "Закрыть": "Пӯшидан",
    "Обратная связь": "Алоқаи бозгашт",
    "Не удалось сохранить изменения: проверьте свободное место и доступ к хранилищу браузера.": "Сабти тағйирот муяссар нашуд: ҷойи холӣ ва дастрасӣ ба захираи браузерро санҷед.",
    "Офлайн-режим пока не проверен: не удалось получить файл сборки.": "Реҷаи бе интернет ҳанӯз санҷида нашудааст: файли маҷмӯа дастрас нашуд.",
    "Доступно офлайн": "Бе интернет дастрас аст",
    "Офлайн-копия не готова. Подключитесь к интернету для восстановления.": "Нусхаи офлайн омода нест. Барои барқарорсозӣ ба интернет пайваст шавед.",
    "Офлайн-копия сохранена. Проверить обновления пока не удалось.": "Нусхаи офлайн захира шудааст. Санҷиши навсозиҳо ҳоло муяссар нашуд.",
    "Онлайн-версия: офлайн-режим доступен только в подготовленной PWA-сборке.": "Нусхаи онлайн: реҷаи бе интернет танҳо дар маҷмӯаи омодашудаи PWA дастрас аст.",
    "Офлайн-режим не подтверждён: манифест сборки отсутствует.": "Реҷаи бе интернет тасдиқ нашудааст: манифести маҷмӯа мавҷуд нест.",
    "Офлайн-загрузка не завершена. Освободите место и обновите страницу при подключении к интернету.": "Боргирӣ барои истифодаи бе интернет анҷом наёфт. Ҷой холӣ кунед ва пас аз пайвастшавӣ ба интернет саҳифаро нав кунед.",
    "Офлайн-копия не готова. Обновите страницу при подключении к интернету.": "Нусхаи офлайн омода нест. Пас аз пайвастшавӣ ба интернет саҳифаро нав кунед.",
    "Офлайн-копия пока недоступна. Откройте сайт по HTTPS и обновите страницу.": "Нусхаи офлайн ҳоло дастрас нест. Сомонаро тавассути HTTPS кушоед ва саҳифаро нав кунед.",
    "Не удалось проверить состояние офлайн-режима.": "Санҷиши ҳолати реҷаи бе интернет муяссар нашуд."
  });
  const chromeReverse = Object.fromEntries(Object.entries(chromeTranslations).map(([ru,tg])=>[tg,ru]));
  function chromeText(value, lang) {
    const key = value.trim();
    const table = lang === 'tg' ? chromeTranslations : chromeReverse;
    if (Object.prototype.hasOwnProperty.call(table,key)) return value.replace(key,table[key]);
    const progress = lang === 'tg'
      ? key.match(/^Сохраняем для офлайн: (\d+) из (\d+)$/)
      : key.match(/^Барои истифодаи бе интернет захира мешавад: (\d+) аз (\d+)$/);
    if (!progress) return value;
    return value.replace(key,lang === 'tg'
      ? 'Барои истифодаи бе интернет захира мешавад: '+progress[1]+' аз '+progress[2]
      : 'Сохраняем для офлайн: '+progress[1]+' из '+progress[2]);
  }
  function localizeChrome(lang) {
    for (const el of document.querySelectorAll('.brand small, #qSearchBtn span, .skip-link, #updateBanner > span, #reloadUpdate, .report-error > span:last-child, #storageMessage, #offlineStatus')) {
      const next = chromeText(el.textContent,lang);
      if (next !== el.textContent) el.textContent = next;
    }
    for (const el of document.querySelectorAll('.brand, #qSearchBtn, #reviewBtn, #themeBtn, #dismissUpdate, #nav, #modal, #modal .close, .report-error')) {
      for (const attr of ['aria-label','title']) {
        const value = el.getAttribute(attr);
        if (value !== null) {
          const next = chromeText(value,lang);
          if (next !== value) el.setAttribute(attr,next);
        }
      }
    }
  }
  // Feedback uses a public project mailbox. It only opens the visitor's
  // mail composer: the site never collects addresses, stores or sends messages.
  const feedbackAddress = 'talabalhaqq.support@gmail.com';
  const feedbackText = {
    ru:{title:'Обратная связь',types:{error:'Сообщить об ошибке',complaint:'Оставить жалобу',suggestion:'Предложить улучшение'},intro:'Выберите тему. В почтовом приложении откроется черновик письма со ссылкой на страницу. Отправьте его самостоятельно.',fallback:'Если почтовое приложение не открывается, напишите на этот адрес вручную:',privacy:'Не указывайте пароли и другие конфиденциальные данные.',close:'Закрыть',page:'Страница',section:'Раздел',ayah:'Аят',description:'Описание'},
    tg:{title:'Алоқаи бозгашт',types:{error:'Хабар додан дар бораи хато',complaint:'Фиристодани шикоят',suggestion:'Пешниҳоди беҳбудӣ'},intro:'Мавзӯъро интихоб кунед. Дар барномаи почта пешнависи нома бо пайванди саҳифа кушода мешавад. Номаро худатон фиристед.',fallback:'Агар барномаи почта кушода нашавад, ба ин нишонӣ мустақиман нависед:',privacy:'Рамзҳо ва дигар маълумоти махфиро нанависед.',close:'Пӯшидан',page:'Саҳифа',section:'Бахш',ayah:'Оят',description:'Тавсиф'}
  };
  function feedbackMail(kind,lang,href,section='',ayah='') {
    const t=feedbackText[lang] || feedbackText.ru;
    const type=t.types[kind];
    if(!type) return 'mailto:'+feedbackAddress;
    // Search parameters can contain private text or tracking tokens: omit them.
    const url=new URL(href,'https://talab-al-haqq.ru/');
    url.search='';url.username='';url.password='';
    if(!/^#[a-z0-9_-]+$/i.test(url.hash))url.hash='';
    const safeSection=['home','quran','dua','names','library','favorites','progress'].includes(section)?section:'';
    const safeAyah=/^[1-9]\d{0,2}:[1-9]\d{0,2}$/.test(ayah)?ayah:'';
    const body=[t.page+': '+url.href, ...(safeSection?[t.section+': '+safeSection]:[]), ...(safeAyah?[t.ayah+': '+safeAyah]:[]),'',t.description+':',''].join('\r\n');
    return 'mailto:'+feedbackAddress+'?subject='+encodeURIComponent('Talab al-Haqq · '+type)+'&body='+encodeURIComponent(body);
  }
  function mountStaticReport() {
    if (pageKind() === 'other' || document.getElementById('talab-static-report')) return;
    const link = document.createElement('a');
    link.id = 'talab-static-report';
    link.className = 'talab-static-report';
    link.href = 'mailto:'+feedbackAddress;
    const label = feedbackText[currentLanguage()].title;
    link.textContent = label;
    link.setAttribute('aria-label', label);
    link.setAttribute('aria-haspopup','dialog');
    document.body.appendChild(link);
    document.body.classList.add('talab-has-static-report');
  }
  function mountFeedback() {
    const home=document.querySelector('.report-error');
    if(home)home.setAttribute('aria-haspopup','dialog');
    document.addEventListener('click',event=>{
      const trigger=event.target.closest?.('.report-error, #talab-static-report');
      if(!trigger || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button!==0) return;
      if(document.getElementById('talab-feedback-dialog')){event.preventDefault();return;}
      const dialog=document.createElement('dialog');
      if(typeof dialog.showModal!=='function')return; // direct mailto fallback
      event.preventDefault();
      const lang=currentLanguage(),t=feedbackText[lang];
      dialog.id='talab-feedback-dialog';dialog.className='talab-feedback-dialog';
      dialog.setAttribute('aria-labelledby','talab-feedback-title');
      const heading=document.createElement('h2');heading.id='talab-feedback-title';heading.textContent=t.title;
      const intro=document.createElement('p');intro.textContent=t.intro;
      const choices=document.createElement('div');choices.className='talab-feedback-choices';
      const nav=document.querySelector('#nav button[data-tab].active');
      const ayah=document.querySelector('[data-current-ayah]')?.getAttribute('data-current-ayah') || '';
      for(const [kind,label] of Object.entries(t.types)){
        const link=document.createElement('a');link.dataset.feedbackKind=kind;link.textContent=label;
        link.href=feedbackMail(kind,lang,location.href,nav?.dataset.tab || '',ayah);
        choices.appendChild(link);
      }
      const fallback=document.createElement('p');fallback.textContent=t.fallback+' ';
      const address=document.createElement('a');address.href='mailto:'+feedbackAddress;address.textContent=feedbackAddress;fallback.appendChild(address);
      const privacy=document.createElement('p');privacy.className='talab-feedback-note';privacy.textContent=t.privacy;
      const close=document.createElement('button');close.type='button';close.className='talab-feedback-close';close.textContent=t.close;close.addEventListener('click',()=>dialog.close());
      dialog.append(heading,intro,choices,fallback,privacy,close);
      dialog.addEventListener('close',()=>{dialog.remove();trigger.focus();},{once:true});
      document.body.appendChild(dialog);dialog.showModal();choices.querySelector('a')?.focus();
    });
  }
  // Shared navigation control for the interactive catalog and static lessons.
  // The button belongs to the page, not to the Quran reader or a modal sheet.
  function syncScrollTopLanguage(lang) {
    const button = document.getElementById('talab-scroll-top');
    if (!button) return;
    const label = lang === 'tg' ? 'Ба болои саҳифа' : 'К началу страницы';
    button.setAttribute('aria-label', label);
    button.title = label;
  }
  function mountScrollTop() {
    if (document.getElementById('talab-scroll-top')) return;
    const button = document.createElement('button');
    button.id = 'talab-scroll-top';
    button.className = 'talab-scroll-top';
    button.type = 'button';
    button.hidden = true;
    button.innerHTML = '<span aria-hidden="true">↑</span>';
    document.body.appendChild(button);
    syncScrollTopLanguage(currentLanguage());
    const update = () => { button.hidden = window.scrollY < 240; };
    window.addEventListener('scroll', update, {passive:true});
    window.addEventListener('resize', update, {passive:true});
    window.addEventListener('pageshow', update);
    button.addEventListener('click', () => {
      // Move focus before the scrolled-out button is hidden, without navigating.
      const target = document.querySelector('header a, header button, main');
      if (target) {
        if (!target.matches('a,button,[tabindex]')) target.setAttribute('tabindex','-1');
        target.focus({preventScroll:true});
      }
      window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    });
    const header = document.querySelector('#app > .top');
    if (header) {
      const measure = () => document.documentElement.style.setProperty('--talab-header-height',`${Math.ceil(header.getBoundingClientRect().height)}px`);
      measure();
      if ('ResizeObserver' in window) new ResizeObserver(measure).observe(header);
      else window.addEventListener('resize',measure,{passive:true});
    }
    update();
  }
  function apply() {
    const lang = currentLanguage();
    document.documentElement.setAttribute('lang', lang);
    syncScrollTopLanguage(lang);
    renderSwitcher();
    if (pageKind() !== 'other') return;
    localizeChrome(lang);
    const screen = document.getElementById('screen');
    if (lang === 'tg') {
      translateNodes(screen);
      translateNodes(document.getElementById('nav'));
      if (screen) {
        screen.querySelectorAll('a[href="about.html"]').forEach(a => a.href='about-tg.html');
        screen.querySelectorAll('a[href="stories.html"]').forEach(a => a.href='stories-tg.html');
        for (const stem of pairedLessons) screen.querySelectorAll('a[href="'+stem+'.html"]').forEach(a => a.href=stem+'-tg.html');
      }
     } else {
      const nav = document.getElementById('nav');
      if (nav) {
        const reverse = Object.fromEntries(Object.entries(translations).map(([ru,tg])=>[tg,ru]));
        const walker = document.createTreeWalker(nav, NodeFilter.SHOW_TEXT);
        const nodes = [];
        while (walker.nextNode()) nodes.push(walker.currentNode);
        for (const node of nodes) {
          const value = node.nodeValue.trim();
          if (Object.prototype.hasOwnProperty.call(reverse,value)) node.nodeValue = node.nodeValue.replace(value,reverse[value]);
        }
      }
    }
  }
  const style = document.createElement('style');
  style.textContent = (window.homeShell ? '' :
    '.talab-lang-switch{display:inline-flex;gap:3px;padding:3px;border:1px solid #63816d;border-radius:12px;align-items:center;max-width:100%;flex-shrink:0}.talab-lang-switch button{cursor:pointer;font:600 12px/1.2 system-ui,sans-serif;min-height:34px;min-width:48px;padding:5px 7px;border:0;border-radius:8px;color:inherit;background:transparent}.talab-lang-switch button.is-selected{background:#456c59;color:#fff}.talab-lang-switch button:focus-visible{outline:3px solid #d9c693;outline-offset:2px}') +
    '.talab-static-report{position:fixed;z-index:20;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));max-width:calc(100vw - 32px);box-sizing:border-box;padding:12px 16px;border:1px solid #d9c693;border-radius:24px;background:#203d32;color:#fff;text-decoration:none;font:600 14px/1.3 system-ui,sans-serif;box-shadow:0 3px 14px #0004}' +
    'body.talab-has-static-report{padding-bottom:24px}body.talab-has-static-report>.talab-static-report{position:static;display:block;width:fit-content;margin:12px auto 28px;background:#203d32;border-radius:12px;box-shadow:none;padding:12px 18px}body.talab-has-static-report>header{border-bottom:1px solid var(--line,#385347)}body.talab-has-static-report h1{letter-spacing:-.025em;text-wrap:balance}body.talab-has-static-report main{scroll-margin-top:24px}' +
    '.talab-scroll-top{position:fixed;z-index:10;right:max(16px,env(safe-area-inset-right,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));width:48px;height:48px;display:grid;place-items:center;padding:0;border:1px solid var(--border,#68836e);border-radius:14px;background:var(--panel,#203d32);color:var(--gold,#c3ddae);box-shadow:0 3px 14px #0004;cursor:pointer;font:700 26px/1 system-ui,sans-serif}.talab-scroll-top[hidden],body:has(#modal:not(.hidden))>.talab-scroll-top,body:has(#nav.more-open)>.talab-scroll-top{display:none!important}.talab-scroll-top:hover{background:var(--panel2,#294c3d)}.talab-scroll-top:focus-visible{outline:3px solid var(--gold,#d9c693);outline-offset:3px}@media(max-width:999px){body:has(#app)>.talab-scroll-top{bottom:calc(var(--nav-height,70px) + 12px)}}' +
    '.talab-feedback-dialog{box-sizing:border-box;width:min(460px,calc(100% - 32px));max-height:calc(100dvh - 32px);overflow:auto;border:1px solid var(--border,#68836e);border-radius:18px;padding:20px;background:var(--panel,#203d32);color:var(--fg,var(--ink,#f1eee5));font:400 16px/1.5 system-ui,sans-serif;overflow-wrap:anywhere}.talab-feedback-dialog::backdrop{background:#0009}.talab-feedback-dialog h2{margin:0 0 12px;font-size:1.35rem}.talab-feedback-dialog p{margin:12px 0}.talab-feedback-dialog a{color:inherit;text-decoration:underline}.talab-feedback-choices{display:grid;gap:8px}.talab-feedback-choices a,.talab-feedback-close{display:flex;align-items:center;justify-content:center;min-height:44px;padding:10px 12px;border:1px solid #68836e;border-radius:10px;background:transparent;color:inherit;cursor:pointer;font:600 15px/1.4 system-ui,sans-serif;text-align:center}.talab-feedback-close{width:100%;margin-top:16px}.talab-feedback-dialog :is(a,button):focus-visible{outline:3px solid var(--gold,#d9c693);outline-offset:3px}.talab-feedback-note{font-size:.875rem}' +
    '.talab-static-report:focus-visible{outline:3px solid #d9c693;outline-offset:3px}.talab-has-static-report{padding-bottom:76px}' +
    '.beginner-lesson-end{border:1px solid #68836e;border-radius:16px;padding:20px;margin:28px 0;background:var(--panel,#203d32);color:var(--ink,#f1eee5)}.beginner-lesson-end button,.beginner-lesson-end a{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:9px 14px;border:1px solid #68836e;border-radius:10px;font:600 14px/1.4 system-ui,sans-serif;cursor:pointer;margin:4px 8px 4px 0}.beginner-lesson-end button{background:#286b50;color:white}.beginner-lesson-end a{color:inherit;text-decoration:underline}.beginner-lesson-end button:focus-visible,.beginner-lesson-end a:focus-visible{outline:2px solid #d9c693;outline-offset:3px}' +
    (window.homeShell ? '' : '@media(max-width:600px){.top{flex-wrap:wrap;gap:8px}.top .header-actions{width:100%;display:flex;justify-content:flex-end;gap:6px;flex-wrap:wrap}.top .brand{max-width:100%}}');
  document.head.appendChild(style);
  // The main document has a pre-rendered switcher. Bind it as soon as this
  // deferred script runs, without waiting for the large catalog scripts.
  if (window.homeShell) { mountSwitcher(); mountFeedback(); apply(); }
  document.addEventListener('DOMContentLoaded', () => {
    if (pageKind() !== 'other') {
      const pageLanguage = currentLanguage();
      if(beginnerIds.includes(pageKind())) rememberReading('lesson',pageKind());
      try { localStorage.setItem(KEY, JSON.stringify(pageLanguage)); } catch (_) {}
    }
    if (!window.homeShell) mountSwitcher();
    // Resolve the anchor against the original lesson markup, before adding controls.
    const hit=location.hash.match(/^#site-part-([0-9]+)$/);
    if(hit&&!window.homeShell){
      const main=document.querySelector('main')||document.body;
      const el=main.querySelectorAll('p,li,h2,h3,h4,td,th,blockquote,summary,dt,dd')[Number(hit[1])];
      if(el){
        for(let p=el;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
        el.tabIndex=-1;
        requestAnimationFrame(()=>{el.focus({preventScroll:true});el.scrollIntoView({block:'center'});});
      }
    }
    mountStaticReport();
    if (!window.homeShell) mountFeedback();
    mountScrollTop();
    mountBeginnerReturn();
    mountProgressReturn();
    apply();
  });
  window.TalabI18n = Object.freeze({ language, setLanguage, apply, translations, beginnerLessons, beginnerProgress, markBeginner, recentReading, rememberReading, clearRecentReading, feedbackMail });
})();
