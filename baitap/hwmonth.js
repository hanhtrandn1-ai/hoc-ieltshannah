/* =====================================================================
   hwmonth.js – Chia bài tập về nhà theo "THÁNG THỨ 1, 2, 3…" của khoá học
   • Số tháng lấy từ tên bài: "Movers 4.5 – …" → tháng thứ 4, buổi 5.
   • Bài không có số (vd "Xây Nền – buổi 01/12") → xếp vào tháng của bài có số gần nhất cùng lớp.
   • Lớp không đánh số bài (IELTS…) → chia theo tháng dương lịch của ngày giao.
   • Chỉ hiện tháng đã có bài được giao → chưa học tới tháng 6 thì không có tab tháng 6.
   Dùng ở: trang học viên (thanh tháng + "tháng này con đã làm …/8"),
           ✏️ Sửa bài tập về nhà (bảng từng tháng, không cộng dồn), 📚 Bài tập (lọc theo tháng).
   ===================================================================== */
(function(){
'use strict';
var HM = window.HM = { TARGET:8 };

function numOf(a){
  var m=String((a&&a.title)||'').match(/(?:^|[^\d.\/])(\d{1,2})\.([1-9])(?!\d)/);
  return m ? {m:+m[1], s:+m[2]} : null;
}
HM.numOf = numOf;

/* Chia danh sách bài thành các tháng. dateOf(a) = ngày giao (ISO). */
HM.group = function(list, dateOf){
  dateOf = dateOf || function(a){ return a.createdAt||''; };
  var items = (list||[]).map(function(a){ return { a:a, n:numOf(a), d:String(dateOf(a)||'') }; });
  var numbered = items.filter(function(x){ return x.n; }).sort(function(x,y){ return x.d<y.d?-1:x.d>y.d?1:0; });
  items.forEach(function(x){
    if(x.n){ x.key='m'+x.n.m; x.label='Tháng thứ '+x.n.m; x.ord=x.n.m; x.sub=x.n.s; x.course=true; return; }
    if(numbered.length){
      var prev=null, next=null;
      numbered.forEach(function(y){ if(y.d && x.d && y.d<=x.d) prev=y; else if(!next && y.d>x.d) next=y; });
      var ref=prev||next||numbered[numbered.length-1];
      x.key='m'+ref.n.m; x.label='Tháng thứ '+ref.n.m; x.ord=ref.n.m; x.sub=9; x.course=true; return;
    }
    var dt=x.d?new Date(x.d):new Date(), k=dt.getFullYear()*100+dt.getMonth()+1;
    x.key='c'+k; x.label='Tháng '+(dt.getMonth()+1)+'/'+dt.getFullYear(); x.ord=k; x.sub=0; x.course=false;
  });
  var map={}, out=[];
  items.forEach(function(x){
    var g=map[x.key];
    if(!g){ g=map[x.key]={key:x.key, label:x.label, ord:x.ord, course:x.course, items:[], _x:[]}; out.push(g); }
    g._x.push(x);
  });
  out.forEach(function(g){
    g._x.sort(function(p,q){ return (p.sub-q.sub) || (p.d<q.d?-1:p.d>q.d?1:0); });
    g.items=g._x.map(function(x){ return x.a; });
    g.subs=g._x.map(function(x){ return x.n ? x.n.m+'.'+x.n.s : ''; });
    g.dates=g._x.map(function(x){ return x.d; });
    g.last=g.dates.reduce(function(p,d){ return d>p?d:p; },'');
    delete g._x;
  });
  out.sort(function(p,q){ return p.ord-q.ord; });
  return out;
};
HM.pick = function(groups, key){
  if(!groups || !groups.length) return null;
  for(var i=0;i<groups.length;i++) if(groups[i].key===key) return groups[i];
  // mặc định: tháng có bài được giao gần đây nhất (không phải số tháng lớn nhất – phòng bài giao nhầm)
  var best=groups[groups.length-1];
  groups.forEach(function(g){ if(g.last && g.last>(best.last||'')) best=g; });
  return best;
};
/* chuẩn mỗi tháng: 8 buổi (lớp có đánh số); lớp không đánh số: số bài đã giao */
HM.target = function(g){ return g && g.course ? HM.TARGET : (g?g.items.length:0); };
/* số bài đã làm: bài giao lặp cùng 1 buổi (vd bản sao 4.2) chỉ tính 1 */
HM.doneCount = function(g, doneOf){
  var seen={}, n=0;
  g.items.forEach(function(a,i){ if(!doneOf(a)) return; var k=g.subs&&g.subs[i]?g.subs[i]:'#'+i; if(!seen[k]){ seen[k]=1; n++; } });
  return n;
};
HM.givenCount = function(g){ var seen={}, n=0; g.items.forEach(function(a,i){ var k=g.subs&&g.subs[i]?g.subs[i]:'#'+i; if(!seen[k]){ seen[k]=1; n++; } }); return n; };

/* ---------- CSS ---------- */
(function(){
  var css='.hm-wrap{margin:0 0 12px}'+
  '.hm-bar{display:flex;gap:6px;overflow-x:auto;padding:4px 2px 8px;scrollbar-width:thin;-webkit-overflow-scrolling:touch}'+
  '.hm-bar button{flex:0 0 auto;border:2px solid #E2E8F0;background:#fff;border-radius:14px;padding:7px 12px;font-weight:800;font-size:14px;cursor:pointer;color:#334155;font-family:inherit;display:flex;flex-direction:column;align-items:center;line-height:1.15;min-width:92px}'+
  '.hm-bar button small{font-size:11.5px;font-weight:800;margin-top:2px;border-radius:999px;padding:1px 7px;background:#F1F5F9;color:#475569}'+
  '.hm-bar button small.ok{background:#DCFCE7;color:#166534}.hm-bar button small.bad{background:#FEE2E2;color:#B91C1C}.hm-bar button small.sun{background:#FEF3C7;color:#92400E}'+
  '.hm-bar button.on{border-color:#6366F1;background:linear-gradient(135deg,#6366F1,#8B5CF6);color:#fff;box-shadow:0 6px 14px rgba(99,102,241,.3)}'+
  '.hm-bar button.on small{background:rgba(255,255,255,.25);color:#fff}'+
  '.hm-bar button.list{min-width:auto;border-style:dashed}'+
  '.hm-sum{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:#EEF2FF;border-radius:14px;padding:8px 12px;font-weight:800;color:#312E81;font-size:14px}'+
  '.hm-sum .bar{flex:1;min-width:120px;height:10px;background:#fff;border-radius:999px;overflow:hidden;position:relative}'+
  '.hm-sum .bar i{display:block;height:100%;background:linear-gradient(90deg,#22C55E,#16A34A);border-radius:999px}'+
  '.hm-sum .bar b{position:absolute;left:62.5%;top:0;bottom:0;width:2px;background:#F59E0B}'+
  '.smf-side .hm-bar{flex-wrap:wrap;overflow:visible;padding:2px 0 6px}.smf-side .hm-bar button{min-width:0;flex:1 1 calc(50% - 6px);font-size:13px;padding:6px 6px}'+
  '.smf-side .hm-sum{font-size:12.5px;padding:6px 8px}'+
  'table.hm-t{border-collapse:collapse;width:100%;font-size:13.5px}table.hm-t th,table.hm-t td{border-bottom:1px solid #EEF2F7;padding:7px 6px;text-align:center;white-space:nowrap}'+
  'table.hm-t th{background:#F8FAFC;font-size:12px;position:sticky;top:0}table.hm-t td.nm{text-align:left;font-weight:700;position:sticky;left:0;background:#fff}'+
  'table.hm-t tr.low td.nm{color:#B91C1C}';
  var s=document.createElement('style'); s.textContent=css; document.head.appendChild(s);
})();

/* Thanh tháng. opts: {cur, doneOf(a)→bool, extra:'<button…>', attr:'data-hm'} */
HM.bar = function(groups, opts){
  opts=opts||{}; var attr=opts.attr||'data-hm';
  return '<div class="hm-bar">'+(opts.extra||'')+groups.map(function(g){
    var on=g.key===opts.cur, chip='';
    if(opts.doneOf){
      var d=HM.doneCount(g, opts.doneOf), t=HM.target(g);
      var cls = d>=Math.min(5,t)&&g.course ? 'ok' : (d>=t?'ok':(g.items.length-d>0?'bad':'sun'));
      chip='<small class="'+cls+'">'+d+'/'+t+(opts.unit||'')+'</small>';
    } else if(opts.countOf){ chip='<small>'+opts.countOf(g)+'</small>'; }
    return '<button type="button" '+attr+'="'+g.key+'" class="'+(on?'on':'')+'">'+(g.course?'📅 ':'🗓️ ')+g.label+chip+'</button>';
  }).join('')+'</div>';
};
/* Dòng tổng kết của 1 tháng */
HM.sum = function(g, done, who){
  var t=HM.target(g), pct=t?Math.min(100,Math.round(done/t*100)):0;
  var msg = g.course
    ? (who||'Con')+' đã làm <b>'+done+'/'+t+'</b> bài tháng này'+(HM.givenCount(g)<t?' <span style="font-weight:700;color:#6366F1">(cô đã giao '+HM.givenCount(g)+' bài)</span>':'')+(done>=5?' · ✅ đạt chuẩn 5/8':' · cần ≥ 5/8')
    : (who||'Con')+' đã làm <b>'+done+'/'+t+'</b> bài cô giao tháng này';
  return '<div class="hm-sum">📅 '+g.label+' · '+msg+'<div class="bar"><i style="width:'+pct+'%"></i>'+(g.course?'<b></b>':'')+'</div></div>';
};

/* ==================== GIÁO VIÊN: bảng 1 tháng của 1 lớp ==================== */
function z(n){ return n<10?'0'+n:''+n; }
function ddmm(iso){ if(!iso) return ''; var d=new Date(iso); return isNaN(d)?'':z(d.getDate())+'/'+z(d.getMonth()+1); }
/* Các tháng của 1 lớp (từ danh sách bài đã tải T.data.assignments – không cần chờ máy chủ) */
HM.classGroups = function(assignments, cls, lv){
  var list=(assignments||[]).filter(function(a){
    if(lv && a.level!==lv) return false;
    var g=a.assignedAt||{};
    if((a.classes||[]).indexOf(cls)>=0) return !!(g[cls]||g['*']||a.published);
    return !(a.classes||[]).length && !!g['*'];
  });
  return HM.group(list, function(a){ return giveDate(a, cls); });
};

HM.renderTeacherMonth = function(box, cls, lv, key){
  if(!D.data){
    box.innerHTML='<div class="loading"><div><div class="spin"></div>Đang tải bài làm của lớp…</div></div>';
    api('t_scores',T.pin).then(function(d){ D.data=d; if(T.tab==='students' && T.stCls===cls) tabStudents(); })
      .catch(function(e){ box.innerHTML='<div class="card err">'+esc(e.message||e)+'</div>'; });
    return;
  }
  var d=D.data;
  var groups=HM.classGroups(d.assignments, cls, lv), g=HM.pick(groups, key);
  if(!g){ box.innerHTML='<div class="card empty"><div class="e">📭</div>Lớp này chưa được giao bài nào.</div>'; return; }
  var studsAll=d.students.filter(function(s){ return s.active && s.note===cls; });
  var studsLv=lv ? studsAll.filter(function(s){ return s.level===lv || (s.levels && s.levels.indexOf(lv)>=0); }) : studsAll;
  var studsRaw=(studsLv.length ? studsLv : studsAll).sort(function(a,b){ return a.name.localeCompare(b.name,'vi'); });
  var sub={}; d.submissions.forEach(function(x){ sub[x.assignmentId+'|'+x.studentId]=x; });
  var extDone=d.extDone||{};
  function cellOf(a,s){
    var k=a.id+'|'+s.id, x=sub[k], e=extDone[k]||0, total=a.partsTotal||1, inApp=total-(a.partsExt||0);
    var app = x ? (x.partsDone==null ? inApp : Math.min(inApp, x.partsDone)) : 0;
    var done=app+e, sc=(d.scores||{})[k];
    return {x:x, v:sc==null?finalScore(x):sc, done:done, total:total, full:done>=total, any:!!x||e>0};
  }
  var cols=g.items, t=HM.target(g);
  var rowsAll=studsRaw.map(function(s){
    var cells=cols.map(function(a){ return cellOf(a,s); });
    var seen={}, done=0;
    cells.forEach(function(c,i){ if(!c.full) return; var k=g.subs[i]||'#'+i; if(!seen[k]){ seen[k]=1; done++; } });
    var sc=cells.filter(function(c){ return c.v!=null; });
    var avg=sc.length?Math.round(sc.reduce(function(p,c){ return p+c.v; },0)/sc.length*10)/10:null;
    return {s:s, cells:cells, done:done, avg:avg};
  });
  var byNm={};
  rowsAll.forEach(function(r){
    var nk=String(r.s.name||'').trim().toLowerCase().replace(/\s+/g,' ');
    var prev=byNm[nk];
    if(!prev || r.done>prev.done || (r.done===prev.done && (r.avg||-1)>(prev.avg||-1))) byNm[nk]=r;
  });
  var rows=Object.keys(byNm).map(function(k){ return byNm[k]; }).sort(function(a,b){ return b.done-a.done || (b.avg||0)-(a.avg||0) || a.s.name.localeCompare(b.s.name,'vi'); });
  var pass=rows.filter(function(r){ return r.done>=Math.min(5,t); }).length;
  var full=rows.reduce(function(p,r){ return p+r.done; },0);
  function color(c){ if(!c.any) return ''; if(!c.full) return 'background:#FFF3D6;color:#8A5B00';
    var v=c.v; return v==null||v>=9?'background:#DDF5E5;color:#0E6B34':v>=7?'background:#E7F3FF;color:#1D5FA8':v>=5?'background:#FFF3D6;color:#8A5B00':'background:#FBE3E0;color:#B3261E'; }
  function txt(c){ if(!c.any) return '<span class="muted">–</span>'; if(c.v!=null) return fmtScore(c.v)+(c.full?'':'<div style="font-size:10.5px">'+c.done+'/'+c.total+' phần</div>'); return c.full?'✔':c.done+'/'+c.total; }
  var top3 = rows.slice(0, 3);
  var medals = ['🥇','🥈','🥉'];
  var topColors = ['linear-gradient(135deg,#FEF3C7,#FDE68A);border-color:#F59E0B','linear-gradient(135deg,#F1F5F9,#E2E8F0);border-color:#94A3B8','linear-gradient(135deg,#FFEDD5,#FED7AA);border-color:#FB923C'];
  var podium = top3.length ? (
    '<div style="background:#FFFBEB;border:2px solid #FDE68A;border-radius:16px;padding:12px 14px;margin-bottom:10px">' +
      '<div style="font-weight:800;color:#92400E;margin-bottom:8px;font-size:14px">🏆 Xếp hạng ' + esc(g.label) + ' (Top 1, 2, 3)</div>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px">' +
        top3.map(function(r, idx) {
          return '<div style="background:' + topColors[idx] + ';border:2px solid;border-radius:12px;padding:9px 12px;display:flex;align-items:center;gap:8px;cursor:pointer" data-hmpf="' + esc(r.s.id) + '">' +
            '<span style="font-size:24px;line-height:1">' + medals[idx] + '</span>' +
            '<div style="min-width:0"><div style="font-weight:800;font-size:13.5px;color:#1E293B;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Top ' + (idx+1) + ': ' + esc(r.s.name) + '</div>' +
            '<div style="font-size:12px;font-weight:700;color:#475569">Đã làm ' + r.done + '/' + t + ' · ĐTB ' + (r.avg==null?'–':fmtScore(r.avg)) + '</div></div>' +
          '</div>';
        }).join('') +
      '</div>' +
    '</div>'
  ) : '';
  box.innerHTML=
    '<div class="chips" style="margin:2px 0 10px"><span class="chip brand">'+esc(g.label)+'</span><span class="chip">Cô đã giao '+HM.givenCount(g)+(g.course?'/8':'')+' bài</span>'+
      '<span class="chip ok">Cả lớp làm đủ '+full+'/'+(rows.length*cols.length)+' lượt</span>'+
      (g.course?'<span class="chip '+(pass===rows.length?'ok':'sun')+'">'+pass+'/'+rows.length+' bạn đạt ≥ 5/8</span>':'')+'</div>'+
    podium +
    '<div class="card" style="padding:0;overflow:auto;max-height:70vh"><table class="hm-t"><thead><tr><th>Hạng</th><th style="text-align:left">Học viên</th>'+
      cols.map(function(a,i){ return '<th title="'+esc(a.title)+'">'+(g.subs[i]?'Buổi '+esc(g.subs[i]):'Bài '+(i+1))+'<div class="muted" style="font-weight:600">'+ddmm(g.dates[i])+'</div></th>'; }).join('')+
      '<th>Đã làm</th><th>ĐTB</th></tr></thead><tbody>'+
      rows.map(function(r, rIdx){
        var rkHtml = rIdx<3 ? '<span style="font-size:16px">'+medals[rIdx]+'</span>' : '<b>#'+(rIdx+1)+'</b>';
        return '<tr class="'+(g.course&&r.done<Math.min(5,t)?'low':'')+'"><td>'+rkHtml+'</td><td class="nm" data-hmpf="'+esc(r.s.id)+'" style="cursor:pointer;text-decoration:underline;text-underline-offset:2px" title="Bấm mở hồ sơ '+esc(r.s.name)+'">'+esc(r.s.name)+'</td>'+
        r.cells.map(function(c,ci){
          var a=cols[ci];
          return '<td'+(c.any?' data-hma="'+esc(a.id)+'" data-hms="'+esc(r.s.id)+'" data-hmn="'+esc(r.s.name)+'" data-hmt="'+esc(a.title)+'" title="Bấm để xem bài, nghe phát âm &amp; chấm lại"':'')+' style="'+color(c)+(c.any?';cursor:pointer':'')+'">'+txt(c)+'</td>';
        }).join('')+
        '<td><b>'+r.done+'/'+t+'</b></td><td>'+(r.avg==null?'–':fmtScore(r.avg))+'</td></tr>'; }).join('')+
    '</tbody></table></div>'+
    '<p class="muted small">💡 <b>Bấm thẳng vào ô điểm từng buổi</b> để xem bài, nghe phát âm &amp; chấm/nhận xét lại; hoặc bấm vào <b>tên học viên</b> để mở hồ sơ cả khoá. Xanh = làm đủ, vàng = làm một phần, – = chưa làm.</p>'+
    '<div class="row"><button class="btn sm soft" id="hmLow">📋 DS chưa đạt 5/8 tháng này</button><button class="btn sm plain" id="hmLast">🔔 DS chưa làm bài gần nhất</button><button class="btn sm plain" id="hmRf">↻ Tải lại</button></div>';
  box.querySelectorAll('[data-hma]').forEach(function(td){
    td.onclick=function(){ if(window.openHwGradeModal) openHwGradeModal(td.dataset.hma, td.dataset.hms, td.dataset.hmn, td.dataset.hmt); };
  });
  box.querySelectorAll('[data-hmpf]').forEach(function(td){
    td.onclick=function(){ if(typeof openProfile==='function') openProfile(td.dataset.hmpf); };
  });
  $('#hmRf').onclick=function(){ D.data=null; tabStudents(); };
  $('#hmLow').onclick=function(){
    var low=rows.filter(function(r){ return r.done<Math.min(5,t); });
    copyText(low.length?'📌 '+cls+' – '+g.label+': các bạn chưa làm đủ 5/8 bài tập về nhà:\n'+low.map(function(r,i){ return (i+1)+'. '+r.s.name+' ('+r.done+'/'+t+' bài)'; }).join('\n')+'\nPhụ huynh nhắc con làm bù giúp cô nhé. Cảm ơn ạ!'
      :'🎉 '+cls+' – '+g.label+': cả lớp đã làm đủ từ 5/8 bài trở lên!');
  };
  $('#hmLast').onclick=function(){
    var i=cols.length-1, a=cols[i], miss=rows.filter(function(r){ return !r.cells[i].full; });
    copyText(miss.length?'📌 Bài "'+a.title+'" – các bạn chưa làm xong:\n'+miss.map(function(r,n){ return (n+1)+'. '+r.s.name; }).join('\n')+'\nPhụ huynh nhắc con hoàn thành trước buổi học sau giúp cô nhé. Cảm ơn ạ!'
      :'🎉 Cả lớp đã làm đủ bài "'+a.title+'".');
  };
};
})();
