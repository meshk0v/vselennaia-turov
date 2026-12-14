{
  const { STATS, DIRECTIONS, PAINS, GALLERY, REVIEWS, TEAM, ADS, CONTACTS } = window.DATA;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => n.toLocaleString('ru-RU');

  /* helpers shared with the assistant */
  let toastT;
  const toast = (t) => {
    const el = $('#toast');
    el.textContent = t; el.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3400);
  };
  const copy = async (text, msg) => {
    try { await navigator.clipboard.writeText(text); }
    catch (e) {
      const ta = Object.assign(document.createElement('textarea'), { value: text });
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    if (msg) toast(msg);
  };
  const sendTelegram = async (text) => {
    await copy(text);
    toast('Текст скопирован — вставь его в сообщение в Telegram');
    setTimeout(() => window.open(CONTACTS.telegram, '_blank', 'noopener'), 600);
  };
  const pic = (d) => d.img
    ? `<img src="${d.img}" alt="${esc(d.name)}" loading="lazy">`
    : `<div class="poster p-${d.art}"></div>`;
  window.App = { toast, copy, sendTelegram, pic };

  /* render */
  $('#facts').innerHTML = STATS.filter((s) => !s.plain).map((s) =>
    `<div><dt>${fmt(s.n)}${s.plus ? '+' : ''}</dt><dd>${esc(s.label)}</dd></div>`).join('');

  $('#dirs').innerHTML = DIRECTIONS.map((d) => `
    <article class="dir" data-id="${d.id}">
      <div class="dir__pic">${pic(d)}
        <span class="dir__state ${d.catalog ? 'dir__state--on' : ''}">${d.catalog ? 'Есть в каталоге' : 'Мы там были'}</span>
      </div>
      <h3>${esc(d.name)}</h3>
      <p>${esc(d.lead)}</p>
      <div class="dir__tags">${d.tags.map(esc).join(' · ')}</div>
      <div class="dir__btns">
        <button class="go" data-lead="${d.id}">Узнать даты →</button>
        <button class="ask" data-ask="${esc(d.name)}">Спросить помощника</button>
      </div>
    </article>`).join('');

  $('#doubts').innerHTML = PAINS.map((p) => `<div class="doubt"><h3>${esc(p.q)}</h3><p>${esc(p.a)}</p></div>`).join('');

  $('#galleryGrid').innerHTML = GALLERY.map((g, i) =>
    `<figure data-lb="g" data-i="${i}"><img src="${g.img}" alt="${esc(g.cap)}" loading="lazy"><figcaption>${esc(g.cap)}</figcaption></figure>`).join('');

  const reviewImgs = Array.from({ length: REVIEWS }, (_, i) => `assets/img/reviews/r${String(i + 1).padStart(2, '0')}.webp`);
  $('#reviewsRow').innerHTML = reviewImgs.map((src, i) =>
    `<div class="review" data-lb="r" data-i="${i}"><img src="${src}" alt="Отзыв путешественника ${i + 1}" loading="lazy"></div>`).join('');

  $('#teamGrid').innerHTML = TEAM.map((m) => `<div class="member"><img src="${m.img}" alt="${esc(m.name)}" loading="lazy">
    <small>${esc(m.role)}</small><h3>${esc(m.name)}</h3><p>${esc(m.text)}</p>
    ${m.link ? `<a href="${m.link}" target="_blank" rel="noopener">Подробнее</a>` : ''}</div>`).join('');

  $('#plans').innerHTML = ADS.map((a) => `<div class="plan ${a.hot ? 'plan--hot' : ''}">
    <h3>${esc(a.name)}</h3><b>${fmt(a.price)} <small>₽</small></b><p>${esc(a.note)}</p>
    <button class="btn" data-plan="${esc(a.name)}|${a.price}">Оставить заявку</button></div>`).join('');

  $('#year').textContent = new Date().getFullYear();

  /* assistant */
  window.Assistant.mount($('#chatInline'));
  const chat = window.Assistant.mount($('#chatDrawer'));
  const drawer = $('#drawer');
  const fab = $('.fab');
  const openAI = () => {
    drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setTimeout(() => chat.focus(), 350);
  };
  const closeAI = () => {
    drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };

  /* lightbox */
  const lb = $('#lb');
  let lbSet = [], lbI = 0;
  const showLb = () => { $('img', lb).src = lbSet[lbI]; };
  const stepLb = (d) => { lbI = (lbI + d + lbSet.length) % lbSet.length; showLb(); };
  const openLb = (set, i) => {
    lbSet = set === 'g' ? GALLERY.map((g) => g.img) : reviewImgs;
    lbI = i; showLb(); lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false');
  };
  const closeLb = () => { lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true'); };
  $('.lb__x', lb).onclick = closeLb;
  $('.lb__prev', lb).onclick = () => stepLb(-1);
  $('.lb__next', lb).onclick = () => stepLb(1);
  lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-open-ai],[data-close-ai],[data-ask],[data-lead],[data-plan],[data-lb],[data-scroll]');
    if (!t) return;
    if (t.matches('[data-open-ai]')) openAI();
    else if (t.matches('[data-close-ai]')) closeAI();
    else if (t.dataset.ask) { openAI(); chat.say(`Расскажи про направление ${t.dataset.ask}`); }
    else if (t.dataset.lead) { openAI(); chat.lead(t.dataset.lead); }
    else if (t.dataset.plan) {
      const [name, price] = t.dataset.plan.split('|');
      sendTelegram(`Здравствуйте! Хочу разместить тур во «Вселенной туров».\nТариф: ${name} (${fmt(+price)} ₽).\nСсылка на тур: \nКуда присылать заявки клиентов (Telegram или e-mail): `);
    }
    else if (t.dataset.lb) openLb(t.dataset.lb, +t.dataset.i);
    else if (t.dataset.scroll) $('#reviewsRow').scrollBy({ left: +t.dataset.scroll * 520, behavior: 'smooth' });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeAI(); closeLb(); }
    if (!lb.classList.contains('open')) return;
    if (e.key === 'ArrowRight') stepLb(1);
    if (e.key === 'ArrowLeft') stepLb(-1);
  });

  /* filters */
  $('#tabs').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    $$('#tabs button').forEach((x) => x.classList.toggle('on', x === b));
    const f = b.dataset.f;
    $$('.dir').forEach((el) => {
      const d = DIRECTIONS.find((x) => x.id === el.dataset.id);
      el.hidden = !(f === 'all' || (f === 'catalog' ? d.catalog : d.region.includes(f) || d.types.includes(f)));
    });
  });

  /* header, floating button */
  const burger = $('#burger'), menu = $('#menu');
  burger.onclick = () => burger.setAttribute('aria-expanded', menu.classList.toggle('open'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) { menu.classList.remove('open'); burger.setAttribute('aria-expanded', false); } });
  const onScroll = () => {
    const r = $('#ai').getBoundingClientRect();
    fab.classList.toggle('off', scrollY < 300 || (r.top < innerHeight * 0.7 && r.bottom > innerHeight * 0.3));
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* contact form */
  let via = 'tg';
  $$('#askForm [data-via]').forEach((b) => b.addEventListener('click', () => { via = b.dataset.via; }));
  $('#askForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const text = `Здравствуйте, Валерия! Вопрос с сайта «Вселенная туров».\nИмя: ${f.get('name')}\nСвязь: ${f.get('contact')}\nВопрос: ${f.get('q')}`;
    if (via === 'mail') location.href = `mailto:${CONTACTS.email}?subject=${encodeURIComponent('Вопрос с сайта')}&body=${encodeURIComponent(text)}`;
    else sendTelegram(text);
  });

  /* ================= motion ================= */
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // title: words rise one by one
  const h1 = $('#heroTitle');
  h1.innerHTML = h1.textContent.split(' ').map((w, i) => `<span class="w"><span style="--i:${i}">${esc(w)}</span></span>`).join(' ');

  // counters
  $$('#facts dt').forEach((dt) => {
    const m = dt.textContent.match(/^([\d\s ]+)(\+?)$/); if (!m || still) return;
    const n = +m[1].replace(/\D/g, ''), plus = m[2];
    dt.textContent = '0';
    setTimeout(() => {
      const t0 = performance.now();
      const step = (t) => {
        const k = Math.min(1, (t - t0) / 1600), v = Math.round(n * (1 - (1 - k) ** 3));
        dt.textContent = fmt(v) + (k === 1 ? plus : '');
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, 900);
  });

  // ticker of places
  const places = ['Стамбул', 'Рим', 'Котор', 'Карелия', 'Париж', 'Будапешт', 'Марокко', 'Мурманск', 'Венеция', 'Мостар', 'Калининград', 'Гавана', 'Тбилиси', 'Ирландия'];
  const line = places.map((p) => `<span>${p}</span>`).join('');
  $('#ticker').innerHTML = line + line;

  // hand-drawn underline under the last word of each section title
  $$('main h2').forEach((h) => {
    const words = h.textContent.trim().split(' ');
    const last = words.pop();
    h.innerHTML = `${esc(words.join(' '))} <span class="ul">${esc(last)}<svg viewBox="0 0 200 20" preserveAspectRatio="none"><path d="M3 14 C 40 4, 70 18, 100 10 S 160 4, 197 12"/></svg></span>`;
  });

  // scroll reveal
  const mark = (sel, cls = 'rv', stagger = 0) => $$(sel).forEach((el, i) => { el.classList.add(...cls.split(' ')); if (stagger) el.style.setProperty('--d', i % stagger); });
  mark('.band .head, .ai__text, .about__text, .contact > div, .form');
  mark('.ai .chat');
  mark('.about__pic', 'rv rv-l');
  mark('.dir', 'rv', 3);
  mark('.doubt', 'rv', 2);
  mark('.gallery figure', 'rv', 3);
  mark('.member', 'rv', 3);
  mark('.plan', 'rv', 3);
  mark('.more a', 'rv', 2);
  $$('main h2').forEach((h) => { if (!h.closest('.rv')) h.classList.add('rv'); });
  const seen = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('in'); seen.unobserve(en.target); }
  }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  $$('.rv').forEach((el) => seen.observe(el));
  // re-show cards when a filter reveals hidden ones
  $('#tabs').addEventListener('click', () => $$('.dir').forEach((d) => d.classList.add('in')));

  // postcards follow the mouse (parallax)
  const hero = $('.hero');
  const cards = $$('.pc');
  if (!still && matchMedia('(pointer:fine)').matches) {
    hero.addEventListener('mousemove', (e) => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      cards.forEach((c, i) => {
        const k = [18, 28, 12][i] || 15;
        c.style.setProperty('--mx', `${(-x * k).toFixed(1)}px`);
        c.style.setProperty('--my', `${(-y * k).toFixed(1)}px`);
      });
    });
    hero.addEventListener('mouseleave', () => cards.forEach((c) => { c.style.setProperty('--mx', '0px'); c.style.setProperty('--my', '0px'); }));
  }

  // reviews drift slowly by themselves, pause on hover / touch
  const row = $('#reviewsRow');
  let hold = false, pos = 0;
  ['mouseenter', 'touchstart', 'focusin'].forEach((ev) => row.addEventListener(ev, () => { hold = true; }, { passive: true }));
  ['mouseleave', 'touchend'].forEach((ev) => row.addEventListener(ev, () => { hold = false; pos = row.scrollLeft; }, { passive: true }));
  row.style.scrollSnapType = 'none';
  const drift = () => {
    if (!hold && !still && !lb.classList.contains('open')) {
      pos += 0.45;
      if (pos >= row.scrollWidth - row.clientWidth - 1) pos = 0;
      row.scrollLeft = pos;
    }
    requestAnimationFrame(drift);
  };
  $$('[data-scroll]').forEach((b) => b.addEventListener('click', () => { hold = true; setTimeout(() => { pos = row.scrollLeft; hold = false; }, 700); }));
  requestAnimationFrame(drift);
}
