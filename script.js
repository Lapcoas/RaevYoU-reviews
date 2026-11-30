/* RaevYoU — отзывы: логика сайта */
(function () {
  'use strict';
  var API = window.ReviewsAPI, PREVIEW = !!window.RAEV_PREVIEW;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STAR = 'M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8z';
  var star = function (on) { return '<svg class="star' + (on ? ' on' : '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + STAR + '"/></svg>'; };
  var starsHTML = function (v) { var r = Math.round(v), s = ''; for (var i = 1; i <= 5; i++) s += star(i <= r); return s; };
  var plural = function (n, a, b, c) { var m = n % 10, h = n % 100; if (m === 1 && h !== 11) return a; if (m >= 2 && m <= 4 && (h < 12 || h > 14)) return b; return c; };
  var fmt = function (n) { return Number(n || 0).toLocaleString('ru-RU'); };
  var BADGES = { verified: 'Проверенный', vip: 'VIP', wholesale: 'Опт', first: 'Первый', newbie: 'Новичок', friend: 'Друг', regular: 'Постоянный' };
  var ICON = {
    up: '<svg viewBox="0 0 24 24"><path d="M7 11v9H4v-9zM7 11l4-7c1.5 0 2.5 1 2.2 2.6L12.8 9H19a2 2 0 0 1 2 2.4l-1.3 6.5A2 2 0 0 1 17.8 19H7"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10C19.5 15.4 12 20 12 20z"/></svg>',
    fire: '<svg viewBox="0 0 24 24"><path d="M12 3c.8 3.5 5 5 5 9.5a5 5 0 0 1-10 0c0-2 .9-3.2 2-4.2.3 1.6 1 2.3 1.8 2.4C10.3 8.3 11 5.8 12 3z"/></svg>',
    user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c.6-4 3.8-6 7.5-6s6.9 2 7.5 6"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    cam: '<svg viewBox="0 0 24 24"><path d="M4 8h3l1.6-2.4h6.8L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.6"/></svg>'
  };

  /* ---------- тема ---------- */
  var root = document.documentElement, meta = $('meta[name=theme-color]');
  function setMode(m) { root.dataset.mode = m; try { localStorage.setItem('raev_mode', m); } catch (e) {} if (meta) meta.content = m === 'light' ? '#ffffff' : '#000000'; }
  $('#modeBtn').addEventListener('click', function () { setMode(root.dataset.mode === 'light' ? 'dark' : 'light'); });
  if (root.dataset.mode === 'light' && meta) meta.content = '#ffffff';

  /* ---------- вкладки ---------- */
  var TABS = ['home', 'reviews', 'guarantees', 'how', 'faq'], panels = {};
  TABS.forEach(function (t) { panels[t] = $('#tab-' + t); });
  var links = $$('#dock a'), ind = $('#dockInd'), current = null, timer = null;
  function moveInd() { var a = $('#dock a.active'); if (!a) return; ind.style.width = a.offsetWidth + 'px'; ind.style.transform = 'translateX(' + a.offsetLeft + 'px)'; }
  function show(name) {
    var next = panels[name]; if (!next || next === current) return;
    clearTimeout(timer);
    TABS.forEach(function (t) { var p = panels[t]; if (p !== current && p !== next) { p.hidden = true; p.classList.remove('active', 'leaving'); } });
    var prev = current; current = next;
    links.forEach(function (a) { a.classList.toggle('active', a.dataset.tab === name); }); moveInd();
    document.title = (name === 'home' ? '' : $('#dock a.active').textContent + ' — ') + 'RaevYoU';
    var enter = function () { next.hidden = false; next.classList.remove('leaving'); void next.offsetWidth; next.classList.add('active'); window.scrollTo(0, 0); };
    if (prev) { prev.classList.remove('active'); prev.classList.add('leaving'); timer = setTimeout(function () { prev.hidden = true; prev.classList.remove('leaving'); enter(); }, reduce ? 0 : 200); } else enter();
  }
  function route() { var h = (location.hash || '#home').slice(1); show(TABS.indexOf(h) > -1 ? h : 'home'); }
  window.addEventListener('hashchange', route); window.addEventListener('resize', moveInd);

  /* ---------- счётчики ---------- */
  function countTo(el, to, dec, suf) {
    suf = suf || ''; var from = el._v || 0; el._v = to;
    var out = function (v) { el.textContent = (dec ? v.toFixed(dec).replace('.', ',') : fmt(Math.round(v))) + suf; };
    if (reduce || from === to) return out(to);
    var t0 = performance.now(), dur = 1100;
    (function tick(now) { var p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3); out(from + (to - from) * e); if (p < 1) requestAnimationFrame(tick); })(t0);
  }

  /* ---------- отзывы ---------- */
  var PAGE = 8, state = { all: [], filter: 0, sort: 'new', limit: PAGE, loading: true, error: null }, RX = {};
  var listEl = $('#list'), latestEl = $('#latest'), moreBtn = $('#moreBtn');
  var barsEl = $('#statBars');
  for (var n = 5; n >= 1; n--) { var row = document.createElement('div'); row.className = 'bar-row'; row.innerHTML = '<b>' + n + ' ★</b><div class="bar-track"><div class="bar-fill" data-bar="' + n + '"></div></div><span class="cnt" data-cnt="' + n + '">0</span>'; barsEl.appendChild(row); }

  function calc() {
    var c = [0, 0, 0, 0, 0, 0], sum = 0, ph = 0;
    state.all.forEach(function (r) { if (r.pending) return; c[r.rating]++; sum += r.rating; if (r.photos.length) ph++; });
    var t = c[1] + c[2] + c[3] + c[4] + c[5];
    return { t: t, c: c, ph: ph, avg: t ? sum / t : 0, pos: t ? Math.round((c[4] + c[5]) / t * 100) : 0 };
  }
  function renderStats() {
    var s = calc(), set = function (k, fn) { $$('[data-stat="' + k + '"]').forEach(fn); };
    set('avg', function (el) { s.t ? countTo(el, s.avg, 1) : (el.textContent = '—'); });
    set('avg-mini', function (el) { el.textContent = s.t ? s.avg.toFixed(1).replace('.', ',') : '—'; });
    set('stars', function (el) { el.innerHTML = starsHTML(s.avg); });
    set('count', function (el) { el.textContent = s.t ? s.t + ' ' + plural(s.t, 'отзыв', 'отзыва', 'отзывов') : 'Пока нет отзывов'; });
    set('count-mini', function (el) { el.textContent = s.t + ' ' + plural(s.t, 'отзыв', 'отзыва', 'отзывов'); });
    set('pct', function (el) { s.t ? countTo(el, s.pos, 0, '%') : (el.textContent = '—'); });
    set('five', function (el) { s.t ? countTo(el, s.c[5], 0) : (el.textContent = '—'); });
    set('withphoto', function (el) { s.t ? countTo(el, s.ph, 0) : (el.textContent = '—'); });
    $$('[data-bar]').forEach(function (el) { el.style.width = (s.t ? s.c[+el.dataset.bar] / s.t * 100 : 0) + '%'; });
    $$('[data-cnt]').forEach(function (el) { el.textContent = s.c[+el.dataset.cnt]; });
  }

  function act(kind, key, icon, count, on, label) {
    return '<button class="act' + (on ? ' on' : '') + '" type="button" data-' + kind + '="' + key + '" aria-pressed="' + on + '" aria-label="' + label + '">' + icon + '<span>' + count + '</span></button>';
  }
  function card(r, i) {
    var el = document.createElement('article'); el.className = 'review' + (r.pinned ? ' pin' : ''); el.dataset.id = r.id;
    el.style.animationDelay = Math.min(i, 8) * 60 + 'ms';
    var name = r.anonymous ? 'Аноним' : r.name, d = new Date(r.created_at);
    var date = isNaN(d) ? '' : d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
    var tags = '';
    if (r.pinned) tags += '<span class="tag solid">Закреплён</span>';
    if (r.badge && BADGES[r.badge]) tags += '<span class="tag">' + BADGES[r.badge] + '</span>';
    if (r.pending) tags += '<span class="tag">На модерации</span>';
    var html = '<div class="r-head"><div class="avatar' + (r.anonymous ? ' anon' : '') + '">' + (r.anonymous ? ICON.user : '') + '</div><div class="r-meta"><div class="r-name"></div><div class="r-date">' + date + '</div></div></div>';
    html += '<div class="r-top"><div class="r-stars" aria-label="Оценка ' + r.rating + ' из 5">' + starsHTML(r.rating) + '</div>' + (r.product ? '<span class="r-prod"></span>' : '') + '</div>';
    html += '<p class="r-text' + (r.text ? '' : ' empty') + '"></p>';
    if (r.photos.length) html += '<div class="r-shots n' + r.photos.length + '">' + r.photos.map(function (p, k) { return '<button class="shot" type="button" data-shot="' + k + '" aria-label="Открыть скриншот ' + (k + 1) + '"><img loading="lazy" alt="" src="' + API.photoUrl(p) + '"></button>'; }).join('') + '</div>';
    if (r.reply) html += '<div class="r-reply"><b>Ответ продавца</b><span></span></div>';
    var rx = RX[r.id] || {}, f = rx.fire || { cnt: 0, mine: false }, h = rx.heart || { cnt: 0, mine: false };
    if (!r.pending) html += '<div class="r-foot">' + act('vote', 'v', ICON.up, 'Полезно' + (r.helpful ? ' · ' + r.helpful : ''), r.voted, 'Полезный отзыв') + act('react', 'fire', ICON.fire, f.cnt || '', f.mine, 'Огонь') + act('react', 'heart', ICON.heart, h.cnt || '', h.mine, 'Сердце') + '</div>';
    el.innerHTML = html;
    var av = $('.avatar', el); if (!r.anonymous) av.textContent = (Array.from(name)[0] || '?').toUpperCase();
    $('.r-name', el).innerHTML = '<span></span>' + tags; $('.r-name span', el).textContent = name;
    if (r.product) $('.r-prod', el).textContent = r.product;
    $('.r-text', el).textContent = r.text || 'Оценка без комментария';
    if (r.reply) $('.r-reply span', el).textContent = r.reply;
    return el;
  }
  function sorted() {
    var a = state.all.filter(function (r) { return (!state.filter || r.rating === state.filter) && (state.sort !== 'photo' || r.photos.length); });
    var byDate = function (x, y) { return new Date(y.created_at) - new Date(x.created_at); };
    if (state.sort === 'top') a.sort(function (x, y) { return (y.helpful - x.helpful) || byDate(x, y); });
    else a.sort(function (x, y) { return (y.pinned - x.pinned) || byDate(x, y); });
    return a;
  }
  function stateBox(title, text, btn) {
    var b = document.createElement('div'); b.className = 'state'; b.innerHTML = '<h3></h3><p></p>'; $('h3', b).textContent = title; $('p', b).textContent = text;
    if (btn) { var x = document.createElement('button'); x.className = 'btn btn-white'; x.type = 'button'; x.textContent = btn.t; x.addEventListener('click', btn.f); b.appendChild(x); }
    return b;
  }
  function skeleton(el, k) { el.replaceChildren(); for (var i = 0; i < k; i++) { var s = document.createElement('div'); s.className = 'skel'; el.appendChild(s); } }
  function renderList() {
    moreBtn.hidden = true;
    if (state.loading) { skeleton(listEl, 4); skeleton(latestEl, 3); return; }
    if (state.error) { var b = stateBox('Не удалось загрузить отзывы', (state.error && state.error.message) || 'Проверьте интернет и попробуйте снова.', { t: 'Повторить', f: load }); listEl.replaceChildren(b); latestEl.replaceChildren(stateBox('Отзывы недоступны', 'Попробуйте обновить страницу.')); return; }
    var items = sorted();
    listEl.replaceChildren();
    if (!items.length) listEl.appendChild(stateBox(state.all.length ? 'Нет отзывов с такими параметрами' : 'Пока нет отзывов', state.all.length ? 'Попробуйте другой фильтр.' : 'Станьте первым, кто поделится впечатлением.', state.all.length ? null : { t: 'Написать отзыв', f: openModal }));
    items.slice(0, state.limit).forEach(function (r, i) { listEl.appendChild(card(r, i)); });
    moreBtn.hidden = items.length <= state.limit;
    var lt = state.all.filter(function (r) { return !r.pending; }).sort(function (x, y) { return new Date(y.created_at) - new Date(x.created_at); }).slice(0, 3);
    latestEl.replaceChildren(); if (!lt.length) latestEl.appendChild(stateBox('Пока нет отзывов', 'Станьте первым.', { t: 'Написать отзыв', f: openModal }));
    lt.forEach(function (r, i) { latestEl.appendChild(card(r, i)); });
  }
  function load() {
    state.loading = true; state.error = null; renderList();
    Promise.all([API.list(), API.reactions().catch(function () { return {}; })]).then(function (res) { state.all = res[0]; RX = res[1] || {}; state.loading = false; renderStats(); renderList(); })
      .catch(function (e) { state.error = e; state.all = []; state.loading = false; renderStats(); renderList(); });
  }
  $('#chips').addEventListener('click', function (e) { var b = e.target.closest('.chip'); if (!b) return; $$('#chips .chip').forEach(function (x) { x.classList.toggle('active', x === b); }); state.filter = +b.dataset.f; state.limit = PAGE; renderList(); });
  $('#sorts').addEventListener('click', function (e) { var b = e.target.closest('.chip'); if (!b) return; $$('#sorts .chip').forEach(function (x) { x.classList.toggle('active', x === b); }); state.sort = b.dataset.s; state.limit = PAGE; renderList(); });
  moreBtn.addEventListener('click', function () { state.limit += PAGE; renderList(); });

  /* лайки, реакции, просмотр фото */
  function onCardClick(e) {
    var art = e.target.closest('.review'); if (!art) return; var id = art.dataset.id, r = state.all.filter(function (x) { return x.id === id; })[0]; if (!r) return;
    var v = e.target.closest('[data-vote]'), rc = e.target.closest('[data-react]'), sh = e.target.closest('[data-shot]');
    if (sh) return openLb(r.photos.map(API.photoUrl), +sh.dataset.shot);
    if (v) { API.vote(id).then(function (a) { r.helpful = a.helpful; r.voted = a.voted; refresh(id); }).catch(function () { toast('Не удалось поставить отметку'); }); }
    if (rc) { var em = rc.dataset.react; API.react(id, em).then(function (a) { RX[id] = RX[id] || {}; RX[id][em] = { cnt: a.cnt, mine: a.mine }; refresh(id); }).catch(function () { toast('Не удалось поставить реакцию'); }); }
  }
  function refresh(id) {
    var r = state.all.filter(function (x) { return x.id === id; })[0]; if (!r) return;
    $$('.review[data-id="' + id + '"]').forEach(function (old) { var n = card(r, 0); n.style.animation = 'none'; old.replaceWith(n); });
  }
  listEl.addEventListener('click', onCardClick); latestEl.addEventListener('click', onCardClick);

  /* ---------- lightbox ---------- */
  var lb = $('#lb'), lbImg = $('#lbImg'), lbSet = [], lbI = 0;
  function lbShow() { lbImg.src = lbSet[lbI]; $('#lbC').textContent = (lbI + 1) + ' / ' + lbSet.length; $('#lbP').hidden = $('#lbN').hidden = lbSet.length < 2; }
  function openLb(set, i) { lbSet = set; lbI = i || 0; lb.hidden = false; document.body.classList.add('lock'); lbShow(); }
  function closeLb() { lb.hidden = true; if (!modal.classList.contains('open')) document.body.classList.remove('lock'); }
  $('#lbX').addEventListener('click', closeLb); lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
  $('#lbP').addEventListener('click', function () { lbI = (lbI + lbSet.length - 1) % lbSet.length; lbShow(); });
  $('#lbN').addEventListener('click', function () { lbI = (lbI + 1) % lbSet.length; lbShow(); });

  /* ---------- FAQ ---------- */
  $('#faq').addEventListener('click', function (e) { var q = e.target.closest('.q'); if (!q) return; var qa = q.parentElement, open = !qa.classList.contains('open'); qa.classList.toggle('open', open); q.setAttribute('aria-expanded', String(open)); });

  /* ---------- окно отзыва ---------- */
  var modal = $('#modal'), fName = $('#fName'), fText = $('#fText'), fAnon = $('#fAnon'), fProduct = $('#fProduct'), fHint = $('#fHint'), fError = $('#fError'), fSubmit = $('#fSubmit');
  var rateLabel = $('#rateLabel'), counter = $('#counter'), starsIn = $('#starsIn'), shotsEl = $('#shots'), fFile = $('#fFile');
  var LABELS = ['', 'Ужасно', 'Плохо', 'Нормально', 'Хорошо', 'Отлично'], MAXP = 3;
  var rating = 0, hover = 0, lastFocus = null, sending = false, editing = null, photos = [];

  for (var i = 1; i <= 5; i++) { var b = document.createElement('button'); b.type = 'button'; b.className = 'sbtn'; b.dataset.v = i; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false'); b.setAttribute('aria-label', i + ' ' + plural(i, 'звезда', 'звезды', 'звёзд') + ' — ' + LABELS[i]); b.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + STAR + '"/></svg>'; starsIn.appendChild(b); }
  var sbtns = $$('.sbtn', starsIn);
  function paintStars() { var v = hover || rating; sbtns.forEach(function (b, i) { b.classList.toggle('lit', i < v); b.setAttribute('aria-checked', String(i + 1 === rating)); }); rateLabel.textContent = v ? LABELS[v] : 'Нажмите на звезду'; rateLabel.classList.toggle('set', !!v); }
  function canSubmit() { return rating > 0 && (fAnon.checked || fName.value.trim().length > 0) && !sending; }
  function update() { fSubmit.disabled = !canSubmit(); fHint.style.visibility = canSubmit() ? 'hidden' : 'visible'; counter.textContent = fText.value.length + ' / 500'; }
  starsIn.addEventListener('mouseover', function (e) { var b = e.target.closest('.sbtn'); if (!b) return; hover = +b.dataset.v; paintStars(); });
  starsIn.addEventListener('mouseleave', function () { hover = 0; paintStars(); });
  starsIn.addEventListener('click', function (e) { var b = e.target.closest('.sbtn'); if (!b) return; rating = +b.dataset.v; hover = 0; sbtns.forEach(function (x) { x.classList.remove('pop'); }); void b.offsetWidth; b.classList.add('pop'); paintStars(); update(); });
  starsIn.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); rating = Math.min(5, rating + 1); paintStars(); update(); sbtns[rating - 1].focus(); } if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); rating = Math.max(1, (rating || 2) - 1); paintStars(); update(); sbtns[rating - 1].focus(); } });
  [fName, fText, fProduct].forEach(function (f) { f.addEventListener('input', update); });
  fAnon.addEventListener('change', function () { fName.disabled = fAnon.checked; update(); });

  /* скриншоты */
  function drawShots() {
    shotsEl.replaceChildren();
    photos.forEach(function (p, i) {
      var d = document.createElement('div'); d.className = 'shot-p' + (p.up ? ' up' : ''); d.innerHTML = '<img alt="" src="' + (p.url || API.photoUrl(p.name)) + '"><button type="button" aria-label="Убрать скриншот">' + ICON.x + '</button>';
      $('button', d).addEventListener('click', function () { if (sending) return; if (p.url && p.url.indexOf('blob:') === 0) URL.revokeObjectURL(p.url); photos.splice(i, 1); drawShots(); });
      shotsEl.appendChild(d);
    });
    if (photos.length < MAXP) { var a = document.createElement('button'); a.type = 'button'; a.className = 'shot-add'; a.innerHTML = ICON.cam + '<span>Добавить<br>' + photos.length + ' / ' + MAXP + '</span>'; a.addEventListener('click', function () { fFile.click(); }); shotsEl.appendChild(a); }
  }
  function loadImg(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () { URL.revokeObjectURL(url); res(im); }; im.onerror = function () { URL.revokeObjectURL(url); rej(new Error('Не удалось открыть изображение')); }; im.src = url;
    });
  }
  function compress(file) {
    return loadImg(file).then(function (im) {
      var w = im.naturalWidth, h = im.naturalHeight, m = Math.max(w, h), sc = m > 1600 ? 1600 / m : 1, q = .84;
      var c = document.createElement('canvas');
      return new Promise(function (res, rej) {
        (function attempt() {
          c.width = Math.round(w * sc); c.height = Math.round(h * sc);
          var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
          c.toBlob(function (b) {
            if (!b) return rej(new Error('Не удалось обработать изображение'));
            if (b.size > 900 * 1024 && (q > .5 || sc > .4)) { if (q > .5) q -= .12; else sc *= .8; return attempt(); }
            res(b);
          }, 'image/jpeg', q);
        })();
      });
    });
  }
  fFile.addEventListener('change', function () {
    var files = Array.prototype.slice.call(fFile.files || []).filter(function (f) { return /^image\//.test(f.type); }); fFile.value = '';
    var slots = MAXP - photos.length; if (files.length > slots) toast('Можно добавить не больше ' + MAXP + ' скриншотов');
    files.slice(0, slots).forEach(function (f) {
      compress(f).then(function (b) { if (photos.length >= MAXP) return; photos.push({ blob: b, url: URL.createObjectURL(b), name: null }); drawShots(); })
        .catch(function (e) { toast(e.message || 'Не удалось добавить фото'); });
    });
  });

  function resetForm() {
    rating = 0; hover = 0; sending = false; editing = null;
    photos.forEach(function (p) { if (p.url && p.url.indexOf('blob:') === 0) URL.revokeObjectURL(p.url); }); photos = [];
    fName.value = fText.value = fProduct.value = ''; fAnon.checked = false; fName.disabled = false;
    fError.hidden = true; fSubmit.textContent = 'Оставить отзыв'; $('#mForm').hidden = false; $('#mDone').hidden = true; $('#mTitle').textContent = 'Ваш отзыв'; $('.m-sub').textContent = 'Расскажите, как прошла сделка';
    drawShots(); paintStars(); update();
  }
  function openModal() {
    lastFocus = document.activeElement; resetForm();
    var mine = API.mine(), own = mine && state.all.filter(function (r) { return r.id === mine.id; })[0];
    if (own) {
      editing = own; fName.value = own.anonymous ? '' : own.name; fAnon.checked = own.anonymous; fName.disabled = own.anonymous; fText.value = own.text; fProduct.value = own.product; rating = own.rating;
      photos = own.photos.map(function (n) { return { name: n, url: null }; });
      fSubmit.textContent = 'Сохранить изменения'; $('#mTitle').textContent = 'Ваш отзыв'; $('.m-sub').textContent = 'Вы уже оставляли отзыв — можно его изменить';
      drawShots(); paintStars(); update();
    }
    modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); document.body.classList.add('lock');
  }
  function closeModal() { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); if (lb.hidden) document.body.classList.remove('lock'); if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-open-review]')) { e.preventDefault(); openModal(); } if (e.target.closest('[data-close]')) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; if (!lb.hidden) closeLb(); else if (modal.classList.contains('open')) closeModal(); });

  fSubmit.addEventListener('click', function () {
    if (!canSubmit()) return;
    fError.hidden = true; sending = true; fSubmit.disabled = true; fSubmit.textContent = 'Сохраняем…';
    var pending = photos.filter(function (p) { return !p.name; }); pending.forEach(function (p) { p.up = true; }); drawShots();
    var chain = Promise.resolve(), k = 0;
    pending.forEach(function (p) { chain = chain.then(function () { fSubmit.textContent = 'Загрузка фото ' + (++k) + ' / ' + pending.length + '…'; return API.upload(p.blob).then(function (n) { p.name = n; p.up = false; }); }); });
    chain.then(function () {
      var payload = { name: fName.value.trim(), anonymous: fAnon.checked, rating: rating, text: fText.value.trim(), product: fProduct.value.trim(), photos: photos.map(function (p) { return p.name; }) };
      var was = !!editing;
      return (was ? API.update(Object.assign({ id: editing.id }, payload)) : API.create(payload)).then(function () {
        $('#mForm').hidden = true; $('#mDone').hidden = false; $('#mDone h2').textContent = was ? 'Изменения сохранены' : 'Спасибо за отзыв!'; $('#mDone p').textContent = was ? 'Ваш отзыв обновлён.' : 'Ваш отзыв опубликован.';
        load(); setTimeout(function () { closeModal(); toast(was ? 'Изменения сохранены' : 'Отзыв опубликован'); }, 1500);
      });
    }).catch(function (e) {
      var msg = (e && e.message) || 'Не удалось сохранить отзыв'; if (/rate limit/i.test(msg)) msg = 'Слишком много отзывов с вашего адреса. Попробуйте позже.';
      fError.textContent = msg; fError.hidden = false; photos.forEach(function (p) { p.up = false; }); drawShots();
      fSubmit.textContent = editing ? 'Сохранить изменения' : 'Оставить отзыв';
    }).then(function () { sending = false; update(); });
  });

  /* ---------- уведомление ---------- */
  var toastT; function toast(m) { var t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, 2600); }

  /* ---------- просмотры ---------- */
  function loadViews() {
    API.stats().then(function (s) {
      if (!s) return; var set = function (k, v) { $$('[data-view="' + k + '"]').forEach(function (el) { countTo(el, +v || 0, 0); }); };
      set('views', s.views); set('visitors', s.visitors); set('today', s.today); $('#views').hidden = false;
      $$('[data-view="views-mini"]').forEach(function (el) { el.textContent = fmt(s.views) + ' ' + plural(+s.views, 'заход', 'захода', 'заходов'); });
    }).catch(function () {});
  }

  /* ---------- запуск ---------- */
  $('#year').textContent = new Date().getFullYear();
  if (PREVIEW) { var pb = document.createElement('div'); pb.className = 'preview-badge'; pb.textContent = 'Демо-данные'; document.body.appendChild(pb); }
  resetForm(); route(); load();
  API.track().then(function () { setTimeout(loadViews, 600); }).catch(loadViews);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveInd); window.addEventListener('load', moveInd);
})();
