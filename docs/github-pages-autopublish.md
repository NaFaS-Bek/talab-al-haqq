# Автоматическая публикация Talab al-Haqq на GitHub Pages

Собственный домен уже работает через GitHub Pages, но первоначально публикуется отдельная тестовая ветка. Cloudflare остаётся DNS-провайдером и обслуживает резервный Workers-адрес. DNS менять не нужно.

## Как работает
- После успешного Navigation smoke checks на пуше в main запускается публикация. Проверяются точный SHA, успешная проверка этого SHA и актуальность main. PR, черновые и сторонние ветки не публикуются.
- При источнике Pages «Deploy from a branch» публикация автоматически пропускается. Для активации владелец после принятия PR выбирает Settings → Pages → Source → GitHub Actions. Custom domain и Enforce HTTPS оставляются без изменений. У environment github-pages ограничить публикацию веткой main.
- Первый запуск: Actions → Deploy verified site to GitHub Pages → Run workflow → main. Для текущего SHA должна пройти Navigation smoke checks. Если main изменится за время сборки, новая версия запустится после своих проверок.
- Сборка выполняется штатным allowlist-пакетировщиком. Только build/website передаётся GitHub Pages, исходники разработки и секреты не публикуются. Новые PAT не нужны.
- После публикации сверяются SHA-256 всех офлайн-ресурсов и service worker на https://talab-al-haqq.ru/, запускаются существующие браузерные и офлайн-проверки. Проверка Workers не изменяется. Cloudflare _headers не применяются GitHub Pages автоматически; аудит Pages фиксирует наблюдаемые заголовки и не заявляет эквивалентность защитных заголовков.
- Если проверка красная, смотреть Actions; не заменять материалы непроверенными. При необходимости остановить автоматическую публикацию, вернув прежний Source и ветку deploy/github-pages-test-20261226 с /(root). Сохранять домен, HTTPS и DNS. Резервный Workers-адрес не изменяется.

## Источники
- https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
