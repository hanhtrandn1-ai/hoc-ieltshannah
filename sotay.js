/* ===== SỔ TAY TỪ VỰNG CỦA TÔI (IELTS Hannah) ===== */
(function(){
  if(window.SOTAY) return;

  var SRS_DAYS = [1, 3, 7, 14, 30];
  var state = {
    open: false,
    tab: 'today', // 'add' | 'today' | 'quiz'
    selectedDate: todayStr(),
    remindedSession: false,
    // Flashcard session
    fcQueue: [],
    fcFlipped: false,
    fcDoneIds: {},
    // Quiz session
    quiz: null
  };

  function todayStr(){
    var d = new Date();
    var z = function(n){ return n < 10 ? '0' + n : '' + n; };
    return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
  }
  function addDays(dateStr, days){
    var p = String(dateStr || todayStr()).split('-');
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    d.setDate(d.getDate() + days);
    var z = function(n){ return n < 10 ? '0' + n : '' + n; };
    return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
  }
  function fmtDateVi(dateStr){
    var p = String(dateStr || '').split('-');
    return p.length === 3 ? (p[2] + '/' + p[1]) : dateStr;
  }
  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }
  function userKey(){
    if(typeof window.SOTAY_USER_KEY === 'function'){
      try{ return String(window.SOTAY_USER_KEY() || 'default'); }catch(e){}
    }
    return 'default';
  }
  function loadWords(){
    try{
      var raw = localStorage.getItem('sotay_words_v1_' + userKey());
      return raw ? (JSON.parse(raw) || []) : [];
    }catch(e){ return []; }
  }
  function saveWords(list){
    try{ localStorage.setItem('sotay_words_v1_' + userKey(), JSON.stringify(list)); }catch(e){}
  }
  function loadDayStats(){
    try{
      var raw = localStorage.getItem('sotay_stats_v1_' + userKey());
      return raw ? (JSON.parse(raw) || {}) : {};
    }catch(e){ return {}; }
  }
  function saveDayStats(stats){
    try{ localStorage.setItem('sotay_stats_v1_' + userKey(), JSON.stringify(stats)); }catch(e){}
  }
  function speak(text, rate){
    if(!text) return;
    try{
      if('speechSynthesis' in window){
        window.speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(String(text));
        u.lang = /[\u3400-\u9fff]/.test(String(text)) ? 'zh-CN' : 'en-US';
        u.rate = rate || 0.95;
        window.speechSynthesis.speak(u);
      }
    }catch(e){}
  }
  function isAllowed(){
    if(typeof window.SOTAY_ALLOW === 'function') return !!window.SOTAY_ALLOW();
    if(typeof window.SOTAY_ALLOW === 'boolean') return window.SOTAY_ALLOW;
    return true;
  }
  function dueWords(words){
    var t = todayStr();
    return words.filter(function(w){
      return (!w.nextReview || w.nextReview <= t) && w.lastReviewed !== t;
    });
  }
  function todayChecklistWords(words){
    var t = todayStr();
    return words.filter(function(w){
      return w.date === t || (!w.nextReview || w.nextReview <= t) || w.lastReviewed === t;
    });
  }

  /* ===== Auto Lookup (Hỗ trợ cả nhập Tiếng Anh & Tiếng Việt) ===== */
  function fetchJson(url){
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function(){ try{ ctrl.abort(); }catch(e){} }, 4500) : null;
    return fetch(url, ctrl ? { signal: ctrl.signal } : undefined)
      .then(function(r){ if(timer) clearTimeout(timer); if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); })
      .catch(function(err){ if(timer) clearTimeout(timer); throw err; });
  }
  function isVietnameseText(s){
    return /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(String(s||''));
  }
  function isChineseText(s){
    return /[\u3400-\u9fff]/.test(String(s||''));
  }
  function translateText(text, sl, tl){
    return fetchJson('https://translate.googleapis.com/translate_a/single?client=gtx&sl=' + sl + '&tl=' + tl + '&dt=t&q=' + encodeURIComponent(text))
      .then(function(data){
        if(data && data[0]){
          var out = '';
          for(var i=0;i<data[0].length;i++){ if(data[0][i] && data[0][i][0]) out += data[0][i][0]; }
          if(out.trim()) return out.trim();
        }
        throw new Error('empty');
      }).catch(function(){
        return fetchJson('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(text) + '&langpair=' + sl + '|' + tl)
          .then(function(d){
            if(d && d.responseData && d.responseData.translatedText) return String(d.responseData.translatedText).trim();
            return '';
          }).catch(function(){ return ''; });
      });
  }
  function lookupDictEn(enWord, res){
    var clean = String(enWord||'').trim().toLowerCase().replace(/^to\s+/,'');
    var head = clean.split(/\s+/)[0];
    return fetchJson('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(clean))
      .catch(function(){ return head && head !== clean ? fetchJson('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(head)) : null; })
      .then(function(arr){
        var e = arr && arr[0];
        if(!e) return;
        if(e.phonetic) res.ipa = e.phonetic;
        else if(e.phonetics){
          for(var i=0;i<e.phonetics.length;i++){
            if(e.phonetics[i].text){ res.ipa = e.phonetics[i].text; break; }
          }
        }
        if(e.meanings){
          for(var m=0;m<e.meanings.length && !res.example;m++){
            var defs = e.meanings[m].definitions || [];
            for(var d=0;d<defs.length;d++){
              if(defs[d].example){ res.example = defs[d].example; break; }
            }
          }
        }
      }).catch(function(){});
  }
  function lookupChineseZh(text){
    return fetchJson('https://translate.googleapis.com/translate_a/single?client=gtx&sl=zh-CN&tl=vi&dt=t&dt=rm&q=' + encodeURIComponent(text))
      .then(function(data){
        var vi = '', py = '';
        if(data && data[0]){
          for(var i=0;i<data[0].length;i++){
            var row = data[0][i];
            if(!row) continue;
            if(row[0]) vi += row[0];
            if(row[3]) py += (py ? ' ' : '') + String(row[3]).trim();
          }
        }
        return { vi: vi.trim(), pinyin: py.trim().toLowerCase() };
      }).catch(function(){ return { vi:'', pinyin:'' }; });
  }
  function lookupWord(rawInput){
    var text = String(rawInput || '').trim();
    var res = { word: text.toLowerCase(), ipa: '', vi: '', example: '' };
    var p;
    if(isChineseText(text)){
      res.word = text;
      p = lookupChineseZh(text).then(function(zh){
        if(zh.vi) res.vi = zh.vi;
        if(zh.pinyin) res.ipa = zh.pinyin;
        if(!res.vi) return translateText(text, 'zh-CN', 'vi').then(function(vi){ if(vi) res.vi = vi; }).catch(function(){});
      }).catch(function(){});
    } else if(isVietnameseText(text)){
      res.vi = text;
      p = translateText(text, 'vi', 'en').then(function(en){
        if(en && !isVietnameseText(en)){
          res.word = en.toLowerCase().replace(/[.!?]+$/,'').trim();
        }
        return lookupDictEn(res.word, res);
      }).catch(function(){});
    } else {
      res.word = text.toLowerCase();
      p = Promise.all([
        lookupDictEn(res.word, res),
        translateText(res.word, 'en', 'vi').then(function(vi){ if(vi) res.vi = vi; }).catch(function(){})
      ]);
    }
    return p.catch(function(){}).then(function(){
      if(!res.ipa) res.ipa = isChineseText(res.word) ? '' : '/' + res.word + '/';
      if(!res.vi) res.vi = '(chưa tra được nghĩa)';
      if(!res.example) res.example = isChineseText(res.word) ? '我今天学了「' + res.word + '」。' : 'I learned the phrase "' + res.word + '" today.';
      return res;
    });
  }

  /* ===== CSS Injection ===== */
  function injectStyles(){
    if(document.getElementById('sotay-css')) return;
    var css = [
      '@keyframes stPulse{0%,100%{box-shadow:0 8px 24px rgba(14,124,114,.35),0 0 0 0 rgba(20,184,166,.45)}50%{box-shadow:0 10px 28px rgba(14,124,114,.45),0 0 0 8px rgba(20,184,166,0)}}',
      '#st-fab{position:fixed;left:16px;bottom:16px;z-index:9990;background:linear-gradient(135deg,#0D9488 0%,#0E7C72 55%,#115E59 100%);color:#fff;border:1.5px solid rgba(255,255,255,.35);border-radius:18px;padding:9px 15px 9px 10px;font-family:inherit;cursor:pointer;box-shadow:0 10px 26px rgba(14,124,114,.38),inset 0 1px 0 rgba(255,255,255,.28);display:flex;align-items:center;gap:10px;transition:transform .18s ease,box-shadow .18s ease;text-align:left}',
      '#st-fab.has-due{animation:stPulse 2.6s infinite}',
      '#st-fab:hover{transform:translateY(-3px) scale(1.02);box-shadow:0 14px 32px rgba(14,124,114,.48),inset 0 1px 0 rgba(255,255,255,.35)}',
      '#st-fab:active{transform:translateY(-1px) scale(.99)}',
      '#st-fab .st-ico{width:36px;height:36px;border-radius:12px;background:linear-gradient(135deg,#FDE68A,#F59E0B);color:#78350F;display:grid;place-items:center;font-size:19px;box-shadow:0 3px 10px rgba(245,158,11,.35);flex:none}',
      '#st-fab .st-txt{display:flex;flex-direction:column;line-height:1.2}',
      '#st-fab .st-ttl{font-size:13.5px;font-weight:800;letter-spacing:.15px;display:flex;align-items:center;gap:6px}',
      '#st-fab .st-sub{font-size:11.5px;font-weight:500;color:#CCFBF1;margin-top:2px}',
      '#st-fab .st-bdg{background:#F59E0B;color:#fff;border-radius:999px;padding:1px 7px;font-size:11px;font-weight:800;box-shadow:0 2px 6px rgba(0,0,0,.2)}',
      '#st-remind{position:fixed;left:16px;bottom:82px;z-index:9989;max-width:320px;background:#FFFBEB;border:1.5px solid #F59E0B;border-radius:16px;padding:12px 14px;box-shadow:0 10px 28px rgba(0,0,0,.14);font-family:inherit;font-size:13.5px;color:#78350F}',
      '@media(max-width:520px){#st-fab{left:12px;bottom:12px;padding:8px 12px 8px 9px;border-radius:16px}#st-fab .st-ico{width:32px;height:32px;font-size:17px}#st-fab .st-ttl{font-size:13px}#st-fab .st-sub{font-size:11px}#st-remind{left:12px;right:12px;bottom:76px;max-width:none}}',
      '#st-modal{position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:12px;font-family:inherit}',
      '#st-box{background:#FFF8F0;width:100%;max-width:740px;max-height:92vh;border-radius:18px;box-shadow:0 20px 50px rgba(0,0,0,.25);display:flex;flex-direction:column;overflow:hidden;color:#1F2A33}',
      '#st-head{background:#0E7C72;color:#fff;padding:14px 18px;display:flex;align-items:center;justify-content:space-between;gap:10px}',
      '#st-tabs{display:flex;gap:6px;padding:10px 16px;background:#fff;border-bottom:1px solid #EDE2D6;flex-wrap:wrap}',
      '.st-tab{border:1.5px solid #EDE2D6;background:#fff;border-radius:999px;padding:7px 14px;font-size:13.5px;font-weight:700;cursor:pointer;color:#475569}',
      '.st-tab.on{background:#0E7C72;color:#fff;border-color:#0E7C72}',
      '#st-body{padding:16px;overflow-y:auto;flex:1}',
      '.st-card{background:#fff;border:1.5px solid #EDE2D6;border-radius:14px;padding:14px;margin-bottom:12px}',
      '.st-btn{background:#0E7C72;color:#fff;border:none;border-radius:10px;padding:9px 15px;font-weight:700;font-size:14px;cursor:pointer;display:inline-flex;align-items:center;gap:6px}',
      '.st-btn:disabled{opacity:.6;cursor:not-allowed}',
      '.st-btn.soft{background:#D7F1EC;color:#0E7C72}',
      '.st-btn.warn{background:#FEE2E2;color:#B91C1C}',
      '.st-btn.ok{background:#D1FAE5;color:#065F46}',
      '.st-btn.accent{background:#F0604D;color:#fff}',
      '.st-inp{width:100%;padding:9px 12px;border:1.5px solid #CBD5E1;border-radius:10px;font:inherit;font-size:14.5px;background:#fff}',
      '.st-fc{background:#fff;border:2px solid #0E7C72;border-radius:18px;padding:28px 20px;text-align:center;cursor:pointer;min-height:210px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;box-shadow:0 8px 24px rgba(14,124,114,.1);user-select:none}',
      '.st-fc-word{font-size:34px;font-weight:800;color:#0E7C72;letter-spacing:.3px}',
      '.st-chk-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-bottom:1px solid #F1F5F9;font-size:14px}',
      '.st-chk-row:last-child{border-bottom:none}',
      '.st-chk-row.done .st-w{text-decoration:line-through;color:#94A3B8}',
      '.st-qopt{display:block;width:100%;text-align:left;padding:9px 12px;border:1.5px solid #E2E8F0;border-radius:10px;background:#fff;margin-top:6px;cursor:pointer;font-size:14px}',
      '.st-qopt.sel{border-color:#0E7C72;background:#D7F1EC;font-weight:700}',
      '.st-qopt.ok{border-color:#10B981;background:#D1FAE5;color:#065F46;font-weight:700}',
      '.st-qopt.bad{border-color:#EF4444;background:#FEE2E2;color:#991B1B}'
    ].join('\n');
    var el = document.createElement('style');
    el.id = 'sotay-css';
    el.textContent = css;
    document.head.appendChild(el);
  }

  /* ===== Floating Button & Reminder ===== */
  function renderFab(){
    injectStyles();
    var oldFab = document.getElementById('st-fab');
    var oldRem = document.getElementById('st-remind');
    if(!isAllowed()){
      if(oldFab) oldFab.remove();
      if(oldRem) oldRem.remove();
      return;
    }
    var words = loadWords();
    var due = dueWords(words);
    if(!oldFab){
      oldFab = document.createElement('button');
      oldFab.id = 'st-fab';
      oldFab.onclick = function(){ openModal(); };
      document.body.appendChild(oldFab);
    }
    oldFab.className = due.length ? 'has-due' : '';
    var subText = due.length ? ('Cần ôn ' + due.length + ' từ hôm nay') : (words.length ? ('Đã lưu ' + words.length + ' từ · Ôn tập') : 'Lưu từ mới & ôn tập');
    oldFab.innerHTML = '<span class="st-ico">📓</span>' +
      '<span class="st-txt">' +
      '<span class="st-ttl">Sổ Tay Từ Vựng' + (due.length ? '<span class="st-bdg">' + due.length + '</span>' : '') + '</span>' +
      '<span class="st-sub">' + esc(subText) + '</span>' +
      '</span>';

    if(due.length && !state.remindedSession && !state.open && !oldRem){
      state.remindedSession = true;
      var rem = document.createElement('div');
      rem.id = 'st-remind';
      rem.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">' +
        '<div><b>📌 Từ vựng cần ôn hôm nay</b><div style="margin-top:3px">Bạn có <b>' + due.length + ' từ</b> đến hạn ôn tập trong Sổ Tay Từ Vựng Của Tôi!</div></div>' +
        '<button id="st-rem-x" style="border:none;background:none;font-size:16px;cursor:pointer;color:#92400E">✕</button></div>' +
        '<div style="margin-top:8px"><button class="st-btn" id="st-rem-go" style="padding:6px 12px;font-size:13px">Ôn ngay →</button></div>';
      document.body.appendChild(rem);
      document.getElementById('st-rem-x').onclick = function(){ rem.remove(); };
      document.getElementById('st-rem-go').onclick = function(){ rem.remove(); state.tab = 'today'; openModal(); };
    }
  }

  var _bfRunning = false;
  function backfillChinesePinyin(){
    if(_bfRunning) return;
    var words = loadWords();
    var todo = words.filter(function(w){ return isChineseText(w.word) && (!w.ipa || w.ipa === '(Tiếng Trung)'); });
    if(!todo.length) return;
    _bfRunning = true;
    Promise.all(todo.map(function(w){
      return lookupChineseZh(w.word).then(function(zh){
        if(zh && zh.pinyin) w.ipa = zh.pinyin;
      }).catch(function(){});
    })).then(function(){
      _bfRunning = false;
      saveWords(words);
      if(state.fcQueue && state.fcQueue.length){
        state.fcQueue.forEach(function(q){
          var m = words.find(function(x){ return x.id === q.id; });
          if(m && m.ipa) q.ipa = m.ipa;
        });
      }
      if(state.open) renderModal();
    });
  }
  function openModal(){
    state.open = true;
    var rem = document.getElementById('st-remind');
    if(rem) rem.remove();
    initFlashcardQueue();
    renderModal();
    backfillChinesePinyin();
  }
  function closeModal(){
    state.open = false;
    var m = document.getElementById('st-modal');
    if(m) m.remove();
    renderFab();
  }

  /* ===== Flashcard Queue (Spaced Repetition) ===== */
  function initFlashcardQueue(){
    var words = loadWords();
    var due = dueWords(words);
    state.fcQueue = due.slice();
    state.fcFlipped = false;
    state.fcDoneIds = {};
  }

  function renderModal(){
    var m = document.getElementById('st-modal');
    if(!m){
      m = document.createElement('div');
      m.id = 'st-modal';
      document.body.appendChild(m);
    }
    var words = loadWords();
    var dueCount = dueWords(words).length;
    m.innerHTML = '<div id="st-box">' +
      '<div id="st-head"><div style="font-weight:800;font-size:17px">📓 Sổ Tay Từ Vựng Của Tôi</div>' +
      '<button id="st-close" style="background:rgba(255,255,255,.2);border:none;color:#fff;border-radius:8px;padding:5px 10px;cursor:pointer;font-weight:700">✕ Đóng</button></div>' +
      '<div id="st-tabs">' +
      '<button class="st-tab ' + (state.tab==='today'?'on':'') + '" data-sttab="today">🃏 Hôm nay (' + dueCount + ')</button>' +
      '<button class="st-tab ' + (state.tab==='add'?'on':'') + '" data-sttab="add">➕ Thêm từ mới</button>' +
      '<button class="st-tab ' + (state.tab==='quiz'?'on':'') + '" data-sttab="quiz">🎯 Bài tập</button>' +
      '</div>' +
      '<div id="st-body"></div></div>';

    document.getElementById('st-close').onclick = closeModal;
    m.onclick = function(e){ if(e.target === m) closeModal(); };
    var tabs = m.querySelectorAll('[data-sttab]');
    for(var i=0; i<tabs.length; i++){
      tabs[i].onclick = function(){
        state.tab = this.getAttribute('data-sttab');
        if(state.tab === 'today') initFlashcardQueue();
        renderModal();
      };
    }
    var body = document.getElementById('st-body');
    if(state.tab === 'add') renderAddTab(body);
    else if(state.tab === 'today') renderTodayTab(body);
    else renderQuizTab(body);
  }

  /* ===== TAB 1: THÊM TỪ MỚI ===== */
  function renderAddTab(body){
    var words = loadWords();
    var dateWords = words.filter(function(w){ return w.date === state.selectedDate; }).slice().reverse();
    var recentWords = words.slice(-8).reverse();
    function renderWordRow(w, showDate){
      return '<div class="st-chk-row"><div><b>' + esc(w.word) + '</b> <span style="color:#64748B;font-size:13px">' + esc(w.ipa) + '</span> — <span>' + esc(w.vi) + '</span>' +
        (showDate ? ' <span style="font-size:11.5px;color:#0E7C72;background:#E6F7F5;padding:1px 6px;border-radius:6px">' + fmtDateVi(w.date) + '</span>' : '') +
        '<div style="font-size:12.5px;color:#64748B;font-style:italic">' + esc(w.example) + '</div></div>' +
        '<div style="display:flex;gap:6px;flex-shrink:0">' +
        '<button class="st-btn soft" data-stspeak="' + esc(w.word) + '" style="padding:5px 9px;font-size:12.5px" title="Nghe phát âm">🔊</button>' +
        '<button class="st-btn soft" data-stdel="' + esc(w.id) + '" style="padding:5px 9px;font-size:12.5px;color:#DC2626" title="Xoá từ này">🗑️</button>' +
        '</div></div>';
    }
    body.innerHTML = '<div class="st-card">' +
      '<div style="font-weight:700;margin-bottom:6px">Gõ từ tiếng Anh, tiếng Trung hoặc tiếng Việt (mỗi dòng 1 từ hoặc cách nhau bằng dấu phẩy):</div>' +
      '<textarea id="st-words-in" class="st-inp" rows="3" placeholder="Ví dụ: apple, banana hoặc 经验, 坚持 hoặc chứng kiến"></textarea>' +
      '<div style="display:flex;gap:10px;align-items:center;margin-top:10px;flex-wrap:wrap">' +
      '<label style="font-size:13.5px;font-weight:700">Ngày học: <input type="date" id="st-date-in" class="st-inp" style="width:auto;display:inline-block" value="' + esc(state.selectedDate) + '"></label>' +
      '<button class="st-btn" id="st-save-btn">💾 Lưu và tra nghĩa</button>' +
      '</div><div id="st-add-msg" style="margin-top:8px;font-size:13.5px;color:#0E7C72">' + (state.lastAddMsg ? esc(state.lastAddMsg) : '') + '</div></div>' +
      '<div class="st-card"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px">' +
      '<b>📚 Từ đã lưu ngày ' + fmtDateVi(state.selectedDate) + ' (' + dateWords.length + ' từ)</b>' +
      (dateWords.length ? '<button class="st-btn accent" id="st-go-quiz-day">🎯 Làm 3 bài tập cho ngày này</button>' : '') +
      '</div>' +
      (dateWords.length ? dateWords.map(function(w){ return renderWordRow(w, false); }).join('') : '<div style="color:#64748B;font-size:13.5px">Chưa có từ nào trong ngày này.</div>') +
      '</div>' +
      (recentWords.length ? '<div class="st-card"><div style="font-weight:700;margin-bottom:8px">🕒 Danh sách từ vừa nhập gần đây (' + recentWords.length + ' từ)</div>' +
      recentWords.map(function(w){ return renderWordRow(w, true); }).join('') + '</div>' : '');

    state.lastAddMsg = '';
    document.getElementById('st-date-in').onchange = function(){
      state.selectedDate = this.value || todayStr();
      renderAddTab(body);
    };
    if(document.getElementById('st-go-quiz-day')){
      document.getElementById('st-go-quiz-day').onclick = function(){
        state.quiz = null;
        state.tab = 'quiz';
        renderModal();
      };
    }
    var spBtns = body.querySelectorAll('[data-stspeak]');
    for(var i=0;i<spBtns.length;i++){
      spBtns[i].onclick = function(){ speak(this.getAttribute('data-stspeak')); };
    }
    var delBtns = body.querySelectorAll('[data-stdel]');
    for(var k=0;k<delBtns.length;k++){
      delBtns[k].onclick = function(){
        var delId = this.getAttribute('data-stdel');
        var list = loadWords().filter(function(w){ return w.id !== delId; });
        saveWords(list);
        initFlashcardQueue();
        renderAddTab(body);
        renderFab();
      };
    }
    document.getElementById('st-save-btn').onclick = function(){
      var raw = document.getElementById('st-words-in').value;
      var items = raw.split(/[\n,;]+/).map(function(s){ return s.trim(); }).filter(Boolean);
      var uniq = [], seen = {};
      items.forEach(function(w){ var key = w.toLowerCase(); if(!seen[key]){ seen[key]=1; uniq.push(w); } });
      if(!uniq.length){ alert('Bạn hãy nhập ít nhất 1 từ vựng nhé.'); return; }
      var btn = this; btn.disabled = true; btn.textContent = '⏳ Đang tra nghĩa & lưu…';
      var msg = document.getElementById('st-add-msg');
      msg.textContent = 'Đang tra IPA, nghĩa tiếng Việt và ví dụ cho ' + uniq.length + ' từ…';
      Promise.all(uniq.map(lookupWord)).then(function(results){
        var list = loadWords();
        var dt = state.selectedDate || todayStr();
        results.forEach(function(r){
          var idx = -1;
          for(var j=0;j<list.length;j++){ if(list[j].word===r.word && list[j].date===dt){ idx=j; break; } }
          var entry = {
            id: r.word + '_' + dt,
            word: r.word,
            ipa: r.ipa,
            vi: r.vi,
            example: r.example,
            date: dt,
            srsLevel: 0,
            nextReview: dt,
            lastReviewed: ''
          };
          if(idx >= 0) list[idx] = entry;
          else list.push(entry);
        });
        saveWords(list);
        state.lastAddMsg = '✅ Đã lưu và tra nghĩa ' + results.length + ' từ mới!';
        initFlashcardQueue();
        renderAddTab(body);
        renderFab();
      }).catch(function(){
        btn.disabled = false;
        btn.textContent = '💾 Lưu và tra nghĩa';
        msg.textContent = '⚠️ Có lỗi kết nối khi tra từ, vui lòng thử lại.';
      });
    };
  }

  /* ===== TAB 2: HÔM NAY (FLASHCARD + SPACED REPETITION + CHECKLIST) ===== */
  function renderTodayTab(body){
    var words = loadWords();
    var checklist = todayChecklistWords(words);
    var cur = state.fcQueue[0];

    var cardHtml = '';
    if(!words.length){
      cardHtml = '<div class="st-card" style="text-align:center;padding:24px"><div style="font-size:32px">📓</div><b>Sổ tay chưa có từ nào</b><div style="color:#64748B;font-size:13.5px;margin:6px 0 12px">Bấm sang tab "➕ Thêm từ mới" để thêm từ vựng hôm nay nhé!</div><button class="st-btn" id="st-to-add">➕ Thêm từ mới ngay</button></div>';
    } else if(!cur){
      cardHtml = '<div class="st-card" style="text-align:center;padding:24px;background:#ECFDF5;border-color:#10B981"><div style="font-size:34px">🎉</div><b style="color:#065F46;font-size:17px">Bạn đã ôn xong toàn bộ từ vựng hôm nay!</b><div style="color:#047857;font-size:13.5px;margin-top:4px">Các từ sẽ tự động quay lại đúng lịch Spaced Repetition (1 → 3 → 7 → 14 → 30 ngày).</div></div>';
    } else {
      cardHtml = '<div style="display:flex;justify-content:space-between;font-size:13px;color:#64748B;margin-bottom:6px"><span>Còn lại trong lượt: <b>' + state.fcQueue.length + '</b> thẻ</span><span>Phím tắt: <b>Space</b> lật · <b>←</b> Quên · <b>→</b> Nhớ</span></div>' +
        '<div class="st-fc" id="st-fc-card">' +
        (!state.fcFlipped
          ? '<div class="st-fc-word">' + esc(cur.word) + '</div><button class="st-btn soft" id="st-fc-spk1">🔊 Nghe phát âm</button><div style="font-size:12.5px;color:#94A3B8;margin-top:6px">Chạm vào thẻ (hoặc nhấn Space) để lật xem nghĩa</div>'
          : '<div style="font-size:22px;font-weight:800;color:#0E7C72">' + esc(cur.word) + ' <span style="font-size:15px;font-weight:500;color:#64748B">' + esc(cur.ipa) + '</span></div>' +
            '<div style="font-size:20px;font-weight:700;color:#1E293B">' + esc(cur.vi) + '</div>' +
            '<div style="font-size:14px;color:#475569;font-style:italic;max-width:520px">"' + esc(cur.example) + '"</div>' +
            '<div style="display:flex;gap:8px;margin-top:6px"><button class="st-btn soft" id="st-fc-spkw">🔊 Đọc từ</button><button class="st-btn soft" id="st-fc-spks">🔊 Đọc cả câu</button></div>') +
        '</div>' +
        '<div style="display:flex;gap:12px;justify-content:center;margin-top:12px">' +
        '<button class="st-btn warn" id="st-fc-forgot" style="min-width:130px;justify-content:center">← ❌ Quên</button>' +
        '<button class="st-btn ok" id="st-fc-known" style="min-width:130px;justify-content:center">✅ Nhớ →</button>' +
        '</div>';
    }

    var chkHtml = '<div class="st-card" style="margin-top:14px"><b>📋 Checklist từ vựng hôm nay (' + checklist.length + ' từ)</b><div style="margin-top:8px">' +
      (checklist.length ? checklist.map(function(w){
        var isDone = w.lastReviewed === todayStr();
        return '<div class="st-chk-row ' + (isDone ? 'done' : '') + '"><div class="st-w">' + (isDone ? '✅ ' : '⬜ ') + '<b>' + esc(w.word) + '</b>' + (w.ipa ? ' <span style="color:#0E7C72;font-size:13px">' + esc(w.ipa) + '</span>' : '') + ' — ' + esc(w.vi) + '</div>' +
          '<span style="font-size:12px;color:#64748B">' + (w.nextReview ? ('Ôn lại: ' + fmtDateVi(w.nextReview)) : 'Hôm nay') + '</span></div>';
      }).join('') : '<div style="color:#64748B;font-size:13.5px">Chưa có từ nào cần ôn hôm nay.</div>') +
      '</div></div>';

    body.innerHTML = cardHtml + chkHtml;

    if(document.getElementById('st-to-add')){
      document.getElementById('st-to-add').onclick = function(){ state.tab='add'; renderModal(); };
    }
    var card = document.getElementById('st-fc-card');
    if(card){
      card.onclick = function(e){
        if(e.target && e.target.tagName === 'BUTTON') return;
        state.fcFlipped = !state.fcFlipped;
        renderTodayTab(body);
      };
    }
    if(document.getElementById('st-fc-spk1')) document.getElementById('st-fc-spk1').onclick = function(e){ e.stopPropagation(); speak(cur.word); };
    if(document.getElementById('st-fc-spkw')) document.getElementById('st-fc-spkw').onclick = function(e){ e.stopPropagation(); speak(cur.word); };
    if(document.getElementById('st-fc-spks')) document.getElementById('st-fc-spks').onclick = function(e){ e.stopPropagation(); speak(cur.example); };
    if(document.getElementById('st-fc-forgot')) document.getElementById('st-fc-forgot').onclick = function(){ fcAnswer(false); };
    if(document.getElementById('st-fc-known')) document.getElementById('st-fc-known').onclick = function(){ fcAnswer(true); };
  }

  function fcAnswer(known){
    if(!state.fcQueue.length) return;
    var cur = state.fcQueue.shift();
    var list = loadWords();
    var t = todayStr();
    for(var i=0;i<list.length;i++){
      if(list[i].id === cur.id){
        if(known){
          var lv = list[i].srsLevel || 0;
          var gap = SRS_DAYS[Math.min(lv, SRS_DAYS.length - 1)];
          list[i].srsLevel = lv + 1;
          list[i].nextReview = addDays(t, gap);
          list[i].lastReviewed = t;
        } else {
          list[i].srsLevel = 0;
          list[i].nextReview = t;
          state.fcQueue.push(list[i]);
        }
        break;
      }
    }
    saveWords(list);
    state.fcFlipped = false;
    var body = document.getElementById('st-body');
    if(body && state.tab === 'today') renderTodayTab(body);
    renderFab();
  }

  /* ===== TAB 3: BÀI TẬP 3 DẠNG + VÒNG LẶP < 70% ===== */
  function pickDistractors(targetWord, allWords, field, count){
    var pool = allWords.filter(function(w){ return w.word !== targetWord.word && w[field]; }).map(function(w){ return w[field]; });
    var fallback = field === 'vi' ? ['quả táo', 'cái bàn', 'quyển sách', 'niềm vui', 'ngôi nhà'] : ['apple', 'table', 'window', 'garden', 'market'];
    fallback.forEach(function(f){ if(f !== targetWord[field] && pool.indexOf(f) < 0) pool.push(f); });
    pool.sort(function(){ return Math.random() - 0.5; });
    var opts = [targetWord[field]];
    for(var i=0;i<pool.length && opts.length<count;i++){
      if(opts.indexOf(pool[i]) < 0) opts.push(pool[i]);
    }
    return opts.sort(function(){ return Math.random() - 0.5; });
  }

  function buildQuizRound(wordsSubset, allWords, roundNum){
    var questions = [];
    if(roundNum === 1){
      // Lượt 1: 3 bài (EN->VI, Listen->EN, Fill-in-blank example)
      wordsSubset.forEach(function(w){
        questions.push({ type:'en2vi', wordObj:w, prompt:w.word, opts:pickDistractors(w, allWords, 'vi', 4), ans:w.vi });
      });
      wordsSubset.forEach(function(w){
        questions.push({ type:'listen', wordObj:w, prompt:w.word, opts:pickDistractors(w, allWords, 'word', 4), ans:w.word });
      });
      wordsSubset.forEach(function(w){
        var re = new RegExp('\\b' + w.word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&') + '\\b', 'i');
        var blanked = re.test(w.example) ? w.example.replace(re, '_____') : (w.example + ' (Từ: _____)');
        questions.push({ type:'fill', wordObj:w, prompt:blanked, ans:w.word });
      });
    } else {
      // Lượt 2+: chỉ từ sai, đổi dạng (VI->EN và EN->VI)
      wordsSubset.forEach(function(w){
        questions.push({ type:'vi2en', wordObj:w, prompt:w.vi, opts:pickDistractors(w, allWords, 'word', 4), ans:w.word });
        questions.push({ type:'en2vi', wordObj:w, prompt:w.word, opts:pickDistractors(w, allWords, 'vi', 4), ans:w.vi });
      });
    }
    return { round: roundNum, questions: questions, answers: {}, submitted: false, pct: 0, wrongWords: [] };
  }

  function renderQuizTab(body){
    var words = loadWords();
    var dayWords = words.filter(function(w){ return w.date === state.selectedDate; });
    var stats = loadDayStats();
    var dayScores = stats[state.selectedDate] || [];

    var headHtml = '<div class="st-card"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">' +
      '<label style="font-size:14px;font-weight:700">Bài tập ngày: <input type="date" id="st-qdate" class="st-inp" style="width:auto;display:inline-block" value="' + esc(state.selectedDate) + '"></label>' +
      (dayScores.length ? '<div style="font-size:13.5px;font-weight:700;color:#0E7C72">📈 Tiến bộ: ' + dayScores.map(function(p, idx){ return 'Lượt ' + (idx+1) + ': ' + p + '%'; }).join(' → ') + '</div>' : '') +
      '</div></div>';

    if(!dayWords.length){
      body.innerHTML = headHtml + '<div class="st-card" style="text-align:center;color:#64748B">Ngày ' + fmtDateVi(state.selectedDate) + ' chưa có từ vựng nào. Hãy thêm từ ở tab "➕ Thêm từ mới" nhé!</div>';
      document.getElementById('st-qdate').onchange = function(){ state.selectedDate = this.value || todayStr(); state.quiz = null; renderQuizTab(body); };
      return;
    }

    if(!state.quiz) state.quiz = buildQuizRound(dayWords, words, 1);
    var qz = state.quiz;

    var qHtml = '<div class="st-card"><h3 style="margin:0 0 10px">' + (qz.round === 1 ? '📝 Lượt 1: 3 bài luyện tập (' + qz.questions.length + ' câu)' : '🔁 Lượt ' + qz.round + ': Ôn lại từ làm sai (đổi dạng câu hỏi)') + '</h3>';
    qz.questions.forEach(function(q, qi){
      var titleMap = {
        en2vi: 'Nhìn chữ tiếng Anh, chọn nghĩa đúng',
        listen: 'Nghe loa, chọn chữ tiếng Anh đúng',
        fill: 'Điền từ vào câu ví dụ',
        vi2en: 'Nhìn nghĩa tiếng Việt, chọn chữ tiếng Anh đúng'
      };
      qHtml += '<div style="padding:10px 0;border-top:1px solid #F1F5F9">' +
        '<div style="font-size:13px;color:#64748B">Câu ' + (qi+1) + ' · ' + titleMap[q.type] + '</div>';
      if(q.type === 'listen'){
        qHtml += '<div style="margin:6px 0"><button class="st-btn soft" data-qspk="' + esc(q.prompt) + '">🔊 Nghe từ</button></div>';
      } else {
        qHtml += '<div style="font-weight:700;font-size:16px;margin:4px 0">' + esc(q.prompt) + '</div>';
      }
      if(q.type === 'fill'){
        qHtml += '<input type="text" class="st-inp" data-qfill="' + qi + '" ' + (qz.submitted ? 'disabled' : '') + ' value="' + esc(qz.answers[qi] || '') + '" placeholder="Gõ từ tiếng Anh…">';
        if(qz.submitted){
          var okFill = String(qz.answers[qi]||'').trim().toLowerCase() === q.ans.toLowerCase();
          qHtml += '<div style="margin-top:4px;font-size:13px;color:' + (okFill ? '#065F46' : '#B91C1C') + '">' + (okFill ? '✅ Chính xác!' : '❌ Đáp án đúng: <b>' + esc(q.ans) + '</b>') + '</div>';
        }
      } else {
        q.opts.forEach(function(opt, oi){
          var cls = 'st-qopt';
          if(qz.submitted){
            if(opt === q.ans) cls += ' ok';
            else if(qz.answers[qi] === opt) cls += ' bad';
          } else if(qz.answers[qi] === opt){
            cls += ' sel';
          }
          qHtml += '<button class="' + cls + '" data-qopt="' + qi + '" data-val="' + esc(opt) + '" ' + (qz.submitted ? 'disabled' : '') + '>' + esc(opt) + '</button>';
        });
      }
      qHtml += '</div>';
    });

    if(!qz.submitted){
      qHtml += '<div style="margin-top:14px;text-align:center"><button class="st-btn accent" id="st-qsubmit">📩 Nộp bài &amp; Xem kết quả %</button></div>';
    } else {
      qHtml += '<div style="margin-top:14px;padding:14px;border-radius:12px;background:' + (qz.pct >= 70 ? '#ECFDF5' : '#FFF7ED') + ';border:1.5px solid ' + (qz.pct >= 70 ? '#10B981' : '#F97316') + '">' +
        '<div style="font-size:18px;font-weight:800;color:' + (qz.pct >= 70 ? '#065F46' : '#9A3412') + '">Bạn nhớ được ' + qz.pct + '%!</div>';
      if(qz.wrongWords.length){
        qHtml += '<div style="margin-top:8px;font-size:13.5px"><b>Các từ làm sai cần nghe lại:</b></div>';
        qz.wrongWords.forEach(function(w){
          qHtml += '<div class="st-chk-row"><div><b>' + esc(w.word) + '</b> ' + esc(w.ipa) + ' — ' + esc(w.vi) + '</div>' +
            '<button class="st-btn soft" data-qspk="' + esc(w.word) + '" style="padding:4px 10px;font-size:12.5px">🔊 Nghe lại</button></div>';
        });
      }
      if(qz.pct < 70 && qz.wrongWords.length){
        qHtml += '<div style="margin-top:10px"><button class="st-btn accent" id="st-qretry">🔁 Làm thêm 1 bài (chỉ các từ vừa sai)</button></div>';
      } else {
        qHtml += '<div style="margin-top:10px;color:#065F46;font-weight:700">🎉 Tuyệt vời! Bạn đã đạt từ 70% trở lên!</div>';
      }
      qHtml += '</div>';
    }
    qHtml += '</div>';

    body.innerHTML = headHtml + qHtml;

    document.getElementById('st-qdate').onchange = function(){ state.selectedDate = this.value || todayStr(); state.quiz = null; renderQuizTab(body); };
    var spks = body.querySelectorAll('[data-qspk]');
    for(var s=0;s<spks.length;s++){ spks[s].onclick = function(){ speak(this.getAttribute('data-qspk')); }; }
    var fills = body.querySelectorAll('[data-qfill]');
    for(var f=0;f<fills.length;f++){
      fills[f].oninput = function(){ qz.answers[+this.getAttribute('data-qfill')] = this.value; };
    }
    var opts = body.querySelectorAll('[data-qopt]');
    for(var o=0;o<opts.length;o++){
      opts[o].onclick = function(){
        if(qz.submitted) return;
        qz.answers[+this.getAttribute('data-qopt')] = this.getAttribute('data-val');
        renderQuizTab(body);
      };
    }
    if(document.getElementById('st-qsubmit')){
      document.getElementById('st-qsubmit').onclick = function(){
        var correct = 0, wrongMap = {}, wrongList = [];
        qz.questions.forEach(function(q, qi){
          var ans = String(qz.answers[qi] || '').trim().toLowerCase();
          var tgt = String(q.ans || '').trim().toLowerCase();
          if(ans === tgt){
            correct++;
          } else if(!wrongMap[q.wordObj.word]){
            wrongMap[q.wordObj.word] = 1;
            wrongList.push(q.wordObj);
          }
        });
        qz.submitted = true;
        qz.pct = Math.round((correct / (qz.questions.length || 1)) * 100);
        qz.wrongWords = wrongList;
        var st = loadDayStats();
        if(!st[state.selectedDate]) st[state.selectedDate] = [];
        st[state.selectedDate].push(qz.pct);
        saveDayStats(st);
        renderQuizTab(body);
      };
    }
    if(document.getElementById('st-qretry')){
      document.getElementById('st-qretry').onclick = function(){
        state.quiz = buildQuizRound(qz.wrongWords, words, qz.round + 1);
        renderQuizTab(body);
      };
    }
  }

  /* ===== Keyboard shortcuts for Flashcard (Space, Left, Right) ===== */
  window.addEventListener('keydown', function(e){
    if(!state.open || state.tab !== 'today') return;
    var tag = (e.target && e.target.tagName || '').toLowerCase();
    if(tag === 'input' || tag === 'textarea') return;
    if(!state.fcQueue.length) return;
    if(e.code === 'Space'){
      e.preventDefault();
      state.fcFlipped = !state.fcFlipped;
      var body = document.getElementById('st-body');
      if(body) renderTodayTab(body);
    } else if(e.key === 'ArrowLeft'){
      e.preventDefault();
      fcAnswer(false);
    } else if(e.key === 'ArrowRight'){
      e.preventDefault();
      fcAnswer(true);
    }
  });

  window.SOTAY = {
    refresh: renderFab,
    open: openModal
  };
  if(document.readyState === 'loading') window.addEventListener('DOMContentLoaded', renderFab);
  else renderFab();
})();
