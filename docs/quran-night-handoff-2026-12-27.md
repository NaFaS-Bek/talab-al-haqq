# Talab al-Haqq: передача ночной работы Codex — 27 декабря 2026 г.

Срез состояния на 08:21 МСК. Файл — документация для повторной независимой проверки; ветку отчёта не нужно объединять вместо очереди сур. Перед продолжением обязательно получить актуальные статусы GitHub Actions, main и публичного сайта.

## Актуализация 08:42 МСК (при завершении ночной работы)

- **Фактически подтверждено на сайте:** 77/114 сур, 2185/6236 аятов, 266 офлайн-ресурсов. Все PR №99–120 (суры 60–39) опубликованы; [Pages №52063648912](https://github.com/NaFaS-Bek/talab-al-haqq/actions/runs/52063648912): build, deploy, verify успешно, main Check 52062077937 и Nav 52062077996 успешно. Хеш sw.js: `262ade93fa70df66552544a314c51e50ad30e3ee3e0465a41d6408a4bfb6cb70`.
- **Main:** №121 / сура 38 объединён, `c713d6afc0f26f8df9c6c505fed657abf45e3293` (78/2273, 275 ресурсов), три проверки PR успешны; main Check [52064114495](https://github.com/NaFaS-Bek/talab-al-haqq/actions/runs/52064114495), Nav [52064114488](https://github.com/NaFaS-Bek/talab-al-haqq/actions/runs/52064114488) в работе. Не считать опубликованным до завершения фактического Pages verify.
- **Открыты PR №122–126** (суры 37–33): №122–125 — все три CI успешно, №126 — запущены. После публикации №121 объединять №122 только после проверки head/mergeability и точных CI. Затем открывать PR для 32 и далее. Суры 32–20 готовы в ветках, отдельные PR ещё не открыты.
- **Итог готовых материалов:** 96 сур, 3895 аятов. Очередь 38–20 не полностью опубликована. С 03:04 МСК сайт вырос на 20 сур и 1068 аятов; с начала помощи Dot +22 суры и +1105 аятов уже на сайте, +41 сура и +2815 аятов подготовлены. Следующая ещё не подготовленная сура — 19. 
- Сверить текущие результаты заново перед дальнейшим merge: статусы ниже — исторический срез 08:21. Автопубликация продолжается через GitHub Actions, без изменения DNS, Cloudflare и резервного Worker. Независимая экспертиза материалов остаётся обязательной для окончательной уверенности.

## Итог работы — срез 08:21

До начала помощи Dot: 55/114 сур, 1080/6236 аятов (1 и 61–114). В самом начале ночной задачи (03:04 МСК) сайт уже содержал 57 сур и 1117 аятов, main — 58 сур.
- Подготовлены суры 60–20 включительно: 41 новая сура, 2815 аятов; общий готовый корпус 96/114 сур (84,2%), 3895/6236 аятов.
- На 08:21 МСК подтверждена публикация сур 60–40, в сумме 76 сур и 2110 аятов. GitHub Pages: [успешная публикация](https://github.com/NaFaS-Bek/talab-al-haqq/actions/runs/52061687805).
- PR №120 (39) уже объединён, main `544693c3e7e45ef4900e65a3e48cdeb342e58610`, но его публикацию нельзя считать завершённой до успеха build/deploy/verify.
- Вся готовая цепочка до суры 20 находится в [feature/quran-20-nafanya](https://github.com/NaFaS-Bek/talab-al-haqq/tree/feature/quran-20-nafanya), head `bac1d5ce3e004b7348fcd9feee02e434bb32a09f`, tree `be7aff11d1264a72325b1d8d0fe327383a7f2b3d`.
- Следующая отсутствующая сура — 19. Остаются 18 сур (2–19), 2341 аят. Не добавлять повторно 20–60.

## Порядок проверки

1. Получить актуальный main и ветки, проверить Git status, существующие открытые PR, точные head SHA. Не менять незакоммиченные файлы владельца. Проверять PR по порядку убывания номера суры.
2. Прочитать [индивидуальные журналы партий 15–55](https://github.com/NaFaS-Bek/talab-al-haqq/tree/feature/quran-20-nafanya/docs), файлы `docs/quran-batch{75−номер_суры}-s{номер_суры}.md`. В каждом — реестр источников и места, требующие особого внимания при повторной сверке. Не генерировать с нуля уже проверенные тексты.
3. Сверить точное UTF-8 равенство арабских аятов официальной выдаче Tanzil Uthmani 1.1. Закреплённая исходная SHA-256 `bf4f57b968d03f4131c070b1e285da9be0e0a108a21c910e872801ca273312c8`. Для полного подготовленного корпуса на ветке 20 проверены 3895 точных строк, 0 расхождений, пропусков или дублей; SHA-256 корпуса `a6e646743e2e6bdaefb0126575b51218547ecc31419ed6f352f2732c9abe1fc2`. Отдельно восстановить басмалу и сверить сохранённые общие карточки; не изменять арабский оригинал.
4. Независимо перепроверить именно религиозный смысл и естественность русского/таджикского: редакционные передачи смысла сопоставлялись с ru-kuliev и tajik_khawaja QuranEnc; арабский текст — с Tanzil и quran.ai. Пояснения атрибутированы прочитанным тафсирам («Аль-Джалалайн», Аль-Багави, Аль-Куртуби); в документах указаны ссылки и конкретные аят/источник. Особое внимание к спорным местам, различным мнениям, контексту, смысловым оговоркам, лицензиям. Целые внешние переводы не перепечатывались. Отдельная HTTP-проверка каждой ссылки и независимая богословская/языковая экспертиза не выполнены. Не выдавать редакционную проверку за экспертную. Не смешивать школы; при сомнениях отмечать недостаток источников.
5. Локально выполнены структурные и поисковые проверки, контрольные суммы PWA, Python-пакет, сопоставление карточек и тесты регрессий. В репозитории см. `tests/quran-ranges.cjs`, `tests/quran-search.cjs`, `tests/quran-study.cjs`, `tests/quran-stories-source-regressions.cjs`, `tests/offline-pwa-smoke.cjs`, `tests/site-wide-integrity.cjs`, `tests/quran-package.py`; официальные команды в README и workflow. Для результатов поиска действует лимит 15 на странице; тест пагинации исправлен и успешно подтверждён CI на PR №122 и №123. Проверить обе языковые версии, навигацию, поиск, сохранение данных при обновлении, офлайн. Не удалять пользовательское хранилище.
6. Все исходные ветки подготовлены отдельно, не force-push. Начинать с первого ещё не опубликованного PR. Проверять, что все три проверки PR (Adhkar content audit, Check published site, Navigation smoke checks) завершены успешно на текущем точном head; main предыдущей партии зелёный, фактическое Pages build/deploy/verify успешно и не skipped. Сравнить diff main...head, mergeability, только ожидаемые изменения. Merge только по согласованию владельца, с expected head, merge method merge. При изменении base/CI не предполагать успех. После merge проверить main и фактическую публикацию перед следующим merge. Не менять DNS/Cloudflare, резервный Worker, дизайн, архитектуру. 
7. Готовые ветки 33–20 ещё не PR на момент среза. Открывать по очереди в main (не более пяти открытых PR этой цепочки одновременно), после освобождения слота. Номера ниже для неоткрытых PR являются ожидаемыми, не гарантированными. Корректировки pagination теста на ветках 37–23 делались отдельными коммитами: при конфликте тестов сверить реальные массивы/ожидания и сохранить пагинацию, не заменять целые файлы без сравнения.
8. После проверки 20 перейти к 19 и далее до 2, соблюдая первоначальный план. Сначала исправить подтверждённые ошибки, затем новая партия. 

## Очередь (срез 08:21 МСК)
Суры 60–41 опубликованы через PR №99–118. Сура 40 опубликована через №119. Для остальных:

| Сура | PR (ожидаемый для ещё не открытых) | Всего сур | Всего аятов | Офлайн-ресурсы | Состояние | SHA-256 sw.js |
|---|---:|---:|---:|---:|---|---|
| [40](https://github.com/NaFaS-Bek/talab-al-haqq/tree/feature/quran-40-nafanya) | [119](https://github.com/NaFaS-Bek/talab-al-haqq/pull/119) | 76 | 2110 | 258 | опубликована, Pages 52061687805 | `e9c5a76508103d82cc35ef7930aa93e5686357b2b3dc663d15e2a33391e799e9` |
| [39](https://github.com/NaFaS-Bek/talab-al-haqq/tree/feature/quran-39-nafanya) | [120](https://github.com/NaFaS-Bek/talab-al-haqq/pull/120) | 77 | 2185 | 266 | в main, ждёт проверки Pages | `262ade93fa70df66552544a314c51e50ad30e3ee3e0465a41d6408a4bfb6cb70` |
| [38](https://github.com/NaFaS-Bek/talab-al-haqq/tree/feature/quran-38-nafanya) | [121](https://github.com/NaFaS-Bek/talab-al-haqq/pull/121) | 78 | 2273 | 275 | PR, 3 CI зелёные | `ffedc826b602cf95843e5c5bef8b1aab45d85fff9e3ab1c3f4d215672d376428` |
| [37](https://github.com/NaFaS-Bek/talab-al-haqq/tree/feature/quran-37-nafanya) | [122](https://github.com/NaFaS-Bek/talab-al-haqq/pull/122) | 79 | 2455 | 294 | PR, 3 CI зелёные | `bd26d323380fe99e86a66cc7cbcbca83372737cfdb5d1e4e4b0074b3fc64b8e6` |
| [36](https://github.com/NaFaS-Bek/talab-al-haqq/tree/feature/quran-36-nafanya) | [123](https://github.com/NaFaS-Bek/talab-al-haqq/pull/123) | 80 | 2538 | 303 | PR, 3 CI зелёные | `800924e637e364ebebfb8e916ceb1a0e43f5af927bc6e050c9a1573c2879fab4` |
| [35](https://github.com/NaFaS-Bek/talab-al-haqq/tree/feature/quran-35-nafanya) | [124](https://github.com/NaFaS-Bek/talab-al-haqq/pull/124) | 81 | 2583 | 308 | PR, CI идёт | `3bc7cc795346b83ad53104715622ec611d36a4b576d5d2f38ca5fefe85fd944b` |
| [34](https://github.com/NaFaS-Bek/talab-al-haqq/tree/feature/quran-34-nafanya) | [125](https://github.com/NaFaS-Bek/talab-al-haqq/pull/125) | 82 | 2637 | 314 | PR, CI идёт | `ef030ff1e20780a4d77ee04be9442cfaae142a110a30c313905a3484fe106fe4` |
| [33](https://github.com/NaFaS-Bek/talab-al-haqq/tree/feature/quran-33-nafanya) | 126 (ожид.) | 83 | 2710 | 322 | ветка | `c9a84ba0659792e8f82ab389cbc750301ab4f2f559bc68a98cc12ef19ce1dc59` |
| [32](https://github.com/NaFaS-Bek/talab-al-haqq/tree/feature/quran-32-nafanya) | 127 (ожид.) | 84 | 2740 | 325 | ветка | `9fcbf15cf453f82c517c4465f22eacbec81aa72a23eeb99368476487a2c918b6` |
| [31](https://github.com/NaFaS-Bek/talab-al-haqq/tree/feature/quran-31-nafanya) | 128 (ожид.) | 85 | 2774 | 329 | ветка | `de12ed830a9e14f503949bba1b28c1f732c9bcef25e370db9c363d5666214e1e` |
| [30](https://github.com/NaFaS-Bek/talab-al-haqq/tree/feature/quran-30-nafanya) | 129 (ожид.) | 86 | 2834 | 335 | ветка | `8a3ade068c6e540fe9e17f1c6487125aee30e0a1e356fe2061a5d09959594776` |
| [29](https://github.com/NaFaS-Bek/talab-al-haqq/tree/feature/quran-29-nafanya) | 130 (ожид.) | 87 | 2903 | 342 | ветка | `700b783c1a3ebdd1a88237f886832769e06a5210fdc14612721d09a0135efa92` |
| [28](https://github.com/NaFaS-Bek/talab-al-haqq/tree/feature/quran-28-nafanya) | 131 (ожид.) | 88 | 2991 | 351 | ветка | `d3dad7699c7a703d3cf844e81938ed85c09217c09e41b9fac1c652048c4bfb7d` |
| [27](https://github.com/NaFaS-Bek/talab-al-haqq/tree/feature/quran-27-nafanya) | 132 (ожид.) | 89 | 3084 | 361 | ветка | `74209d58198fe225a6be20493dd7def94119e061f68af2da8d11c92c492594` |
| [26](https://github.com/NaFaS-Bek/talab-al-haqq/tree/feature/quran-26-nafanya) | 133 (ожид.) | 90 | 3311 | 384 | ветка | `bb898572e2e631f799755b4f5c6d8d2cd89d230fd3b8b1ccd482d03aefde042e` |
| [25](https://github.com/NaFaS-Bek/talab-al-haqq/tree/feature/quran-25-nafanya) | 134 (ожид.) | 91 | 3388 | 392 | ветка | `1024c933b0044ee91f1b4c74fad5f9551399959fd738957bdc0e9bebbd6e8456` |
| [24](https://github.com/NaFaS-Bek/talab-al-haqq/tree/feature/quran-24-nafanya) | 135 (ожид.) | 92 | 3452 | 399 | ветка | `0c9fd4ecb525e6d48c2b247f58193adb80c2dc5f903aa0021ea7050d06407efe` |
| [23](https://github.com/NaFaS-Bek/talab-al-haqq/tree/feature/quran-23-nafanya) | 136 (ожид.) | 93 | 3570 | 411 | ветка | `aa72596c7125d1211790db8eb687d1943c6dd143b59dfa82baaf40b9cf3ad7d4` |
| [22](https://github.com/NaFaS-Bek/talab-al-haqq/tree/feature/quran-22-nafanya) | 137 (ожид.) | 94 | 3648 | 419 | ветка | `2d7225f14a2b76e1c427c5c44e59d010c758e5aa08cf45dcdf2ba462801c5a95` |
| [21](https://github.com/NaFaS-Bek/talab-al-haqq/tree/feature/quran-21-nafanya) | 138 (ожид.) | 95 | 3760 | 431 | ветка | `3491d64d8d5dc734731e9b310f6830d125719f2db8a2197e22890f61e730a7cf` |
| [20](https://github.com/NaFaS-Bek/talab-al-haqq/tree/feature/quran-20-nafanya) | 139 (ожид.) | 96 | 3895 | 445 | ветка | `f9e24e75f1a8d7dc67c29d17dd08f59680971bacb6a4df5e40d6a7eebb70097e` |

Публичный домен: https://talab-al-haqq.ru/ ; [GitHub Actions](https://github.com/NaFaS-Bek/talab-al-haqq/actions) — первичный журнал CI. Основной домен обслуживается GitHub Pages, не старым Worker. Проверка резервного Worker может временно сообщать старые контрольные суммы: сначала дождаться совпадения файлов и повторить неуспешную проверку, не меняя настройки Cloudflare. Перед работой проверить, не успела ли публикация продвинуться после данного среза.

**Ограничение:** технические проверки, сверка редакционных материалов с источниками, но не независимая квалифицированная богословская экспертиза. 
