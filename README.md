# Вселенная туров — редизайн

Новая версия сайта vselennaiaturov.ru (Valerie Travel): чистый HTML/CSS/JS, без сборки.

- `index.html` — страница
- `assets/data.js` — направления, цифры, команда, тарифы размещения (правится без кода)
- `assets/assistant.js` — ИИ-ассистент подбора трипа (работает в браузере; для подключения
  языковой модели задайте `window.AI_ENDPOINT` — POST `{messages, profile}` → `{reply, ids?}`)
- `assets/app.js` — рендер секций, фильтры, галерея, формы
