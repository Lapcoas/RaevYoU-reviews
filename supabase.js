/* RaevYoU reviews — слой данных (Supabase проект «RaevYou review») */
(function () {
  'use strict';
  var URL_ = 'https://vlkwavhzujcrnrwoejyc.supabase.co';
  var KEY = 'sb_publishable_3xigkNqFMl6GdOTIQ6TXdg_9vuKclzz';
  var PREVIEW = !!window.RAEV_PREVIEW;
  var BUCKET = 'review-photos';

  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} return null; }
  function hex(n) { var a = new Uint8Array(n / 2); (window.crypto || window.msCrypto).getRandomValues(a); return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  var voter = ls('raev_voter'); if (!voter || voter.length < 16) { voter = hex(32); ls('raev_voter', voter); }
  function mineRef() { try { return JSON.parse(ls('raev_mine') || 'null'); } catch (e) { return null; } }

  var sb = null;
  function client() {
    if (sb) return sb;
    if (!window.supabase) throw { code: 'no_sdk', message: 'Не удалось загрузить Supabase SDK' };
    sb = window.supabase.createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    return sb;
  }
  function rpc(name, args) {
    return client().rpc(name, args).then(function (r) { if (r.error) throw r.error; return r.data; });
  }

  function photoUrl(n) { return /^(data:|https?:)/.test(n) ? n : URL_ + '/storage/v1/object/public/' + BUCKET + '/' + n; }
  function map(r) {
    return { id: r.id, name: r.nick, anonymous: !!r.is_anon, rating: r.rating, text: r.body || '', product: r.product || '', photos: r.photos || [],
      badge: r.badge || '', reply: r.seller_reply || '', pinned: !!r.pinned, pending: !!r.pending, helpful: r.helpful || 0, voted: !!r.voted, created_at: r.created_at };
  }

  /* ---------- демо-режим для предпросмотра без сети ---------- */
  var demoPhoto = function (a, b) { return 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="480" height="640"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient></defs><rect width="480" height="640" fill="url(#g)"/><rect x="40" y="60" width="400" height="56" rx="14" fill="#fff" opacity=".1"/><rect x="40" y="140" width="300" height="34" rx="10" fill="#fff" opacity=".08"/><rect x="40" y="200" width="360" height="34" rx="10" fill="#fff" opacity=".08"/></svg>'); };
  var d0 = Date.now(), day = 864e5;
  var DEMO = [
    { id: 'd1', nick: 'Алексей', is_anon: false, rating: 5, body: 'Всё чётко и быстро. Номер пришёл через пару минут, никаких проблем. Рекомендую.', product: 'Номер +56', photos: [demoPhoto('#2a2a2e', '#0b0b0d'), demoPhoto('#3a3a40', '#111')], badge: 'verified', seller_reply: 'Спасибо за доверие!', pinned: true, pending: false, helpful: 14, voted: false, created_at: new Date(d0 - 1 * day).toISOString() },
    { id: 'd2', nick: 'Аноним', is_anon: true, rating: 5, body: 'Верификация TON прошла с первого раза. Объяснили каждый шаг.', product: 'Верификация', photos: [], badge: '', seller_reply: '', pinned: false, pending: false, helpful: 9, voted: false, created_at: new Date(d0 - 3 * day).toISOString() },
    { id: 'd3', nick: 'Марк', is_anon: false, rating: 4, body: 'Сайт сделали по описанию, пара правок и всё готово.', product: 'Сайт на заказ', photos: [demoPhoto('#202024', '#050505')], badge: 'regular', seller_reply: '', pinned: false, pending: false, helpful: 5, voted: false, created_at: new Date(d0 - 6 * day).toISOString() },
    { id: 'd4', nick: 'Дима', is_anon: false, rating: 5, body: 'Купил несколько номеров, всё работает. Продавец на связи.', product: 'Номера', photos: [], badge: 'wholesale', seller_reply: '', pinned: false, pending: false, helpful: 3, voted: false, created_at: new Date(d0 - 9 * day).toISOString() },
    { id: 'd5', nick: 'Ира', is_anon: false, rating: 5, body: '', product: '', photos: [], badge: 'newbie', seller_reply: '', pinned: false, pending: false, helpful: 1, voted: false, created_at: new Date(d0 - 12 * day).toISOString() }
  ];
  var demoReact = { d1: { fire: 6, heart: 4 }, d2: { fire: 2 } }, demoMine = {};
  var demoViews = { views: 1284, visitors: 903, today: 17 };

  var API = {
    voter: voter,
    photoUrl: photoUrl,
    list: function () {
      if (PREVIEW) return Promise.resolve(DEMO.map(map));
      var m = mineRef();
      return rpc('get_reviews_v3', { p_limit: 500, p_voter: voter, p_mine_id: m ? m.id : null, p_mine_token: m ? m.token : null }).then(function (rows) { return rows.map(map); });
    },
    reactions: function () {
      if (PREVIEW) { var o = {}; Object.keys(demoReact).forEach(function (k) { o[k] = {}; Object.keys(demoReact[k]).forEach(function (e) { o[k][e] = { cnt: demoReact[k][e], mine: !!(demoMine[k] && demoMine[k][e]) }; }); }); return Promise.resolve(o); }
      return rpc('get_reactions', { p_voter: voter }).then(function (rows) {
        var o = {}; (rows || []).forEach(function (r) { (o[r.review_id] = o[r.review_id] || {})[r.emoji] = { cnt: r.cnt, mine: r.mine }; }); return o;
      });
    },
    stats: function () { return PREVIEW ? Promise.resolve(demoViews) : rpc('get_site_stats', {}); },
    track: function () {
      try { if (sessionStorage.getItem('raev_tracked')) return Promise.resolve(); sessionStorage.setItem('raev_tracked', '1'); } catch (e) {}
      return PREVIEW ? Promise.resolve() : rpc('track_view', { p_visitor: voter }).catch(function () {});
    },
    vote: function (id) {
      if (PREVIEW) { var r = DEMO.filter(function (x) { return x.id === id; })[0]; r.voted = !r.voted; r.helpful += r.voted ? 1 : -1; return Promise.resolve({ helpful: r.helpful, voted: r.voted }); }
      return rpc('vote_review', { p_id: id, p_voter: voter }).then(function (a) { return a[0] || a; });
    },
    react: function (id, emoji) {
      if (PREVIEW) { demoReact[id] = demoReact[id] || {}; demoMine[id] = demoMine[id] || {}; var on = !demoMine[id][emoji]; demoMine[id][emoji] = on; demoReact[id][emoji] = (demoReact[id][emoji] || 0) + (on ? 1 : -1); return Promise.resolve({ cnt: demoReact[id][emoji], mine: on }); }
      return rpc('react_review', { p_id: id, p_voter: voter, p_emoji: emoji }).then(function (a) { var r = a[0] || a; return { cnt: r.cnt, mine: r.mine }; });
    },
    mine: function () { return mineRef(); },
    upload: function (blob) {
      var name = hex(32) + '.jpg';
      if (PREVIEW) return new Promise(function (res) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.readAsDataURL(blob); });
      return client().storage.from(BUCKET).upload(name, blob, { contentType: 'image/jpeg', upsert: false }).then(function (r) { if (r.error) throw r.error; return name; });
    },
    create: function (p) {
      if (PREVIEW) { var id = 'm' + Date.now(); DEMO.unshift({ id: id, nick: p.anonymous ? 'Аноним' : p.name, is_anon: p.anonymous, rating: p.rating, body: p.text, product: p.product, photos: p.photos, badge: '', seller_reply: '', pinned: false, pending: false, helpful: 0, voted: false, created_at: new Date().toISOString() }); ls('raev_mine', JSON.stringify({ id: id, token: 'demo' })); return Promise.resolve({ id: id }); }
      var token = hex(64);
      return rpc('add_review_v3', { p_nick: p.name, p_rating: p.rating, p_body: p.text, p_token: token, p_anon: p.anonymous, p_product: p.product || null, p_photos: p.photos || [] }).then(function (r) {
        ls('raev_mine', JSON.stringify({ id: r.id, token: token })); return r;
      });
    },
    update: function (p) {
      if (PREVIEW) { var r = DEMO.filter(function (x) { return x.id === p.id; })[0]; if (r) { r.nick = p.anonymous ? 'Аноним' : p.name; r.is_anon = p.anonymous; r.rating = p.rating; r.body = p.text; r.product = p.product; r.photos = p.photos; } return Promise.resolve(true); }
      var m = mineRef(); if (!m) return Promise.reject({ message: 'Отзыв не найден на этом устройстве' });
      return rpc('edit_review_v3', { p_id: m.id, p_token: m.token, p_nick: p.name, p_rating: p.rating, p_body: p.text, p_anon: p.anonymous, p_product: p.product || null, p_photos: p.photos || [] });
    }
  };
  window.ReviewsAPI = API;
})();
