// ИИ-ассистент «Вселенная туров».
// Работает без сервера: понимает свободный текст (дни, тип отдыха, регион, бюджет, месяц,
// конкретные страны), задаёт недостающие вопросы кнопками, подбирает направления с
// объяснением и собирает заявку для Валерии (Telegram / почта / копия).
// Если задать window.AI_ENDPOINT (POST {messages, profile} → {reply, ids?}), свободные
// вопросы уйдут на языковую модель, а при ошибке ассистент вернётся к встроенной логике.
window.Assistant = (() => {
  const { DIRECTIONS, CONTACTS } = window.DATA;
  const byId = Object.fromEntries(DIRECTIONS.map((d) => [d.id, d]));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = (n) => n.toLocaleString('ru-RU');

  const LABEL = {
    type: { sea: 'море и солнце', city: 'экскурсии и сити-туры', nature: 'горы и природа' },
    region: { russia: 'по России', cis: 'страны СНГ', europe: 'Европа', exotic: 'экзотика' },
    days: { short: 'до 4 дней', mid: '4–7 дней', long: 'больше 7 дней' },
  };
  const MONTHS = ['январ', 'феврал', 'март', 'апрел', 'ма[йея]', 'июн', 'июл', 'август', 'сентябр', 'октябр', 'ноябр', 'декабр'];
  const MONTH_NAMES = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];

  const PLACE_RE = [
    ['turkey', /(турц|стамбул|каппадок|анталь)/],
    ['russia', /(карел|рускеал|питер|петербург|калинингр|мурманск|йошкар|казан|байкал|алта|кавказ)/],
    ['georgia', /(грузи|тбилис|батуми|казбег)/],
    ['france', /(франц|париж)/],
    ['morocco', /(марокк|марракеш|африк)/],
    ['italy', /(итал|рим[ае]?\b|венеци|флоренц|милан)/],
    ['montenegro', /(черногор|котор|будв)/],
    ['hungary', /(венгр|будапешт)/],
    ['balkans', /(балкан|серби|словени|австри|словаки|мостар|босни|евротур|несколько стран)/],
    ['cuba', /(куб[аеуы]\b|гаван)/],
    ['ireland', /(ирланд|дублин|замк)/],
  ];

  function createEngine() {
    let P;
    const reset = () => {
      P = { type: new Set(), region: new Set(), days: null, budget: null, month: null, places: new Set(), any: new Set(), who: null };
    };
    reset();

    const NUMW = { 'два': 2, 'две': 2, 'три': 3, 'четыре': 4, 'пять': 5, 'шесть': 6, 'семь': 7, 'восемь': 8, 'девять': 9, 'десять': 10, 'двенадцать': 12, 'четырнадцать': 14 };
    function parse(raw) {
      let s = ' ' + raw.toLowerCase().replace(/ё/g, 'е') + ' ';
      s = s.replace(/(?<![а-я])(две|два|три|четыре|пять|шесть|семь|восемь|девять|десять|двенадцать|четырнадцать)(?![а-я])/g, (w) => NUMW[w]);
      s = s.replace(/(?:дн[еяи]й?|ден[ья]?|ноч[еи]й?)\s+на\s+(\d{1,2})/g, '$1 дней');
      let hit = 0;
      if (/(мор[еяю]|пляж|океан|купат|купан|солнц|загор|побережь)/.test(s)) { P.type.add('sea'); hit++; }
      if (/(экскурс|город|сити|музе|архитект|истори|гастро|кухн|прогул|шопинг)/.test(s)) { P.type.add('city'); hit++; }
      if (/(гор[аыу]?\b|горы|горах|природ|лес|озер|поход|север|водопад|треккинг|актив)/.test(s)) { P.type.add('nature'); hit++; }

      if (/(росси|по стране|не за границ|без загранпаспорт)/.test(s)) { P.region.add('russia'); hit++; }
      if (/(снг|абхаз|армени|узбек|казахст|грузи)/.test(s)) { P.region.add('cis'); hit++; }
      if (/(европ|шенген)/.test(s)) { P.region.add('europe'); hit++; }
      if (/(экзот|ази[яию]|африк|латин|дальн|тропик)/.test(s)) { P.region.add('exotic'); hit++; }

      for (const [id, re] of PLACE_RE) if (re.test(s)) { P.places.add(id); hit++; }

      // длительность
      let d = null;
      const dm = s.match(/(\d{1,2})\s*(?:-|–|до)?\s*(\d{1,2})?\s*(?:дн|ден|ноч|сут)/);
      if (dm) d = +(dm[2] || dm[1]);
      else if (/(выходн|уикенд|пару дней|два дня|три дня|короткую|ненадолго)/.test(s)) d = 3;
      else if (/(две недели|2 недели|три недели|месяц|подольше|надолго)/.test(s)) d = 12;
      else if (/(недел)/.test(s)) d = 7;
      if (/до 4/.test(s) && !/тыс/.test(s)) d = 3;
      if (/(от 4 до 7|4-7|4–7)/.test(s)) d = 6;
      if (/(более 7|больше 7|7\+)/.test(s)) d = 10;
      if (d) { P.days = d < 4 ? 'short' : d <= 7 ? 'mid' : 'long'; hit++; }

      // бюджет
      const bm = s.match(/(\d[\d\s]{0,7})\s*(тыс|т\.|k\b|к\b|000|₽|руб|р\b)/);
      if (bm) {
        let n = parseInt(bm[1].replace(/\s/g, ''), 10);
        if (/^(тыс|т\.|k|к)/.test(bm[2])) n *= 1000;
        if (bm[2] === '000') n = parseInt(bm[1].replace(/\s/g, '') + '000', 10);
        if (n >= 3000) { P.budget = n; P.cheap = false; hit++; }
      } else if (/(недорог|дешев|бюджетн|эконом|подешевле)/.test(s)) { P.budget = 40000; P.cheap = true; hit++; }

      MONTHS.forEach((m, i) => { if (new RegExp(m).test(s)) { P.month = MONTH_NAMES[i]; hit++; } });
      if (/(летом|лето)/.test(s)) P.month = P.month || 'лето';
      if (/(зимой|зима|новый год|новогодн)/.test(s)) P.month = P.month || 'зима';
      if (/(осенью|осень)/.test(s)) P.month = P.month || 'осень';
      if (/(весной|весна)/.test(s)) P.month = P.month || 'весна';

      if (/(одна|один|в одиночку|без компании)/.test(s)) P.who = 'solo';
      if (/(с подруг|с другом|с друзьями|вдвоем|с мужем|с женой|с мамой|с дочк|с сыном)/.test(s)) P.who = 'company';
      return hit;
    }

    function score(d) {
      let sc = 0; const why = [];
      if (P.places.has(d.id)) { sc += 8; why.push('ты сам(а) назвал(а) это направление'); }
      const rOk = [...P.region].filter((r) => d.region.includes(r));
      if (rOk.length) { sc += 3; why.push(LABEL.region[rOk[0]]); }
      else if (P.region.size && !P.places.has(d.id)) sc -= 3;
      const tOk = [...P.type].filter((t) => d.types.includes(t));
      sc += tOk.length * 2;
      tOk.forEach((t) => why.push(LABEL.type[t]));
      if (P.type.size && !tOk.length) sc -= 1.5;
      if (P.days) {
        if (d.len.includes(P.days)) { sc += 1.5; why.push(`формат на ${LABEL.days[P.days]}`); }
        else sc -= 1;
      }
      if (P.budget) {
        if (P.budget < 50000) { sc += d.cost === 1 ? 2 : d.cost === 3 ? -2.5 : 0; if (d.cost === 1) why.push('бюджетный вариант'); }
        else if (P.budget < 120000) sc += d.cost <= 2 ? 1 : -0.5;
        else if (d.cost === 3) sc += 1;
      }
      if (d.catalog) { sc += 0.6; }
      for (const pid of P.places) {
        if (pid === d.id) continue;
        const p = byId[pid];
        if (p.region.some((r) => d.region.includes(r))) sc += 1.5;
        sc += p.types.filter((t) => d.types.includes(t)).length;
      }
      return { d, sc, why };
    }

    function missing() {
      if (!P.type.size && !P.any.has('type')) return 'type';
      if (!P.region.size && !P.places.size && !P.any.has('region')) return 'region';
      if (!P.days && !P.any.has('days')) return 'days';
      if (!P.budget && !P.any.has('budget')) return 'budget';
      return null;
    }

    function top(n = 3) {
      return DIRECTIONS.map(score).sort((a, b) => b.sc - a.sc).slice(0, n);
    }

    function summary() {
      const p = [];
      if (P.places.size) p.push([...P.places].map((id) => byId[id].name).join(', '));
      if (P.type.size) p.push([...P.type].map((t) => LABEL.type[t]).join(' + '));
      if (P.region.size) p.push([...P.region].map((t) => LABEL.region[t]).join(' / '));
      if (P.days) p.push(LABEL.days[P.days]);
      if (P.budget) p.push(P.cheap ? 'подешевле' : `бюджет до ${fmt(P.budget)} ₽`);
      if (P.month) p.push(`когда: ${P.month}`);
      if (P.who === 'solo') p.push('еду одна/один');
      return p;
    }

    return { get P() { return P; }, reset, parse, missing, top, summary };
  }

  const Q = {
    type: { text: 'Какой отдых тебе ближе?', chips: [['Море и солнце', 'море и солнце'], ['Экскурсии и города', 'экскурсии и города'], ['Горы и природа', 'горы и природа'], ['Не важно', '__any']] },
    region: { text: 'Какое направление импонирует больше?', chips: [['По России', 'по России'], ['Страны СНГ', 'страны СНГ'], ['Европа', 'Европа'], ['Экзотика', 'экзотика, дальние страны'], ['Не важно', '__any']] },
    days: { text: 'На сколько дней хочется уехать?', chips: [['до 4 дней', 'на выходные, дня 3'], ['4–7 дней', '6 дней'], ['больше 7', '10 дней'], ['Не важно', '__any']] },
    budget: { text: 'И последний вопрос: какой бюджет на одного человека? Можно написать сумму, например «до 80 тысяч».', chips: [['до 50 тыс ₽', 'до 50 тыс'], ['50–100 тыс ₽', 'до 100 тыс'], ['100–200 тыс ₽', 'до 200 тыс'], ['Не важно', '__any']] },
  };

  const FAQ = [
    [/(язык|английск|не говорю|не знаю язык)/, 'Знать язык не нужно: организатор едет вместе с группой и решает все вопросы — трансферы, заселение, заказы в ресторанах. Тебе останется только впечатляться.'],
    [/(одна|один|одиночеств|без компании|не с кем)/, 'Это самый частый случай! Многие приезжают одни, а возвращаются с новыми друзьями — в группе единомышленников знакомишься уже в первый вечер. Можно попросить подселение, чтобы не переплачивать за одноместный номер — Валерия подскажет, как это устроено в конкретном трипе.'],
    [/(сколько стоит|стоимост|цен[аыу]|почем|дорого)/, 'Цена зависит от направления и сезона, поэтому точную стоимость и даты ближайших заездов пришлёт Валерия. Скажи свой бюджет — и я предложу направления, которые в него впишутся.'],
    [/(виз[аыу]|загранпаспорт|документ)/, 'Про визы и документы Валерия подробно расскажет под конкретный трип. Если загранпаспорта нет — смотри направления по России, их много: Карелия, Калининград, Мурманск, Питер.'],
    [/(сколько человек|размер групп|большая групп|мини-групп)/, 'Группы собираются небольшие и дружные — точный состав зависит от трипа, Валерия подскажет.'],
    [/(кто (такая|организ|вед)|валери|организатор|о тебе|кто ты)/, 'Я программа-помощник «Вселенной туров». А трипы ведёт Валерия: с августа 2019 года она провела больше 185 авторских путешествий в 40 странах на 5 континентах — и с ней съездили более 1300 человек. Ещё в команде трипмейкеры Ирина и Валентина.'],
    [/(клуб)/, 'Закрытый клуб — сообщество путешественников и трипмейкеров Valerie Travel. Подробности — в блоке «Трипмейкерам» ниже на странице.'],
    [/(разместить|реклам|объявлен|свой тур|трипмейкер|обучени)/, 'Для трипмейкеров: можно разместить свой тур на сайте — 1 объявление за 3 000 ₽, до 5 объявлений на месяц за 7 000 ₽ или на год (до 5 в месяц) за 24 000 ₽. Есть и обучение для тех, кто хочет организовывать свои туры. Всё это — в блоке «Трипмейкерам».'],
    [/(безопасн|страшно|боюсь)/, 'Понимаю! Именно поэтому люди и едут с организатором: маршрут продуман, жильё и трансферы проверены, а рядом всегда человек, который знает, что делать.'],
  ];

  const COMPASS = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M15.5 8.5 13.2 13.2 8.5 15.5 10.8 10.8Z" fill="currentColor"/></svg>';
  /* ---------------- UI ---------------- */
  function mount(root) {
    const E = createEngine();
    let mode = 'chat'; // chat | name | contact
    let lead = { dir: null, name: '', contact: '' };
    const history = [];

    root.innerHTML = `
      <div class="chat__top">
        <div class="chat__ava">${COMPASS}<i></i></div>
        <div class="chat__who"><b>Помощник Valerie Travel</b><small>онлайн · подберёт поездку за минуту</small></div>
        <div class="chat__tools">
          <button type="button" data-act="restart" title="Начать заново" aria-label="Начать заново"><svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          ${root.classList.contains('chat--full') ? '<button type="button" data-close-ai title="Закрыть" aria-label="Закрыть"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>' : ''}
        </div>
      </div>
      <div class="chat__meta">
        <div class="chat__steps" title="Насколько помощник уже понял пожелания"><span></span><span></span><span></span><span></span></div>
        <div class="chat__tags"></div>
      </div>
      <div class="chat__log" aria-live="polite"></div>
      <form class="chat__in">
        <input placeholder="Напиши, какой отдых хочется…" aria-label="Сообщение" autocomplete="off">
        <button aria-label="Отправить" disabled><svg viewBox="0 0 24 24"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      </form>
      <p class="chat__note">Отвечает ИИ-помощник. Заявку читает и отвечает на неё Валерия.</p>`;
    const log = root.querySelector('.chat__log');
    const form = root.querySelector('.chat__in');
    const input = form.querySelector('input');

    const scroll = () => requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; });
    const clearChips = () => log.querySelectorAll('.chips, .tiles').forEach((c) => c.remove());

    const sendBtn = form.querySelector('button');
    const steps = root.querySelectorAll('.chat__steps span');
    const tags = root.querySelector('.chat__tags');
    input.addEventListener('input', () => { sendBtn.disabled = !input.value.trim(); });
    function meta() {
      const P = E.P;
      const done = [P.type.size || P.any.has('type'), P.region.size || P.places.size || P.any.has('region'), P.days || P.any.has('days'), P.budget || P.any.has('budget')].filter(Boolean).length;
      steps.forEach((sp, i) => sp.classList.toggle('on', i < done));
      const sum = E.summary();
      tags.innerHTML = sum.length ? sum.map((t) => `<span>${esc(t)}</span>`).join('') : '<em>Расскажи о поездке мечты — я запомню пожелания</em>';
    }
    function row(el, who) {
      const r = document.createElement('div');
      r.className = `row row--${who}`;
      if (who === 'bot') r.innerHTML = `<span class="mini">${COMPASS}</span>`;
      r.appendChild(el);
      log.appendChild(r);
      return r;
    }
    function add(html, who = 'bot') {
      const el = document.createElement('div');
      el.className = `msg msg--${who}`;
      el.innerHTML = html;
      row(el, who); scroll(); meta();
      history.push({ role: who === 'me' ? 'user' : 'assistant', content: el.textContent });
      return el;
    }
    function chips(list) {
      const box = document.createElement('div');
      box.className = 'chips';
      list.forEach(([label, value]) => {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = label;
        b.onclick = () => { clearChips(); handle(value, label); };
        box.appendChild(b);
      });
      log.appendChild(box); scroll();
    }
    function bot(html, after) {
      const t = document.createElement('div');
      t.className = 'msg msg--bot typing'; t.innerHTML = '<i></i><i></i><i></i>';
      const tr = row(t, 'bot'); scroll();
      const delay = Math.min(1100, 350 + html.length * 4);
      return new Promise((res) => setTimeout(() => { tr.remove(); add(html); after && after(); res(); }, delay));
    }

    function art(d) {
      return window.App.pic(d);
    }

    function showRecs() {
      const list = E.top(3);
      const sum = E.summary();
      const intro = sum.length ? `Учитываю: <b>${esc(sum.join(' · '))}</b>.\nВот что подходит лучше всего:` : 'Вот направления, с которых стоит начать:';
      return bot(intro, () => {
        const box = document.createElement('div');
        box.className = 'recs';
        list.forEach(({ d, why }, i) => {
          const el = document.createElement('div');
          el.className = 'rec';
          el.style.setProperty('--d', i);
          el.innerHTML = `<div class="rec__pic">${art(d)}${i === 0 ? '<span class="rec__best">Лучшее совпадение</span>' : d.catalog ? '<span class="rec__best rec__best--alt">В каталоге</span>' : ''}</div>
            <div class="rec__body"><b>${esc(d.name)}</b>
            <p>${why.length ? esc([...new Set(why)].slice(0, 3).join(' · ')) : esc(d.lead)}</p>
            <button type="button">Узнать даты</button></div>`;
          el.querySelector('button').onclick = () => startLead(d.id);
          box.appendChild(el);
        });
        log.appendChild(box); scroll();
        setTimeout(() => {
          add('Нажми «Узнать даты» у понравившегося направления — соберу заявку для Валерии. Или уточни пожелания текстом.');
          chips([['Хочу другие варианты', '__more'], ['Есть вопрос про поездку', '__faq']]);
        }, 500);
      });
    }

    function ask(key) {
      const q = Q[key];
      return bot(q.text, () => chips(q.chips));
    }

    function startLead(id) {
      clearChips();
      lead.dir = id || null;
      mode = 'name';
      const d = id && byId[id];
      add(d ? `Хочу узнать даты: ${esc(d.name)}` : 'Хочу оставить заявку', 'me');
      bot(`${d ? `Отличный выбор — ${esc(d.name)}! ` : ''}Как тебя зовут?`);
      input.placeholder = 'Твоё имя';
      input.focus();
    }

    function requestText() {
      const d = lead.dir && byId[lead.dir];
      const lines = [
        'Здравствуйте, Валерия! Заявка с сайта «Вселенная туров».',
        d ? `Направление: ${d.name}` : null,
        E.summary().length ? `Пожелания: ${E.summary().join('; ')}` : null,
        `Имя: ${lead.name}`,
        `Связь: ${lead.contact}`,
        'Пришлите, пожалуйста, даты и стоимость ближайших трипов.',
      ];
      return lines.filter(Boolean).join('\n');
    }

    function finishLead() {
      mode = 'chat';
      input.placeholder = 'Напиши, какой отдых хочется…';
      const text = requestText();
      bot(`Готово, ${esc(lead.name)}! Вот заявка:<i>${esc(text)}</i>Отправь её удобным способом — Валерия ответит в ближайшее время.`, () => {
        const box = document.createElement('div');
        box.className = 'send';
        box.innerHTML = `<button class="btn btn--sea" data-s="tg">Отправить в Telegram</button>
          <a class="btn btn--line" href="mailto:${CONTACTS.email}?subject=${encodeURIComponent('Заявка на трип')}&body=${encodeURIComponent(text)}">На почту</a>
          <button class="btn btn--line" data-s="copy">Скопировать</button>`;
        box.querySelector('[data-s=tg]').onclick = () => window.App.sendTelegram(text);
        box.querySelector('[data-s=copy]').onclick = () => window.App.copy(text, 'Заявка скопирована');
        log.appendChild(box); scroll();
      });
    }

    async function remote(text) {
      if (!window.AI_ENDPOINT) return null;
      try {
        const r = await fetch(window.AI_ENDPOINT, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: history.slice(-16), profile: E.summary() }),
        });
        if (!r.ok) throw new Error(r.status);
        return await r.json();
      } catch (e) { return null; }
    }

    async function handle(value, label) {
      const shown = label || value;
      if (mode === 'name') {
        add(esc(shown), 'me');
        lead.name = value.trim().slice(0, 60) || 'Путешественник';
        mode = 'contact';
        input.placeholder = '@username, телефон или почта';
        return bot('Приятно познакомиться! Оставь Telegram, телефон или почту — куда Валерии прислать программу?');
      }
      if (mode === 'contact') {
        add(esc(shown), 'me');
        if (value.trim().length < 4) return bot('Кажется, контакт слишком короткий. Напиши, пожалуйста, @username, телефон или e-mail.');
        lead.contact = value.trim().slice(0, 80);
        return finishLead();
      }

      if (value === '__any') {
        add(esc(shown), 'me');
        const k = E.missing(); if (k) E.P.any.add(k);
      } else if (value === '__more') {
        add(esc(shown), 'me');
        const shownIds = E.top(3).map((x) => x.d.id);
        const rest = DIRECTIONS.filter((d) => !shownIds.includes(d.id));
        return bot(`Ещё направления, где мы бывали: <b>${rest.map((d) => esc(d.name)).join(', ')}</b>.\nНапиши, что зацепило, — расскажу подробнее. Или поменяй пожелания, например: «хочу в горы и подешевле».`);
      } else if (value === '__faq') {
        add(esc(shown), 'me');
        return bot('Спрашивай! Например:', () => chips([['А если я не знаю языка?', 'не знаю языка'], ['Я поеду одна', 'поеду одна, без компании'], ['Сколько стоит?', 'сколько стоит'], ['Кто организатор?', 'кто организатор']]));
      } else if (value === '__lead') {
        return startLead(null);
      } else {
        add(esc(shown), 'me');
      }

      let raw = value === '__any' ? '' : value;
      const lc = raw.toLowerCase();
      if (raw && /^(не важно|неважно|любой|любая|любое|все равно|всё равно|без разницы)\W*$/.test(lc.trim())) {
        const k0 = E.missing(); if (k0) E.P.any.add(k0); raw = '';
      }
      const hits = raw ? E.parse(raw) : 0;
      const faq = FAQ.find(([re]) => re.test(lc));
      const wantsLead = /(заявк|записат|забронир|хочу поехать|связаться|позвон)/.test(lc);

      if (wantsLead) return startLead(E.P.places.size === 1 ? [...E.P.places][0] : null);

      if (raw && !hits) {
        const ai = await remote(raw);
        if (ai && ai.reply) {
          await bot(esc(ai.reply));
          if (ai.ids && ai.ids.length) ai.ids.forEach((id) => byId[id] && E.P.places.add(id));
          return;
        }
      }
      if (faq && (!hits || /(сколько стоит|язык|одна|один|виз)/.test(lc))) {
        await bot(faq[1]);
        if (!hits) {
          const k = E.missing();
          return k ? ask(k) : bot('Хочешь, подберу направление?', () => chips([['Да, подбери', 'подбери'], ['Оставить заявку', '__lead']]));
        }
      }
      if (raw && !hits && !faq && !/(подбер|давай|да\b|ок\b|начн|привет|здравств)/.test(lc)) {
        await bot('Я лучше всего умею подбирать путешествия. Расскажи, какой отдых хочется: море, города или природа? Россия или заграница? На сколько дней и с каким бюджетом?');
      }
      const k = E.missing();
      const enough = E.P.places.size || (E.P.type.size + E.P.region.size + (E.P.days ? 1 : 0) + (E.P.budget ? 1 : 0) + E.P.any.size) >= 4;
      if (k && !enough) {
        if (hits) await bot(`Учитываю: <b>${esc(E.summary().join(' · '))}</b>.`);
        return ask(k);
      }
      return showRecs();
    }

    function greet() {
      log.innerHTML = ''; history.length = 0;
      E.reset(); mode = 'chat'; lead = { dir: null, name: '', contact: '' };
      input.placeholder = 'Напиши, какой отдых хочется…';
      add('Привет! Я помощник «Вселенной туров» на базе ИИ.\nПомогу выбрать авторский трип с Валерией. Напиши своими словами, чего хочется, — или выбери, с чего начать:');
      const tiles = document.createElement('div');
      tiles.className = 'tiles';
      [['Море и солнце', 'море и солнце', 'trip-kotor'], ['Города и экскурсии', 'экскурсии и города', 'trip-rome'], ['Горы и природа', 'горы и природа', 'trip-karelia'], ['Недорого, на выходные', 'недорого, на выходные', 'trip-yoshkar-ola']]
        .forEach(([label, value, img], i) => {
          const b = document.createElement('button');
          b.type = 'button'; b.style.setProperty('--d', i);
          b.innerHTML = `<img src="assets/img/${img}.webp" alt="" loading="lazy"><span>${label}</span>`;
          b.onclick = () => { tiles.remove(); clearChips(); handle(value, label); };
          tiles.appendChild(b);
        });
      log.appendChild(tiles);
      chips([['Задать вопрос', '__faq'], ['Сразу оставить заявку', '__lead']]);
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = input.value.trim();
      if (!v) return;
      input.value = ''; sendBtn.disabled = true;
      clearChips();
      handle(v);
    });
    root.querySelector('[data-act=restart]').onclick = greet;
    greet();

    return {
      say(text) { clearChips(); handle(text); },
      lead(id) { startLead(id); },
      focus() { input.focus({ preventScroll: true }); },
    };
  }

  return { mount };
})();
