(() => {
  const { STATS, DIRECTIONS, PAINS, GALLERY, REVIEWS, TEAM, ADS, CONTACTS } = window.DATA;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = (n) => n.toLocaleString('ru-RU');

  /* ---------- helpers shared with the assistant ---------- */
  let toastT;
  function toast(t) {
    const el = $('#toast');
    el.textContent = t; el.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('is-on'), 3200);
  }
  async function copy(text, msg) {
    try { await navigator.clipboard.writeText(text); }
    catch (e) {
      const ta = Object.assign(document.createElement('textarea'), { value: text });
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    if (msg) toast(msg);
  }
  async function sendTelegram(text) {
    await copy(text);
    toast('Текст заявки скопирован — вставь его в сообщение в Telegram');
    setTimeout(() => window.open(CONTACTS.telegram, '_blank', 'noopener'), 600);
  }
  window.App = { toast, copy, sendTelegram };

  /* ---------- render ---------- */
  $('#stats').innerHTML = STATS.map((s) => `<div class="stat rv"><b data-n="${s.n}" data-plain="${s.plain ? 1 : ''}" data-plus="${s.plus ? 1 : ''}">0</b><span>${esc(s.label)}</span></div>`).join('');

  const art = (d) => d.img
    ? `<div class="dir__img"><img src="${d.img}" alt="${esc(d.name)}" loading="lazy"></div>`
    : `<div class="dir__art art-${d.art}"><span>${esc(d.name)}</span></div>`;
  $('#dirs').innerHTML = DIRECTIONS.map((d, i) => `
    <article class="dir rv ${i < 2 ? 'is-wide' : ''}" data-id="${d.id}">
      ${art(d)}
      <span class="dir__badge ${d.catalog ? '' : 'dir__badge--past'}">${d.catalog ? 'Сейчас в каталоге' : 'Мы уже там были'}</span>
      <h3>${esc(d.name)}</h3>
      <p>${esc(d.lead)}</p>
      <div class="dir__tags">${d.tags.map((t) => `<i>${esc(t)}</i>`).join('')}</div>
      <div class="dir__act">
        <button class="btn btn--white" data-lead="${d.id}">Узнать даты</button>
        <button class="btn btn--ghost" data-ask="${esc(d.name)}">Спросить ИИ</button>
      </div>
    </article>`).join('');

  $('#heroChips').insertAdjacentHTML('beforeend', [
    ['🌊 На море', 'хочу на море'], ['🏛 Европа', 'хочу в Европу на экскурсии'], ['🌲 По России', 'по России, природа'], ['🌴 Экзотика', 'хочу экзотику'], ['💸 Недорого', 'хочу недорого, на выходные'],
  ].map(([l, q]) => `<button data-ask-text="${esc(q)}">${l}</button>`).join(''));

  $('#pains').innerHTML = PAINS.map((p, i) => `<div class="pain rv"><span class="pain__n">0${i + 1}</span><h3>${esc(p.q)}</h3><p>${esc(p.a)}</p></div>`).join('');

  $('#galleryGrid').innerHTML = GALLERY.map((g, i) => `<figure class="rv" data-lb="g" data-i="${i}"><img src="${g.img}" alt="${esc(g.cap)}" loading="lazy"><figcaption>${esc(g.cap)}</figcaption></figure>`).join('');

  const reviewImgs = Array.from({ length: REVIEWS }, (_, i) => `assets/img/reviews/r${String(i + 1).padStart(2, '0')}.webp`);
  $('#reviewsRow').innerHTML = reviewImgs.map((src, i) => `<div class="review" data-lb="r" data-i="${i}"><img src="${src}" alt="Отзыв путешественника ${i + 1}" loading="lazy"></div>`).join('');

  $('#teamGrid').innerHTML = TEAM.map((m) => `<div class="member rv"><img src="${m.img}" alt="${esc(m.name)}" loading="lazy"><div>
    <small>${esc(m.role)}</small><h3>${esc(m.name)}</h3><p>${esc(m.text)}</p>
    ${m.link ? `<a href="${m.link}" target="_blank" rel="noopener">Обо мне →</a>` : ''}</div></div>`).join('');

  $('#plans').innerHTML = ADS.map((a) => `<div class="plan rv ${a.hot ? 'is-hot' : ''}">
    ${a.hot ? '<span class="plan__hot">Популярно</span>' : ''}
    <h3>${esc(a.name)}</h3><b>${fmt(a.price)} <small>₽</small></b><p>${esc(a.note)}</p>
    <button class="btn" data-plan="${esc(a.name)}|${a.price}">Оставить заявку</button></div>`).join('');

  $('#year').textContent = new Date().getFullYear();

  /* ---------- assistant: inline + drawer ---------- */
  const inline = window.Assistant.mount($('#chatInline'));
  const drawerChat = window.Assistant.mount($('#chatDrawer'));
  const drawer = $('#drawer');
  const fab = $('.fab');
  function openAI() {
    drawer.classList.add('is-open'); drawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setTimeout(() => drawerChat.focus(), 350);
  }
  function closeAI() {
    drawer.classList.remove('is-open'); drawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-open-ai],[data-close-ai],[data-ask],[data-ask-text],[data-lead],[data-plan],[data-lb],[data-scroll]');
    if (!t) return;
    if (t.matches('[data-open-ai]')) openAI();
    else if (t.matches('[data-close-ai]')) closeAI();
    else if (t.dataset.askText) { openAI(); drawerChat.say(t.dataset.askText); }
    else if (t.dataset.ask) { openAI(); drawerChat.say(`Расскажи про направление ${t.dataset.ask}`); }
    else if (t.dataset.lead) { openAI(); drawerChat.lead(t.dataset.lead); }
    else if (t.dataset.plan) {
      const [name, price] = t.dataset.plan.split('|');
      const text = `Здравствуйте! Хочу разместить тур во «Вселенной туров».\nТариф: ${name} (${fmt(+price)} ₽).\nСсылка на тур: \nКуда присылать заявки клиентов (Telegram / e-mail): `;
      sendTelegram(text);
    }
    else if (t.dataset.lb) openLb(t.dataset.lb, +t.dataset.i);
    else if (t.dataset.scroll) $('#reviewsRow').scrollBy({ left: +t.dataset.scroll * 540, behavior: 'smooth' });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeAI(); closeLb(); }
    if (lb.classList.contains('is-open') && e.key === 'ArrowRight') stepLb(1);
    if (lb.classList.contains('is-open') && e.key === 'ArrowLeft') stepLb(-1);
  });

  /* ---------- filters ---------- */
  $('#filters').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    $$('#filters button').forEach((x) => x.classList.toggle('is-on', x === b));
    const f = b.dataset.f;
    $$('.dir').forEach((el) => {
      const d = DIRECTIONS.find((x) => x.id === el.dataset.id);
      const ok = f === 'all' || (f === 'catalog' ? d.catalog : d.region.includes(f) || d.types.includes(f));
      el.classList.toggle('is-hidden', !ok);
      el.classList.remove('is-wide');
    });
    if (f === 'all') $$('.dir').slice(0, 2).forEach((el) => el.classList.add('is-wide'));
  });

  /* ---------- lightbox ---------- */
  const lb = $('#lb');
  let lbSet = [], lbI = 0;
  function openLb(set, i) {
    lbSet = set === 'g' ? GALLERY.map((g) => g.img) : reviewImgs;
    lbI = i; showLb(); lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false');
  }
  function showLb() { $('img', lb).src = lbSet[lbI]; }
  function stepLb(d) { lbI = (lbI + d + lbSet.length) % lbSet.length; showLb(); }
  function closeLb() { lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true'); }
  $('.lb__x', lb).onclick = closeLb;
  $('.lb__prev', lb).onclick = () => stepLb(-1);
  $('.lb__next', lb).onclick = () => stepLb(1);
  lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });

  /* ---------- nav ---------- */
  const nav = $('#nav'), burger = $('#burger'), links = $('#navLinks');
  const onScroll = () => {
    nav.classList.toggle('is-solid', scrollY > 40);
    const ai = $('#ai').getBoundingClientRect();
    fab.classList.toggle('is-hidden', ai.top < innerHeight * 0.6 && ai.bottom > innerHeight * 0.4);
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  burger.onclick = () => {
    const open = links.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', open);
    nav.classList.add('is-solid');
  };
  links.addEventListener('click', (e) => { if (e.target.closest('a')) { links.classList.remove('is-open'); burger.setAttribute('aria-expanded', false); } });

  /* ---------- contact form ---------- */
  let via = 'tg';
  $$('#askForm [data-via]').forEach((b) => b.addEventListener('click', () => { via = b.dataset.via; }));
  $('#askForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const text = `Здравствуйте, Валерия! Вопрос с сайта «Вселенная туров».\nИмя: ${f.get('name')}\nСвязь: ${f.get('contact')}\nВопрос: ${f.get('q')}`;
    if (via === 'mail') location.href = `mailto:${CONTACTS.email}?subject=${encodeURIComponent('Вопрос с сайта')}&body=${encodeURIComponent(text)}`;
    else sendTelegram(text);
  });

  /* ---------- reveal + counters ---------- */
  const count = (el) => {
    const n = +el.dataset.n, plain = !!el.dataset.plain, plus = !!el.dataset.plus;
    const t0 = performance.now(), dur = 1400, from = plain ? n - 7 : 0;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur), v = Math.round(from + (n - from) * (1 - Math.pow(1 - k, 3)));
      el.textContent = (plain ? v : fmt(v)) + (plus && k === 1 ? '+' : '');
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (!en.isIntersecting) return;
    en.target.classList.add('is-in');
    const b = en.target.querySelector('[data-n]'); if (b) count(b);
    io.unobserve(en.target);
  }), { threshold: 0.15 });
  $$('.rv').forEach((el) => io.observe(el));
})();
