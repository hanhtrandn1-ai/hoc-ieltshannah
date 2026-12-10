/* hannah-voice.js – Giọng đọc tiếng Anh chung cho toàn bộ bài tập & trò chơi.
   Giọng NỮ, Mỹ (en-US), tự nhiên; tông vừa–cao, vui; tốc độ chậm–vừa.
   Tự áp dụng cho mọi lệnh speechSynthesis.speak() tiếng Anh trên trang (kể cả trong các game).
   Thứ tự: giọng nữ tự nhiên của máy (Jenny/Aria Natural, Google US English, Samantha…)
   → nếu máy chỉ có giọng robot (Windows David/Zira…): file âm thanh giọng nữ do máy chủ tạo (api_tts)
   → giọng nữ Google → giọng nữ của máy. */
(function (g) {
  var ss = g.speechSynthesis;
  if (!ss || !g.SpeechSynthesisUtterance) { g.HVOICE = { pick: function () { return null; }, good: function () { return false; }, prefetch: function () {} }; return; }
  var PREF = [
    /jenny.*natural/i, /aria.*natural/i, /michelle.*natural/i, /emma.*natural/i, /ava.*natural/i, /ana.*natural/i,
    /(jenny|aria|michelle|emma|ava).*(online|neural)/i,
    /^google us english/i,
    /ava \((premium|enhanced)\)/i, /samantha \((premium|enhanced)\)/i, /allison \((premium|enhanced)\)/i, /zoe \((premium|enhanced)\)/i,
    /^samantha/i, /^ava\b/i, /^allison/i, /^susan/i, /^zoe\b/i, /^nicky/i,
    /en-us-x-(sfg|tpf|iob|iog)/i
  ];
  var MALE = /david|mark\b|guy|daniel|alex\b|fred|aaron|rishi|\btom\b|eric|christopher|roger|steffan|brian|andrew|ryan|davis|tony|jason|male|en-us-x-(tpd|iom|tpc|iol)/i;
  var cache = null, cacheGood = false;
  function choose() {
    var vs = [];
    try { vs = ss.getVoices() || []; } catch (e) {}
    cacheGood = false;
    if (!vs.length) return null;
    var us = vs.filter(function (v) { return /^en[-_]US/i.test(v.lang); });
    for (var i = 0; i < PREF.length; i++)
      for (var j = 0; j < us.length; j++) if (PREF[i].test(us[j].name) && !MALE.test(us[j].name)) { cacheGood = true; return us[j]; }
    var fem = us.filter(function (v) { return !MALE.test(v.name); });
    if (fem.length) return fem[0];
    var en = vs.filter(function (v) { return /^en/i.test(v.lang) && !MALE.test(v.name); });
    return en[0] || us[0] || null;
  }
  function pick() { if (!cache) cache = choose(); return cache; }
  try { ss.addEventListener('voiceschanged', function () { cache = null; pick(); }); } catch (e) {}
  pick();

  /* ---- Âm thanh giọng nữ từ máy chủ (dùng api_tts của trang chính, kể cả khi game nằm trong khung) ---- */
  function host() {
    try { if (typeof g.api === 'function' && g.TTS_CACHE && typeof g.prefetchTTS === 'function') return g; } catch (e) {}
    try { var p = g.parent; if (p && p !== g && typeof p.api === 'function' && p.TTS_CACHE && typeof p.prefetchTTS === 'function') return p; } catch (e) {}
    return null;
  }
  function key(t) { return String(t || '').trim().toLowerCase(); }
  var AUD = null, tok = 0, cloudBad = 0;
  var orig = ss.speak.bind(ss), origCancel = ss.cancel.bind(ss);
  function stopAud() { tok++; if (AUD) { try { AUD.pause(); } catch (e) {} AUD = null; } }
  ss.cancel = function () { stopAud(); return origCancel(); };
  function rateOf(u) { var r = Number(u.rate) || 1; return r < 0.6 ? 0.72 : (r > 0.9 ? 0.92 : Math.max(0.72, r)); }
  function playSrc(src, u, onFail) {
    var a = new Audio(src);
    a.setAttribute('playsinline', '');
    try { a.preservesPitch = true; } catch (e) {}
    a.playbackRate = rateOf(u);
    var failed = false;
    function fail() { if (failed) return; failed = true; if (AUD === a) AUD = null; onFail(); }
    a.onplay = function () { try { u.onstart && u.onstart({ type: 'start' }); } catch (e) {} };
    a.onended = function () { if (AUD === a) AUD = null; try { u.onend && u.onend({ type: 'end' }); } catch (e) {} };
    a.onerror = fail;
    AUD = a;
    var p = a.play(); if (p && p.catch) p.catch(fail);
  }
  function googleUrl(t) { return 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en-US&q=' + encodeURIComponent(t.slice(0, 190)); }
  function speakCloud(u) {
    var txt = String(u.text || '').trim();
    if (!txt) return false;
    stopAud(); try { origCancel(); } catch (e) {}
    var my = tok;
    var system = function () { if (my !== tok) return; cloudBad++; try { orig(u); } catch (e) {} };
    var google = function () { if (my !== tok) return; playSrc(googleUrl(txt), u, system); };
    var h = host();
    if (h) {
      var src = h.TTS_CACHE[key(txt)];
      if (src) { playSrc(src, u, google); return true; }
      var settled = false;
      var timer = setTimeout(function () { if (!settled) { settled = true; google(); } }, 4500);
      h.prefetchTTS([txt]).then(function () {
        clearTimeout(timer);
        if (settled || my !== tok) return; settled = true;
        var s = h.TTS_CACHE[key(txt)];
        if (s) playSrc(s, u, google); else google();
      });
      return true;
    }
    google();
    return true;
  }

  var VI = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;
  ss.speak = function (u) {
    try {
      var lang = String(u.lang || '');
      if ((lang === '' || /^en/i.test(lang)) && !VI.test(String(u.text || ''))) {
        var v = pick();
        u.pitch = 1.18;                                   // tông vừa–cao, vui tươi
        var r = Number(u.rate) || 1;
        u.rate = r < 0.6 ? 0.6 : (r > 0.9 ? 0.88 : r);    // chậm → vừa
        if (typeof u.text === 'string' && u.text.length > 40) u.text = u.text.replace(/\s*([,;:])\s*/g, '$1 ');
        if (!cacheGood && cloudBad < 3 && g.Audio) { if (speakCloud(u)) return; }
        stopAud();
        if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = 'en-US'; }
      }
    } catch (e) {}
    return orig(u);
  };
  function prefetch(list) {
    if (cacheGood) return;
    var h = host(); if (!h) return;
    var arr = (list || []).map(function (x) { return String((x && (x.w || x.en || x.word)) || x || '').trim(); }).filter(Boolean).slice(0, 40);
    if (arr.length) try { h.prefetchTTS(arr); } catch (e) {}
  }
  // Game nhận danh sách từ → tải sẵn âm thanh để đọc ngay
  try { g.addEventListener('message', function (ev) { var d = ev && ev.data; if (d && d.type === 'LOAD_HANNAH_TOPIC') prefetch(d.words); }); } catch (e) {}
  g.HVOICE = { pick: pick, good: function () { pick(); return !!cache && cacheGood; }, prefetch: prefetch };
})(window);
