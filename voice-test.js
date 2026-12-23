/* =====================================================================
   Godday Bible — 🎤 백지 시험 음성으로 치기 (voice-test.js)
   계시록 암기 → 📝 백지 화면에 붙는 덧붙임 기능. 끄면 원래 백지 시험 그대로.
   · 절마다 '🎤 말하기' 버튼: 누르고 그 절을 외워 말하면 그 절 칸에 글자가 들어간다
     (한 번에 한 절씩 — 장 전체를 쭉 말해 나누는 방식이 아님)
   · 채점 방식
     엄격: 띄어쓰기·문장부호만 무시, 글자가 정답과 같아야 맞음 (실제 시험과 같음)
     관대: 소리가 같으면 맞음 (예: 행함으로 = 행하므로). 표기가 다르면 '🔊 소리는 맞음'으로 표시
     두 방식 모두 음성 인식이 숫자로 적은 것(144,000·7)은 한글(십사만사천·일곱)로 바꿔 본다
   · 저장: ub_vt {on, mode}
   · 음성 인식이 안 되는 기기(아이폰 홈 화면 앱 등)에서는 키보드 🎤 받아쓰기를 안내
   ===================================================================== */
(function(){
"use strict";
const pane=document.getElementById("rv-s3");if(!pane)return;
const K="ub_vt";
const loadJ=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v;}catch(e){return d;}};
const saveJ=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
const VT=Object.assign({on:false,mode:"strict"},loadJ(K,{}));
const save=()=>saveJ(K,{on:VT.on,mode:VT.mode});
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let srBroken=!SR;          // 이 기기에서 앱 음성 인식을 쓸 수 없음
const say=m=>{try{toast(m);}catch(e){}};
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const nz=s=>String(s||"").replace(/[\s,.!?;:"'“”‘’()（）·…\-，]/g,"");
/* 시험 언어 (한국어·中文·English) — 계시록 암기에서 고른 언어를 따른다 */
const LG=()=>{try{return (typeof RVL!=="undefined"&&(RVL==="zh"||RVL==="en"))?RVL:"ko";}catch(e){return "ko";}};
const SR_LANG={ko:"ko-KR",zh:"zh-CN",en:"en-US"};
const JOIN=()=>LG()==="zh"?"":" ";
/* 중국어·영어 비교: 본체 채점과 같은 기준(띄어쓰기·문장부호·대소문자 무시) */
const nzL=s=>{try{if(typeof rvNorm==="function")return rvNorm(s||"");}catch(e){}return nz(s).toLowerCase();};
/* 숫자 → 중국어 (144000 → 十四万四千) */
function zhNum(n){
  const D="零一二三四五六七八九",U=["","十","百","千"];
  const four=x=>{let o="",zero=false;for(let i=3;i>=0;i--){const d=Math.floor(x/Math.pow(10,i))%10;
      if(d===0){if(o)zero=true;continue;}if(zero){o+="零";zero=false;}o+=D[d]+U[i];}return o;};
  if(n===0)return "零";
  const hi=Math.floor(n/10000),lo=n%10000;let o="";
  if(hi)o=four(hi)+"万";
  if(lo){if(hi&&lo<1000)o+="零";o+=four(lo);}
  return o.replace(/^一十/,"十");
}
/* 숫자 → 영어 (144000 → one hundred forty-four thousand) */
function enNum(n){
  const A=["zero","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve","thirteen","fourteen","fifteen","sixteen","seventeen","eighteen","nineteen"],
        T=["","","twenty","thirty","forty","fifty","sixty","seventy","eighty","ninety"];
  const h=x=>{let o=[];if(x>=100){o.push(A[Math.floor(x/100)]+" hundred");x%=100;}
    if(x>=20){o.push(T[Math.floor(x/10)]+(x%10?"-"+A[x%10]:""));}else if(x>0)o.push(A[x]);return o.join(" ");};
  if(n===0)return "zero";
  const parts=[];[[1e9,"billion"],[1e6,"million"],[1e3,"thousand"],[1,""]].forEach(([u,w])=>{const q=Math.floor(n/u)%1000;if(q)parts.push(h(q)+(w?" "+w:""));});
  return parts.join(" ");
}

/* ---------- 숫자 → 한글 ---------- */
const DG="영일이삼사오육칠팔구";
function sino(n){
  if(!n)return "영";let out="",g=0;const big=["","만","억","조"];
  while(n>0){const c=n%10000;
    if(c){let s="";const th=Math.floor(c/1000),h=Math.floor(c/100)%10,t=Math.floor(c/10)%10,o=c%10;
      if(th)s+=(th>1?DG[th]:"")+"천";if(h)s+=(h>1?DG[h]:"")+"백";if(t)s+=(t>1?DG[t]:"")+"십";if(o)s+=DG[o];
      if(g===1&&c===1)s="";out=s+big[g]+out;}
    n=Math.floor(n/10000);g++;}
  return out;
}
const N1=["","하나","둘","셋","넷","다섯","여섯","일곱","여덟","아홉"],N1a=["","한","두","세","네","다섯","여섯","일곱","여덟","아홉"];
const N10=["","열","스물","서른","마흔","쉰","예순","일흔","여든","아흔"];
function numCands(n){
  const c=[sino(n)];if(/^만/.test(c[0]))c.push("일"+c[0]);
  if(n>0&&n<100){const t=Math.floor(n/10),o=n%10;c.push(N10[t]+N1[o],N10[t]+N1a[o]);if(n===20)c.push("스무");}
  return c.filter(Boolean).sort((a,b)=>b.length-a.length);
}
/* 정답에 들어 있는 읽기를 골라 바꾼다 (없으면 한자어 읽기) */
function fixNums(text,answer){
  const lg=LG();
  if(lg==="zh")return String(text||"").replace(/\d[\d,]*/g,m=>{const n=parseInt(m.replace(/,/g,""),10);return isFinite(n)?zhNum(n):m;});
  if(lg==="en"){const A=nzL(answer);return String(text||"").replace(/\d[\d,]*/g,m=>{const n=parseInt(m.replace(/,/g,""),10);if(!isFinite(n))return m;
    const w=enNum(n);return A.includes(nzL(w))?w:(A.includes(nzL(w.replace(/ hundred /g," hundred and ")))?w.replace(/ hundred /g," hundred and "):w);});}
  const A=nz(answer);
  return String(text||"").replace(/\d[\d,]*/g,m=>{const n=parseInt(m.replace(/,/g,""),10);if(!isFinite(n))return m;
    return numCands(n).find(c=>A.includes(c))||sino(n);});
}

/* ---------- 소리 열쇠: 표기가 달라도 소리가 같으면 같은 열쇠 ---------- */
// 받침 → 다음 글자 첫소리로 넘길 때 [남는 받침, 넘어가는 첫소리(-1: 없어짐)]
const LIA={1:[0,0],2:[0,1],3:[1,10],4:[0,2],5:[4,12],6:[4,-1],7:[0,3],8:[0,5],9:[8,0],10:[8,6],11:[8,7],12:[8,10],13:[8,16],14:[8,17],
  15:[8,-1],16:[0,6],17:[0,7],18:[17,10],19:[0,10],20:[0,10],22:[0,12],23:[0,14],24:[0,15],25:[0,16],26:[0,17],27:[0,-1]};
const ASP={0:15,3:16,7:17,12:14,9:10};             // ㅎ과 만나 거세지는 첫소리
const T2L={1:0,7:3,17:7,22:12};                     // 받침 ㄱㄷㅂㅈ
const REP={1:1,2:1,3:1,9:1,24:1, 4:4,5:4,6:4, 7:7,19:7,20:7,22:7,23:7,25:7,27:7, 8:8,11:8,12:8,13:8,15:8, 16:16,10:16, 17:17,18:17,14:17,26:17, 21:21};
const TENSE={1:0,4:3,8:7,10:9,13:12};
const VMAP={1:5,3:7,10:15,11:15};
function sndKey(s){
  const t=nz(s),A=[];
  for(const ch of t){const c=ch.charCodeAt(0)-0xAC00;
    if(c>=0&&c<11172)A.push([Math.floor(c/588),Math.floor(c%588/28),c%28]);else A.push(ch);}
  for(let i=0;i<A.length;i++){const a=A[i],b=A[i+1];if(!Array.isArray(a))continue;
    if(Array.isArray(b)&&a[2]){
      if(b[0]===11&&LIA[a[2]]){const[keep,mv]=LIA[a[2]];a[2]=keep;if(mv>=0)b[0]=mv;}          // 연음
      else if(b[0]===18&&(T2L[a[2]]!=null||a[2]===9||a[2]===11)){                               // ㄱㄷㅂㅈ + ㅎ
        const l=a[2]===9?0:a[2]===11?7:T2L[a[2]];b[0]=ASP[l];a[2]=(a[2]===9||a[2]===11)?8:0;}
      else if((a[2]===27||a[2]===6||a[2]===15)&&ASP[b[0]]!=null){                              // ㅎ + ㄱㄷㅈㅅ
        b[0]=ASP[b[0]];a[2]=a[2]===27?0:a[2]===6?4:8;}
    }
    if(a[2])a[2]=REP[a[2]]||a[2];
    if(Array.isArray(b)&&(b[0]===2||b[0]===6)){if(a[2]===1)a[2]=21;else if(a[2]===7)a[2]=4;else if(a[2]===17)a[2]=16;}  // 콧소리되기
  }
  return A.map(a=>Array.isArray(a)?String.fromCharCode(0x1100+(TENSE[a[0]]!=null?TENSE[a[0]]:a[0]),0x1161+(VMAP[a[1]]!=null?VMAP[a[1]]:a[1]))+(a[2]?String.fromCharCode(0x11A7+a[2]):""):a).join("");
}
const origEq=(a,b)=>LG()==="ko"?nz(a)===nz(b):nzL(a)===nzL(b);
const strictEq=(a,b)=>origEq(fixNums(a,b),b);
// 관대(소리 비교)는 한국어 시험에만 — 中文·English는 숫자만 바꿔 엄격과 같은 기준으로 채점
const lenientEq=(a,b)=>{const x=fixNums(a,b);return origEq(x,b)||(LG()==="ko"&&sndKey(x)===sndKey(b));};
window.VoiceTest={sndKey,fixNums,strictEq,lenientEq};

/* ---------- 화면 ---------- */
const card=pane.querySelector(".card");
const box=document.createElement("div");box.className="vt-box";box.id="vt-box";
box.innerHTML=`<label class="toggle vt-tg"><input type="checkbox" id="vt-on"> 🎤 음성으로 치기</label>
  <div class="vt-body" id="vt-body">
    <div class="vt-seg" role="group" aria-label="채점 방식">
      <button type="button" data-vm="strict">엄격</button><button type="button" data-vm="lenient">관대</button></div>
    <p class="vt-help" id="vt-help"></p>
    <p class="vt-warn" id="vt-warn" hidden></p>
  </div>`;
card.appendChild(box);
function paintBox(){
  box.querySelector("#vt-on").checked=VT.on;
  box.querySelector("#vt-body").hidden=!VT.on;
  box.querySelectorAll("[data-vm]").forEach(b=>b.classList.toggle("on",b.dataset.vm===VT.mode));
  box.querySelector("#vt-help").innerHTML=(VT.mode==="strict"
    ?"<b>엄격</b> — 띄어쓰기·문장부호만 빼고 <b>글자가 정답과 똑같아야</b> 맞습니다. 실제 시험과 같아요. 말한 뒤 칸의 글자를 직접 고칠 수도 있어요."
    :"<b>관대</b> — <b>소리가 같으면</b> 맞습니다 (예: 행함으로 = 행하므로). 표기가 다르면 <b>🔊 소리는 맞음</b>으로 따로 보여 줘요.")
    +"<br>절 이름 옆 <b>🎤 말하기</b>를 누르고 그 절을 외워 말한 뒤 <b>■ 멈춤</b>을 누르세요. 숫자로 적힌 것(144,000)은 한글로 바꿔 채점합니다."
    +(LG()!=="ko"?`<br><span class="vt-lg">시험 언어: <b>${LG()==="zh"?"中文 (普通话로 인식)":"English (영어로 인식)"}</b> — 숫자는 ${LG()==="zh"?"한자 숫자(十四万四千)":"영어 단어(one hundred forty-four thousand)"}로 바꿔 채점합니다. 관대 모드의 ‘소리 비교’는 한국어 시험에만 적용돼요.</span>`:"");
  const w=box.querySelector("#vt-warn");
  w.hidden=!(VT.on&&srBroken);
  w.innerHTML="이 기기(또는 홈 화면에 추가한 앱)에서는 앱 안 음성 인식을 쓸 수 없어요. <b>입력칸을 누르고 키보드의 🎤 받아쓰기</b>로 말하면 됩니다. 채점 방식은 그대로 적용돼요."+
    (SR?"":" <span class=\"muted\">(Safari나 Chrome 브라우저로 열면 🎤 말하기 버튼을 쓸 수 있어요.)</span>");
}
box.addEventListener("change",e=>{if(e.target.id==="vt-on"){VT.on=e.target.checked;save();if(!VT.on)stop();paintBox();decorate();}});
box.addEventListener("click",e=>{const b=e.target.closest("[data-vm]");if(!b)return;VT.mode=b.dataset.vm;save();paintBox();});

const out=document.getElementById("rv3-out");
function decorate(){
  out.querySelectorAll(".rv-vc").forEach(vc=>{
    const ref=vc.querySelector(".rv-refx"),clr=vc.querySelector(".rv-clr");if(!ref||!clr)return;
    let mic=ref.querySelector(".vt-mic");
    const want=VT.on&&!srBroken;
    if(want&&!mic){mic=document.createElement("button");mic.type="button";mic.className="vt-mic";mic.dataset.mic=clr.dataset.clr;
      mic.textContent="🎤 말하기";mic.title="이 절을 외워서 말하기";ref.insertBefore(mic,clr);}
    else if(!want&&mic)mic.remove();
    if(want&&!vc.querySelector(".vt-live")){const ta=vc.querySelector("textarea");if(ta){const d=document.createElement("div");d.className="vt-live";d.id="vtl"+clr.dataset.clr;ta.after(d);}}
  });
}
new MutationObserver(()=>{if(cur&&!document.getElementById("rt"+cur.i))stop(true);decorate();try{paintBox();}catch(e){}}).observe(out,{childList:true});

/* ---------- 음성 인식 (한 번에 한 절) ---------- */
let cur=null;
const merge=(a,b)=>{b=String(b||"").trim();if(!b)return a;if(!a)return b;const na=nz(a),nb=nz(b);
  if(nb.startsWith(na))return b;if(na.endsWith(nb))return a;return a+JOIN()+b;};
function answerOf(i){try{return RV3.vs[i].text;}catch(e){return "";}}
function paintCur(inter){
  if(!cur)return;const ta=document.getElementById("rt"+cur.i);if(!ta)return;
  const said=merge(cur.acc,cur.sess);
  ta.value=[cur.base,fixNums(said,answerOf(cur.i))].filter(Boolean).join(JOIN());
  const lv=document.getElementById("vtl"+cur.i);if(lv)lv.textContent=inter?("… "+inter):(cur?"듣고 있어요 — 다 말했으면 ■ 멈춤":"");
}
function setBtn(i,on){const b=out.querySelector(`.vt-mic[data-mic="${i}"]`);if(b){b.classList.toggle("on",on);b.textContent=on?"■ 멈춤":"🎤 말하기";}}
function newRec(){
  const r=new SR();r.lang=SR_LANG[LG()]||"ko-KR";r.interimResults=true;r.continuous=true;r.maxAlternatives=1;
  r.onresult=e=>{if(!cur||cur.rec!==r)return;let fin="",inter="";
    for(let k=0;k<e.results.length;k++){const x=e.results[k];if(x.isFinal)fin=merge(fin,x[0].transcript);else inter+=x[0].transcript;}
    cur.sess=fin;cur.heard=true;paintCur(inter.trim());};
  r.onerror=e=>{if(!cur||cur.rec!==r)return;const er=e.error||"";
    if(er==="no-speech"||er==="aborted")return;
    cur.err=er;
    if(er==="not-allowed"||er==="service-not-allowed"){srBroken=true;say("이 기기에서는 앱 음성 인식을 쓸 수 없어요 — 키보드 🎤 받아쓰기를 쓰세요");paintBox();decorate();}
    else if(er==="network")say("음성 인식에는 인터넷 연결이 필요해요");
    else if(er==="audio-capture")say("마이크를 찾을 수 없어요");
    else say("음성 인식 오류: "+er);};
  r.onend=()=>{if(!cur||cur.rec!==r)return;
    cur.acc=merge(cur.acc,cur.sess);cur.sess="";
    // 말을 잠깐 멈춰도 계속 듣도록 다시 시작 (멈춤을 누르거나 오류가 나거나 2분이 지나면 끝)
    if(!cur.stopped&&!cur.err&&Date.now()-cur.t0<120000&&cur.restarts<25&&Date.now()-cur.ts>700){
      cur.restarts++;cur.ts=Date.now();try{cur.rec=newRec();cur.rec.start();return;}catch(e){}}
    finish();};
  return r;
}
function start(i){
  stop();
  const ta=document.getElementById("rt"+i);if(!ta||!SR)return;
  if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
  cur={i,base:ta.value.trim(),acc:"",sess:"",stopped:false,err:"",t0:Date.now(),ts:Date.now(),restarts:0,heard:false};
  ta.classList.remove("ok","ng");const rr=document.getElementById("rr"+i);if(rr)rr.innerHTML="";
  try{cur.rec=newRec();cur.rec.start();}catch(e){cur=null;srBroken=true;paintBox();decorate();say("음성 인식을 시작할 수 없어요 — 키보드 🎤 받아쓰기를 쓰세요");return;}
  setBtn(i,true);paintCur("");
}
function finish(){
  if(!cur)return;const c=cur;cur=null;setBtn(c.i,false);
  const lv=document.getElementById("vtl"+c.i);if(lv)lv.textContent="";
  const ta=document.getElementById("rt"+c.i);
  if(ta){const said=merge(c.acc,c.sess);ta.value=[c.base,fixNums(said,answerOf(c.i))].filter(Boolean).join(JOIN());
    ta.dispatchEvent(new Event("input",{bubbles:true}));}
  if(!c.heard&&!c.err)say("말소리를 듣지 못했어요. 🎤 말하기를 다시 눌러 주세요");
}
function stop(silent){
  if(!cur)return;cur.stopped=true;const r=cur.rec;
  try{r.stop();}catch(e){}
  // 일부 기기는 onend가 늦거나 오지 않음 → 잠시 뒤 마무리
  const c=cur;setTimeout(()=>{if(cur===c)finish();},1200);
  if(silent){finish();}
}
out.addEventListener("click",e=>{const b=e.target.closest(".vt-mic");if(!b)return;e.preventDefault();
  const i=+b.dataset.mic;if(cur&&cur.i===i)stop();else start(i);});
document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});
document.getElementById("tabs")?.addEventListener("click",()=>stop());

/* ---------- 채점: 고른 방식으로 ---------- */
let saved=null;
pane.addEventListener("click",e=>{
  if(!e.target.closest("#rv3-grade")||!VT.on)return;
  if(cur)stop(true);
  saved=window.rvEq;window.rvEq=VT.mode==="lenient"?lenientEq:strictEq;
},true);
pane.addEventListener("click",e=>{
  if(!e.target.closest("#rv3-grade")||!saved)return;
  window.rvEq=saved;saved=null;
  try{
    RV3.vs.forEach((v,i)=>{const ta=document.getElementById("rt"+i),rr=document.getElementById("rr"+i);if(!ta||!rr)return;
      const fixed=fixNums(ta.value,v.text);
      if(fixed!==ta.value)ta.value=fixed;
      if(VT.mode==="lenient"&&ta.classList.contains("ok")&&!origEq(fixed,v.text)){
        rr.innerHTML=`<div class="vt-snd">🔊 소리는 맞음 — 표기가 정답과 달라요</div>
          <div class="rv-sd"><div class="h">표기 비교 — <span class="wch">다름</span> · <span class="wmiss">[빠짐]</span> · <span class="wxtra">더 씀</span></div>
          <div class="b">${rvDiff(fixed,v.text)}</div></div><div class="rv-ans">정답: ${esc(v.text)}</div>`;}
    });
    const l=document.querySelector("#rv3-score .l");
    if(l&&!l.querySelector(".vt-badge"))l.insertAdjacentHTML("beforeend",` <span class="vt-badge">🎤 ${VT.mode==="lenient"?"관대":"엄격"} 채점</span>`);
  }catch(err){console.warn("voice-test",err);}
});
window.addEventListener("error",()=>{if(saved){window.rvEq=saved;saved=null;}});

/* ---------- 모양 ---------- */
const css=document.createElement("style");css.id="vt-css";
css.textContent=`
.vt-box{margin-top:.85rem;border:1px dashed #C9C9EF;background:#F7F7FE;border-radius:10px;padding:.55rem .75rem}
.vt-tg{font-weight:700;color:#3B3BA8}
.vt-body{margin-top:.5rem}
.vt-seg{display:inline-flex;border:1px solid #C9C9EF;border-radius:9px;overflow:hidden;background:#fff}
.vt-seg button{border:0;background:transparent;padding:.4rem 1.1rem;font-weight:700;font-size:.86rem;color:#5B5BD6;cursor:pointer}
.vt-seg button.on{background:#5B5BD6;color:#fff}
.vt-help{font-size:.8rem;color:var(--muted,#777);line-height:1.65;margin:.5rem 0 0}
.vt-warn{font-size:.8rem;line-height:1.6;margin:.5rem 0 0;background:#FFF6E5;border:1px solid #F0D9A8;color:#6E5A22;border-radius:8px;padding:.45rem .6rem}
.vt-mic{margin-left:auto;border:1px solid #C9C9EF;background:#fff;color:#5B5BD6;border-radius:8px;font-size:.78rem;font-weight:700;padding:.22rem .6rem;cursor:pointer;line-height:1.3}
.vt-mic+.rv-clr{margin-left:0}
.vt-mic.on{background:#E5484D;border-color:#E5484D;color:#fff;animation:vtPulse 1.3s ease-in-out infinite}
@keyframes vtPulse{0%,100%{box-shadow:0 0 0 0 rgba(229,72,77,.45)}50%{box-shadow:0 0 0 6px rgba(229,72,77,0)}}
.vt-live{font-size:.82rem;color:#8A8FB0;margin-top:.2rem;line-height:1.5}
.vt-live:empty{display:none}
.vt-snd{color:var(--green,#2F5D46);font-weight:800;font-size:.86rem;margin:.25rem 0}
.vt-badge{display:inline-block;margin-left:.35rem;font-size:.72rem;font-weight:800;color:#5B5BD6;background:#EEEEFD;border-radius:6px;padding:.05rem .45rem}
`;
document.head.appendChild(css);
paintBox();decorate();
})();
