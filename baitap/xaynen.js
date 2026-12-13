/* xaynen.js – Lớp XÂY NỀN: bài tập + game theo từng buổi của lesson plan (13/12/2026)
   • Giáo viên: nút "📅 Giao theo buổi" trong tab Bài tập → chọn Tháng/Buổi → bài tự có đủ phần đúng nội dung buổi:
       Giai đoạn 1 (tháng 1–4): 60 ngày nghĩ & phản xạ + Đọc từ & cặp từ luyện phát âm (AI chấm – api_scoreSay của máy chủ)
       Giai đoạn 2 (tháng 5–11): Nghe chép chính tả (LPTD) + 99 cấu trúc + 60 ngày nghĩ & phản xạ
   • Học viên: thẻ "🎮 Game ôn tập" (Giun săn mồi, Nhà Bí Ẩn, Đảo Mây, Xây cầu, Bắn bong bóng) dùng từ + câu của buổi,
       hình minh họa theo bài (xn/pNN.jpg), luật đạt từ 70%: dưới 70% phải làm 1 bài ngắn tập trung vào lỗi sai.
   Dữ liệu: xaynen_plan.json (tạo bằng tools/build_xaynen_plan.js) + xn/pNN.jpg, xn/sprites.json (tools/build_xn_sprites.py). */
(function () {
  'use strict';
  var PASS = 70, PLAN = null, PLANP = null, SPRITE = {}, PIC = {};
  var XN = window.XN = { pass: PASS };

  function loadPlan() {
    if (PLAN) return Promise.resolve(PLAN);
    if (!PLANP) PLANP = fetch('./xaynen_plan.json?v=1').then(function (r) { if (!r.ok) throw new Error('Chưa tải được kế hoạch Xây Nền'); return r.json(); })
      .then(function (j) { PLAN = j; return j; }, function (e) { PLANP = null; throw e; });
    return PLANP;
  }
  XN.load = loadPlan;
  function byId(id) { return PLAN ? PLAN.sessions.filter(function (s) { return s.id === id; })[0] || null : null; }
  function tkey(n) { return (n < 10 ? '0' : '') + n; }
  function topic(n) { return PLAN && PLAN.topics[tkey(n)]; }
  function h(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function shuf(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function say(t) { try { if (typeof speak === 'function') speak(t); } catch (e) {} }
  function tst(m) { try { toast(m); } catch (e) { alert(m); } }
  function topicName(o) { var t = topic(o.tp[0]); return o.kind === 'lesson' && t ? 'Phrases ' + t.n + ': ' + t.title : o.topic; }
  XN.label = function (o) { return 'Buổi ' + o.id + ' · ' + topicName(o) + (o.ph === 1 && o.pron ? ' · Âm ' + o.pron.f : '') + (o.ph === 2 && o.ct && o.ct.length ? ' · CT ' + o.ct.map(function (c) { return c.n; }).join(', ') : '') + (o.lptd ? ' · LPTD Unit ' + o.lptd : ''); };

  /* ---------------- Hình minh họa: cắt từ ảnh lưới xn/pNN.jpg ---------------- */
  function sprite(n) {
    var k = tkey(n);
    if (!SPRITE[k]) SPRITE[k] = new Promise(function (res) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = './xn/p' + k + '.jpg?v=1'; });
    return SPRITE[k];
  }
  function prepPics(tps) {
    return loadPlan().then(function () {
      return Promise.all((tps || []).map(function (n) {
        return sprite(n).then(function (im) {
          var k = tkey(n), sp = PLAN.sprites[k]; if (!im || !sp) return;
          sp.keys.forEach(function (key, i) {
            var id = k + '/' + key; if (PIC[id]) return;
            try {
              var c = document.createElement('canvas'), sz = 200; c.width = sz; c.height = sz;
              c.getContext('2d').drawImage(im, (i % sp.cols) * sp.cell, Math.floor(i / sp.cols) * sp.cell, sp.cell, sp.cell, 0, 0, sz, sz);
              PIC[id] = c.toDataURL('image/jpeg', 0.82);
            } catch (e) {}
          });
        });
      }));
    });
  }
  function picOf(n, key) { return key ? PIC[tkey(n) + '/' + key] || '' : ''; }
  function phrases(o) { // các cụm từ của buổi (kèm hình)
    var out = [];
    (o.tp || []).forEach(function (n) { var t = topic(n); if (!t) return; t.ph.forEach(function (p) { out.push({ en: p.en, vi: p.vi, sent: p.sent, img: picOf(n, p.k), n: n }); }); });
    return out;
  }
  function wordPic(w, size) { // hình cho từ luyện âm: Fluent Emoji 3D (word-pics.js)
    try { return window.HPICS ? HPICS.img(w, { size: size || 56 }) : ''; } catch (e) { return ''; }
  }
  function findPic(text) { // hình cho 1 dòng bài đọc: cụm từ của bài hoặc từ đơn / cặp từ
    var t = String(text || '').toLowerCase().replace(/[.!?]$/, '').trim();
    var hit = null;
    if (PLAN) Object.keys(PLAN.topics).some(function (tk) { return PLAN.topics[tk].ph.some(function (p) { if (p.en.toLowerCase() === t || String(p.sent || '').toLowerCase().replace(/[.!?]$/, '') === t) { hit = PIC[tk + '/' + p.k] || null; return true; } return false; }); });
    if (hit) return '<img src="' + hit + '" alt="" style="width:72px;height:72px;border-radius:12px;object-fit:cover;border:1px solid #eee">';
    var parts = t.split(/\s*,\s*/).filter(Boolean);
    if (parts.length > 2) return '';
    var pics = parts.map(function (w) { return wordPic(w, 52); });
    if (pics.some(function (p) { return !p; })) return '';
    return pics.join('<span style="font-weight:900;color:#9ca3af;margin:0 4px">↔</span>');
  }

  /* ---------------- Dữ liệu game của buổi ---------------- */
  var CONF = { is: ['are', 'am'], are: ['is', 'am'], am: ['is', 'are'], was: ['were', 'is'], were: ['was', 'are'], a: ['an', 'the'], an: ['a', 'the'], the: ['a', 'an'],
    in: ['on', 'at'], on: ['in', 'at'], at: ['in', 'on'], to: ['for', 'at'], for: ['to', 'of'], of: ['for', 'with'], with: ['of', 'for'], my: ['me', 'I'], your: ['you', 'yours'],
    his: ['he', 'him'], her: ['she', 'hers'], do: ['does', 'doing'], does: ['do', 'doing'], will: ['will to', 'wills'], can: ['can to', 'cans'], have: ['has', 'having'], has: ['have', 'having'],
    up: ['down', 'off'], off: ['on', 'up'], into: ['onto', 'out'], out: ['in', 'up'], from: ['to', 'off'],
    should: ['should to', 'shoulds'], must: ['must to', 'musts'], may: ['may to', 'mays'], want: ['wants', 'wanting'], need: ['needs', 'needing'], like: ['likes', 'liking'],
    me: ['my', 'I'], him: ['he', 'his'], them: ['they', 'their'], about: ['of', 'for'], than: ['then', 'that'], used: ['use', 'using'], never: ['ever', 'not'] };
  function words(s) { return String(s || '').replace(/[“”"]/g, '').split(/\s+/).filter(Boolean); }
  function blankQ(en, vi) {
    var ws = words(en), k = -1;
    for (var i = 1; i < ws.length; i++) if (CONF[ws[i].toLowerCase().replace(/[.,!?]/g, '')]) { k = i; break; }
    var w, opts;
    if (k >= 0) { w = ws[k].replace(/[.,!?]/g, ''); opts = [w].concat(CONF[w.toLowerCase()]); }
    else return null;
    var q = ws.map(function (x, i) { return i === k ? x.replace(w, '___') : x; }).join(' ');
    var o = shuf(opts.slice(0, 3));
    return { q: q, say: en, opts: o, a: o.indexOf(w), sub: vi || '' };
  }
  function gameData(o) {
    var ph = phrases(o), list = o.kind === 'lesson' ? ph : shuf(ph).slice(0, 14);
    var wl = list.map(function (p) { return { w: p.en, vi: p.vi, e: p.img ? 'IMG:' + p.img : '' }; });
    if (o.ph === 1 && o.pron && o.kind === 'lesson') o.pron.w.slice(0, 4).forEach(function (w) { if (w.indexOf(' ') < 0) wl.push({ w: w, vi: '', e: '' }); });
    var sents = [];
    list.forEach(function (p) { var ws = words(p.sent); if (ws.length >= 3 && ws.length <= 10) sents.push({ vi: 'Ghép câu: ' + p.vi, words: ws, en: p.sent }); });
    (o.ctEx || []).forEach(function (e) { var ws = words(e.en); if (ws.length >= 3 && ws.length <= 11) sents.push({ vi: e.vi, words: ws, en: e.en }); });
    var gram = [];
    (o.ctEx || []).concat(sents.filter(function (s) { return !(o.ctEx || []).some(function (e) { return e.en === s.en; }); }).map(function (s) { return { en: s.en, vi: s.vi.replace(/^Ghép câu: /, '') }; }))
      .forEach(function (e) { if (gram.length < 8) { var q = blankQ(e.en, e.vi); if (q && q.a >= 0) gram.push(q); } });
    return { words: wl, sentences: sents, grammar: gram, title: XN.label(o) };
  }
  XN.gameData = gameData;

  /* ---------------- Mở game ---------------- */
  var GAMES = [
    { k: 'worm', i: '🐛', t: 'Giun săn mồi', f: './games/worm-hunt.html' },
    { k: 'mystery', i: '🔍', t: 'Nhà Bí Ẩn', f: './games/mystery-house.html' },
    { k: 'sky', i: '☁️', t: 'Đảo Mây', f: './games/sky-obby.html?embed=1' },
    { k: 'bridge', i: '🌉', t: 'Xây cầu' },
    { k: 'bubble', i: '🫧', t: 'Bắt bong bóng' }
  ];
  function overlay(title) {
    var prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    var ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;z-index:45;background:#0f172a;display:flex;flex-direction:column;height:100dvh';
    ov.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 12px;background:#1e293b;color:#fff;flex-shrink:0"><b style="font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + h(title) + '</b><button class="btn sm" style="background:#ef4444;color:#fff;border:0;flex:none">✕ Thoát</button></div><div class="xnbody" style="flex:1;min-height:0;overflow:auto"></div>';
    document.body.appendChild(ov);
    try { if (typeof hgGoWide === 'function') hgGoWide(ov); } catch (e) {}
    var api_ = { el: ov, body: ov.querySelector('.xnbody'), onClose: null, close: function () {
      try { if (typeof hgUnwide === 'function') hgUnwide(ov); } catch (e) {}
      try { speechSynthesis.cancel(); } catch (e) {}
      document.body.style.overflow = prev; if (ov.parentNode) ov.remove(); if (api_.onClose) api_.onClose();
    } };
    ov.querySelector('button').onclick = api_.close;
    return api_;
  }
  function openGame(o, k) {
    var g = GAMES.filter(function (x) { return x.k === k; })[0]; if (!g) return;
    prepPics(o.tp).then(function () {
      var d = gameData(o), ov = overlay(g.i + ' ' + g.t + ' · Buổi ' + o.id);
      if (g.f) {
        ov.body.style.overflow = 'hidden';
        ov.body.innerHTML = '<iframe src="' + g.f + (g.f.indexOf('?') >= 0 ? '&' : '?') + 'v=7" style="width:100%;height:100%;border:0;display:block" allow="autoplay; fullscreen"></iframe>';
        var ifr = ov.body.querySelector('iframe');
        ifr.addEventListener('load', function () {
          try { ifr.contentWindow.postMessage({ type: 'LOAD_HANNAH_TOPIC', topicName: d.title, words: d.words, sentences: d.sentences, grammar: d.grammar, className: (window.S && S.student && S.student.group) || 'Xây Nền', level: 'xaynen' }, '*'); } catch (e) {}
        });
        var onMsg = function (ev) { var m = ev.data || {}; if (m.type === 'HANNAH_GAME_EXIT' && ev.source === ifr.contentWindow) ov.close(); };
        window.addEventListener('message', onMsg); ov.onClose = function () { window.removeEventListener('message', onMsg); };
      } else {
        ov.el.style.background = 'var(--bg,#FFF9F2)';
        ov.body.style.padding = '12px'; ov.body.innerHTML = '<div style="max-width:760px;margin:0 auto" class="xngbox"></div>';
        var box = ov.body.querySelector('.xngbox');
        if (k === 'bubble') mountSmfBubbleGame(d.words.filter(function (w) { return w.vi; }).map(function (w) { return { en: w.w, vi: w.vi, e: w.e }; }), box);
        else mountSmfBridgeGame(d.sentences.map(function (s) { return { vi: s.vi, words: s.words }; }), box);
      }
    });
  }
  XN.openGame = function (id, k) { loadPlan().then(function () { var o = byId(id); if (o) openGame(o, k); }); };

  /* ============================ HỌC VIÊN ============================ */
  function isXNStudent() { try { var st = S.student || {}; return (st.levels || [st.level]).indexOf('xaynen') >= 0; } catch (e) { return false; } }
  function sessOfAsg(a) {
    var m = String(a && a.title || '').match(/\[XN\s*(\d+\.\d+)\]/); if (m) return byId(m[1]);
    var ee = null, u = null, ct = null;
    (a.activities || []).forEach(function (x) { var r = x.items && x.items[0] && +x.items[0].ref; if (!r) return; if (x.type === 'extee') ee = r; if (x.type === 'dict') u = r; if (x.type === 'ext99') ct = r; });
    var L = PLAN.sessions.filter(function (s) { return s.kind === 'lesson'; });
    return (u && L.filter(function (s) { return s.lptd === u; })[0]) || (ct && L.filter(function (s) { return (s.ct || []).some(function (c) { return c.n === ct; }); })[0]) ||
      (ee && L.filter(function (s) { return s.ee.indexOf(ee) >= 0; })[0]) || null;
  }
  function fixKey(i) { return 'xnfix_' + ((S.student && S.student.id) || 'x') + '_' + (W && W.a && W.a.id) + '_' + i; }
  function fixGet(i) { try { return JSON.parse(store(fixKey(i)) || 'null'); } catch (e) { return null; } }
  /* Điểm từng phần + câu sai */
  function partResult(i, res) {
    var act = W.a.activities[i], ans = W.answers[i], r = res && res.results ? res.results[i] : null;
    if (act.type === 'say') {
      var sc = [], wrong = [];
      act.items.forEach(function (it, k) {
        var v = r && r.items && r.items[k] && r.items[k].score != null ? r.items[k].score : (ans && ans.scores ? ans.scores[k] : null);
        if (v == null) return; sc.push(v); if (v < 0.7) wrong.push(it.target[0] || it.ask);
      });
      if (!sc.length) return null;
      return { pct: Math.round(sc.reduce(function (a, b) { return a + b; }, 0) / act.items.length * 100), wrong: wrong, kind: 'say', all: act.items.map(function (it) { return it.target[0] || it.ask; }) };
    }
    if (act.type === 'dict') {
      var pct = ans && ans.done ? ans.pct : (r && r.done ? r.pct : (W.prev && W.prev.actScores && W.prev.actScores[i] != null ? Math.round(W.prev.actScores[i] * 10) : null));
      if (pct == null) return null;
      var L = (act.lessons || [])[0], tries = ans && ans.tries || (r && r.tries) || [];
      var ws = L && L.sents ? L.sents.filter(function (s, k) { return tries[k] !== 1; }) : [];
      return { pct: pct, wrong: ws.slice(0, 6), kind: 'dict', all: L && L.sents || [] };
    }
    if (act.type === 'ext99' || act.type === 'extee') {
      var tot = 0, got = 0, any = false;
      (act.items || []).forEach(function (it) { var x = (W.ext || {})[(act.type === 'ext99' ? '99' : 'ee') + '|' + it.ref]; if (x && x.max) { any = true; tot += +x.max; got += +x.score; } else if (x) { any = true; tot += 1; got += 1; } });
      if (!any) return null;
      return { pct: tot ? Math.round(got / tot * 100) : 100, wrong: [], kind: act.type, refs: (act.items || []).map(function (it) { return +it.ref; }) };
    }
    return null;
  }
  function fixHtml(i, pr) {
    if (!pr) return '';
    var f = fixGet(i);
    if (pr.pct >= PASS) return '<div class="xnfix ok">✅ Phần này đạt <b>' + pr.pct + '%</b> (từ ' + PASS + '% là đạt).</div>';
    if (f && f.pct >= PASS) return '<div class="xnfix ok">✅ Phần này ' + pr.pct + '% – con đã làm <b>bài sửa lỗi</b> đạt ' + f.pct + '%. Tốt lắm!</div>';
    return '<div class="xnfix bad">⚠️ Phần này mới đạt <b>' + pr.pct + '%</b> (cần từ ' + PASS + '%). Con làm thêm <b>1 bài ngắn tập trung vào lỗi sai</b> nhé.' + (f ? ' <span class="muted small">Lần trước: ' + f.pct + '%</span>' : '') +
      '<div style="margin-top:8px"><button type="button" class="btn sm accent" data-xnfix="' + i + '">✍️ Làm bài sửa lỗi</button></div></div>';
  }
  var CUR = null, LASTRES = null;
  function refreshFix(res) {
    if (!CUR || !W || !W.a || W.a.id !== CUR.aid) return;
    if (res) LASTRES = res;
    W.a.activities.forEach(function (act, i) {
      var box = document.getElementById('xnfix' + i); if (!box) return;
      var pr = partResult(i, LASTRES), html = fixHtml(i, pr);
      if (box.innerHTML !== html) box.innerHTML = html;
      var b = box.querySelector('[data-xnfix]'); if (b) b.onclick = function () { runFix(i, pr, CUR.o); };
    });
  }
  function gameCard(o) {
    return '<div class="card xngame" style="background:linear-gradient(135deg,#EEF2FF,#FFF7ED);border-color:#C7D2FE"><div class="row between" style="align-items:flex-start"><div><h3 style="margin:0">🎮 Game ôn tập – Buổi ' + h(o.id) + '</h3>' +
      '<div class="muted small" style="margin-top:2px">' + h(topicName(o)) + (o.ph === 1 && o.pron ? ' · Âm ' + h(o.pron.f) : '') + (o.ct && o.ct.length ? ' · CT ' + o.ct.map(function (c) { return c.n; }).join(', ') : '') + '</div></div></div>' +
      '<div class="xng5">' + GAMES.map(function (g) { return '<button type="button" class="xng1" data-xng="' + g.k + '"><span>' + g.i + '</span>' + g.t + '</button>'; }).join('') + '</div>' +
      '<div class="muted small">Chơi đúng hết 10/10 được 🪙 +1 xu. Mỗi phần bài tập cần đạt từ <b>' + PASS + '%</b>; dưới ' + PASS + '% con làm thêm 1 bài ngắn sửa lỗi.</div></div>';
  }
  function decorate() {
    if (!W || !W.a || !isXNStudent()) { CUR = null; return; }
    var a = W.a;
    loadPlan().then(function () {
      if (!W || W.a !== a) return;
      var o = sessOfAsg(a); if (!o) { CUR = null; return; }
      CUR = { aid: a.id, o: o }; LASTRES = null;
      var first = document.getElementById('act0') || document.querySelector('#app .submitbar');
      if (first && !document.querySelector('#app .xngame')) { first.insertAdjacentHTML('beforebegin', gameCard(o)); }
      bindGames(document.querySelector('#app .xngame'), o);
      a.activities.forEach(function (act, i) {
        var card = document.getElementById('act' + i); if (!card || document.getElementById('xnfix' + i)) return;
        if (['say', 'dict', 'ext99', 'extee'].indexOf(act.type) >= 0) card.insertAdjacentHTML('beforeend', '<div id="xnfix' + i + '"></div>');
      });
      prepPics(o.tp).then(function () { if (W && W.a === a) addSayPics(); });
      refreshFix();
    }).catch(function () {});
  }
  function bindGames(el, o) { if (!el) return; Array.prototype.forEach.call(el.querySelectorAll('[data-xng]'), function (b) { b.onclick = function () { openGame(o, b.getAttribute('data-xng')); }; }); }
  function addSayPics() {
    W.a.activities.forEach(function (act, i) {
      if (act.type !== 'say') return;
      act.items.forEach(function (it, k) {
        var box = document.getElementById('say' + i + '_' + k); if (!box || box.querySelector('.xnpic')) return;
        var pic = findPic(it.ask); if (!pic) return;
        box.insertAdjacentHTML('afterbegin', '<div class="xnpic" style="display:flex;align-items:center;justify-content:center;gap:4px;margin:2px 0 8px">' + pic + '</div>');
      });
    });
  }

  /* ---------------- Bài ngắn sửa lỗi (khi dưới 70%) ---------------- */
  function fixItems(pr, o) {
    var out = [];
    if (pr.kind === 'say') (pr.wrong.length ? pr.wrong : pr.all).slice(0, 6).forEach(function (t) { out.push({ k: 'say', t: t }); });
    else if (pr.kind === 'dict') (pr.wrong.length ? pr.wrong : shuf(pr.all).slice(0, 4)).slice(0, 5).forEach(function (s) { out.push({ k: 'dict', t: s.en, vi: s.vi }); });
    else if (pr.kind === 'ext99') {
      var ex = (o.ctEx || []).slice(); if (!ex.length) (o.ct || []).forEach(function (c) { ex.push(c); });
      shuf(ex).slice(0, 6).forEach(function (e) { out.push({ k: 'order', t: e.en, vi: e.vi }); });
    } else if (pr.kind === 'extee') {
      var ph = [];
      (pr.refs || []).forEach(function (d) { Object.keys(PLAN.topics).forEach(function (tk) { var t = PLAN.topics[tk]; if (t.ee === d) t.ph.forEach(function (p) { ph.push({ en: p.en, vi: p.vi, img: picOf(t.n, p.k), n: t.n }); }); }); });
      if (!ph.length) ph = phrases(o);
      shuf(ph).slice(0, 6).forEach(function (p) { out.push({ k: 'pick', t: p.en, vi: p.vi, img: p.img, pool: ph }); });
    }
    return out;
  }
  function runFix(i, pr, o) {
    var refs = pr.refs ? pr.refs.map(function (d) { var tn = null; Object.keys(PLAN.topics).forEach(function (tk) { if (PLAN.topics[tk].ee === d) tn = PLAN.topics[tk].n; }); return tn; }).filter(Boolean) : [];
    prepPics(o.tp.concat(refs)).then(function () {
      var items = fixItems(pr, o);
      if (!items.length) { tst('Chưa có câu nào để luyện lại.'); return; }
      var ov = overlay('✍️ Bài sửa lỗi · ' + ((W.a.activities[i] || {}).title || 'Phần ' + (i + 1)));
      ov.el.style.background = 'var(--bg,#FFF9F2)';
      ov.body.style.padding = '14px';
      var k = 0, sc = [], tries = 0, busy = false;
      function done() {
        var pct = Math.round(sc.reduce(function (a, b) { return a + b; }, 0) / items.length * 100), ok = pct >= PASS;
        var prev = fixGet(i); if (!prev || pct > prev.pct) store(fixKey(i), JSON.stringify({ pct: pct, at: Date.now() }));
        ov.body.innerHTML = '<div class="card" style="max-width:620px;margin:20px auto;text-align:center"><div style="font-size:48px">' + (ok ? '🎉' : '💪') + '</div><h2 style="margin:4px 0">' + pct + '%</h2>' +
          '<p>' + (ok ? 'Đạt rồi! Con đã sửa xong lỗi sai của phần này.' : 'Chưa đủ ' + PASS + '%. Con nghe lại mẫu và làm lại nhé!') + '</p>' +
          '<div class="row" style="justify-content:center">' + (ok ? '' : '<button class="btn" id="xfre">Làm lại</button>') + '<button class="btn plain" id="xfx">Đóng</button></div></div>';
        if (!ok) ov.body.querySelector('#xfre').onclick = function () { k = 0; sc = []; tries = 0; draw(); };
        ov.body.querySelector('#xfx').onclick = ov.close;
        refreshFix();
      }
      function next(credit) { sc[k] = credit; k++; tries = 0; busy = false; setTimeout(function () { k >= items.length ? done() : draw(); }, 650); }
      function head(it) { return '<div class="row between" style="margin-bottom:8px"><b>Câu ' + (k + 1) + '/' + items.length + '</b><span class="muted small">Đạt từ ' + PASS + '%</span></div>'; }
      function draw() {
        var it = items[k], c = '<div class="card" style="max-width:640px;margin:0 auto">' + head(it);
        if (it.k === 'say') {
          var pic = findPic(it.t);
          c += '<p class="muted small" style="margin-top:0">Nghe mẫu 🔊 rồi bấm 🎤 đọc to, rõ. AI chấm phát âm.</p>' + (pic ? '<div style="display:flex;justify-content:center;gap:4px;margin:6px 0">' + pic + '</div>' : '') +
            '<div style="font-size:26px;font-weight:800;text-align:center;margin:10px 0" class="xft">' + h(it.t) + '</div>' +
            '<div class="row" style="justify-content:center"><button type="button" class="spk" style="width:54px;height:54px;font-size:24px" id="xfspk">🔊</button><button class="recbtn" id="xfrec">🎤</button></div><div id="xffb" style="text-align:center;margin-top:10px"></div>';
        } else if (it.k === 'dict') {
          c += '<p class="muted small" style="margin-top:0">Nghe câu 🔊 (bấm nhiều lần được) rồi chép lại.</p><div style="text-align:center"><button type="button" class="spk" style="width:58px;height:58px;font-size:26px" id="xfspk">🔊</button> <button type="button" class="btn sm plain" id="xfslow">🐢 Đọc chậm</button></div>' +
            '<textarea id="xfin" style="min-height:80px;margin-top:10px" placeholder="Gõ câu con nghe được…" autocapitalize="off" spellcheck="false"></textarea><div id="xffb" style="margin-top:8px"></div><div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn" id="xfok">Kiểm tra</button></div>';
        } else if (it.k === 'order') {
          c += '<p class="muted small" style="margin-top:0">Chạm các từ theo đúng thứ tự để dịch câu:</p><div class="qt" style="font-size:18px;font-weight:700">🇻🇳 ' + h(it.vi) + '</div><div class="ordline" id="xfline" style="min-height:44px"></div><div class="bank" id="xfbank" style="position:static"></div><div id="xffb" style="margin-top:8px"></div>';
        } else if (it.k === 'pick') {
          var opts = shuf([it].concat(shuf(it.pool.filter(function (p) { return p.en !== it.t; })).slice(0, 3).map(function (p) { return { t: p.en }; })));
          c += '<p class="muted small" style="margin-top:0">Nhìn hình / nghĩa, chọn cụm từ đúng:</p><div style="text-align:center">' + (it.img ? '<img src="' + it.img + '" alt="" style="width:160px;height:160px;object-fit:cover;border-radius:14px;border:1px solid #eee">' : '') + '<div style="font-weight:700;margin:6px 0">' + h(it.vi) + '</div></div>' +
            '<div style="display:grid;gap:8px;margin-top:8px">' + opts.map(function (x) { return '<button type="button" class="btn soft xfopt" data-t="' + h(x.t) + '" style="text-align:left">' + h(x.t) + '</button>'; }).join('') + '</div><div id="xffb" style="margin-top:8px"></div>';
        }
        ov.body.innerHTML = c + '</div>';
        var fb = ov.body.querySelector('#xffb'), sp = ov.body.querySelector('#xfspk');
        if (sp) sp.onclick = function () { say(it.t); };
        if (it.k === 'say') { setTimeout(function () { say(it.t); }, 300); it.best = 0; it.n = 0; bindRec(ov.body.querySelector('#xfrec'), it, fb, function (cr) { if (!busy) { busy = true; next(cr); } }); }
        if (it.k === 'dict') {
          setTimeout(function () { say(it.t); }, 300);
          ov.body.querySelector('#xfslow').onclick = function () { try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(it.t); u.lang = 'en-US'; u.rate = 0.6; speechSynthesis.speak(u); } catch (e) { say(it.t); } };
          ov.body.querySelector('#xfok').onclick = function () {
            if (busy) return; var g = ov.body.querySelector('#xfin').value; if (!g.trim()) { tst('Con gõ câu nghe được nhé'); return; }
            var r = typeof ncCompare === 'function' ? ncCompare(g, it.t) : { ok: g.trim().toLowerCase() === it.t.toLowerCase(), acc: 0, html: h(g) };
            tries++;
            if (r.ok) { busy = true; fb.innerHTML = '<div class="okmsg">✔ Đúng rồi!</div>'; next(tries === 1 ? 1 : tries === 2 ? 0.7 : 0.4); }
            else if (tries >= 3) { busy = true; fb.innerHTML = '<div>' + r.html + '</div><div class="small">Đáp án: <b>' + h(it.t) + '</b><br><span class="muted">' + h(it.vi || '') + '</span></div><button class="btn sm" id="xfgo" style="margin-top:6px">Câu tiếp →</button>'; ov.body.querySelector('#xfgo').onclick = function () { next(Math.min(0.3, r.acc || 0)); }; busy = false; }
            else fb.innerHTML = '<div>' + r.html + '</div><div class="small err">Chữ đỏ là chỗ sai' + (tries === 2 && it.vi ? '. Gợi ý nghĩa: ' + h(it.vi) : '') + '. Nghe lại và sửa nhé!</div>';
          };
        }
        if (it.k === 'order') {
          var ws = words(it.t), pool = shuf(ws.map(function (w, x) { return { w: w, x: x }; })), pick = [];
          var paint = function () {
            ov.body.querySelector('#xfline').innerHTML = pick.length ? pick.map(function (p) { return '<span class="wchip on">' + h(p.w) + '</span>'; }).join('') : '<span class="muted small">Chạm từ bên dưới…</span>';
            ov.body.querySelector('#xfbank').innerHTML = pool.map(function (p, pi) { var u = pick.indexOf(p) >= 0; return '<button type="button" class="wchip' + (u ? ' used' : '') + '" data-pi="' + pi + '"' + (u ? ' disabled' : '') + '>' + h(p.w) + '</button>'; }).join('');
            Array.prototype.forEach.call(ov.body.querySelectorAll('#xfbank [data-pi]'), function (b) { b.onclick = function () {
              if (busy) return; var p = pool[+b.getAttribute('data-pi')];
              if (p.w === ws[pick.length]) { pick.push(p); try { playChime(true); } catch (e) {} paint(); if (pick.length === ws.length) { busy = true; fb.innerHTML = '<div class="okmsg">✔ ' + h(it.t) + '</div>'; say(it.t); next(tries === 0 ? 1 : tries === 1 ? 0.7 : 0.4); } }
              else { tries++; try { playChime(false); } catch (e) {} fb.innerHTML = '<div class="small err">Chưa đúng thứ tự, thử lại nhé!' + (tries >= 3 ? ' Gợi ý: từ tiếp theo là <b>' + h(ws[pick.length]) + '</b>' : '') + '</div>'; }
            }; });
          };
          paint();
        }
        if (it.k === 'pick') Array.prototype.forEach.call(ov.body.querySelectorAll('.xfopt'), function (b) { b.onclick = function () {
          if (busy) return; var ok = b.getAttribute('data-t') === it.t; say(it.t);
          if (ok) { busy = true; b.style.background = '#DCFCE7'; next(tries === 0 ? 1 : 0.5); }
          else { tries++; b.style.background = '#FEE2E2'; b.disabled = true; if (tries >= 2) { busy = true; fb.innerHTML = '<div class="small">Đáp án: <b>' + h(it.t) + '</b></div>'; next(0); } }
        }; });
      }
      draw();
    });
  }
  function bindRec(btn, it, fb, onDone) {
    var cur = null;
    btn.onclick = function () {
      if (cur) { cur.stop(); return; }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { fb.innerHTML = '<div class="small err">Máy này chưa ghi âm được. Con mở bằng Chrome/Safari nhé.</div>'; return; }
      try { speechSynthesis.cancel(); } catch (e) {}
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (st) {
        var chunks = [], mr = typeof newRecorder === 'function' ? newRecorder(st) : new MediaRecorder(st), t0 = Date.now();
        mr.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
        var stop = function () {
          if (!cur) return; cur = null; btn.classList.remove('on'); btn.textContent = '🎤'; clearInterval(tm);
          mr.onstop = function () {
            st.getTracks().forEach(function (t) { t.stop(); });
            var blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
            fb.innerHTML = '<div class="small">🤖 AI đang chấm, con chờ vài giây…</div>';
            (typeof toWav === 'function' ? toWav(blob) : Promise.resolve(null)).then(function (w) { var b = w || blob; return blobToB64(b).then(function (d) { return { data: d, mime: w ? 'audio/wav' : (blob.type || 'audio/webm').split(';')[0] }; }); })
              .then(function (au) { return api('api_scoreSay', { targets: [it.t], mime: au.mime, data: au.data }); })
              .then(function (r) {
                if (!r) { fb.innerHTML = '<div class="small err">AI chưa nghe rõ. Con nói lại to hơn nhé.</div>'; return; }
                var cr = Math.max(0, Math.min(1, +r.credit || 0));
                fb.innerHTML = '<div>' + (r.marks ? r.marks.map(function (m) { return '<span class="w ' + (typeof markCls === 'function' ? markCls(m) : '') + '">' + h(m.w) + '</span>'; }).join(' ') : '') + '</div><div class="small">' + (typeof starsFor === 'function' ? starsFor(cr) : Math.round(cr * 100) + '%') + ' · AI nghe: “' + h(r.heard || '…') + '”</div>';
                it.best = Math.max(it.best || 0, cr); it.n = (it.n || 0) + 1;
                if (cr >= 0.7) { fb.innerHTML += '<div class="okmsg">Tốt lắm!</div>'; btn.disabled = true; setTimeout(function () { btn.disabled = false; }, 800); nextSay(it); }
                else if (it.n >= 3) { fb.innerHTML += '<button class="btn sm" style="margin-top:6px">Câu tiếp →</button>'; fb.querySelector('button').onclick = function () { nextSay(it); }; }
                else fb.innerHTML += '<div class="small err">Đỏ là sai, cam là gần đúng. Nghe lại 🔊 và nói lần nữa nhé! (lần ' + it.n + '/3)</div>';
              })
              .catch(function (e) { fb.innerHTML = '<div class="small err">Chưa chấm được (' + h((e && e.message) || e) + '). Con thử lại nhé.</div>'; });
          };
          try { mr.stop(); } catch (e) { mr.onstop(); }
        };
        cur = { stop: stop }; btn.classList.add('on'); btn.textContent = '■';
        if (typeof startRecorderSafe === 'function') startRecorderSafe(mr); else mr.start();
        var tm = setInterval(function () { if (Date.now() - t0 > 12000) stop(); }, 400);
        fb.innerHTML = '<div class="small muted">🎙️ Đang ghi âm… nói xong bấm ■</div>';
      }).catch(function () { fb.innerHTML = '<div class="small err">Chưa mở được micro. Con bấm Cho phép (Allow) micro rồi thử lại nhé.</div>'; });
    };
    function nextSay(x) { if (onDone) onDone(x.best || 0); }
  }

  /* ============================ GIÁO VIÊN ============================ */
  function given(id) {
    var out = [];
    try { (T.data.assignments || []).forEach(function (a) { if (a.level === 'xaynen' && String(a.title || '').indexOf('[XN ' + id + ']') >= 0) out = out.concat(a.classes && a.classes.length ? a.classes : ['cả cấp độ']); }); } catch (e) {}
    return out;
  }
  function sayItems(o) {
    var it = [];
    if (!o.pron) return it;
    o.pron.w.forEach(function (w) { it.push(w); });
    o.pron.p.forEach(function (p) { it.push(p[0] + ', ' + p[1]); });
    var ph = phrases(o);
    if (o.pron.sent) shuf(ph).slice(0, o.pron.sent).forEach(function (p) { it.push(p.sent || p.en); });
    else ph.slice(0, o.pron.ph || 0).forEach(function (p) { it.push(p.en); });
    return it.slice(0, 12);
  }
  XN.sayItems = sayItems;
  function buildActs(o, pick) {
    var acts = [], n = 0;
    function P() { n++; return 'Phần ' + n + ' – '; }
    if (o.ph === 2 && pick.dict && o.lptd) acts.push({ type: 'dict', title: P() + 'Nghe & chép chính tả: Bài ' + o.lptd + ' ' + ((window.NC_T || {})[o.lptd] || ''), items: [{ ref: String(o.lptd) }] });
    if (o.ph === 2 && pick.ct.length) acts.push({ type: 'ext99', title: P() + 'Thực hành 99 cấu trúc: CT ' + pick.ct.join(', '), items: pick.ct.map(function (x) { return { ref: String(x) }; }) });
    if (pick.ee.length) acts.push({ type: 'extee', title: P() + '60 ngày nghĩ & phản xạ: Ngày ' + pick.ee.join(', '), items: pick.ee.map(function (x) { return { ref: String(x) }; }) });
    if (o.ph === 1 && pick.say) {
      var its = sayItems(o);
      if (its.length) acts.push({ type: 'say', title: P() + 'Đọc từ & cặp từ luyện phát âm ' + o.pron.f + ' (AI chấm)', raw: its.join('\n'), items: its.map(function (t) { return { ask: t, target: [t] }; }) });
    }
    return acts;
  }
  XN.buildActs = buildActs;
  function planForm() {
    var d = new Date(), z = function (x) { return x < 10 ? '0' + x : x; }, today = d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
    var mon = +(store('xn_plan_mon') || 1), sel = null;
    $('#tb').innerHTML = '<div class="card">Đang tải lesson plan Xây Nền…</div>';
    loadPlan().then(function () { draw(); }).catch(function (e) { $('#tb').innerHTML = '<div class="card">' + h(e.message) + '</div>'; });
    function draw() {
      var ss = PLAN.sessions.filter(function (s) { return s.m === mon; }), cl = classesOf('xaynen');
      var o = sel ? byId(sel) : null;
      var tabs = ''; for (var m = 1; m <= 11; m++) tabs += '<button type="button" class="chip' + (m === mon ? ' brand' : '') + '" data-mon="' + m + '" style="cursor:pointer;border:0">Tháng ' + m + '</button>';
      var grid = ss.map(function (s) { var g = given(s.id);
        return '<label class="xnc' + (g.length ? ' used' : '') + '" style="' + (sel === s.id ? 'outline:2px solid var(--brand);' : '') + '"><input type="radio" name="xnb" value="' + s.id + '"' + (sel === s.id ? ' checked' : '') + '><b>' + s.id + '</b><span>' + h(topicName(s)) + (s.ph === 1 && s.pron ? '<br><i>Âm ' + h(s.pron.f) + '</i>' : '') + (s.ct && s.ct.length ? '<br><i>CT ' + s.ct.map(function (c) { return c.n; }).join(', ') + (s.lptd ? ' · LPTD ' + s.lptd : '') + '</i>' : '') + (g.length ? '<br><small style="color:var(--ok)">✔ đã giao: ' + h(g.join(', ')) + '</small>' : '') + '</span></label>'; }).join('');
      var parts = '';
      if (o) {
        var ph1 = o.ph === 1;
        parts = '<div class="card"><h3 style="margin-top:0">Bài tập Buổi ' + o.id + ' <span class="chip">' + (ph1 ? 'Giai đoạn 1' : 'Giai đoạn 2') + '</span></h3><p class="muted small" style="margin-top:0">' + h(o.title) + '</p>' +
          (ph1 ? '' : (o.lptd ? '<label class="switch"><input type="checkbox" id="xpDict" checked> 🎧 Nghe chép chính tả – Bài ' + o.lptd + ': ' + h((window.NC_T || {})[o.lptd] || '') + '</label>' : '') +
            ((o.ct || []).length ? '<div style="margin-top:8px"><b>🔁 Thực hành 99 cấu trúc</b>' + o.ct.map(function (c) { return '<label class="switch" style="display:flex"><input type="checkbox" class="xpCt" value="' + c.n + '" checked> CT ' + c.n + ': ' + h(c.en) + ' <span class="muted small">(' + h(c.vi) + ')</span></label>'; }).join('') + '</div>' : '')) +
          (o.ee.length ? '<div style="margin-top:8px"><b>🏠 60 ngày nghĩ & phản xạ</b>' + o.ee.map(function (x) { return '<label class="switch" style="display:flex"><input type="checkbox" class="xpEe" value="' + x + '"' + (o.kind === 'lesson' || o.ee.length <= 3 ? ' checked' : '') + '> Ngày ' + x + ': ' + h((window.TEE || {})[x] || '') + '</label>'; }).join('') + '</div>' : '<div class="muted small" style="margin-top:8px">Chủ đề này không có bài trên web 60 ngày.</div>') +
          (ph1 && o.pron ? '<div style="margin-top:8px"><label class="switch"><input type="checkbox" id="xpSay" checked> <b>🗣️ Đọc từ & cặp từ luyện phát âm ' + h(o.pron.f) + '</b> – AI chấm</label><div class="muted small" style="margin:4px 0 0 28px">' + h(o.pron.tip) + '<br>' + sayItems(o).map(h).join(' · ') + '</div></div>' : '') +
          '<p class="small" style="margin:12px 0 0;background:#FFF6E2;padding:8px 10px;border-radius:10px">📌 Luật: mỗi phần đạt từ <b>' + PASS + '%</b>. Dưới ' + PASS + '% học viên phải làm thêm 1 bài ngắn tập trung vào lỗi sai. Học viên có thêm 5 game ôn tập của buổi (Giun săn mồi, Nhà Bí Ẩn, Đảo Mây, Xây cầu, Bắt bong bóng).</p>' +
          '<div class="row" style="margin-top:10px">' + ['worm', 'mystery', 'sky', 'bridge', 'bubble'].map(function (k) { var g = GAMES.filter(function (x) { return x.k === k; })[0]; return '<button type="button" class="btn sm soft" data-try="' + k + '">' + g.i + ' Thử ' + g.t + '</button>'; }).join('') + '</div></div>' +
          '<div class="card"><label class="f">Tên bài</label><input type="text" id="xpT" value="' + h('[XN ' + o.id + '] ' + XN.label(o)) + '">' +
          '<label class="f" style="margin-top:12px">Giao cho lớp</label><div class="clsbox" id="xpCls">' + (cl.length ? cl.map(function (c) { return '<label><input type="checkbox" value="' + h(c) + '"> ' + h(c) + '</label>'; }).join('') : '<span class="muted small">Chưa có lớp Xây Nền nào.</span>') + '</div>' +
          '<label class="f" style="margin-top:12px">Ngày giao <span class="muted small">(bảng điểm xếp vào đúng buổi)</span></label><input type="date" id="xpDate" value="' + today + '"></div>' +
          '<div class="row" style="justify-content:flex-end;margin:14px 0 80px"><button class="btn plain" id="xpCancel">Huỷ</button><button class="btn" id="xpSave">Lưu và giao bài</button></div>';
      }
      $('#tb').innerHTML = '<style>.xng{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:6px;padding:4px;border:1px solid var(--line);border-radius:12px;background:#FFFCF8}' +
        '.xnc{display:flex;gap:6px;align-items:flex-start;padding:6px 8px;border-radius:10px;background:#fff;border:1px solid var(--line);font-size:12.5px;line-height:1.35;cursor:pointer}.xnc b{min-width:28px;color:var(--brand)}.xnc.used{background:#F1F8F4}.xnc input{margin-top:2px}</style>' +
        '<button class="link" id="xpBack">← Danh sách bài tập</button><h2>📅 Giao bài Xây Nền theo buổi</h2>' +
        '<p class="muted small" style="margin-top:0">Chọn tháng → chọn buổi. Bài tự gồm đúng phần của buổi theo lesson plan. Tháng 1–4: Giai đoạn 1 · Tháng 5–11: Giai đoạn 2. Buổi .9 là kiểm tra cuối tháng nên không có ở đây.</p>' +
        '<div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:10px">' + tabs + '</div><div class="card"><div class="xng">' + grid + '</div></div>' + parts;
      $('#xpBack').onclick = function () { tabHomework(); };
      $$('[data-mon]').forEach(function (b) { b.onclick = function () { mon = +b.getAttribute('data-mon'); store('xn_plan_mon', String(mon)); sel = null; draw(); }; });
      $$('input[name=xnb]').forEach(function (r) { r.onchange = function () { sel = r.value; draw(); var c = document.getElementById('xpT'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); }; });
      if (!o) return;
      $$('[data-try]').forEach(function (b) { b.onclick = function () { openGame(o, b.getAttribute('data-try')); }; });
      $('#xpCancel').onclick = function () { tabHomework(); };
      $('#xpSave').onclick = function () {
        var b = this, cls = $$('#xpCls input:checked').map(function (c) { return c.value; }), dt = $('#xpDate').value;
        var pick = { dict: !!($('#xpDict') && $('#xpDict').checked), say: !!($('#xpSay') && $('#xpSay').checked),
          ct: $$('.xpCt:checked').map(function (c) { return +c.value; }), ee: $$('.xpEe:checked').map(function (c) { return +c.value; }) };
        if (!cls.length) { tst('Cô tick lớp nhận bài nhé'); return; }
        if (!dt) { tst('Cô chọn ngày giao nhé'); return; }
        var acts = buildActs(o, pick);
        if (!acts.length) { tst('Cô chọn ít nhất 1 phần nhé'); return; }
        var t = $('#xpT').value.trim(); if (t.indexOf('[XN ' + o.id + ']') < 0) t = '[XN ' + o.id + '] ' + t;
        var desc = 'Buổi ' + o.id + ' – ' + topicName(o) + '. Em làm đủ ' + acts.length + ' phần bên dưới. Mỗi phần cần đạt từ ' + PASS + '%; phần nào dưới ' + PASS + '% em bấm "Làm bài sửa lỗi" để làm thêm 1 bài ngắn tập trung vào lỗi sai.' +
          (pick.say ? ' Phần đọc từ: bấm 🔊 nghe mẫu rồi bấm 🎤 đọc to – AI chấm phát âm.' : '') + (pick.ct.length || pick.ee.length ? ' Phần trên web khác: bấm "Mở bài", làm xong quay lại đây – ô tự tick.' : '') + ' Chơi thêm 5 game ôn tập của buổi ở thẻ 🎮.';
        var a = { id: null, level: 'xaynen', title: t, description: desc, dueDate: '', links: [], activities: acts, published: true, classes: cls, givenDate: dt };
        b.disabled = true; b.textContent = 'Đang lưu…';
        api('t_saveAssignment', T.pin, a).then(function () { tst('Đã giao Buổi ' + o.id + ' cho ' + cls.join(', ')); loadTeacher(); })
          .catch(function (e) { b.disabled = false; b.textContent = 'Lưu và giao bài'; tst(e.message); });
      };
    }
  }
  XN.planForm = planForm;

  /* ---------------- Gắn vào trang (bọc hàm sẵn có, không sửa index.html nhiều) ---------------- */
  var css = document.createElement('style');
  css.textContent = '.xng5{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin:10px 0 8px}.xng1{display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 4px;border-radius:14px;border:1.5px solid #C7D2FE;background:#fff;font-weight:800;font-size:12.5px;cursor:pointer;line-height:1.2;text-align:center}.xng1 span{font-size:28px}.xng1:active{transform:scale(.96)}' +
    '@media(max-width:520px){.xng5{grid-template-columns:repeat(3,1fr)}}.xnfix{margin-top:10px;padding:10px 12px;border-radius:12px;font-size:14px}.xnfix.ok{background:#ECFDF5;border:1px solid #A7F3D0}.xnfix.bad{background:#FFF7ED;border:1px solid #FED7AA}';
  document.head.appendChild(css);
  function wrap(name, after) {
    var f = window[name]; if (typeof f !== 'function' || f._xn) return;
    var g = function () { var r = f.apply(this, arguments); try { after.apply(this, arguments); } catch (e) { if (window.console) console.warn('xaynen', e); } return r; };
    g._xn = true; window[name] = g;
  }
  function hook() {
    wrap('renderWork', function () { decorate(); });
    wrap('updateProgress', function () { if (CUR) refreshFix(); });
    wrap('renderResult', function (res) {
      if (!CUR || !W || !W.a || W.a.id !== CUR.aid) return;
      var card = document.querySelector('#app .card.result'); if (!card) return;
      var html = ''; W.a.activities.forEach(function (act, i) { var pr = partResult(i, res); if (pr) html += '<div style="margin-top:8px;text-align:left"><b>' + h(act.title || ('Phần ' + (i + 1))) + '</b><div id="xnfix' + i + '"></div></div>'; });
      if (html) card.insertAdjacentHTML('afterend', '<div class="card"><h3 style="margin-top:0">📌 Kết quả từng phần (cần từ ' + PASS + '%)</h3>' + html + '</div>' + gameCard(CUR.o));
      bindGames(document.querySelector('#app .xngame'), CUR.o);
      refreshFix(res);
    });
    wrap('tabHomework', function () {
      var nb = document.getElementById('newxn'); if (!nb || document.getElementById('newxnb')) return;
      nb.insertAdjacentHTML('beforebegin', '<button class="btn accent" id="newxnb">📅 Giao theo buổi (Xây Nền)</button>');
      document.getElementById('newxnb').onclick = planForm;
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook); else hook();
  setTimeout(hook, 0);
})();
