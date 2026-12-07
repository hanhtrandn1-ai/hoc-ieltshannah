/* Super Chinese – reusable activities. Items look like {zh, py, vi, img?, em?}. Each activity calls done(score 0..1). */
(function(){
const G = window.G = {};
const {esc,shuf,pick,speak,$,$$} = A;
const pic = (it,cls="")=>it.img?`<img class="${cls}" src="${esc(it.img)}" alt="${esc(it.vi)}" loading="lazy">`:`<span class="emoji-xl ${cls}">${it.em||"❔"}</span>`;
G.pic = pic;
const say = it=>speak(it.zh,"zh-CN");
G.say = say;
const praise = ()=>pick(["Đúng rồi! 太棒了 tài bàng le!","Giỏi quá! 真棒 zhēn bàng!","Chính xác! 很好 hěn hǎo!"]);

/* 1. two-sided flip cards: front picture, back hanzi + pinyin + Vietnamese */
G.flash = (box,items,done)=>{
  let i=0;const seen=new Set();
  const draw=()=>{const it=items[i];
    box.innerHTML=`<p class="muted small" style="text-align:center">Chạm vào thẻ để lật · ${i+1}/${items.length}</p>
      <div class="flip"><div class="in"><div class="face">${pic(it)}</div><div class="face back"><div><div class="h">${esc(it.zh)}</div><div class="p">${esc(it.py)}</div><div class="v">${esc(it.vi)}</div></div></div></div></div>
      <div class="row" style="justify-content:center;margin-top:12px"><button class="btn ghost" data-p>◀</button><button class="btn zh" data-s>🔊 Nghe</button><button class="btn ghost" data-n>▶</button></div>
      <div class="row" style="justify-content:center;margin-top:10px"><button class="btn sun" data-ok ${seen.size>=items.length?"":"disabled"}>Con thuộc rồi ✓</button></div>`;
    const f=$(".flip",box);f.onclick=()=>{f.classList.toggle("f");if(f.classList.contains("f")){say(it);seen.add(i);$("[data-ok]",box).disabled=seen.size<items.length}};
    $("[data-s]",box).onclick=()=>say(it);
    $("[data-p]",box).onclick=()=>{i=(i-1+items.length)%items.length;draw()};
    $("[data-n]",box).onclick=()=>{i=(i+1)%items.length;draw()};
    $("[data-ok]",box).onclick=()=>done(1);
  };draw();
};

/* 2. bubble listening game: hear a word, pop the right picture. 3 lives, 5–10 targets */
G.bubbles = (box,items,done,{label=it=>null}={})=>{
  const goal=Math.min(10,Math.max(5,items.length));let hit=0,lives=3,target=null,timer=null,over=false;
  box.innerHTML=`<div class="row"><span class="hearts" data-h></span><span class="grow"></span><b data-sc></b><button class="btn zh sm" data-rep>🔊 Nghe lại</button></div>
    <div class="prog"><i data-pr style="width:0"></i></div><div class="pond" data-pond></div><div class="fb" data-fb></div>`;
  const pond=$("[data-pond]",box),fb=$("[data-fb]",box);
  const hud=()=>{$("[data-h]",box).textContent="❤️".repeat(lives)+"🤍".repeat(3-lives);$("[data-sc]",box).textContent=`${hit}/${goal}`;$("[data-pr]",box).style.width=(hit/goal*100)+"%"};
  function round(){
    if(over)return;pond.innerHTML="";target=pick(items.filter(x=>x!==target)||items);
    const pool=shuf([target,...shuf(items.filter(x=>x.zh!==target.zh)).slice(0,Math.min(4,items.length-1))]);
    const W=pond.clientWidth,H=pond.clientHeight,sz=Math.min(110,W/3.2);const spots=[];
    pool.forEach((it,k)=>{const b=document.createElement("button");b.className="bub";b.style.width=b.style.height=sz+"px";
      let x,y,g=0;do{x=Math.random()*(W-sz);y=Math.random()*(H-sz);g++}while(g<60&&spots.some(s=>Math.hypot(s[0]-x,s[1]-y)<sz*1.05));spots.push([x,y]);
      b.style.left=x+"px";b.style.top=y+"px";b.style.animationDelay=(k*.4)+"s";
      const lb=label(it);b.innerHTML=lb?`<span class="tx">${esc(lb)}</span>`:it.img?`<img src="${esc(it.img)}" alt="">`:`<span class="em">${it.em}</span>`;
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

/* 3. multiple choice runner: q = {stage html, prompt, say(), opts:[{v,html}], ans} */
G.mcq = (box,qs,done,{pass=0}={})=>{
  let i=0,ok=0,tries=0;
  const show=()=>{
    if(i>=qs.length){const r=ok/qs.length;const passed=r>=pass;
      box.innerHTML=`<div class="end"><div class="stars">${A.stars(ok,qs.length)}</div><h2>Đúng ${ok}/${qs.length} câu (${Math.round(r*100)}%)</h2>
        ${pass?`<p class="${passed?"fb ok":"fb no"}">${passed?"ĐẠT! Giỏi lắm 🎉":"Chưa đạt "+Math.round(pass*100)+"%. Mình làm bài khác nhé!"}</p>`:""}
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
      if(o.v===q.ans){if(!tries)ok++;b.classList.add("ok");fb.className="fb ok";fb.textContent=praise();$$(".opt",box).forEach(x=>x.disabled=true);q.after&&q.after();setTimeout(()=>{i++;show()},1100)}
      else{tries++;b.classList.add("no");b.disabled=true;fb.className="fb no";fb.textContent="Chưa đúng, thử lại nhé!"}});
  };show();
};
const opt4 = (items,ans,key)=>shuf([ans,...shuf(items.filter(x=>x[key]!==ans[key])).slice(0,3)]);
G.qPinyin = items=>shuf(items).map(it=>({prompt:"Hình này đọc là gì? Chọn pinyin",stage:pic(it),opts:opt4(items,it,"py").map(o=>({v:o.py,html:esc(o.py)})),ans:it.py,after:()=>say(it)}));
G.qHanzi = items=>shuf(items).map(it=>({prompt:"Chọn chữ Hán đúng với hình",stage:pic(it),opts:opt4(items,it,"zh").map(o=>({v:o.zh,html:`<span class="han" style="font-size:2rem">${esc(o.zh)}</span>`})),ans:it.zh,after:()=>say(it)}));
G.qListen = items=>shuf(items).map(it=>({prompt:"Nghe và chọn hình đúng",say:()=>say(it),opts:opt4(items,it,"zh").map(o=>({v:o.zh,html:o.img?`<img src="${esc(o.img)}" alt="">`:`<span style="font-size:3rem">${o.em}</span>`})),ans:it.zh}));
G.qMeaning = items=>shuf(items).map(it=>({prompt:`<span class="han" style="font-size:2.2rem">${esc(it.zh)}</span><br><span style="color:var(--zh)">${esc(it.py)}</span><br>nghĩa là gì?`,say:()=>say(it),opts:opt4(items,it,"vi").map(o=>({v:o.vi,html:esc(o.vi)})),ans:it.vi}));
G.qSentence = sents=>shuf(sents).map(s=>({prompt:"Nghe câu và chọn nghĩa đúng",say:()=>speak(s.zh,"zh-CN"),stage:`<div class="say-py">${esc(s.py)}</div>`,opts:opt4(sents,s,"vi").map(o=>({v:o.vi,html:`<span style="font-size:1rem">${esc(o.vi)}</span>`})),ans:s.vi}));

/* 4. order the words of a phrase after listening (the story's own sentences) */
G.order = (box,phrases,done)=>{
  let idx=0,solved=0;const list=phrases.filter(p=>p.words&&p.words.length>1);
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
      if(ok){sayIt();solved++;setTimeout(()=>{idx++;if(idx>=list.length)done(1);else draw()},1800)}};
    $("[data-l]",box).onclick=sayIt;$("[data-hint]",box).onclick=()=>{F.className="fb";F.textContent="Nghĩa: "+ph.vi};
    $("[data-reset]",box).onclick=()=>{pool=shuf(ph.words.map((w,k)=>Object.assign({k},w)));built=[];F.textContent="";paint()};
    paint();setTimeout(sayIt,300)};
  draw();
};

/* 5. speaking: listen, record, auto-score (AI if connected, else speech recognition, else mom) */
G.speak = (box,lines,done,{intro="",pass=60}={})=>{
  let i=0;const scores=[];
  const draw=()=>{
    if(i>=lines.length){const avg=Math.round(scores.reduce((a,b)=>a+b,0)/Math.max(1,scores.length));
      box.innerHTML=`<div class="end"><div class="stars">${A.stars(avg,100)}</div><h2>Con nói được ${avg} điểm!</h2><div class="row"><button class="btn ghost" data-again>Nói lại</button><button class="btn sun" data-next>Tiếp tục ▶</button></div></div>`;
      $("[data-again]",box).onclick=()=>G.speak(box,lines,done,{intro,pass});$("[data-next]",box).onclick=()=>done(avg/100);return}
    const L=lines[i];
    box.innerHTML=`${intro?`<div class="small muted" style="margin-bottom:8px">${intro}</div>`:""}
      <div class="row small muted"><span class="grow">Câu ${i+1}/${lines.length}</span></div>
      ${L.img||L.em?`<div class="bigstage">${pic(L)}</div>`:""}
      <div class="say-target">${esc(L.zh)}</div><div class="say-py">${esc(L.py)}</div><div class="say-vi">${esc(L.vi)}</div>
      <div class="row" style="justify-content:center;margin:14px 0"><button class="btn zh" data-l>🔊 Nghe mẫu</button><button class="mic" data-m aria-label="Ghi âm">🎤</button></div>
      <div class="small muted" style="text-align:center" data-st>Nghe mẫu, rồi bấm 🎤 và nói. Nói xong bấm lại 🎤.</div>
      <div data-res></div>`;
    const st=$("[data-st]",box),res=$("[data-res]",box),mic=$("[data-m]",box);let recording=false;
    $("[data-l]",box).onclick=()=>speak(L.zh,"zh-CN",.7);
    mic.onclick=async()=>{
      if(recording){A.stopRec();return}
      if(!A.canRecord&&!A.canListen){return momGrade()}
      recording=true;mic.classList.add("rec");st.textContent="Đang nghe con nói… (bấm 🎤 để dừng)";
      const r=await A.recordSay({lang:"zh-CN",max:Math.min(12000,3000+L.zh.length*700)});
      recording=false;mic.classList.remove("rec");st.textContent="Đang chấm…";
      if(!r.blob&&!r.heard){st.textContent="Không nghe thấy tiếng. Mẹ cho phép micro rồi thử lại nhé.";return}
      const c=await A.checkSay(r,L.zh,{lang:"zh",pinyin:L.py,meaning:L.vi});
      const url=r.blob?URL.createObjectURL(r.blob):"";
      if(c.score==null)return momGrade(url);
      st.textContent="";
      res.innerHTML=`<div class="score">${c.score>=85?"🌟":c.score>=pass?"👍":"💪"} ${c.score} điểm</div>
        <div class="small muted" style="text-align:center">Chấm bởi ${c.by}${c.heard?` · nghe được: <span class="han">${esc(c.heard)}</span>`:""}</div>
        ${c.tip?`<div class="small" style="text-align:center;margin-top:4px">${esc(c.tip)}</div>`:""}
        ${url?`<audio controls src="${url}" style="width:100%;margin-top:8px"></audio>`:""}
        <div class="row" style="justify-content:center;margin-top:10px"><button class="btn ghost" data-retry>Nói lại</button>${c.score>=pass?`<button class="btn sun" data-go>Câu tiếp ▶</button>`:`<button class="btn ghost" data-skip>Bỏ qua</button>`}</div>`;
      $("[data-retry]",res).onclick=()=>{res.innerHTML="";st.textContent="Bấm 🎤 và nói lại nhé."};
      const go=$("[data-go]",res)||$("[data-skip]",res);go.onclick=()=>{scores.push(c.score);i++;draw()};
      if(c.score>=85)A.speak("太棒了","zh-CN");
    };
    function momGrade(url){st.textContent="";res.innerHTML=`${url?`<audio controls src="${url}" style="width:100%"></audio>`:""}<p class="small muted" style="text-align:center">Máy này chưa tự chấm được. Mẹ nghe và chấm giúp con:</p>
      <div class="row" style="justify-content:center">${[["💪 Cố lên",50],["👍 Khá",75],["🌟 Rất tốt",95]].map(([l,s])=>`<button class="btn ghost" data-s="${s}">${l}</button>`).join("")}</div>`;
      $$("[data-s]",res).forEach(b=>b.onclick=()=>{scores.push(+b.dataset.s);i++;draw()})}
  };draw();
};

/* 6. mindmap of the lesson – tap a node to hear it */
G.mindmap = (center,nodes)=>{const n=nodes.slice(0,8);const pos=[[1,1],[2,1],[3,1],[1,2],[3,2],[1,3],[2,3],[3,3]];
  return `<div class="mm"><div class="mm-grid">
    <button class="mm-node mm-center" data-zh="${esc(center.zh)}"><div class="h">${esc(center.zh)}</div><div class="p">${esc(center.py)}</div><div class="small">${esc(center.vi)}</div></button>
    ${n.map((it,k)=>`<button class="mm-node" style="grid-column:${pos[k][0]};grid-row:${pos[k][1]}" data-zh="${esc(it.zh)}">${it.img?`<img src="${esc(it.img)}" alt="">`:`<div style="font-size:2rem">${it.em||""}</div>`}<div class="h">${esc(it.zh)}</div><div class="p">${esc(it.py)}</div></button>`).join("")}
  </div></div>`};
document.addEventListener("click",e=>{const n=e.target.closest(".mm-node");if(n)speak(n.dataset.zh,"zh-CN")});

/* 7. built-in "video": an auto-playing picture slideshow with native-voice audio */
G.slideshow = (box,items,done,{reps=2}={})=>{
  let stop=false;
  box.innerHTML=`<div class="card" style="background:var(--zh-soft);text-align:center;min-height:300px;display:grid;place-items:center" data-sl><button class="btn zh" data-play>▶ Xem video bài học</button></div>
    <div class="row" style="justify-content:center"><button class="btn ghost sm" data-again hidden>Xem lại</button><button class="btn sun" data-ok hidden>Con xem xong rồi ✓</button></div>`;
  const sl=$("[data-sl]",box);
  async function play(){$("[data-ok]",box).hidden=true;$("[data-again]",box).hidden=true;stop=false;
    for(const it of items){for(let r=0;r<reps&&!stop;r++){
      sl.innerHTML=`<div>${it.img?`<img src="${esc(it.img)}" style="max-width:100%;max-height:220px;border-radius:14px" alt="">`:`<div style="font-size:6rem">${it.em||"🗣️"}</div>`}
        <div class="han" style="font-size:2.6rem;font-weight:700">${esc(it.zh)}</div><div style="color:var(--zh);font-weight:700;font-size:1.2rem">${esc(it.py)}</div><div>${esc(it.vi)}</div></div>`;
      await speak(it.zh,"zh-CN",.7);await A.sleep(700)}}
    sl.innerHTML=`<div style="font-size:3rem">🎬</div><b>Hết video!</b>`;$("[data-ok]",box).hidden=false;$("[data-again]",box).hidden=false}
  $("[data-play]",box).onclick=play;$("[data-again]",box).onclick=play;$("[data-ok]",box).onclick=()=>{stop=true;done(1)};
};
})();
