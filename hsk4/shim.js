/* HSK 4 · cầu nối lưu trữ + AI chấm cho hoc.ieltshannah.com/hsk4
   - Thay cho window.claude của bản chạy trong Claude: db (Google Sheet qua Apps Script), sample (Gemini qua Apps Script)
   - Đăng nhập bằng PIN; lưu nháp trên máy, tự đồng bộ lên Sheet. */
(function(){
  if (window.__hskShim) return; window.__hskShim = true;
  var CFG = window.HSK_CONFIG || {};
  if(!CFG.API || /^__/.test(CFG.API)) CFG.API = "";
  var LS = {
    get: function(k, d){ try{ var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v) }catch(e){ return d } },
    set: function(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)) }catch(e){} }
  };
  var COLS = ["progress","errors","days","words","results"];
  var api = function(){ return CFG.API || LS.get("hsk4_api","") };
  var pin = function(){ return LS.get("hsk4_pin","") };

  function call(action, payload){
    var body = Object.assign({action: action, pin: pin()}, payload || {});
    return fetch(api(), {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"}, body: JSON.stringify(body), redirect:"follow"})
      .then(function(r){ return r.json() })
      .then(function(j){ if(!j || j.ok === false){ var e = new Error((j && j.error) || "Lỗi máy chủ"); e.code = (j && j.code) || "server"; throw e } return j });
  }
  window.HSK_API_CALL = call;

  /* ---------- trạng thái lưu (góc dưới) ---------- */
  var badge;
  function status(txt, kind){
    if(!badge){ badge = document.createElement("div"); badge.id = "hsk-sync";
      badge.style.cssText = "position:fixed;right:10px;bottom:10px;z-index:9999;font:500 12px/1.2 system-ui,sans-serif;padding:6px 10px;border-radius:14px;background:#16201Bcc;color:#fff;pointer-events:none;transition:opacity .4s";
      (document.body || document.documentElement).appendChild(badge) }
    badge.textContent = txt; badge.style.opacity = "1"; badge.style.background = kind === "err" ? "#B0281Ccc" : "#16201Bcc";
    clearTimeout(status._t); if(kind === "ok") status._t = setTimeout(function(){ badge.style.opacity = "0" }, 1800);
  }

  /* ---------- đăng nhập PIN ---------- */
  var readyResolve; var ready = new Promise(function(r){ readyResolve = r });
  function loginUI(msg){
    var ov = document.createElement("div");
    ov.style.cssText = "position:fixed;inset:0;z-index:10000;background:#F4F6F3;display:flex;align-items:center;justify-content:center;padding:20px;font-family:'Be Vietnam Pro',system-ui,sans-serif;color:#16201B";
    var needApi = !CFG.API;
    ov.innerHTML = '<form style="background:#fff;border:1px solid #D6DDD7;border-radius:14px;padding:24px;max-width:380px;width:100%;display:flex;flex-direction:column;gap:12px;box-shadow:0 10px 30px #0001">'
      + '<div style="display:flex;gap:10px;align-items:center"><div style="width:42px;height:42px;border-radius:10px;background:#1D6B50;color:#fff;display:grid;place-items:center;font:700 24px \'Noto Serif SC\',serif">汉</div><div><div style="font-size:12px;color:#5B6862">hoc.ieltshannah.com</div><b style="font-size:18px">HSK 4 mỗi ngày</b></div></div>'
      + (needApi ? '<label style="font-size:13px;font-weight:600">Link Apps Script (…/exec)<input name="api" required placeholder="https://script.google.com/macros/s/…/exec" style="display:block;width:100%;margin-top:4px;padding:10px;border:1.5px solid #16201B;border-radius:8px;font:15px system-ui" value="'+(LS.get("hsk4_api","")||"")+'"></label>' : '')
      + '<label style="font-size:13px;font-weight:600">Mã PIN<input name="pin" required inputmode="numeric" type="password" autocomplete="current-password" style="display:block;width:100%;margin-top:4px;padding:10px;border:1.5px solid #16201B;border-radius:8px;font:18px system-ui;letter-spacing:.2em"></label>'
      + '<button style="min-height:46px;border:0;border-radius:9px;background:#1D6B50;color:#fff;font:600 15px system-ui;cursor:pointer">Vào học</button>'
      + '<div data-m style="font-size:13px;color:#B0281C;min-height:1em">'+(msg||"")+'</div></form>';
    document.body.appendChild(ov);
    var f = ov.querySelector("form");
    f.addEventListener("submit", function(e){
      e.preventDefault(); var m = ov.querySelector("[data-m]"); m.style.color = "#5B6862"; m.textContent = "Đang kiểm tra…";
      if(needApi) LS.set("hsk4_api", f.api.value.trim());
      LS.set("hsk4_pin", f.pin.value.trim());
      call("ping").then(function(){ ov.remove(); readyResolve(true) })
        .catch(function(err){ m.style.color = "#B0281C"; m.textContent = err.code === "pin" ? "Sai mã PIN." : ("Chưa kết nối được: " + err.message) });
    });
  }
  function start(){
    if(api() && pin()){ readyResolve(true); return }
    loginUI("");
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  window.HSK_LOGOUT = function(){ try{ localStorage.removeItem("hsk4_pin") }catch(e){} location.reload() };

  /* ---------- kho dữ liệu: bộ nhớ đệm + hàng đợi ghi ---------- */
  var store = LS.get("hsk4_cache", null) || {};
  COLS.forEach(function(c){ store[c] = store[c] || {} });
  var queue = LS.get("hsk4_q", []);
  var listeners = {};
  var loadedP = null;
  function persist(){ LS.set("hsk4_cache", store); LS.set("hsk4_q", queue) }
  function emit(col){ (listeners[col] || []).forEach(function(l){ try{ l.fire() }catch(e){} }) }
  function load(){
    if(loadedP) return loadedP;
    loadedP = ready.then(function(){ return call("load", {cols: COLS}) }).then(function(j){
      var d = j.data || {};
      COLS.forEach(function(c){ store[c] = d[c] || {} });
      // áp lại các thay đổi chưa gửi được
      queue.forEach(applyLocal);
      persist(); COLS.forEach(emit); flush();
      return true;
    }).catch(function(e){
      if(e.code === "pin"){ try{ localStorage.removeItem("hsk4_pin") }catch(_){} loginUI("Mã PIN đã đổi, chị nhập lại nhé."); }
      status("Đang dùng dữ liệu trên máy (chưa kết nối được Sheet)", "err");
      return false;
    });
    return loadedP;
  }
  function applyLocal(op){
    var c = store[op.col] = store[op.col] || {};
    if(op.op === "set") c[op.id] = op.data;
    else if(op.op === "update") c[op.id] = Object.assign({}, c[op.id] || {}, op.data);
    else if(op.op === "delete") delete c[op.id];
  }
  var flushing = false, flushT = null;
  function schedule(){ clearTimeout(flushT); flushT = setTimeout(flush, 700) }
  function flush(){
    if(flushing || !queue.length) return;
    flushing = true; var ops = queue.slice(0, 40);
    status("Đang lưu…");
    call("batch", {ops: ops}).then(function(){
      queue = queue.slice(ops.length); persist(); flushing = false;
      if(queue.length) flush(); else status("Đã lưu ✓", "ok");
    }).catch(function(e){
      flushing = false; status("Chưa lưu được — sẽ thử lại", "err");
      if(e.code === "pin"){ return }
      setTimeout(flush, 6000);
    });
  }
  window.addEventListener("online", flush);
  document.addEventListener("visibilitychange", function(){ if(document.visibilityState === "hidden") flush() });

  function write(op){ op.data = op.data == null ? op.data : JSON.parse(JSON.stringify(op.data)); applyLocal(op); queue.push(op); persist(); emit(op.col); schedule(); return Promise.resolve() }
  function genId(){ return Date.now().toString(36) + Math.random().toString(36).slice(2, 10) }

  function snapOf(col, q){
    var c = store[col] || {}; var arr = Object.keys(c).map(function(id){ return {id: id, v: c[id]} });
    if(q && q.order){ var f = q.order[0], dir = q.order[1] === "desc" ? -1 : 1;
      arr.sort(function(a, b){ var x = (a.v || {})[f], y = (b.v || {})[f]; return x === y ? 0 : (x > y ? dir : -dir) }) }
    if(q && q.lim) arr = arr.slice(0, q.lim);
    var docs = arr.map(function(o){ return {id: o.id, exists: true, data: function(){ return JSON.parse(JSON.stringify(o.v)) }} });
    return {docs: docs, size: docs.length, empty: !docs.length, forEach: function(fn){ docs.forEach(fn) }};
  }
  function docRef(col, id){
    return {
      id: id,
      set: function(data){ return write({op:"set", col:col, id:id, data:data}) },
      update: function(patch){ return write({op:"update", col:col, id:id, data:patch}) },
      delete: function(){ return write({op:"delete", col:col, id:id}) },
      get: function(){ return load().then(function(){ var v = (store[col] || {})[id]; return {id:id, exists: v != null, data: function(){ return v == null ? undefined : JSON.parse(JSON.stringify(v)) }} }) }
    };
  }
  function query(col, q){
    q = q || {};
    return {
      doc: function(id){ return docRef(col, id) },
      add: function(data){ var id = genId(); return write({op:"set", col:col, id:id, data:data}).then(function(){ return docRef(col, id) }) },
      orderBy: function(f, dir){ return query(col, Object.assign({}, q, {order:[f, dir]})) },
      limit: function(n){ return query(col, Object.assign({}, q, {lim:n})) },
      where: function(){ return query(col, q) },
      get: function(){ return load().then(function(){ return snapOf(col, q) }) },
      onSnapshot: function(cb, err){
        var l = {fire: function(){ cb(snapOf(col, q)) }};
        (listeners[col] = listeners[col] || []).push(l);
        var hasCache = Object.keys(store[col] || {}).length;
        if(hasCache) setTimeout(l.fire, 0);
        load().then(function(ok){ if(!ok && !hasCache) l.fire() });
        return function(){ listeners[col] = (listeners[col] || []).filter(function(x){ return x !== l }) };
      }
    };
  }
  var db = {
    collection: function(name){ return query(name) },
    doc: function(path){ var p = String(path).split("/"); return docRef(p[0], p.slice(1).join("/")) }
  };
  window.HSK_DB = db; window.HSK_STORE = function(){ return store };

  /* ---------- AI chấm bài (Gemini) ---------- */
  function parseJSON(t){
    if(t && typeof t === "object") return t;
    t = String(t || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
    try{ return JSON.parse(t) }catch(e){}
    var m = t.match(/[\[{][\s\S]*[\]}]/); if(m){ try{ return JSON.parse(m[0]) }catch(e){} }
    var er = new Error("AI trả lời không đúng dạng"); er.code = "bad_json"; throw er;
  }
  function toText(input){ return Array.isArray(input) ? input.map(function(m){ return (m.role === "assistant" ? "Trợ lý: " : "") + m.content }).join("\n\n") : String(input) }
  var sample = function(input, opts){
    return ready.then(function(){ return call("ai", {prompt: toText(input), json: false}) }).then(function(j){
      var r = {text: j.text || "", truncated: false}; if(opts && opts.onText) try{ opts.onText({text: r.text, delta: r.text}) }catch(e){} return r });
  };
  sample.json = function(input){
    return ready.then(function(){ return call("ai", {prompt: toText(input), json: true}) }).then(function(j){ return parseJSON(j.text) });
  };
  sample.limits = function(){ return Promise.resolve({images: false}) };

  var perms = {request: function(){ return Promise.resolve({sample:"granted", db:"granted"}) }, state: function(){ return Promise.resolve({sample:"granted", db:"granted"}) }, manage: function(){ return Promise.resolve() }};

  window.claude = {
    use: function(name){
      if(name === "db") return ready.then(function(){ load(); return db });
      if(name === "sample") return ready.then(function(){ return sample });
      if(name === "permissions") return Promise.resolve(perms);
      return Promise.resolve(null);
    }
  };

  /* ---------- thanh điều hướng chung ---------- */
  window.HSK_NAV = function(active){
    var links = [["home","index.html#","Hôm nay"],["sotay","sotay.html","Sổ tay từ vựng"],["loi","index.html#loi","Sổ lỗi"],["tiendo","index.html#tiendo","Tiến độ"]];
    var nav = document.createElement("nav"); nav.className = "hsk-nav"; nav.setAttribute("aria-label","Mục chính");
    links.forEach(function(l){ var a = document.createElement("a"); a.href = l[1]; a.textContent = l[2]; if(l[0] === active) a.setAttribute("aria-current","page"); nav.appendChild(a) });
    return nav;
  };
})();
