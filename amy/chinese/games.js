/* Học tiếng Trung cùng Amy – reusable activities & kids song engine. */
(function(){
const G = window.G = {};
const {esc,shuf,pick,speak,$,$$} = A;
const pic = (it,cls="")=>it.img?`<img class="${cls}" src="${esc(it.img)}" alt="${esc(it.vi||"")}" loading="lazy">`:`<span class="emoji-xl ${cls}">${it.em||"🌟"}</span>`;
G.pic = pic;
const say = (it,rate)=>speak(it.zh||it,"zh-CN",rate);
G.say = say;
const praise = ()=>pick(["Đúng rồi! 太棒了 tài bàng le!","Giỏi quá! 真棒 zhēn bàng!","Chính xác! 很好 hěn hǎo!","Tuyệt vời! 厉害 lìhai!"]);

/* Cheerful kids pentatonic background melody via Web Audio API */
let songCtx=null, songStopFlag=false, songTimer=null;
function playKidsNote(freq, dur){
  try{
    if(!songCtx) songCtx = new (window.AudioContext||window.webkitAudioContext)();
    if(songCtx.state==="suspended") songCtx.resume();
    const o=songCtx.createOscillator(), g=songCtx.createGain();
    o.type="triangle"; o.frequency.value=freq;
    g.gain.setValueAtTime(0.001, songCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.06, songCtx.currentTime+0.03);
    g.gain.exponentialRampToValueAtTime(0.001, songCtx.currentTime+dur);
    o.connect(g); g.connect(songCtx.destination);
    o.start(); o.stop(songCtx.currentTime+dur+0.02);
  }catch(e){}
}
const MELODY = [523.25,659.25,783.99,659.25,880,783.99,659.25,587.33,523.25,587.33,659.25,783.99];
G.stopSong = ()=>{
  songStopFlag = true;
  if(songTimer){clearInterval(songTimer);songTimer=null;}
  try{speechSynthesis.cancel()}catch(e){}
};
G.playSongLoop = async (items, {onBeat, onEnd, reps=2}={})=>{
  G.stopSong();
  songStopFlag = false;
  let step = 0;
  songTimer = setInterval(()=>{
    if(songStopFlag){clearInterval(songTimer);songTimer=null;return;}
    playKidsNote(MELODY[step % MELODY.length], 0.28);
    step++;
  }, 340);
  try{
    for(let r=0; r<reps && !songStopFlag; r++){
      for(let i=0; i<items.length && !songStopFlag; i++){
        onBeat && onBeat(i, r);
        await speak(items[i].zh, "zh-CN", 0.8);
        if(!songStopFlag) await A.sleep(320);
      }
    }
  }finally{
    if(songTimer){clearInterval(songTimer);songTimer=null;}
    onEnd && onEnd();
  }
};

/* 1. Two-sided flip cards: touch image/card to flip */
G.flash = (box,items,done)=>{
  let i=0;const seen=new Set();
  const draw=()=>{const it=items[i];
    box.innerHTML=`<p class="muted small" style="text-align:center">Chạm vào hình để lật thẻ · ${i+1}/${items.length}</p>
      <div class="flip"><div class="in"><div class="face">${pic(it)}<div class="flip-hint">👆 Chạm để lật</div></div>
        <div class="face back"><div><div class="h">${esc(it.zh)}</div><div class="p">${esc(it.py)}</div><div class="v">${esc(it.vi)}</div></div></div></div></div>
      <div class="row" style="justify-content:center;margin-top:12px"><button class="btn ghost" data-p>◀</button><button class="btn zh" data-s>🔊 Nghe</button><button class="btn ghost" data-n>▶</button></div>
      <div class="row" style="justify-content:center;margin-top:10px"><button class="btn sun" data-ok ${seen.size>=items.length?"":"disabled"}>Con thuộc rồi ✓ (${seen.size}/${items.length})</button></div>`;
    const f=$(".flip",box);
    f.onclick=()=>{f.classList.toggle("f");say(it);seen.add(i);const ok=$("[data-ok]",box);ok.disabled=seen.size<items.length;ok.textContent=`Con thuộc rồi ✓ (${seen.size}/${items.length})`};
    $("[data-s]",box).onclick=()=>say(it);
    $("[data-p]",box).onclick=()=>{i=(i-1+items.length)%items.length;draw()};
    $("[data-n]",box).onclick=()=>{i=(i+1)%items.length;draw()};
    $("[data-ok]",box).onclick=()=>done(1);
  };draw();
};

/* 2. Memory Match game: flip 2 cards (picture <-> word) */
G.memoryMatch = (box,items,done)=>{
  const pairs = shuf(items).slice(0, Math.min(4, items.length));
  if(pairs.length < 2) return done(1);
  let cards = [];
  pairs.forEach((it, idx)=>{
    cards.push({id:idx, kind:"pic", it, matched:false});
    cards.push({id:idx, kind:"txt", it, matched:false});
  });
  cards = shuf(cards);
  let open = [], lock = false, found = 0;
  const paint=()=>{
    box.innerHTML=`<div class="row" style="margin-bottom:6px"><h3 class="grow">🃏 Lật thẻ chữ – tranh</h3><span class="pill">${found}/${pairs.length} cặp</span></div>
      <p class="small muted" style="margin:0 0 10px">Lật hai thẻ để tìm một cặp chữ và tranh khớp nhau nhé!</p>
      <div class="mem-grid">${cards.map((c,k)=>{
        const isOpen = c.matched || open.includes(k);
        return `<button class="mem-card ${isOpen?"open":""} ${c.matched?"matched":""}" data-k="${k}">
          ${isOpen ? (c.kind==="pic" ? (c.it.img?`<img src="${esc(c.it.img)}" alt="">`:`<span style="font-size:2.4rem">${c.it.em||"🌟"}</span>`) : `<div><div class="han" style="font-size:1.35rem;font-weight:800">${esc(c.it.zh)}</div><div style="font-size:.82rem;color:var(--zh);font-weight:700">${esc(c.it.py)}</div></div>`) : `<span>?</span>`}
        </button>`;
      }).join("")}</div>
      <div class="fb" data-fb></div>`;
    $$(".mem-card",box).forEach(b=>b.onclick=()=>{
      const k=+b.dataset.k;
      if(lock || cards[k].matched || open.includes(k)) return;
      open.push(k);
      say(cards[k].it);
      paint();
      if(open.length===2){
        lock=true;
        const [a,bIdx]=open;
        if(cards[a].id===cards[bIdx].id){
          cards[a].matched=cards[bIdx].matched=true;
          found++;
          open=[]; lock=false;
          setTimeout(()=>{
            paint();
            const fb=$("[data-fb]",box);
            if(fb){fb.className="fb ok";fb.textContent=praise();}
            if(found>=pairs.length){
              setTimeout(()=>{
                box.innerHTML=`<div class="end"><div class="stars">🌟🌟🌟</div><h2>Hoàn thành trò chơi! 🎉</h2><p class="muted">Con ghép đúng cả ${pairs.length} cặp chữ – tranh!</p>
                  <div class="row"><button class="btn ghost" data-again>Chơi lại</button><button class="btn sun" data-next>Tiếp tục ▶</button></div></div>`;
                $("[data-again]",box).onclick=()=>G.memoryMatch(box,items,done);
                $("[data-next]",box).onclick=()=>done(1);
              },700);
            }
          },250);
        }else{
          setTimeout(()=>{
            open=[]; lock=false; paint();
            const fb=$("[data-fb]",box);
            if(fb){fb.className="fb no";fb.textContent="Chưa khớp rồi, lật lại nhé!";}
          },750);
        }
      }
    });
  };
  paint();
};

/* 3. Bubble listening game */
G.bubbles = (box,items,done,{label=it=>null}={})=>{
  const goal=Math.min(8,Math.max(4,items.length));let hit=0,lives=3,target=null,over=false;
  box.innerHTML=`<div class="row"><span class="hearts" data-h></span><span class="grow"></span><b data-sc></b><button class="btn zh sm" data-rep>🔊 Nghe lại</button></div>
    <div class="prog"><i data-pr style="width:0"></i></div><div class="pond" data-pond></div><div class="fb" data-fb></div>`;
  const pond=$("[data-pond]",box),fb=$("[data-fb]",box);
  const hud=()=>{$("[data-h]",box).textContent="❤️".repeat(lives)+"🤍".repeat(3-lives);$("[data-sc]",box).textContent=`${hit}/${goal}`;$("[data-pr]",box).style.width=(hit/goal*100)+"%"};
  function round(){
    if(over)return;pond.innerHTML="";target=pick(items.filter(x=>x!==target)||items);
    const pool=shuf([target,...shuf(items.filter(x=>x.zh!==target.zh)).slice(0,Math.min(4,items.length-1))]);
    const W=pond.clientWidth||320,H=pond.clientHeight||320,sz=Math.min(108,W/3.2);const spots=[];
    pool.forEach((it,k)=>{const b=document.createElement("button");b.className="bub";b.style.width=b.style.height=sz+"px";
      let x,y,g=0;do{x=Math.random()*Math.max(10,W-sz);y=Math.random()*Math.max(10,H-sz);g++}while(g<60&&spots.some(s=>Math.hypot(s[0]-x,s[1]-y)<sz*1.05));spots.push([x,y]);
      b.style.left=x+"px";b.style.top=y+"px";b.style.animationDelay=(k*.4)+"s";
      const lb=label(it);b.innerHTML=lb?`<span class="tx">${esc(lb)}</span>`:it.img?`<img src="${esc(it.img)}" alt="">`:`<span class="em">${it.em||"🌟"}</span>`;
      b.onclick=()=>tap(b,it);pond.appendChild(b)});
    setTimeout(()=>say(target),350);
  }
  function tap(b,it){if(over)return;
    if(it.zh===target.zh){b.classList.add("pop");hit++;fb.className="fb ok";fb.textContent=`${praise()} ${it.zh} ${it.py} – ${it.vi}`;hud();
      if(hit>=goal){over=true;setTimeout(()=>finish(true),700)}else setTimeout(round,900)}
    else{b.classList.add("bad");setTimeout(()=>b.classList.remove("bad"),400);lives--;hud();fb.className="fb no";fb.textContent="Ôi, chưa đúng! Nghe lại nhé 👂";
      if(lives<=0){over=true;setTimeout(()=>finish(false),600)}else setTimeout(()=>say(target),500)}}
  function finish(win){box.innerHTML=`<div class="end"><div class="stars">${win?A.stars(lives,3):"💦"}</div><h2>${win?"Con thắng rồi! 🎉":"Hết tim rồi!"}</h2>
      <p class="muted">${win?`Tìm đúng ${goal} hình, còn ${lives} ❤️`:"Mình chơi lại nhé, con làm được mà!"}</p>
      <div class="row"><button class="btn ghost" data-again>Chơi lại</button>${win?`<button class="btn sun" data-next>Tiếp tục ▶</button>`:""}</div></div>`;
    $("[data-again]",box).onclick=()=>G.bubbles(box,items,done,{label});if(win)$("[data-next]",box).onclick=()=>done(lives/3)}
  $("[data-rep]",box).onclick=()=>target&&say(target);
  hud();requestAnimationFrame(round);
};

/* 4. Multiple choice runner */
G.mcq = (box,qs,done,{pass=0}={})=>{
  let i=0,ok=0,tries=0;
  const show=()=>{
    if(i>=qs.length){const r=ok/qs.length;const passed=r>=pass;
      box.innerHTML=`<div class="end"><div class="stars">${A.stars(ok,qs.length)}</div><h2>Đúng ${ok}/${qs.length} câu (${Math.round(r*100)}%)</h2>
        ${pass?`<p class="${passed?"fb ok":"fb no"}">${passed?"ĐẠT! Giỏi lắm 🎉":"Chưa đạt "+Math.round(pass*100)+"%. Mình làm lại nhé!"}</p>`:""}
        <div class="row">${passed||!pass?`<button class="btn ghost" data-again>Làm lại</button><button class="btn sun" data-next>Tiếp tục ▶</button>`:`<button class="btn sun" data-retry>Làm bài khác 🔄</button>`}</div></div>`;
      const a=$("[data-again]",box),n=$("[data-next]",box),rt=$("[data-retry]",box);
      if(a)a.onclick=()=>done(null,"again");if(n)n.onclick=()=>done(r);if(rt)rt.onclick=()=>done(null,"retry");return}
    const q=qs[i];tries=0;
    box.innerHTML=`<div class="row small muted"><span class="grow">Câu ${i+1}/${qs.length}</span>${q.say?`<button class="btn zh sm" data-say>🔊 Nghe</button>`:""}</div>
      <div class="prog"><i style="width:${i/qs.length*100}%"></i></div>
      <div class="q">${q.prompt}</div><div class="bigstage">${q.stage||""}</div>
      <div class="opts">${q.opts.map((o,k)=>`<button class="opt" data-k="${k}">${o.html}</button>`).join("")}</div><div class="fb" data-fb></div>`;
    if(q.say){$("[data-say]",box).onclick=q.say;setTimeout(q.say,300)}
    $$(".opt",box).forEach(b=>b.onclick=()=>{const o=q.opts[+b.dataset.k];const fb=$("[data-fb]",box);
      if(o.v===q.ans){if(!tries)ok++;b.classList.add("ok");fb.className="fb ok";fb.textContent=praise();$$(".opt",box).forEach(x=>x.disabled=true);q.after&&q.after();setTimeout(()=>{i++;show()},1000)}
      else{tries++;b.classList.add("no");b.disabled=true;fb.className="fb no";fb.textContent="Chưa đúng, thử lại nhé!"}});
  };show();
};
const opt4 = (items,ans,key)=>shuf([ans,...shuf(items.filter(x=>x[key]!==ans[key])).slice(0,3)]);
G.qPinyin = items=>shuf(items).map(it=>({prompt:"Hình này đọc là gì? Chọn pinyin",stage:pic(it),opts:opt4(items,it,"py").map(o=>({v:o.py,html:esc(o.py)})),ans:it.py,after:()=>say(it)}));
G.qHanzi = items=>shuf(items).map(it=>({prompt:"Chọn chữ Hán đúng với hình",stage:pic(it),opts:opt4(items,it,"zh").map(o=>({v:o.zh,html:`<span class="han" style="font-size:2rem">${esc(o.zh)}</span>`})),ans:it.zh,after:()=>say(it)}));
G.qListen = items=>shuf(items).map(it=>({prompt:"Nghe và chọn hình đúng",say:()=>say(it),opts:opt4(items,it,"zh").map(o=>({v:o.zh,html:o.img?`<img src="${esc(o.img)}" alt="">`:`<span style="font-size:3rem">${o.em||"🌟"}</span>`})),ans:it.zh}));
G.qMeaning = items=>shuf(items).map(it=>({prompt:`<span class="han" style="font-size:2.2rem">${esc(it.zh)}</span><br><span style="color:var(--zh)">${esc(it.py)}</span><br>nghĩa là gì?`,say:()=>say(it),opts:opt4(items,it,"vi").map(o=>({v:o.vi,html:esc(o.vi)})),ans:it.vi}));
G.qSentence = sents=>shuf(sents).map(s=>({prompt:"Nghe câu và chọn nghĩa đúng",say:()=>speak(s.zh,"zh-CN"),stage:`<div class="say-py">${esc(s.py)}</div>`,opts:opt4(sents,s,"vi").map(o=>({v:o.vi,html:`<span style="font-size:1rem">${esc(o.vi)}</span>`})),ans:s.vi}));

/* 5. Order words */
G.order = (box,phrases,done)=>{
  let idx=0;const list=phrases.filter(p=>p.words&&p.words.length>1);
  if(!list.length)return done(1);
  const draw=()=>{const ph=list[idx];let pool=shuf(ph.words.map((w,k)=>Object.assign({k},w))),built=[];
    const full=ph.words.map(w=>w.zh).join("");const sayIt=()=>speak(full,"zh-CN");
    box.innerHTML=`<div class="row small muted"><span class="grow">Câu ${idx+1}/${list.length} · nghe rồi xếp từ theo thứ tự</span><button class="btn zh sm" data-l>🔊 Nghe câu</button></div>
      <div data-b style="min-height:84px;border:3px dashed var(--line);border-radius:16px;padding:8px;display:flex;flex-wrap:wrap;gap:8px;margin:10px 0"></div>
      <div data-p style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center"></div><div class="fb" data-f></div>
      <div class="row" style="justify-content:center"><button class="btn ghost sm" data-hint>Gợi ý nghĩa</button><button class="btn ghost sm" data-reset>Xếp lại</button></div>`;
    const B=$("[data-b]",box),P=$("[data-p]",box),F=$("[data-f]",box);
    const chip=(w)=>`<button class="opt" style="min-height:70px;padding:6px 12px;font-size:1rem" data-k="${w.k}"><div><div class="han" style="font-size:1.6rem">${esc(w.zh)}</div><div style="color:var(--zh);font-size:.85rem">${esc(w.py)}</div><div class="small muted">${esc(w.vi)}</div></div></button>`;
    const paint=()=>{B.innerHTML=built.map(chip).join("");P.innerHTML=pool.map(chip).join("");
      $$("button",P).forEach(b=>b.onclick=()=>{const w=pool.find(x=>x.k==b.dataset.k);speak(w.zh,"zh-CN");pool=pool.filter(x=>x!==w);built.push(w);paint();check()});
      $$("button",B).forEach(b=>b.onclick=()=>{const w=built.find(x=>x.k==b.dataset.k);built=built.filter(x=>x!==w);pool.push(w);paint()})};
    const check=()=>{if(pool.length)return;const ok=built.map(w=>w.zh).join("")===full;
      F.className="fb "+(ok?"ok":"no");F.textContent=ok?`${praise()} ${full} – ${ph.vi}`:"Chưa đúng thứ tự, nghe lại nhé!";
      if(ok){sayIt();setTimeout(()=>{idx++;if(idx>=list.length)done(1);else draw()},1500)}};
    $("[data-l]",box).onclick=sayIt;$("[data-hint]",box).onclick=()=>{F.className="fb";F.textContent="Nghĩa: "+ph.vi};
    $("[data-reset]",box).onclick=()=>{pool=shuf(ph.words.map((w,k)=>Object.assign({k},w)));built=[];F.textContent="";paint()};
    paint();setTimeout(sayIt,300)};
  draw();
};

/* 6. Speaking + AI correction for EVERY sentence */
G.speak = (box,lines,done,{intro="",pass=55}={})=>{
  let i=0;const scores=[];
  const draw=()=>{
    if(i>=lines.length){const avg=Math.round(scores.reduce((a,b)=>a+b,0)/Math.max(1,scores.length));
      box.innerHTML=`<div class="end"><div class="stars">${A.stars(avg,100)}</div><h2>Con nói được ${avg} điểm!</h2><p class="muted">Con đã luyện nói đủ cả ${lines.length} câu trong bài!</p><div class="row"><button class="btn ghost" data-again>Nói lại</button><button class="btn sun" data-next>Tiếp tục ▶</button></div></div>`;
      $("[data-again]",box).onclick=()=>G.speak(box,lines,done,{intro,pass});$("[data-next]",box).onclick=()=>done(avg/100);return}
    const L=lines[i];
    box.innerHTML=`${intro?`<div class="small muted" style="margin-bottom:8px">${intro}</div>`:""}
      <div class="row small muted"><span class="grow">Câu ${i+1}/${lines.length}</span><span class="pill">🎙️ Thu âm AI sửa</span></div>
      <div class="prog"><i style="width:${i/lines.length*100}%"></i></div>
      ${L.img||L.em?`<div class="bigstage">${pic(L)}</div>`:""}
      <div class="say-target">${esc(L.zh)}</div><div class="say-py">${esc(L.py)}</div><div class="say-vi">${esc(L.vi)}</div>
      <div class="row" style="justify-content:center;margin:14px 0"><button class="btn zh" data-l>🔊 Nghe mẫu</button><button class="mic" data-m aria-label="Ghi âm">🎤</button></div>
      <div class="small muted" style="text-align:center" data-st>Nghe mẫu, rồi bấm 🎤 và nói. Nói xong bấm lại 🎤.</div>
      <div data-res></div>`;
    const st=$("[data-st]",box),res=$("[data-res]",box),mic=$("[data-m]",box);let recording=false;
    $("[data-l]",box).onclick=()=>speak(L.zh,"zh-CN",.75);
    mic.onclick=async()=>{
      if(recording){A.stopRec();return}
      if(!A.canRecord&&!A.canListen){return momGrade()}
      recording=true;mic.classList.add("rec");st.textContent="Đang nghe con nói… (bấm 🎤 để dừng)";
      const r=await A.recordSay({lang:"zh-CN",max:Math.min(12000,3000+L.zh.length*700)});
      recording=false;mic.classList.remove("rec");st.textContent="AI đang chấm phát âm…";
      if(!r.blob&&!r.heard){st.textContent="Không nghe thấy tiếng. Mẹ cho phép micro rồi thử lại nhé.";return}
      const c=await A.checkSay(r,L.zh,{lang:"zh",pinyin:L.py,meaning:L.vi});
      const url=r.blob?URL.createObjectURL(r.blob):"";
      if(c.score==null)return momGrade(url);
      st.textContent="";
      res.innerHTML=`<div class="score">${c.score>=85?"🌟":c.score>=pass?"👍":"💪"} ${c.score} điểm</div>
        <div class="small muted" style="text-align:center">Chấm bởi ${esc(c.by)}${c.heard?` · nghe được: <span class="han">${esc(c.heard)}</span>`:""}</div>
        ${c.tip?`<div class="fb ${c.score>=pass?"ok":"no"}" style="margin-top:4px">${esc(c.tip)}</div>`:""}
        ${url?`<audio controls src="${url}" style="width:100%;margin-top:8px"></audio>`:""}
        <div class="row" style="justify-content:center;margin-top:10px"><button class="btn ghost" data-retry>Nói lại</button><button class="btn sun" data-go>${i+1<lines.length?"Câu tiếp ▶":"Hoàn thành ✓"}</button></div>`;
      $("[data-retry]",res).onclick=()=>{res.innerHTML="";st.textContent="Bấm 🎤 và nói lại nhé."};
      $("[data-go]",res).onclick=()=>{scores.push(c.score);i++;draw()};
      if(c.score>=85)A.speak("太棒了","zh-CN");
    };
    function momGrade(url){st.textContent="";res.innerHTML=`${url?`<audio controls src="${url}" style="width:100%"></audio>`:""}<p class="small muted" style="text-align:center">Mẹ nghe lại giọng con và chấm điểm nhé:</p>
      <div class="row" style="justify-content:center">${[["💪 Cố lên",50],["👍 Khá",75],["🌟 Rất tốt",95]].map(([l,s])=>`<button class="btn ghost" data-s="${s}">${l}</button>`).join("")}</div>`;
      $$("[data-s]",res).forEach(b=>b.onclick=()=>{scores.push(+b.dataset.s);i++;draw()})}
  };draw();
};

/* 7. Beautiful Kids Mindmap (center + numbered left/right branches + Song mode + Picture-only presentation mode) */
G.mindmapUI = (box, center, branches, {onDone}={})=>{
  const list = branches.slice(0, 10);
  const half = Math.ceil(list.length / 2);
  const left = list.slice(0, half), right = list.slice(half);
  let showPy = true, hideText = false;

  const nodeHtml = (it, idx) => `<button class="mm2-node" data-idx="${idx}" data-zh="${esc(it.zh)}">
    <span class="mm2-num">${idx+1}</span>
    <div class="mm2-pic">${it.img?`<img src="${esc(it.img)}" alt="">`:`<span style="font-size:1.9rem">${it.em||"🌟"}</span>`}</div>
    <div class="mm2-txt">
      ${hideText ? `<div class="muted small">Chỉ hình &amp; nói!</div>` : `<div class="han mm2-h">${esc(it.zh)}</div>${showPy?`<div class="mm2-p">${esc(it.py)}</div>`:""}<div class="mm2-v">${esc(it.vi)}</div>`}
    </div>
  </button>`;

  const paint=()=>{
    box.innerHTML=`<div class="mm2-wrap">
      <div class="mm2-col">${left.map((it,k)=>nodeHtml(it,k)).join("")}</div>
      <div class="mm2-mid">
        <button class="mm2-center" data-zh="${esc(center.zh)}">
          ${center.img?`<img src="${esc(center.img)}" alt="">`:`<div style="font-size:2.4rem">${center.em||"🌸"}</div>`}
          <div class="han mm2-ch">${esc(center.zh)}</div>
          ${showPy?`<div class="mm2-cp">${esc(center.py||"")}</div>`:""}
          <div class="mm2-cv">${esc(center.vi||"")}</div>
        </button>
      </div>
      <div class="mm2-col">${right.map((it,k)=>nodeHtml(it,half+k)).join("")}</div>
    </div>
    <div class="row" style="justify-content:center;margin-top:10px">
      <button class="btn sun sm" data-song>🎵 Nghe cả bài (nhạc thiếu nhi)</button>
      <button class="btn ghost sm" data-stop>⏹ Dừng nghe</button>
      <button class="btn ghost sm" data-py>${showPy?"Ẩn pinyin":"Hiện pinyin"}</button>
      <button class="btn ghost sm" data-pic>${hideText?"Hiện chữ mẫu":"Nhìn tranh tự nói"}</button>
    </div>
    ${onDone?`<div class="row" style="justify-content:center;margin-top:10px"><button class="btn vi" data-next>Con thuyết trình xong ✓</button></div>`:""}`;

    $$("[data-zh]",box).forEach(el=>el.onclick=()=>speak(el.dataset.zh,"zh-CN",.78));
    $("[data-py]",box).onclick=()=>{showPy=!showPy;paint()};
    $("[data-pic]",box).onclick=()=>{hideText=!hideText;paint()};
    $("[data-stop]",box).onclick=()=>{G.stopSong();$$(".mm2-node.active",box).forEach(x=>x.classList.remove("active"))};
    $("[data-song]",box).onclick=()=>{
      G.playSongLoop(list,{
        reps:2,
        onBeat:(idx)=>{
          $$(".mm2-node.active",box).forEach(x=>x.classList.remove("active"));
          const el=$(`.mm2-node[data-idx="${idx}"]`,box);
          if(el){el.classList.add("active");el.scrollIntoView({block:"nearest",behavior:"smooth"})}
        },
        onEnd:()=>$$(".mm2-node.active",box).forEach(x=>x.classList.remove("active"))
      });
    };
    if(onDone)$("[data-next]",box).onclick=()=>{G.stopSong();onDone(1)};
  };
  paint();
};

/* 8. Built-in kids song slideshow with cheerful melody & repeated audio */
G.slideshow = (box,items,done,{reps=2,title="Xem video bài học & hát theo"}={})=>{
  let stop=false;
  box.innerHTML=`<div class="card" style="background:linear-gradient(135deg,#E6F7EE,#FFF3E0);text-align:center;min-height:260px;display:grid;place-items:center;border:3px solid #BCE5CD" data-sl>
      <div><div style="font-size:3.2rem">🎬🎵</div><p style="font-weight:700;margin:6px 0">${esc(title)}</p>
      <button class="btn zh" data-play>▶ Phát bài hát &amp; hình ảnh (lặp lại)</button></div>
    </div>
    <div class="row" style="justify-content:center;margin-top:8px"><button class="btn ghost sm" data-again hidden>Phát lại</button><button class="btn ghost sm" data-stop hidden>⏹ Dừng</button><button class="btn sun" data-ok>Con xem xong rồi ✓</button></div>`;
  const sl=$("[data-sl]",box);
  async function play(){
    $("[data-again]",box).hidden=true;$("[data-stop]",box).hidden=false;stop=false;
    await G.playSongLoop(items,{
      reps,
      onBeat:(idx)=>{
        if(stop)return;
        const it=items[idx];
        sl.innerHTML=`<div>${it.img?`<img src="${esc(it.img)}" style="max-width:100%;max-height:190px;border-radius:14px" alt="">`:`<div style="font-size:4.5rem">${it.em||"🎵"}</div>`}
          <div class="han" style="font-size:2.3rem;font-weight:800;margin-top:6px">${esc(it.zh)}</div>
          <div style="color:var(--zh);font-weight:700;font-size:1.15rem">${esc(it.py)}</div>
          <div class="muted">${esc(it.vi)}</div></div>`;
      },
      onEnd:()=>{
        if(!stop) sl.innerHTML=`<div><div style="font-size:3rem">🎉</div><b>Hết bài hát rồi! Bé bấm nút bên dưới để học tiếp nhé.</b></div>`;
        $("[data-again]",box).hidden=false;$("[data-stop]",box).hidden=true;
      }
    });
  }
  $("[data-play]",box).onclick=play;
  $("[data-again]",box).onclick=play;
  $("[data-stop]",box).onclick=()=>{stop=true;G.stopSong();$("[data-again]",box).hidden=false;$("[data-stop]",box).hidden=true};
  $("[data-ok]",box).onclick=()=>{stop=true;G.stopSong();done(1)};
};
})();
