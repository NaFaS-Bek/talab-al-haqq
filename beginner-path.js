// Editorial draft of the 23-session learning route. Loaded only on #beginner.
const beginnerCoursePlan = {
  "schemaVersion": 1,
  "status": "editorial-draft",
  "base": "2f290e145a7d00ebb5626a394f222181fbab6cb5",
  "route": "#beginner",
  "progressRoute": "#progress",
  "hrefBase": "site-root",
  "pace": [
    {
      "id": "free",
      "label": {
        "ru": "В своём темпе",
        "tg": "Бо суръати худ"
      }
    },
    {
      "id": "daily",
      "label": {
        "ru": "Одно занятие в день",
        "tg": "Ҳар рӯз як дарс"
      }
    },
    {
      "id": "pair",
      "label": {
        "ru": "Два коротких занятия",
        "tg": "Ду дарси кӯтоҳ"
      }
    }
  ],
  "review": {
    "everyDistinctLessons": 10,
    "intervalDays": 7,
    "maxItems": 3,
    "optional": true,
    "prompt": {
      "ru": "Вспомните цель и повторите задание. Если что-то забыли, откройте подсказку.",
      "tg": "Ҳадафро ба ёд оред ва супоришро такрор кунед. Агар чизеро фаромӯш карда бошед, ба мавод нигаред."
    }
  },
  "sources": {
    "B8": {
      "type": "sunniHadith",
      "url": "https://sunnah.com/bukhari:8"
    },
    "B757": {
      "type": "sunniHadith",
      "url": "https://sunnah.com/bukhari:757"
    },
    "S": {
      "type": "jafariSistani",
      "url": "https://www.sistani.org/english/book/48/2154/"
    },
    "A": {
      "type": "teaching",
      "url": "https://d1.islamhouse.com/data/en/ih_books/single2/en-tajweed-sahih-international.pdf"
    },
    "5:6": {
      "type": "quran",
      "url": "https://quran.com/5/6"
    },
    "4:103": {
      "type": "quran",
      "url": "https://quran.com/4/103"
    },
    "2:144": {
      "type": "quran",
      "url": "https://quran.com/2/144"
    },
    "1:1": {
      "type": "quran",
      "url": "https://quran.com/1/1"
    },
    "2:183": {
      "type": "quran",
      "url": "https://quran.com/2/183"
    },
    "2:187": {
      "type": "quran",
      "url": "https://quran.com/2/187"
    },
    "2:185": {
      "type": "quran",
      "url": "https://quran.com/2/185"
    },
    "2:43": {
      "type": "quran",
      "url": "https://quran.com/2/43"
    },
    "9:60": {
      "type": "quran",
      "url": "https://quran.com/9/60"
    },
    "3:97": {
      "type": "quran",
      "url": "https://quran.com/3/97"
    },
    "2:196": {
      "type": "quran",
      "url": "https://quran.com/2/196"
    }
  },
  "stages": [
    {
      "id": "five-pillars",
      "phase": 1,
      "title": {
        "ru": "Пять столпов ислама",
        "tg": "Панҷ рукни ислом"
      },
      "lessons": [
        {
          "id": "five-pillars-1",
          "order": 1,
          "minutes": 8,
          "title": {
            "ru": "Карта пяти столпов",
            "tg": "Харитаи панҷ рукн"
          },
          "goal": {
            "ru": "Узнать названия пяти тем в обзоре.",
            "tg": "Номи панҷ мавзӯъро аз шарҳ пайдо кунед."
          },
          "practice": {
            "ru": "Прочитайте пять заголовков. Закройте страницу, назовите знакомые темы и выберите одну для возвращения.",
            "tg": "Панҷ сарлавҳаро хонед. Саҳифаро пӯшед, мавзӯъҳои шиносро ном баред ва якеро барои такрор интихоб кунед."
          },
          "links": [
            {
              "ru": {
                "label": "Пять столпов ислама",
                "href": "five-pillars.html?from=beginner"
              },
              "tg": {
                "label": "Панҷ рукни ислом",
                "href": "five-pillars-tg.html?from=beginner"
              }
            }
          ],
          "sourceIds": [
            "B8"
          ],
          "scope": "overview"
        },
        {
          "id": "five-pillars-2",
          "order": 2,
          "minutes": 5,
          "title": {
            "ru": "Слова и действия",
            "tg": "Сухан ва амал"
          },
          "goal": {
            "ru": "Отличить название свидетельства от названий видов поклонения.",
            "tg": "Номи шаҳодатро аз номи дигар ибодатҳо фарқ кунед."
          },
          "practice": {
            "ru": "Найдите в обзоре описание свидетельства и названия других видов поклонения. Объясните различие своими словами.",
            "tg": "Дар шарҳ тавсифи шаҳодат ва номи дигар ибодатҳоро ёбед. Фарқро бо суханони худ баён кунед."
          },
          "links": [
            {
              "ru": {
                "label": "Свидетельство веры",
                "href": "five-pillars.html?from=beginner#shahada"
              },
              "tg": {
                "label": "Шаҳодат",
                "href": "five-pillars-tg.html?from=beginner#shahada"
              }
            }
          ],
          "sourceIds": [
            "B8"
          ],
          "scope": "overview"
        }
      ]
    },
    {
      "id": "pillar-shahada",
      "phase": 1,
      "title": {
        "ru": "Шахада",
        "tg": "Шаҳодат"
      },
      "lessons": [
        {
          "id": "pillar-shahada-1",
          "order": 3,
          "minutes": 7,
          "title": {
            "ru": "Две части свидетельства",
            "tg": "Ду қисми шаҳодат"
          },
          "goal": {
            "ru": "Понять, о чём говорит каждая часть.",
            "tg": "Маънои ҳар қисми шаҳодатро фаҳмед."
          },
          "practice": {
            "ru": "Прочитайте объяснение. Скажите своими словами, что говорится об Аллахе и что о Мухаммаде ﷺ.",
            "tg": "Шарҳро хонед. Бо суханони худ бигӯед, ки дар бораи Аллоҳ ва Муҳаммад ﷺ чӣ гуфта мешавад."
          },
          "links": [
            {
              "ru": {
                "label": "Смысл и подготовка",
                "href": "pillar-shahada.html?from=beginner#meaning"
              },
              "tg": {
                "label": "Маъно ва омодагӣ",
                "href": "pillar-shahada-tg.html?from=beginner#meaning"
              }
            }
          ],
          "sourceIds": [
            "B8"
          ],
          "scope": "overview"
        },
        {
          "id": "pillar-shahada-2",
          "order": 4,
          "minutes": 6,
          "title": {
            "ru": "Смысл и звучание",
            "tg": "Маъно ва талаффуз"
          },
          "goal": {
            "ru": "Различать объяснение смысла и образец произношения.",
            "tg": "Шарҳи маъноро аз намунаи талаффуз фарқ кунед."
          },
          "practice": {
            "ru": "В примере найдите, что человек хочет понять. Подготовьте один вопрос для учителя о произношении.",
            "tg": "Аз мисол фаҳмед, ки шахс чиро донистан мехоҳад. Барои омӯзгор як савол дар бораи талаффуз омода кунед."
          },
          "links": [
            {
              "ru": {
                "label": "Пример из жизни",
                "href": "pillar-shahada.html?from=beginner#example"
              },
              "tg": {
                "label": "Намуна аз зиндагӣ",
                "href": "pillar-shahada-tg.html?from=beginner#example"
              }
            },
            {
              "ru": {
                "label": "Важные ограничения",
                "href": "pillar-shahada.html?from=beginner#limits"
              },
              "tg": {
                "label": "Маҳдудиятҳои муҳим",
                "href": "pillar-shahada-tg.html?from=beginner#limits"
              }
            }
          ],
          "sourceIds": [
            "B8"
          ],
          "scope": "overview"
        }
      ]
    },
    {
      "id": "wudu-steps",
      "phase": 2,
      "title": {
        "ru": "Омовение по шагам",
        "tg": "Таҳорат қадам ба қадам"
      },
      "lessons": [
        {
          "id": "wudu-steps-1",
          "order": 5,
          "minutes": 10,
          "title": {
            "ru": "Три вида очищения",
            "tg": "Се навъи покшавӣ"
          },
          "goal": {
            "ru": "Различить вуду, гусль и таяммум.",
            "tg": "Вузӯ, ғусл ва таяммумро аз ҳам фарқ кунед."
          },
          "practice": {
            "ru": "Найдите все три термина. Для каждого укажите, где прочитать об условиях его применения.",
            "tg": "Ҳар се истилоҳро ёбед. Барои ҳар кадом нишон диҳед, ки шартҳои онро аз куҷо хондан мумкин аст."
          },
          "links": [
            {
              "ru": {
                "label": "Основание в Коране",
                "href": "wudu-steps.html?from=beginner#basis"
              },
              "tg": {
                "label": "Асос дар Қуръон",
                "href": "wudu-steps-tg.html?from=beginner#basis"
              }
            },
            {
              "ru": {
                "label": "Что такое тахарат, вуду и гусль? Когда нужно омовение?",
                "href": "wudu-steps.html?from=beginner#when-needed-heading"
              },
              "tg": {
                "label": "Таҳорат, вузӯ ва ғусл чист? Кай таҳорат лозим аст?",
                "href": "wudu-steps-tg.html?from=beginner#when-needed-heading"
              }
            }
          ],
          "sourceIds": [
            "5:6"
          ],
          "scope": "tradition"
        },
        {
          "id": "wudu-steps-2",
          "order": 6,
          "minutes": 12,
          "title": {
            "ru": "Один порядок за раз",
            "tg": "Як тартиб дар як дарс"
          },
          "goal": {
            "ru": "Научиться читать инструкцию с указанием школы.",
            "tg": "Бифаҳмед, ки дастур ба кадом мазҳаб тааллуқ дорад."
          },
          "practice": {
            "ru": "Выберите один подписанный пример. Проследите действия по порядку и найдите его источник. Если вашей практики нет, запишите вопрос наставнику.",
            "tg": "Як намунаеро интихоб кунед, ки мазҳабаш нишон дода шудааст. Тартиби амалҳо ва сарчашмаро ёбед. Агар тарзи амали худро наёбед, барои устод савол нависед."
          },
          "links": [
            {
              "ru": {
                "label": "Общая подготовка",
                "href": "wudu-steps.html?from=beginner#prep"
              },
              "tg": {
                "label": "Омодагии умумӣ",
                "href": "wudu-steps-tg.html?from=beginner#prep"
              }
            },
            {
              "ru": {
                "label": "Омовение в пяти правовых школах: четыре суннитские и джафаритская",
                "href": "wudu-steps.html?from=beginner#school-guides-heading"
              },
              "tg": {
                "label": "Таҳорат дар панҷ мазҳаби фиқҳӣ: чор суннӣ ва ҷаъфарӣ",
                "href": "wudu-steps-tg.html?from=beginner#school-guides-heading"
              }
            },
            {
              "ru": {
                "label": "Очищение в традиции исмаилитов-низаритов",
                "href": "wudu-steps.html?from=beginner#nizari-scope-title"
              },
              "tg": {
                "label": "Покшавӣ дар анъанаи исмоилиёни низорӣ",
                "href": "wudu-steps-tg.html?from=beginner#nizari-scope-title"
              }
            }
          ],
          "sourceIds": [
            "5:6",
            "S"
          ],
          "scope": "tradition"
        },
        {
          "id": "wudu-steps-3",
          "order": 7,
          "minutes": 10,
          "title": {
            "ru": "Нарушение или сомнение",
            "tg": "Шикастани таҳорат ё шубҳа"
          },
          "goal": {
            "ru": "Найти, где разобраны две разные ситуации.",
            "tg": "Бахшҳои ба ду ҳолати гуногун бахшидашударо ёбед."
          },
          "practice": {
            "ru": "Сопоставьте один пример нарушения с примером сомнения. Уточните, для какой школы приведён ответ.",
            "tg": "Як мисоли шикастани таҳоратро бо мисоли шубҳа муқоиса кунед. Бубинед, ки ҷавоб ба кадом мазҳаб дахл дорад."
          },
          "links": [
            {
              "ru": {
                "label": "Что нарушает омовение?",
                "href": "wudu-steps.html?from=beginner#nullifiers-heading"
              },
              "tg": {
                "label": "Чӣ таҳоратро мешиканад?",
                "href": "wudu-steps-tg.html?from=beginner#nullifiers-heading"
              }
            },
            {
              "ru": {
                "label": "Сомнения, особые обстоятельства и завершение",
                "href": "wudu-steps.html?from=beginner#doubts-heading"
              },
              "tg": {
                "label": "Шубҳа, ҳолатҳои махсус ва анҷом",
                "href": "wudu-steps-tg.html?from=beginner#doubts-heading"
              }
            }
          ],
          "sourceIds": [
            "5:6",
            "S"
          ],
          "scope": "tradition"
        },
        {
          "id": "wudu-steps-4",
          "order": 8,
          "minutes": 10,
          "title": {
            "ru": "Когда условия меняются",
            "tg": "Вақте шароит дигар мешавад"
          },
          "goal": {
            "ru": "Найти отдельные объяснения гусля и таяммума.",
            "tg": "Шарҳи ҷудогонаи ғусл ва таяммумро ёбед."
          },
          "practice": {
            "ru": "Прочитайте вводные абзацы. Покажите, в каком из них искать случай отсутствия воды. Личную ситуацию обсудите с наставником.",
            "tg": "Сархатҳои аввалро хонед. Нишон диҳед, ки ҳолати набудани об дар куҷо шарҳ ёфтааст. Ҳолати шахсии худро бо устод баррасӣ кунед."
          },
          "links": [
            {
              "ru": {
                "label": "Гусль: когда требуется полное омовение и как его совершить",
                "href": "wudu-steps.html?from=beginner#ghusl-heading"
              },
              "tg": {
                "label": "Ғусл: кай таҳорати пурра лозим аст ва чӣ гуна анҷом дода мешавад?",
                "href": "wudu-steps-tg.html?from=beginner#ghusl-heading"
              }
            },
            {
              "ru": {
                "label": "Таяммум: когда вода недоступна или её нельзя использовать",
                "href": "wudu-steps.html?from=beginner#tayammum-heading"
              },
              "tg": {
                "label": "Таяммум: вақте об дастрас нест ё истифодааш имкон надорад",
                "href": "wudu-steps-tg.html?from=beginner#tayammum-heading"
              }
            }
          ],
          "sourceIds": [
            "5:6"
          ],
          "scope": "tradition"
        }
      ]
    },
    {
      "id": "pillar-salah",
      "phase": 2,
      "title": {
        "ru": "Намаз: основные понятия",
        "tg": "Намоз: мафҳумҳои асосӣ"
      },
      "lessons": [
        {
          "id": "pillar-salah-1",
          "order": 9,
          "minutes": 8,
          "title": {
            "ru": "Перед молитвой",
            "tg": "Пеш аз намоз"
          },
          "goal": {
            "ru": "Различить время молитвы и направление кыблы.",
            "tg": "Вақти намоз ва самти қибларо фарқ кунед."
          },
          "practice": {
            "ru": "Составьте две подсказки для себя. Где уточнить местное время намаза? Как узнать направление кыблы?",
            "tg": "Ба ду савол ҷавоб омода кунед. Вақти намозро дар маҳалли худ аз куҷо мефаҳмед? Самти қибларо чӣ гуна меёбед?"
          },
          "links": [
            {
              "ru": {
                "label": "Смысл и подготовка",
                "href": "pillar-salah.html?from=beginner#meaning"
              },
              "tg": {
                "label": "Маъно ва омодагӣ",
                "href": "pillar-salah-tg.html?from=beginner#meaning"
              }
            }
          ],
          "sourceIds": [
            "4:103",
            "2:144"
          ],
          "scope": "overview"
        },
        {
          "id": "pillar-salah-2",
          "order": 10,
          "minutes": 8,
          "title": {
            "ru": "Что такое ракаат",
            "tg": "Ракаат чист"
          },
          "goal": {
            "ru": "Узнать в описании один цикл молитвы.",
            "tg": "Аз рӯйи тавсиф як даври намозро шиносед."
          },
          "practice": {
            "ru": "Найдите поясной и земной поклоны. Покажите, в каком порядке они описаны.",
            "tg": "Рукуъ ва саҷдаро ёбед. Нишон диҳед, ки онҳо бо кадом тартиб зикр шудаанд."
          },
          "links": [
            {
              "ru": {
                "label": "Как это делается: по шагам",
                "href": "pillar-salah.html?from=beginner#procedure"
              },
              "tg": {
                "label": "Қадам ба қадам",
                "href": "pillar-salah-tg.html?from=beginner#procedure"
              }
            },
            {
              "ru": {
                "label": "Пример из жизни",
                "href": "pillar-salah.html?from=beginner#example"
              },
              "tg": {
                "label": "Намуна аз зиндагӣ",
                "href": "pillar-salah-tg.html?from=beginner#example"
              }
            }
          ],
          "sourceIds": [
            "B757"
          ],
          "scope": "overview"
        }
      ]
    },
    {
      "id": "salah-steps",
      "phase": 2,
      "title": {
        "ru": "Намаз по шагам",
        "tg": "Намоз қадам ба қадам"
      },
      "lessons": [
        {
          "id": "salah-steps-1",
          "order": 11,
          "minutes": 12,
          "title": {
            "ru": "Первый ракаат",
            "tg": "Ракаати аввал"
          },
          "goal": {
            "ru": "Проследить начало учебного примера.",
            "tg": "Оғози намунаи таълимиро пайгирӣ кунед."
          },
          "practice": {
            "ru": "Читайте по одному шагу. После каждого назовите следующее движение и сверьтесь с текстом.",
            "tg": "Қадамҳоро як-як хонед. Баъди ҳар қадам ҳаракати навбатиро ном баред ва бо матн муқоиса кунед."
          },
          "links": [
            {
              "ru": {
                "label": "Перед началом",
                "href": "salah-steps.html?from=beginner#ready-title"
              },
              "tg": {
                "label": "Пеш аз оғоз",
                "href": "salah-steps-tg.html?from=beginner#ready-title"
              }
            },
            {
              "ru": {
                "label": "Первый ракаат",
                "href": "salah-steps.html?from=beginner#first-title"
              },
              "tg": {
                "label": "Ракаати аввал",
                "href": "salah-steps-tg.html?from=beginner#first-title"
              }
            }
          ],
          "sourceIds": [
            "B757"
          ],
          "scope": "tradition"
        },
        {
          "id": "salah-steps-2",
          "order": 12,
          "minutes": 10,
          "title": {
            "ru": "Второй ракаат",
            "tg": "Ракаати дуюм"
          },
          "goal": {
            "ru": "Найти переход к завершению молитвы.",
            "tg": "Гузариш ба анҷоми намозро ёбед."
          },
          "practice": {
            "ru": "Сравните с первым ракаатом. Найдите в этом примере ташаххуд и завершение. Не переносите число ракаатов на все молитвы.",
            "tg": "Бо ракаати аввал муқоиса кунед. Дар ин намуна ташаҳҳуд ва анҷоми намозро ёбед. Шумораи ракаатҳои ин намунаро ба ҳамаи намозҳо нисбат надиҳед."
          },
          "links": [
            {
              "ru": {
                "label": "Второй ракаат и завершение",
                "href": "salah-steps.html?from=beginner#second-title"
              },
              "tg": {
                "label": "Ракаати дуюм ва анҷом",
                "href": "salah-steps-tg.html?from=beginner#second-title"
              }
            }
          ],
          "sourceIds": [
            "B757"
          ],
          "scope": "tradition"
        },
        {
          "id": "salah-steps-3",
          "order": 13,
          "minutes": 9,
          "title": {
            "ru": "Как читать сравнение",
            "tg": "Муқоисаро чӣ гуна хонем"
          },
          "goal": {
            "ru": "Различать пример и позицию конкретной традиции.",
            "tg": "Намуна ва назари анъанаи муайянро фарқ кунед."
          },
          "practice": {
            "ru": "Выберите один вопрос, например положение рук. Найдите название традиции и ссылку на её источник. Не соединяйте разные порядки.",
            "tg": "Як масъала, масалан ҳолати дастҳоро интихоб кунед. Номи анъана ва пайванди манбаи онро ёбед. Тартибҳои гуногунро бо ҳам наомезед."
          },
          "links": [
            {
              "ru": {
                "label": "Где различаются практики",
                "href": "salah-steps.html?from=beginner#differences-title"
              },
              "tg": {
                "label": "Фарқиятҳои амалия",
                "href": "salah-steps-tg.html?from=beginner#differences-title"
              }
            },
            {
              "ru": {
                "label": "Сравнение практик",
                "href": "salah-comparison.html"
              },
              "tg": {
                "label": "Муқоисаи амалияҳо",
                "href": "salah-comparison-tg.html"
              }
            }
          ],
          "sourceIds": [
            "B757"
          ],
          "scope": "tradition"
        }
      ]
    },
    {
      "id": "arabic-reading-signs",
      "phase": 3,
      "title": {
        "ru": "Арабские буквы и огласовки",
        "tg": "Ҳарфҳо ва ҳаракатҳои арабӣ"
      },
      "lessons": [
        {
          "id": "arabic-reading-signs-1",
          "order": 14,
          "minutes": 8,
          "title": {
            "ru": "Буква и огласовка",
            "tg": "Ҳарф ва ҳаракат"
          },
          "goal": {
            "ru": "Отличить основную форму буквы от знака гласного.",
            "tg": "Шакли асосии ҳарфро аз аломати садонок фарқ кунед."
          },
          "practice": {
            "ru": "Выберите три буквы в таблице. На одном примере покажите букву и огласовку по отдельности.",
            "tg": "Аз ҷадвал се ҳарф интихоб кунед. Дар як мисол ҳарф ва ҳаракатро ҷудогона нишон диҳед."
          },
          "links": [
            {
              "ru": {
                "label": "Арабский алфавит и огласовки",
                "href": "arabic-reading-signs.html?from=beginner#alphabet"
              },
              "tg": {
                "label": "Алифбои арабӣ ва ҳаракатҳо",
                "href": "arabic-reading-signs-tg.html?from=beginner#alphabet"
              }
            }
          ],
          "sourceIds": [
            "A"
          ],
          "scope": "literacy"
        },
        {
          "id": "arabic-reading-signs-2",
          "order": 15,
          "minutes": 8,
          "title": {
            "ru": "Сукун и шадда",
            "tg": "Сукун ва ташдид"
          },
          "goal": {
            "ru": "Узнавать два знака в примерах.",
            "tg": "Ду аломатро дар мисолҳо шиносед."
          },
          "practice": {
            "ru": "Найдите по одному примеру. Закройте подписи и покажите, где обозначено удвоение.",
            "tg": "Барои ҳар аломат як мисол ёбед. Шарҳҳоро пӯшонед ва нишон диҳед, ки дар куҷо ҳамсадо дучанд мешавад."
          },
          "links": [
            {
              "ru": {
                "label": "2. Согласная без гласной, удвоение и окончания",
                "href": "arabic-reading-signs.html?from=beginner#others"
              },
              "tg": {
                "label": "2. Ҳамсадои бе садонок, дучандкунӣ ва пасвандҳо",
                "href": "arabic-reading-signs-tg.html?from=beginner#others"
              }
            }
          ],
          "sourceIds": [
            "A"
          ],
          "scope": "literacy"
        },
        {
          "id": "arabic-reading-signs-3",
          "order": 16,
          "minutes": 10,
          "title": {
            "ru": "Долгота и пауза",
            "tg": "Дарозӣ ва таваққуф"
          },
          "goal": {
            "ru": "Различить указание на долготу и знак остановки.",
            "tg": "Аломати дарозиро аз аломати таваққуф фарқ кунед."
          },
          "practice": {
            "ru": "Сравните два примера. Найдите пояснение к каждому знаку. Звучание уточните у преподавателя.",
            "tg": "Ду мисолро муқоиса кунед. Шарҳи ҳар аломатро ёбед. Талаффузро аз омӯзгор пурсед."
          },
          "links": [
            {
              "ru": {
                "label": "3. Долгота звука",
                "href": "arabic-reading-signs.html?from=beginner#length"
              },
              "tg": {
                "label": "3. Дарозии овоз",
                "href": "arabic-reading-signs-tg.html?from=beginner#length"
              }
            },
            {
              "ru": {
                "label": "4. Знаки остановки в мусхафе",
                "href": "arabic-reading-signs.html?from=beginner#stops"
              },
              "tg": {
                "label": "4. Аломатҳои таваққуф дар мусҳаф",
                "href": "arabic-reading-signs-tg.html?from=beginner#stops"
              }
            }
          ],
          "sourceIds": [
            "A"
          ],
          "scope": "literacy"
        },
        {
          "id": "arabic-reading-signs-4",
          "order": 17,
          "minutes": 10,
          "title": {
            "ru": "Первый аят в разделе Корана",
            "tg": "Ояти аввал дар бахши Қуръон"
          },
          "goal": {
            "ru": "Научиться находить суру и аят по номеру.",
            "tg": "Аз рӯйи рақам ёфтани сура ва оятро омӯзед."
          },
          "practice": {
            "ru": "В разделе Корана откройте «Аль-Фатиху», 1:1. Найдите в тексте знакомую букву. Покажите отдельно арабский текст и передачу смысла. Вернитесь к таблице.",
            "tg": "Дар бахши Қуръон сураи «Фотиҳа», 1:1-ро кушоед. Ҳарфи шиносро ёбед. Матни арабӣ ва тарҷумаи маъноро ҷудогона нишон диҳед. Ба ҷадвал баргардед."
          },
          "links": [
            {
              "ru": {
                "label": "Арабский алфавит и огласовки",
                "href": "arabic-reading-signs.html?from=beginner#alphabet"
              },
              "tg": {
                "label": "Алифбои арабӣ ва ҳаракатҳо",
                "href": "arabic-reading-signs-tg.html?from=beginner#alphabet"
              }
            }
          ],
          "activity": {
            "tab": "quran",
            "surah": 1,
            "ayah": 1,
            "mode": "manual"
          },
          "sourceIds": [
            "1:1"
          ],
          "scope": "literacy"
        }
      ]
    },
    {
      "id": "pillar-sawm",
      "phase": 3,
      "title": {
        "ru": "Пост",
        "tg": "Рӯза"
      },
      "lessons": [
        {
          "id": "pillar-sawm-1",
          "order": 18,
          "minutes": 9,
          "title": {
            "ru": "Один день поста",
            "tg": "Як рӯзи рӯза"
          },
          "goal": {
            "ru": "Понять последовательность событий дня.",
            "tg": "Тартиби рӯйдодҳои рӯзро фаҳмед."
          },
          "practice": {
            "ru": "Нарисуйте линию дня. Отметьте сухур, начало поста и ифтар. Уточните, чем рассвет отличается от восхода.",
            "tg": "Хатти вақт кашед. Саҳарӣ, оғози рӯза ва ифторро қайд кунед. Фарқи дамидани субҳ ва тулӯи офтобро шарҳ диҳед."
          },
          "links": [
            {
              "ru": {
                "label": "Смысл и подготовка",
                "href": "pillar-sawm.html?from=beginner#meaning"
              },
              "tg": {
                "label": "Маъно ва омодагӣ",
                "href": "pillar-sawm-tg.html?from=beginner#meaning"
              }
            },
            {
              "ru": {
                "label": "Как это делается: по шагам",
                "href": "pillar-sawm.html?from=beginner#procedure"
              },
              "tg": {
                "label": "Қадам ба қадам",
                "href": "pillar-sawm-tg.html?from=beginner#procedure"
              }
            }
          ],
          "sourceIds": [
            "2:183",
            "2:187"
          ],
          "scope": "tradition"
        },
        {
          "id": "pillar-sawm-2",
          "order": 19,
          "minutes": 7,
          "title": {
            "ru": "Особые обстоятельства",
            "tg": "Ҳолатҳои махсус"
          },
          "goal": {
            "ru": "Найти, где обсуждаются болезнь и поездка.",
            "tg": "Бахши марбут ба беморӣ ва сафарро ёбед."
          },
          "practice": {
            "ru": "Найдите упоминание путника и ссылку на 2:185. Составьте вопрос о поездке для знатока своей школы.",
            "tg": "Зикри мусофир ва пайванди ояти 2:185-ро ёбед. Дар бораи сафар ба донишманди мазҳаби худ савол омода кунед."
          },
          "links": [
            {
              "ru": {
                "label": "Смысл и подготовка",
                "href": "pillar-sawm.html?from=beginner#meaning"
              },
              "tg": {
                "label": "Маъно ва омодагӣ",
                "href": "pillar-sawm-tg.html?from=beginner#meaning"
              }
            },
            {
              "ru": {
                "label": "Важные ограничения",
                "href": "pillar-sawm.html?from=beginner#limits"
              },
              "tg": {
                "label": "Маҳдудиятҳои муҳим",
                "href": "pillar-sawm-tg.html?from=beginner#limits"
              }
            }
          ],
          "sourceIds": [
            "2:185"
          ],
          "scope": "tradition"
        }
      ]
    },
    {
      "id": "pillar-zakat",
      "phase": 3,
      "title": {
        "ru": "Закят",
        "tg": "Закот"
      },
      "lessons": [
        {
          "id": "pillar-zakat-1",
          "order": 20,
          "minutes": 8,
          "title": {
            "ru": "Закят и садака",
            "tg": "Закот ва садақа"
          },
          "goal": {
            "ru": "Различить закят и добровольную помощь.",
            "tg": "Закотро аз кӯмаки ихтиёрӣ фарқ кунед."
          },
          "practice": {
            "ru": "Перескажите различие. Найдите ссылку на аят о получателях закята.",
            "tg": "Фарқро бо суханони худ баён кунед. Пайванди оятро дар бораи гирандагони закот ёбед."
          },
          "links": [
            {
              "ru": {
                "label": "Смысл и подготовка",
                "href": "pillar-zakat.html?from=beginner#meaning"
              },
              "tg": {
                "label": "Маъно ва омодагӣ",
                "href": "pillar-zakat-tg.html?from=beginner#meaning"
              }
            }
          ],
          "sourceIds": [
            "2:43",
            "9:60"
          ],
          "scope": "tradition"
        },
        {
          "id": "pillar-zakat-2",
          "order": 21,
          "minutes": 10,
          "title": {
            "ru": "Границы примера расчёта",
            "tg": "Ҳудуди мисоли ҳисоб"
          },
          "goal": {
            "ru": "Распознать условия учебного расчёта.",
            "tg": "Шартҳои мисоли таълимиро муайян кунед."
          },
          "practice": {
            "ru": "Назовите вид имущества в примере. Найдите одно ограничение. Не вводите личные суммы и не применяйте пример ко всему имуществу.",
            "tg": "Навъи молро дар мисол ном баред. Як маҳдудиятро ёбед. Маблағи шахсиро ворид накунед ва мисолро ба тамоми мол татбиқ накунед."
          },
          "links": [
            {
              "ru": {
                "label": "Пример из жизни",
                "href": "pillar-zakat.html?from=beginner#example"
              },
              "tg": {
                "label": "Намуна аз зиндагӣ",
                "href": "pillar-zakat-tg.html?from=beginner#example"
              }
            },
            {
              "ru": {
                "label": "Важные ограничения",
                "href": "pillar-zakat.html?from=beginner#limits"
              },
              "tg": {
                "label": "Маҳдудиятҳои муҳим",
                "href": "pillar-zakat-tg.html?from=beginner#limits"
              }
            }
          ],
          "sourceIds": [
            "9:60"
          ],
          "scope": "tradition"
        }
      ]
    },
    {
      "id": "pillar-hajj",
      "phase": 3,
      "title": {
        "ru": "Хадж",
        "tg": "Ҳаҷ"
      },
      "lessons": [
        {
          "id": "pillar-hajj-1",
          "order": 22,
          "minutes": 7,
          "title": {
            "ru": "Возможность совершить хадж",
            "tg": "Имкони адои ҳаҷ"
          },
          "goal": {
            "ru": "Найти условие, упомянутое в аяте.",
            "tg": "Шарти дар оят зикршударо ёбед."
          },
          "practice": {
            "ru": "Прочитайте объяснение к 3:97. Отделите слова об условиях от советов путешественнику.",
            "tg": "Шарҳи 3:97-ро хонед. Суханонро дар бораи шартҳо аз маслиҳатҳои сафар ҷудо кунед."
          },
          "links": [
            {
              "ru": {
                "label": "Смысл и подготовка",
                "href": "pillar-hajj.html?from=beginner#meaning"
              },
              "tg": {
                "label": "Маъно ва омодагӣ",
                "href": "pillar-hajj-tg.html?from=beginner#meaning"
              }
            }
          ],
          "sourceIds": [
            "3:97"
          ],
          "scope": "tradition"
        },
        {
          "id": "pillar-hajj-2",
          "order": 23,
          "minutes": 12,
          "title": {
            "ru": "Карта паломничества",
            "tg": "Харитаи зиёрат"
          },
          "goal": {
            "ru": "Научиться ориентироваться в описании хаджа.",
            "tg": "Аз тавсифи ҳаҷ марҳилаҳои онро пайдо кунед."
          },
          "practice": {
            "ru": "Выберите три пункта из примера и восстановите их порядок. Найдите, где уточнять действующие правила поездки. Выберите тему для повторения.",
            "tg": "Аз намуна се марҳиларо интихоб карда, тартиби онҳоро барқарор кунед. Бифаҳмед, ки қоидаҳои ҷории сафарро аз куҷо санҷидан мумкин аст. Барои такрор як мавзӯъ интихоб кунед."
          },
          "links": [
            {
              "ru": {
                "label": "Как это делается: по шагам",
                "href": "pillar-hajj.html?from=beginner#procedure"
              },
              "tg": {
                "label": "Қадам ба қадам",
                "href": "pillar-hajj-tg.html?from=beginner#procedure"
              }
            },
            {
              "ru": {
                "label": "Важные ограничения",
                "href": "pillar-hajj.html?from=beginner#limits"
              },
              "tg": {
                "label": "Маҳдудиятҳои муҳим",
                "href": "pillar-hajj-tg.html?from=beginner#limits"
              }
            }
          ],
          "sourceIds": [
            "2:196"
          ],
          "scope": "tradition"
        }
      ]
    }
  ]
};

// Separate local reading tracker. Page-level marks remain independently managed by i18n.js.
const TalabBeginnerCourse=(()=>{
  'use strict';
  const key='nfs_beginner_path_v1';
  const lessons=beginnerCoursePlan.stages.flatMap(stage=>stage.lessons.map(l=>({...l,stageId:stage.id})));
  const byId=new Map(lessons.map(l=>[l.id,l]));
  const stages=new Map(beginnerCoursePlan.stages.map(s=>[s.id,s]));
  const paceIds=new Set(beginnerCoursePlan.pace.map(p=>p.id));
  const openStages=new Set();
  const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v+'T12:00:00'))&&localDate(new Date(v+'T12:00:00'))===v;
  function localDate(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
  function plusDays(v,n){const d=new Date(v+'T12:00:00');d.setDate(d.getDate()+n);return localDate(d);}
  const safeDate=v=>validDate(v)?v:null;
  function sanitize(raw){
    const value=raw&&typeof raw==='object'&&raw.v===1?raw:{};
    const done={};
    for(const id of byId.keys())if(validDate(value.done?.[id]))done[id]=value.done[id];
    const l=byId.get(value.last?.lessonId),i=value.last?.linkIndex;
    const last=l&&Number.isInteger(i)&&i>=0&&(i<l.links.length||l.id==='arabic-reading-signs-4'&&i===l.links.length)?{lessonId:l.id,linkIndex:i}:null;
    const r=value.review||{};
    return {v:1,pace:paceIds.has(value.pace)?value.pace:'free',last,done,review:{
      enabled:r.enabled!==false,seenIds:Array.isArray(r.seenIds)?[...new Set(r.seenIds.filter(id=>byId.has(id)))]:[],
      nextDate:safeDate(r.nextDate),cursor:Number.isInteger(r.cursor)&&r.cursor>=0?r.cursor%lessons.length:0,
      lastShownDate:safeDate(r.lastShownDate),snoozeUntil:safeDate(r.snoozeUntil)
    }};
  }
  let memory=null,storageWarning=false;
  function state(){if(memory)return sanitize(memory);try{return sanitize(JSON.parse(localStorage.getItem(key)));}catch{return sanitize(null);}}
  function persist(s){const next=sanitize(s);try{localStorage.setItem(key,JSON.stringify(next));memory=null;storageWarning=false;return true;}catch{memory=next;storageWarning=true;return false;}}
  const distinct=s=>lessons.filter(l=>s.done[l.id]&&!s.review.seenIds.includes(l.id));
  function due(s,today){
    const review=s.review;
    if(!review.enabled||!Object.keys(s.done).length||review.lastShownDate===today||review.snoozeUntil&&today<review.snoozeUntil)return false;
    return distinct(s).length>=10||!!(review.nextDate&&today>=review.nextDate);
  }
  function reviewLessons(s){
    const offset=s.review.cursor,ordered=lessons.slice(offset).concat(lessons.slice(0,offset)),seen=new Set(),result=[];
    for(const l of ordered)if(s.done[l.id]&&!seen.has(l.stageId)){seen.add(l.stageId);result.push(l);if(result.length===3)return result;}
    for(const l of ordered)if(s.done[l.id]&&!result.includes(l)){result.push(l);if(result.length===3)break;}
    return result;
  }
  function mark(s,id,today){
    if(!byId.has(id)||!validDate(today))return s;
    if(s.done[id])delete s.done[id];else {s.done[id]=today;if(!s.review.nextDate)s.review.nextDate=plusDays(today,7);}
    return s;
  }
  function dismiss(s,action,today){
    if(!due(s,today))return s;
    if(action==='later'){s.review.snoozeUntil=plusDays(today,1);return s;}
    if(!['finish','skip'].includes(action))return s;
    const newItems=distinct(s);
    if(newItems.length>=10)s.review.seenIds=[...new Set([...s.review.seenIds,...newItems.slice(0,10).map(l=>l.id)])];
    if(s.review.nextDate&&today>=s.review.nextDate)s.review.nextDate=plusDays(today,7);
    s.review.lastShownDate=today;s.review.snoozeUntil=null;s.review.cursor=(s.review.cursor+Math.max(1,reviewLessons(s).length))%lessons.length;
    return s;
  }
  const recommend=s=>lessons.filter(l=>!s.done[l.id]).slice(0,s.pace==='pair'?2:1);
  const local=o=>clean(o[isTajik()?'tg':'ru']);
  function href(l,i){return l.links[i][isTajik()?'tg':'ru'].href;}
  function materialLink(l,i,review=false,label){
    if(l.id==='arabic-reading-signs-4'&&i===l.links.length)return `<button class="action" data-course-quran="${l.id}">${label||qLabel('Открыть Коран','Қуръонро кушоед')} →</button>`;
    const text=label||clean(l.links[i][isTajik()?'tg':'ru'].label);
    return `<a class="action course-material" href="${clean(href(l,i))}" data-course-link="${l.id}" data-course-index="${i}" ${review?'data-course-review-link':''}>${text}</a>`;
  }
  function courseTask(l){
    const alt=primary==='nizari'&&traditionData.nizariTasks[l.id];
    const goal=(primary&&sections[l.stageId])?qLabel('Обзорный пример · ','Намунаи умумӣ · ')+local(l.goal):local(l.goal);
    const practice=alt?clean(qLabel(...alt)):local(l.practice);
    return `<p><strong>${qLabel('Цель:','Ҳадаф:')}</strong> ${goal}</p><p><strong>${qLabel('Практика:','Машқ:')}</strong> ${practice}</p>`;
  }
  function lessonHtml(l,s){
    const marked=!!s.done[l.id];
    const sourceLinks=l.sourceIds.map(id=>{const src=beginnerCoursePlan.sources[id];const note=src.type==='sunniHadith'?qLabel('Суннитский хадис','Ҳадиси суннӣ'):src.type==='jafariSistani'?qLabel('Джафаритская позиция · ас-Систани','Назари ҷаъфарӣ · ас-Систонӣ'):src.type==='teaching'?qLabel('Учебное пособие','Дастури таълимӣ'):qLabel('Коран','Қуръон');return `<a href="${clean(src.url)}" target="_blank" rel="noopener noreferrer">${clean(note)} · ${clean(id)}</a>`;}).join(' · ');
    return `<article class="course-lesson" id="course-${l.id}"><div class="course-lesson-heading"><h4>${l.order}. ${local(l.title)}</h4><a class="action" href="#beginner/${l.id}">${qLabel('Ссылка на урок','Пайванди дарс')}</a><span class="course-time">${l.minutes} ${qLabel('мин','дақ')}</span></div>
      <div data-course-task="${l.id}">${courseTask(l)}</div>
      ${l.scope==='tradition'?`<p class="attribution">${qLabel('Сверяйтесь с источниками своей традиции; различия не являются ошибками.','Ба манбаъҳои анъанаи худ нигаред; фарқиятҳо хато нестанд.')}</p>`:''}
      ${primary&&sections[l.stageId]?'<p class="attribution">'+qLabel('Материалы общего курса для сравнения. Следуйте только выбранному руководству.','Маводи умумии дарс барои муқоиса. Танҳо дастури интихобшударо пайравӣ кунед.')+'</p>':''}<div class="course-links">${l.links.map((_,i)=>materialLink(l,i)).join('')}${l.id==='arabic-reading-signs-4'?`<button class="action" data-course-quran="${l.id}">${qLabel('Открыть Коран','Қуръонро кушоед')} →</button>`:''}</div>
      <details class="course-sources"><summary>${qLabel('Источники','Манбаъҳо')}</summary><p class="attribution">${sourceLinks}</p></details>
      <button class="action course-mark" data-course-mark="${l.id}" aria-pressed="${marked}">${marked?qLabel('✓ Занятие пройдено · отменить','✓ Дарс гузашт · бекор кардан'):qLabel('Занятие пройдено','Дарсро гузаштам')}</button>
      </article>`;
  }
  // RU/TG pairs. The selected reading guide is independent of completion marks.
  const traditionData = {
    "profiles": {
      "hanafi": {
        "name": [
          "Ханафитская",
          "Ҳанафӣ"
        ],
        "wudu": [
          "В описании ниже четыре обязательных действия. Вымойте лицо и руки с локтями, протрите не менее четверти головы, вымойте стопы со щиколотками. Намерение и этот порядок отнесены к сунне.",
          "Дар ин дастур чор амал фарз аст. Рӯй ва дастҳоро бо оринҷҳо бишӯед, камаш чоряки сарро масҳ кунед, пойҳоро бо буҷулакҳо бишӯед. Ният ва ин тартиб суннатанд."
        ],
        "ready": [
          "Определите, что совершаете обязательный фаджр. Произносить намерение вслух не требуется.",
          "Ният кунед, ки фарзи бомдодро мехонед. Ниятро бо овоз гуфтан шарт нест."
        ],
        "prayer": [
          "После «Аль-Фатихи» тихо произнесите «амин» и продолжите чтение. В обычном фаджре нет постоянного кунута. В конце повернитесь для саляма вправо, затем влево.",
          "Баъди «Фотиҳа» оҳиста «омин» гӯед ва қироатро идома диҳед. Дар намози одии бомдод қунути доимӣ нест. Дар охир аввал ба рост ва сипас ба чап салом диҳед."
        ]
      },
      "maliki": {
        "name": [
          "Маликитская",
          "Моликӣ"
        ],
        "wudu": [
          "По аль-Ахдари начните с намерения. Вымойте лицо и руки с локтями, протрите всю голову и вымойте стопы со щиколотками. Обязательны растирание рукой и непрерывность. Порядок относится к сунне.",
          "Мувофиқи ал-Ахдарӣ аввал ният кунед. Рӯй ва дастҳоро бо оринҷҳо бишӯед, тамоми сарро масҳ кунед ва пойҳоро бо буҷулакҳо бишӯед. Бо даст молидан ва пайваста анҷом додан аз фарзҳои таҳорат аст. Тартиб суннат аст."
        ],
        "ready": [
          "По аль-Ахдари при вступительном такбире осознавайте, что совершаете утреннюю молитву.",
          "Мувофиқи ал-Ахдарӣ ҳангоми такбири аввал дар дил донед, ки намози бомдодро мехонед."
        ],
        "prayer": [
          "В «Рисале» утреннее чтение вслух начинается с «Аль-Фатихи», затем читают суру. Для кунута во втором ракаате описаны варианты до поясного поклона и после выпрямления. Молящийся один завершает одним салямом.",
          "Дар «Рисола» қироати бомдод бо овози баланд аз «Фотиҳа» оғоз мешавад, сипас сура мехонанд. Барои қунути ракъати дуюм ду мавқеъ зикр шудааст — пеш аз рукуъ ё баъди рост шудан. Касе, ки танҳо намоз мехонад, як салом медиҳад."
        ]
      },
      "shafii": {
        "name": [
          "Шафиитская",
          "Шофеӣ"
        ],
        "wudu": [
          "Намерение сопровождает начало мытья лица. Затем вымойте руки с локтями, протрите часть головы и вымойте стопы со щиколотками. Этот порядок обязателен.",
          "Ҳангоми оғози шустани рӯй ният кунед. Сипас дастҳоро бо оринҷҳо бишӯед, як қисми сарро масҳ кунед ва пойҳоро бо буҷулакҳо бишӯед. Ин тартиб ҳатмист."
        ],
        "ready": [
          "В намерении укажите для себя действие, конкретную молитву и её обязательность.",
          "Дар дил ният кунед, ки намоз мехонед, кадом намозро мехонед ва он фарз аст."
        ],
        "prayer": [
          "Басмала входит в «Аль-Фатиху». Дополнительная сура рекомендуется. В распространённом варианте кунут читают во втором ракаате после выпрямления из поясного поклона. Первый салям обязателен, второй рекомендуется.",
          "Басмала ҷузъи «Фотиҳа» аст. Хондани сураи дигар тавсия мешавад. Дар шакли маъмул қунутро дар ракъати дуюм баъди аз рукуъ рост шудан мехонанд. Саломи аввал ҳатмист, дуюмаш тавсия мешавад."
        ]
      },
      "hanbali": {
        "name": [
          "Ханбалитская",
          "Ҳанбалӣ"
        ],
        "wudu": [
          "Намерение — условие. При мытье лица прополощите рот и промойте нос. Вымойте руки с локтями, протрите всю голову и уши, вымойте стопы со щиколотками. Соблюдайте порядок и непрерывность. В этом руководстве «Бисмиллях» нельзя опускать намеренно. Для забывчивости и незнания есть исключения.",
          "Ният шарт аст. Ҳангоми шустани рӯй даҳонро чайқонед ва биниро бишӯед. Дастҳоро бо оринҷҳо бишӯед, тамоми сар ва гӯшҳоро масҳ кунед, пойҳоро бо буҷулакҳо бишӯед. Тартиб ва пайвастагиро риоя кунед. Дар ин дастур қасдан тарк кардани «Бисмиллоҳ» ҷоиз нест. Фаромӯшӣ ва надонистан истисноянд."
        ],
        "ready": [
          "В руководстве Захида Фаттаха намерение в сердце. Словесное выражение рекомендовано, но не служит условием.",
          "Дар дастури Зоҳид Фаттоҳ ҷои ният дил аст. Ба забон овардани ният тавсия мешавад, вале шарт нест."
        ],
        "prayer": [
          "Басмалу произносят тихо. После «Аль-Фатихи» говорят «амин» и читают суру. Руки поднимают перед поясным поклоном и при выпрямлении. Завершают двумя салямами, вправо и влево.",
          "Басмаларо оҳиста мегӯянд. Пас аз «Фотиҳа» «омин» мегӯянд ва сура мехонанд. Пеш аз рукуъ ва ҳангоми рост шудан дастҳоро мебардоранд. Дар охир ба рост ва ба чап салом медиҳанд."
        ]
      },
      "jafari": {
        "name": [
          "Джафаритская",
          "Ҷаъфарӣ"
        ],
        "wudu": [
          "По ас-Систани с намерением приближения к Богу вымойте лицо сверху вниз, затем правую и левую руки от локтей до кончиков пальцев. Влагой, оставшейся на руках, протрите участок спереди головы и верх стоп. Границы и обязательные предосторожности смотрите в руководстве. Соблюдайте порядок и непрерывность.",
          "Мувофиқи ас-Систонӣ бо нияти наздикӣ ба Худо рӯйро аз боло ба поён бишӯед, сипас дасти рост ва баъд чапро аз оринҷ то нӯги ангуштон бишӯед. Бо намии боқимондаи дастҳо қисми пеши сар ва рӯи пойҳоро масҳ кунед. Ҳудуд ва эҳтиётҳои воҷибро дар дастур бинед. Тартиб ва пайвастагиро риоя кунед."
        ],
        "ready": [
          "По ас-Систани совершайте молитву ради приближения к Богу. Для лба заранее приготовьте подходящую поверхность, например землю.",
          "Мувофиқи ас-Систонӣ намозро ба нияти наздикӣ ба Худо хонед. Барои пешонӣ сатҳи муносиб, масалан хок, омода кунед."
        ],
        "prayer": [
          "В обычных условиях в обоих ракаатах за «Аль-Фатихой» следует другая сура, целиком по обязательной предосторожности. Во втором перед поясным поклоном рекомендуется кунут. После ташаххуда выберите формулу саляма по §1091.",
          "Дар шароити одӣ дар ҳар ду ракъат баъди «Фотиҳа» сураи дигар мехонанд. Бино ба эҳтиёти воҷиб онро пурра мехонанд. Дар ракъати дуюм пеш аз рукуъ қунут тавсия мешавад. Баъди ташаҳҳуд шакли саломро аз банди 1091 бинед."
        ]
      },
      "zaydi": {
        "name": [
          "Зайдитская",
          "Зайдӣ"
        ],
        "wudu": [
          "В этом зайдитском руководстве названы намерение, очищение после естественной нужды и упоминание имени Бога для помнящего. Прополощите рот, промойте нос, вымойте лицо и руки с локтями, протрите всю голову и уши, вымойте стопы со щиколотками. Порядок обязателен.",
          "Дар ин дастури зайдӣ ният, пок шудан баъди қазои ҳоҷат ва барои касе, ки дар ёд дорад, номи Худоро ба забон овардан зикр шудаанд. Даҳонро чайқонед, бинӣ, рӯй ва дастҳоро бо оринҷҳо бишӯед, тамоми сар ва гӯшҳоро масҳ кунед, пойҳоро бо буҷулакҳо бишӯед. Тартиб ҳатмист."
        ],
        "ready": [
          "Встаньте лицом к кибле. В этом руководстве намерение конкретной обязательной молитвы сопровождает такбир или немного предшествует ему.",
          "Рӯ ба қибла биистед. Дар ин дастур нияти намози муайяни фарз ҳамроҳи такбир ё андаке пеш аз он аст."
        ],
        "prayer": [
          "Учебный пример даёт «Аль-Фатиху» и суру стоя. Между двумя земными поклонами спокойно сядьте. Во втором ракаате фаджра описан кунут. После последнего ташаххуда передайте салям вправо, затем влево.",
          "Дар намунаи таълимӣ «Фотиҳа» ва сураро рост истода мехонанд. Байни ду саҷда ором нишинед. Дар ракъати дуюми бомдод қунут зикр шудааст. Баъди ташаҳҳуди охир аввал ба рост ва сипас ба чап салом диҳед."
        ]
      },
      "nizari": {
        "name": [
          "Исмаилиты-низариты",
          "Исмоилиёни низорӣ"
        ],
        "wudu": [
          "В доступных здесь публикациях общины нет подробной инструкции омовения перед дуа. Уточните у наставника в джамоатхоне, как подготовиться и где получить руководство. Из этого пробела нельзя заключить, что очищение не нужно.",
          "Дар маводи дастраси ҷомеа тарзи таҳорат пеш аз дуо қадам ба қадам шарҳ дода нашудааст. Аз омӯзгори ҷамоатхона пурсед, ки чӣ гуна омода шавед ва дастурро аз куҷо гиред. Аз ин набояд хулоса кард, ки покӣ лозим нест."
        ],
        "ready": [
          "Для Памира, в том числе Хорога, уточните у представителей местной общины время, подготовку и доступные занятия. Описание здания джамоатхоны не устанавливает правила молитвы.",
          "Дар Помир, аз ҷумла дар Хоруғ, вақт, омодагӣ ва дарсҳои дастрасро аз намояндагони ҷомеаи маҳаллӣ пурсед. Тавсифи бинои ҷамоатхона тартиби ибодатро муайян намекунад."
        ],
        "prayer": [
          "The Ismaili называет дуа (мольбу), тасбих (прославление), зикр (поминание) и салават (благословение Пророку и его роду). Это перечень практик. Порядок, слова и движения дуа изучайте в своей общине. Схема двух ракаатов ниже к этому описанию не применяется.",
          "The Ismaili дуо, тасбеҳ (ситоиш), зикр (ёд кардан) ва салавот бар Паёмбар ва хонадонашро зикр мекунад. Ин рӯйхати амалҳост. Тартиб, калимаҳо ва ҳаракатҳои дуоро дар ҷомеаи худ омӯзед. Намунаи ду ракъати поён ба ин тавсиф дахл надорад."
        ]
      }
    },
    "urls": {
      "zIntro": "https://alorwahalwuthqa.net/about-zaydiyah.php?lang=ar",
      "zWudu": "https://alorwahalwuthqa.net/topic.php?lang=ar&slug=%D8%A7%D9%84%D9%88%D8%B6%D9%88%D8%A1",
      "zPrayer": "https://alorwahalwuthqa.net/topic.php?slug=al-slah",
      "sistani": "https://www.sistani.org/english/book/48/2117/",
      "iis": "https://www.iis.ac.uk/scholarly-contributions/ismaili-jurisprudence/",
      "ismaili": "https://the.ismaili/news/what-practices-do-ismailis-observe-jamatkhanas",
      "khorog": "https://the.ismaili/tajikistan/gallery-ismaili-jamatkhana-and-centre-khorog"
    },
    "nizariTasks": {
      "wudu-steps-1": [
        "Найдите границу между общим знакомством с очищением и указанием вашей общины.",
        "Фарқи байни шиносоии умумӣ бо покӣ ва дастури ҷомеаи худро муайян кунед."
      ],
      "wudu-steps-2": [
        "Сформулируйте вопрос наставнику о подготовке к дуа. Порядок из соседних примеров не переносите.",
        "Ба омӯзгор дар бораи омодагӣ ба дуо савол диҳед. Тартиби мисолҳои дигарро ба дуо татбиқ накунед."
      ],
      "wudu-steps-3": [
        "Найдите, какой школе принадлежит пример сомнения. Запишите, что хотели бы уточнить в джамоатхоне.",
        "Бинед, ки мисоли шубҳа ба кадом мазҳаб тааллуқ дорад. Саволи худро барои ҷамоатхона нависед."
      ],
      "wudu-steps-4": [
        "Найдите названия способов очищения в обзоре. О применении в вашей ситуации спросите в общине.",
        "Дар шарҳ номи роҳҳои покиро ёбед. Оид ба ҳолати худ аз ҷомеа пурсед."
      ],
      "pillar-salah-1": [
        "Узнайте, к кому обратиться в местной общине по вопросам времени и подготовки к дуа.",
        "Муайян кунед, ки аз кӣ дар ҷомеаи маҳаллӣ вақт ва тарзи омодагӣ ба дуоро пурсидан мумкин аст."
      ],
      "pillar-salah-2": [
        "Сравните термин «ракаат» из обзора и понятие дуа в материале общины. Не считайте их взаимозаменяемыми.",
        "Вожаи «ракъат»-ро аз шарҳ бо мафҳуми дуо дар маводи ҷомеа муқоиса кунед. Онҳоро ҳаммаъно нашуморед."
      ],
      "salah-steps-1": [
        "Найдите в описании общины дуа и зикр. Как объясняется каждое слово?",
        "Дар шарҳи ҷомеа дуо ва зикрро ёбед. Ҳар калима чӣ гуна шарҳ дода шудааст?"
      ],
      "salah-steps-2": [
        "Различите тасбих и салават. Почему из перечня нельзя вывести порядок дуа?",
        "Тасбеҳ ва салавотро аз ҳам фарқ кунед. Чаро аз рӯйхат тартиби дуоро муайян кардан мумкин нест?"
      ],
      "salah-steps-3": [
        "Разделите вопросы на две группы. На что отвечает The Ismaili и что осталось уточнить в своей общине?",
        "Саволҳоро ба ду гурӯҳ ҷудо кунед. Ба кадом саволҳо The Ismaili ҷавоб медиҳад ва чиро ҳанӯз аз ҷомеаи худ бояд пурсид?"
      ]
    }
  };
  const {profiles,urls}=traditionData;
  const guideKey='nfs_beginner_guide_v1';
  const sections={'five-pillars':'intro','wudu-steps':'wudu','pillar-salah':'ready','salah-steps':'prayer'};
  const schools=Object.keys(profiles);
  let primary='',secondary='',temporary=false;
  try {
    const saved=localStorage.getItem(guideKey);
    if(schools.includes(saved))primary=saved;
  } catch {temporary=true;}
  function guide(id){
    const part=sections[id];
    if(!part)return '';
    const t=qLabel;
    const pair=a=>clean(a[isTajik()?1:0]);
    const file=base=>base+(isTajik()?'-tg':'')+'.html?from=beginner#';
    const titles=[t('Суннитские мазхабы','Мазҳабҳои суннӣ'),t('Шиитские школы','Мазҳабҳои шиа'),t('Исмаилиты','Исмоилиён')];
    function picker(which,value,label,empty){
      return `<label class="course-pace">${label}<select class="action" data-guide="${which}" id="guide-${id}-${which}"><option value="">${empty}</option>${[schools.slice(0,4),schools.slice(4,6),schools.slice(6)].map((list,i)=>`<optgroup label="${titles[i]}">${list.filter(k=>which==='first'||k!==primary).map(k=>`<option value="${k}" ${k===value?'selected':''}>${pair(profiles[k].name)}</option>`).join('')}</optgroup>`).join('')}</select></label>`;
    }
    const ext=(url,title)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${title} ↗</a>`;
    const link=(page,anchor,label)=>`<a href="${file(page)+anchor}">${label} →</a>`;
    const selected=[primary,secondary].filter(Boolean);
    const ritual=selected.some(k=>k!=='nizari');
    const sunni=k=>schools.indexOf(k)<4;
    const common={
      intro:t('Пять столпов в этом уроке — суннитское изложение по хадису аль-Бухари №8. Основы веры и обязанности могут группироваться иначе. Сравнивайте, на какой вопрос отвечает каждый источник.','Панҷ рукни ин дарс аз рӯйи ҳадиси №8-и Бухорӣ ба тарзи суннӣ баён шудаанд. Асосҳои эътиқод ва вазифаҳои динӣ метавонанд ба тарзи дигар гурӯҳбандӣ шаванд. Бинед, ки ҳар манбаъ ба кадом савол ҷавоб медиҳад.'),
      wudu:t('Откройте руководство выбранной школы. Сравните, что моют водой, а что протирают влажной рукой. Не соединяйте разные инструкции.','Дастури мазҳаби интихобшударо кушоед. Бинед, ки чиро бо об мешӯянд ва чиро бо дасти нам масҳ мекунанд. Дастурҳои гуногунро бо ҳам наомезед.'),
      ready:t('Перед индивидуальной утренней молитвой проверьте время, очищение, одежду и направление киблы. Ниже дан учебный пример для обычных условий.','Пеш аз он ки намози бомдодро танҳо хонед, вақт, покӣ, либос ва самти қибларо санҷед. Намунаи поён барои шароити маъмул аст.'),
      prayer:t('Пример двух обязательных ракаатов утренней молитвы для человека, который молится один стоя. После намерения и начального такбира проследите один цикл — чтение стоя, поясной поклон, выпрямление, два земных поклона с сидением между ними. Во втором ракаате обратите внимание на кунут (особую мольбу), если он предусмотрен. В конце сидя читают ташаххуд и завершают молитву салямом.','Намунаи ду ракъати фарзи бомдод барои касе, ки танҳо рост истода намоз мехонад. Баъди ният ва такбири аввал як ракъатро пайгирӣ кунед — қироат дар ҳолати қиём, рукуъ, рост шудан ва ду саҷда бо нишаст дар байни онҳо. Дар ракъати дуюм ба қунут (дуои махсус) диққат диҳед, агар дар дастур омада бошад. Дар охир нишаста ташаҳҳуд мехонанд ва бо салом намозро ба анҷом мерасонанд.')
    };
    function card(k){
      const p=profiles[k],links=[];
      let body='';
      if(part==='intro'){
        if(sunni(k)){
          body=t('Найдите молитву среди пяти столпов. Правила её совершения разберите в уроках своей школы.','Намозро дар байни панҷ рукн пайдо кунед. Тарзи хондани онро дар дарсҳои мазҳаби худ омӯзед.');
          links.push(link('five-pillars','salah',t('Пять столпов','Панҷ рукн')));
        }else if(k==='jafari'){
          body=t('Ас-Систани различает основы религии, которые требуют личного понимания, и практические предписания. Омовение разбираем среди предписаний.','Ас-Систонӣ асосҳои динро, ки фаҳмиши шахсӣ мехоҳанд, аз аҳкоми амалӣ ҷудо мекунад. Таҳоратро дар бахши аҳком меомӯзем.');
          links.push(ext(urls.sistani,t('Ас-Систани, §1','Ас-Систонӣ, банди 1')));
        }else if(k==='zaydi'){
          body=t('Зайдитский портал отдельно знакомит с вероучением и с порядком омовения и молитвы. Начните с того, как сама традиция объясняет связь с Зайдом ибн Али.','Дар сомонаи зайдӣ ақида ва тартиби таҳорату намоз ҷудо шарҳ дода мешаванд. Аввал бихонед, ки пайравони ин анъана робитаи худро бо Зайд ибни Алӣ чӣ гуна баён мекунанд.');
          links.push(ext(urls.zIntro,t('Зайдитское введение','Муқаддимаи зайдӣ')));
        }else{
          body=t('В историческом изложении аль-Кади ан-Нумана семь опор. Среди них преданность имаму и ритуальная чистота. Это пример из истории исмаилитского права. Современную практику уточняйте в общине.','Дар баёни таърихии Қозӣ Нуъмон ҳафт рукн омадааст. Аз ҷумла садоқат ба имом ва покии маросимӣ. Ин мисол аз таърихи фиқҳи исмоилист. Амали имрӯзаро аз ҷомеаи худ пурсед.');
          links.push(ext(urls.iis,'IIS · Ismaili Jurisprudence'));
        }
      }else{
        body=pair(p[part]);
        if(k==='zaydi'){
          links.push(ext(part==='wudu'?urls.zWudu:urls.zPrayer,t('Зайдитское руководство · конкретное изложение, арабский','Дастури зайдӣ · баёни мушаххас, арабӣ')));
        }else if(k==='nizari'){
          links.push(ext(urls.ismaili,'The Ismaili'),ext(urls.khorog,t('Хорог','Хоруғ')),part==='wudu'?link('wudu-steps','nizari-scope-title',t('Границы описания','Ҳудуди шарҳ')):link('salah-comparison','nizari-practices',t('Практики общины','Амалҳои ҷомеа')));
        }else if(part==='wudu'){
          links.push(link('wudu-steps','guide-'+k,t('Шаги и источники','Қадамҳо ва манбаъҳо')));
        }else{
          links.push(link('salah-comparison',k,t('От намерения до саляма · источники','Аз ният то салом · манбаъҳо')));
        }
      }
      return `<div data-profile="${k}"><strong>${pair(p.name)}${k==='jafari'?t(' · ас-Систани',' · ас-Систонӣ'):''}</strong><p>${body}</p><p class="course-links">${links.join(' ')}</p></div>`;
    }
    return `<div class="course-lesson" data-guide-stage="${id}">
      ${picker('first',primary,t('Традиция для изучения','Анъана барои омӯзиш'),t('Общий обзор','Шарҳи умумӣ'))}<p class="attribution">${t('Выбор означает только интерес к материалам и хранится в этом браузере, а не определяет вашу принадлежность к общине.','Интихоб танҳо таваҷҷуҳ ба маводро нишон медиҳад ва дар ҳамин браузер сабт мешавад; он мансубияти шуморо ба ҷомеа муайян намекунад.')}</p>
      ${primary?picker('second',secondary,t('Сравнить с','Муқоиса бо'),t('Без сравнения','Бе муқоиса')):''}
      ${temporary?'<p role="status">'+t('Выбор может не сохраниться.','Шояд интихоб сабт нашавад.')+'</p>':''}
      <div aria-live="polite">${part==='intro'||ritual?`<p>${secondary&&selected.includes('nizari')&&part!=='intro'?pair(profiles[selected.find(k=>k!=='nizari')].name)+' · ':''}${common[part]}</p>`:''}
      ${selected.map(card).join('')}
      ${primary&&part!=='intro'?'<p class="attribution">'+t('Далее идут обзорные задания курса. Их примеры относятся только к указанным в них традициям.','Дар поён машқҳои умумии дарсанд. Мисолҳо танҳо ба анъанаҳои дар онҳо зикршуда дахл доранд.')+'</p>':''}</div></div>`;
  }
  document.addEventListener('change',e=>{
    if(!active()||!e.target.dataset?.guide)return;
    const value=e.target.value;
    if(value&&!schools.includes(value))return;
    if(e.target.dataset.guide==='first'){
      primary=value;
      if(!primary||secondary===primary)secondary='';
      try{
        if(primary)localStorage.setItem(guideKey,primary);
        else localStorage.removeItem(guideKey);
        temporary=false;
      }catch{temporary=true;}
    }else secondary=value===primary?'':value;
    const focusId=e.target.id;
    document.querySelectorAll('[data-guide-stage]').forEach(node=>{
      node.outerHTML=guide(node.dataset.guideStage);
    });
    document.querySelectorAll('[data-course-task]').forEach(node=>{
      const lesson=byId.get(node.dataset.courseTask);
      if(lesson&&traditionData.nizariTasks[lesson.id])node.innerHTML=courseTask(lesson);
    });
    document.getElementById(focusId)?.focus({preventScroll:true});
  });

  function stageHtml(id){
    const stage=stages.get(id);if(!stage)return '';
    const s=state(),complete=stage.lessons.filter(l=>s.done[l.id]).length;
    return `<details class="course-stage" data-course-stage="${id}" ${openStages.has(id)?'open':''}><summary>${qLabel('Занятия','Дарсҳо')} · ${complete} / ${stage.lessons.length} <span class="course-time">${stage.lessons.reduce((n,l)=>n+l.minutes,0)} ${qLabel('мин','дақ')}</span></summary>
      <div class="course-lessons">${guide(id)}${stage.lessons.map(l=>lessonHtml(l,s)).join('')}${complete===stage.lessons.length?`<p class="attribution">${qLabel('Все занятия этого этапа отмечены. При желании отметьте и страницу выше.','Ҳамаи дарсҳои ин марҳила қайд шуданд. Агар хоҳед, саҳифаи болоро низ қайд кунед.')}</p>`:''}</div></details>`;
  }
  function panelHtml(){
    const s=state(),completed=Object.keys(s.done).length,list=recommend(s),last=s.last&&byId.get(s.last.lessonId),recent=window.TalabI18n?.recentReading?.().find(x=>x.type==='lesson');
    const review=due(s,localDate())?reviewLessons(s):[];
    return `<section class="course-panel"><h2>${qLabel('Ваш учебный маршрут','Роҳи омӯзиши шумо')}</h2><p class="attribution">${qLabel('9 этапов · 23 занятия · около 204 минут. Задания добровольные, без оценок и проверки веры. Открывайте любые темы. Независимая богословская и языковая проверка ещё предстоит.','9 марҳила · 23 дарс · тақрибан 204 дақиқа. Машқҳо ихтиёрӣ, бе баҳогузорӣ ва санҷиши имон. Ҳар мавзӯъро кушоед. Санҷиши мустақили динӣ ва забонӣ ҳанӯз дар пеш аст.')}</p>
      <p class="course-count"><strong data-course-count>${completed} / ${lessons.length}</strong> ${qLabel('занятий отмечено','дарс қайд шуд')}</p><progress value="${completed}" max="${lessons.length}" aria-label="${qLabel('Пройденные занятия','Дарсҳои гузашташуда')}"></progress>
      <label class="course-pace">${qLabel('Ваш темп','Суръати омӯзиш')}<select id="course-pace" class="action">${beginnerCoursePlan.pace.map(p=>`<option value="${p.id}" ${s.pace===p.id?'selected':''}>${local(p.label)}</option>`).join('')}</select></label>
      <div class="course-recommend">
      ${last?`<div><strong>${qLabel('Продолжить с последнего материала','Идома аз маводи охирин')}</strong>${materialLink(last,s.last.linkIndex,false,local(last.title))}</div>`:recent?`<div><a class="action" href="${beginnerHref(recent.id)}">${qLabel('Открыть последнюю страницу','Саҳифаи охиринро кушоед')}</a></div>`:''}
      ${list.length?`<div><strong>${qLabel('Дальше по плану','Аз рӯйи нақша')} · ${list.reduce((n,l)=>n+l.minutes,0)} ${qLabel('мин','дақ')}</strong>${list.map(l=>`<button type="button" class="action" data-course-jump="${l.id}">${local(l.title)} →</button>`).join('')}</div>`:`<p>${qLabel('Все занятия отмечены. Можно повторять в любом порядке.','Ҳамаи дарсҳо қайд шуданд. Бо ҳар тартиб такрор кунед.')}</p>`}</div>
      <label class="course-review-option"><input id="course-review-enabled" type="checkbox" ${s.review.enabled?'checked':''}> ${qLabel('Предлагать добровольное повторение','Такрори ихтиёриро пешниҳод кунед')}</label>
      ${storageWarning?`<p role="status">${qLabel('После перезагрузки отметка может исчезнуть.','Пас аз бозкушоӣ қайд метавонад гум шавад.')}</p>`:''}
      ${review.length?`<section class="course-review"><h3>${qLabel('Давайте освежим в памяти','Биёед ба ёд орем')}</h3><p>${local(beginnerCoursePlan.review.prompt)}</p>
        ${review.map(l=>`<div class="course-review-item"><strong>${local(l.title)}</strong><div data-course-task="${l.id}">${courseTask(l)}</div>${materialLink(l,0,true,qLabel('Освежить материал обзора','Маводи шарҳи умумиро ба ёд овардан'))}</div>`).join('')}
        <div class="course-links"><button class="action" data-course-review="finish">${qLabel('Завершить','Анҷом додан')}</button><button class="action" data-course-review="later">${qLabel('Позже','Баъдтар')}</button><button class="action" data-course-review="skip">${qLabel('Пропустить','Гузаштан')}</button></div></section>`:''}
    </section>`;
  }
  function active(){return typeof tab!=='undefined'&&tab==='library'&&knowledgeGroup==='beginner';}
  function rerender(selector){
    if(!active())return;
    const y=window.scrollY;render();if(selector)document.querySelector(selector)?.focus({preventScroll:true});window.scrollTo(0,y);
  }
  document.addEventListener('toggle',e=>{const stage=e.target.closest?.('[data-course-stage]');if(stage===e.target&&stage.isConnected){if(stage.open)openStages.add(stage.dataset.courseStage);else openStages.delete(stage.dataset.courseStage);}},true);
  document.addEventListener('click',e=>{
    if(!active())return;
    const a=e.target.closest('[data-course-link]');
    if(a){if(!a.hasAttribute('data-course-review-link')){const s=state();s.last={lessonId:a.dataset.courseLink,linkIndex:Number(a.dataset.courseIndex)};persist(s);}return;}
    const b=e.target.closest('button');if(!b)return;
    const d=b.dataset;
    if(d.courseMark){const s=mark(state(),d.courseMark,localDate());persist(s);rerender('[data-course-mark="'+d.courseMark+'"]');}
    else if(d.courseJump){const l=byId.get(d.courseJump);if(!l)return;openStages.add(l.stageId);rerender();const target=document.getElementById('course-'+l.id);target?.scrollIntoView({block:'start'});target?.querySelector('.course-material')?.focus({preventScroll:true});}
    else if(d.courseReview){persist(dismiss(state(),d.courseReview,localDate()));rerender('#course-review-enabled');}
    else if(d.courseQuran){const l=byId.get(d.courseQuran);if(l){const s=state();s.last={lessonId:l.id,linkIndex:l.links.length};persist(s);setTab('quran');}}
  });
  document.addEventListener('change',e=>{
    if(!active())return;
    const s=state();
    if(e.target.id==='course-pace'){s.pace=e.target.value;persist(s);rerender('#course-pace');}
    if(e.target.id==='course-review-enabled'){s.review.enabled=e.target.checked;persist(s);rerender('#course-review-enabled');}
  });
  window.addEventListener('pageshow',e=>{if(e.persisted)rerender();});
  window.addEventListener('storage',e=>{if(e.key===key||e.key==='nfs_beginner_read_v1'){memory=null;rerender();}});
  document.addEventListener('talab-course-clear-history',()=>{if(memory){memory.last=null;persist(memory);}});
  return Object.freeze({panelHtml,stageHtml,state,sanitize,mark,dismiss,due,reviewLessons,recommend,localDate,plusDays});
})();
