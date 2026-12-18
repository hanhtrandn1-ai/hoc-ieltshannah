/* =====================================================================
   choose_students.js – English Classroom Student Picker & Group Maker
   Uses AI-illustrated 16:9 cartoon backgrounds + detailed animated sprites:
     1. Basket Catch (Countryside Duck Catching)
     2. Claw Machine (Plushie Grabber)
     3. Magnet Crane (Robot Scrapyard)
     4. Fish Tank (Aquarium Scoop)
   + Duck Race, Lucky Wheel, Mystery Cards & English Group Maker
   ===================================================================== */
(function(){
'use strict';

function esc(s){ return String(s||'').replace(/[&<>"']/g,function(m){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]; }); }
function shortName(n){ var p=String(n).trim().split(/\s+/); return p.length>2?p.slice(-2).join(' '):n; }
function shuffle(a){ a=a.slice(); for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=a[i]; a[i]=a[j]; a[j]=t; } return a; }

var BG_CACHE={};
function getBg(name){
  if(!BG_CACHE[name]){
    var im=new Image();
    im.src='./assets/choose/'+name;
    BG_CACHE[name]=im;
  }
  return BG_CACHE[name];
}
['bg_basket.jpg','bg_claw.jpg','bg_magnet.jpg','bg_fish.jpg'].forEach(getBg);

function separateActors(arr, minX, maxX, minY, maxY, minDist){
  var md=minDist||82;
  for(var i=0;i<arr.length;i++){
    for(var j=i+1;j<arr.length;j++){
      var a=arr[i], b=arr[j], dx=b.x-a.x, dy=b.y-a.y, d=Math.hypot(dx,dy)||1;
      if(d<md){
        var push=(md-d)*0.1, nx=dx/d, ny=dy/d;
        a.x=Math.max(minX,Math.min(maxX,a.x-nx*push));
        a.y=Math.max(minY,Math.min(maxY,a.y-ny*push));
        b.x=Math.max(minX,Math.min(maxX,b.x+nx*push));
        b.y=Math.max(minY,Math.min(maxY,b.y+ny*push));
      }
    }
  }
}

function drawNamePill(ctx, text, x, y, highlight){
  ctx.font='800 12px Nunito, sans-serif';
  var tw=ctx.measureText(text).width+16;
  ctx.fillStyle=highlight?'#FEF08A':'rgba(255,255,255,0.96)';
  ctx.beginPath();
  if(ctx.roundRect) ctx.roundRect(x-tw/2, y-10, tw, 20, 10);
  else ctx.rect(x-tw/2, y-10, tw, 20);
  ctx.fill();
  ctx.strokeStyle=highlight?'#D97706':'#1E293B';
  ctx.lineWidth=highlight?2.4:1.6;
  ctx.stroke();
  ctx.fillStyle='#0F172A';
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.fillText(text, x, y);
}

function drawBubble(ctx, text, x, y){
  ctx.font='800 12.5px Nunito, sans-serif';
  var tw=ctx.measureText(text).width+18;
  ctx.fillStyle='#FFFFFF';
  ctx.beginPath();
  if(ctx.roundRect) ctx.roundRect(x-tw/2, y-14, tw, 24, 12);
  else ctx.rect(x-tw/2, y-14, tw, 24);
  ctx.fill();
  ctx.strokeStyle='#1E293B'; ctx.lineWidth=1.8; ctx.stroke();
  ctx.fillStyle='#0F172A'; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText(text, x, y-2);
}

window.openChooseStudents = function(all, cls, called, FUN, toast){
  if(!all.length){ toast('No active students in this class'); return; }
  var L=document.getElementById('layer');
  var mode=FUN.pickMode||'basket', rafId=null;
  var closeAll=function(){ if(rafId){ cancelAnimationFrame(rafId); rafId=null; } L.innerHTML=''; };

  function getPool(){
    var el=document.getElementById('pkskip');
    var skip=el?el.checked:(FUN.skip!==false);
    FUN.skip=skip;
    var pool=all.filter(function(n){ return !skip || called.indexOf(n)<0; });
    if(!pool.length){ called.length=0; pool=all.slice(); toast('All students called – starting a new round!'); }
    return {pool:shuffle(pool), skip:skip};
  }

  function renderShell(){
    if(rafId){ cancelAnimationFrame(rafId); rafId=null; }
    var st=getPool(), pool=st.pool, skip=st.skip;
    var tabs=[
      {id:'basket', label:'🧺 Basket Catch'},
      {id:'claw', label:'🧸 Claw Machine'},
      {id:'magnet', label:'🧲 Magnet Crane'},
      {id:'fish', label:'🐠 Fish Tank'},
      {id:'duck', label:'🦆 Duck Race'},
      {id:'wheel', label:'🎡 Lucky Wheel'},
      {id:'cards', label:'🃏 Mystery Cards'}
    ];
    L.innerHTML='<div class="pfv funv"><div class="pfbar"><button class="btn sm plain" id="pkx">✕ Close</button><b>🎯 Choose Students – '+esc(cls)+'</b><span class="muted small" style="margin-left:auto">'+pool.length+' students</span></div>'+
      '<div style="display:flex;gap:6px;flex-wrap:wrap;padding:8px 14px;background:#F8FAFC;border-bottom:1px solid #E2E8F0;align-items:center">'+
        tabs.map(function(tb){ return '<button class="btn sm '+(mode===tb.id?'':'plain')+'" data-pkmode="'+tb.id+'">'+tb.label+'</button>'; }).join('')+
        '<label class="switch small" style="margin-left:auto"><input type="checkbox" id="pkskip" '+(skip?'checked':'')+'> Skip already called'+(called.length?' ('+called.length+')':'')+'</label>'+
      '</div>'+
      '<div id="pkstage" style="flex:1;overflow:auto;padding:12px"></div></div>';
    L.querySelector('#pkx').onclick=closeAll;
    L.querySelector('#pkskip').onchange=renderShell;
    L.querySelectorAll('[data-pkmode]').forEach(function(b){ b.onclick=function(){ mode=FUN.pickMode=b.dataset.pkmode; renderShell(); }; });
    var stage=L.querySelector('#pkstage');
    if(mode==='basket') runBasket(stage, pool);
    else if(mode==='claw') runClaw(stage, pool);
    else if(mode==='magnet') runMagnet(stage, pool);
    else if(mode==='fish') runFish(stage, pool);
    else if(mode==='duck') runDuck(stage, pool);
    else if(mode==='wheel') runWheel(stage, pool);
    else runCards(stage, pool);
  }

  /* 1. BASKET CATCH (AI Countryside Meadow + Farmer with Bamboo Basket) */
  function runBasket(stage, pool){
    stage.innerHTML='<div class="dkwrap" style="max-width:880px;margin:0 auto"><div class="dkwin" id="bkwin">Click <b>Catch a Student!</b> to drop the bamboo basket 🧺</div>'+
      '<div style="border-radius:18px;overflow:hidden;border:3px solid #334155;background:#FAF8F0"><canvas id="bkcv" width="840" height="472" style="display:block;width:100%;height:auto"></canvas></div>'+
      '<div class="dkbar" style="justify-content:center"><button class="btn lg" id="bkgo">🧺 Catch a Student!</button></div></div>';
    var cv=stage.querySelector('#bkcv'), ctx=cv.getContext('2d'), btn=stage.querySelector('#bkgo'), winBox=stage.querySelector('#bkwin');
    var bg=getBg('bg_basket.jpg');
    var show=pool.slice(0, 16);
    var ducks=show.map(function(n, i){
      var col=i%4, row=Math.floor(i/4);
      return { name:n, sn:shortName(n), x:90+col*185+(Math.random()*40-20), y:265+row*48+(Math.random()*14-7),
        vx:(Math.random()-.5)*1.3, vy:(Math.random()-.5)*0.8, c:['#FDE047','#FFFFFF','#94A3B8','#B45309'][i%4], wing:['#FACC15','#E2E8F0','#64748B','#92400E'][i%4] };
    });
    var catcher={x:535, y:245}, state='idle', targetIdx=-1, missIdx=-1, timer=0;
    function frame(now){
      ctx.clearRect(0,0,840,472);
      if(bg.complete && bg.naturalWidth) ctx.drawImage(bg,0,0,840,472);
      else { ctx.fillStyle='#DCE8B2'; ctx.fillRect(0,0,840,472); }

      ducks.forEach(function(d, idx){
        if(state!=='caught' || idx!==targetIdx){
          d.x+=d.vx; d.y+=d.vy;
          if(d.x<60||d.x>780) d.vx*=-1;
          if(d.y<255||d.y>438) d.vy*=-1;
        }
      });
      separateActors(ducks, 60, 780, 255, 438, 86);

      ducks.forEach(function(d, idx){
        var dir=d.vx>=0?1:-1, bob=Math.sin(now/180+idx)*1.8;
        // Shadow
        ctx.fillStyle='rgba(0,0,0,0.16)'; ctx.beginPath(); ctx.ellipse(d.x, d.y+13, 18, 5, 0, 0, Math.PI*2); ctx.fill();
        // Feet
        ctx.strokeStyle='#EA580C'; ctx.lineWidth=2.5;
        ctx.beginPath(); ctx.moveTo(d.x-5,d.y+9); ctx.lineTo(d.x-6,d.y+14); ctx.moveTo(d.x+5,d.y+9); ctx.lineTo(d.x+6,d.y+14); ctx.stroke();
        // Body
        ctx.fillStyle=d.c; ctx.strokeStyle='#1E293B'; ctx.lineWidth=2.2;
        ctx.beginPath(); ctx.ellipse(d.x,d.y+bob,20,13,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
        // Wing
        ctx.fillStyle=d.wing; ctx.beginPath(); ctx.ellipse(d.x-dir*3,d.y+bob+1,11,6,dir*0.2,0,Math.PI*2); ctx.fill(); ctx.stroke();
        // Head + beak + eye
        ctx.fillStyle=d.c; ctx.beginPath(); ctx.arc(d.x+dir*14,d.y-10+bob,10,0,Math.PI*2); ctx.fill(); ctx.stroke();
        ctx.fillStyle='#F97316'; ctx.beginPath(); ctx.ellipse(d.x+dir*24,d.y-9+bob,6,3.5,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
        ctx.fillStyle='#0F172A'; ctx.beginPath(); ctx.arc(d.x+dir*16,d.y-12+bob,2.3,0,Math.PI*2); ctx.fill();
        ctx.fillStyle='#FFFFFF'; ctx.beginPath(); ctx.arc(d.x+dir*16.8,d.y-12.8+bob,0.9,0,Math.PI*2); ctx.fill();
        drawNamePill(ctx, d.sn, d.x, d.y-32+bob, state==='caught'&&idx===targetIdx);
      });

      if(state==='tease'){
        var md=ducks[missIdx];
        catcher.x+=(md.x-catcher.x)*0.08; catcher.y+=(md.y-22-catcher.y)*0.08;
        if(++timer>46){ state='seeking'; timer=0; }
      } else if(state==='seeking'){
        var td=ducks[targetIdx];
        catcher.x+=(td.x-catcher.x)*0.095; catcher.y+=(td.y-16-catcher.y)*0.095;
        if(Math.hypot(td.x-catcher.x, td.y-16-catcher.y)<12){
          state='caught'; called.push(td.name);
          winBox.innerHTML='<div class="confetti">🎉🧺✨</div><div class="dkname-big">'+esc(td.name)+'</div><div class="muted">BOP! Gotcha — It\'s your turn! 💪</div>';
          btn.disabled=false; btn.textContent='🔁 Catch Again'; btn.onclick=renderShell;
        }
      }

      // Farmer with Non La + sunglasses + woven bamboo basket
      ctx.save(); ctx.translate(catcher.x, catcher.y);
      ctx.strokeStyle='#1E293B'; ctx.lineWidth=2.2;
      ctx.fillStyle='rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(0,22,22,6,0,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#1E293B'; ctx.fillRect(-10,-8,8,24); ctx.fillRect(2,-8,8,24);
      ctx.fillStyle='#92400E'; ctx.beginPath(); ctx.roundRect(-15,-35,30,29,6); ctx.fill(); ctx.stroke();
      // Face + round sunglasses
      ctx.fillStyle='#FDBA74'; ctx.beginPath(); ctx.arc(0,-45,11,0,Math.PI*2); ctx.fill(); ctx.stroke();
      ctx.fillStyle='#0F172A'; ctx.fillRect(-8,-47,7,5); ctx.fillRect(1,-47,7,5);
      // Conical hat
      ctx.fillStyle='#FDE68A'; ctx.beginPath(); ctx.moveTo(-25,-48); ctx.lineTo(0,-70); ctx.lineTo(25,-48); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Woven bamboo basket (nom)
      ctx.fillStyle='rgba(217,119,6,0.28)'; ctx.strokeStyle='#78350F'; ctx.lineWidth=2.5;
      ctx.beginPath(); ctx.moveTo(-25,24); ctx.lineTo(-14,-7); ctx.lineTo(14,-7); ctx.lineTo(25,24); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.lineWidth=1.2;
      for(var bx=-14;bx<=14;bx+=7){ ctx.beginPath(); ctx.moveTo(bx*0.7,-7); ctx.lineTo(bx*1.3,24); ctx.stroke(); }
      if(state==='idle') drawBubble(ctx, 'Where are they...?', 0, -86);
      if(state==='tease') drawBubble(ctx, 'Almost...!', 0, -86);
      if(state==='caught') drawBubble(ctx, 'BOP! Gotcha! 😄', 0, -86);
      ctx.restore();
      rafId=requestAnimationFrame(frame);
    }
    btn.onclick=function(){ btn.disabled=true; targetIdx=Math.floor(Math.random()*ducks.length); missIdx=(targetIdx+1)%ducks.length; state=ducks.length>1?'tease':'seeking'; timer=0; winBox.innerHTML='Sneaking up with the bamboo basket… 🧺💨'; };
    rafId=requestAnimationFrame(frame);
  }

  /* 2. CLAW MACHINE (AI Arcade Cabinet + Cute Plushies) */
  function runClaw(stage, pool){
    stage.innerHTML='<div class="dkwrap" style="max-width:880px;margin:0 auto"><div class="dkwin" id="clwin">Click <b>Drop Claw!</b> to grab a plushie 🧸</div>'+
      '<div style="border-radius:18px;overflow:hidden;border:4px solid #BE185D;background:#1E1B4B"><canvas id="clcv" width="840" height="472" style="display:block;width:100%;height:auto"></canvas></div>'+
      '<div class="dkbar" style="justify-content:center"><button class="btn lg" id="clgo">🧸 Drop Claw!</button></div></div>';
    var cv=stage.querySelector('#clcv'), ctx=cv.getContext('2d'), btn=stage.querySelector('#clgo'), winBox=stage.querySelector('#clwin');
    var bg=getBg('bg_claw.jpg');
    var show=pool.slice(0, 14);
    var toys=show.map(function(n, i){
      var col=i%5, row=Math.floor(i/5);
      return { name:n, sn:shortName(n), x:225+col*84+(Math.random()*16-8), y:290+row*42, vx:(Math.random()-.5)*0.6,
        c:['#F9A8D4','#C4B5FD','#FDE047','#93C5FD','#FDBA74'][i%5], kind:i%3 };
    });
    var clawX=340, clawY=150, state='idle', targetIdx=-1;
    function frame(now){
      ctx.clearRect(0,0,840,472);
      if(bg.complete && bg.naturalWidth) ctx.drawImage(bg,0,0,840,472);
      else { ctx.fillStyle='#FCE7F3'; ctx.fillRect(0,0,840,472); }
      // Header text inside yellow marquee
      ctx.fillStyle='#1E293B'; ctx.font='900 24px Lexend, sans-serif'; ctx.textAlign='center'; ctx.fillText('CLAW MACHINE!', 420, 62);
      ctx.fillStyle='#FFF'; ctx.font='900 13px sans-serif'; ctx.fillText('PRIZE', 590, 344);

      toys.forEach(function(t, idx){
        if(state==='lift' && idx===targetIdx){ t.x=clawX; t.y=clawY+32; return; }
        if(state!=='done' || idx!==targetIdx){ t.x+=t.vx; if(t.x<215||t.x>545) t.vx*=-1; }
      });
      if(state!=='lift') separateActors(toys, 215, 545, 255, 372, 74);

      toys.forEach(function(t, idx){
        var bob=Math.sin(now/240+idx)*1.2;
        ctx.fillStyle=t.c; ctx.strokeStyle='#1E293B'; ctx.lineWidth=2.2;
        if(t.kind===0){ ctx.beginPath(); ctx.ellipse(t.x-7,t.y-22+bob,5,13,0,0,Math.PI*2); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(t.x+7,t.y-22+bob,5,13,0,0,Math.PI*2); ctx.fill(); ctx.stroke(); }
        else { ctx.beginPath(); ctx.arc(t.x-11,t.y-14+bob,6,0,Math.PI*2); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(t.x+11,t.y-14+bob,6,0,Math.PI*2); ctx.fill(); ctx.stroke(); }
        ctx.beginPath(); ctx.arc(t.x,t.y+bob,17,0,Math.PI*2); ctx.fill(); ctx.stroke();
        ctx.fillStyle='#0F172A'; ctx.beginPath(); ctx.arc(t.x-5,t.y-3+bob,2.6,0,Math.PI*2); ctx.arc(t.x+5,t.y-3+bob,2.6,0,Math.PI*2); ctx.fill();
        ctx.fillStyle='#FFFFFF'; ctx.beginPath(); ctx.arc(t.x-4.2,t.y-3.8+bob,1,0,Math.PI*2); ctx.arc(t.x+5.8,t.y-3.8+bob,1,0,Math.PI*2); ctx.fill();
        drawNamePill(ctx, t.sn, t.x, t.y-35+bob, (state==='lift'||state==='done')&&idx===targetIdx);
        if(state==='drop' && idx===targetIdx) drawBubble(ctx, "Don't pick me!", t.x, t.y-60);
      });

      if(state==='move'){
        var tx=toys[targetIdx].x; clawX+=(tx-clawX)*0.08;
        if(Math.abs(tx-clawX)<4) state='drop';
      } else if(state==='drop'){
        var ty=toys[targetIdx].y-26; clawY+=(ty-clawY)*0.1;
        if(Math.abs(ty-clawY)<5) state='lift';
      } else if(state==='lift'){
        clawY+=(165-clawY)*0.08;
        if(Math.abs(165-clawY)<6){
          state='done'; called.push(toys[targetIdx].name);
          winBox.innerHTML='<div class="confetti">🎉🧸✨</div><div class="dkname-big">'+esc(toys[targetIdx].name)+'</div><div class="muted">Picked by the Claw! 🌟</div>';
          btn.disabled=false; btn.textContent='🔁 Play Again'; btn.onclick=renderShell;
        }
      }
      // Draw claw on rail (y=124)
      ctx.fillStyle='#FACC15'; ctx.strokeStyle='#1E293B'; ctx.lineWidth=2.2;
      ctx.fillRect(clawX-16, 118, 32, 16); ctx.strokeRect(clawX-16, 118, 32, 16);
      ctx.beginPath(); ctx.moveTo(clawX, 134); ctx.lineTo(clawX, clawY); ctx.stroke();
      ctx.fillStyle='#CBD5E1'; ctx.beginPath(); ctx.arc(clawX, clawY, 10, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(clawX-8, clawY+6); ctx.lineTo(clawX-19, clawY+24); ctx.lineTo(clawX-8, clawY+35); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(clawX+8, clawY+6); ctx.lineTo(clawX+19, clawY+24); ctx.lineTo(clawX+8, clawY+35); ctx.stroke();
      rafId=requestAnimationFrame(frame);
    }
    btn.onclick=function(){ btn.disabled=true; targetIdx=Math.floor(Math.random()*toys.length); state='move'; winBox.innerHTML='Aiming the claw… 🎯'; };
    rafId=requestAnimationFrame(frame);
  }

  /* 3. MAGNET CRANE (AI Sunset Scrapyard + Animated Robots) */
  function runMagnet(stage, pool){
    stage.innerHTML='<div class="dkwrap" style="max-width:880px;margin:0 auto"><div class="dkwin" id="mgwin">Click <b>Activate Magnet!</b> to lift a robot 🧲</div>'+
      '<div style="border-radius:18px;overflow:hidden;border:3px solid #7C2D12;background:#451A03"><canvas id="mgcv" width="840" height="472" style="display:block;width:100%;height:auto"></canvas></div>'+
      '<div class="dkbar" style="justify-content:center"><button class="btn lg" id="mggo">🧲 Activate Magnet!</button></div></div>';
    var cv=stage.querySelector('#mgcv'), ctx=cv.getContext('2d'), btn=stage.querySelector('#mggo'), winBox=stage.querySelector('#mgwin');
    var bg=getBg('bg_magnet.jpg');
    var show=pool.slice(0, 16);
    var bots=show.map(function(n, i){
      return { name:n, sn:shortName(n), x:100+(i%5)*150, y:320+Math.floor(i/5)*44, vx:(Math.random()-.5)*1.2, c:['#F97316','#38BDF8','#FACC15','#EC4899','#A78BFA'][i%5] };
    });
    var magX=640, magY=145, state='idle', targetIdx=-1, missIdx=-1, missTimer=0;
    function frame(now){
      ctx.clearRect(0,0,840,472);
      if(bg.complete && bg.naturalWidth) ctx.drawImage(bg,0,0,840,472);
      else { ctx.fillStyle='#78716C'; ctx.fillRect(0,0,840,472); }

      bots.forEach(function(b, idx){
        if(state==='lift' && idx===targetIdx){ b.x=magX; b.y=magY+58; return; }
        if(state!=='done' || idx!==targetIdx){ b.x+=b.vx; if(b.x<85||b.x>730) b.vx*=-1; }
      });
      if(state!=='lift') separateActors(bots, 85, 730, 310, 435, 86);

      bots.forEach(function(b, idx){
        var bob=Math.sin(now/160+idx)*1.5;
        ctx.fillStyle='rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(b.x,b.y+18,16,5,0,0,Math.PI*2); ctx.fill();
        ctx.strokeStyle='#1E293B'; ctx.lineWidth=2.2;
        ctx.fillStyle='#475569'; ctx.fillRect(b.x-9,b.y+10,6,8); ctx.fillRect(b.x+3,b.y+10,6,8);
        ctx.fillStyle=b.c;
        ctx.beginPath(); if(ctx.roundRect) ctx.roundRect(b.x-17,b.y-17+bob,34,30,8); else ctx.rect(b.x-17,b.y-17+bob,34,30); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(b.x,b.y-17+bob); ctx.lineTo(b.x,b.y-25+bob); ctx.stroke();
        ctx.fillStyle='#EF4444'; ctx.beginPath(); ctx.arc(b.x,b.y-26+bob,3.5,0,Math.PI*2); ctx.fill();
        ctx.fillStyle='#fff'; ctx.fillRect(b.x-11,b.y-9+bob,22,11);
        ctx.fillStyle='#0F172A'; ctx.beginPath(); ctx.arc(b.x-5,b.y-3+bob,2.4,0,Math.PI*2); ctx.arc(b.x+5,b.y-3+bob,2.4,0,Math.PI*2); ctx.fill();
        drawNamePill(ctx, b.sn, b.x, b.y-40+bob, (state==='lift'||state==='done')&&idx===targetIdx);
      });

      if(state==='tease'){
        magX+=(bots[missIdx].x-magX)*0.08; magY+=(235-magY)*0.08;
        if(++missTimer>46) state='seek';
      } else if(state==='seek'){
        var tb=bots[targetIdx]; magX+=(tb.x-magX)*0.095; magY+=(tb.y-54-magY)*0.095;
        if(Math.hypot(tb.x-magX, tb.y-54-magY)<10) state='lift';
      } else if(state==='lift'){
        magY+=(145-magY)*0.08;
        if(Math.abs(145-magY)<6){
          state='done'; called.push(bots[targetIdx].name);
          winBox.innerHTML='<div class="confetti">🎉🧲⚡</div><div class="dkname-big">'+esc(bots[targetIdx].name)+'</div><div class="muted">Magnetized! It\'s your turn! 🤖</div>';
          btn.disabled=false; btn.textContent='🔁 Catch Again'; btn.onclick=renderShell;
        }
      }
      ctx.strokeStyle='#CBD5E1'; ctx.lineWidth=3.5; ctx.beginPath(); ctx.moveTo(magX,45); ctx.lineTo(magX,magY-20); ctx.stroke();
      ctx.save(); ctx.translate(magX, magY);
      ctx.strokeStyle='#EF4444'; ctx.lineWidth=18; ctx.beginPath(); ctx.arc(0,0,28,Math.PI,0); ctx.stroke();
      ctx.fillStyle='#E2E8F0'; ctx.strokeStyle='#1E293B'; ctx.lineWidth=2;
      ctx.fillRect(-37,0,18,16); ctx.strokeRect(-37,0,18,16);
      ctx.fillRect(19,0,18,16); ctx.strokeRect(19,0,18,16);
      ctx.fillStyle='#0F172A'; ctx.font='bold 11px sans-serif'; ctx.textAlign='center'; ctx.fillText('N',-28,12); ctx.fillText('S',28,12);
      if(state==='tease' && missTimer>20){ ctx.fillStyle='#FACC15'; ctx.font='900 22px Lexend, sans-serif'; ctx.fillText('MISS!', 0, 52); }
      ctx.restore();
      rafId=requestAnimationFrame(frame);
    }
    btn.onclick=function(){ btn.disabled=true; targetIdx=Math.floor(Math.random()*bots.length); missIdx=(targetIdx+1)%bots.length; state=bots.length>1?'tease':'seek'; missTimer=0; winBox.innerHTML='Scanning scrapyard… 🧲⚡'; };
    rafId=requestAnimationFrame(frame);
  }

  /* 4. FISH TANK (AI Aquarium + Detailed Fish & Net) */
  function runFish(stage, pool){
    stage.innerHTML='<div class="dkwrap" style="max-width:880px;margin:0 auto"><div class="dkwin" id="fswin">Click <b>Scoop a Fish!</b> to cast the net 🐠</div>'+
      '<div style="border-radius:18px;overflow:hidden;border:4px solid #334155;background:#E0F2FE"><canvas id="fscv" width="840" height="472" style="display:block;width:100%;height:auto"></canvas></div>'+
      '<div class="dkbar" style="justify-content:center"><button class="btn lg" id="fsgo">🐠 Scoop a Fish!</button></div></div>';
    var cv=stage.querySelector('#fscv'), ctx=cv.getContext('2d'), btn=stage.querySelector('#fsgo'), winBox=stage.querySelector('#fswin');
    var bg=getBg('bg_fish.jpg');
    var show=pool.slice(0, 16);
    var fish=show.map(function(n, i){
      return { name:n, sn:shortName(n), x:125+(i%5)*145, y:155+Math.floor(i/5)*68, vx:(Math.random()-.5)*1.4, vy:(Math.random()-.5)*0.6,
        c:['#FB923C','#F8FAFC','#FACC15','#38BDF8','#F472B6'][i%5], kind:i%3 };
    });
    var netX=420, netY=120, state='idle', targetIdx=-1;
    function frame(now){
      ctx.clearRect(0,0,840,472);
      if(bg.complete && bg.naturalWidth) ctx.drawImage(bg,0,0,840,472);
      else { ctx.fillStyle='#38BDF8'; ctx.fillRect(0,0,840,472); }

      fish.forEach(function(f, idx){
        if(state!=='caught' || idx!==targetIdx){
          f.x+=f.vx; f.y+=f.vy;
          if(f.x<110||f.x>730) f.vx*=-1;
          if(f.y<135||f.y>375) f.vy*=-1;
        }
      });
      separateActors(fish, 110, 730, 135, 375, 84);

      fish.forEach(function(f, idx){
        var dir=f.vx>=0?1:-1, wag=Math.sin(now/150+idx)*2.5;
        ctx.fillStyle=f.c; ctx.strokeStyle='#1E293B'; ctx.lineWidth=2.2;
        ctx.beginPath(); ctx.moveTo(f.x-dir*18,f.y); ctx.lineTo(f.x-dir*31,f.y-11+wag); ctx.lineTo(f.x-dir*31,f.y+11+wag); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(f.x,f.y,21,14,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
        if(f.kind===0){ ctx.fillStyle='#FFFFFF'; ctx.fillRect(f.x-4,f.y-12,5,24); }
        ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(f.x+dir*10,f.y-3,4.5,0,Math.PI*2); ctx.fill();
        ctx.fillStyle='#0F172A'; ctx.beginPath(); ctx.arc(f.x+dir*11,f.y-3,2.2,0,Math.PI*2); ctx.fill();
        drawNamePill(ctx, f.sn, f.x, f.y-28, state==='caught'&&idx===targetIdx);
      });

      if(state==='seek'){
        var tf=fish[targetIdx]; netX+=(tf.x-netX)*0.095; netY+=(tf.y-netY)*0.095;
        if(Math.hypot(tf.x-netX, tf.y-netY)<12){
          state='caught'; called.push(tf.name);
          winBox.innerHTML='<div class="confetti">🎉🐠🫧</div><div class="dkname-big">'+esc(tf.name)+'</div><div class="muted">Scooped! Your turn! 🌊</div>';
          btn.disabled=false; btn.textContent='🔁 Scoop Again'; btn.onclick=renderShell;
        }
      }
      ctx.strokeStyle='#92400E'; ctx.lineWidth=4.5; ctx.beginPath(); ctx.moveTo(netX+130, 12); ctx.lineTo(netX+14, netY-14); ctx.stroke();
      ctx.fillStyle='rgba(16,185,129,0.35)'; ctx.strokeStyle='#047857'; ctx.lineWidth=3;
      ctx.beginPath(); ctx.arc(netX, netY, 26, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      if(state==='caught') drawBubble(ctx, 'Bubble party! 🎉', netX, netY-46);
      rafId=requestAnimationFrame(frame);
    }
    btn.onclick=function(){ btn.disabled=true; targetIdx=Math.floor(Math.random()*fish.length); state='seek'; winBox.innerHTML='Swishing the fish net… 🫧'; };
    rafId=requestAnimationFrame(frame);
  }

  /* 5. DUCK RACE (English) */
  function runDuck(stage, lanes){
    stage.innerHTML='<div class="dkwrap"><div class="dkwin" id="dkwin">Click <b>Start Race</b>! 🏁</div><div class="dktrack">'+
      lanes.map(function(n,i){ var sn=shortName(n); return '<div class="dklane"><span class="dkname" title="'+esc(n)+'">'+esc(sn)+'</span><div class="dkrun"><span class="dk" data-i="'+i+'">🦆</span></div><span class="dkflag">🏁</span></div>'; }).join('')+'</div>'+
      '<div class="dkbar" style="justify-content:center"><button class="btn lg" id="dkgo">🏁 Start Race</button></div></div>';
    var btn=stage.querySelector('#dkgo');
    btn.onclick=function(){
      btn.disabled=true;
      var ducks=stage.querySelectorAll('.dk'), n=ducks.length, pos=[], sp=[], t0=performance.now();
      var track=stage.querySelector('.dkrun'), W=track.clientWidth-34;
      for(var i=0;i<n;i++){ pos[i]=0; sp[i]=0.6+Math.random()*0.5; }
      var lucky=Math.floor(Math.random()*n);
      stage.querySelector('#dkwin').innerHTML='Ducks are racing… 🦆💨';
      function step(now){
        var el=(now-t0)/1000, done=false;
        for(var i=0;i<n;i++){
          if(Math.random()<0.08) sp[i]=0.45+Math.random()*0.7;
          var boost=(i===lucky && el>3.2)?0.55:0, cap=(i!==lucky && el>2.5)?0.93:1;
          pos[i]=Math.min(W*cap, pos[i]+(sp[i]+boost)*W/420);
          ducks[i].style.transform='translateX('+pos[i]+'px) scaleX(-1)'+(Math.floor(now/120+i)%2?' rotate(-6deg)':' rotate(6deg)');
          if(i===lucky && pos[i]>=W) done=true;
        }
        if(!done && el<9) rafId=requestAnimationFrame(step);
        else {
          var name=lanes[lucky]; called.push(name);
          ducks[lucky].parentNode.parentNode.classList.add('win');
          stage.querySelector('#dkwin').innerHTML='<div class="confetti">🎉✨🎊</div><div class="dkname-big">'+esc(name)+'</div><div class="muted">It\'s your turn! 💪</div>';
          btn.disabled=false; btn.textContent='🔁 Race Again'; btn.onclick=renderShell;
        }
      }
      rafId=requestAnimationFrame(step);
    };
  }

  /* 6. LUCKY WHEEL (English) */
  function runWheel(stage, pool){
    var COLORS=['#F43F5E','#F59E0B','#10B981','#3B82F6','#8B5CF6','#EC4899','#14B8A6','#F97316'];
    stage.innerHTML='<div style="display:flex;flex-direction:column;align-items:center;gap:12px;padding:8px">'+
      '<div class="dkwin" id="whwin">Click <b>SPIN!</b> to pick a student 🎯</div>'+
      '<div style="position:relative;width:340px;height:340px;max-width:85vw;max-height:85vw"><div style="position:absolute;top:-14px;left:50%;transform:translateX(-50%);z-index:5;font-size:30px">🔻</div><canvas id="whcv" width="340" height="340" style="width:100%;height:100%;border-radius:50%;border:5px solid #6366F1;background:#fff"></canvas></div>'+
      '<button class="btn lg" id="whgo">🎡 SPIN!</button></div>';
    var cv=stage.querySelector('#whcv'), ctx=cv.getContext('2d'), angle=0, spinning=false, btn=stage.querySelector('#whgo');
    function draw(){
      var n=pool.length, arc=(Math.PI*2)/n, cx=170, cy=170, r=162;
      ctx.clearRect(0,0,340,340);
      for(var i=0;i<n;i++){
        var a0=angle+i*arc, a1=a0+arc;
        ctx.beginPath(); ctx.moveTo(cx,cy); ctx.arc(cx,cy,r,a0,a1); ctx.closePath();
        ctx.fillStyle=COLORS[i%COLORS.length]; ctx.fill(); ctx.lineWidth=2; ctx.strokeStyle='#fff'; ctx.stroke();
        ctx.save(); ctx.translate(cx,cy); ctx.rotate(a0+arc/2); ctx.textAlign='right'; ctx.fillStyle='#fff'; ctx.font='bold 12px sans-serif';
        ctx.fillText(shortName(pool[i]), r-12, 4); ctx.restore();
      }
    }
    draw();
    btn.onclick=function(){
      if(spinning) return; spinning=true; btn.disabled=true;
      var startA=angle, extra=(5+Math.random()*4)*Math.PI*2+Math.random()*Math.PI*2, dur=3200, t0=performance.now();
      function step(now){
        var p=Math.min(1,(now-t0)/dur);
        angle=startA+extra*(1-Math.pow(1-p,3)); draw();
        if(p<1) rafId=requestAnimationFrame(step);
        else{
          spinning=false;
          var n=pool.length, arc=(Math.PI*2)/n, norm=((-Math.PI/2-angle)%(Math.PI*2)+Math.PI*2)%(Math.PI*2);
          var win=pool[Math.floor(norm/arc)%n]; called.push(win);
          stage.querySelector('#whwin').innerHTML='<div class="confetti">🎉🎡✨</div><div class="dkname-big">'+esc(win)+'</div><div class="muted">Selected student! 🌟</div>';
          btn.disabled=false; btn.textContent='🔁 Spin Again'; btn.onclick=renderShell;
        }
      }
      rafId=requestAnimationFrame(step);
    };
  }

  /* 7. MYSTERY CARDS (English) */
  function runCards(stage, pool){
    stage.innerHTML='<div style="max-width:840px;margin:0 auto;text-align:center"><div class="dkwin" id="cdwin">Tap any mystery card or click <b>Pick Random</b>! 🃏</div>'+
      '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px;margin:12px 0">'+
        pool.map(function(n,i){ return '<button type="button" class="card" data-pkc="'+i+'" style="padding:20px 8px;font-weight:800;font-size:15px;cursor:pointer;border:2px solid #C7D2FE;background:linear-gradient(135deg,#EEF2FF,#FDF2F8)">❓ Card #'+(i+1)+'</button>'; }).join('')+
      '</div><button class="btn lg" id="cdgo">🎲 Pick Random Card</button></div>';
    var picked=false;
    function reveal(idx){
      if(picked) return; picked=true;
      var win=pool[idx]; called.push(win);
      var card=stage.querySelector('[data-pkc="'+idx+'"]');
      card.style.background='linear-gradient(135deg,#FEF3C7,#FDE68A)'; card.style.borderColor='#F59E0B';
      card.innerHTML='🌟 '+esc(win);
      stage.querySelector('#cdwin').innerHTML='<div class="confetti">🎉🃏✨</div><div class="dkname-big">'+esc(win)+'</div><div class="muted">Lucky card! Your turn! 💪</div>';
      var b=stage.querySelector('#cdgo'); b.textContent='🔁 Next Round'; b.onclick=renderShell;
    }
    stage.querySelectorAll('[data-pkc]').forEach(function(b){ b.onclick=function(){ reveal(+b.dataset.pkc); }; });
    stage.querySelector('#cdgo').onclick=function(){ reveal(Math.floor(Math.random()*pool.length)); };
  }

  renderShell();
};

window.openGroupMaker = function(all, cls, FUN, copyText, toast){
  if(!all.length){ toast('No active students in this class'); return; }
  var L=document.getElementById('layer'), k=FUN.k||4;
  function draw(){
    var sh=shuffle(all), g=[]; for(var i=0;i<k;i++) g.push([]);
    sh.forEach(function(n,i){ g[i%k].push(n); });
    FUN.last=g;
    var colors=['#0E7C72','#F0604D','#7B57E0','#E8A317','#0B6E8E','#B4447A'];
    L.innerHTML='<div class="pfv funv"><div class="pfbar"><button class="btn sm plain" id="gpx">✕ Close</button><b>👥 Group Maker – '+esc(cls)+'</b><span class="muted small" style="margin-left:auto">'+all.length+' students</span></div>'+
      '<div class="pfscroll"><div class="gpwrap"><div class="gpk">Groups: '+[2,3,4,5,6].map(function(x){ return '<button class="'+(x===k?'on':'')+'" data-k="'+x+'">'+x+'</button>'; }).join('')+
      '<button class="btn sm" id="gpre">🔀 Shuffle</button><button class="btn sm plain" id="gpcp">📋 Copy</button></div>'+
      '<div class="gpgrid g'+k+'">'+g.map(function(m,i){ return '<div class="gp" style="--c:'+colors[i]+'"><h3>Group '+(i+1)+' <small>('+m.length+')</small></h3>'+m.map(function(n,j){ return '<div class="gpn" style="animation-delay:'+(j*60+i*30)+'ms">'+esc(n)+'</div>'; }).join('')+'</div>'; }).join('')+'</div></div></div></div>';
    L.querySelector('#gpx').onclick=function(){ L.innerHTML=''; };
    L.querySelector('#gpre').onclick=draw;
    L.querySelectorAll('[data-k]').forEach(function(b){ b.onclick=function(){ k=FUN.k=+b.dataset.k; draw(); }; });
    L.querySelector('#gpcp').onclick=function(){ copyText('👥 Groups for '+cls+'\n\n'+g.map(function(m,i){ return 'Group '+(i+1)+': '+m.join(', '); }).join('\n')); };
  }
  draw();
};
})();
