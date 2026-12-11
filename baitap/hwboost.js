/* =====================================================================
   hwboost.js – Làm nổi bật BÀI TẬP VỀ NHÀ cho học viên & phụ huynh
   • Khung "📝 BÀI TẬP VỀ NHÀ" đầu trang: còn mấy bài chưa nộp, hạn, tiến độ tháng (≥ 5/8), chuỗi 🔥
   • Nút nổi "📝 Bài tập" góc màn hình (có số đỏ) khi còn bài chưa nộp
   • Bảng nhắc khi mở web (1 lần/ngày), số bài chưa làm trên tên tab & biểu tượng app
   Dùng chung hàm của index.html: S, W, hwDone(), dueState(), fmtDue(), esc(), modal(), store(), openAssignment()…
   ===================================================================== */
(function(){
'use strict';
var HB = window.HB = { wantWork:false };
var BASE_TITLE = document.title || 'Bài tập về nhà – IELTS Hannah';

/* chỉ bài của THÁNG đang xem (hwmonth.js) – không dồn bài tháng cũ */
function asg(){ if(typeof stuAsg==='function' && window.S && S.home) return stuAsg(); return (window.S && S.home && S.home.assignments) || []; }
function todoL(){ return asg().filter(function(a){ return !hwDone(a); }); }
function dueDays(a){
  if(!a || !a.dueDate) return null;
  var p=String(a.dueDate).split('-'), d=new Date(+p[0],+p[1]-1,+p[2]), t=new Date(); t.setHours(0,0,0,0);
  return Math.round((d-t)/864e5);
}
function sortTodo(l){
  return l.slice().sort(function(a,b){ var x=dueDays(a), y=dueDays(b); if(x==null) x=999; if(y==null) y=999; return (x-y) || String(a.createdAt||'').localeCompare(String(b.createdAt||'')); });
}
HB.todo=function(){ return sortTodo(todoL()); };
HB.first=function(){ return HB.todo()[0]||null; };
function dueText(a){
  var n=dueDays(a); if(n==null) return '';
  if(n<0) return '<b style="color:#B91C1C">quá hạn '+(-n)+' ngày</b>';
  if(n===0) return '<b style="color:#B45309">hạn hôm nay</b>';
  if(n===1) return '<b style="color:#B45309">hạn ngày mai</b>';
  return 'hạn '+fmtDue(a.dueDate)+' (còn '+n+' ngày)';
}
/* chuỗi bài nộp liên tiếp (tính từ bài mới nhất; bỏ qua bài mới chưa tới hạn) */
HB.streak=function(){
  var l=asg().slice().sort(function(a,b){ return String(b.createdAt||'').localeCompare(String(a.createdAt||'')); });
  var n=0, started=false;
  for(var i=0;i<l.length;i++){
    if(hwDone(l[i])){ n++; started=true; continue; }
    if(!started && dueState(l[i].dueDate)!=='late') continue;
    break;
  }
  return n;
};
/* tiến độ tháng khoá: lấy theo số buổi "m.s" trong tên bài, như quy ước 5/8 bài */
HB.month=function(){
  var arr=asg(), maxM=0, maxS=0;
  arr.forEach(function(a){ var m=String(a.title||'').match(/\b(\d{1,2})\.(\d)\b/); if(m){ var mn=+m[1], sn=+m[2]; if(mn>maxM||(mn===maxM&&sn>maxS)){ maxM=mn; maxS=sn; } } });
  var items=maxM?arr.filter(function(a){ return new RegExp('\\b'+maxM+'\\.\\d\\b').test(String(a.title||'')); }):arr.slice(0,8);
  return { m:maxM, s:maxS, total:Math.max(items.length,0), done:items.filter(hwDone).length };
};

/* ---------- CSS ---------- */
(function(){
  var css=
  '@keyframes hbPulse{0%{transform:scale(1);box-shadow:0 0 0 0 rgba(239,68,68,.55)}70%{transform:scale(1.04);box-shadow:0 0 0 14px rgba(239,68,68,0)}100%{transform:scale(1);box-shadow:0 0 0 0 rgba(239,68,68,0)}}'+
  '@keyframes hbWiggle{0%,100%{transform:rotate(0)}20%{transform:rotate(-12deg)}40%{transform:rotate(10deg)}60%{transform:rotate(-6deg)}80%{transform:rotate(4deg)}}'+
  '.hb-card{border-radius:20px;padding:16px 18px;margin:0 0 14px;color:#fff;background:linear-gradient(135deg,#F97316 0%,#EF4444 60%,#DB2777 100%);box-shadow:0 10px 26px rgba(239,68,68,.28);position:relative;overflow:hidden}'+
  '.hb-card.ok{background:linear-gradient(135deg,#10B981,#0E7C72);box-shadow:0 10px 26px rgba(16,185,129,.25)}'+
  '.hb-card:after{content:"";position:absolute;right:-30px;top:-30px;width:140px;height:140px;border-radius:50%;background:rgba(255,255,255,.12)}'+
  '.hb-top{display:flex;align-items:center;gap:12px;position:relative;z-index:1}'+
  '.hb-ic{font-size:40px;line-height:1;animation:hbWiggle 2.4s ease-in-out infinite}'+
  '.hb-tt{font-size:13px;font-weight:800;letter-spacing:.8px;opacity:.95;text-transform:uppercase}'+
  '.hb-big{font-size:22px;font-weight:900;line-height:1.25}'+
  '.hb-num{display:inline-flex;align-items:center;justify-content:center;min-width:38px;height:38px;padding:0 8px;border-radius:999px;background:#fff;color:#DC2626;font-size:24px;font-weight:900;margin:0 4px;vertical-align:middle}'+
  '.hb-list{position:relative;z-index:1;margin:10px 0 0;background:rgba(255,255,255,.16);border-radius:14px;padding:6px 10px}'+
  '.hb-it{display:flex;gap:8px;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px dashed rgba(255,255,255,.35);font-size:14px;cursor:pointer}.hb-it:last-child{border-bottom:0}'+
  '.hb-it .t{font-weight:700;min-width:0;overflow:hidden;text-overflow:ellipsis}.hb-it .d{font-size:12.5px;white-space:nowrap;background:#fff;color:#334155;border-radius:999px;padding:2px 8px}'+
  '.hb-go{position:relative;z-index:1;display:block;width:100%;margin-top:12px;border:0;border-radius:16px;padding:14px 16px;font-size:19px;font-weight:900;color:#DC2626;background:#fff;cursor:pointer;animation:hbPulse 1.8s infinite;font-family:inherit}'+
  '.hb-card.ok .hb-go{color:#0E7C72;animation:none}'+
  '.hb-row{position:relative;z-index:1;display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}'+
  '.hb-pill{background:rgba(255,255,255,.2);border-radius:999px;padding:4px 10px;font-size:13px;font-weight:700}'+
  '.hb-mon{position:relative;z-index:1;margin-top:12px;font-size:13px;font-weight:700}'+
  '.hb-bar{position:relative;height:12px;background:rgba(255,255,255,.3);border-radius:999px;margin-top:6px;overflow:visible}'+
  '.hb-bar i{display:block;height:100%;border-radius:999px;background:#FDE047}.hb-card.ok .hb-bar i{background:#fff}'+
  '.hb-bar b{position:absolute;top:-4px;width:3px;height:20px;background:#fff;border-radius:2px}'+
  '.hb-bar small{position:absolute;top:16px;font-size:11px;transform:translateX(-50%);white-space:nowrap}'+
  '.hb-fab{position:fixed;right:14px;bottom:18px;z-index:800;display:flex;align-items:center;gap:8px;border:0;border-radius:999px;padding:12px 18px 12px 14px;background:linear-gradient(135deg,#F97316,#EF4444);color:#fff;font-weight:900;font-size:16px;box-shadow:0 10px 24px rgba(239,68,68,.45);cursor:pointer;animation:hbPulse 1.8s infinite;font-family:inherit}'+
  '.hb-fab .n{position:absolute;top:-6px;right:-4px;min-width:24px;height:24px;border-radius:999px;background:#FDE047;color:#B91C1C;font-size:14px;display:flex;align-items:center;justify-content:center;border:2px solid #fff;padding:0 4px}'+
  '.hb-fab .s{display:block;font-size:11.5px;font-weight:700;opacity:.95}.hb-fab.up{bottom:96px;animation:none;opacity:.92}'+
  '.hb-side{display:block;margin:6px 0 4px;padding:9px 10px;border-radius:12px;background:linear-gradient(135deg,#F97316,#EF4444);color:#fff;font-weight:900;font-size:14px}'+
  '.hb-side.ok{background:linear-gradient(135deg,#10B981,#0E7C72)}'+
  '.hb-side .n{display:inline-block;background:#fff;color:#DC2626;border-radius:999px;padding:0 8px;margin-left:4px}'+
  '.hb-stat{display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:800;border-radius:999px;padding:3px 9px}'+
  '.hb-stat.todo{background:#FEE2E2;color:#B91C1C}.hb-stat.half{background:#FEF3C7;color:#92400E}.hb-stat.done{background:#DCFCE7;color:#166534}'+
  '.hb-strip{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;background:linear-gradient(135deg,#FFF7ED,#FEE2E2);border:2px solid #FCA5A5;border-radius:14px;padding:8px 12px;margin-bottom:12px;font-weight:800;color:#B91C1C}'+
  '.hb-strip button{border:0;border-radius:12px;padding:8px 14px;font-weight:900;background:#EF4444;color:#fff;cursor:pointer;font-family:inherit}'+
  '@media (max-width:520px){.hb-big{font-size:19px}.hb-fab{padding:11px 15px 11px 12px;font-size:15px}}';
  var s=document.createElement('style'); s.textContent=css; document.head.appendChild(s);
})();

/* ---------- nhãn trạng thái 1 bài ---------- */
HB.stat=function(a){
  if(hwDone(a)) return '<span class="hb-stat done">✅ Đã nộp</span>';
  if(a.partsDone>0) return '<span class="hb-stat half">🟡 Làm dở '+a.partsDone+'/'+a.partsTotal+' phần – nhớ nộp</span>';
  return '<span class="hb-stat todo">🔴 Chưa làm</span>';
};

/* ---------- khung BÀI TẬP VỀ NHÀ đầu trang ---------- */
HB.banner=function(){
  var td=HB.todo(), mo=HB.month(), sk=HB.streak();
  var late=td.filter(function(a){ return dueState(a.dueDate)==='late'; }).length;
  var monHtml='';
  if(mo.total && !window.HM){  // có hwmonth.js thì tổng kết tháng đã hiện ở thanh tháng
    var need=Math.max(0,5-mo.done), pct=Math.min(100,Math.round(mo.done/8*100));
    monHtml='<div class="hb-mon">📅 '+(mo.m?'Tháng thứ '+mo.m:'Tháng này')+': đã nộp <b>'+mo.done+'/8</b> bài · '+(need?'cần thêm <b>'+need+'</b> bài để đạt chuẩn 5/8':'✅ đã đạt chuẩn 5/8')+
      '<div class="hb-bar"><i style="width:'+pct+'%"></i><b style="left:62.5%"></b><small style="left:62.5%">chuẩn 5/8</small></div><div style="height:12px"></div></div>';
  }
  if(!td.length){
    return '<div class="hb-card ok"><div class="hb-top"><div class="hb-ic">🎉</div><div><div class="hb-tt">📝 Bài tập về nhà</div><div class="hb-big">Con đã nộp đủ bài rồi, giỏi quá!</div></div></div>'+
      '<div class="hb-row">'+(sk?'<span class="hb-pill">🔥 '+sk+' bài nộp liên tiếp</span>':'')+'<span class="hb-pill">⭐ Giờ con chơi game ôn tập nhé</span></div>'+monHtml+'</div>';
  }
  var f=td[0];
  return '<div class="hb-card"><div class="hb-top"><div class="hb-ic">📝</div><div><div class="hb-tt">Bài tập về nhà</div>'+
      '<div class="hb-big">Con còn<span class="hb-num">'+td.length+'</span>bài chưa nộp!</div></div></div>'+
    '<div class="hb-row">'+(late?'<span class="hb-pill" style="background:#7F1D1D">⚠️ '+late+' bài đã quá hạn</span>':'')+
      (sk?'<span class="hb-pill">🔥 Chuỗi '+sk+' bài nộp liên tiếp – đừng để đứt nhé!</span>':'<span class="hb-pill">🔥 Nộp bài để bắt đầu chuỗi nộp bài liên tiếp</span>')+'</div>'+
    '<div class="hb-list">'+td.slice(0,4).map(function(a){ return '<div class="hb-it" data-hbgo="'+esc(a.id)+'"><span class="t">'+(a.partsDone>0?'🟡 ':'🔴 ')+esc(a.title)+'</span>'+(a.dueDate?'<span class="d">'+dueText(a)+'</span>':'')+'</div>'; }).join('')+
      (td.length>4?'<div class="hb-it" style="cursor:default">… và '+(td.length-4)+' bài nữa</div>':'')+'</div>'+
    '<button type="button" class="hb-go" data-hbgo="'+esc(f.id)+'">✏️ LÀM BÀI NGAY →</button>'+
    '<div style="position:relative;z-index:1;font-size:12.5px;margin-top:8px;opacity:.95">💡 Làm bài &amp; bấm <b>Nộp bài</b> trước, rồi mới chơi game nhé!</div>'+monHtml+'</div>';
};
/* dải nhắc mỏng phía trên các màn hình game / kiến thức */
HB.strip=function(exceptId){
  var td=HB.todo().filter(function(a){ return a.id!==exceptId; });
  var cur=exceptId && todoL().some(function(a){ return a.id===exceptId; });
  if(!td.length && !cur) return '';
  var target=cur?exceptId:td[0].id, n=td.length+(cur?1:0);
  return '<div class="hb-strip"><span>📝 Con còn '+n+' bài chưa nộp'+(cur?' (gồm bài này)':'')+'</span><button type="button" data-hbgo="'+esc(target)+'">✏️ Làm bài &amp; nộp →</button></div>';
};
HB.prepend=function(box, exceptId){
  if(!box) return; var h=HB.strip(exceptId); if(!h) return;
  var d=document.createElement('div'); d.innerHTML=h; box.insertBefore(d.firstChild, box.firstChild); HB.bind(box);
};
/* nhãn ở thanh bên trái */
HB.sideLabel=function(n){
  return n ? '<div class="hb-side">📝 BÀI TẬP VỀ NHÀ<span class="n">'+n+' chưa nộp</span></div>'
           : '<div class="hb-side ok">📝 BÀI TẬP VỀ NHÀ · ✅ đã nộp đủ</div>';
};

/* ---------- mở bài ở đúng phần "Làm bài" ---------- */
HB.go=function(id){
  if(!id) return;
  try{ if(typeof stopAllGames==='function') stopAllGames(); }catch(_){}
  if(window.W && W.a && W.a.id===id){
    if(isSmfClass()){ SMF_VIEW='work'; renderSmfWorkspace(); return; }
    if(isKidsClass()){ KIDS_VIEW='work'; renderKidsWorkspace(); return; }
    window.scrollTo(0,0); return;
  }
  HB.wantWork=true; S.tab='todo'; openAssignment(id);
};
HB.takeWork=function(){ var w=HB.wantWork; HB.wantWork=false; return w; };
HB.bind=function(root){
  $$('[data-hbgo]', root||document).forEach(function(b){ b.onclick=function(ev){ ev.preventDefault(); HB.go(b.dataset.hbgo); }; });
};

/* ---------- nút nổi + số trên tab / biểu tượng app ---------- */
HB.refresh=function(inWorkId){
  var n=(window.S&&S.student&&S.home)?todoL().length:0;
  HB.badge(n);
  var fab=document.getElementById('hbFab');
  var show=n>0 && !(window.BOOT&&BOOT.teacher) && window.S && S.student && S.student.id!=='preview';
  var td=HB.todo(), target=td.filter(function(a){ return a.id!==inWorkId; })[0];
  if(!show || !target){ if(fab) fab.remove(); return; }
  if(!fab){ fab=document.createElement('button'); fab.id='hbFab'; fab.type='button'; fab.className='hb-fab'; document.body.appendChild(fab); }
  fab.innerHTML='<span style="font-size:24px">📝</span><span>Bài tập<span class="s">còn '+n+' bài chưa nộp</span></span><span class="n">'+n+'</span>';
  fab.title='Mở bài '+(target.title||'');
  fab.onclick=function(){ HB.go(target.id); };
  fab.classList.toggle('up', !!inWorkId);   // đang làm bài: đẩy nút lên trên thanh "Nộp bài"
};
HB.hide=function(){ var f=document.getElementById('hbFab'); if(f) f.remove(); HB.badge(0); };
HB.badge=function(n){
  document.title=(n?'('+n+') 📝 ':'')+BASE_TITLE;
  try{ if(navigator.setAppBadge){ if(n) navigator.setAppBadge(n); else navigator.clearAppBadge(); } }catch(_){}
};

/* ---------- bảng nhắc khi mở web (1 lần mỗi ngày) ---------- */
HB.popup=function(){
  if(!window.S||!S.student||S.student.id==='preview') return;
  var td=HB.todo(); if(!td.length) return;
  var d=new Date(), key='hb_pop_'+S.student.id, today=d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
  if(store(key)===today) return;
  store(key, today);
  var sk=HB.streak();
  modal('<div style="text-align:center"><div style="font-size:54px;line-height:1">📝</div><h2 style="margin:6px 0">Con còn <span style="color:#DC2626">'+td.length+'</span> bài tập chưa nộp!</h2></div>'+
    '<div style="margin:10px 0">'+td.slice(0,3).map(function(a){ return '<div style="padding:7px 0;border-bottom:1px dashed var(--line)"><b>'+(a.partsDone>0?'🟡 ':'🔴 ')+esc(a.title)+'</b>'+(a.dueDate?'<div class="small">'+dueText(a)+'</div>':'')+'</div>'; }).join('')+'</div>'+
    '<p class="small" style="margin:0;text-align:center">'+(sk?'🔥 Con đang có chuỗi <b>'+sk+'</b> bài nộp liên tiếp, giữ chuỗi nhé! ':'')+'Làm bài &amp; nộp xong rồi mới chơi game nha! 💪</p>',
    [{label:'Để sau',value:false,cls:'plain'},{label:'✏️ Làm bài ngay',value:true,cls:'accent'}]).then(function(ok){ if(ok) HB.go(td[0].id); });
};

/* ---------- 👪 Trang phụ huynh ---------- */
HB.parentBox=function(p){
  var recent=(p&&p.recent)||[], miss=recent.filter(function(a){ return !a.done; });
  var w=(p&&p.week)||{};
  if(!miss.length) return '<div class="card" style="border:2px solid #86EFAC;background:#F0FDF4"><b style="font-size:16px">✅ Con đã làm đủ các bài tập gần đây.</b><div class="small muted">Ba mẹ khen con một câu nhé! 🌟</div></div>';
  return '<div class="card" style="border:2px solid #F87171;background:linear-gradient(135deg,#FFF7ED,#FEE2E2)">'+
    '<div style="display:flex;gap:10px;align-items:center"><div style="font-size:38px">🔔</div><div><div style="font-size:12px;font-weight:800;color:#B91C1C;letter-spacing:.6px">NHẮC BA MẸ</div>'+
    '<div style="font-size:19px;font-weight:900;color:#991B1B">Con còn '+miss.length+' bài tập chưa làm</div></div></div>'+
    '<div style="margin:8px 0">'+miss.slice(0,5).map(function(a){ return '<div style="padding:6px 0;border-bottom:1px dashed #FCA5A5">🔴 <b>'+esc(a.title)+'</b>'+(a.given?' <span class="small muted">· giao '+esc(fmtDay(a.given))+'</span>':'')+'</div>'; }).join('')+'</div>'+
    '<div class="small" style="color:#7F1D1D">Ba mẹ nhắc con vào làm và bấm <b>Nộp bài</b> trước buổi học sau nhé. Mỗi tháng con cần nộp ít nhất <b>5/8 bài</b>.</div>'+
    (p.studentLink?'<a class="btn" style="margin-top:10px;background:#EF4444;color:#fff;display:inline-block" href="'+esc(p.studentLink)+'">✏️ Mở trang làm bài của con →</a>':'')+'</div>';
};

/* rời trang học viên (đăng xuất / vào trang giáo viên) thì ẩn nút nổi */
['loginCode','startTeacher','startParent'].forEach(function(fn){
  var orig=window[fn]; if(typeof orig!=='function') return;
  window[fn]=function(){ HB.hide(); return orig.apply(this, arguments); };
});

})();
