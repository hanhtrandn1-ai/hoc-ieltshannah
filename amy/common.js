/* Góc học của Amy – shared engine (storage + Google Sheet sync, PIN, wheel, speech, SRS, rewards).
   Every page loads this file, then calls A.ready(fn). */
(function(){
"use strict";
const A = window.A = {};
const LS_RECS = "amy-recs-v1", LS_SYNC = "amy-sync-v1", LS_DIRTY = "amy-dirty-v1";
const BASE = (document.currentScript && document.currentScript.src || location.href).replace(/common\.js.*$/,"");
A.BASE = BASE;

/* ---------- small helpers ---------- */
A.esc = s => String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
A.rnd = (a,b)=>a+Math.floor(Math.random()*(b-a+1));
A.pick = a=>a[Math.floor(Math.random()*a.length)];
A.shuf = a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
A.sleep = ms=>new Promise(r=>setTimeout(r,ms));
A.$ = (s,r=document)=>r.querySelector(s);
A.$$ = (s,r=document)=>[...r.querySelectorAll(s)];
const pad = n=>String(n).padStart(2,"0");
A.iso = d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
A.today = ()=>A.iso(new Date());
A.addDays = (iso,n)=>{const d=new Date(iso+"T12:00:00");d.setDate(d.getDate()+n);return A.iso(d)};
A.dow = iso=>new Date(iso+"T12:00:00").getDay();
A.fmt = iso=>{const [y,m,d]=iso.split("-");return d+"/"+m};
A.subjOf = key=>/^(zh|zs)/.test(key)?"zh":/^ma/.test(key)?"ma":/^(vi|ld)/.test(key)?"vi":"x";

/* ---------- records store (merge-safe: each record carries t = ms timestamp) ---------- */
let RECS = {}, DIRTY = {};
try{RECS = JSON.parse(localStorage.getItem(LS_RECS)||"{}")}catch(e){RECS={}}
try{DIRTY = JSON.parse(localStorage.getItem(LS_DIRTY)||"{}")}catch(e){DIRTY={}}
const listeners = [];
function persist(){try{localStorage.setItem(LS_RECS,JSON.stringify(RECS));localStorage.setItem(LS_DIRTY,JSON.stringify(DIRTY))}catch(e){}}
A.get = id=>{const r=RECS[id];return r&&!r.del?r:null};
A.all = prefix=>Object.keys(RECS).filter(k=>k.startsWith(prefix)&&!RECS[k].del).map(k=>Object.assign({id:k},RECS[k]));
A.put = (id,obj)=>{RECS[id]=Object.assign({},obj,{t:Date.now()});DIRTY[id]=1;persist();changed();scheduleSync();return RECS[id]};
A.del = id=>{if(!RECS[id])return;RECS[id]={del:1,t:Date.now()};DIRTY[id]=1;persist();changed();scheduleSync()};
A.onChange = fn=>listeners.push(fn);
function changed(){listeners.forEach(f=>{try{f()}catch(e){console.error(e)}});paintCorner()}

/* progress from the first version of Amy's tracker (Nov 2026), so nothing restarts from zero */
const LEGACY = {
  "vi-009":"2026-11-04","vi-010":"2026-11-05","vi-011":"2026-11-08","vi-012":"2026-11-08","vi-013":"2026-11-09","vi-014":"2026-11-10",
  "vi-015":"2026-11-12","vi-016":"2026-11-14","vi-017":"2026-11-14","vi-018":"2026-11-14","vi-019":"2026-11-17","vi-020":"2026-11-17",
  "vi-021":"2026-11-21","vi-022":"2026-11-21","vi-023":"2026-11-21","vi-024":"2026-11-21","vi-025":"2026-11-24","vi-026":"2026-11-24",
  "vi-027":"2026-11-25","vi-028":"2026-11-27","vi-029":"2026-11-27","vi-030":"2026-12-01",
  "zh-01":"2026-11-04","zh-02":"2026-11-10","zh-03":"2026-11-17","zh-04":"2026-11-11","zh-05":"2026-11-17","zh-06":"2026-11-17",
  "zh-07":"2026-11-22","zh-08":"2026-11-22","zh-09":"2026-11-22","zh-10":"2026-11-23","zh-11":"2026-11-23","zh-12":"2026-11-23",
  "zh-13":"2026-11-23","zh-14":"2026-11-23","zh-15":"2026-11-23","zh-16":"2026-11-23","zh-17":"2026-11-23","zh-18":"2026-11-25"};
const LEGACY_REV = {"zh-01":"2026-11-30","zh-03":"2026-12-07","zh-04":"2026-12-07"};
function seedLegacy(){
  if(RECS["cfg:legacy"])return;
  const t0 = 1;  // oldest possible timestamp: any real record from another device wins
  for(const k in LEGACY){
    if(!RECS["done:"+k]) RECS["done:"+k]={d:LEGACY[k],legacy:1,t:t0};
    if(k.startsWith("zh-")&&!RECS["srs:"+k]){
      const n = LEGACY_REV[k]?1:0, last = LEGACY_REV[k]||LEGACY[k];
      RECS["srs:"+k]={n,last,next:A.addDays(last,SRS_GAPS[n]),t:t0};
    }
  }
  RECS["cfg:legacy"]={v:1,t:t0};
  persist();
}

/* ---------- completion, spins, rewards ---------- */
A.isDone = key=>!!A.get("done:"+key);
A.done = (key,meta={})=>{
  const first = !A.isDone(key);
  A.put("done:"+key,Object.assign({d:A.today()},meta));
  if(first){A.put("tok:"+key,{d:A.today()});A.toast("🎉 Xong bài! Con được thêm 1 lượt quay thưởng 🎡");A.confetti()}
  return first;
};
A.tokens = ()=>A.all("tok:").length - A.all("spin:").length;
A.bank = ()=>{let s=0,m=0;A.all("spin:").forEach(r=>{s+=r.stk||0;m+=r.min||0});A.all("use:").forEach(r=>{s-=r.stk||0;m-=r.min||0});return{stk:s,min:m}};
/* a study day counts when every subject has at least one finished lesson that day; Sundays never break the chain */
A.studyDays = ()=>{const by={};A.all("done:").forEach(r=>{if(r.legacy)return;const s=A.subjOf(r.id.slice(5));(by[r.d]=by[r.d]||new Set()).add(s)});
  return Object.keys(by).filter(d=>by[d].has("zh")&&by[d].has("ma")&&by[d].has("vi")).sort()};
A.streak = ()=>{const days=new Set(A.studyDays());let d=A.today(),n=0;
  if(!days.has(d))d=A.addDays(d,-1);
  for(let g=0;g<400;g++){if(A.dow(d)===0){d=A.addDays(d,-1);continue}if(days.has(d)){n++;d=A.addDays(d,-1)}else break}
  return n};
A.subjDoneToday = s=>A.all("done:").some(r=>r.d===A.today()&&A.subjOf(r.id.slice(5))===s);

/* ---------- spaced repetition: 7 reviews, then the item retires ---------- */
const SRS_GAPS = A.SRS_GAPS = [1,2,3,5,7,14,30];
A.srsStart = key=>{if(!A.get("srs:"+key))A.put("srs:"+key,{n:0,last:A.today(),next:A.addDays(A.today(),SRS_GAPS[0])})};
A.srsReview = key=>{const r=A.get("srs:"+key);if(!r)return A.srsStart(key);const n=r.n+1;
  A.put("srs:"+key,{n,last:A.today(),next:n>=7?null:A.addDays(A.today(),SRS_GAPS[n])})};
A.srsDue = prefix=>A.all("srs:"+prefix).filter(r=>r.next&&r.next<=A.today()&&r.last!==A.today()).map(r=>Object.assign({key:r.id.slice(4)},r)).sort((a,b)=>a.next<b.next?-1:1);

/* ---------- Google Sheet sync ---------- */
A.syncCfg = ()=>{try{return JSON.parse(localStorage.getItem(LS_SYNC)||"null")}catch(e){return null}};
A.setSyncCfg = c=>{localStorage.setItem(LS_SYNC,JSON.stringify(c));A.sync()};
let syncTimer=null, syncing=false;
function scheduleSync(){clearTimeout(syncTimer);syncTimer=setTimeout(A.sync,1500)}
A.call = async (body,timeout=25000)=>{
  const c=A.syncCfg();if(!c||!c.url)throw new Error("nosync");
  const ctl=new AbortController();const tm=setTimeout(()=>ctl.abort(),timeout);
  try{const r=await fetch(c.url,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(Object.assign({key:c.key},body)),signal:ctl.signal});
    const j=await r.json();if(!j.ok)throw new Error(j.error||"server");return j}finally{clearTimeout(tm)}};
A.sync = async ()=>{
  const c=A.syncCfg();if(!c||!c.url||syncing)return;syncing=true;setSyncDot("…");
  try{
    const out={};Object.keys(DIRTY).forEach(k=>{if(RECS[k])out[k]=RECS[k]});
    const j=await A.call({action:"sync",recs:out});
    const sent=Object.keys(out);let ch=false;
    for(const k in j.recs){const s=j.recs[k],l=RECS[k];if(!l||s.t>l.t){RECS[k]=s;ch=true}}
    sent.forEach(k=>{if(!RECS[k]||!j.recs[k]||j.recs[k].t>=RECS[k].t)delete DIRTY[k]});
    persist();if(ch)changed();setSyncDot("ok");
  }catch(e){setSyncDot("off")}finally{syncing=false}
};
function setSyncDot(s){const d=document.getElementById("amy-sync");if(!d)return;
  d.textContent=s==="ok"?"☁️ Đã đồng bộ":s==="off"?"⚠️ Chưa đồng bộ được":s==="…"?"☁️ Đang đồng bộ…":"";d.dataset.s=s}

/* ---------- speech: TTS, recognition, recording, AI scoring ---------- */
let voices=[];
function loadVoices(){try{voices=speechSynthesis.getVoices()}catch(e){}}
if("speechSynthesis" in window){loadVoices();speechSynthesis.onvoiceschanged=loadVoices}
A.speak = (text,lang="zh-CN",rate)=>new Promise(res=>{
  try{const u=new SpeechSynthesisUtterance(text);u.lang=lang;u.rate=rate||(lang.startsWith("zh")?.75:.85);
    const pref=lang.slice(0,2);const v=voices.find(v=>v.lang.replace("_","-")===lang)||voices.find(v=>v.lang.toLowerCase().startsWith(pref));if(v)u.voice=v;
    u.onend=u.onerror=()=>res();speechSynthesis.cancel();speechSynthesis.speak(u);setTimeout(res,8000)}catch(e){res()}});
const SR = window.SpeechRecognition||window.webkitSpeechRecognition;
A.canListen = !!SR;
A.canRecord = !!(navigator.mediaDevices&&window.MediaRecorder);
/* records the child and, in parallel, runs speech recognition. Returns {blob, heard} */
A.recordSay = ({lang="zh-CN",max=7000,onStart}={})=>new Promise(async resolve=>{
  let blob=null,heard="",stream=null,rec=null,sr=null,doneN=0;const need=(A.canRecord?1:0)+(SR?1:0);
  const finish=()=>{if(++doneN>=need){try{stream&&stream.getTracks().forEach(t=>t.stop())}catch(e){}resolve({blob,heard})}};
  if(!need)return resolve({blob,heard});
  if(A.canRecord){try{stream=await navigator.mediaDevices.getUserMedia({audio:true});const chunks=[];rec=new MediaRecorder(stream);
      rec.ondataavailable=e=>e.data.size&&chunks.push(e.data);rec.onstop=()=>{blob=new Blob(chunks,{type:rec.mimeType||"audio/webm"});finish()};rec.start()}
    catch(e){A.canRecordBlocked=true;finish()}}
  if(SR){try{sr=new SR();sr.lang=lang;sr.interimResults=false;sr.maxAlternatives=3;
      sr.onresult=e=>{heard=[...e.results].map(r=>r[0].transcript).join(" ")};sr.onerror=()=>{};sr.onend=()=>{finish();stop()};sr.start()}
    catch(e){finish()}}
  onStart&&onStart();
  const stop=()=>{try{rec&&rec.state==="recording"&&rec.stop()}catch(e){}try{sr&&sr.stop()}catch(e){}};
  A._stopRec=stop;setTimeout(stop,max);
});
A.stopRec = ()=>{A._stopRec&&A._stopRec()};
/* similarity 0..1 between what was heard and the target (characters for Chinese, words for Vietnamese) */
A.similarity = (heard,target,lang="zh")=>{
  const norm=s=>lang==="zh"?String(s).replace(/[^一-鿿0-9a-z]/gi,"").split(""):String(s).toLowerCase().normalize("NFC").replace(/[^\p{L}\p{N}\s]/gu," ").split(/\s+/).filter(Boolean);
  const a=norm(heard),b=norm(target);if(!b.length)return 0;if(!a.length)return 0;
  const dp=Array.from({length:a.length+1},()=>new Array(b.length+1).fill(0));
  for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)dp[i][j]=a[i-1]===b[j-1]?dp[i-1][j-1]+1:Math.max(dp[i-1][j],dp[i][j-1]);
  const l=dp[a.length][b.length];return Math.min(1,(2*l)/(a.length+b.length))};
/* WAV conversion so Gemini can read every browser's recording */
async function toWav(blob){
  const ac=new (window.AudioContext||window.webkitAudioContext)();const buf=await ac.decodeAudioData(await blob.arrayBuffer());
  const rate=16000,len=Math.ceil(buf.duration*rate);const off=new OfflineAudioContext(1,len,rate);const src=off.createBufferSource();src.buffer=buf;src.connect(off.destination);src.start();
  const r=await off.startRendering();const d=r.getChannelData(0);const out=new DataView(new ArrayBuffer(44+d.length*2));
  const w=(o,s)=>[...s].forEach((c,i)=>out.setUint8(o+i,c.charCodeAt(0)));
  w(0,"RIFF");out.setUint32(4,36+d.length*2,true);w(8,"WAVEfmt ");out.setUint32(16,16,true);out.setUint16(20,1,true);out.setUint16(22,1,true);
  out.setUint32(24,rate,true);out.setUint32(28,rate*2,true);out.setUint16(32,2,true);out.setUint16(34,16,true);w(36,"data");out.setUint32(40,d.length*2,true);
  for(let i=0;i<d.length;i++){const s=Math.max(-1,Math.min(1,d[i]));out.setInt16(44+i*2,s<0?s*0x8000:s*0x7fff,true)}
  try{ac.close()}catch(e){}return new Blob([out],{type:"audio/wav"})}
function b64(blob){return new Promise(r=>{const f=new FileReader();f.onload=()=>r(String(f.result).split(",")[1]);f.readAsDataURL(blob)})}
/* AI pronunciation check through the family Apps Script (needs GEMINI_KEY there). Returns {score,tip,heard} or null */
A.aiScore = async (blob,target,{lang="zh",pinyin="",meaning=""}={})=>{
  const c=A.syncCfg();if(!c||!c.url||!blob)return null;
  try{const wav=await toWav(blob);if(wav.size>1.5e6)return null;
    const j=await A.call({action:"ai",audio:await b64(wav),mime:"audio/wav",target,pinyin,meaning,lang},40000);return j.result||null}
  catch(e){return null}};
/* one-stop "say it" check used by every speaking step */
A.checkSay = async ({blob,heard},target,opts={})=>{
  const lang=opts.lang||"zh";let sim=heard?A.similarity(heard,target,lang):null;
  const ai=await A.aiScore(blob,target,opts);
  let score=ai&&typeof ai.score==="number"?Math.round(ai.score):sim!=null?Math.round(sim*100):null;
  return{score,heard:ai&&ai.heard||heard,tip:ai&&ai.tip||"",by:ai?"AI":sim!=null?"máy nghe":"mẹ chấm"}};

/* ---------- UI bits ---------- */
A.toast = (msg,ms=2600)=>{const t=document.createElement("div");t.className="toast";t.textContent=msg;document.body.appendChild(t);setTimeout(()=>t.remove(),ms)};
A.confetti = ()=>{const c=document.createElement("canvas");c.className="confetti";document.body.appendChild(c);const x=c.getContext("2d");
  c.width=innerWidth;c.height=innerHeight;const cols=["#E5484D","#F5A623","#16A06B","#2F80ED","#9B51E0","#F2C94C"];
  const P=Array.from({length:120},()=>({x:Math.random()*c.width,y:-20-Math.random()*c.height*.5,vx:(Math.random()-.5)*3,vy:2+Math.random()*4,r:4+Math.random()*5,c:A.pick(cols),a:Math.random()*6}));
  let f=0;(function tick(){x.clearRect(0,0,c.width,c.height);P.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.a+=.1;x.fillStyle=p.c;x.save();x.translate(p.x,p.y);x.rotate(p.a);x.fillRect(-p.r,-p.r/2,p.r*2,p.r);x.restore()});
    if(++f<170)requestAnimationFrame(tick);else c.remove()})()};
A.modal = (html,lock)=>{const m=document.createElement("div");m.className="modal";m.innerHTML=`<div class="box" role="dialog" aria-modal="true">${html}</div>`;
  if(!lock)m.addEventListener("click",e=>{if(e.target===m)m.remove()});document.body.appendChild(m);return m};
A.yt = (id,start)=>`<div class="vid"><iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1${start?"&start="+start:""}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="video"></iframe></div>`;
A.stars = (ok,total)=>"⭐".repeat(Math.max(1,Math.round(ok/Math.max(1,total)*5)));
document.addEventListener("click",e=>{const z=e.target.closest("[data-zoom]");if(z){const d=document.createElement("div");d.className="lb";d.innerHTML=`<img src="${z.dataset.zoom}" alt="">`;d.onclick=()=>d.remove();document.body.appendChild(d)}});

/* ---------- mom PIN ---------- */
async function hash(s){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("amy:"+s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}
A.askPin = (title="Mẹ nhập mã PIN")=>new Promise(resolve=>{
  const cur=A.get("cfg:pin");const setting=!cur;let first=null,val="";
  const m=A.modal(`<h2>${setting?"Mẹ tạo mã PIN 4 số":A.esc(title)}</h2><p class="muted small" data-h>${setting?"Mã này để bé không tự mở vòng quay. Mẹ nhớ mã nhé.":"Chỉ mẹ mở được phần này."}</p>
    <div class="pindots">${"<i></i>".repeat(4)}</div><div class="pinpad">${[1,2,3,4,5,6,7,8,9,"✕",0,"⌫"].map(k=>`<button data-k="${k}">${k}</button>`).join("")}</div>`,true);
  const dots=A.$$(".pindots i",m),h=A.$("[data-h]",m);
  const paint=()=>dots.forEach((d,i)=>d.classList.toggle("f",i<val.length));
  m.addEventListener("click",async e=>{const b=e.target.closest("[data-k]");if(!b)return;const k=b.dataset.k;
    if(k==="✕"){m.remove();return resolve(false)}
    if(k==="⌫"){val=val.slice(0,-1);return paint()}
    if(val.length<4)val+=k;paint();if(val.length<4)return;
    const hv=await hash(val);
    if(setting){if(!first){first=hv;val="";paint();h.textContent="Nhập lại mã PIN một lần nữa.";return}
      if(first===hv){A.put("cfg:pin",{h:hv});m.remove();return resolve(true)}first=null;val="";paint();h.textContent="Hai lần không khớp, mẹ tạo lại nhé.";return}
    if(hv===cur.h){m.remove();return resolve(true)}val="";paint();h.textContent="Sai mã, mẹ thử lại.";});
});

/* ---------- prize wheel ---------- */
const PRIZES=[{l:"2 stickers",stk:2,c:"#E5484D"},{l:"10 minutes of phone time",s:"10 min 📱",min:10,c:"#2F80ED"},{l:"3 stickers",stk:3,c:"#F5A623"},
  {l:"15 minutes of phone time",s:"15 min 📱",min:15,c:"#9B51E0"},{l:"4 stickers",stk:4,c:"#16A06B"},{l:"5 stickers",stk:5,c:"#F2994A"}];
A.PRIZES=PRIZES;
function drawWheel(cv){const s=680;cv.width=cv.height=s;const x=cv.getContext("2d");const n=PRIZES.length,R=s/2;
  PRIZES.forEach((p,i)=>{const a0=-Math.PI/2+i*2*Math.PI/n-Math.PI/n,a1=a0+2*Math.PI/n;x.beginPath();x.moveTo(R,R);x.arc(R,R,R-6,a0,a1);x.closePath();x.fillStyle=p.c;x.fill();
    x.save();x.translate(R,R);x.rotate((a0+a1)/2);x.fillStyle="#fff";x.font="bold 34px Lexend, sans-serif";x.textAlign="right";x.textBaseline="middle";
    const t=p.s||(p.stk+" ⭐ stickers");x.fillText(t,R-30,0);x.restore()});
  x.beginPath();x.arc(R,R,46,0,7);x.fillStyle="#fff";x.fill();x.font="bold 40px sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText("🎁",R,R+2)}
A.openWheel = async ()=>{
  if(!(await A.askPin("Mẹ mở vòng quay cho bé")))return;
  let rot=0,spinning=false;
  const m=A.modal(`<div class="row"><h2 class="grow">🎡 Spin the wheel!</h2><button class="btn ghost sm" data-x>Đóng</button></div>
    <p class="muted small" style="margin:4px 0 0">Lượt quay còn lại: <b data-tok></b> · mỗi bài học xong = 1 lượt</p>
    <div class="wheel-wrap"><div class="ptr"></div><canvas></canvas></div>
    <div class="row" style="justify-content:center"><button class="btn sun" data-spin>Quay! Spin!</button></div>
    <div class="fb" data-res aria-live="polite"></div>
    <hr style="border:0;border-top:2px dashed var(--line);margin:14px 0"><h3>Kho quà của Amy</h3>
    <div class="bank" data-bank style="margin:8px 0"></div>
    <div class="row"><button class="btn ghost sm" data-use="stk">Đổi 1 sticker</button><button class="btn ghost sm" data-use="min">Dùng 5 phút điện thoại</button><button class="btn ghost sm" data-free>+1 lượt (mẹ thưởng)</button></div>
    <details style="margin-top:10px"><summary class="small muted">Lịch sử quay</summary><div data-hist class="small"></div></details>`);
  const cv=A.$("canvas",m);drawWheel(cv);
  const paint=()=>{A.$("[data-tok]",m).textContent=A.tokens();const b=A.bank();
    A.$("[data-bank]",m).innerHTML=`<span class="pill">⭐ ${b.stk} stickers</span><span class="pill">📱 ${b.min} phút</span>`;
    A.$("[data-spin]",m).disabled=spinning||A.tokens()<1;
    if(!spinning&&A.tokens()<1&&!A.$("[data-res]",m).textContent.includes("Amy gets")){const r=A.$("[data-res]",m);r.className="fb";r.innerHTML="Chưa có lượt quay. Bé học xong 1 bài sẽ có lượt, hoặc mẹ bấm <b>+1 lượt (mẹ thưởng)</b> bên dưới."}
    A.$("[data-hist]",m).innerHTML=A.all("spin:").sort((a,b)=>b.t-a.t).slice(0,30).map(r=>`<div>${A.fmt(r.d)} – ${A.esc(r.l)}</div>`).join("")||"Chưa có";};
  paint();
  m.addEventListener("click",async e=>{
    if(e.target.closest("[data-x]"))return m.remove();
    if(e.target.closest("[data-free]")){A.put("tok:mom-"+Date.now(),{d:A.today(),mom:1});paint();return}
    const u=e.target.closest("[data-use]");if(u){const b=A.bank();if(u.dataset.use==="stk"&&b.stk>0)A.put("use:"+Date.now(),{d:A.today(),stk:1});
      if(u.dataset.use==="min"&&b.min>=5)A.put("use:"+Date.now(),{d:A.today(),min:5});paint();return}
    if(e.target.closest("[data-spin]")&&!spinning&&A.tokens()>0){
      spinning=true;paint();const i=A.rnd(0,PRIZES.length-1),seg=360/PRIZES.length;
      rot+=360*6+((360-i*seg)-(rot%360))+A.rnd(-seg*.35,seg*.35);cv.style.transform=`rotate(${rot}deg)`;
      await A.sleep(4700);const p=PRIZES[i];
      A.put("spin:"+Date.now(),{d:A.today(),l:p.l,stk:p.stk||0,min:p.min||0});
      paint();A.$("[data-res]",m).innerHTML=`🎉 Amy gets <b>${A.esc(p.l)}</b>!`;A.$("[data-res]",m).className="fb ok";
      A.speak("Yay! Amy gets "+p.l,"en-US",.9);A.confetti();spinning=false;paint()}
  });
};

/* ---------- floating corner on every page ---------- */
function paintCorner(){const b=document.querySelector("#amy-corner b");if(b){const n=A.tokens();b.textContent=n>0?n:""}}
function mountCorner(){if(document.getElementById("amy-corner"))return;const d=document.createElement("div");d.id="amy-corner";
  d.innerHTML=`<button class="wbtn" aria-label="Vòng quay thưởng (mẹ mở)">🎁<b></b></button>`;document.body.appendChild(d);
  d.querySelector(".wbtn").onclick=A.openWheel;paintCorner()}

/* ---------- boot ---------- */
A.ready = fn=>{const go=()=>{seedLegacy();mountCorner();try{fn&&fn()}catch(e){console.error(e)}A.sync()};
  document.readyState==="loading"?document.addEventListener("DOMContentLoaded",go):go()};
window.addEventListener("focus",()=>A.sync());
setInterval(()=>{if(document.visibilityState==="visible")A.sync()},60000);
A.loadJSON = async url=>{const r=await fetch(url,{cache:"no-cache"});if(!r.ok)throw new Error(url);return r.json()};
})();
