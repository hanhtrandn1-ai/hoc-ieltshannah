(function(){
  'use strict';

  var CG_DATA = null;
  var CG_LOADING = null;
  var CG = {
    lv: 'superkids',
    m: 1,
    s: 1,
    mode: 'today',
    catFilter: 'all',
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
    { id: 'wheel',      cat: 'vocab',   name: 'Vòng xoay & Loa chuẩn',      tag: 'Từ vựng · Q&A · Loa',  icon: '🎡', bg: 'linear-gradient(135deg,#F97316,#EC4899)', desc: 'Vòng xoay may mắn mượt mà (không kẹt) kèm bảng thẻ có Loa phát âm chuẩn!' },
    { id: 'flashdash',  cat: 'vocab',   name: 'Flash Dash! (Hình bay)',     tag: 'Từ vựng · Cars',       icon: '🏎️', bg: 'linear-gradient(135deg,#FF512F,#F09819)', desc: 'Thẻ từ lướt nhanh qua đường đua với 4 tốc độ để cả lớp đọc to & phản xạ!' },
    { id: 'sketch',     cat: 'vocab',   name: 'Sketch & Guess (Vẽ đoán)',   tag: 'Từ vựng · Tangled',    icon: '🎨', bg: 'linear-gradient(135deg,#8E2DE2,#4A00E0)', desc: 'Giáo viên vẽ tay (nhiều màu) hoặc bấm Tự vẽ gợi ý trên sổ tay Tangled.' },
    { id: 'flashlight', cat: 'vocab',   name: 'Minion Flashlight (Đèn pin)',tag: 'Từ vựng · Minions',    icon: '🔦', bg: 'linear-gradient(135deg,#141E30,#243B55)', desc: 'Di chuyển chùm đèn pin trong phòng tối để soi tìm các thẻ từ ẩn.' },
    { id: 'wallblast',  cat: 'vocab',   name: 'Minion Wall Blast (Bắn gạch)',tag:'Từ vựng · Phá tường',  icon: '🧱', bg: 'linear-gradient(135deg,#CB356B,#BD3F32)', desc: 'Chọn ô gạch bắn nổ tung từng mảng tường để hé lộ hình/từ bí mật.' },
    { id: 'puzzle',     cat: 'vocab',   name: 'Sticker Puzzle (Bóc dán)',   tag: 'Từ vựng · Xếp hình',   icon: '🧩', bg: 'linear-gradient(135deg,#11998E,#38EF7D)', desc: 'Các miếng sticker pastel tự bóc mỗi 1.5s hoặc bấm tay để mở dần thẻ từ.' },
    { id: 'garden',     cat: 'grammar', name: 'Number Garden (PvZ Q&A)',    tag: 'Ngữ pháp & Q&A',       icon: '🌻', bg: 'linear-gradient(135deg,#56AB2F,#A8E063)', desc: 'Chọn ô cây, trả lời đúng câu hỏi Ngữ pháp/Q&A (đáp án xáo trộn) để đuổi Zombie!' },
    { id: 'relay',      cat: 'grammar', name: 'Sentence Relay (Ghép câu)',  tag: 'Ngữ pháp · 45s',       icon: '⚡', bg: 'linear-gradient(135deg,#2193B0,#6DD5ED)', desc: 'Đua 45 giây ghép các thẻ từ xáo trộn thành câu đúng cấu trúc buổi học.' },
    { id: 'soundrace',  cat: 'pron',    name: 'Phonics & Sound Race',       tag: 'Phát âm · Mic/Đọc',    icon: '🥷', bg: 'linear-gradient(135deg,#EC008C,#FC6767)', desc: 'Nghe âm chuẩn (chậm/vừa) và thi đọc vào mic hoặc giáo viên chấm trực tiếp.' },
    { id: 'soundbox',   cat: 'listen',  name: 'Mystery Sound Box (Nghe)',   tag: 'Luyện nghe · 3 tốc độ',icon: '🎁', bg: 'linear-gradient(135deg,#654EA3,#EAAFC8)', desc: 'Nghe audio bí mật 3 tốc độ (có thể ẩn chữ) và chọn nhanh hộp quà đáp án đúng!' }
  ];

  var AC = null;
  function sfx(type) {
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === 'suspended') AC.resume();
      var now = AC.currentTime;
      var o = AC.createOscillator(), g = AC.createGain();
      o.connect(g); g.connect(AC.destination);
      if (type === 'pop') {
        o.type = 'sine'; o.frequency.setValueAtTime(520, now); o.frequency.exponentialRampToValueAtTime(920, now + 0.08);
        g.gain.setValueAtTime(0.18, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        o.start(now); o.stop(now + 0.09);
      } else if (type === 'blast') {
        o.type = 'sawtooth'; o.frequency.setValueAtTime(160, now); o.frequency.exponentialRampToValueAtTime(42, now + 0.18);
        g.gain.setValueAtTime(0.22, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
        o.start(now); o.stop(now + 0.19);
      } else if (type === 'whoosh') {
        o.type = 'triangle'; o.frequency.setValueAtTime(300, now); o.frequency.exponentialRampToValueAtTime(750, now + 0.14);
        g.gain.setValueAtTime(0.12, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        o.start(now); o.stop(now + 0.15);
      } else if (type === 'win') {
        [523, 659, 784, 1046].forEach(function(f, idx) {
          var oo = AC.createOscillator(), gg = AC.createGain();
          oo.type = 'triangle'; oo.frequency.value = f;
          oo.connect(gg); gg.connect(AC.destination);
          gg.gain.setValueAtTime(0.15, now + idx * 0.07);
          gg.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.18);
          oo.start(now + idx * 0.07); oo.stop(now + idx * 0.07 + 0.18);
        });
      } else if (type === 'wrong') {
        o.type = 'sawtooth'; o.frequency.setValueAtTime(220, now); o.frequency.linearRampToValueAtTime(150, now + 0.22);
        g.gain.setValueAtTime(0.15, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        o.start(now); o.stop(now + 0.24);
      }
    } catch (e) {}
  }

  function say(txt, rate) {
    if (!txt) return;
    if (typeof window.speak === 'function') {
      try { window.speak(txt, rate || 0.95); return; } catch (e) {}
    }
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

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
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
      '.cg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px;margin-top:12px}',
      '.cg-card{background:#fff;border:1px solid #E5E7EB;border-radius:18px;overflow:hidden;box-shadow:0 4px 14px rgba(0,0,0,.05);display:flex;flex-direction:column;transition:transform .16s,box-shadow .16s}',
      '.cg-card:hover{transform:translateY(-3px);box-shadow:0 10px 24px rgba(0,0,0,.1)}',
      '.cg-card-top{padding:18px 16px;color:#fff;display:flex;align-items:center;gap:12px}',
      '.cg-card-ic{font-size:34px;line-height:1;filter:drop-shadow(0 3px 6px rgba(0,0,0,.2))}',
      '.cg-card-bd{padding:14px 16px;flex:1;display:flex;flex-direction:column;justify-content:space-between;gap:10px}',
      '.cg-play{width:100%;border:0;border-radius:12px;padding:10px 14px;font-weight:800;font-size:14px;background:#E11D48;color:#fff;cursor:pointer;transition:.15s}',
      '.cg-play:hover{background:#BE123C}',
      '.cg-words-bar{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}',
      '.cg-wchip{background:#fff;border:1px solid #E5E7EB;border-radius:10px;padding:4px 9px;font-size:12.5px;font-weight:600;display:inline-flex;align-items:center;gap:4px;cursor:pointer}',
      '.cg-wchip:hover{background:#FEF3C7;border-color:#F59E0B}',
      '.cg-ov{position:fixed;inset:0;z-index:9999;background:#0F172A;color:#fff;display:flex;flex-direction:column;overflow:hidden}',
      '.cg-topbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:10px 16px;background:rgba(15,23,42,.95);border-bottom:1px solid rgba(255,255,255,.12)}',
      '.cg-teams{display:flex;flex-wrap:wrap;gap:8px;align-items:center}',
      '.cg-team{display:flex;align-items:center;gap:6px;background:rgba(255,255,255,.1);border:2px solid transparent;border-radius:12px;padding:4px 10px;cursor:pointer;font-size:13px;font-weight:700}',
      '.cg-team.on{border-color:#FBBF24;background:rgba(251,191,36,.18)}',
      '.cg-tbtn{border:0;background:rgba(255,255,255,.2);color:#fff;width:22px;height:22px;border-radius:6px;font-weight:800;cursor:pointer;line-height:1}',
      '.cg-stage{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px;position:relative;overflow:auto}',
      '.cg-btn{border:0;border-radius:12px;padding:9px 16px;font-weight:700;font-size:14px;cursor:pointer;background:#3B82F6;color:#fff;transition:.15s}',
      '.cg-btn.warn{background:#EF4444} .cg-btn.ok{background:#10B981} .cg-btn.sun{background:#F59E0B;color:#111} .cg-btn.ghost{background:rgba(255,255,255,.14);color:#fff}',
      '@keyframes cgDashIn{0%{transform:translateX(-60%) scale(.88);opacity:0}25%{transform:translateX(0) scale(1.03);opacity:1}100%{transform:translateX(0) scale(1);opacity:1}}',
      '.cg-dash-card{background:#fff;color:#111827;border-radius:26px;padding:34px 48px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.45);min-width:300px;max-width:90vw}',
      '.cg-brick{background:linear-gradient(135deg,#B45309,#92400E);border:2px solid #78350F;border-radius:8px;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:20px;color:#FDE68A;cursor:pointer;transition:transform .2s,opacity .25s;user-select:none}',
      '.cg-brick:hover{transform:scale(1.03);filter:brightness(1.12)}',
      '.cg-brick.gone{opacity:0;transform:scale(.4) rotate(18deg);pointer-events:none}',
      '.cg-sticker{border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:800;cursor:pointer;transition:transform .25s,opacity .25s;box-shadow:0 4px 10px rgba(0,0,0,.25);user-select:none}',
      '.cg-sticker.gone{opacity:0;transform:translateY(-18px) rotate(-14deg) scale(.6);pointer-events:none}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function loadData() {
    if (CG_DATA) return Promise.resolve(CG_DATA);
    if (CG_LOADING) return CG_LOADING;
    CG_LOADING = fetch('./games_data.json?v=2')
      .then(function(r) { if (!r.ok) throw new Error('Không tải được games_data.json'); return r.json(); })
      .then(function(d) { CG_DATA = d; return d; });
    return CG_LOADING;
  }

  function getMonths(lv) {
    return (CG_DATA && CG_DATA[lv]) ? CG_DATA[lv] : [];
  }

  function getSessionObj(lv, m, s) {
    var ms = getMonths(lv);
    var mObj = ms.find(function(x) { return +x.m === +m; }) || ms[0];
    if (!mObj) return { topic: '', words: [], qa: [], grammarTopic: '', grammarQs: [] };
    return (mObj.s && mObj.s[String(s)]) || { topic: '', words: [], qa: [], grammarTopic: '', grammarQs: [] };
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
    var idx = flat.length - 1;
    var offsets = [0, 1, 3, 7, 14];
    var seen = {}, srWords = [];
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

  function renderTeamBar() {
    return '<div class="cg-teams">' +
      CG.teams.map(function(t, i) {
        return '<div class="cg-team' + (CG.activeTeam === i ? ' on' : '') + '" data-cgteam="' + i + '">' +
          '<span style="width:10px;height:10px;border-radius:50%;background:' + t.color + '"></span>' +
          '<span>' + esc(t.name) + ': <b class="cg-tscore">' + t.score + '</b></span>' +
          '<button class="cg-tbtn" data-cgadd="' + i + '" data-d="1">+</button>' +
          '<button class="cg-tbtn" data-cgadd="' + i + '" data-d="-1">-</button>' +
          '</div>';
      }).join('') +
      '</div>';
  }

  function bindTeamBar(ov) {
    ov.querySelectorAll('[data-cgteam]').forEach(function(el) {
      el.onclick = function(e) {
        if (e.target.closest('[data-cgadd]')) return;
        CG.activeTeam = +el.dataset.cgteam;
        ov.querySelectorAll('[data-cgteam]').forEach(function(x, idx) {
          x.classList.toggle('on', idx === CG.activeTeam);
        });
      };
    });
    ov.querySelectorAll('[data-cgadd]').forEach(function(btn) {
      btn.onclick = function(e) {
        e.stopPropagation();
        var idx = +btn.dataset.cgadd, d = +btn.dataset.d;
        CG.teams[idx].score = Math.max(0, CG.teams[idx].score + d);
        var sc = ov.querySelectorAll('.cg-tscore')[idx];
        if (sc) sc.textContent = CG.teams[idx].score;
        sfx(d > 0 ? 'pop' : 'wrong');
      };
    });
  }

  function awardActive(ov, pts) {
    CG.teams[CG.activeTeam].score += (pts || 1);
    var sc = ov.querySelectorAll('.cg-tscore')[CG.activeTeam];
    if (sc) sc.textContent = CG.teams[CG.activeTeam].score;
    sfx('win');
  }

  function launchGame(gameId) {
    var g = GAMES.find(function(x) { return x.id === gameId; }) || GAMES[0];
    var words = buildWordList(CG.lv, CG.m, CG.s, CG.mode);
    var sess = getSessionObj(CG.lv, CG.m, CG.s);
    if (!words.length) words = [{ w: 'hello', vi: 'xin chào', e: '👋' }, { w: 'apple', vi: 'táo', e: '🍎' }, { w: 'sun', vi: 'mặt trời', e: '☀️' }, { w: 'dog', vi: 'chó', e: '🐶' }];

    var ov = document.createElement('div');
    ov.className = 'cg-ov';
    ov.innerHTML = '<div class="cg-topbar">' +
      '<div style="display:flex;align-items:center;gap:10px">' +
        '<span style="font-size:24px">' + g.icon + '</span>' +
        '<div><div style="font-weight:800;font-size:15px">' + esc(g.name) + '</div>' +
        '<div style="font-size:12px;color:#94A3B8">' + esc((LEVELS.find(function(l){return l.key===CG.lv;})||{}).name||CG.lv) + ' · Tháng ' + CG.m + ' · Buổi ' + CG.s + ' · ' + (CG.mode==='sr'?'Spaced Repetition':'Ôn buổi hôm nay') + '</div></div>' +
      '</div>' +
      renderTeamBar() +
      '<button class="cg-btn warn" id="cg-close">✕ Thoát game</button>' +
      '</div>' +
      '<div class="cg-stage" id="cg-stage"></div>';

    document.body.appendChild(ov);
    var cleanup = null;
    ov.querySelector('#cg-close').onclick = function() {
      if (cleanup) try { cleanup(); } catch (e) {}
      ov.remove();
    };
    bindTeamBar(ov);
    var stage = ov.querySelector('#cg-stage');

    if (gameId === 'wheel') cleanup = playLuckyWheel(stage, sess, words, ov);
    else if (gameId === 'flashdash') cleanup = playFlashDash(stage, words, ov);
    else if (gameId === 'sketch') cleanup = playSketch(stage, words, ov);
    else if (gameId === 'flashlight') cleanup = playFlashlight(stage, words, ov);
    else if (gameId === 'wallblast') cleanup = playWallBlast(stage, words, ov);
    else if (gameId === 'puzzle') cleanup = playStickerPuzzle(stage, words, ov);
    else if (gameId === 'garden') cleanup = playNumberGarden(stage, sess, words, ov);
    else if (gameId === 'relay') cleanup = playSentenceRelay(stage, sess, words, ov);
    else if (gameId === 'soundrace') cleanup = playSoundRace(stage, sess, words, ov);
    else if (gameId === 'soundbox') cleanup = playSoundBox(stage, words, ov);
  }

  // 0. Lucky Wheel & Audio Cards (Replaces broken PPTX audio + spin wheel)
  function playLuckyWheel(stage, sess, words, ov) {
    var items = words.map(function(w) { return { label: w.w, say: w.w, icon: w.e || '🌟', kind: 'Vocab' }; });
    (sess.qa || []).forEach(function(q) {
      var clean = String(q).replace(/\s+/g, ' ').trim();
      if (clean) items.push({ label: clean.split('→')[0].trim(), say: clean.replace('→', ' '), icon: '💬', kind: 'Q&A' });
    });
    if (!items.length) items = [{ label: 'hello', say: 'hello', icon: '👋', kind: 'Vocab' }];

    var COLORS = ['#F43F5E','#F59E0B','#10B981','#3B82F6','#8B5CF6','#EC4899','#14B8A6','#F97316','#6366F1','#84CC16'];
    var angle = 0, spinning = false, raf = null;

    stage.innerHTML =
      '<div style="display:flex;flex-wrap:wrap;gap:22px;align-items:center;justify-content:center;width:100%;max-width:1020px">' +
        '<div style="display:flex;flex-direction:column;align-items:center;gap:12px">' +
          '<div style="position:relative;width:360px;height:360px;max-width:85vw;max-height:85vw">' +
            '<div style="position:absolute;top:-14px;left:50%;transform:translateX(-50%);z-index:5;font-size:32px;filter:drop-shadow(0 3px 6px rgba(0,0,0,.5))">🔻</div>' +
            '<canvas id="lw-cv" width="360" height="360" style="width:100%;height:100%;border-radius:50%;box-shadow:0 14px 40px rgba(0,0,0,.5);border:6px solid #FDE047;background:#fff"></canvas>' +
          '</div>' +
          '<div style="display:flex;gap:10px;align-items:center">' +
            '<button class="cg-btn sun" id="lw-spin" style="font-size:17px;padding:12px 24px">🎡 QUAY NGAY!</button>' +
            '<button class="cg-btn ok" id="lw-pt">+1 Điểm</button>' +
          '</div>' +
          '<div id="lw-res" style="min-height:46px;background:rgba(255,255,255,.12);padding:10px 18px;border-radius:14px;font-weight:800;font-size:18px;text-align:center;max-width:380px">Bấm QUAY NGAY để chọn ngẫu nhiên!</div>' +
        '</div>' +
        '<div style="flex:1;min-width:280px;max-width:460px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16);border-radius:18px;padding:14px;max-height:68vh;overflow:auto">' +
          '<div style="font-weight:800;font-size:15px;margin-bottom:10px;color:#FDE047">🔊 Bảng Thẻ Loa Phát Âm (Nhấp vào loa để nghe)</div>' +
          '<div style="display:grid;gap:8px">' +
            items.map(function(it, idx) {
              return '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:#fff;color:#111827;border-radius:12px;padding:9px 12px">' +
                '<div style="font-weight:700;font-size:14px"><span style="font-size:18px">' + esc(it.icon) + '</span> ' + esc(it.label) + '</div>' +
                '<button class="cg-btn" data-lwsay="' + idx + '" style="padding:6px 12px;font-size:13px;background:#4F46E5">🔊 Loa</button>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>' +
      '</div>';

    var cv = stage.querySelector('#lw-cv'), ctx = cv.getContext('2d'), resEl = stage.querySelector('#lw-res');
    function drawWheel() {
      var n = items.length, arc = (Math.PI * 2) / n, cx = 180, cy = 180, r = 172;
      ctx.clearRect(0, 0, 360, 360);
      for (var i = 0; i < n; i++) {
        var a0 = angle + i * arc, a1 = a0 + arc;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, a0, a1); ctx.closePath();
        ctx.fillStyle = COLORS[i % COLORS.length]; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(a0 + arc / 2);
        ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.font = 'bold 14px sans-serif';
        var txt = (items[i].icon || '') + ' ' + items[i].label;
        if (txt.length > 18) txt = txt.slice(0, 17) + '…';
        ctx.fillText(txt, r - 14, 5);
        ctx.restore();
      }
      ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.fillStyle = '#1E293B'; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = '#FDE047'; ctx.stroke();
    }
    drawWheel();

    stage.querySelectorAll('[data-lwsay]').forEach(function(b) {
      b.onclick = function() { say(items[+b.dataset.lwsay].say, 0.92); };
    });
    stage.querySelector('#lw-pt').onclick = function() { awardActive(ov, 1); };
    stage.querySelector('#lw-spin').onclick = function() {
      if (spinning) return;
      spinning = true;
      var startA = angle;
      var extra = (5 + Math.random() * 4) * Math.PI * 2 + Math.random() * Math.PI * 2;
      var dur = 3600, t0 = performance.now();
      resEl.textContent = '🎡 Đang quay...';
      function step(now) {
        var p = Math.min(1, (now - t0) / dur);
        var ease = 1 - Math.pow(1 - p, 3);
        angle = startA + extra * ease;
        drawWheel();
        if (p < 1) {
          raf = requestAnimationFrame(step);
        } else {
          spinning = false;
          // Pointer is at top (-PI/2)
          var n = items.length, arc = (Math.PI * 2) / n;
          var norm = ((-Math.PI / 2 - angle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
          var winIdx = Math.floor(norm / arc) % n;
          var win = items[winIdx];
          resEl.innerHTML = '🎯 Trúng: <span style="color:#FDE047">' + esc(win.icon + ' ' + win.label) + '</span>';
          sfx('win'); say(win.say, 0.92);
        }
      }
      raf = requestAnimationFrame(step);
    };
    return function() { if (raf) cancelAnimationFrame(raf); };
  }

  // 1. Flash Dash! (Cars)
  function playFlashDash(stage, words, ov) {
    var idx = 0, speed = 1500, showText = true, timer = null, running = false;
    stage.innerHTML =
      '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:18px">' +
        '<button class="cg-btn ok" id="fd-go">▶ Bắt đầu lướt</button>' +
        '<button class="cg-btn" id="fd-next">⏭ Thẻ tiếp</button>' +
        '<button class="cg-btn sun" id="fd-txt">👁️ Ẩn/Hiện chữ</button>' +
        '<select id="fd-spd" style="border-radius:10px;padding:8px 10px;font-weight:700"><option value="2500">🐢 Chậm (2.5s)</option><option value="1500" selected>🚗 Vừa (1.5s)</option><option value="900">🏎️ Nhanh (0.9s)</option><option value="500">⚡ Siêu tốc (0.5s)</option></select>' +
        '<button class="cg-btn ghost" id="fd-pt">+1 Điểm cho đội đang chọn</button>' +
      '</div>' +
      '<div id="fd-box" style="width:100%;display:flex;justify-content:center;align-items:center;min-height:280px;overflow:hidden"></div>' +
      '<div id="fd-cnt" style="margin-top:14px;color:#94A3B8;font-size:14px"></div>';

    var box = stage.querySelector('#fd-box'), cnt = stage.querySelector('#fd-cnt');
    function drawCard(animate) {
      var w = words[idx % words.length];
      var dur = Math.min(0.45, speed / 2200);
      box.innerHTML = '<div class="cg-dash-card" style="' + (animate ? 'animation:cgDashIn ' + dur + 's ease-out forwards' : '') + '">' +
        '<div style="font-size:96px;line-height:1.1">' + esc(w.e || '🌟') + '</div>' +
        (showText ? '<div style="font-size:40px;font-weight:900;margin-top:10px;color:#1E293B">' + esc(w.w) + '</div>' : '<div style="font-size:22px;color:#94A3B8;margin-top:10px">??? (Đoán từ!)</div>') +
        (showText && w.vi ? '<div style="font-size:18px;color:#64748B;margin-top:4px">' + esc(w.vi) + '</div>' : '') +
        '</div>';
      cnt.textContent = 'Thẻ ' + ((idx % words.length) + 1) + ' / ' + words.length;
      sfx('whoosh');
      if (showText) say(w.w);
    }
    function stop() { running = false; if (timer) { clearInterval(timer); timer = null; } stage.querySelector('#fd-go').textContent = '▶ Bắt đầu lướt'; }
    stage.querySelector('#fd-go').onclick = function() {
      if (running) { stop(); return; }
      running = true; this.textContent = '⏸ Tạm dừng';
      drawCard(true);
      timer = setInterval(function() { idx++; drawCard(true); }, speed);
    };
    stage.querySelector('#fd-next').onclick = function() { idx++; drawCard(true); };
    stage.querySelector('#fd-txt').onclick = function() { showText = !showText; drawCard(false); };
    stage.querySelector('#fd-spd').onchange = function() { speed = +this.value; if (running) { stop(); stage.querySelector('#fd-go').click(); } };
    stage.querySelector('#fd-pt').onclick = function() { awardActive(ov, 1); };
    drawCard(false);
    return stop;
  }

  // 2. Sketch & Guess (Tangled)
  function playSketch(stage, words, ov) {
    var idx = 0, animIv = null, strokeColor = '#4C1D95';
    stage.innerHTML =
      '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:12px">' +
        '<button class="cg-btn sun" id="sk-auto">✨ Tự vẽ gợi ý</button>' +
        '<button class="cg-btn ok" id="sk-rev">👁️ Hiện đáp án</button>' +
        '<button class="cg-btn" id="sk-next">⏭ Từ tiếp</button>' +
        '<button class="cg-btn ghost" id="sk-clr">🧹 Xóa bảng</button>' +
        '<button class="cg-btn ghost" id="sk-pt">+1 Điểm</button>' +
        '<span style="display:inline-flex;gap:4px;align-items:center;margin-left:6px">' +
          ['#4C1D95','#EF4444','#2563EB','#10B981','#111827'].map(function(c){
            return '<button data-skc="' + c + '" style="width:24px;height:24px;border-radius:50%;border:2px solid #fff;background:' + c + ';cursor:pointer"></button>';
          }).join('') +
        '</span>' +
      '</div>' +
      '<div style="background:#FFFBEB;border:6px solid #D97706;border-radius:20px;padding:10px;box-shadow:0 20px 50px rgba(0,0,0,.5);position:relative">' +
        '<canvas id="sk-cv" width="640" height="360" style="background:#FFFDF7;border-radius:12px;cursor:crosshair;max-width:88vw;max-height:54vh;touch-action:none"></canvas>' +
        '<div id="sk-ans" style="text-align:center;color:#1F2937;font-size:24px;font-weight:900;min-height:36px;margin-top:6px">🎨 Vẽ để cả lớp đoán...</div>' +
      '</div>';

    var cv = stage.querySelector('#sk-cv'), ctx = cv.getContext('2d'), drawing = false;
    var ans = stage.querySelector('#sk-ans');
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = strokeColor;

    stage.querySelectorAll('[data-skc]').forEach(function(b) {
      b.onclick = function() { strokeColor = b.dataset.skc; ctx.strokeStyle = strokeColor; };
    });

    function pos(e) {
      var r = cv.getBoundingClientRect(), t = e.touches ? e.touches[0] : e;
      return { x: (t.clientX - r.left) * (cv.width / r.width), y: (t.clientY - r.top) * (cv.height / r.height) };
    }
    var onUp = function() { drawing = false; };
    cv.onpointerdown = function(e) { drawing = true; var p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); };
    cv.onpointermove = function(e) { if (!drawing) return; var p = pos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); };
    window.addEventListener('pointerup', onUp);

    function clearCv() {
      if (animIv) { clearInterval(animIv); animIv = null; }
      ctx.clearRect(0, 0, cv.width, cv.height);
      var w = words[idx % words.length];
      ans.innerHTML = '🔒 Từ #' + ((idx % words.length) + 1) + ' (' + w.w.length + ' chữ cái: ' + w.w.replace(/[A-Za-z]/g, '_ ') + ')';
    }
    stage.querySelector('#sk-clr').onclick = clearCv;
    stage.querySelector('#sk-next').onclick = function() { idx++; clearCv(); };
    stage.querySelector('#sk-rev').onclick = function() {
      var w = words[idx % words.length];
      ans.innerHTML = '<span style="font-size:30px">' + esc(w.e || '🌟') + ' ' + esc(w.w) + '</span>' + (w.vi ? ' <span style="color:#6B7280;font-size:18px">(' + esc(w.vi) + ')</span>' : '');
      say(w.w); sfx('pop');
    };
    stage.querySelector('#sk-auto').onclick = function() {
      clearCv();
      var w = words[idx % words.length];
      var step = 0;
      animIv = setInterval(function() {
        step++;
        ctx.clearRect(0, 0, cv.width, cv.height);
        ctx.globalAlpha = Math.min(1, step * 0.14);
        ctx.font = '170px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(w.e || '❓', cv.width / 2, cv.height / 2 - 20);
        ctx.globalAlpha = 1;
        ctx.font = 'bold 36px sans-serif'; ctx.fillStyle = '#4C1D95';
        var showN = Math.min(w.w.length, Math.floor(step / 2));
        var hint = w.w.slice(0, showN) + w.w.slice(showN).replace(/[A-Za-z]/g, ' _');
        ctx.fillText(hint, cv.width / 2, cv.height - 34);
        if (step >= 8) { clearInterval(animIv); animIv = null; }
      }, 450);
    };
    stage.querySelector('#sk-pt').onclick = function() { awardActive(ov, 1); };
    clearCv();
    return function() {
      if (animIv) clearInterval(animIv);
      window.removeEventListener('pointerup', onUp);
    };
  }

  // 3. Minion Flashlight
  function playFlashlight(stage, words, ov) {
    var list = words.slice(0, 8), lightsOn = false, foundCount = 0;
    stage.innerHTML =
      '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:10px;z-index:20">' +
        '<button class="cg-btn sun" id="fl-all">💡 Bật/Tắt đèn phòng</button>' +
        '<button class="cg-btn" id="fl-rst">🔄 Xáo lại vị trí</button>' +
        '<span id="fl-stat" style="align-self:center;font-weight:700;color:#FDE047">Đã tìm: 0/' + list.length + '</span>' +
      '</div>' +
      '<div id="fl-room" style="position:relative;width:100%;max-width:920px;height:64vh;background:linear-gradient(135deg,#1E293B,#0F172A);border-radius:22px;overflow:hidden;border:2px solid #334155;cursor:crosshair;touch-action:none">' +
        '<div id="fl-items" style="position:absolute;inset:0"></div>' +
        '<div id="fl-dark" style="position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle 135px at 50% 50%, transparent 0%, rgba(2,6,23,0.97) 100%)"></div>' +
      '</div>';

    var room = stage.querySelector('#fl-room'), itemsBox = stage.querySelector('#fl-items'), dark = stage.querySelector('#fl-dark'), stat = stage.querySelector('#fl-stat');

    function placeItems() {
      foundCount = 0; stat.textContent = 'Đã tìm: 0/' + list.length;
      itemsBox.innerHTML = list.map(function(w, i) {
        var left = 8 + ((i * 23 + 11) % 72);
        var top = 12 + ((i * 31 + 7) % 68);
        return '<button class="fl-item" data-i="' + i + '" style="position:absolute;left:' + left + '%;top:' + top + '%;background:#FEF08A;color:#111827;border:3px solid #F59E0B;border-radius:16px;padding:10px 14px;font-weight:900;font-size:18px;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.4)">' +
          '<span style="font-size:26px">' + esc(w.e || '⭐') + '</span> ' + esc(w.w) + '</button>';
      }).join('');
      itemsBox.querySelectorAll('.fl-item').forEach(function(b) {
        b.onclick = function() {
          var w = list[+b.dataset.i];
          say(w.w);
          if (!b.dataset.done) {
            b.dataset.done = '1';
            b.style.background = '#10B981'; b.style.color = '#fff'; b.style.borderColor = '#34D399';
            foundCount++; stat.textContent = 'Đã tìm: ' + foundCount + '/' + list.length;
            awardActive(ov, 1);
          }
        };
      });
    }
    room.onpointermove = function(e) {
      if (lightsOn) return;
      var r = room.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      dark.style.background = 'radial-gradient(circle 135px at ' + x + 'px ' + y + 'px, transparent 0%, rgba(2,6,23,0.97) 100%)';
    };
    stage.querySelector('#fl-all').onclick = function() {
      lightsOn = !lightsOn;
      dark.style.display = lightsOn ? 'none' : 'block';
    };
    stage.querySelector('#fl-rst').onclick = placeItems;
    placeItems();
    return null;
  }

  // 4. Minion Wall Blast
  function playWallBlast(stage, words, ov) {
    var idx = 0;
    stage.innerHTML =
      '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:14px">' +
        '<button class="cg-btn ok" id="wb-rev">💥 Phá toàn bộ tường</button>' +
        '<button class="cg-btn" id="wb-next">⏭ Từ tiếp theo</button>' +
        '<button class="cg-btn sun" id="wb-pt">+1 Điểm đội thắng</button>' +
      '</div>' +
      '<div style="position:relative;width:min(620px,92vw);height:min(380px,58vh);background:#fff;border-radius:22px;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.5);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#111827">' +
        '<div id="wb-word" style="text-align:center;padding:20px"></div>' +
        '<div id="wb-wall" style="position:absolute;inset:0;display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(3,1fr);gap:4px;padding:6px;background:#451A03"></div>' +
      '</div>';

    var wordBox = stage.querySelector('#wb-word'), wall = stage.querySelector('#wb-wall');
    function loadWord() {
      var w = words[idx % words.length];
      wordBox.innerHTML = '<div style="font-size:100px">' + esc(w.e || '🌟') + '</div>' +
        '<div style="font-size:42px;font-weight:900;color:#1E293B">' + esc(w.w) + '</div>' +
        (w.vi ? '<div style="font-size:20px;color:#64748B">' + esc(w.vi) + '</div>' : '');
      var bricks = '';
      for (var i = 1; i <= 12; i++) bricks += '<div class="cg-brick" data-b="' + i + '">' + i + '</div>';
      wall.innerHTML = bricks;
      wall.querySelectorAll('.cg-brick').forEach(function(b) {
        b.onclick = function() { b.classList.add('gone'); sfx('blast'); };
      });
    }
    stage.querySelector('#wb-rev').onclick = function() {
      wall.querySelectorAll('.cg-brick').forEach(function(b) { b.classList.add('gone'); });
      sfx('blast'); say(words[idx % words.length].w);
    };
    stage.querySelector('#wb-next').onclick = function() { idx++; loadWord(); };
    stage.querySelector('#wb-pt').onclick = function() { awardActive(ov, 1); };
    loadWord();
    return null;
  }

  // 5. Sticker Puzzle
  function playStickerPuzzle(stage, words, ov) {
    var idx = 0, iv = null, auto = false;
    var COLORS = ['#F472B6','#60A5FA','#34D399','#FBBF24','#A78BFA','#FB7185','#2DD4BF','#FDBA74','#818CF8'];
    stage.innerHTML =
      '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:14px">' +
        '<button class="cg-btn sun" id="sp-auto">⏱️ Tự bóc mỗi 1.5s</button>' +
        '<button class="cg-btn ok" id="sp-rev">✨ Mở hết</button>' +
        '<button class="cg-btn" id="sp-next">⏭ Từ tiếp theo</button>' +
        '<button class="cg-btn ghost" id="sp-pt">+1 Điểm</button>' +
      '</div>' +
      '<div style="position:relative;width:min(560px,90vw);height:min(360px,56vh);background:#fff;border-radius:24px;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.5);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#111827">' +
        '<div id="sp-word" style="text-align:center;padding:20px"></div>' +
        '<div id="sp-grid" style="position:absolute;inset:0;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);gap:8px;padding:12px;background:#F8FAFC"></div>' +
      '</div>';

    var wordBox = stage.querySelector('#sp-word'), grid = stage.querySelector('#sp-grid');
    function stopAuto() { auto = false; if (iv) { clearInterval(iv); iv = null; } stage.querySelector('#sp-auto').textContent = '⏱️ Tự bóc mỗi 1.5s'; }
    function loadCard() {
      stopAuto();
      var w = words[idx % words.length];
      wordBox.innerHTML = '<div style="font-size:100px">' + esc(w.e || '🧩') + '</div>' +
        '<div style="font-size:40px;font-weight:900;color:#0F172A">' + esc(w.w) + '</div>' +
        (w.vi ? '<div style="font-size:18px;color:#64748B">' + esc(w.vi) + '</div>' : '');
      grid.innerHTML = COLORS.map(function(c, i) {
        return '<div class="cg-sticker" style="background:' + c + ';color:#fff">⭐ ' + (i + 1) + '</div>';
      }).join('');
      grid.querySelectorAll('.cg-sticker').forEach(function(st) {
        st.onclick = function() { st.classList.add('gone'); sfx('pop'); };
      });
    }
    stage.querySelector('#sp-auto').onclick = function() {
      if (auto) { stopAuto(); return; }
      auto = true; this.textContent = '⏸ Dừng tự bóc';
      iv = setInterval(function() {
        var rem = grid.querySelectorAll('.cg-sticker:not(.gone)');
        if (!rem.length) { stopAuto(); say(words[idx % words.length].w); return; }
        var pick = rem[Math.floor(Math.random() * rem.length)];
        pick.classList.add('gone'); sfx('pop');
      }, 1500);
    };
    stage.querySelector('#sp-rev').onclick = function() {
      stopAuto();
      grid.querySelectorAll('.cg-sticker').forEach(function(st) { st.classList.add('gone'); });
      sfx('win'); say(words[idx % words.length].w);
    };
    stage.querySelector('#sp-next').onclick = function() { idx++; loadCard(); };
    stage.querySelector('#sp-pt').onclick = function() { awardActive(ov, 1); };
    loadCard();
    return stopAuto;
  }

  // 6. Number Garden (Plants vs Zombies - Grammar & Q&A) — Shuffled options & full 6-8 tiles
  function playNumberGarden(stage, sess, words, ov) {
    var gqs = [];
    (sess.grammarQs || []).forEach(function(qObj) {
      if (!qObj || !qObj.opts || !qObj.opts.length) return;
      var correctTxt = qObj.opts[qObj.a || 0];
      var mixed = shuffle(qObj.opts);
      gqs.push({ q: qObj.q, opts: mixed, a: mixed.indexOf(correctTxt) });
    });
    if (gqs.length < 6) {
      words.forEach(function(w) {
        if (gqs.length >= 6) return;
        var pool = words.filter(function(x) { return x.w !== w.w; }).map(function(x) { return x.w; });
        while (pool.length < 2) pool.push(pool.length === 0 ? 'book' : 'school');
        var mixed = shuffle([w.w, pool[0], pool[1]]);
        gqs.push({ q: 'Chọn từ đúng với hình ' + (w.e || '🌟') + ':', opts: mixed, a: mixed.indexOf(w.w) });
      });
    }
    var plants = ['🌻','🌵','🌷','🍄','🌹','🫛','🌽','🍓'];
    var cleared = {};
    var totalTiles = Math.min(8, gqs.length);
    stage.innerHTML =
      '<div style="text-align:center;margin-bottom:12px"><b style="font-size:18px;color:#A7F3D0" id="ng-hdr">🌻 Chọn một cây để trả lời câu hỏi & đuổi Zombie! (0/' + totalTiles + ')</b></div>' +
      '<div id="ng-board" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:12px;width:min(760px,94vw)"></div>' +
      '<div id="ng-modal" style="margin-top:16px;width:min(760px,94vw)"></div>';

    var board = stage.querySelector('#ng-board'), modal = stage.querySelector('#ng-modal'), hdr = stage.querySelector('#ng-hdr');
    function drawBoard() {
      var doneN = Object.keys(cleared).length;
      hdr.textContent = doneN >= totalTiles
        ? '🏆 Tuyệt vời! Lớp đã đẩy lùi toàn bộ Zombie (' + doneN + '/' + totalTiles + ')!'
        : '🌻 Chọn một cây để trả lời câu hỏi & đuổi Zombie! (' + doneN + '/' + totalTiles + ')';
      board.innerHTML = gqs.slice(0, totalTiles).map(function(q, i) {
        var done = cleared[i];
        return '<button data-ng="' + i + '" style="border:3px solid ' + (done ? '#10B981' : '#84CC16') + ';background:' + (done ? '#064E3B' : '#14532D') + ';color:#fff;border-radius:18px;padding:16px;cursor:pointer;font-weight:800;font-size:16px">' +
          '<div style="font-size:40px">' + (done ? '✅' : plants[i % plants.length]) + '</div>' +
          '<div>Ô số ' + (i + 1) + (done ? ' · Đã thắng!' : ' 🧟') + '</div></button>';
      }).join('');
      board.querySelectorAll('[data-ng]').forEach(function(b) {
        b.onclick = function() {
          var i = +b.dataset.ng, q = gqs[i];
          modal.innerHTML = '<div style="background:#fff;color:#111827;border-radius:18px;padding:18px;box-shadow:0 12px 30px rgba(0,0,0,.4)">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px">' +
              '<div style="font-weight:800;font-size:18px">❓ ' + esc(q.q) + '</div>' +
              '<button class="cg-btn" id="ng-say" style="padding:6px 10px;font-size:12px">🔊 Đọc</button>' +
            '</div>' +
            '<div style="display:flex;flex-wrap:wrap;gap:8px">' +
            q.opts.map(function(o, oi) {
              return '<button class="cg-btn" data-opt="' + oi + '" style="background:#EEF2FF;color:#1E1B4B;border:1px solid #C7D2FE">' + esc(o) + '</button>';
            }).join('') +
            '</div></div>';
          modal.querySelector('#ng-say').onclick = function() { say(q.q.replace(/_{2,}/g, 'blank')); };
          modal.querySelectorAll('[data-opt]').forEach(function(ob) {
            ob.onclick = function() {
              if (+ob.dataset.opt === q.a) {
                cleared[i] = true; awardActive(ov, 1);
                say(q.opts[q.a]);
                modal.innerHTML = '<div style="background:#10B981;color:#fff;padding:12px 16px;border-radius:12px;font-weight:800">🎯 Chính xác! Cây đã bắn bay Zombie! (+1 điểm)</div>';
                drawBoard();
              } else {
                sfx('wrong');
                ob.style.background = '#EF4444'; ob.style.color = '#fff';
              }
            };
          });
        };
      });
    }
    drawBoard();
    return null;
  }

  // 7. Sentence Relay (Grammar) — Clean single sentences + 45s countdown
  function playSentenceRelay(stage, sess, words, ov) {
    var sentences = [];
    (sess.qa || []).forEach(function(q) {
      var clean = String(q).replace(/^.*→\s*/, '').split(/[|/]/)[0].replace(/_{2,}|\.\.\./g, 'Hannah').replace(/\s+/g, ' ').trim();
      var wCount = clean.split(/\s+/).length;
      if (wCount >= 3 && wCount <= 12) sentences.push(clean);
    });
    (sess.grammarQs || []).forEach(function(g) {
      var ans = g.opts && g.opts[g.a];
      if (ans && !/^(There is|There are|is flying|went|made)$/i.test(ans)) {
        var clean = String(ans).replace(/\s+/g, ' ').trim();
        if (clean.split(/\s+/).length >= 3 && clean.split(/\s+/).length <= 12) sentences.push(clean);
      }
    });
    if (!sentences.length) {
      sentences = ['I like learning English every day.', 'There is a big park near my house.', 'She is flying a colourful kite.'];
    }

    var idx = 0, picked = [], pool = [], timeLeft = 45, timer = null;
    stage.innerHTML =
      '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;align-items:center;margin-bottom:14px">' +
        '<span id="sr-tm" style="background:#F59E0B;color:#111827;font-weight:900;padding:7px 14px;border-radius:12px;font-size:15px">⏱️ 45s</span>' +
        '<button class="cg-btn sun" id="sr-hint">💡 Gợi ý 1 từ</button>' +
        '<button class="cg-btn ghost" id="sr-say">🔊 Nghe câu</button>' +
        '<button class="cg-btn" id="sr-next">⏭ Câu tiếp theo</button>' +
        '<button class="cg-btn ghost" id="sr-rst">↺ Xếp lại</button>' +
      '</div>' +
      '<div style="background:#fff;color:#111827;border-radius:20px;padding:22px;width:min(720px,94vw)">' +
        '<div id="sr-prog" style="font-size:14px;color:#64748B;font-weight:700;margin-bottom:8px"></div>' +
        '<div id="sr-ans" style="min-height:58px;border:2px dashed #94A3B8;border-radius:14px;padding:10px;display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px"></div>' +
        '<div id="sr-pool" style="display:flex;flex-wrap:wrap;gap:8px"></div>' +
        '<div id="sr-msg" style="margin-top:12px;font-weight:800;font-size:16px"></div>' +
      '</div>';

    var ansBox = stage.querySelector('#sr-ans'), poolBox = stage.querySelector('#sr-pool'), msg = stage.querySelector('#sr-msg'), tmEl = stage.querySelector('#sr-tm'), progEl = stage.querySelector('#sr-prog');
    function stopTm() { if (timer) { clearInterval(timer); timer = null; } }
    function startTm() {
      stopTm(); timeLeft = 45; tmEl.textContent = '⏱️ 45s'; tmEl.style.background = '#F59E0B';
      timer = setInterval(function() {
        timeLeft--;
        tmEl.textContent = '⏱️ ' + Math.max(0, timeLeft) + 's';
        if (timeLeft <= 10) tmEl.style.background = '#EF4444';
        if (timeLeft <= 0) { stopTm(); sfx('wrong'); msg.innerHTML = '<span style="color:#EF4444">⏰ Hết 45 giây! Bấm "Câu tiếp theo" hoặc "Xếp lại" nhé!</span>'; }
      }, 1000);
    }

    function load() {
      var target = sentences[idx % sentences.length];
      var tokens = target.split(/\s+/);
      pool = shuffle(tokens.map(function(t, i) { return { id: i, t: t }; }));
      picked = []; msg.textContent = '';
      progEl.textContent = 'Câu ' + ((idx % sentences.length) + 1) + ' / ' + sentences.length + ' · Ghép các thẻ từ thành câu đúng:';
      startTm();
      render(tokens);
    }
    function render(tokens) {
      ansBox.innerHTML = picked.map(function(p, pi) {
        return '<button class="cg-btn" data-un="' + pi + '" style="background:#4F46E5">' + esc(p.t) + '</button>';
      }).join('');
      poolBox.innerHTML = pool.map(function(p, pi) {
        return '<button class="cg-btn" data-pk="' + pi + '" style="background:#E2E8F0;color:#0F172A">' + esc(p.t) + '</button>';
      }).join('');
      poolBox.querySelectorAll('[data-pk]').forEach(function(b) {
        b.onclick = function() {
          var item = pool.splice(+b.dataset.pk, 1)[0];
          picked.push(item); sfx('pop');
          render(tokens);
          if (!pool.length) {
            var built = picked.map(function(x){return x.t;}).join(' ');
            if (built.toLowerCase() === tokens.join(' ').toLowerCase()) {
              stopTm();
              msg.innerHTML = '<span style="color:#10B981">🎉 Tuyệt vời! Câu hoàn chỉnh! (+1 điểm)</span>';
              say(built); awardActive(ov, 1);
            } else {
              msg.innerHTML = '<span style="color:#EF4444">⚠️ Thứ tự chưa đúng, bấm thẻ ở trên để trả xuống và xếp lại nhé!</span>';
              sfx('wrong');
            }
          }
        };
      });
      ansBox.querySelectorAll('[data-un]').forEach(function(b) {
        b.onclick = function() {
          var item = picked.splice(+b.dataset.un, 1)[0];
          pool.push(item); render(tokens);
        };
      });
    }
    stage.querySelector('#sr-hint').onclick = function() {
      var target = sentences[idx % sentences.length], tokens = target.split(/\s+/);
      var nextNeed = tokens[picked.length];
      if (!nextNeed) return;
      var pIdx = pool.findIndex(function(x) { return x.t === nextNeed; });
      if (pIdx >= 0) {
        picked.push(pool.splice(pIdx, 1)[0]); sfx('pop'); render(tokens);
      }
    };
    stage.querySelector('#sr-say').onclick = function() { say(sentences[idx % sentences.length], 0.9); };
    stage.querySelector('#sr-rst').onclick = load;
    stage.querySelector('#sr-next').onclick = function() { idx++; load(); };
    load();
    return stopTm;
  }

  // 8. Phonics & Sound Race (Pronunciation) — Always playable with or without mic
  function playSoundRace(stage, sess, words, ov) {
    var list = (sess.phonics && sess.phonics.words && sess.phonics.words.length)
      ? sess.phonics.words.map(function(w){ return { w: w, e: '🗣️' }; })
      : words;
    var idx = 0;
    stage.innerHTML =
      '<div style="background:#fff;color:#111827;border-radius:24px;padding:28px;text-align:center;width:min(580px,92vw);box-shadow:0 20px 50px rgba(0,0,0,.45)">' +
        (sess.phonics && sess.phonics.sound ? '<div style="display:inline-block;background:#FCE7F3;color:#BE185D;padding:4px 12px;border-radius:999px;font-weight:800;margin-bottom:8px">Âm Phonics: ' + esc(sess.phonics.sound) + '</div>' : '<div style="display:inline-block;background:#FCE7F3;color:#BE185D;padding:4px 12px;border-radius:999px;font-weight:800;margin-bottom:8px">Luyện phát âm chuẩn</div>') +
        '<div id="pr-word" style="font-size:46px;font-weight:900;margin:10px 0"></div>' +
        '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:16px 0">' +
          '<button class="cg-btn" id="pr-say">🔊 Nghe chuẩn</button>' +
          '<button class="cg-btn ghost" id="pr-slow" style="background:#E2E8F0;color:#0F172A">🐢 Nghe chậm</button>' +
          '<button class="cg-btn ok" id="pr-mic">🎤 Đọc kiểm tra</button>' +
          '<button class="cg-btn ok" id="pr-pass" style="background:#059669">✅ Đọc chuẩn (+1đ)</button>' +
          '<button class="cg-btn sun" id="pr-next">⏭ Từ tiếp</button>' +
        '</div>' +
        '<div id="pr-res" style="min-height:28px;font-weight:700;color:#475569"></div>' +
      '</div>';

    var wb = stage.querySelector('#pr-word'), res = stage.querySelector('#pr-res');
    function draw() {
      var w = list[idx % list.length];
      wb.innerHTML = '<div style="font-size:64px">' + esc(w.e || '🗣️') + '</div>' + esc(w.w);
      res.textContent = 'Từ ' + ((idx % list.length) + 1) + '/' + list.length + ' · Bấm 🔊 nghe mẫu rồi bấm 🎤 đọc thử hoặc ✅ chấm trực tiếp!';
    }
    stage.querySelector('#pr-say').onclick = function() { say(list[idx % list.length].w, 0.95); };
    stage.querySelector('#pr-slow').onclick = function() { say(list[idx % list.length].w, 0.7); };
    stage.querySelector('#pr-pass').onclick = function() {
      awardActive(ov, 1);
      res.innerHTML = '<span style="color:#10B981">👏 Đọc rất chuẩn! Đã cộng +1 điểm cho ' + esc(CG.teams[CG.activeTeam].name) + '!</span>';
    };
    stage.querySelector('#pr-next').onclick = function() { idx++; draw(); };
    stage.querySelector('#pr-mic').onclick = function() {
      var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) { res.textContent = 'Trình duyệt không hỗ trợ micro tự động — cô nghe và bấm "✅ Đọc chuẩn (+1đ)" cho đội nhé!'; return; }
      try {
        var rec = new SR(); rec.lang = 'en-US'; rec.interimResults = false; rec.maxAlternatives = 3;
        res.textContent = '🎙️ Đang nghe... Hãy đọc to từ trên!';
        rec.onresult = function(ev) {
          var alts = [];
          for (var i = 0; i < ev.results[0].length; i++) alts.push((ev.results[0][i].transcript || '').toLowerCase().trim());
          var target = list[idx % list.length].w.toLowerCase().trim();
          var hit = alts.some(function(s) { return s.indexOf(target) >= 0 || target.indexOf(s) >= 0; });
          if (hit) {
            res.innerHTML = '<span style="color:#10B981">✅ Nghe rõ: "' + esc(alts[0]) + '" — Tuyệt vời! (+1 điểm)</span>';
            awardActive(ov, 1);
          } else {
            res.innerHTML = '<span style="color:#F59E0B">🔄 Nghe được: "' + esc(alts[0]) + '" — Thử đọc lại hoặc bấm ✅ nếu cô thấy đạt!</span>';
          }
        };
        rec.onerror = function() { res.textContent = 'Micro chưa bật hoặc chưa nghe rõ — bấm "✅ Đọc chuẩn (+1đ)" nếu học viên đọc đúng nhé!'; };
        rec.start();
      } catch (e) {
        res.textContent = 'Không mở được micro — cô bấm "✅ Đọc chuẩn (+1đ)" để chấm trực tiếp nhé!';
      }
    };
    draw();
    return null;
  }

  // 9. Mystery Sound Box (Listening) — Guaranteed 4 distinct boxes + Hide/Show text toggle
  function playSoundBox(stage, words, ov) {
    var idx = 0, hideText = false;
    var FALLBACK = [
      { w: 'apple', e: '🍎' }, { w: 'dog', e: '🐶' }, { w: 'sun', e: '☀️' },
      { w: 'car', e: '🚗' }, { w: 'book', e: '📖' }, { w: 'star', e: '⭐' }
    ];
    stage.innerHTML =
      '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:16px">' +
        '<button class="cg-btn sun" id="sb-play">🔊 Nghe chuẩn (1.0x)</button>' +
        '<button class="cg-btn ghost" id="sb-slow">🐢 Nghe chậm (0.7x)</button>' +
        '<button class="cg-btn ghost" id="sb-fast">⚡ Nghe nhanh (1.2x)</button>' +
        '<button class="cg-btn" id="sb-hide">🙈 Ẩn/Hiện chữ</button>' +
        '<button class="cg-btn ok" id="sb-next">⏭ Câu tiếp</button>' +
      '</div>' +
      '<div id="sb-opts" style="display:grid;grid-template-columns:repeat(2,minmax(160px,240px));gap:14px"></div>' +
      '<div id="sb-msg" style="margin-top:14px;font-size:18px;font-weight:800"></div>';

    var optsBox = stage.querySelector('#sb-opts'), msg = stage.querySelector('#sb-msg');
    function load(speakNow) {
      var ans = words[idx % words.length];
      var others = words.filter(function(x) { return x.w.toLowerCase() !== ans.w.toLowerCase(); });
      FALLBACK.forEach(function(fb) {
        if (others.length < 3 && fb.w !== ans.w.toLowerCase() && !others.some(function(o){return o.w.toLowerCase()===fb.w;})) {
          others.push(fb);
        }
      });
      others = shuffle(others).slice(0, 3);
      var choices = shuffle([ans].concat(others));
      msg.textContent = 'Câu ' + ((idx % words.length) + 1) + '/' + words.length + ' · Bấm 🔊 Nghe bí mật rồi chọn hộp quà đúng!';
      optsBox.innerHTML = choices.map(function(c) {
        return '<button class="cg-btn" data-c="' + esc(c.w) + '" style="background:#fff;color:#111827;padding:20px;border-radius:18px;font-size:20px;box-shadow:0 8px 20px rgba(0,0,0,.3)">' +
          '<div style="font-size:48px">' + esc(c.e || '🎁') + '</div>' +
          (hideText ? '<div style="font-size:14px;color:#64748B;margin-top:4px">Chọn hình đúng</div>' : '<div>' + esc(c.w) + '</div>') +
          '</button>';
      }).join('');
      optsBox.querySelectorAll('[data-c]').forEach(function(b) {
        b.onclick = function() {
          if (b.dataset.c === ans.w) {
            b.style.background = '#10B981'; b.style.color = '#fff';
            msg.innerHTML = '<span style="color:#34D399">🎉 Chính xác! Đó là "' + esc(ans.w) + '" (+1 điểm)</span>';
            awardActive(ov, 1);
          } else {
            b.style.background = '#EF4444'; b.style.color = '#fff';
            sfx('wrong');
          }
        };
      });
      if (speakNow) say(ans.w, 0.95);
    }
    stage.querySelector('#sb-play').onclick = function() { say(words[idx % words.length].w, 0.95); };
    stage.querySelector('#sb-slow').onclick = function() { say(words[idx % words.length].w, 0.7); };
    stage.querySelector('#sb-fast').onclick = function() { say(words[idx % words.length].w, 1.2); };
    stage.querySelector('#sb-hide').onclick = function() { hideText = !hideText; load(false); };
    stage.querySelector('#sb-next').onclick = function() { idx++; load(true); };
    load(true);
    return null;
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
    var gamesList = GAMES.filter(function(g) { return CG.catFilter === 'all' || g.cat === CG.catFilter; });

    host.innerHTML = '<div id="cg-root">' +
      '<div class="cg-hero">' +
        '<div class="row between" style="flex-wrap:wrap;gap:10px">' +
          '<div><h2 style="margin:0">🎮 Classroom Games</h2><div class="muted small">5 game ôn từ vựng theo bộ mẫu + 4 game Ngữ pháp, Phát âm & Nghe cho mọi buổi học.</div></div>' +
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
          (CG.customWords ? '<button class="btn sm plain" id="cg-clrw">↺ Dùng lại từ của buổi</button>' : '') +
        '</div>' +
        '<div style="margin-top:10px;font-size:13px"><b>Chủ đề:</b> ' + esc(sess.topic || ('Buổi ' + CG.m + '.' + CG.s)) +
          (sess.grammarTopic ? ' &nbsp;·&nbsp; <b>Ngữ pháp:</b> ' + esc(sess.grammarTopic) : '') +
        '</div>' +
        '<div class="cg-words-bar">' +
          words.map(function(w) {
            return '<span class="cg-wchip" data-cgsay="' + esc(w.w) + '" title="Bấm để nghe phát âm">' + esc(w.e || '🌟') + ' ' + esc(w.w) + (w.from ? ' <small style="color:#6366F1">(' + esc(w.from) + ')</small>' : '') + '</span>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div class="cg-pills">' +
        [['all','Tất cả (9 game)'],['vocab','📚 Từ vựng (5 game)'],['grammar','🧩 Ngữ pháp (2 game)'],['pron','🗣️ Phát âm'],['listen','🎧 Luyện nghe']].map(function(c) {
          return '<button class="cg-pill' + (CG.catFilter === c[0] ? ' on' : '') + '" data-cgcat="' + c[0] + '">' + c[1] + '</button>';
        }).join('') +
      '</div>' +
      '<div class="cg-grid">' +
        gamesList.map(function(g) {
          return '<div class="cg-card">' +
            '<div class="cg-card-top" style="background:' + g.bg + '">' +
              '<div class="cg-card-ic">' + g.icon + '</div>' +
              '<div><div style="font-size:11px;opacity:.9;font-weight:700;text-transform:uppercase">' + esc(g.tag) + '</div>' +
              '<div style="font-size:16px;font-weight:800">' + esc(g.name) + '</div></div>' +
            '</div>' +
            '<div class="cg-card-bd">' +
              '<div class="muted small">' + esc(g.desc) + '</div>' +
              '<button class="cg-play" data-cgplay="' + g.id + '">▶ Mở Game</button>' +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>' +
    '</div>';

    host.querySelectorAll('[data-cgm]').forEach(function(b) {
      b.onclick = function() { CG.mode = b.dataset.cgm; CG.customWords = null; renderMain(host); };
    });
    host.querySelectorAll('[data-cglv]').forEach(function(b) {
      b.onclick = function() { CG.lv = b.dataset.cglv; CG.m = 1; CG.s = 1; CG.customWords = null; renderMain(host); };
    });
    host.querySelectorAll('[data-cgcat]').forEach(function(b) {
      b.onclick = function() { CG.catFilter = b.dataset.cgcat; renderMain(host); };
    });
    host.querySelector('#cg-mon').onchange = function() { CG.m = +this.value; CG.customWords = null; renderMain(host); };
    host.querySelector('#cg-ses').onchange = function() { CG.s = +this.value; CG.customWords = null; renderMain(host); };
    host.querySelectorAll('[data-cgsay]').forEach(function(c) {
      c.onclick = function() { say(c.dataset.cgsay); };
    });
    host.querySelectorAll('[data-cgplay]').forEach(function(b) {
      b.onclick = function() { launchGame(b.dataset.cgplay); };
    });
    host.querySelector('#cg-editw').onclick = function() {
      var cur = words.map(function(w) { return w.w; }).join(', ');
      var raw = window.prompt('Nhập hoặc dán danh sách từ cách nhau bởi dấu phẩy (,):', cur);
      if (raw !== null) {
        var arr = raw.split(/[,;\n]+/).map(function(x){ return x.trim(); }).filter(Boolean).map(function(w){ return { w: w, vi: '', e: '🌟' }; });
        if (arr.length) { CG.customWords = arr; renderMain(host); }
      }
    };
    var clrw = host.querySelector('#cg-clrw');
    if (clrw) clrw.onclick = function() { CG.customWords = null; renderMain(host); };
  }

  window.CLASSROOM_GAMES = {
    renderTab: function(host) {
      renderMain(host || document.getElementById('tb'));
    },
    openForSession: function(lv, m, s) {
      CG.lv = lv || 'superkids';
      CG.m = +m || 1;
      CG.s = +s || 1;
      CG.mode = 'today';
      CG.customWords = null;
      if (window.T) window.T.tab = 'games';
      if (typeof window.renderTeacher === 'function') window.renderTeacher();
      else renderMain(document.getElementById('tb'));
    },
    openGameForSession: function(lv, m, s, gameId) {
      CG.lv = lv || 'superkids';
      CG.m = +m || 1;
      CG.s = +s || 1;
      CG.mode = 'today';
      CG.customWords = null;
      loadData().then(function() {
        injectStyles();
        launchGame(gameId || 'wheel');
      });
    }
  };
})();
