'use strict';
const {clickNav}=require('./navigation-action.cjs');
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const lessons=[
  {file:'family-nikah.html',title:/Никах/,required:['https://quran.com/24/32','https://sunnah.com/bukhari:5136']},
  {file:'family-mahr.html',title:/Махр/,required:['https://quran.com/4/4','https://quran.com/2/236','https://quran.com/2/237','https://sunnah.com/bukhari:5150']},
  {file:'family-children.html',title:/Воспитание детей/,required:['https://quran.com/31/13','https://sunnah.com/bukhari:5997']},
  {file:'family-child-rights.html',title:/Права ребёнка в исламе/,required:['https://quran.com/2/233','https://sunnah.com/bukhari:5467','https://sunnah.com/bukhari:2587']},
  {file:'family-parent-duties.html',title:/Обязанности родителей перед детьми/,required:['https://quran.com/66/6','https://sunnah.com/bukhari:7138','https://quran.com/4/10']},
  {file:'family-custody.html',title:/Опека после развода/,required:['https://quran.com/2/233','https://sunnah.com/abudawud:2276','https://www.sistani.org/english/book/48/2372/']},
  {file:'family-child-safety.html',title:/Безопасность ребёнка/,required:['https://quran.com/4/135','https://sunnah.com/bukhari:2444','https://www.who.int/news-room/fact-sheets/detail/violence-against-children']},
  {file:'family-teen-dialogue.html',title:/Подростки/,required:['https://quran.com/31/13-19','https://quran.com/49/12','https://sunnah.com/bukhari:5376','https://www.unicef.org/parenting/child-care/11-tips-communicating-your-teen']},
  {file:'family-filial-duties.html',title:/Почтение к родителям/,required:['https://quran.com/17/23','https://quran.com/31/15','https://sunnah.com/bukhari:5971','https://sunnah.com/bukhari:7257']},
  {file:'family-prophetic-example.html',title:/Семейная жизнь/,required:['https://quran.com/30/21','https://sunnah.com/bukhari:6039']}
];
(async()=>{
const browser=await chromium.launch({headless:true});
try{
  for(const viewport of [{width:390,height:844},{width:1280,height:900}]){
    const page=await browser.newPage({viewport,serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto('http://127.0.0.1:8765/',{waitUntil:'networkidle'});
    await clickNav(page,'library');
    await page.locator('[data-knowledge-group="family"]').click();
    for(const lesson of lessons){
      assert.equal(await page.locator('a[href="'+lesson.file+'"]').count(),1,'Category link '+lesson.file);
    }
    await page.locator('a[href="family-rights.html"]').click();
    await page.waitForURL('**/family-rights.html');
    for(const lesson of lessons){
      assert.equal(await page.locator('#family-curriculum a[href="'+lesson.file+'"]').count(),1,'Overview link '+lesson.file);
      await page.locator('#family-curriculum a[href="'+lesson.file+'"]').click();
      await page.waitForURL('**/'+lesson.file);
      assert.match(await page.locator('h1').textContent(),lesson.title,'Lesson title '+lesson.file);
      assert(await page.locator('section.card').count()>=4,'Must have explanation and practical sections');
      if (lesson.file === 'family-filial-duties.html') {
        assert.equal(await page.locator('section.card').count(),9,
          'Parent respect: nine learning sections');
        assert.equal(await page.locator('.quick-nav a[href^="#filial-"]').count(),9,
          'Parent respect: nine quick navigation anchors');
        assert.equal(await page.locator('#filial-9 details').count(),5,
          'Parent respect: five review questions');
        for(const href of [
          'https://quran.com/17/24','https://quran.com/31/14',
          'https://sunnah.com/bukhari:2620',
          'https://al-islam.org/contemporary-legal-rulings-shii-law-sayyid-ali-hussaini-sistani/b-muamalat',
          'https://seekersguidance.org/answers/general-counsel/obeying-ones-parents-and-maintaining-ties-of-kinship/',
          'https://www.who.int/news-room/fact-sheets/detail/abuse-of-older-people'
        ])assert(await page.locator('a[href="'+href+'"]').count()>0,
          'Parent respect missing evidence: '+href);
        const body=await page.locator('main').innerText();
        for(const phrase of [
          'не прямая речь Лукмана',
          'Контекст хадиса — приказ военного командира своим людям войти в разожжённый им огонь',
          'не удостоверенный консенсус всех суннитских школ',
          'не единое правило всех шиитов, суннитов или исмаилитов',
          'не является требованием терпеть насилие или оставаться в опасном доме'
        ])assert(body.includes(phrase),'Parent respect limitation missing: '+phrase);
      }
      if (lesson.file === 'family-teen-dialogue.html') {
        assert.equal(await page.locator('section.card').count(),9,
          'Teen dialogue must have nine topic sections');
        assert.equal(await page.locator('.quick-nav a[href^="#teen-"]').count(),9,
          'Teen dialogue quick navigation must cover nine sections');
        assert.equal(await page.locator('#teen-9 details').count(),5,
          'Teen dialogue lesson must have five self-checks');
        for(const href of [
          'https://quran.com/31/14-15','https://quran.com/16/125',
          'https://quran.com/20/132','https://sunnah.com/bukhari:6125',
          'https://www.unicef.org/parenting/mental-health/teens-risky-behaviours',
          'https://www.who.int/news-room/fact-sheets/detail/adolescent-mental-health'
        ])assert(await page.locator('a[href="'+href+'"]').count()>0,'Teen dialogue source missing '+href);
        const body=await page.locator('main').innerText();
        for(const phrase of [
          '31:14–15 — отдельное кораническое наставление о родителях',
          'не устанавливает готовое правило о проверке телефона подростка',
          'урок не отменяет и не переписывает содержание Абу Дауд 495',
          'Ни один отдельный признак не равен диагнозу',
          'При непосредственной опасности для жизни или угрозе самоповреждения'
        ])assert(body.includes(phrase),'Teen dialogue caveat absent '+phrase);
      }
      if (lesson.file === 'family-child-safety.html') {
        assert.equal(await page.locator('section.card').count(),8,
          'Child safety lesson must contain eight sections');
        assert.equal(await page.locator('.quick-nav a[href^="#safety-"]').count(),8,
          'Child safety lesson must link to every section');
        assert.equal(await page.locator('#safety-8 details').count(),5,
          'Child safety lesson must have five questions');
        for(const href of [
          'https://quran.com/16/90',
          'https://quran.com/49/11',
          'https://sunnah.com/bukhari:5997',
          'https://www.who.int/news-room/fact-sheets/detail/corporal-punishment-and-health',
          'https://www.tusla.ie/children-first/mandated-persons/how-should-i-deal-with-a-disclosure-of-abuse-from-a-child/',
          'https://www.unicef.org/parenting/child-care/what-to-do-if-your-child-is-experiencing-cyberbullying'
        ])assert(await page.locator('a[href="'+href+'"]').count()>0,'Child-safety source missing '+href);
        const body=await page.locator('main').innerText();
        for(const phrase of ['Не обещать абсолютную тайну','не заменяет профессиональную защиту или расследование',
          'не дословные цитаты из Корана, хадисов и не юридические инструкции для всех стран'])
          assert(body.includes(phrase),'Missing safeguarding note '+phrase);
      }
      if (lesson.file === 'family-custody.html') {
        assert.equal(await page.locator('section.card').count(),8,
          'Custody lesson must have eight sections');
        assert.equal(await page.locator('.quick-nav a[href^="#custody-"]').count(),8,
          'Every custody section must be linked');
        assert.equal(await page.locator('#custody-8 details').count(),5,
          'Custody lesson must have five self-check questions');
        const links=[
          'https://quran.com/2/233','https://quran.com/65/6','https://quran.com/65/7',
          'https://sunnah.com/abudawud:2276','https://sunnah.com/abudawud:2277',
          'https://dorar.net/en/feqhia/461',
          'https://www.sistani.org/english/book/48/2372/',
          'https://www.unicef.org/uruguay/crianza/etapa-escolar/cuando-los-padres-con-hijos-se-separan-algunas-recomendaciones'
        ];
        for(const href of links)assert(await page.locator('a[href="'+href+'"]').count()>0,
          'Custody source absent '+href);
        const lessonText=await page.locator('main').innerText();
        for(const phrase of [
          'не обязательно один и тот же вопрос',
          'не устанавливает универсальную возрастную границу передачи опеки',
          'не единые действующие законы всех мусульманских стран',
          'позиция конкретного джафаритского правоведа',
          'при реальных угрозах и насилии нельзя требовать опасных встреч'
        ]) assert(lessonText.includes(phrase),'Custody context warning absent '+phrase);
      }
      if (lesson.file === 'family-parent-duties.html') {
        assert.equal(await page.locator('section.card').count(),7,
          'Parental duties must include seven focused sections');
        assert.equal(await page.locator('.quick-nav a[href^="#duty-"]').count(),7,
          'Parental duties quick navigation must cover all sections');
        assert.equal(await page.locator('#duty-7 details').count(),5,
          'Parental duties self check must have five questions');
        for (const href of [
          'https://quran.com/66/6',
          'https://quran.com/65/7',
          'https://quran.com/4/10',
          'https://sunnah.com/bukhari:2587',
          'https://www.fiqhpedia.org/articles/article:kwfe:v11:a084?lang=en',
          'https://seekersguidance.org/answers/hanafi-fiqh/estate-division-and-the-sunna-of-equal-treatment-of-children-in-gift-giving/',
          'https://al-islam.org/children-quran-and-sunnah-muhammadi-reyshahri/chapter-4-ethics-upbringing',
        ]) {
          assert(await page.locator('a[href="'+href+'"]').count()>0,
            'Parental duties lesson missing evidence link '+href);
        }
        const body=await page.locator('main').innerText();
        for (const phrase of [
          'в контексте суры о разводе и связанных обязательствах',
          'Это разногласие именно о прижизненных дарах',
          'не удостоверенный консенсус всех шиитских',
          'Вторичные правовые материалы, не Коран и не хадисы',
          'не утверждение, что нормы наследования можно менять',
        ]) assert(body.includes(phrase),'Parental duties context caveat missing: '+phrase);
      }
      if (lesson.file === 'family-child-rights.html') {
        assert.equal(await page.locator('section.card').count(),8,
          'Child rights must contain eight focused sections');
        assert.equal(await page.locator('.quick-nav a[href^="#right-"]').count(),8,
          'Each child right section needs quick navigation');
        assert.equal(await page.locator('#right-8 details').count(),5,
          'Child rights should include five source-aware checks');
        for (const href of [
          'https://quran.com/17/31',
          'https://quran.com/2/233',
          'https://quran.com/20/132',
          'https://quran.com/49/11',
          'https://quran.com/4/2',
          'https://quran.com/4/9',
          'https://sunnah.com/bukhari:5364',
          'https://sunnah.com/bukhari:5467',
          'https://sunnah.com/bukhari:2587',
        ]) {
          assert.equal(await page.locator('a[href="'+href+'"]').count()>0,true,
            'Child-rights source is absent '+href);
        }
        const pageText=await page.locator('main').innerText();
        for (const phrase of [
          'конкретный запрет на убийство',
          'Описание тахника не является медицинской рекомендацией',
          'Контекст аята связан с кормлением',
          'Аят 49:11 обращён к верующим в целом',
          'Это рассказ о дарении одному из детей',
          'Эти аяты имеют конкретные имущественные и опекунские контексты',
        ]) {
          assert(pageText.includes(phrase),'Missing child-rights source-boundary explanation '+phrase);
        }
      }
      if (lesson.file === 'family-children.html') {
        assert.equal(await page.locator('section.card').count(),8,
          'Child upbringing needs 8 deliberate learning sections');
        assert.equal(await page.locator('.quick-nav a[href^="#section-"]').count(),8,
          'All child upbringing sections must be accessible from navigation');
        assert.equal(await page.locator('#section-8 details').count(),6,
          'Child upbringing must have six source-aware self checks');
        assert.equal(await page.locator('[data-age-stage]').count(),3,
          'Child upbringing should offer three age-sensitive examples');
        for (const id of ['early','school','teen']) {
          assert.equal(await page.locator('#age-'+id+'[data-age-stage="'+id+'"]').count(),1,
            'Age guide missing: '+id);
          assert.equal(await page.locator('.subnav a[href="#age-'+id+'"]').count(),1,
            'Age sub-navigation missing: '+id);
        }
        for (const link of [
          'https://sunnah.com/abudawud:495',
          'https://quran.com/16/125',
          'https://www.unicef.org/parenting/mental-health/build-foundation-0-5-years',
          'https://www.unicef.org/parenting/child-care/11-tips-communicating-your-teen',
          'https://www.unicef.org/parenting/child-care/how-discipline-your-child-smart-and-healthy-way',
        ]) {
          assert(await page.locator('a[href="'+link+'"]').count()>0,
            'Age guidance must cite and distinguish source: '+link);
        }
        for (const href of [
          'https://sunnah.com/bukhari:2587',
          'https://quran.com/20/132',
          'https://quran.com/31/14-15',
          'https://quran.com/31/16-19',
        ]) {
          assert(await page.locator('a[href="'+href+'"]').count()>=1,
            'Child lesson missing newly verified primary source '+href);
        }
        const contents=await page.locator('main').innerText();
        for(const phrase of [
          '31:14–15 — кораническое наставление о родителях',
          'Это хадис именно о несправедливом выделении',
          'современные педагогические рекомендации',
          'не устанавливает конкретный возраст ребёнка',
          'Страх, угрозы, насилие и публичное унижение',
          'В нём присутствует упоминание телесного наказания',
          'современные педагогические рекомендации',
          'не дословные наставления Пророка',
          'не рекомендует телесные наказания',
        ]) {
          assert(contents.includes(phrase),'Child upbringing evidence boundary missing: '+phrase);
        }
      }
      assert.equal(await page.locator('#source-policy').count(),0,'Editorial status must be centralized, not underneath a lesson');
      assert(await page.locator('details summary').count()>=2,'Must have self checks');
      for(const href of lesson.required){
        assert(await page.locator('a[href="'+href+'"]').count()>0,'Missing primary source '+href);
      }
      const dims=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:innerWidth}));
      assert(dims.scroll<=dims.width+1,'Horizontal overflow '+lesson.file+' at '+viewport.width);
      await page.screenshot({path:'family-'+lesson.file.replace('.html','')+'-'+viewport.width+'.png',fullPage:true});
      await page.goBack({waitUntil:'networkidle'});
      assert.match(await page.locator('h1').textContent(),/Муж и жена/,'Back returns to overview');
    }
    // Linked source guide: supplementary reference, not lesson eleven.
    await page.goto('http://127.0.0.1:8765/family-rights.html',{waitUntil:'networkidle'});
    await page.locator('a[href="family-difficult-passages.html#difficult-2"]').click();
    await page.waitForURL('**/family-difficult-passages.html#difficult-2');
    assert.match(await page.locator('h1').textContent(),/Сложные семейные тексты/);
    assert.equal(await page.locator('section.card').count(),7,
      'Sensitive-source guide must have seven sections');
    assert.equal(await page.locator('.quick-nav a[href^="#difficult-"]').count(),7,
      'Sensitive-source guide must have seven navigation anchors');
    assert.equal(await page.locator('#difficult-7 details').count(),5,
      'Sensitive-source guide must have five questions');
    for(const href of [
      'https://quran.com/4/34',
      'https://quran.com/an-nisa/34/tafsirs/en-tafisr-ibn-kathir',
      'https://sunnah.com/muslim:1218a',
      'https://sunnah.com/muslim:2328a',
      'https://sunnah.com/abudawud:495',
      'https://alsalam.ac.uk/an-investigation-of-the-hadith-beat-them-for-it-when-they-are-ten-years-old/'
    ])assert(await page.locator('a[href="'+href+'"]').count()>0,
      'Missing sensitive-source reference '+href);
    const guideText=await page.locator('main').innerText();
    for(const phrase of ['не одиннадцатый урок','не «позиция всех шиитов»',
      'не хадисовед и не муфтий','При непосредственной угрозе жизни или здоровью'])
      assert(guideText.includes(phrase),'Sensitive-source guide caveat missing '+phrase);
    const guideDims=await page.evaluate(()=>({
      scroll:document.documentElement.scrollWidth,width:innerWidth
    }));
    assert(guideDims.scroll<=guideDims.width+1,'Source guide overflow at '+viewport.width);
    await page.screenshot({path:'family-difficult-passages-'+viewport.width+'.png',fullPage:true});
    await page.goto('http://127.0.0.1:8765/',{waitUntil:'networkidle'});
    await page.locator('#reviewBtn').click();
    assert.equal(await page.locator('#family-review-status').count(),1,'Family status must be visible in Sources and Review');
    const reviewText=await page.locator('#family-review-status').innerText();
    assert.match(reviewText,/Независимая содержательная проверка.+не проводилась/,'Review state must be honest');
    assert.deepEqual(errors,[],'No browser JS errors');
    await page.close();
  }
} finally {await browser.close()}
console.log('PASS: family lessons, sources and mobile/desktop navigation');
})().catch(err=>{console.error(err);process.exit(1)});
