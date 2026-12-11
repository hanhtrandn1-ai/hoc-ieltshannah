/* =====================================================================
   tongquan.js – Tổng quan & Sổ Lớp (chỉ tài khoản Quản lý / cô Hannah)
   • 🗓️ Điểm danh HV / Mini test (theo tháng)
   • 👩‍🏫 Chuyên cần GV/TG (theo tháng / năm, có buổi tester)
   • 💰 Đóng học phí (từng lớp, 12 tháng trong năm)
   • 🔔 Cảnh báo: vắng ≥ 3 buổi liên tiếp · nợ học phí > 45 ngày
   Dùng chung dữ liệu của index.html: T, SL, api(), esc(), toast(), modal(), copyText()…
   Điểm danh học viên = có điểm mini test của buổi đó (GV nhập ở tab 📝 Mini test).
   ===================================================================== */
(function(){
'use strict';

var TQ = window.TQ = {
  mt:null, mtAt:0, mtP:null, file:null,
  att:{ month:null, cls:'all' },
  st:{ mode:'month', month:null, year:null },
  fee:{ year:null, cls:'all' },
  ABSENT_LIMIT:3, FEE_DAYS:45
};
var MT_LV = ['superkids','happykids','movers','flyers','xaynen','ielts_wt1'];
var DAY = 864e5;
var WDN = ['CN','T2','T3','T4','T5','T6','T7'];

/* ---------- tiện ích ngày tháng ---------- */
function z(n){ return (n<10?'0':'')+n; }
function d0(d){ var x=new Date(d); x.setHours(0,0,0,0); return x; }
function today(){ return d0(new Date()); }
function iso(d){ return d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate()); }
function ymOf(d){ return d.getFullYear()+'-'+z(d.getMonth()+1); }
function dm(d){ return d?z(d.getDate())+'/'+z(d.getMonth()+1):''; }
function wdm(d){ return d?WDN[d.getDay()]+' '+dm(d):''; }
function dmy(d){ return d?dm(d)+'/'+d.getFullYear():''; }
function pd(s){
  s=String(s||'').trim(); var m;
  if((m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return new Date(+m[1],+m[2]-1,+m[3]);
  if((m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/))) return new Date(+m[3],+m[2]-1,+m[1]);
  return null;
}
function addDays(d,k){ return new Date(d.getFullYear(),d.getMonth(),d.getDate()+k); }
function monthLabel(ym){ var p=ym.split('-'); return 'Tháng '+(+p[1])+'/'+p[0]; }
function addMonths(ym,k){ var p=ym.split('-'); return ymOf(new Date(+p[0],+p[1]-1+k,1)); }
function monthRange(ym){ var p=ym.split('-'); return [new Date(+p[0],+p[1]-1,1), new Date(+p[0],+p[1],0)]; }
function norm(s){ return String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[đĐ]/g,'d').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim(); }
/* khoá so khớp tên nhân sự: "Cô Minh Thư", "minh-thu", "Thanh Nga (cô Nga)" → "minhthu", "thanhnga" */
function pk(x){ return norm(String(x||'').replace(/\(.*?\)/g,'')).replace(/^(co|thay|tg|gv|ms|mr)\s+/,'').replace(/ /g,''); }
function e(s){ return esc(s==null?'':String(s)); }
function money(v){ var n=Number(String(v||'').replace(/[^\d]/g,'')); return n?n.toLocaleString('vi-VN')+'đ':'–'; }
function byName(a,b){ return String(a.name||'').localeCompare(String(b.name||''),'vi'); }

/* ---------- dữ liệu ---------- */
TQ.ensureSL=function(force){
  if(SL.loaded && !force) return Promise.resolve(SL);
  return api('t_solopLoad',T.pin).then(function(d){ SL.classes=d.classes||[]; SL.students=d.students||[]; SL.loaded=true; CI={}; return SL; });
};
function mtPairs(){
  var p={};
  ((T.data&&T.data.students)||[]).forEach(function(s){ (s.levels||[]).forEach(function(l){ if(MT_LV.indexOf(l)>=0 && s.note) p[l+'|'+s.note]=[l,s.note]; }); });
  return Object.keys(p).map(function(k){ return p[k]; });
}
TQ.loadMT=function(force){
  if(TQ.mt && !force && Date.now()-TQ.mtAt<5*60e3) return Promise.resolve(TQ.mt);
  if(TQ.mtP && !force) return TQ.mtP;
  var res={};
  TQ.mtP=Promise.all(mtPairs().map(function(pr){
    var o=res[pr[1]]||(res[pr[1]]={levels:[],rows:[]}); o.levels.push(pr[0]);
    return api('t_mtBoard',T.pin,pr[0],pr[1]).then(function(rows){ o.rows=o.rows.concat(rows||[]); })
      .catch(function(err){ o.error=(err&&err.message)||String(err); });
  })).then(function(){ TQ.mt=res; TQ.mtAt=Date.now(); TQ.mtP=null; return res; }, function(err){ TQ.mtP=null; throw err; });
  return TQ.mtP;
};
/* staff_att.json: nhật ký nghỉ / dạy thay / tester do trợ lý Antigravity cập nhật (đăng kèm website) */
TQ.loadFile=function(force){
  if(TQ.file && !force) return Promise.resolve(TQ.file);
  return fetch('./staff_att.json?t='+Date.now(),{cache:'no-store'}).then(function(r){ return r.ok?r.json():{}; }).catch(function(){ return {}; })
    .then(function(j){ j=j||{}; TQ.file={ leaves:j.leaves||[], testers:j.testers||[], updatedAt:j.updatedAt||null }; return TQ.file; });
};
function allLeaves(){
  var seen={}, out=[];
  var add=function(l,src){
    if(!l||!l.date||!l.personId) return;
    var k1=l.id||'', k2=pk(l.personId)+'|'+l.className+'|'+l.date;
    if((k1&&seen[k1])||seen[k2]) return;
    if(k1) seen[k1]=1; seen[k2]=1;
    var x={}; for(var k in l) x[k]=l[k]; x.src=src; out.push(x);
  };
  ((TQ.file&&TQ.file.leaves)||[]).forEach(function(l){ add(l,'file'); });
  (typeof slGetPayrollLeaves==='function'?slGetPayrollLeaves():[]).forEach(function(l){ add(l,'local'); });
  return out;
}
function localTesters(){ try{ var a=JSON.parse(store('tq_testers')||'[]'); return Array.isArray(a)?a:[]; }catch(x){ return []; } }
function saveLocalTesters(a){ store('tq_testers', JSON.stringify(a)); }
function allTesters(){
  var seen={}, out=[];
  ((TQ.file&&TQ.file.testers)||[]).map(function(t){ t.src='file'; return t; }).concat(localTesters().map(function(t){ t.src='local'; return t; })).forEach(function(t){
    if(!t||!t.date) return; var k=t.id||(t.date+'|'+t.className+'|'+(t.people||[]).join(','));
    if(seen[k]) return; seen[k]=1; out.push(t);
  });
  return out;
}
/* ngày lớp nghỉ do GV vắng mà không có người thay ("lớp nghỉ") */
function classOffFromLeaves(){
  var m={}; allLeaves().forEach(function(l){ if(l.classOff || /lớp nghỉ|cả lớp nghỉ|nghỉ cả lớp/i.test(l.note||'')) m[l.className+'|'+l.date]=1; }); return m;
}

/* ---------- thông tin lớp từ Sổ Lớp: lịch học, các tháng khoá, ngày KT, ngày nghỉ ---------- */
var CI={};
function slClass(name){ return (SL.classes||[]).filter(function(c){ return c.name===name; })[0]||null; }
function offDates(text, ref){
  var out=[]; ref=ref||today();
  String(text||'').split(/[;()\n–→]|\.\s/).forEach(function(seg){
    if(!/nghỉ|cúp điện/i.test(seg) || /học bình thường|không nghỉ|xin nghỉ/i.test(seg)) return;
    var re=/(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?/g, m;
    while((m=re.exec(seg))){
      var y=m[3]?+m[3]:ref.getFullYear(), d=new Date(y,+m[2]-1,+m[1]);
      if(!m[3] && d<addDays(ref,-60)) d=new Date(y+1,+m[2]-1,+m[1]);
      out.push(d);
    }
  });
  return out;
}
function classInfo(name){
  if(CI[name]) return CI[name];
  var c=slClass(name), info={ name:name, c:c, days:[], months:[], off:{}, exams:{}, first:null, end:null };
  if(c){
    (String(c.schedule||'').match(/\b(T[2-7]|CN)\b/g)||[]).forEach(function(x){ var d=x==='CN'?0:(+x.slice(1)-1); if(info.days.indexOf(d)<0) info.days.push(d); });
    String(c.months||'').split(/\n/).forEach(function(line){
      var m=line.match(/Tháng\s*(\d+)\s*:\s*(\d{1,2}\/\d{1,2}\/\d{4})(?:\s*→\s*KT\s*(\d{1,2}\/\d{1,2}\/\d{4}))?/i);
      if(!m) return;
      var st=pd(m[2]); info.months.push({ n:+m[1], start:st, exam:m[3]?pd(m[3]):null, est:false });
      if(/cuối kho[áa]|kết thúc kho[áa]|hết kho[áa]/i.test(line)) info.end=pd(m[3])||st;
      offDates(line, st).forEach(function(d){ info.off[iso(d)]=1; });
    });
    if(!info.months.length && c.currentMonth && pd(c.startDate)) info.months.push({ n:+c.currentMonth, start:pd(c.startDate), exam:pd(c.examDate), est:false });
    info.months.sort(function(a,b){ return a.n-b.n; });
    var cur=info.months.filter(function(x){ return x.n===+c.currentMonth; })[0];
    if(cur && !cur.exam && pd(c.examDate)) cur.exam=pd(c.examDate);
    offDates(c.note||'', info.months[0]?info.months[0].start:today()).forEach(function(d){ info.off[iso(d)]=1; });
    info.months.forEach(function(x){ if(x.exam) info.exams[iso(x.exam)]=x.n; });
    info.first=info.months.length?info.months[0].start:pd(c.startDate);
    info.end=pd(c.courseEnd)||info.end;
  }
  CI[name]=info; return info;
}
/* các buổi học theo lịch của lớp trong [from,to] */
function classSessions(info, from, to, offMap){
  var out=[]; offMap=offMap||{};
  if(info.days.length){
    var d=d0(info.first && info.first>from ? info.first : from);
    for(; d<=to; d=addDays(d,1)){
      if(info.end && d>info.end) break;
      if(info.days.indexOf(d.getDay())<0) continue;
      var k=iso(d);
      out.push({ date:d, iso:k, off:!!(info.off[k]||offMap[info.name+'|'+k]), exam:info.exams[k]||null });
    }
  }
  Object.keys(info.exams).forEach(function(k){ var x=pd(k); if(x>=from && x<=to && !out.some(function(s){ return s.iso===k; })) out.push({ date:x, iso:k, off:false, exam:info.exams[k] }); });
  out.sort(function(a,b){ return a.date-b.date; });
  return out;
}
/* các tháng khoá học (thêm tháng ước tính trước/sau phần Sổ Lớp ghi) */
function courseMonthsExt(info, until){
  var arr=info.months.filter(function(x){ return x.start; }).map(function(x){ return { n:x.n, start:x.start, exam:x.exam, est:false }; });
  if(!arr.length) return arr;
  var gap=35, f=arr[0], l=arr[arr.length-1];
  if(arr.length>1 && l.n>f.n){ gap=Math.round((l.start-f.start)/DAY/(l.n-f.n)); if(!(gap>20&&gap<60)) gap=35; }
  for(var n=f.n-1;n>=1;n--) arr.unshift({ n:n, start:addDays(f.start,-(f.n-n)*gap), exam:null, est:true });
  if(!info.end){
    var base=l.exam?addDays(l.exam,3):addDays(l.start,gap);
    if(l.exam && info.days.length){ base=addDays(l.exam,1); for(var q=0;q<7&&info.days.indexOf(base.getDay())<0;q++) base=addDays(base,1); }
    for(var k=1;k<=24;k++){ var s=addDays(base,(k-1)*gap); if(s>until) break; arr.push({ n:l.n+k, start:s, exam:null, est:true }); }
  }
  return arr;
}

/* ---------- học viên ---------- */
function slStudentOf(s){
  var a=SL.students||[], x=a.filter(function(y){ return y.id===s.id; })[0];
  if(x) return x;
  var n=norm(s.name);
  return a.filter(function(y){ return y.className===s.note && norm(y.name)===n; })[0] || a.filter(function(y){ return norm(y.name)===n && !slIsLeft(y); })[0] || null;
}
function joinDate(sl){ return sl ? (pd(sl.officialDate)||pd(sl.feeStartDate)||pd(sl.trialDate)||null) : null; }
function stillStudying(sl){ if(!sl) return true; var s=String(sl.status||'').toLowerCase(); return s.indexOf('đang')>=0 || s.indexOf('thử')>=0 || !s; }
function clsStudents(cls){
  return ((T.data&&T.data.students)||[]).filter(function(s){ return s.note===cls && (s.levels||[]).some(function(l){ return MT_LV.indexOf(l)>=0; }); }).sort(byName);
}
/* các buổi đã có điểm mini test của 1 lớp */
function classMT(cls){
  var o=TQ.mt&&TQ.mt[cls], tests={};
  ((o&&o.rows)||[]).forEach(function(r){
    if(r.total==null||r.total==='') return;
    var t=tests[r.testId]||(tests[r.testId]={ id:r.testId, scores:{}, cm:{}, dates:{} });
    t.scores[r.studentId]=+r.total; if(r.comment) t.cm[r.studentId]=r.comment;
    if(r.date) t.dates[r.date]=(t.dates[r.date]||0)+1;
  });
  var list=Object.keys(tests).map(function(id){
    var t=tests[id], m=id.match(/-(\d+)-(\d+)$/), best=null;
    t.m=m?+m[1]:0; t.s=m?+m[2]:0; t.label=t.m+'.'+t.s;
    Object.keys(t.dates).forEach(function(k){ if(!best||t.dates[k]>t.dates[best]) best=k; });
    t.iso=best; t.date=pd(best); t.n=Object.keys(t.scores).length; return t;
  }).filter(function(t){ return t.date; });
  list.sort(function(a,b){ return (a.date-b.date)||(a.m-b.m)||(a.s-b.s); });
  return { sessions:list, error:o&&o.error, levels:(o&&o.levels)||[] };
}
function stuAtt(s, sessions){
  var sl=slStudentOf(s), j=joinDate(sl);
  var seq=sessions.map(function(t){ if(j && t.date<j) return null; return t.scores[s.id]!=null ? t.scores[s.id] : 'V'; });
  var streak=0, abs=[];
  for(var i=seq.length-1;i>=0;i--){ if(seq[i]===null) break; if(seq[i]==='V'){ streak++; abs.unshift(sessions[i]); } else break; }
  return { sl:sl, join:j, seq:seq, streak:streak, abs:abs, any:seq.some(function(v){ return typeof v==='number'; }) };
}
TQ.absAlerts=function(){
  var out=[];
  Object.keys(TQ.mt||{}).forEach(function(cls){
    var cm=classMT(cls);
    clsStudents(cls).forEach(function(s){
      var a=stuAtt(s, cm.sessions);
      if(a.streak>=TQ.ABSENT_LIMIT && stillStudying(a.sl)) out.push({ s:s, cls:cls, a:a });
    });
  });
  out.sort(function(x,y){ return (y.a.streak-x.a.streak)||x.cls.localeCompare(y.cls,'vi'); });
  return out;
};

/* ---------- học phí ---------- */
function paidNum(st){ var m=String(st.paidMonth||'').match(/\d+/); return m?+m[0]:null; }
function isActiveSL(st){ return String(st.status||'').toLowerCase().indexOf('đang')>=0; }
function feeClass(c){
  var info=classInfo(c.name), t0=today();
  var cms=courseMonthsExt(info, new Date(t0.getFullYear()+1,11,31));
  var cur=null; cms.forEach(function(x){ if(x.start<=t0) cur=x; });
  var sts=(SL.students||[]).filter(function(s){ return s.className===c.name && isActiveSL(s); }).sort(byName);
  var tracked=sts.some(function(s){ return paidNum(s)!=null; });
  var rows=sts.map(function(s){
    var pn=paidNum(s), j=joinDate(s), cells={}, firstDue=null, dueCount=0;
    cms.forEach(function(x,i){
      var next=cms[i+1], st;
      if(j && next && j>=next.start) st='none';
      else if(pn!=null && x.n<=pn) st='paid';
      else if(x.start>t0) st='future';
      else if(pn==null && cur && x.n<cur.n) st='unk';
      else st='due';
      cells[x.n]=st;
      if(st==='due'){ dueCount++; if(!firstDue) firstDue=x; }
    });
    var since=firstDue?(j&&j>firstDue.start?j:firstDue.start):null;
    var days=since?Math.max(0,Math.floor((t0-since)/DAY)):0;
    return { s:s, pn:pn, j:j, cells:cells, firstDue:firstDue, since:since, days:days, dueCount:dueCount };
  });
  return { c:c, info:info, cms:cms, cur:cur, rows:rows, tracked:tracked };
}
function feeClasses(){ return (SL.classes||[]).filter(function(c){ return c.schedule && classInfo(c.name).months.length; }); }
TQ.feeAlerts=function(){
  var out=[];
  feeClasses().forEach(function(c){ var f=feeClass(c); if(!f.tracked) return; f.rows.forEach(function(r){ if(r.days>TQ.FEE_DAYS) out.push({ r:r, c:c }); }); });
  out.sort(function(a,b){ return b.r.days-a.r.days; });
  return out;
};

/* ---------- tin nhắn ---------- */
function parentAbsMsg(x){
  var sl=x.a.sl||{}, ph=sl.parentName?('anh/chị '+sl.parentName):'anh/chị';
  return 'Dạ em chào '+ph+' ạ. Em là trợ lý của cô Hannah – Trung tâm IELTS Hannah.\n'+
    'Bé '+x.s.name+' (lớp '+x.cls+') đã vắng '+x.a.streak+' buổi học liên tiếp ('+x.a.abs.map(function(t){ return wdm(t.date); }).join(', ')+').\n'+
    'Cho em hỏi bé dạo này có khỏe không, nhà mình có việc gì không ạ? Anh/chị báo giúp em để cô Hannah sắp xếp cho bé ôn lại bài cũ và theo kịp lớp ạ. Em cảm ơn anh/chị nhiều ạ! 🌷';
}
function reportMsg(abs, fees){
  var t='📋 BÁO CÁO CÔ HANNAH – '+dmy(today())+'\n';
  t+='\n🚨 Học viên vắng ≥ '+TQ.ABSENT_LIMIT+' buổi liên tiếp ('+abs.length+' bạn) – đã/đang nhắn hỏi phụ huynh:\n';
  t+=abs.length?abs.map(function(x){ var sl=x.a.sl||{}; return '• '+x.s.name+' ('+x.cls+'): vắng '+x.a.streak+' buổi – '+x.a.abs.map(function(s){ return dm(s.date); }).join(', ')+(sl.parentName?' · PH '+sl.parentName:'')+(sl.phone?' · '+sl.phone:''); }).join('\n'):'• Không có';
  t+='\n\n💸 Học viên nợ học phí trên '+TQ.FEE_DAYS+' ngày ('+fees.length+' bạn):\n';
  t+=fees.length?fees.map(function(x){ var r=x.r; return '• '+r.s.name+' ('+x.c.name+'): chưa đóng tháng '+r.firstDue.n+(r.dueCount>1?' (nợ '+r.dueCount+' tháng)':'')+' – '+r.days+' ngày (từ '+dmy(r.since)+')'+(r.pn?' · đã đóng đến tháng '+r.pn:' · chưa ghi nhận đóng phí')+(r.s.phone?' · '+r.s.phone:''); }).join('\n'):'• Không có';
  return t;
}

/* ---------- CSS ---------- */
(function(){
  var css='.tqnav{flex-wrap:wrap}.tqnav button{font-size:13.5px}'+
  '.tqwrap{overflow-x:auto;-webkit-overflow-scrolling:touch}'+
  '.tqt{border-collapse:separate;border-spacing:0;font-size:13px;min-width:100%}'+
  '.tqt th,.tqt td{padding:5px 7px;border-bottom:1px solid var(--line);text-align:center;white-space:nowrap}'+
  '.tqt th{background:#F7F1EA;font-size:12px;position:sticky;top:0;z-index:1;line-height:1.25}'+
  '.tqt .nm{position:sticky;left:0;background:#fff;text-align:left;font-weight:600;z-index:1;white-space:normal;min-width:140px;max-width:190px}'+
  '.tqt th.nm{background:#F7F1EA;z-index:2}'+
  '.tqt td.v{background:#fee2e2;color:#991b1b;font-weight:800}.tqt td.g{color:#166534;font-weight:800;background:#ecfdf3}.tqt td.m{font-weight:700}.tqt td.r{color:#b45309;font-weight:800}.tqt td.na{color:#cbd5e1}'+
  '.tqt tr.hot td,.tqt tr.hot td.nm{background:#fff4ed}.tqt tr.sum td{background:#F7F9FA;font-weight:800}'+
  '.tqt td.cl{cursor:pointer}.tqt td.cl:hover{outline:2px solid var(--brand);outline-offset:-2px}'+
  '.tqs{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.tqs span{font-size:12px;padding:3px 8px;border-radius:8px;background:#F3EDE6;white-space:nowrap}'+
  '.tqs .ok{background:var(--ok-soft);color:var(--ok)}.tqs .bad{background:var(--bad-soft);color:var(--bad);font-weight:700}.tqs .sun{background:#FDF0D3;color:#8A5B00}.tqs .mut{color:#94a3b8;background:#f8fafc}.tqs .br{background:var(--brand-soft);color:var(--brand);font-weight:700}.tqs .vio{background:#ede9fe;color:#6d28d9;font-weight:700}'+
  '.tqal{border:1.5px solid #fca5a5;background:#fffafa}.tqal h3{margin:0 0 6px;color:#b91c1c;font-size:16px}'+
  '.tqal .sec{margin-top:10px}.tqal .sec>b{display:block;margin-bottom:4px}'+
  '.tqr{display:flex;gap:8px;align-items:center;justify-content:space-between;padding:7px 2px;border-bottom:1px dashed var(--line);flex-wrap:wrap}.tqr .who{min-width:0;flex:1}.tqr .who b{font-size:14px}.tqr .why{font-size:12.5px;color:#b91c1c}'+
  '.tqk{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:10px 0 14px}.tqk>div{background:#fff;border:1px solid var(--line);border-radius:14px;padding:10px;text-align:center;box-shadow:var(--shadow)}.tqk b{display:block;font-size:22px;color:var(--brand)}.tqk span{font-size:12px;color:var(--muted)}.tqk .bad b{color:var(--bad)}'+
  '.tqf td.p{background:#ecfdf3;color:#166534;font-weight:700}.tqf td.d{background:#fee2e2;color:#991b1b;font-weight:800}.tqf td.f,.tqf td.u,.tqf td.x{color:#94a3b8}'+
  '.tqf td span.ch{display:block;font-size:11.5px;line-height:1.35}'+
  '.tqbar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}.tqbar select{width:auto;padding:7px 10px;border:1px solid #cbd5e1;border-radius:10px;font-weight:700}'+
  '.tqcard h3{margin:0;font-size:16px}.tqcard .meta{font-size:12.5px;color:var(--muted)}'+
  '.tqpos{font-size:13.5px;margin-top:6px}.tqpos b{color:var(--brand)}';
  var s=document.createElement('style'); s.textContent=css; document.head.appendChild(s);
})();

/* ---------- thanh chọn mục trong Tổng quan ---------- */
TQ.nav=function(active){
  var it=[['ov','📊 Tình hình các lớp'],['att','🗓️ Điểm danh HV / Mini test'],['staff','👩‍🏫 Chuyên cần GV/TG'],['fee','💰 Đóng học phí'],['solop','📒 Sổ Lớp']];
  return '<div class="filter tqnav">'+it.map(function(x){ return '<button data-tqv="'+x[0]+'" class="'+(x[0]===active?'on':'')+'">'+x[1]+'</button>'; }).join('')+'</div>';
};
TQ.bindNav=function(){
  $$('[data-tqv]').forEach(function(b){ b.onclick=function(){
    var v=b.dataset.tqv; T.ovSub=(v==='ov'?'':v);
    if(v==='solop') tabSoLop(); else tabOverview();
    window.scrollTo(0,0);
  }; });
};
TQ.render=function(v){
  if(v==='att') return renderAtt();
  if(v==='staff') return renderStaff();
  if(v==='fee') return renderFee();
};
function head(v,title,sub){
  return '<h2 style="margin:0 0 8px">🏠 Tổng quan &amp; Sổ Lớp</h2>'+TQ.nav(v)+
    (title?'<div style="margin:2px 0 10px"><h2 style="margin:0;font-size:20px">'+title+'</h2>'+(sub?'<div class="muted small">'+sub+'</div>':'')+'</div>':'');
}
function loadingBox(v,msg){ $('#tb').innerHTML=head(v)+'<div class="card"><div class="loading"><div><div class="spin"></div>'+e(msg)+'</div></div></div>'; TQ.bindNav(); }
function errBox(v,err,retry){
  $('#tb').innerHTML=head(v)+'<div class="card err">'+e((err&&err.message)||err)+'<br><br><button class="btn sm" id="tqRetry">Thử lại</button></div>'; TQ.bindNav();
  $('#tqRetry').onclick=retry;
}
function monthOptions(cur, back, fwd){
  var t=ymOf(today()), a=[];
  for(var k=fwd||0;k>=-(back||12);k--) a.push(addMonths(t,k));
  if(a.indexOf(cur)<0) a.push(cur);
  return a.map(function(m){ return '<option value="'+m+'"'+(m===cur?' selected':'')+'>'+monthLabel(m)+(m===t?' (tháng này)':'')+'</option>'; }).join('');
}

/* ---------- 🔔 thẻ cảnh báo (trang Tổng quan + các mục) ---------- */
function alertsHtml(compact){
  var abs=TQ.absAlerts(), fees=TQ.feeAlerts(), lim=compact?6:999;
  TQ._lastAbs=abs; TQ._lastFees=fees;
  if(!abs.length && !fees.length) return '<div class="card" style="border:1.5px solid #bbf7d0;background:#f6fffa"><b>✅ Hôm nay không có bạn nào vắng ≥ '+TQ.ABSENT_LIMIT+' buổi liên tiếp hoặc nợ học phí quá '+TQ.FEE_DAYS+' ngày.</b></div>';
  var h='<div class="card tqal"><div class="row between" style="flex-wrap:wrap;gap:8px"><h3>🔔 Việc cần nhắn phụ huynh &amp; báo cô Hannah</h3><button class="btn sm" id="tqRep">📋 Sao chép báo cáo gửi cô Hannah</button></div>';
  h+='<div class="sec"><b>🚨 Vắng ≥ '+TQ.ABSENT_LIMIT+' buổi liên tiếp: '+abs.length+' bạn</b><div class="muted small">Nhắn hỏi thăm phụ huynh (Zalo Trợ Lý) rồi báo cô Hannah. Vắng = buổi đó GV đã nhập điểm mini test nhưng bé không có điểm.</div>'+
    (abs.length?abs.slice(0,lim).map(function(x,i){ var sl=x.a.sl||{};
      return '<div class="tqr"><div class="who"><b>'+e(x.s.name)+'</b> <span class="chip" style="font-size:11.5px">'+e(x.cls)+'</span>'+
        '<div class="why">Vắng '+x.a.streak+' buổi liên tiếp: '+x.a.abs.map(function(t){ return t.label+' ('+dm(t.date)+')'; }).join(', ')+(!x.a.any?' · chưa có điểm buổi nào – kiểm tra lại HV mới/đã nghỉ?':'')+'</div>'+
        '<div class="muted small">'+(sl.parentName?'PH: '+e(sl.parentName)+' · ':'')+(sl.phone?'📞 '+e(sl.phone):'chưa có SĐT trong Sổ Lớp')+'</div></div>'+
        '<button class="btn sm soft" data-tqpm="'+i+'">📋 Tin nhắn PH</button></div>';
    }).join('')+(abs.length>lim?'<div class="small" style="padding-top:6px"><button class="link" data-tqgo="att">Xem tất cả '+abs.length+' bạn ›</button></div>':''):'<div class="muted small">✅ Không có.</div>')+'</div>';
  h+='<div class="sec"><b>💸 Nợ học phí trên '+TQ.FEE_DAYS+' ngày: '+fees.length+' bạn</b><div class="muted small">Nhắn báo cô Hannah. Tính từ ngày bắt đầu tháng học chưa đóng (theo cột "Đã đóng tháng" trong Sổ Lớp).</div>'+
    (fees.length?fees.slice(0,lim).map(function(x){ var r=x.r;
      return '<div class="tqr"><div class="who"><b>'+e(r.s.name)+'</b> <span class="chip" style="font-size:11.5px">'+e(x.c.name)+'</span>'+
        '<div class="why">Chưa đóng tháng '+r.firstDue.n+(r.dueCount>1?' (nợ '+r.dueCount+' tháng)':'')+' · '+r.days+' ngày (từ '+dm(r.since)+')</div>'+
        '<div class="muted small">'+(r.pn?'Đã đóng đến tháng '+r.pn+(r.s.lastPaidDate?' · lần cuối '+e(r.s.lastPaidDate):''):'Chưa ghi nhận đóng phí')+' · HP '+money(r.s.monthlyFeeApplied||r.s.originalFee)+(r.s.phone?' · 📞 '+e(r.s.phone):'')+'</div></div></div>';
    }).join('')+(fees.length>lim?'<div class="small" style="padding-top:6px"><button class="link" data-tqgo="fee">Xem tất cả '+fees.length+' bạn ›</button></div>':''):'<div class="muted small">✅ Không có.</div>')+'</div>';
  return h+'</div>';
}
function bindAlerts(root){
  root=root||document;
  var rb=$('#tqRep',root); if(rb) rb.onclick=function(){ copyText(reportMsg(TQ._lastAbs||[], TQ._lastFees||[])); };
  $$('[data-tqpm]',root).forEach(function(b){ b.onclick=function(){ var x=(TQ._lastAbs||[])[+b.dataset.tqpm]; if(x) copyText(parentAbsMsg(x)); }; });
  $$('[data-tqgo]',root).forEach(function(b){ b.onclick=function(){ T.ovSub=b.dataset.tqgo; tabOverview(); window.scrollTo(0,0); }; });
}
TQ.renderAlerts=function(el){
  if(!el) return;
  el.innerHTML='<div class="card"><div class="loading" style="min-height:60px"><div><div class="spin"></div>Đang kiểm tra chuyên cần học viên &amp; học phí…</div></div></div>';
  Promise.all([TQ.ensureSL(), TQ.loadMT()]).then(function(){
    if(!document.body.contains(el)) return;
    el.innerHTML=alertsHtml(true); bindAlerts(el);
  }).catch(function(err){ if(document.body.contains(el)) el.innerHTML='<div class="card err">Chưa kiểm tra được chuyên cần/học phí: '+e(err.message||err)+'</div>'; });
};

/* =====================================================================
   🗓️ ĐIỂM DANH HỌC VIÊN / MINI TEST (theo tháng)
   ===================================================================== */
function renderAtt(force){
  if(!TQ.att.month) TQ.att.month=ymOf(today());
  if(force || !SL.loaded || !TQ.mt){
    loadingBox('att','Đang tải điểm mini test các lớp…');
    Promise.all([TQ.ensureSL(force), TQ.loadMT(force), TQ.loadFile(force)]).then(function(){ if(T.tab==='ov'&&T.ovSub==='att') renderAtt(); })
      .catch(function(err){ errBox('att',err,function(){ renderAtt(true); }); });
    return;
  }
  var ym=TQ.att.month, rg=monthRange(ym), t0=today(), offMap=classOffFromLeaves();
  var classes=Object.keys(TQ.mt).sort(function(a,b){ return a.localeCompare(b,'vi'); });
  if(TQ.att.cls!=='all' && classes.indexOf(TQ.att.cls)<0) TQ.att.cls='all';
  var show=TQ.att.cls==='all'?classes:[TQ.att.cls];
  var h=head('att','🗓️ Điểm danh học viên / Mini test – '+monthLabel(ym),'Có mặt = có điểm mini test của buổi đó. Ô <b style="color:#991b1b">V</b> = vắng (GV đã nhập điểm buổi đó nhưng bé không có điểm). Chạm vào tên lớp để mở/thu gọn.');
  h+='<div class="tqbar"><label class="small">Tháng <select id="tqAttM">'+monthOptions(ym,12,1)+'</select></label>'+
    '<button class="btn sm plain" id="tqAttRf">↻ Tải lại điểm</button></div>';
  h+='<div class="filter"><button data-tqac="all" class="'+(TQ.att.cls==='all'?'on':'')+'">Tất cả lớp ('+classes.length+')</button>'+classes.map(function(c){ return '<button data-tqac="'+e(c)+'" class="'+(TQ.att.cls===c?'on':'')+'">'+e(c)+'</button>'; }).join('')+'</div>';
  h+='<div id="tqAttAl">'+alertsHtml(false)+'</div>';

  var totalSlots=0,totalPres=0,missingAll=0;
  var cards=show.map(function(cls){
    var info=classInfo(cls), c=info.c||{}, cm=classMT(cls), sts=clsStudents(cls);
    var all=cm.sessions, inM=all.filter(function(t){ return t.date>=rg[0]&&t.date<=rg[1]; });
    var sched=classSessions(info, rg[0], rg[1], offMap);
    var byIso={}; inM.forEach(function(t){ (byIso[t.iso]=byIso[t.iso]||[]).push(t); });
    var last=all[all.length-1]||null;
    // buổi theo lịch đã qua nhưng chưa có điểm mini test
    var firstAll=all[0]?all[0].date:null;
    var missing=sched.filter(function(s){ return !s.off && !s.exam && s.date<t0 && !byIso[s.iso] && !all.some(function(t){ return t.iso===s.iso; }); });
    missingAll+=missing.length;
    var lastSched=null, nextSched=null;
    classSessions(info, addDays(t0,-21), addDays(t0,21), offMap).forEach(function(s){ if(s.off) return; if(s.date<=t0) lastSched=s; else if(!nextSched) nextSched=s; });
    var cmAt=null; info.months.forEach(function(x){ if(x.start&&x.start<=t0) cmAt=x; });
    // dải các buổi trong tháng
    var strip=[], seen={};
    sched.forEach(function(s){
      seen[s.iso]=1;
      if(s.off){ strip.push('<span class="mut" title="Lớp nghỉ (theo ghi chú Sổ Lớp)">🚫 '+wdm(s.date)+' nghỉ</span>'); return; }
      if(s.exam){ strip.push('<span class="vio">🏆 '+wdm(s.date)+' KT tháng '+s.exam+'</span>'); return; }
      var ts=byIso[s.iso];
      if(ts){ ts.forEach(function(t){ var pres=sts.filter(function(x){ return t.scores[x.id]!=null; }).length; strip.push('<span class="ok">✅ '+t.label+' · '+wdm(s.date)+' · '+pres+'/'+sts.length+' có mặt</span>'); }); return; }
      if(s.date>t0){ strip.push('<span class="mut">⏳ '+wdm(s.date)+'</span>'); return; }
      if(+s.date===+t0){ strip.push('<span class="br">📌 Hôm nay '+wdm(s.date)+' – chờ GV nhập điểm</span>'); return; }
      strip.push('<span class="bad" title="Đã qua buổi học theo lịch nhưng chưa có điểm mini test">⚠️ '+wdm(s.date)+' chưa nhập điểm</span>');
    });
    inM.forEach(function(t){ if(seen[t.iso]) return; seen[t.iso]=1; var pres=sts.filter(function(x){ return t.scores[x.id]!=null; }).length; strip.push('<span class="sun" title="Buổi học bù / ngoài lịch">✅ '+t.label+' · '+wdm(t.date)+' (bù) · '+pres+'/'+sts.length+'</span>'); });

    // bảng điểm danh
    var slots=0,pres=0, streakN=0;
    var rows=sts.map(function(s){
      var a=stuAtt(s, all); var mp=0, mn=0, sum=0, sc=0;
      var cells=inM.map(function(t){
        var idx=all.indexOf(t), v=a.seq[idx];
        if(v===null) return '<td class="na" title="Chưa vào lớp">·</td>';
        mn++;
        if(v==='V') return '<td class="v" title="Vắng '+dm(t.date)+'">V</td>';
        mp++; sum+=v; sc++;
        var cl=v>=9?'g':(v<7?'r':'m'), cmt=t.cm[s.id];
        return '<td class="'+cl+'" title="'+e(dm(t.date)+(cmt?' · '+cmt:''))+'">'+fmtScore(v)+'</td>';
      }).join('');
      var gone=!stillStudying(a.sl);
      if(!gone){ slots+=mn; pres+=mp; }
      var hot=!gone && a.streak>=TQ.ABSENT_LIMIT; if(hot) streakN++;
      return '<tr class="'+(hot?'hot':'')+'"'+(gone?' style="opacity:.55"':'')+'><td class="nm">'+e(s.name)+(hot?'<div class="small" style="color:#b91c1c">🚨 vắng '+a.streak+' buổi liên tiếp</div>':'')+(gone?'<div class="muted small">Sổ Lớp: '+e(a.sl.status)+'</div>':'')+(a.join&&a.join>=rg[0]&&a.join<=rg[1]?'<div class="muted small">vào lớp '+dm(a.join)+'</div>':'')+'</td>'+cells+
        '<td><b>'+(mn?mp+'/'+mn:'–')+'</b></td><td>'+(sc?fmtScore(Math.round(sum/sc*10)/10):'–')+'</td></tr>';
    }).join('');
    totalSlots+=slots; totalPres+=pres;
    var rate=slots?Math.round(pres/slots*100):null;
    var colAvg=inM.map(function(t){ var v=[]; sts.forEach(function(s){ if(t.scores[s.id]!=null) v.push(t.scores[s.id]); }); return v.length?fmtScore(Math.round(v.reduce(function(a,b){return a+b;},0)/v.length*10)/10):'–'; });
    var colPres=inM.map(function(t){ return sts.filter(function(s){ return t.scores[s.id]!=null; }).length+'/'+sts.length; });
    var table=inM.length?'<div class="tqwrap"><table class="tqt"><thead><tr><th class="nm">Học viên ('+sts.length+')</th>'+inM.map(function(t){ return '<th>Buổi '+t.label+'<br><span style="font-weight:500">'+wdm(t.date)+'</span></th>'; }).join('')+'<th>Có mặt</th><th>MT TB</th></tr></thead><tbody>'+rows+
      '<tr class="sum"><td class="nm">Sĩ số có mặt</td>'+colPres.map(function(x){ return '<td>'+x+'</td>'; }).join('')+'<td>'+(rate===null?'–':rate+'%')+'</td><td></td></tr>'+
      '<tr class="sum"><td class="nm">Điểm TB buổi</td>'+colAvg.map(function(x){ return '<td>'+x+'</td>'; }).join('')+'<td></td><td></td></tr></tbody></table></div>'
      :'<div class="muted small" style="padding:6px 0">Tháng này lớp chưa có buổi nào được nhập điểm mini test.</div>';
    var pos=last?'📍 Đã nhập điểm mini test đến <b>buổi '+last.label+'</b> ('+wdm(last.date)+')':'📍 <b style="color:#b91c1c">Chưa có điểm mini test buổi nào</b>';
    var open=TQ.att.cls!=='all' || streakN>0 || missing.length>0;
    return '<details class="card tqcard"'+(open?' open':'')+'><summary style="cursor:pointer;list-style:none"><div class="row between" style="align-items:flex-start;gap:8px;flex-wrap:wrap"><div><h3>'+e(cls)+'</h3>'+
        '<div class="meta">'+[c.schedule, c.teacher?'GV: '+c.teacher:'', c.ta?'TG: '+c.ta:'', c.branch].filter(Boolean).map(e).join(' · ')+'</div></div>'+
        '<div class="chips">'+(cmAt?'<span class="chip brand">Tháng '+cmAt.n+' khoá</span>':'')+(rate!==null?pctChip(rate,'Chuyên cần '):'')+(streakN?'<span class="chip bad">🚨 '+streakN+' bạn vắng ≥'+TQ.ABSENT_LIMIT+'</span>':'')+(missing.length?'<span class="chip sun">⚠️ '+missing.length+' buổi chưa nhập điểm</span>':'')+'</div></div></summary>'+
      '<div class="tqpos">'+pos+(cmAt?' · Tháng khoá '+cmAt.n+': '+dm(cmAt.start)+(cmAt.exam?' → KT '+wdm(cmAt.exam):''):'')+
        (lastSched?'<br>🗓️ Buổi học gần nhất theo lịch: <b>'+wdm(lastSched.date)+'</b>':'')+(nextSched?' · Buổi kế tiếp: <b>'+wdm(nextSched.date)+'</b>'+(nextSched.exam?' (KT tháng)':''):'')+'</div>'+
      (cm.error?'<div class="err small">Không tải được điểm: '+e(cm.error)+'</div>':'')+
      (strip.length?'<div class="tqs">'+strip.join('')+'</div>':'<div class="muted small" style="margin:6px 0">Chưa có lịch học trong Sổ Lớp.</div>')+
      table+'</details>';
  }).join('');
  h+='<div class="tqk"><div><b>'+show.length+'</b><span>lớp có mini test</span></div><div><b>'+(totalSlots?Math.round(totalPres/totalSlots*100)+'%':'–')+'</b><span>chuyên cần '+monthLabel(ym).toLowerCase()+'</span></div>'+
    '<div class="'+((TQ._lastAbs||[]).length?'bad':'')+'"><b>'+(TQ._lastAbs||[]).length+'</b><span>bạn vắng ≥ '+TQ.ABSENT_LIMIT+' buổi liên tiếp</span></div><div class="'+(missingAll?'bad':'')+'"><b>'+missingAll+'</b><span>buổi đã qua chưa nhập điểm MT</span></div></div>';
  h+=cards;
  $('#tb').innerHTML=h; TQ.bindNav(); bindAlerts($('#tqAttAl'));
  $('#tqAttM').onchange=function(){ TQ.att.month=this.value; renderAtt(); };
  $('#tqAttRf').onclick=function(){ renderAtt(true); };
  $$('[data-tqac]').forEach(function(b){ b.onclick=function(){ TQ.att.cls=b.dataset.tqac; renderAtt(); }; });
}

/* =====================================================================
   👩‍🏫 CHUYÊN CẦN GIÁO VIÊN / TRỢ GIẢNG (theo tháng / năm) + tester
   ===================================================================== */
function cfgStaff(){
  var a=[];
  if(typeof SL_PAYROLL_CONFIG!=='undefined'){
    SL_PAYROLL_CONFIG.teachers.forEach(function(t){ a.push({ id:t.id, name:t.name, role:'teacher', title:t.title||'' }); });
    SL_PAYROLL_CONFIG.tas.forEach(function(t){ a.push({ id:t.id, name:t.name, role:'ta', title:'' }); });
  }
  return a;
}
function staffRoster(){
  var map={}, cfg=cfgStaff();
  var get=function(raw, role){
    var k=pk(raw); if(!k || /hannah/.test(k)) return null;
    if(!map[k]){ var c=cfg.filter(function(x){ return pk(x.id)===k || pk(x.name)===k; })[0];
      map[k]={ key:k, id:c?c.id:k, name:c?c.name:String(raw).trim(), title:c?c.title:'', role:role, classes:[], roles:{} }; }
    if(role==='teacher') map[k].role='teacher';
    return map[k];
  };
  (SL.classes||[]).forEach(function(c){
    if(!c.schedule) return;
    String(c.teacher||'').split(/\s*[-,\/&+]\s*/).forEach(function(n){ var p=n&&get(n,'teacher'); if(p&&p.classes.indexOf(c.name)<0){ p.classes.push(c.name); p.roles[c.name]='GV'; } });
    String(c.ta||'').split(/\s*[-,\/&+]\s*/).forEach(function(n){ var p=n&&get(n,'ta'); if(p&&p.classes.indexOf(c.name)<0){ p.classes.push(c.name); p.roles[c.name]='TG'; } });
  });
  cfg.forEach(function(x){ get(x.name, x.role); });
  return Object.keys(map).map(function(k){ return map[k]; }).sort(function(a,b){ return (a.role===b.role?0:(a.role==='teacher'?-1:1)) || a.name.localeCompare(b.name,'vi'); });
}
function personName(id, roster){ var k=pk(id); if(/hannah/.test(k)) return 'Cô Hannah'; var p=roster.filter(function(x){ return x.key===k; })[0]; return p?p.name:String(id||''); }
function staffStats(p, from, to, roster, leaves, testers, offMap){
  var t0=today(), r={ sched:0, present:0, upcoming:0, items:[] }, used=[];
  p.classes.forEach(function(cn){
    classSessions(classInfo(cn), from, to, offMap).forEach(function(s){
      var lv=leaves.filter(function(l){ return pk(l.personId)===p.key && l.className===cn && l.date===s.iso; })[0];
      if(s.off && !lv){ r.items.push({ d:s.date, cls:cn, st:'off', exam:s.exam }); return; }
      if(s.date>t0 && !lv){ r.upcoming++; return; }
      r.sched++;
      if(lv){ used.push(lv); r.items.push({ d:s.date, cls:cn, st:'absent', l:lv, exam:s.exam, role:p.roles[cn] }); }
      else { r.present++; r.items.push({ d:s.date, cls:cn, st:'ok', exam:s.exam, role:p.roles[cn] }); }
    });
  });
  leaves.forEach(function(l){
    var d=pd(l.date); if(!d||d<from||d>to) return;
    if(pk(l.personId)===p.key && used.indexOf(l)<0){ r.sched++; r.items.push({ d:d, cls:l.className, st:'absent', l:l, exam:l.sessionType==='exam' }); }
    if(l.subPersonId && pk(l.subPersonId)===p.key) r.items.push({ d:d, cls:l.className, st:'sub', l:l });
  });
  testers.forEach(function(t){ var d=pd(t.date); if(!d||d<from||d>to) return; if((t.people||[]).some(function(x){ return pk(x)===p.key; })) r.items.push({ d:d, cls:t.className, st:'tester', t:t }); });
  r.items.sort(function(a,b){ return a.d-b.d; });
  r.absent=r.items.filter(function(x){ return x.st==='absent'; });
  r.subs=r.items.filter(function(x){ return x.st==='sub'; });
  r.tests=r.items.filter(function(x){ return x.st==='tester'; });
  r.rate=r.sched?Math.round(r.present/r.sched*100):null;
  return r;
}
function itemChip(it, roster){
  var who=it.cls+(it.role?' ('+it.role+')':'');
  if(it.st==='ok') return '<span class="'+(it.exam?'vio':'ok')+'">'+(it.exam?'🏆':'✅')+' '+wdm(it.d)+' · '+e(who)+(it.exam?' · KT tháng':'')+'</span>';
  if(it.st==='absent') return '<span class="bad" title="'+e(it.l.note||'')+'">❌ Vắng '+wdm(it.d)+' · '+e(it.cls)+(it.l.sessionType==='exam'||it.exam?' · KT tháng':'')+' → '+(it.l.subPersonId||it.l.subPersonName?'thay: '+e(it.l.subPersonName||personName(it.l.subPersonId,roster)):'<i>không có người thay</i>')+'</span>';
  if(it.st==='sub') return '<span class="br">🔁 Dạy/trực thay '+wdm(it.d)+' · '+e(it.cls)+' (cho '+e(personName(it.l.personId,roster))+')</span>';
  if(it.st==='tester') return '<span class="vio">🧪 Tester '+wdm(it.d)+' · '+e(it.cls)+'</span>';
  if(it.st==='off') return '<span class="mut">🚫 '+wdm(it.d)+' · '+e(it.cls)+' lớp nghỉ</span>';
  return '';
}
function renderStaff(force){
  var t0=today();
  if(!TQ.st.month) TQ.st.month=ymOf(t0);
  if(!TQ.st.year) TQ.st.year=t0.getFullYear();
  if(force || !SL.loaded || !TQ.file){
    loadingBox('staff','Đang tải lịch dạy & nhật ký nghỉ của GV/TG…');
    Promise.all([TQ.ensureSL(force), TQ.loadFile(force)]).then(function(){ if(T.tab==='ov'&&T.ovSub==='staff') renderStaff(); })
      .catch(function(err){ errBox('staff',err,function(){ renderStaff(true); }); });
    return;
  }
  var roster=staffRoster(), leaves=allLeaves(), testers=allTesters(), offMap=classOffFromLeaves();
  var isY=TQ.st.mode==='year';
  var h=head('staff','👩‍🏫 Chuyên cần Giáo viên / Trợ giảng – '+(isY?'Năm '+TQ.st.year:monthLabel(TQ.st.month)),
    'Buổi theo lịch lấy từ Sổ Lớp (lịch học + GV/TG của lớp). Vắng / dạy thay lấy từ nhật ký báo nghỉ (trợ lý Antigravity ghi từ Zalo + cô ghi trên web). Buổi tester ghi ở mục 🧪 bên dưới.');
  h+='<div class="tqbar"><div class="filter" style="margin:0;padding:0"><button id="tqStM" class="'+(!isY?'on':'')+'">Theo tháng</button><button id="tqStY" class="'+(isY?'on':'')+'">Theo năm</button></div>'+
    (isY?'<select id="tqStYear">'+[t0.getFullYear()-1,t0.getFullYear(),t0.getFullYear()+1].map(function(y){ return '<option'+(y===TQ.st.year?' selected':'')+'>'+y+'</option>'; }).join('')+'</select>'
        :'<select id="tqStMonth">'+monthOptions(TQ.st.month,12,1)+'</select>')+
    '<span style="flex:1"></span><button class="btn sm accent" id="tqLeave">+ 📝 Báo nghỉ / thay ca</button><button class="btn sm" id="tqTester">+ 🧪 Ghi tester</button><button class="btn sm plain" id="tqStRf">↻</button></div>';
  if(TQ.file&&TQ.file.updatedAt) h+='<div class="muted small" style="margin:-4px 0 8px">Nhật ký từ trợ lý cập nhật lúc '+e(fmtTime(TQ.file.updatedAt))+'.</div>';

  if(isY){
    var Y=TQ.st.year;
    h+='<div class="card"><div class="tqwrap"><table class="tqt"><thead><tr><th class="nm">Nhân sự</th>';
    for(var m=1;m<=12;m++) h+='<th>T'+m+'</th>';
    h+='<th>Cả năm</th></tr></thead><tbody>';
    roster.forEach(function(p){
      var tot={ sched:0, present:0, abs:0, tests:0, subs:0 };
      var cells='';
      for(var m=1;m<=12;m++){
        var ym=Y+'-'+z(m), rg=monthRange(ym);
        if(rg[0]>t0){ cells+='<td class="na">·</td>'; continue; }
        var r=staffStats(p, rg[0], rg[1], roster, leaves, testers, offMap);
        tot.sched+=r.sched; tot.present+=r.present; tot.abs+=r.absent.length; tot.tests+=r.tests.length; tot.subs+=r.subs.length;
        if(!r.sched && !r.tests.length && !r.subs.length){ cells+='<td class="na cl" data-tqym="'+ym+'">–</td>'; continue; }
        cells+='<td class="cl '+(r.absent.length?'v':'g')+'" data-tqym="'+ym+'" title="Bấm để xem chi tiết tháng">'+r.present+'/'+r.sched+
          (r.absent.length?'<div style="font-size:11px">❌ '+r.absent.length+' vắng</div>':'')+(r.tests.length?'<div style="font-size:11px;color:#6d28d9">🧪 '+r.tests.length+'</div>':'')+(r.subs.length?'<div style="font-size:11px;color:var(--brand)">🔁 '+r.subs.length+'</div>':'')+'</td>';
      }
      h+='<tr><td class="nm">'+e(p.name)+'<div class="muted small">'+(p.role==='teacher'?'Giáo viên':'Trợ giảng')+'</div></td>'+cells+
        '<td><b>'+(tot.sched?Math.round(tot.present/tot.sched*100)+'%':'–')+'</b><div class="small">'+tot.present+'/'+tot.sched+' buổi</div>'+(tot.abs?'<div class="small" style="color:#b91c1c">❌ '+tot.abs+' vắng</div>':'')+(tot.tests?'<div class="small" style="color:#6d28d9">🧪 '+tot.tests+' tester</div>':'')+'</td></tr>';
    });
    h+='</tbody></table></div><div class="muted small" style="margin-top:8px">Mỗi ô: có mặt / số buổi theo lịch (đến hôm nay) · ❌ vắng · 🧪 buổi làm tester · 🔁 dạy/trực thay. Bấm vào ô để xem chi tiết tháng đó.</div></div>';
  } else {
    var rg=monthRange(TQ.st.month);
    var stats=roster.map(function(p){ return { p:p, r:staffStats(p, rg[0], rg[1], roster, leaves, testers, offMap) }; });
    var tAbs=0,tS=0,tP=0,tT=0; stats.forEach(function(x){ tAbs+=x.r.absent.length; tS+=x.r.sched; tP+=x.r.present; tT+=x.r.tests.length; });
    h+='<div class="tqk"><div><b>'+(tS?Math.round(tP/tS*100)+'%':'–')+'</b><span>chuyên cần GV/TG</span></div><div class="'+(tAbs?'bad':'')+'"><b>'+tAbs+'</b><span>buổi vắng</span></div><div><b>'+tT+'</b><span>lượt tester</span></div><div><b>'+tP+'/'+tS+'</b><span>buổi có mặt / theo lịch</span></div></div>';
    h+='<div class="card"><div class="tqwrap"><table class="tqt"><thead><tr><th class="nm">Nhân sự</th><th>Lớp phụ trách</th><th>Buổi theo lịch<br>(đến hôm nay)</th><th>Có mặt</th><th>Vắng</th><th>Dạy/trực thay</th><th>Tester</th><th>Chuyên cần</th></tr></thead><tbody>'+
      stats.map(function(x){ var p=x.p, r=x.r;
        return '<tr><td class="nm">'+e(p.name)+'<div class="muted small">'+(p.role==='teacher'?'Giáo viên':'Trợ giảng')+(p.title?' · '+e(p.title):'')+'</div></td>'+
          '<td style="white-space:normal;text-align:left;font-size:12px;min-width:150px">'+(p.classes.length?p.classes.map(function(c){ return e(c)+' <span class="muted">('+p.roles[c]+')</span>'; }).join('<br>'):'<span class="muted">–</span>')+'</td>'+
          '<td>'+r.sched+(r.upcoming?'<div class="muted small">+'+r.upcoming+' sắp tới</div>':'')+'</td><td class="g">'+r.present+'</td>'+
          '<td class="'+(r.absent.length?'v':'na')+'" style="white-space:normal;min-width:90px">'+(r.absent.length?r.absent.length+'<div style="font-size:11px;font-weight:600">'+r.absent.map(function(a){ return dm(a.d); }).join(', ')+'</div>':'0')+'</td>'+
          '<td>'+(r.subs.length||'–')+'</td><td style="color:#6d28d9;font-weight:700">'+(r.tests.length?r.tests.length+'<div style="font-size:11px;font-weight:600">'+r.tests.map(function(a){ return dm(a.d); }).join(', ')+'</div>':'–')+'</td>'+
          '<td>'+pctChip(r.rate)+'</td></tr>';
      }).join('')+'</tbody></table></div></div>';
    // chi tiết từng người
    h+=stats.map(function(x){ var p=x.p, r=x.r;
      if(!r.items.length) return '';
      var flag=r.absent.length||r.tests.length||r.subs.length;
      return '<details class="card tqcard"'+(r.absent.length?' open':'')+'><summary style="cursor:pointer"><b>'+e(p.name)+'</b> <span class="muted small">'+r.present+'/'+r.sched+' buổi có mặt'+(r.absent.length?' · <span style="color:#b91c1c">❌ vắng '+r.absent.length+'</span>':'')+(r.tests.length?' · 🧪 '+r.tests.length+' tester':'')+(r.subs.length?' · 🔁 '+r.subs.length+' thay':'')+'</span></summary>'+
        (flag?'<div class="tqs">'+r.items.filter(function(i){ return i.st!=='ok'&&i.st!=='off'; }).map(function(i){ return itemChip(i,roster); }).join('')+'</div>':'')+
        '<div class="muted small" style="margin-top:6px">Tất cả các buổi:</div><div class="tqs">'+r.items.map(function(i){ return itemChip(i,roster); }).join('')+'</div></details>';
    }).join('');
    // buổi kiểm tra tháng & tester
    var exams=[];
    (SL.classes||[]).forEach(function(c){ if(!c.schedule) return; var info=classInfo(c.name); Object.keys(info.exams).forEach(function(k){ var d=pd(k); if(d>=rg[0]&&d<=rg[1]) exams.push({ d:d, iso:k, cls:c.name, n:info.exams[k], c:c }); }); });
    exams.sort(function(a,b){ return (a.d-b.d)||a.cls.localeCompare(b.cls,'vi'); });
    h+='<div class="card"><div class="row between" style="flex-wrap:wrap;gap:8px"><h3 style="margin:0">🧪 Buổi kiểm tra tháng &amp; tester – '+monthLabel(TQ.st.month)+'</h3><button class="btn sm" id="tqTester2">+ Ghi tester</button></div>'+
      '<div class="muted small" style="margin:4px 0 8px">Mỗi buổi KT tháng phải ghi rõ trợ giảng nào làm tester để tính chuyên cần &amp; công ca KT.</div>'+
      (exams.length?'<div class="tqwrap"><table class="tqt"><thead><tr><th>Ngày</th><th class="nm" style="position:static">Lớp</th><th>Tháng KT</th><th>GV / TG lớp</th><th>Tester đã ghi</th><th></th></tr></thead><tbody>'+exams.map(function(x){
        var ts=testers.filter(function(t){ return t.className===x.cls && t.date===x.iso; });
        var names=[]; ts.forEach(function(t){ (t.people||[]).forEach(function(n){ var nm=personName(n,roster); if(names.indexOf(nm)<0) names.push(nm); }); });
        return '<tr><td><b>'+wdm(x.d)+'</b></td><td style="text-align:left">'+e(x.cls)+'</td><td>'+x.n+'</td><td style="font-size:12px">'+e([x.c.teacher,x.c.ta].filter(Boolean).join(' · '))+'</td>'+
          '<td style="white-space:normal">'+(names.length?names.map(function(n){ return '<span class="chip" style="font-size:11.5px;background:#ede9fe;color:#6d28d9">🧪 '+e(n)+'</span>'; }).join(' '):(x.d<=t0?'<span class="chip bad" style="font-size:11.5px">⚠️ chưa ghi tester</span>':'<span class="muted small">sắp tới</span>'))+'</td>'+
          '<td><button class="btn sm plain" data-tqtst="'+e(x.cls)+'|'+x.iso+'">✏️ Ghi</button></td></tr>';
      }).join('')+'</tbody></table></div>':'<div class="muted small">Tháng này chưa có lịch kiểm tra tháng trong Sổ Lớp.</div>')+'</div>';
    // nhật ký nghỉ trong tháng
    var ml=leaves.filter(function(l){ var d=pd(l.date); return d&&d>=rg[0]&&d<=rg[1]; }).sort(function(a,b){ return a.date<b.date?-1:1; });
    var mt=testers.filter(function(t){ var d=pd(t.date); return d&&d>=rg[0]&&d<=rg[1]; });
    h+='<div class="card"><h3 style="margin:0 0 8px">📝 Nhật ký báo nghỉ / dạy thay / tester – '+monthLabel(TQ.st.month)+'</h3>'+
      (ml.length||mt.length?'<div class="tqwrap"><table class="tqt"><thead><tr><th>Ngày</th><th class="nm" style="position:static">Nhân sự</th><th>Việc</th><th>Lớp</th><th>Người thay</th><th style="text-align:left">Ghi chú</th><th>Nguồn</th></tr></thead><tbody>'+
        ml.map(function(l){ return '<tr><td>'+wdm(pd(l.date))+'</td><td style="text-align:left"><b>'+e(personName(l.personId,roster))+'</b></td><td><span class="chip bad" style="font-size:11.5px">❌ Vắng'+(l.sessionType==='exam'?' (KT)':'')+'</span></td><td>'+e(l.className||'–')+'</td><td>'+(l.subPersonId||l.subPersonName?e(l.subPersonName||personName(l.subPersonId,roster)):'–')+'</td><td style="text-align:left;white-space:normal;min-width:180px;font-size:12px">'+e(l.note||'')+'</td><td class="muted small">'+(l.src==='file'?'Trợ lý':'Trên máy này')+'</td></tr>'; }).join('')+
        mt.map(function(t){ return '<tr><td>'+wdm(pd(t.date))+'</td><td style="text-align:left"><b>'+e((t.people||[]).map(function(n){ return personName(n,roster); }).join(', '))+'</b></td><td><span class="chip" style="font-size:11.5px;background:#ede9fe;color:#6d28d9">🧪 Tester</span></td><td>'+e(t.className||'–')+'</td><td>–</td><td style="text-align:left;white-space:normal;font-size:12px">'+e(t.note||'')+'</td><td class="muted small">'+(t.src==='file'?'Trợ lý':'Trên máy này '+(t.id?'<button class="link small" data-tqdel="'+e(t.id)+'">xoá</button>':''))+'</td></tr>'; }).join('')+
        '</tbody></table></div>':'<div class="muted small">Tháng này chưa ghi nhận buổi nghỉ / tester nào.</div>')+
      '<div class="muted small" style="margin-top:8px">Ghi trên web được lưu trên trình duyệt của máy này (giống mục Chấm công). Trợ lý Antigravity ghi vào file <code>staff_att.json</code> để mọi máy cùng thấy.</div></div>';
  }
  $('#tb').innerHTML=h; TQ.bindNav();
  $('#tqStM').onclick=function(){ TQ.st.mode='month'; renderStaff(); };
  $('#tqStY').onclick=function(){ TQ.st.mode='year'; renderStaff(); };
  if($('#tqStYear')) $('#tqStYear').onchange=function(){ TQ.st.year=+this.value; renderStaff(); };
  if($('#tqStMonth')) $('#tqStMonth').onchange=function(){ TQ.st.month=this.value; renderStaff(); };
  $('#tqStRf').onclick=function(){ renderStaff(true); };
  $('#tqLeave').onclick=function(){ leaveModal(roster); };
  $('#tqTester').onclick=function(){ testerModal(roster); };
  if($('#tqTester2')) $('#tqTester2').onclick=function(){ testerModal(roster); };
  $$('[data-tqtst]').forEach(function(b){ b.onclick=function(){ var p=b.dataset.tqtst.split('|'); testerModal(roster, p[0], p[1]); }; });
  $$('[data-tqym]').forEach(function(td){ td.onclick=function(){ TQ.st.mode='month'; TQ.st.month=td.dataset.tqym; renderStaff(); window.scrollTo(0,0); }; });
  $$('[data-tqdel]').forEach(function(b){ b.onclick=function(){ if(!confirm('Xoá ghi nhận tester này?')) return; saveLocalTesters(localTesters().filter(function(t){ return t.id!==b.dataset.tqdel; })); renderStaff(); }; });
}
function staffOptions(roster, sel){ return roster.map(function(p){ return '<option value="'+e(p.id)+'"'+(sel===p.id?' selected':'')+'>'+e(p.name)+' – '+(p.role==='teacher'?'Giáo viên':'Trợ giảng')+'</option>'; }).join(''); }
function classOptions(sel){ return (SL.classes||[]).filter(function(c){ return c.schedule; }).map(function(c){ return '<option'+(c.name===sel?' selected':'')+'>'+e(c.name)+'</option>'; }).join(''); }
function leaveModal(roster){
  var body='<h3>📝 Ghi nhận báo nghỉ / thay ca</h3>'+
    '<label class="f">Người nghỉ *</label><select id="tq_lp">'+staffOptions(roster)+'</select>'+
    '<div class="row" style="gap:8px"><div style="flex:1"><label class="f">Lớp *</label><select id="tq_lc">'+classOptions()+'</select></div>'+
    '<div style="flex:1"><label class="f">Loại buổi</label><select id="tq_lt"><option value="regular">Ca học thường</option><option value="exam">Buổi kiểm tra tháng</option></select></div></div>'+
    '<div class="row" style="gap:8px"><div style="flex:1"><label class="f">Ngày nghỉ *</label><input type="date" id="tq_ld" value="'+iso(today())+'"></div>'+
    '<div style="flex:1"><label class="f">Người dạy/trực thay</label><select id="tq_ls"><option value="">(Không có / lớp nghỉ)</option>'+staffOptions(roster)+'<option value="hannah">Cô Hannah</option></select></div></div>'+
    '<label class="f">Lý do / ghi chú</label><input id="tq_ln" placeholder="VD: Cô bận gia đình… (ghi &quot;lớp nghỉ&quot; nếu cả lớp nghỉ)">';
  modal(body,[{label:'Huỷ',value:false,cls:'plain'},{label:'💾 Lưu',value:true}]).then(function(ok){
    if(!ok) return;
    var date=$('#tq_ld').value; if(!date){ toast('Chọn ngày nghỉ'); return; }
    var pid=$('#tq_lp').value, sub=$('#tq_ls').value, p=roster.filter(function(x){ return x.id===pid; })[0]||{};
    var list=slGetPayrollLeaves();
    list.push({ id:'leave-'+Date.now(), personId:pid, personName:p.name, role:p.role, className:$('#tq_lc').value, sessionType:$('#tq_lt').value, date:date,
      subPersonId:sub||null, subPersonName:sub?(sub==='hannah'?'Cô Hannah':personName(sub,roster)):null, subPayRate:0, note:$('#tq_ln').value.trim(), createdAt:new Date().toISOString() });
    slSavePayrollLeaves(list); toast('Đã ghi nhận ✅'); renderStaff();
  });
}
function testerModal(roster, cls, date){
  var body='<h3>🧪 Ghi tester buổi kiểm tra tháng</h3>'+
    '<div class="row" style="gap:8px"><div style="flex:1"><label class="f">Lớp kiểm tra *</label><select id="tq_tc">'+classOptions(cls)+'</select></div>'+
    '<div style="flex:1"><label class="f">Ngày *</label><input type="date" id="tq_td" value="'+e(date||iso(today()))+'"></div></div>'+
    '<label class="f">Tester (chọn 1 hoặc nhiều người)</label><div class="clsbox" id="tq_tp" style="display:grid;grid-template-columns:1fr 1fr;gap:4px">'+
      roster.map(function(p){ return '<label style="font-weight:500"><input type="checkbox" value="'+e(p.id)+'"> '+e(p.name)+'</label>'; }).join('')+'</div>'+
    '<label class="f">Ghi chú</label><input id="tq_tn" placeholder="VD: quay video speaking, chấm nói…">';
  modal(body,[{label:'Huỷ',value:false,cls:'plain'},{label:'💾 Lưu',value:true}]).then(function(ok){
    if(!ok) return;
    var people=[]; $$('#tq_tp input:checked').forEach(function(x){ people.push(x.value); });
    var d=$('#tq_td').value; if(!d||!people.length){ toast('Chọn ngày và ít nhất 1 tester'); return; }
    var a=localTesters(); a.push({ id:'tst-'+Date.now(), date:d, className:$('#tq_tc').value, people:people, note:$('#tq_tn').value.trim(), createdAt:new Date().toISOString() });
    saveLocalTesters(a); toast('Đã ghi tester ✅'); renderStaff();
  });
  // modal() vẽ đồng bộ nên có thể đọc ngay các ô vừa vẽ
}

/* =====================================================================
   💰 ĐÓNG HỌC PHÍ – từng lớp, 12 tháng trong năm
   ===================================================================== */
function renderFee(force){
  var t0=today();
  if(!TQ.fee.year) TQ.fee.year=t0.getFullYear();
  if(force || !SL.loaded){
    loadingBox('fee','Đang tải Sổ Lớp…');
    TQ.ensureSL(force).then(function(){ if(T.tab==='ov'&&T.ovSub==='fee') renderFee(); }).catch(function(err){ errBox('fee',err,function(){ renderFee(true); }); });
    return;
  }
  var Y=TQ.fee.year, cls=feeClasses();
  if(TQ.fee.cls!=='all' && !cls.some(function(c){ return c.name===TQ.fee.cls; })) TQ.fee.cls='all';
  var show=TQ.fee.cls==='all'?cls:cls.filter(function(c){ return c.name===TQ.fee.cls; });
  var h=head('fee','💰 Đóng học phí – Năm '+Y,'Mỗi cột là 1 tháng dương lịch; ô ghi tháng khoá học bắt đầu trong tháng đó (VD "T4" = học phí tháng 4 của khoá). Đã đóng tính theo cột "Đã đóng tháng" trong Sổ Lớp (đóng tháng 5 nghĩa là đã đóng đủ tới tháng 5).');
  h+='<div class="tqbar"><label class="small">Năm <select id="tqFeeY">'+[t0.getFullYear()-1,t0.getFullYear(),t0.getFullYear()+1].map(function(y){ return '<option'+(y===Y?' selected':'')+'>'+y+'</option>'; }).join('')+'</select></label>'+
    '<button class="btn sm plain" id="tqFeeRf">↻ Tải lại Sổ Lớp</button></div>';
  h+='<div class="filter"><button data-tqfc="all" class="'+(TQ.fee.cls==='all'?'on':'')+'">Tất cả lớp ('+cls.length+')</button>'+cls.map(function(c){ return '<button data-tqfc="'+e(c.name)+'" class="'+(TQ.fee.cls===c.name?'on':'')+'">'+e(c.name)+'</button>'; }).join('')+'</div>';
  var fees=TQ.feeAlerts(); TQ._lastFees=fees; TQ._lastAbs=TQ.mt?TQ.absAlerts():[];
  h+='<div class="card tqal" style="'+(fees.length?'':'border-color:#bbf7d0;background:#f6fffa')+'"><div class="row between" style="flex-wrap:wrap;gap:8px"><h3 style="'+(fees.length?'':'color:#166534')+'">💸 Nợ học phí trên '+TQ.FEE_DAYS+' ngày: '+fees.length+' bạn – nhắn báo cô Hannah</h3>'+(fees.length?'<button class="btn sm" id="tqFeeRep">📋 Sao chép danh sách gửi cô Hannah</button>':'')+'</div>'+
    (fees.length?fees.map(function(x){ var r=x.r; return '<div class="tqr"><div class="who"><b>'+e(r.s.name)+'</b> <span class="chip" style="font-size:11.5px">'+e(x.c.name)+'</span><div class="why">Chưa đóng tháng '+r.firstDue.n+(r.dueCount>1?' (nợ '+r.dueCount+' tháng)':'')+' · '+r.days+' ngày (từ '+dm(r.since)+')</div><div class="muted small">'+(r.pn?'Đã đóng đến tháng '+r.pn+(r.s.lastPaidDate?' · lần cuối '+e(r.s.lastPaidDate)+(r.s.lastPaidAmount?' ('+money(r.s.lastPaidAmount)+')':''):''):'Chưa ghi nhận đóng phí')+' · HP '+money(r.s.monthlyFeeApplied||r.s.originalFee)+(r.s.phone?' · 📞 '+e(r.s.phone):'')+'</div></div></div>'; }).join(''):'<div class="muted small">✅ Không có bạn nào.</div>')+'</div>';
  var untracked=[];
  h+=show.map(function(c){
    var f=feeClass(c);
    if(!f.tracked) untracked.push(c.name);
    var curPaid=f.cur?f.rows.filter(function(r){ return r.cells[f.cur.n]==='paid'; }).length:0;
    var curTotal=f.cur?f.rows.filter(function(r){ return r.cells[f.cur.n]!=='none'; }).length:0;
    var overdue=f.rows.filter(function(r){ return f.tracked && r.days>TQ.FEE_DAYS; }).length;
    var byMonth={}; f.cms.forEach(function(x){ if(x.start.getFullYear()!==Y) return; var k=x.start.getMonth()+1; (byMonth[k]=byMonth[k]||[]).push(x); });
    var thead='<tr><th class="nm">Học viên ('+f.rows.length+')</th>';
    for(var m=1;m<=12;m++) thead+='<th>T'+m+'/'+String(Y).slice(2)+'<br><span style="font-weight:500;color:var(--muted)">'+(byMonth[m]?byMonth[m].map(function(x){ return 'khoá T'+x.n+(x.est?'*':''); }).join(', '):'')+'</span></th>';
    thead+='<th>Đã đóng đến</th><th>Lần đóng gần nhất</th><th>Học phí</th><th>Tình trạng</th></tr>';
    var body=f.rows.map(function(r){
      var tds='';
      for(var m=1;m<=12;m++){
        var xs=byMonth[m];
        if(!xs){ tds+='<td class="x">·</td>'; continue; }
        var st=xs.map(function(x){ return r.cells[x.n]; });
        var cl=st.indexOf('due')>=0?'d':(st.indexOf('paid')>=0?'p':(st.indexOf('future')>=0?'f':(st.indexOf('unk')>=0?'u':'x')));
        tds+='<td class="'+cl+'">'+xs.map(function(x){ var s=r.cells[x.n]; var ic={paid:'✅',due:'❌',future:'⏳',unk:'?',none:'–'}[s];
          var tt={paid:'Đã đóng',due:'Chưa đóng',future:'Chưa tới hạn',unk:'Chưa có dữ liệu',none:'Chưa vào lớp'}[s];
          return '<span class="ch" title="Tháng '+x.n+' khoá bắt đầu '+dmy(x.start)+(x.est?' (ước tính)':'')+' · '+tt+'">'+ic+' T'+x.n+'</span>'; }).join('')+'</td>';
      }
      var stt=r.firstDue?(r.days>TQ.FEE_DAYS&&f.tracked?'<span class="chip bad" style="font-size:11.5px">❗ Nợ '+r.days+' ngày</span>':'<span class="chip sun" style="font-size:11.5px">Chưa đóng T'+r.firstDue.n+' · '+r.days+' ngày</span>'):'<span class="chip ok" style="font-size:11.5px">Đã đóng đủ</span>';
      return '<tr class="'+(f.tracked&&r.days>TQ.FEE_DAYS?'hot':'')+'"><td class="nm">'+e(r.s.name)+(r.s.discountNote?'<div class="muted small">🏷️ '+e(r.s.discountNote)+'</div>':'')+'</td>'+tds+
        '<td><b>'+(r.pn?'Tháng '+r.pn:'–')+'</b></td><td>'+e(r.s.lastPaidDate||'–')+(r.s.lastPaidAmount?'<div class="muted small">'+money(r.s.lastPaidAmount)+'</div>':'')+'</td><td>'+money(r.s.monthlyFeeApplied||r.s.originalFee)+'</td><td>'+stt+'</td></tr>';
    }).join('');
    return '<details class="card tqcard"'+(TQ.fee.cls!=='all'||overdue?' open':'')+'><summary style="cursor:pointer"><div class="row between" style="display:inline-flex;width:calc(100% - 20px);gap:8px;flex-wrap:wrap;vertical-align:top"><div><h3>'+e(c.name)+'</h3><div class="meta">'+[c.branch,c.schedule,'HP '+money(c.monthlyFee)].filter(Boolean).map(e).join(' · ')+'</div></div>'+
      '<div class="chips">'+(f.cur?'<span class="chip brand">Khoá đang học tháng '+f.cur.n+' (từ '+dm(f.cur.start)+')</span>':'')+(f.cur?'<span class="chip '+(curPaid>=curTotal?'ok':'sun')+'">Đã đóng T'+f.cur.n+': '+curPaid+'/'+curTotal+'</span>':'')+(overdue?'<span class="chip bad">❗ '+overdue+' bạn nợ > '+TQ.FEE_DAYS+' ngày</span>':'')+(!f.tracked?'<span class="chip">Lớp chưa ghi đóng phí theo tháng</span>':'')+'</div></div></summary>'+
      (f.rows.length?'<div class="tqwrap" style="margin-top:8px"><table class="tqt tqf"><thead>'+thead+'</thead><tbody>'+body+'</tbody></table></div>':'<div class="muted small">Lớp chưa có học viên đang học.</div>')+
      '</details>';
  }).join('');
  h+='<div class="muted small" style="margin:6px 0 20px">✅ đã đóng · ❌ chưa đóng (đã tới tháng học) · ⏳ chưa tới hạn · ? chưa có dữ liệu (Sổ Lớp chưa ghi tháng đã đóng) · – chưa vào lớp · * tháng khoá ước tính (Sổ Lớp chưa ghi ngày bắt đầu).'+
    (untracked.length?'<br>Lớp chưa ghi "Đã đóng tháng" cho bạn nào nên không tính nợ: '+untracked.map(e).join(', ')+'.':'')+'</div>';
  $('#tb').innerHTML=h; TQ.bindNav();
  $('#tqFeeY').onchange=function(){ TQ.fee.year=+this.value; renderFee(); };
  $('#tqFeeRf').onclick=function(){ renderFee(true); };
  if($('#tqFeeRep')) $('#tqFeeRep').onclick=function(){ copyText(reportMsg([], fees).replace(/\n🚨[\s\S]*?\n\n/,'\n')); };
  $$('[data-tqfc]').forEach(function(b){ b.onclick=function(){ TQ.fee.cls=b.dataset.tqfc; renderFee(); }; });
}

})();
