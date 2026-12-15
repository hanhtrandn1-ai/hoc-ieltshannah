(function(){
  'use strict';

  var CG_DATA = null;
  var CG_LOADING = null;
  var CG = {
    lv: 'superkids',
    m: 1,
    s: 1,
    mode: 'today',
    customWords: null,
    teams: [
      { name: 'Đội Đỏ', color: '#EF4444', score: 0 },
      { name: 'Đội Xanh', color: '#3B82F6', score: 0 },
      { name: 'Đội Vàng', color: '#F59E0B', score: 0 },
      { name: 'Đội Tím', color: '#8B5CF6', score: 0 }
    ],
    activeTeam: 0
  };

  var LEVELS = [
    { key: 'superkids', name: 'Super Kids', icon: '🦸', color: '#E2467F' },
    { key: 'happykids', name: 'Happy Kids', icon: '🧸', color: '#F0604D' },
    { key: 'starters',  name: 'Starters',   icon: '🌱', color: '#E79A16' },
    { key: 'movers',    name: 'Movers',     icon: '🚀', color: '#2F80ED' },
    { key: 'flyers',    name: 'Flyers',     icon: '🦅', color: '#7B61FF' },
    { key: 'xaynen',    name: 'Xây Nền',    icon: '🧱', color: '#10B981' }
  ];

  var GAMES = [
    { id: 'flashdash',  file: './games/flash-dash.html',          name: 'FLASH DASH! (Cars)',           tag: 'Game 1 · Radiator Springs', icon: '🏎️', bg: 'linear-gradient(135deg,#FF512F,#F09819)', desc: 'Sa mạc Radiator Springs, đèn giao thông, 4 quỹ đạo bay, Slow/Normal/Fast/Turbo, Slow-Mo, chia đội & Podium!' },
    { id: 'sketch',     file: './games/rapunzel-sketchbook.html', name: "Rapunzel's Sketchbook",        tag: 'Game 2 · Tangled Lanterns', icon: '🎨', bg: 'linear-gradient(135deg,#8E2DE2,#4A00E0)', desc: 'Bầu trời đèn lồng Tangled, công chúa cầm cọ vẽ từng nét vector phát sáng, 12 nhạc cụ & tự thêm từ!' },
    { id: 'flashlight', file: './games/minion-flashlight.html',   name: 'Minion Flashlight',            tag: 'Game 3 · Hidden Picture',   icon: '🔦', bg: 'linear-gradient(135deg,#141E30,#243B55)', desc: 'Đèn pin Minion soi phòng tối, chỉnh kích thước tia sáng S/M/L, Zoom, Random Spot, 10 Ocean Animals & tự thêm từ!' },
    { id: 'wallblast',  file: './games/minion-wall-blast.html',   name: 'Minion Wall Blast',            tag: 'Game 4 · Fart Blaster',     icon: '🧱', bg: 'linear-gradient(135deg,#CB356B,#BD3F32)', desc: 'Tường gạch GRU LAB, chế độ Fart Blaster & Butt Mode, đục lỗ răng cưa S/M/L, khói xanh & âm thanh vui nhộn!' },
    { id: 'puzzle',     file: './games/sticker-puzzle.html',      name: 'Sticker Puzzle',               tag: 'Game 5 · Jigsaw Pastel',    icon: '🧩', bg: 'linear-gradient(135deg,#11998E,#38EF7D)', desc: 'Sổ tay giấy caro washi-tape, mảnh ghép jigsaw khóa khớp 8/12/16 miếng tự bóc mỗi 1.5s, 6 phòng trong nhà!' },
    { id: 'kidexplorer',file: './games/kid-explorer.html',        name: 'Kid Explorer (4 Bối cảnh)',    tag: 'Game 6 · Bé 4–7 tuổi',      icon: '🗺️', bg: 'linear-gradient(135deg,#0EA5E9,#2563EB)', desc: '4 bối cảnh Biển/Nông trại/Vườn cây/Phố xá, 1–2 người chơi, loa đọc + nhạc nền tự giảm âm lượng & Power-ups!' },
    { id: 'herozombies',file: './games/hero-vs-zombies.html',     name: 'Hero vs. Cute Zombies',        tag: 'Game 7 · Đại Chiến Từ Vựng', icon: '⚔️', bg: 'linear-gradient(135deg,#F97316,#DC2626)', desc: '4 làn phòng thủ, 4 dũng sĩ, Zombie kéo cuộn giấy từ vựng & Hỏi-Đáp mẫu câu, 1–2 người chơi!' },
    { id: 'wormhunt',   file: './games/worm-hunt.html',           name: 'Vocabulary Worm Hunt',         tag: 'Game 8 · Giun Săn Mồi',     icon: '🐛', bg: 'linear-gradient(135deg,#10B981,#059669)', desc: '6 skin Giun dễ thương, 4 bối cảnh, tự chia 10/20 lượt ăn đạt 10 điểm, bảng xếp hạng Top 10!' },
    { id: 'robloxvf',   file: './games/roblox-viewfinder.html',   name: 'Roblox Viewfinder Hunt 3D',    tag: 'Game 9 · 3D Scavenger',     icon: '📷', bg: 'linear-gradient(135deg,#2563EB,#7C3AED)', desc: '6 nhân vật Roblox, khám phá nhà & vườn 3D, ngắm chụp đúng mục tiêu, mất 3 tim reset từ đầu!' },
    { id: 'speakingdiary', file: './games/speaking-diary.html',   name: 'Speaking Diary (Free Talk)',   tag: 'Game 10 · QA & Phản xạ',    icon: '📖', bg: 'linear-gradient(135deg,#1E3A8A,#2563EB)', desc: 'Sổ tay lò xo Polaroid luyện nói 4 câu QA mỗi tháng (Kids/YLE) & 60 ngày Phản xạ (Xây Nền)!' }
  ];

  var AC = null;
  function sfx(type) {
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === 'suspended') AC.resume();
      var now = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
      o.connect(g); g.connect(AC.destination);
      o.type = 'triangle';
      o.frequency.setValueAtTime(type === 'win' ? 660 : 520, now);
      o.frequency.exponentialRampToValueAtTime(type === 'win' ? 1046 : 880, now + 0.14);
      g.gain.setValueAtTime(0.16, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      o.start(now); o.stop(now + 0.16);
    } catch (e) {}
  }

  function say(txt, rate) {
    if (!txt) return;
    if (typeof window.speak === 'function') { try { window.speak(txt, rate || 0.95); return; } catch (e) {} }
    try {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(txt);
        u.lang = 'en-US'; u.rate = rate || 0.95;
        window.speechSynthesis.speak(u);
      }
    } catch (e) {}
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function injectStyles() {
    if (document.getElementById('cg-style')) return;
    var st = document.createElement('style');
    st.id = 'cg-style';
    st.textContent = [
      '#cg-root{font-family:inherit}',
      '.cg-hero{background:linear-gradient(135deg,#FFF8EC,#F0F7FF);border:1px solid #E5E7EB;border-radius:18px;padding:16px 18px;margin-bottom:14px}',
      '.cg-pills{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}',
      '.cg-pill{border:1px solid #D1D5DB;background:#fff;border-radius:999px;padding:6px 12px;font-size:13px;font-weight:600;cursor:pointer;transition:.15s}',
      '.cg-pill.on{background:#1F2937;color:#fff;border-color:#1F2937}',
      '.cg-mode{display:inline-flex;background:#EEF2FF;border-radius:12px;padding:4px;gap:4px}',
      '.cg-mode button{border:0;background:transparent;padding:7px 14px;border-radius:9px;font-weight:700;font-size:13px;cursor:pointer;color:#4B5563;transition:.15s}',
      '.cg-mode button.on{background:#4F46E5;color:#fff;box-shadow:0 2px 6px rgba(79,70,229,.3)}',
      '.cg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(265px,1fr));gap:14px;margin-top:12px}',
      '.cg-card{background:#fff;border:1px solid #E5E7EB;border-radius:18px;overflow:hidden;box-shadow:0 4px 14px rgba(0,0,0,.06);display:flex;flex-direction:column;transition:transform .16s,box-shadow .16s}',
      '.cg-card:hover{transform:translateY(-3px);box-shadow:0 12px 26px rgba(0,0,0,.11)}',
      '.cg-card-top{padding:18px 16px;color:#fff;display:flex;align-items:center;gap:12px}',
      '.cg-card-ic{font-size:36px;line-height:1;filter:drop-shadow(0 3px 6px rgba(0,0,0,.22))}',
      '.cg-card-bd{padding:14px 16px;flex:1;display:flex;flex-direction:column;justify-content:space-between;gap:10px}',
      '.cg-play-row{display:flex;gap:8px}',
      '.cg-play{flex:1;border:0;border-radius:12px;padding:10px 12px;font-weight:800;font-size:13.5px;background:#E11D48;color:#fff;cursor:pointer;transition:.15s}',
      '.cg-play:hover{background:#BE123C}',
      '.cg-play.alt{background:#0F172A}',
      '.cg-words-bar{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}',
      '.cg-wchip{background:#fff;border:1px solid #E5E7EB;border-radius:10px;padding:4px 9px;font-size:12.5px;font-weight:600;display:inline-flex;align-items:center;gap:4px;cursor:pointer}',
      '.cg-wchip:hover{background:#FEF3C7;border-color:#F59E0B}',
      '.cg-ov{position:fixed;inset:0;z-index:9999;background:#0F172A;color:#fff;display:flex;flex-direction:column;overflow:hidden}',
      '.cg-topbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:8px 14px;background:rgba(15,23,42,.95);border-bottom:1px solid rgba(255,255,255,.12)}',
      '.cg-btn{border:0;border-radius:10px;padding:8px 14px;font-weight:700;font-size:13px;cursor:pointer;background:#3B82F6;color:#fff}',
      '.cg-btn.warn{background:#EF4444} .cg-btn.ok{background:#10B981} .cg-btn.sun{background:#F59E0B;color:#111}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function loadData() {
    if (CG_DATA) return Promise.resolve(CG_DATA);
    if (CG_LOADING) return CG_LOADING;
    CG_LOADING = fetch('./games_data.json?v=4')
      .then(function(r) { if (!r.ok) throw new Error('Không tải được games_data.json'); return r.json(); })
      .then(function(d) { CG_DATA = d; return d; });
    return CG_LOADING;
  }

  function getMonths(lv) { return (CG_DATA && CG_DATA[lv]) ? CG_DATA[lv] : []; }
  function getSessionObj(lv, m, s) {
    var ms = getMonths(lv);
    var mObj = ms.find(function(x) { return +x.m === +m; }) || ms[0];
    if (!mObj) return { topic: '', words: [], qa: [] };
    return (mObj.s && mObj.s[String(s)]) || { topic: '', words: [], qa: [] };
  }

  function buildWordList(lv, m, s, mode) {
    if (CG.customWords && CG.customWords.length) return CG.customWords;
    var cur = getSessionObj(lv, m, s);
    var base = (cur.words || []).slice();
    if (mode !== 'sr') return base;
    var flat = [];
    getMonths(lv).forEach(function(mObj) {
      for (var ss = 1; ss <= 8; ss++) {
        if (+mObj.m < +m || (+mObj.m === +m && ss <= +s)) {
          flat.push({ m: +mObj.m, s: ss, data: (mObj.s && mObj.s[String(ss)]) || {} });
        }
      }
    });
    var idx = flat.length - 1, offsets = [0, 1, 3, 7, 14], seen = {}, srWords = [];
    offsets.forEach(function(off) {
      var item = flat[idx - off];
      if (!item || !item.data.words) return;
      item.data.words.forEach(function(w) {
        var key = String(w.w || '').toLowerCase();
        if (key && !seen[key]) {
          seen[key] = 1;
          srWords.push({ w: w.w, vi: w.vi || '', e: w.e || '🌟', from: 'B' + item.m + '.' + item.s });
        }
      });
    });
    return srWords.length ? srWords.slice(0, 18) : base;
  }

  function buildCumulativeSR(lv, m, s) {
    if (CG.customWords && CG.customWords.length) return CG.customWords;
    var flat = [];
    getMonths(lv).forEach(function(mObj) {
      for (var ss = 1; ss <= 8; ss++) {
        if (+mObj.m < +m || (+mObj.m === +m && ss <= +s)) {
          flat.push({ m: +mObj.m, s: ss, data: (mObj.s && mObj.s[String(ss)]) || {} });
        }
      }
    });
    if (!flat.length) return [];
    var curIdx = flat.length - 1;
    var byWord = {};
    flat.forEach(function(item, idx) {
      var gap = curIdx - idx;
      (item.data.words || []).forEach(function(w) {
        var key = String(w.w || '').trim().toLowerCase();
        if (!key) return;
        // Keep most recent occurrence (smallest gap)
        byWord[key] = { w: w.w, vi: w.vi || '', e: w.e || '🌟', from: 'B' + item.m + '.' + item.s, gap: gap };
      });
    });
    var pool = Object.keys(byWord).map(function(k) { return byWord[k]; });
    if (pool.length <= 25) {
      // Shuffle lightly while keeping today's words near front
      return pool.sort(function(a, b) {
        return (a.gap === 0 ? -1 : 0) - (b.gap === 0 ? -1 : 0) || (Math.random() - 0.5);
      });
    }
    var intervals = [0, 1, 3, 7, 14, 21, 30];
    pool.forEach(function(item) {
      var minD = 99;
      intervals.forEach(function(iv) {
        var d = Math.abs(item.gap - iv);
        if (d < minD) minD = d;
      });
      var baseScore = item.gap === 0 ? 100 : (minD === 0 ? 75 : Math.max(10, 60 - minD * 6));
      item._score = baseScore + Math.random() * 28;
    });
    pool.sort(function(a, b) { return b._score - a._score; });
    var target = Math.min(30, Math.max(20, Math.round(pool.length * 0.45)));
    if (target > 28) target = 28;
    return pool.slice(0, target).map(function(x) {
      return { w: x.w, vi: x.vi, e: x.e, from: x.from };
    });
  }

  function openGameIframe(gameId, sourceMode) {
    var g = GAMES.find(function(x) { return x.id === gameId; }) || GAMES[0];
    var lvName = (LEVELS.find(function(l) { return l.key === CG.lv; }) || {}).name || CG.lv;
    var todayWords = buildWordList(CG.lv, CG.m, CG.s, 'today');
    var cumulWords = buildCumulativeSR(CG.lv, CG.m, CG.s);
    var todayLabel = lvName + ' · B' + CG.m + '.' + CG.s;
    var cumulLabel = lvName + ' · Từ đầu → B' + CG.m + '.' + CG.s + ' (' + cumulWords.length + ' từ SR)';

    var ov = document.createElement('div');
    ov.className = 'cg-ov';
    ov.innerHTML =
      '<div class="cg-topbar">' +
        '<div style="display:flex;align-items:center;gap:10px">' +
          '<span style="font-size:22px">' + g.icon + '</span>' +
          '<b>' + esc(g.name) + '</b>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button class="cg-btn ok" id="cg-inject">📥 Từ buổi này (' + todayWords.length + ' từ)</button>' +
          '<button class="cg-btn sun" id="cg-cumul">🧠 Từ đầu đến buổi này (' + cumulWords.length + ' từ SR)</button>' +
          '<button class="cg-btn warn" id="cg-close">✕ Đóng Game</button>' +
        '</div>' +
      '</div>' +
      '<iframe id="cg-ifr" src="' + g.file + '?v=5" style="flex:1;width:100%;border:0;background:#0f172a" allow="autoplay; fullscreen"></iframe>';

    document.body.appendChild(ov);
    var ifr = ov.querySelector('#cg-ifr');
    function sendTopic(mode) {
      var list = mode === 'cumul' ? buildCumulativeSR(CG.lv, CG.m, CG.s) : todayWords;
      var lbl = mode === 'cumul' ? (lvName + ' · Từ đầu → B' + CG.m + '.' + CG.s) : todayLabel;
      try {
        ifr.contentWindow.postMessage({ type: 'LOAD_HANNAH_TOPIC', topicName: lbl, words: list, lv: CG.lv, m: CG.m, s: CG.s, mode: mode }, '*');
      } catch (e) {}
    }
    var initMode = sourceMode === 'cumul' ? 'cumul' : 'today';
    ifr.addEventListener('load', function onLd() {
      ifr.removeEventListener('load', onLd);
      setTimeout(function() { sendTopic(initMode); }, 140);
    });
    ov.querySelector('#cg-inject').onclick = function() { sendTopic('today'); };
    ov.querySelector('#cg-cumul').onclick = function() { sendTopic('cumul'); };
    ov.querySelector('#cg-close').onclick = function() { ov.remove(); };
  }

  // Lucky Wheel & Audio Cards (kept for Lesson Plan quick speaker & wheel button)
  function openWheelOverlay() {
    var words = buildWordList(CG.lv, CG.m, CG.s, CG.mode);
    var sess = getSessionObj(CG.lv, CG.m, CG.s);
    var items = words.map(function(w) { return { label: w.w, say: w.w, icon: w.e || '🌟' }; });
    (sess.qa || []).forEach(function(q) {
      var clean = String(q).replace(/\s+/g, ' ').trim();
      if (clean) items.push({ label: clean.split('→')[0].trim(), say: clean.replace('→', ' '), icon: '💬' });
    });
    if (!items.length) items = [{ label: 'hello', say: 'hello', icon: '👋' }];

    var COLORS = ['#F43F5E','#F59E0B','#10B981','#3B82F6','#8B5CF6','#EC4899','#14B8A6','#F97316'];
    var angle = 0, spinning = false, raf = null;

    var ov = document.createElement('div');
    ov.className = 'cg-ov';
    ov.innerHTML =
      '<div class="cg-topbar"><b>🎡 Vòng xoay &amp; Bảng Loa Phát Âm (' + esc(CG.lv) + ' · ' + CG.m + '.' + CG.s + ')</b><button class="cg-btn warn" id="lw-x">✕ Đóng</button></div>' +
      '<div style="flex:1;display:flex;flex-wrap:wrap;gap:22px;align-items:center;justify-content:center;padding:16px;overflow:auto">' +
        '<div style="display:flex;flex-direction:column;align-items:center;gap:12px">' +
          '<div style="position:relative;width:340px;height:340px;max-width:85vw;max-height:85vw">' +
            '<div style="position:absolute;top:-14px;left:50%;transform:translateX(-50%);z-index:5;font-size:30px">🔻</div>' +
            '<canvas id="lw-cv" width="340" height="340" style="width:100%;height:100%;border-radius:50%;border:5px solid #FDE047;background:#fff"></canvas>' +
          '</div>' +
          '<button class="cg-btn sun" id="lw-spin" style="font-size:16px;padding:11px 24px">🎡 QUAY NGAY!</button>' +
          '<div id="lw-res" style="font-weight:800;font-size:18px">Bấm QUAY NGAY để chọn ngẫu nhiên!</div>' +
        '</div>' +
        '<div style="flex:1;min-width:270px;max-width:440px;background:rgba(255,255,255,.08);border-radius:16px;padding:14px;max-height:68vh;overflow:auto">' +
          '<div style="font-weight:800;color:#FDE047;margin-bottom:10px">🔊 Bảng Thẻ Loa Phát Âm</div>' +
          '<div style="display:grid;gap:8px">' +
            items.map(function(it, idx) {
              return '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:#fff;color:#111827;border-radius:12px;padding:8px 12px">' +
                '<span style="font-weight:700;font-size:14px">' + esc(it.icon) + ' ' + esc(it.label) + '</span>' +
                '<button class="cg-btn" data-lwsay="' + idx + '" style="padding:5px 12px">🔊 Loa</button>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(ov);
    var cv = ov.querySelector('#lw-cv'), ctx = cv.getContext('2d'), resEl = ov.querySelector('#lw-res');
    function drawWheel() {
      var n = items.length, arc = (Math.PI * 2) / n, cx = 170, cy = 170, r = 162;
      ctx.clearRect(0, 0, 340, 340);
      for (var i = 0; i < n; i++) {
        var a0 = angle + i * arc, a1 = a0 + arc;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, a0, a1); ctx.closePath();
        ctx.fillStyle = COLORS[i % COLORS.length]; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(a0 + arc / 2);
        ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.font = 'bold 13px sans-serif';
        var txt = (items[i].icon || '') + ' ' + items[i].label;
        if (txt.length > 18) txt = txt.slice(0, 17) + '…';
        ctx.fillText(txt, r - 12, 5); ctx.restore();
      }
    }
    drawWheel();
    ov.querySelectorAll('[data-lwsay]').forEach(function(b) { b.onclick = function() { say(items[+b.dataset.lwsay].say, 0.92); }; });
    ov.querySelector('#lw-x').onclick = function() { if (raf) cancelAnimationFrame(raf); ov.remove(); };
    ov.querySelector('#lw-spin').onclick = function() {
      if (spinning) return;
      spinning = true;
      var startA = angle, extra = (5 + Math.random() * 4) * Math.PI * 2 + Math.random() * Math.PI * 2, dur = 3400, t0 = performance.now();
      function step(now) {
        var p = Math.min(1, (now - t0) / dur);
        angle = startA + extra * (1 - Math.pow(1 - p, 3));
        drawWheel();
        if (p < 1) { raf = requestAnimationFrame(step); }
        else {
          spinning = false;
          var n = items.length, arc = (Math.PI * 2) / n;
          var norm = ((-Math.PI / 2 - angle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
          var win = items[Math.floor(norm / arc) % n];
          resEl.innerHTML = '🎯 Trúng: <span style="color:#FDE047">' + esc(win.icon + ' ' + win.label) + '</span>';
          sfx('win'); say(win.say, 0.92);
        }
      }
      raf = requestAnimationFrame(step);
    };
  }

  function renderMain(host) {
    injectStyles();
    if (!CG_DATA) {
      host.innerHTML = '<div class="loading"><div><div class="spin"></div>Đang tải kho Classroom Games…</div></div>';
      loadData().then(function() { renderMain(host); }).catch(function(e) {
        host.innerHTML = '<div class="card empty">Lỗi: ' + esc(e.message || e) + '</div>';
      });
      return;
    }

    var months = getMonths(CG.lv);
    if (!months.some(function(x) { return +x.m === +CG.m; })) CG.m = (months[0] && months[0].m) || 1;
    var sess = getSessionObj(CG.lv, CG.m, CG.s);
    var words = buildWordList(CG.lv, CG.m, CG.s, CG.mode);

    host.innerHTML = '<div id="cg-root">' +
      '<div class="cg-hero">' +
        '<div class="row between" style="flex-wrap:wrap;gap:10px">' +
          '<div><h2 style="margin:0">🎮 Classroom Games (5 Game Chuẩn Mẫu)</h2><div class="muted small">Chọn chơi theo từ vựng của buổi học hôm nay hoặc ôn tập 20–30 từ từ đầu đến buổi này theo Spaced Repetition!</div></div>' +
          '<div class="cg-mode">' +
            '<button data-cgm="today" class="' + (CG.mode === 'today' ? 'on' : '') + '">⚡ Ôn bài hôm nay</button>' +
            '<button data-cgm="sr" class="' + (CG.mode === 'sr' ? 'on' : '') + '">🧠 Ôn Spaced Repetition</button>' +
          '</div>' +
        '</div>' +
        '<div class="cg-pills">' +
          LEVELS.map(function(l) {
            return '<button class="cg-pill' + (CG.lv === l.key ? ' on' : '') + '" data-cglv="' + l.key + '">' + l.icon + ' ' + esc(l.name) + '</button>';
          }).join('') +
        '</div>' +
        '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:6px">' +
          '<label class="small" style="font-weight:700">Tháng: <select id="cg-mon" style="padding:5px 8px;border-radius:8px;border:1px solid #D1D5DB">' +
            months.map(function(x) { return '<option value="' + x.m + '"' + (+x.m === +CG.m ? ' selected' : '') + '>Tháng ' + x.m + '</option>'; }).join('') +
          '</select></label>' +
          '<label class="small" style="font-weight:700">Buổi: <select id="cg-ses" style="padding:5px 8px;border-radius:8px;border:1px solid #D1D5DB">' +
            [1,2,3,4,5,6,7,8].map(function(n) { return '<option value="' + n + '"' + (n === +CG.s ? ' selected' : '') + '>Buổi ' + CG.m + '.' + n + '</option>'; }).join('') +
          '</select></label>' +
          '<button class="btn sm soft" id="cg-editw">✏️ Sửa/Dán từ nhanh (' + words.length + ' từ)</button>' +
          '<button class="btn sm accent" id="cg-wheel">🎡 Vòng xoay &amp; Loa buổi này</button>' +
          (CG.customWords ? '<button class="btn sm plain" id="cg-clrw">↺ Dùng lại từ của buổi</button>' : '') +
        '</div>' +
        '<div style="margin-top:10px;font-size:13px"><b>Chủ đề buổi:</b> ' + esc(sess.topic || ('Buổi ' + CG.m + '.' + CG.s)) + '</div>' +
        '<div class="cg-words-bar">' +
          words.map(function(w) {
            return '<span class="cg-wchip" data-cgsay="' + esc(w.w) + '" title="Bấm để nghe phát âm">' + ((window.HPICS && HPICS.img(w.w, {size:20, vi:w.vi, e:w.e})) || esc(w.e || '🌟')) + ' ' + esc(w.w) + (w.from ? ' <small style="color:#6366F1">(' + esc(w.from) + ')</small>' : '') + '</span>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div class="cg-grid">' +
        GAMES.map(function(g) {
          return '<div class="cg-card">' +
            '<div class="cg-card-top" style="background:' + g.bg + '">' +
              '<div class="cg-card-ic">' + g.icon + '</div>' +
              '<div><div style="font-size:11px;opacity:.9;font-weight:700;text-transform:uppercase">' + esc(g.tag) + '</div>' +
              '<div style="font-size:16px;font-weight:800">' + esc(g.name) + '</div></div>' +
            '</div>' +
            '<div class="cg-card-bd">' +
              '<div class="muted small">' + esc(g.desc) + '</div>' +
              '<div class="cg-play-row">' +
                '<button class="cg-play" data-cgplay="' + g.id + '" data-les="today">▶ Từ buổi này</button>' +
                '<button class="cg-play alt" data-cgplay="' + g.id + '" data-les="cumul">🧠 Từ đầu đến buổi này</button>' +
              '</div>' +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>' +
    '</div>';

    host.querySelectorAll('[data-cgm]').forEach(function(b) { b.onclick = function() { CG.mode = b.dataset.cgm; CG.customWords = null; renderMain(host); }; });
    host.querySelectorAll('[data-cglv]').forEach(function(b) { b.onclick = function() { CG.lv = b.dataset.cglv; CG.m = 1; CG.s = 1; CG.customWords = null; renderMain(host); }; });
    host.querySelector('#cg-mon').onchange = function() { CG.m = +this.value; CG.customWords = null; renderMain(host); };
    host.querySelector('#cg-ses').onchange = function() { CG.s = +this.value; CG.customWords = null; renderMain(host); };
    host.querySelectorAll('[data-cgsay]').forEach(function(c) { c.onclick = function() { say(c.dataset.cgsay); }; });
    host.querySelectorAll('[data-cgplay]').forEach(function(b) {
      b.onclick = function() { openGameIframe(b.dataset.cgplay, b.dataset.les); };
    });
    host.querySelector('#cg-wheel').onclick = openWheelOverlay;
    host.querySelector('#cg-editw').onclick = function() {
      var cur = words.map(function(w) { return w.w; }).join(', ');
      var raw = window.prompt('Nhập hoặc dán danh sách từ cách nhau bởi dấu phẩy (,):', cur);
      if (raw !== null) {
        var arr = raw.split(/[,;\n]+/).map(function(x){ return x.trim(); }).filter(Boolean).map(function(w){ return { w: w, vi: '', e: (window.HPICS ? HPICS.emoji(w) : '🌟') || '🌟' }; });
        if (arr.length) { CG.customWords = arr; renderMain(host); }
      }
    };
    var clrw = host.querySelector('#cg-clrw');
    if (clrw) clrw.onclick = function() { CG.customWords = null; renderMain(host); };
  }

  window.CLASSROOM_GAMES = {
    renderTab: function(host) { renderMain(host || document.getElementById('tb')); },
    openForSession: function(lv, m, s) {
      CG.lv = lv || 'superkids'; CG.m = +m || 1; CG.s = +s || 1;
      CG.mode = 'today'; CG.customWords = null;
      if (window.T) window.T.tab = 'games';
      if (typeof window.renderTeacher === 'function') window.renderTeacher();
      else renderMain(document.getElementById('tb'));
    },
    openGameForSession: function(lv, m, s, gameId) {
      CG.lv = lv || 'superkids'; CG.m = +m || 1; CG.s = +s || 1;
      CG.mode = 'today'; CG.customWords = null;
      loadData().then(function() {
        injectStyles();
        if (gameId === 'wheel') openWheelOverlay();
        else openGameIframe(gameId || 'flashdash', true);
      });
    }
  };
})();
