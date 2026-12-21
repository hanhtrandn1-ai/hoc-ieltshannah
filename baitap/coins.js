/* =====================================================================
   🪙 XU ĐỔI STICKER – IELTS Hannah (coins.js)
   Luật: mỗi lượt chơi game ôn tập đúng hết 10/10 câu (không sai câu nào) = +1 xu.
         Chơi lại vẫn 10/10 thì vẫn được thêm 1 xu. Đủ 100 xu = cô đổi 10 sticker trên lớp.
   Xu lưu trên máy chủ riêng (Apps Script "Xu đổi sticker", file apps-script-xu/Coins.gs)
   để cô xem được xu của từng bé. Mất mạng thì xu chờ trên máy và tự gửi lại sau.

   Gắn vào trang:
   - Học viên: ví xu hiện dưới tên bé ở thanh bên trái (.smf-user), bấm vào xem chi tiết.
   - Game trong iframe (games/*.html): gửi postMessage HANNAH_GAME_DONE {score,total,wrong}.
   - Game viết trong index.html: gọi COINS.award({game,score,total,wrong}).
   - Giáo viên: tab "✏️ Sửa bài tập về nhà" có bảng 🪙 Xu đổi sticker của lớp đang chọn.
   ===================================================================== */
(function () {
  'use strict';

  /* 👉 Dán "URL ứng dụng web" của Apps Script Xu đổi sticker vào đây (…/exec) */
  var COIN_API = 'https://script.google.com/macros/s/AKfycbwxmXE7xV32x2bjqfKBRv3aALSRfVQJf1OBFqow2V8RDrq6I5qBlZvNjrbBHQcb3e01/exec';

  var GOAL = 100, STICKERS = 10, MAX_PER_GAME = 5, MAX_PLAYS_PER_DAY = 5;
  var GAME_NAMES = {
    'hero-vs-zombies': '⚔️ Đại Chiến Từ Vựng', 'kid-explorer': '🗺️ Thám Tử Nhí', 'worm-hunt': '🐛 Giun Săn Mồi',
    'treasure-island': '🏝️ Đảo Kho Báu', 'sky-obby': '🏝️ Đảo Mây', 'mystery-house': '🔍 Nhà Bí Ẩn',
    'kids-detective': '🕵️ Thám Tử Siêu Tốc', 'kids-phonics': '🎤 Đường Đua Phát Âm',
    'smf-bubble': '🫧 Bắn bong bóng', 'smf-match': '🧩 Nối từ', 'smf-bridge': '🌉 Xây cầu'
  };

  var C = window.COINS = { goal: GOAL };

  /* ---------------- tiện ích ---------------- */
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function say(msg) { try { if (window.toast) window.toast(msg); } catch (e) {} }
  function stu() { var S = window.S; return (S && S.student && S.student.id && S.student.id !== 'preview') ? S.student : null; }
  function isTeacherPage() { return !!(window.BOOT && window.BOOT.teacher); }
  function call(fn, args) {
    if (!COIN_API) return Promise.reject(new Error('OFFLINE'));
    return fetch(COIN_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: fn, args: args || [] }) })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (j.error) throw new Error(j.error); return j.result; });
  }
  C.call = call;
  C.configured = function () { return !!COIN_API; };

  /* ---------------- ví trên máy (bản sao + hàng chờ gửi) ---------------- */
  function key(sid) { return 'hn_coin_v1_' + sid; }
  function load(sid) {
    var o = null; try { o = JSON.parse(localStorage.getItem(key(sid)) || 'null'); } catch (e) {}
    o = o || {}; o.w = o.w || { earned: 0, redeemed: 0, balance: 0 }; o.q = o.q || []; return o;
  }
  function save(sid, o) { try { localStorage.setItem(key(sid), JSON.stringify(o)); } catch (e) {} }
  C.balance = function () { var s = stu(); if (!s) return 0; var o = load(s.id); return (o.w.balance || 0) + o.q.length; };
  C.state = function () { var s = stu(); return s ? load(s.id) : null; };

  var flushing = false;
  function flush() {
    var s = stu(); if (!s || flushing || !COIN_API) return;
    var o = load(s.id); if (!o.q.length) return;
    flushing = true;
    var run = o.q[0];
    call('api_coinAdd', [s.id, run]).then(function (w) {
      var o2 = load(s.id); o2.q = o2.q.filter(function (r) { return r.runId !== run.runId; }); o2.w = w; o2.at = Date.now(); save(s.id, o2);
      flushing = false; renderWallets(); flush();
    }).catch(function (e) {
      flushing = false;
      var m = String((e && e.message) || e);
      if (/^XU:/.test(m)) {       // máy chủ từ chối hẳn lượt này → bỏ khỏi hàng chờ
        var o3 = load(s.id); o3.q = o3.q.filter(function (r) { return r.runId !== run.runId; }); save(s.id, o3);
        renderWallets(); say(m.replace(/^XU:\s*/, '')); flush();
      }                           // lỗi mạng: giữ lại, lần sau gửi tiếp
    });
  }
  var lastSid = null, lastPull = 0;
  function pull(force) {
    var s = stu(); if (!s || !COIN_API) return;
    if (!force && s.id === lastSid && Date.now() - lastPull < 60000) return;
    lastSid = s.id; lastPull = Date.now();
    call('api_coinGet', [s.id]).then(function (w) {
      var o = load(s.id); o.w = w; o.at = Date.now(); save(s.id, o); renderWallets(); flush();
    }).catch(function () {});
  }
  C.refresh = function () { pull(true); };

  /* ---------------- nhận xu sau một lượt chơi ---------------- */
  // run = {game, score, total, wrong, players}
  C.award = function (run) {
    run = run || {};
    var s = stu(); if (!s || isTeacherPage()) return false;
    var score = Number(run.score), total = Number(run.total), wrong = Number(run.wrong);
    if (!(total >= 10)) return false;                      // game chưa đủ 10 câu thì không tính
    if (Number(run.players || 1) !== 1) return false;      // chế độ 2 người không tính xu
    if (!(score >= total && wrong === 0)) {
      setTimeout(function () { say('Đúng hết 10/10 câu, không sai câu nào là được 🪙 1 xu đó! Chơi lại nhé 💪'); }, 1400);
      return false;
    }
    var o = load(s.id);
    var aid = (window.W && window.W.a && window.W.a.id) ? String(window.W.a.id) : 'hub';
    var gk = String(run.game || '') + '|' + aid;
    o.gc = o.gc || {};
    var used = Number(o.gc[gk] || 0);
    if (used >= MAX_PER_GAME) {
      setTimeout(function () { say('Con đã tích đủ tối đa ' + MAX_PER_GAME + '/' + MAX_PER_GAME + ' xu ở trò này rồi! Chơi trò khác hoặc bài khác để tích thêm xu nhé 🌟'); }, 900);
      return false;
    }
    o.gc[gk] = used + 1;
    var r = { game: String(run.game || ''), score: score, total: total, wrong: 0, players: 1,
      gameCount: o.gc[gk],
      runId: s.id + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8),
      name: s.name || '', cls: s.group || s.note || '', at: new Date().toISOString() };
    o.q.push(r); save(s.id, o);
    showReward(r);
    renderWallets();
    flush();
    return true;
  };

  /* ---------------- giới hạn tối đa 5 lượt chơi/trò/ngày (bảo vệ mắt học viên) ---------------- */
  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function playStoreKey(sid) { return 'hn_gplay_v1_' + sid + '_' + todayKey(); }
  function loadPlays(sid) {
    try { return JSON.parse(localStorage.getItem(playStoreKey(sid)) || '{}') || {}; } catch (e) { return {}; }
  }
  function savePlays(sid, map) {
    try { localStorage.setItem(playStoreKey(sid), JSON.stringify(map)); } catch (e) {}
  }
  function normGameId(g) {
    return String(g || '').replace(/^.*\/games\//, '').replace(/\.html.*$/, '').toLowerCase().trim();
  }
  C.MAX_PLAYS = MAX_PLAYS_PER_DAY;
  C.playCount = function (gameId) {
    var s = stu(); if (!s || isTeacherPage()) return 0;
    return Number(loadPlays(s.id)[normGameId(gameId)] || 0);
  };
  C.playsLeft = function (gameId) {
    return Math.max(0, MAX_PLAYS_PER_DAY - C.playCount(gameId));
  };
  C.canPlay = function (gameId) {
    var s = stu(); if (!s || isTeacherPage()) return true;
    return C.playCount(gameId) < MAX_PLAYS_PER_DAY;
  };
  C.usePlay = function (gameId) {
    var s = stu(); if (!s || isTeacherPage()) return 0;
    var k = normGameId(gameId); if (!k) return 0;
    var map = loadPlays(s.id);
    map[k] = Number(map[k] || 0) + 1;
    savePlays(s.id, map);
    return map[k];
  };
  C.playBadgeHtml = function (gameId) {
    if (isTeacherPage() || !stu()) return '';
    var used = C.playCount(gameId), left = Math.max(0, MAX_PLAYS_PER_DAY - used);
    if (left <= 0) {
      return '<span class="chip" style="margin-top:6px;background:#fef3c7;color:#b45309;border:1px solid #fcd34d">👀 Đã đủ ' + MAX_PLAYS_PER_DAY + '/' + MAX_PLAYS_PER_DAY + ' lượt hôm nay</span>';
    }
    return '<span class="chip" style="margin-top:6px;background:#e0f2fe;color:#0369a1">🎮 Còn ' + left + '/' + MAX_PLAYS_PER_DAY + ' lượt hôm nay</span>';
  };
  C.showLimitModal = function (gameLabel) {
    addCss();
    var ov = document.createElement('div'); ov.className = 'coin-ov';
    ov.innerHTML = '<div class="coin-card">' +
      '<div style="font-size:64px;line-height:1">👀✨</div>' +
      '<h2 style="color:#0369a1;font-size:22px">Bảo vệ đôi mắt của con!</h2>' +
      '<p>Con đã chơi đủ tối đa <b>' + MAX_PLAYS_PER_DAY + '/' + MAX_PLAYS_PER_DAY + ' lượt</b> trò <b>' + E(gameLabel || 'này') + '</b> trong hôm nay rồi.</p>' +
      '<p style="font-size:14px;color:#475569">Hãy nghỉ mắt một chút cho mắt thật khỏe, hoặc chuyển sang làm bài tập / trò chơi khác nhé! Ngày mai con lại chơi tiếp nha 🌟</p>' +
      '<button type="button" id="glim-ok">Dạ con hiểu rồi! 👍</button></div>';
    document.body.appendChild(ov);
    ov.querySelector('#glim-ok').onclick = function () { ov.remove(); };
    ov.onclick = function (e) { if (e.target === ov) ov.remove(); };
  };

  // Game trong iframe báo kết quả
  window.addEventListener('message', function (ev) {
    var d = ev && ev.data;
    if (!d || d.type !== 'HANNAH_GAME_DONE') return;
    if (ev.origin && ev.origin !== location.origin && ev.origin !== 'null') return;
    if (d.wrong === undefined) return;                     // bản game cũ chưa đếm câu sai → không tính
    C.award({ game: d.game, score: d.score, total: d.total, wrong: d.wrong, players: d.players });
  });

  /* ---------------- giao diện ---------------- */
  var css = '' +
    '.cw{display:block;width:100%;text-align:left;margin:8px 0 2px;padding:8px 10px;border-radius:14px;border:2px solid #FCD34D;background:linear-gradient(135deg,#FFFBEB,#FEF3C7);cursor:pointer;font:inherit;color:#78350F}' +
    '.cw:hover{border-color:#F59E0B}.cw .t{display:flex;align-items:center;gap:6px;font-size:13px}.cw .t b{font-size:20px;color:#B45309}.cw .ic{font-size:22px;line-height:1}' +
    '.cw .bar{height:8px;border-radius:99px;background:#FDE68A;overflow:hidden;margin:6px 0 4px}.cw .bar i{display:block;height:100%;background:linear-gradient(90deg,#F59E0B,#EAB308);border-radius:99px;transition:width .5s}' +
    '.cw small{display:block;font-size:11.5px;color:#92400E;line-height:1.3}.cw.full{border-color:#22C55E;background:linear-gradient(135deg,#ECFDF5,#FEF9C3)}' +
    '.coin-ov{position:fixed;inset:0;z-index:100000;background:rgba(15,23,42,.62);display:flex;align-items:center;justify-content:center;padding:16px;animation:cofade .25s}' +
    '.coin-card{background:#fff;border-radius:24px;max-width:380px;width:100%;padding:22px 20px 18px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.35);position:relative;overflow:hidden}' +
    '.coin-card h2{margin:6px 0 4px;color:#B45309;font-size:26px}.coin-card p{margin:6px 0;color:#334155}' +
    '.coin-big{font-size:86px;line-height:1;display:inline-block;animation:cospin 1.1s ease-out}' +
    '.coin-card .bar{height:12px;border-radius:99px;background:#FEF3C7;overflow:hidden;margin:10px 4px 6px}.coin-card .bar i{display:block;height:100%;background:linear-gradient(90deg,#F59E0B,#EAB308)}' +
    '.coin-card button{margin-top:12px;border:0;border-radius:14px;padding:12px 26px;font:inherit;font-weight:800;font-size:17px;background:linear-gradient(135deg,#F59E0B,#EF4444);color:#fff;cursor:pointer}' +
    '.coin-card .rain{position:absolute;top:-30px;font-size:22px;animation:corain 1.6s linear forwards;pointer-events:none}' +
    '.coin-card .how{background:#FFFBEB;border-radius:14px;padding:10px 12px;text-align:left;font-size:14px;margin-top:10px}' +
    '@keyframes cospin{0%{transform:scale(.2) rotateY(0)}60%{transform:scale(1.15) rotateY(540deg)}100%{transform:scale(1) rotateY(720deg)}}' +
    '@keyframes corain{to{transform:translateY(460px) rotate(300deg);opacity:.2}}@keyframes cofade{from{opacity:0}}' +
    '.cbox{border:2px solid #FCD34D;background:#FFFDF5}.cbox summary{cursor:pointer;font-weight:800;color:#92400E}' +
    '.cbox table{width:100%;border-collapse:collapse;margin-top:8px;font-size:14px}.cbox th{text-align:left;font-size:12px;color:#92400E;border-bottom:1.5px solid #FDE68A;padding:6px 4px}' +
    '.cbox td{padding:6px 4px;border-bottom:1px solid #FEF3C7;vertical-align:middle}.cbox td.n{font-weight:700}.cbox .xu{font-weight:800;color:#B45309;white-space:nowrap}' +
    '.cbox .mini{height:6px;border-radius:99px;background:#FEF3C7;overflow:hidden;width:90px;display:inline-block;vertical-align:middle;margin-left:6px}.cbox .mini i{display:block;height:100%;background:#F59E0B}' +
    '.cbox tr.full td{background:#F0FDF4}.cbox .undo{background:none;border:0;color:#64748B;font-size:12px;text-decoration:underline;cursor:pointer;padding:2px}';
  function addCss() {
    if (document.getElementById('coin-css')) return;
    var st = document.createElement('style'); st.id = 'coin-css'; st.textContent = css; document.head.appendChild(st);
  }

  function walletNums() {
    var s = stu(); if (!s) return null;
    var o = load(s.id), bal = (o.w.balance || 0) + o.q.length;
    return { bal: bal, pending: o.q.length, redeemed: o.w.redeemed || 0, earned: (o.w.earned || 0) + o.q.length };
  }
  function progText(bal) {
    var inCycle = Math.min(GOAL, bal);
    return bal >= GOAL ? '🎉 Đủ ' + GOAL + ' xu rồi! Đưa cô xem để đổi ' + STICKERS + ' sticker nhé!'
      : 'Còn ' + (GOAL - inCycle) + ' xu nữa đổi ' + STICKERS + ' sticker';
  }
  function walletHtml() {
    var n = walletNums(); if (!n) return '';
    var pct = Math.min(100, Math.round(n.bal / GOAL * 100));
    return '<span class="t"><span class="ic">🪙</span><b>' + n.bal + '</b> xu' + (n.pending ? ' <span title="đang chờ gửi">⏳</span>' : '') + '</span>' +
      '<span class="bar"><i style="width:' + pct + '%"></i></span><small>' + E(progText(n.bal)) + '</small>';
  }
  function renderWallets() {
    if (isTeacherPage()) return;
    var n = walletNums(); if (!n) return;
    var nodes = document.querySelectorAll('.smf-user');
    for (var i = 0; i < nodes.length; i++) {
      var u = nodes[i], b = u.querySelector('.cw');
      if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'cw'; b.onclick = showWallet; u.appendChild(b); }
      var h = walletHtml(); if (b.innerHTML !== h) b.innerHTML = h;
      b.classList.toggle('full', n.bal >= GOAL);
    }
  }
  C.render = renderWallets;

  function overlay(inner, onClose) {
    addCss();
    var ov = document.createElement('div'); ov.className = 'coin-ov';
    ov.innerHTML = '<div class="coin-card">' + inner + '</div>';
    document.body.appendChild(ov);
    var close = function () { if (ov.parentNode) ov.parentNode.removeChild(ov); if (onClose) onClose(); };
    var btn = ov.querySelector('[data-close]'); if (btn) btn.onclick = close;
    ov.onclick = function (e) { if (e.target === ov) close(); };
    return ov;
  }
  function showReward(r) {
    var n = walletNums(); if (!n) return;
    var pct = Math.min(100, Math.round(n.bal / GOAL * 100)), rain = '';
    for (var i = 0; i < 14; i++) rain += '<span class="rain" style="left:' + Math.round(Math.random() * 92) + '%;animation-delay:' + (Math.random() * 0.8).toFixed(2) + 's">🪙</span>';
    setTimeout(function () {
      overlay(rain + '<div class="coin-big">🪙</div><h2>+1 xu!</h2>' +
        '<p>Con đúng hết <b>10/10</b> câu' + (GAME_NAMES[r.game] ? ' ở <b>' + E(GAME_NAMES[r.game]) + '</b>' : '') + '. Giỏi quá! 🎉</p>' +
        (r.gameCount ? '<p class="small" style="color:#0F766E;font-weight:700">Lượt tích xu ở trò này: ' + r.gameCount + '/' + MAX_PER_GAME + ' lần</p>' : '') +
        '<p style="font-size:18px">Ví xu: <b style="color:#B45309">' + n.bal + ' 🪙</b></p>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div><p class="small" style="font-size:14px">' + E(progText(n.bal)) + '</p>' +
        '<button data-close>Tuyệt vời! 🌟</button>');
      try { if (window.playChime) window.playChime(true); } catch (e) {}
    }, 300);
  }
  function showWallet() {
    var n = walletNums(); if (!n) return;
    pull(true);
    var pct = Math.min(100, Math.round(n.bal / GOAL * 100));
    overlay('<div class="coin-big" style="font-size:64px">🪙</div><h2>Ví xu của con: ' + n.bal + ' xu</h2>' +
      '<div class="bar"><i style="width:' + pct + '%"></i></div><p>' + E(progText(n.bal)) + '</p>' +
      (n.redeemed ? '<p class="small">Con đã đổi sticker <b>' + n.redeemed + '</b> lần (' + (n.redeemed * STICKERS) + ' sticker) 🎁</p>' : '') +
      (n.pending ? '<p class="small" style="color:#B45309">⏳ ' + n.pending + ' xu đang chờ gửi lên cho cô (khi có mạng sẽ tự gửi).</p>' : '') +
      '<div class="how"><b>Cách kiếm xu:</b><br>🎮 Chơi đúng trọn vẹn 1 game (đạt <b>10/10</b>, không sai câu nào) = <b>+1 xu</b>.<br>🔁 Mỗi game con được chơi lại tối đa <b>' + MAX_PER_GAME + ' lần</b> (tích tối đa <b>' + MAX_PER_GAME + ' xu/game</b>) để vừa chơi vui vừa thuộc bài thật chắc.<br>🎁 Đủ <b>' + GOAL + ' xu</b> = cô đổi <b>' + STICKERS + ' sticker</b> trên lớp.</div>' +
      '<button data-close>Đóng</button>');
  }
  C.showWallet = showWallet;

  /* ---------------- phía giáo viên: bảng xu trong tab ✏️ ---------------- */
  var TC = { data: null, at: 0, loading: false, err: '' };
  function teacherLoad(force) {
    var T = window.T; if (!T || !T.pin || !COIN_API) return;
    if (TC.loading || (!force && TC.data && Date.now() - TC.at < 60000)) return;
    TC.loading = true; TC.err = '';
    call('t_coinList', [T.pin]).then(function (d) { TC.data = d; TC.at = Date.now(); TC.loading = false; teacherRender(true); })
      .catch(function (e) { TC.loading = false; TC.err = String((e && e.message) || e); teacherRender(true); });
  }
  function classStudents(cls) {
    var T = window.T, out = [];
    ((T && T.data && T.data.students) || []).forEach(function (s) { if (s.note === cls && s.active !== false) out.push(s); });
    return out;
  }
  function teacherBoxHtml(cls) {
    var head = '<summary>🪙 Xu đổi sticker – lớp ' + E(cls) + ' <span class="muted small" style="font-weight:400">(' + GOAL + ' xu = ' + STICKERS + ' sticker)</span></summary>';
    if (!COIN_API) return head + '<p class="muted small">Chưa nối máy chủ xu. Cô Hannah cài Apps Script "Xu đổi sticker" rồi dán link vào file coins.js.</p>';
    if (TC.err) return head + '<p class="err small">Chưa tải được xu: ' + E(TC.err) + ' <button type="button" class="btn sm plain" data-coin-re>Thử lại</button></p>';
    if (!TC.data) return head + '<p class="muted small">Đang tải xu của lớp…</p>';
    var W = TC.data.wallets || {}, list = classStudents(cls).map(function (s) {
      var w = W[s.id] || { earned: 0, redeemed: 0, balance: 0 };
      return { s: s, w: w };
    });
    list.sort(function (a, b) { return (b.w.balance - a.w.balance) || String(a.s.name).localeCompare(String(b.s.name), 'vi'); });
    if (!list.length) return head + '<p class="muted small">Lớp chưa có học viên.</p>';
    var full = list.filter(function (x) { return x.w.balance >= GOAL; }).length;
    return head + (full ? '<p class="small" style="margin:6px 0 0">🎁 <b>' + full + '</b> bé đã đủ ' + GOAL + ' xu, cô đổi sticker rồi bấm <b>Đã đổi sticker</b> nhé.</p>' : '') +
      '<table><thead><tr><th>Học viên</th><th>🪙 Xu</th><th>Đã đổi</th><th></th></tr></thead><tbody>' +
      list.map(function (x) {
        var pct = Math.min(100, Math.round(x.w.balance / GOAL * 100));
        return '<tr class="' + (x.w.balance >= GOAL ? 'full' : '') + '"><td class="n">' + E(x.s.name) + '</td>' +
          '<td class="xu">' + x.w.balance + '<span class="mini"><i style="width:' + pct + '%"></i></span></td>' +
          '<td>' + (x.w.redeemed ? x.w.redeemed + ' lần' : '–') + (x.w.redeemed ? ' <button type="button" class="undo" data-coin-undo="' + E(x.s.id) + '">hoàn tác</button>' : '') + '</td>' +
          '<td style="text-align:right">' + (x.w.balance >= GOAL ? '<button type="button" class="btn sm" data-coin-red="' + E(x.s.id) + '">🎁 Đã đổi sticker</button>' : '<span class="muted small">còn ' + (GOAL - x.w.balance) + '</span>') + '</td></tr>';
      }).join('') + '</tbody></table>' +
      '<p class="muted small" style="margin:8px 0 0">Bé chơi game ôn tập đúng hết 10/10 câu = +1 xu (chơi lại vẫn được). Bấm "Đã đổi sticker" trừ ' + GOAL + ' xu. <button type="button" class="undo" data-coin-re>↻ Tải lại</button></p>';
  }
  function teacherRedeem(sid, undo) {
    var T = window.T, st = null;
    ((T && T.data && T.data.students) || []).forEach(function (s) { if (s.id === sid) st = s; });
    var nm = st ? st.name : sid;
    var ok = window.confirm(undo ? 'Hoàn tác lần đổi sticker gần nhất của ' + nm + ' (cộng lại ' + GOAL + ' xu)?' : 'Đã đổi ' + STICKERS + ' sticker cho ' + nm + '?\nTrừ ' + GOAL + ' xu trong ví của bé.');
    if (!ok) return;
    call('t_coinRedeem', [T.pin, sid, !!undo, nm, st ? st.note : '']).then(function (w) {
      if (TC.data) { TC.data.wallets = TC.data.wallets || {}; TC.data.wallets[sid] = w; }
      say(undo ? 'Đã hoàn tác cho ' + nm : '🎁 Đã trừ ' + GOAL + ' xu của ' + nm);
      teacherRender(true);
    }).catch(function (e) { say(String((e && e.message) || e)); });
  }
  function teacherRender(force) {
    var T = window.T; if (!T || !T.pin || T.tab !== 'students') return;
    var tb = document.getElementById('tb'); if (!tb) return;
    var cls = T.stCls; if (!cls) return;
    var box = document.getElementById('coinBox');
    if (box && box.getAttribute('data-cls') === cls && !force) return;
    if (!box) {
      box = document.createElement('details'); box.id = 'coinBox'; box.className = 'card cbox';
      if (TC.open !== false) box.open = true;
      box.addEventListener('toggle', function () { TC.open = box.open; });
      var anchor = tb.querySelector('.hm-wrap') || document.getElementById('stcls');
      if (anchor && anchor.parentNode === tb) tb.insertBefore(box, anchor.nextSibling);
      else { var h = tb.querySelector('h2'); if (h && h.parentNode === tb) tb.insertBefore(box, h.nextSibling); else tb.insertBefore(box, tb.firstChild); }
    }
    box.setAttribute('data-cls', cls);
    var wasOpen = box.open;
    box.innerHTML = teacherBoxHtml(cls);
    box.open = wasOpen;
    var q = function (sel) { return box.querySelectorAll(sel); }, i;
    var re = q('[data-coin-re]'); for (i = 0; i < re.length; i++) re[i].onclick = function (e) { e.preventDefault(); teacherLoad(true); TC.data = null; teacherRender(true); };
    var rd = q('[data-coin-red]'); for (i = 0; i < rd.length; i++) rd[i].onclick = function () { teacherRedeem(this.getAttribute('data-coin-red'), false); };
    var ud = q('[data-coin-undo]'); for (i = 0; i < ud.length; i++) ud[i].onclick = function () { teacherRedeem(this.getAttribute('data-coin-undo'), true); };
    teacherLoad(false);
  }

  /* ---------------- theo dõi trang để gắn ví / bảng xu ---------------- */
  var tick = null;
  function check() {
    tick = null;
    if (isTeacherPage()) { teacherRender(false); return; }
    var s = stu(); if (!s) return;
    if (document.querySelector('.smf-user')) { addCss(); renderWallets(); pull(false); }
  }
  function schedule() { if (!tick) tick = setTimeout(check, 250); }
  function boot() {
    addCss();
    try { new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true }); } catch (e) { setInterval(check, 1500); }
    window.addEventListener('online', function () { flush(); });
    setInterval(function () { flush(); }, 60000);
    schedule();
  }
  if (document.body) boot(); else document.addEventListener('DOMContentLoaded', boot);
})();
