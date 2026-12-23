/* =====================================================================
   Godday Bible — 성경 전체 읽기 길잡이 (bible-guide.js)
   ---------------------------------------------------------------------
   요한계시록을 뺀 65권을 읽을 때 문맥과 내용을 잡도록 돕습니다.
   (요한계시록은 study-tools.js 의 '학습 도우미'가 따로 맡습니다 — 서로 건드리지 않음)
   자료는 bible-guide-data.js 에 있습니다. 자료 탭의 '읽기 길잡이' 스위치로 켜고 끕니다.

   읽기 화면
     bk   책 개관 카드     — 책의 분류·요지·큰 단락, 지금 읽는 장이 어느 단락인지
     kw   이 장의 반복어   — 이 장에서 유난히 자주 나오는 낱말 (성경 전체와 비교해 계산)
     nm   인물·지명        — 이 장에 나오는 사람과 땅 이름, 처음 나온 곳·나오는 장
     ctx  앞뒤 장 잇기     — 앞 장 마지막 절과 다음 장 첫 절을 흐리게 보여 줌
     mk   흐름 표지        — 그러므로·그러나(논리), 그 후에(장면 전환), 가라사대(말의 시작), 보라(주목)
   🧭 성경 구조 탭 (tab)
     책 개관 · 단락 맞히기 · 단락 순서 · 성경 책 순서

   저장 키: ub_bg(스위치) · ub_bg_ui(화면 선택값)
   이 파일이 없거나 오류가 나도 기존 기능은 그대로 동작합니다.
   ===================================================================== */
(function(){
"use strict";
const D=window.BG_DATA;
if(!D||typeof $!=="function"){console.warn("읽기 길잡이: 자료(bible-guide-data.js)를 찾지 못했습니다");return;}
const REV="계";
const K_FEAT="ub_bg",K_UI="ub_bg_ui";
const FEATS=[
  {k:"bk", g:"읽기 화면", t:"책 개관 · 지금 위치", d:"장 맨 위에 ‘○○서 › 몇 번째 단락’을 표시, 누르면 책의 요지와 단락 전체", def:true},
  {k:"kw", g:"읽기 화면", t:"이 장의 반복어", d:"이 장에서 유난히 자주 나오는 낱말 (누르면 본문에 표시)", def:true},
  {k:"nm", g:"읽기 화면", t:"인물 · 지명", d:"이 장에 나오는 사람·땅 이름, 처음 나온 곳과 나오는 장", def:true},
  {k:"ctx",g:"읽기 화면", t:"앞뒤 장 잇기", d:"장 처음에 앞 장 마지막 절, 끝에 다음 장 첫 절을 흐리게", def:true},
  {k:"mk", g:"읽기 화면", t:"흐름 표지", d:"그러므로·그러나 / 그 후에 / 가라사대·가로되 / 보라 에 밑줄", def:true},
  {k:"tab",g:"탭", t:"🧭 성경 구조 탭", d:"66권 개관 · 단락 맞히기 · 단락 순서 · 성경 책 순서 퀴즈", def:true}
];
const loadJ=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v;}catch(e){return d;}};
const saveJ=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
const F=Object.assign({on:true},Object.fromEntries(FEATS.map(f=>[f.k,f.def])),loadJ(K_FEAT,{}));
const on=k=>!!(F.on&&F[k]);
const UI=Object.assign({open:false,view:"book",gb:"창",qScope:"all",qN:10},loadJ(K_UI,{}));
/* 분류 이름을 바꾼 뒤(2026-11): 예전에 고른 범위를 새 분류로 옮김 */
{const OLD={"율법서":"모세오경","대선지서":"선지서(예언서)","소선지서":"선지서(예언서)","복음서":"사복음서","바울서신":"서신서","일반서신":"서신서"};
  if(typeof UI.qScope==="string"&&UI.qScope.startsWith("c:")&&OLD[UI.qScope.slice(2)])UI.qScope="c:"+OLD[UI.qScope.slice(2)];}
const saveUI=()=>saveJ(K_UI,UI);
const h=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const CIRC="①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮";
const dash=s=>String(s).replace("-","–");
const unit=a=>a==="시"?"편":"장";
function rng(s){const m=String(s).split("-");const a=+m[0],b=m[1]?+m[1]:a;return [a,b];}
function bname(a){try{return (META[a]&&META[a].name)||a;}catch(e){return a;}}
function chapText(a,c){try{const ch=BIBLE&&BIBLE[a]&&BIBLE[a].chapters[c-1];return ch||null;}catch(e){return null;}}
function nChap(a){try{return BIBLE[a].chapters.length;}catch(e){return 0;}}
const CAT_OF={};(D.cats||[]).forEach(([n,l])=>l.forEach(a=>CAT_OF[a]=n));
const ALLB=(D.cats||[]).flatMap(x=>x[1]);
function secOf(a,c){const B=D.books[a];if(!B)return -1;return B.o.findIndex(x=>{const [s,e]=rng(x[0]);return c>=s&&c<=e;});}

/* =====================================================================
   본문 분석 (처음 한 번만 계산): 반복어 · 인물/지명
   ===================================================================== */
const PARTS=["에게서는","으로부터","에게서","에서는","으로는","으로서","으로써","에게는","에게도","께서는","께서도","이라도","이라","이요","이니","이며","이여","에게","께서","에서","으로","부터","까지","처럼","같이","보다","와","과","은","는","이","가","을","를","의","에","로","도","만","께"];
const STOP=new Set(("인하여 말미암아 인하여서 말라 위하여 하고 하라 하였다 하지 마치 그러나 그러므로 이는 가로되 이르되 저희 나 너 그 이 저 "+
  "이르기 말하기 하기 되기 것임 더러 일곱 하나 다섯 여섯 처음 열둘 누가 네게 내게 저에게 그에게 "+
  "가운데 자들 그것 이것 저것 너희 우리 그들 자기 모든 그대 당신 사람들 무리 여러 이같이 이러한 그러한 이와 그와 저와 나와 너와 "+
  "거기 여기 저기 이제 오늘 그날 무엇 아무 누구 자기의 이름 하나 둘째 셋째 첫째 이것들 그것들 자녀 다른 그녀 날에 위에 아래 속에 앞에 뒤에 그런 이런").split(" "));
const BADEND=/[하되시었았겠며면매함려]$/;
const NAMEPART=/^(?:(?:에게서|에게로|에게|께서|께|으로부터|으로|로부터|로|에서|에|와|과|이여|이라도|이라|이요|이니|이며|이나|이시니|이시라|이|가|은|는|을|를|의|도|만|아|야|여|라|요|까지|부터|처럼|같이|보다)){0,2}$/;
const FOLLOW=/^(자손|족속|사람|왕|땅|성|산|강|광야|바다|평지|지경|백성|족장|군대|지방|골짜기|성읍|여인|여자|방백|온|가운데|집|진)/;
const clean=t=>t.replace(/[.,;:?!'"()「」\[\]·]/g,"");
function levels(t){const out=[];let s=t,suf="";for(let k=0;k<2;k++){const p=PARTS.find(p=>s.length>p.length&&s.endsWith(p));if(!p)break;s=s.slice(0,-p.length);suf=p+suf;if(s.length>=2)out.push([s,suf]);}return out;}
const NTYPE={};(D.names.p||[]).forEach(n=>NTYPE[n]="p");(D.names.g||[]).forEach(n=>{if(!NTYPE[n])NTYPE[n]="g";});
const NBY2={};Object.keys(NTYPE).sort((a,b)=>b.length-a.length).forEach(n=>{(NBY2[n.slice(0,2)]=NBY2[n.slice(0,2)]||[]).push(n);});
const SKIP=D.nameSkip||{};
/* 낱말 하나(문장부호 뗀 것)가 어떤 이름인지 — 다음 낱말은 두 글자 이름 확인용 */
function nameOf(tk,next){
  const cand=(NBY2[tk.slice(0,2)]||[]).concat(NBY2[tk.slice(0,1)]||[]);if(!cand.length)return null;
  for(const n of cand){if(!tk.startsWith(n))continue;const r=tk.slice(n.length);
    if(n.length<=2&&!r){if(next&&FOLLOW.test(next))return n;continue;}
    if(NAMEPART.test(r))return n;}
  return null;
}
function skipped(n,ref){const s=SKIP[n];return !!(s&&s.some(x=>ref.startsWith(x)&&(x.endsWith(":")||ref===x)));}
let IDX=null,IDX_FOR=null,IDX_BUSY=false;
function buildIndex(){
  const t0=Date.now();
  const stemP=new Map(),FREQ=new Map(),chs=[];
  for(const a of Object.keys(BIBLE)){const bk=BIBLE[a];if(!bk||!bk.chapters)continue;
    bk.chapters.forEach((vs,ci)=>{if(!vs||!vs.length)return;const toks=[];
      vs.forEach(t=>{if(t)t.split(/\s+/).forEach(x=>{x=clean(x);if(x)toks.push(x);});});
      chs.push({a,c:ci+1,toks});
      toks.forEach(t=>{FREQ.set(t,(FREQ.get(t)||0)+1);levels(t).forEach(([st,suf])=>{let m=stemP.get(st);if(!m)stemP.set(st,m=new Set());m.add(suf);FREQ.set(st,(FREQ.get(st)||0)+1);});});});}
  const NOUN=new Set();
  stemP.forEach((m,s)=>{if(m.size>=2&&!BADEND.test(s)&&!STOP.has(s)&&!PARTS.some(p=>s.length-p.length===1&&s.endsWith(p))&&!levels(s).some(x=>STOP.has(x[0]))&&!/(였다|았다|었다|하다)$/.test(s))NOUN.add(s);});
  const stemOf=t=>{const c=[t,...levels(t).map(x=>x[0])].filter(x=>NOUN.has(x));if(!c.length)return null;
    let best=c[0];for(let i=1;i<c.length;i++)if((FREQ.get(c[i])||0)>=1.5*(FREQ.get(best)||0))best=c[i];return best;};
  const df=new Map(),tf=[];
  chs.forEach(ch=>{const m=new Map();ch.toks.forEach(t=>{const s=stemOf(t);if(s)m.set(s,(m.get(s)||0)+1);});m.forEach((_,s)=>df.set(s,(df.get(s)||0)+1));tf.push(m);});
  const N=chs.length,CH=new Map(),NREF=new Map();
  chs.forEach((ch,i)=>{
    const nv=(BIBLE[ch.a].chapters[ch.c-1]||[]).filter(Boolean).length,min=nv<12?2:3;
    const kw=[...tf[i]].filter(([s,n])=>n>=min&&!NTYPE[s]).map(([s,n])=>[s,n,n*Math.log(N/df.get(s))]).sort((x,y)=>y[2]-x[2]).slice(0,6).map(x=>[x[0],x[1]]);
    CH.set(ch.a+"|"+ch.c,{kw,nm:new Map()});
  });
  // 이름은 절 단위로 (처음 나온 곳·나오는 장)
  for(const a of Object.keys(BIBLE)){const bk=BIBLE[a];if(!bk||!bk.chapters)continue;
    bk.chapters.forEach((vs,ci)=>{const c=ci+1,rec=CH.get(a+"|"+c);if(!rec)return;
      vs.forEach((t,vi)=>{if(!t)return;const v=vi+1,ref=`${a}${c}:${v}`,tk=t.split(/\s+/).map(clean);
        tk.forEach((x,k)=>{const n=nameOf(x,tk[k+1]);if(!n||skipped(n,ref))return;
          rec.nm.set(n,(rec.nm.get(n)||0)+1);let r=NREF.get(n);if(!r)NREF.set(n,r=[]);
          const last=r[r.length-1];if(!last||last[0]!==a||last[1]!==c||last[2]!==v)r.push([a,c,v]);});});});}
  IDX={CH,NREF,stemOf,NOUN,ms:Date.now()-t0};IDX_FOR=BIBLE;
  return IDX;
}
function getIndex(cb){
  if(IDX&&IDX_FOR===BIBLE)return IDX;
  if(!cb)return null;
  if(!IDX_BUSY){IDX_BUSY=true;setTimeout(()=>{try{buildIndex();}catch(e){console.warn("읽기 길잡이 분석 오류",e);}IDX_BUSY=false;cb();},30);}
  return null;
}

/* =====================================================================
   읽기 화면
   ===================================================================== */
function wrapRange(el,s,e,cls,attrs){
  const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),nodes=[];let pos=0,n;
  while((n=w.nextNode())){nodes.push({n,s:pos,e:pos+n.nodeValue.length});pos+=n.nodeValue.length;}
  for(let k=nodes.length-1;k>=0;k--){const nd=nodes[k],a=Math.max(s,nd.s),b=Math.min(e,nd.e);if(a>=b)continue;
    const mid=nd.n.splitText(a-nd.s);mid.splitText(b-a);
    const sp=document.createElement("span");sp.className=cls;if(attrs)for(const x in attrs)sp.dataset[x]=attrs[x];
    mid.parentNode.insertBefore(sp,mid);sp.appendChild(mid);}
}
function unwrap(el){el.querySelectorAll("span.bg-m,span.bg-h").forEach(sp=>sp.replaceWith(...sp.childNodes));}
/* 낱말 경계에서만 찾기 */
function findWord(t,w){const out=[];let i=0;
  while((i=t.indexOf(w,i))>=0){const e=i+w.length;
    if((i===0||/\s/.test(t[i-1]))&&(e===t.length||/[\s,.;:?!]/.test(t[e])))out.push([i,e]);i=e;}
  return out;}
const MK=Object.entries(D.marks||{}).map(([k,x])=>({k,t:x.t,w:[...x.w].sort((a,b)=>b.length-a.length)}));
const MKALL=MK.flatMap(m=>m.w.map(w=>[w,m.k])).sort((a,b)=>b[0].length-a[0].length);
let HL=null;   // {a,c,kind:"kw"|"nm",term}
function tokensWithPos(t){const out=[];const re=/\S+/g;let m;while((m=re.exec(t)))out.push({s:m.index,raw:m[0],w:clean(m[0])});return out;}
function cardHTML(a,c,X){
  const B=D.books[a];if(!B)return "";
  const si=secOf(a,c),sec=B.o[si];
  let body=`<div class="bg-sum">${h(B.s)}</div>
    <ol class="bg-out">${B.o.map((x,i)=>`<li class="${i===si?"cur":""}" data-gc="${rng(x[0])[0]}"><span class="bg-no">${CIRC[i]||i+1}</span><span class="bg-rg">${dash(x[0])}${unit(a)}</span><span>${h(x[1])}</span>${i===si?`<b class="bg-here">◀ ${c}${unit(a)}</b>`:""}</li>`).join("")}</ol>`;
  const rec=X&&X.CH.get(a+"|"+c);
  if(on("kw")){body+=`<div class="bg-subh">이 장의 반복어 <small>누르면 본문에 표시</small></div>`;
    body+=X?(rec&&rec.kw.length?`<div class="bg-chips">${rec.kw.map(([s,n])=>`<button type="button" class="bg-chip kw${HL&&HL.kind==="kw"&&HL.term===s?" on":""}" data-hk="kw" data-term="${h(s)}">${h(s)}<i>${n}</i></button>`).join("")}</div>`:`<div class="bg-none">두드러지게 반복되는 낱말이 없습니다</div>`)
      :`<div class="bg-none">본문을 살펴보는 중…</div>`;}
  if(on("nm")){body+=`<div class="bg-subh">인물 · 지명 <small>누르면 본문 표시와 처음 나온 곳</small></div>`;
    if(X){const nm=rec?[...rec.nm].sort((x,y)=>y[1]-x[1]).slice(0,14):[];
      body+=nm.length?`<div class="bg-chips">${nm.map(([n,k])=>`<button type="button" class="bg-chip ${NTYPE[n]==="g"?"g":"p"}${HL&&HL.kind==="nm"&&HL.term===n?" on":""}" data-hk="nm" data-term="${h(n)}">${h(n)}<i>${k}</i></button>`).join("")}</div>`:`<div class="bg-none">목록에 있는 이름이 나오지 않습니다</div>`;
      body+=`<div class="bg-ninfo" id="bg-ninfo">${HL&&HL.kind==="nm"?nameInfo(HL.term,a,c):""}</div>`;}
    else body+=`<div class="bg-none">본문을 살펴보는 중…</div>`;}
  if(on("mk"))body+=`<div class="bg-legend">${MK.map(m=>`<span class="bg-m bg-m-${m.k}">${h(m.t)}</span>`).join("")}</div>`;
  body+=`<div class="bg-foot">${on("tab")?`<button type="button" class="btn ghost sm" data-bg="tab">🧭 성경 구조</button>`:""}<button type="button" class="btn ghost sm" data-bg="set">⚙︎ 길잡이 설정</button></div>`;
  return `<details class="bg-card"${UI.open?" open":""}><summary><span class="bg-bk">📚 ${h(bname(a))}</span><span class="bg-cat">${h(CAT_OF[a]||"")}</span>
    ${sec?`<span class="bg-loc">${CIRC[si]||si+1} ${h(sec[1])} <small>(${dash(sec[0])}${unit(a)})</small></span>`:""}<span class="bg-tg"></span></summary>${body}</details>`;
}
function nameInfo(n,a,c){
  const X=getIndex();if(!X)return "";
  const r=X.NREF.get(n)||[];if(!r.length)return "";
  const inBook=r.filter(x=>x[0]===a),chs=[...new Set(inBook.map(x=>x[1]))];
  const first=r[0],fb=inBook[0];
  const go=(x,lab)=>`<button type="button" class="bg-lnk" data-go="${x[0]}|${x[1]}|${x[2]}">${lab||`${h(bname(x[0]))} ${x[1]}:${x[2]}`}</button>`;
  return `<b>${h(n)}</b> <span class="muted">${NTYPE[n]==="g"?"지명·나라·민족":"인물"}</span><br>
    성경 전체 <b>${r.length}</b>절 · 처음 ${go(first)}${fb&&(fb[0]!==first[0]||fb[1]!==first[1]||fb[2]!==first[2])?` · 이 책 처음 ${go(fb)}`:""}<br>
    이 책에서 ${chs.length}개 ${unit(a)}: ${chs.slice(0,30).map(x=>`<button type="button" class="bg-lnk${x===c?" cur":""}" data-go="${a}|${x}|">${x}</button>`).join(" ")}${chs.length>30?" …":""}`;
}
let bgBusy=false;
function bgReadApply(){
  if(bgBusy)return;bgBusy=true;
  try{
    const out=$("#r-out");if(!out)return;
    const v0=out.querySelector(".verse");const a=v0?v0.dataset.a:null,c=v0?+v0.dataset.c:0;
    const act=!!(v0&&a!==REV&&F.on);
    if(HL&&(!act||HL.a!==a||HL.c!==c))HL=null;
    // 개관 카드
    let top=out.querySelector(".bg-top");
    const wantCard=act&&(on("bk")||on("kw")||on("nm"));
    if(!wantCard){if(top)top.remove();}
    else{
      const X=(on("kw")||on("nm"))&&UI.open?getIndex(()=>{const t=out.querySelector(".bg-top");if(t)t.dataset.k="";bgReadApply();}):null;
      const key=[a,c,!!X,F.bk,F.kw,F.nm,F.mk,F.tab,HL?HL.kind+HL.term:"",UI.open].join("|");
      if(!top||top.dataset.k!==key){
        const html=on("bk")?cardHTML(a,c,X):cardHTML(a,c,X).replace(/<ol class="bg-out">[\s\S]*?<\/ol>/,"").replace(/<div class="bg-sum">[\s\S]*?<\/div>/,"");
        if(!top){top=document.createElement("div");top.className="bg-top";const h2=out.querySelector("h2");if(h2)h2.after(top);else out.prepend(top);}
        top.dataset.k=key;top.innerHTML=html;
      }
    }
    // 앞뒤 장 잇기
    out.querySelectorAll(".bg-ctx").forEach(x=>{if(!act||!on("ctx"))x.remove();});
    if(act&&on("ctx")){
      const vs=out.querySelectorAll(".verse"),first=vs[0],last=vs[vs.length-1];
      const pc=chapText(a,c-1),nc=chapText(a,c+1);
      if(first&&!out.querySelector(".bg-ctx.prev")){const d=document.createElement("div");d.className="bg-ctx prev";
        if(pc&&pc.length){const lv=pc.length;d.dataset.go=`${a}|${c-1}|${lv}`;d.innerHTML=`<span class="bg-cl">↑ 앞 ${unit(a)} 끝 ${c-1}:${lv}</span>${h(pc[lv-1]||"")}`;}
        else d.innerHTML=`<span class="bg-cl">📖 ${h(bname(a))}의 시작</span>${h(D.books[a]?D.books[a].s:"")}`;
        first.before(d);}
      if(last&&nc&&nc.length&&!out.querySelector(".bg-ctx.next")){const d=document.createElement("div");d.className="bg-ctx next";d.dataset.go=`${a}|${c+1}|1`;
        d.innerHTML=`<span class="bg-cl">↓ 다음 ${unit(a)} ${c+1}:1</span>${h(nc[0]||"")}`;last.after(d);}
    }
    // 본문 표시: 흐름 표지 · 반복어/이름 강조
    const X=getIndex();
    out.querySelectorAll(".verse .txt").forEach(el=>{
      if(el.querySelector("span.bg-m,span.bg-h")){unwrap(el);el.normalize();}
      if(!act)return;const t=el.textContent;
      if(on("mk")){const cov=[];   // 긴 표지를 먼저, 겹치는 짧은 표지는 건너뜀
        MKALL.forEach(([w,k])=>findWord(t,w).forEach(([s,e])=>{if(cov.some(([x,y])=>s<y&&e>x))return;cov.push([s,e]);wrapRange(el,s,e,"bg-m bg-m-"+k);}));}
      if(HL&&X){const ve=el.closest(".verse"),ref=`${a}${c}:${ve?ve.dataset.v:""}`;const tk=tokensWithPos(t);
        tk.forEach((x,k)=>{
          if(HL.kind==="kw"){const s=X.stemOf(x.w);if(s===HL.term)wrapRange(el,x.s,x.s+Math.min(s.length,x.raw.length),"bg-h");}
          else{const n=nameOf(x.w,tk[k+1]&&tk[k+1].w);if(n===HL.term&&!skipped(n,ref))wrapRange(el,x.s,x.s+n.length,"bg-h nm");}});}
    });
  }catch(e){console.warn("읽기 길잡이(읽기)",e);}
  finally{bgBusy=false;}
}
function hookRead(){
  const out=$("#r-out");if(!out)return;
  new MutationObserver(()=>bgReadApply()).observe(out,{childList:true});
  const d=$("#r-dict");if(d)d.addEventListener("click",()=>setTimeout(bgReadApply,0));
  out.addEventListener("toggle",e=>{if(e.target.classList&&e.target.classList.contains("bg-card")){const was=UI.open;UI.open=e.target.open;saveUI();
    const t=out.querySelector(".bg-top");if(t)t.dataset.k=t.dataset.k.replace(/\|(true|false)$/,"|"+UI.open);
    if(UI.open&&!was&&!getIndex())bgReadApply();}},true);   // 처음 펼칠 때 본문 분석을 시작
  out.addEventListener("click",e=>{
    const hk=e.target.closest("[data-hk]");
    if(hk){const v0=out.querySelector(".verse");const term=hk.dataset.term,kind=hk.dataset.hk;
      HL=(HL&&HL.term===term&&HL.kind===kind)?null:{a:v0.dataset.a,c:+v0.dataset.c,kind,term};
      bgReadApply();
      if(HL){const m=out.querySelector(".verse span.bg-h");if(m){const head=$("header.app")?$("header.app").offsetHeight:0;
        window.scrollTo({top:Math.max(0,m.getBoundingClientRect().top+scrollY-head-120),behavior:"smooth"});}}
      return;}
    const g=e.target.closest("[data-go]");
    if(g){const [a,c,v]=g.dataset.go.split("|");if(typeof readGoto==="function")readGoto(a,+c,v?+v:undefined);return;}
    const gc=e.target.closest(".bg-out [data-gc]");
    if(gc){const v0=out.querySelector(".verse");if(typeof readGoto==="function")readGoto(v0.dataset.a,+gc.dataset.gc);return;}
    const b=e.target.closest("[data-bg]");
    if(b){if(b.dataset.bg==="tab"){const v0=out.querySelector(".verse");if(v0)UI.gb=v0.dataset.a;UI.view="book";saveUI();openTab();}else goSettings();}
  });
  bgReadApply();
}

/* =====================================================================
   자료 탭: 스위치
   ===================================================================== */
function settingsHTML(){
  let g="",rows="";
  FEATS.forEach(f=>{if(f.g!==g){g=f.g;rows+=`<div class="st-sg">${h(g)}</div>`;}
    rows+=`<label class="st-sw${F.on?"":" off"}"><input type="checkbox" data-bf="${f.k}"${F[f.k]?" checked":""}${F.on?"":" disabled"}><i></i><span><b>${h(f.t)}</b><small>${h(f.d)}</small></span></label>`;});
  return `<h2><span class="dot"></span>읽기 길잡이 — 성경 65권</h2>
    <p class="muted" style="margin:0 0 .7rem;line-height:1.7;font-size:.86rem">요한계시록을 뺀 65권을 읽을 때 <b>지금 어디쯤인지, 이 장에 무엇이 반복되고 누가 나오는지, 앞뒤가 어떻게 이어지는지</b> 보여 줍니다. 요한계시록은 위 ‘학습 도우미’가 따로 맡습니다.</p>
    <label class="st-sw st-master"><input type="checkbox" data-bf="on"${F.on?" checked":""}><i></i><span><b>읽기 길잡이 전체</b><small>끄면 65권 읽기 화면이 예전과 똑같아집니다</small></span></label>
    ${rows}
    <p class="muted" style="font-size:.74rem;margin:.7rem 0 0;line-height:1.6">책의 단락은 장 단위로 나눈 일반적인 구분의 <b>초안</b>입니다. 반복어와 인물·지명은 본문을 세어서 자동으로 뽑으므로 가끔 어색한 낱말이 섞일 수 있습니다. · 자료 ${h(D.ver||"")}</p>`;
}
function mountSettings(){
  const sy=$("#sy-card");const host=sy?sy.parentNode:$("#v-data");if(!host)return;
  let card=$("#bg-set");
  if(!card){card=document.createElement("div");card.className="card";card.id="bg-set";
    if(sy)host.insertBefore(card,sy);else host.appendChild(card);
    card.addEventListener("change",e=>{const i=e.target.closest("input[data-bf]");if(!i)return;
      F[i.dataset.bf]=i.checked;saveJ(K_FEAT,F);card.innerHTML=settingsHTML();applyAll();
      if(typeof toast==="function"){const f=FEATS.find(x=>x.k===i.dataset.bf);toast(`${f?f.t:"읽기 길잡이"} ${i.checked?"켬":"끔"}`);}});}
  card.innerHTML=settingsHTML();
}
function goSettings(){
  const b=$('#tabs button[data-v="data"]');if(b)b.click();
  setTimeout(()=>{const c=$("#bg-set");if(c){c.scrollIntoView({behavior:"smooth",block:"start"});c.classList.add("st-flash");setTimeout(()=>c.classList.remove("st-flash"),1600);}},60);
}

/* =====================================================================
   🧭 성경 구조 탭
   ===================================================================== */
const VIEWS=[["book","책 개관"],["where","단락 맞히기"],["sec","단락 순서"],["order","성경 책 순서"]];
let QZ=null;
function mountTab(){
  const nav=$("#tabs"),main=$("main");if(!nav||!main)return;
  let btn=nav.querySelector('button[data-v="guide"]'),sec=$("#v-guide");
  if(!on("tab")){
    if(btn){if(btn.classList.contains("on")){const r=nav.querySelector('button[data-v="read"]');if(r)r.click();}btn.remove();}
    if(sec)sec.remove();return;
  }
  if(!btn){btn=document.createElement("button");btn.dataset.v="guide";btn.innerHTML=`<span class="ic">🧭</span>성경 구조`;
    const after=nav.querySelector('button[data-v="exam"]')||nav.querySelector('button[data-v="rev"]')||nav.querySelector('button[data-v="keyv"]')||nav.querySelector('button[data-v="read"]');
    if(after)after.after(btn);else nav.appendChild(btn);
    btn.addEventListener("click",()=>setTimeout(renderTab,0));}
  if(!sec){sec=document.createElement("section");sec.className="view";sec.id="v-guide";
    sec.innerHTML=`<div class="st-seg" id="bg-seg">${VIEWS.map(([k,t])=>`<button type="button" data-gv="${k}">${t}</button>`).join("")}</div><div id="bg-body"></div>`;
    main.appendChild(sec);sec.addEventListener("click",tabClick);sec.addEventListener("change",tabChange);}
}
function openTab(){if(!on("tab"))return goSettings();const b=$('#tabs button[data-v="guide"]');if(b)b.click();}
function renderTab(){
  const body=$("#bg-body");if(!body)return;
  $$("#bg-seg button").forEach(b=>b.classList.toggle("on",b.dataset.gv===UI.view));
  if(QZ&&QZ.kind===UI.view){renderQuiz();return;}
  body.innerHTML=UI.view==="book"?bookHTML():setupHTML(UI.view);
  if(UI.view==="book"&&!getIndex(()=>{if(UI.view==="book"&&$("#v-guide.on"))renderTab();})){}
}
function bookHTML(){
  const a=D.books[UI.gb]?UI.gb:"창",B=D.books[a];
  const cats=(D.cats||[]).map(([n,l])=>`<div class="bg-cath">${h(n)} <small>${l.length}권</small></div><div class="bg-bks">${l.map(x=>`<button type="button" class="bg-bkb${x===a?" on":""}" data-gb="${x}">${h(bname(x))}</button>`).join("")}</div>`).join("");
  const X=getIndex();
  let top="";
  if(X){const cnt=new Map();X.NREF.forEach((r,n)=>{const k=r.filter(x=>x[0]===a).length;if(k)cnt.set(n,k);});
    const tp=[...cnt].sort((x,y)=>y[1]-x[1]).slice(0,12);
    top=tp.length?`<div class="bg-subh">이 책에 많이 나오는 이름</div><div class="bg-chips">${tp.map(([n,k])=>{const f=X.NREF.get(n).find(x=>x[0]===a);
      return `<button type="button" class="bg-chip ${NTYPE[n]==="g"?"g":"p"}" data-go="${f[0]}|${f[1]}|${f[2]}" title="이 책에서 처음 나온 곳으로">${h(n)}<i>${k}</i></button>`;}).join("")}</div><p class="bg-hint">이름을 누르면 이 책에서 처음 나온 절로 갑니다.</p>`:"";}
  else top=`<div class="bg-none">이름을 세는 중…</div>`;
  return `<div class="card"><h2><span class="dot"></span>66권 한눈에</h2>${cats}</div>
    <div class="card"><h2 style="margin-bottom:.2rem"><span class="dot"></span>${h(bname(a))} <span class="muted" style="font-size:.8rem;font-weight:600">· ${h(CAT_OF[a]||"")} · ${nChap(a)||(META[a]&&META[a].chapters)||""}장</span></h2>
      <div class="bg-sum">${h(B.s)}</div>
      <ol class="bg-out big">${B.o.map((x,i)=>`<li data-go="${a}|${rng(x[0])[0]}|"><span class="bg-no">${CIRC[i]||i+1}</span><span class="bg-rg">${dash(x[0])}${unit(a)}</span><span>${h(x[1])}</span></li>`).join("")}</ol>
      ${top}
      <div class="row" style="margin-top:.6rem"><button type="button" class="btn sm" data-go="${a}|1|">📖 ${h(bname(a))} 1장부터 읽기</button></div></div>`;
}
const SCOPES=[["all","66권 전체"],["ot","구약"],["nt","신약"],...(D.cats||[]).map(([n])=>["c:"+n,n])];
function scopeBooks(){const s=UI.qScope;
  if(s==="ot")return ALLB.slice(0,39);if(s==="nt")return ALLB.slice(39);
  if(s.startsWith("c:")){const c=(D.cats||[]).find(x=>x[0]===s.slice(2));return c?c[1]:ALLB;}
  return ALLB;}
const QI={where:{t:"단락 맞히기",d:"‘○○ 몇 장’이 그 책의 어느 단락에 들어가는지 고릅니다. 장의 첫 절을 힌트로 볼 수 있습니다."},
  sec:{t:"단락 순서",d:"한 책의 큰 단락을 섞어 놓으면 차례대로 누릅니다."},
  order:{t:"성경 책 순서",d:"분류 하나(예: 선지서)의 책들을 성경 순서대로 누릅니다."}};
function setupHTML(kind){
  const I=QI[kind];
  const scopes=kind==="order"?SCOPES.filter(([k])=>k.startsWith("c:")&&((D.cats.find(x=>"c:"+x[0]===k)||[,[]])[1].length>2)).concat([["ot","구약 39권 (분류 순서)"],["nt","신약 27권 (분류 순서)"]]):SCOPES;
  if(!scopes.some(([k])=>k===UI.qScope))UI.qScope=scopes[0][0];
  const showN=kind!=="order";
  return `<div class="card"><h2><span class="dot"></span>${I.t}</h2><p class="muted" style="margin:0 0 .7rem;font-size:.84rem;line-height:1.6">${I.d}</p>
    <label class="fld">범위</label><div class="bg-bks">${scopes.map(([k,t])=>`<button type="button" class="bg-bkb${UI.qScope===k?" on":""}" data-qsc="${h(k)}">${h(t)}</button>`).join("")}</div>
    ${showN?`<div class="sel" style="max-width:200px;margin-top:.6rem"><label class="fld">문항 수</label><select id="bg-qn">${[5,10,20].map(x=>`<option value="${x}"${UI.qN===x?" selected":""}>${x}문항</option>`).join("")}</select></div>`:""}
    <button type="button" class="btn" data-q="start" style="width:100%;margin-top:.8rem">시작하기</button></div>`;
}
function startQuiz(kind,list){
  if(!list){
    const bks=scopeBooks();list=[];
    if(kind==="where"){const pool=bks.filter(a=>D.books[a]&&D.books[a].o.length>=3);
      for(let i=0;i<UI.qN*3&&list.length<UI.qN&&pool.length;i++){const a=pool[Math.floor(Math.random()*pool.length)],n=nChap(a)||rng(D.books[a].o[D.books[a].o.length-1][0])[1];
        const c=1+Math.floor(Math.random()*n);if(list.some(x=>x.a===a&&x.c===c))continue;
        const right=secOf(a,c),all=D.books[a].o.map((_,k)=>k),others=shuffle(all.filter(k=>k!==right)).slice(0,3);
        list.push({a,c,opts:shuffle([right,...others]),right});}}
    else if(kind==="sec"){const pool=shuffle(bks.filter(a=>D.books[a]&&D.books[a].o.length>=3)).slice(0,UI.qN);
      list=pool.map(a=>({a,sh:shuffle(D.books[a].o.map((_,k)=>k))}));}
    else{let groups;
      if(UI.qScope==="ot"||UI.qScope==="nt"){const part=UI.qScope==="ot"?ALLB.slice(0,39):ALLB.slice(39);
        groups=D.cats.filter(([,l])=>l.some(x=>part.includes(x))&&l.length>1).map(([n,l])=>({n,l}));}
      else{const c=D.cats.find(x=>"c:"+x[0]===UI.qScope);groups=c?[{n:c[0],l:c[1]}]:[];}
      list=groups.map(g=>({n:g.n,items:g.l,sh:shuffle(g.l.map((_,k)=>k))}));}
  }
  if(!list.length){toast("이 범위로는 문제를 만들 수 없습니다");return;}
  QZ={kind,list,i:0,res:[],pick:[],ans:null,hint:false};renderQuiz();window.scrollTo({top:0});
}
function orderUI(items,sh,pick,locked){
  const left=sh.filter(k=>!pick.includes(k));
  return `<div class="st-ans big">${pick.length?pick.map((k,n)=>`<button type="button" class="st-chip on" data-pk="${k}"${locked?" disabled":""}><i>${n+1}</i>${h(items[k])}</button>`).join(""):`<span class="st-ph">아래에서 순서대로 누르세요</span>`}</div>
    <div class="st-pool big">${left.map(k=>`<button type="button" class="st-chip" data-ok="${k}"${locked?" disabled":""}>${h(items[k])}</button>`).join("")}</div>`;
}
function renderQuiz(){
  const body=$("#bg-body");if(!body||!QZ)return;const n=QZ.list.length,q=QZ.list[QZ.i];
  if(QZ.done){const ok=QZ.res.filter(Boolean).length;
    body.innerHTML=`<div class="card"><h2><span class="dot"></span>${QI[QZ.kind].t} 결과</h2>
      <div class="ex-total"><div class="ex-big" style="color:${typeof rvPctColor==="function"?rvPctColor(Math.round(ok/n*100)):"inherit"}">${ok}<small>/${n}</small></div><div class="muted">${ok===n?"🎉 모두 맞혔습니다":`틀린 문제 ${n-ok}개`}</div></div>
      <div class="row" style="margin-top:.8rem;gap:.4rem">${ok<n?`<button type="button" class="btn gold" data-q="retry">틀린 ${n-ok}문제 다시</button>`:""}
        <button type="button" class="btn" data-q="start">새로 풀기</button><button type="button" class="btn ghost" data-q="quit" style="margin-left:auto">설정</button></div></div>`;return;}
  let mid="";const A=QZ.ans;
  if(QZ.kind==="where"){const B=D.books[q.a],t=chapText(q.a,q.c);
    mid=`<div class="rv-ref">${h(CAT_OF[q.a]||"")}</div><div class="bg-qbig">${h(bname(q.a))} <b>${q.c}장</b>은 어느 단락?</div>
      ${QZ.hint&&t?`<div class="bg-qhint">${q.c}:1 ${h(t[0]||"")}</div>`:(!A?`<button type="button" class="btn ghost sm" data-q="hint">💡 첫 절 보기</button>`:"")}
      <div class="st-opts">${q.opts.map((k,i)=>`<button type="button" class="st-opt${A?(k===q.right?" right":k===QZ.sel?" wrong":""):""}" data-op="${k}"${A?" disabled":""}><i>${CIRC[i]}</i>${h(B.o[k][1])}${A?` <small class="muted">(${dash(B.o[k][0])}장)</small>`:""}</button>`).join("")}</div>`;}
  else if(QZ.kind==="sec"){const B=D.books[q.a];
    mid=`<div class="rv-ref">${h(CAT_OF[q.a]||"")}</div><div class="bg-qbig"><b>${h(bname(q.a))}</b>의 단락을 차례대로</div>${orderUI(B.o.map(x=>x[1]),q.sh,QZ.pick,!!A)}`;}
  else{mid=`<div class="bg-qbig"><b>${h(q.n)}</b>를 성경 순서대로</div>${orderUI(q.items.map(bname),q.sh,QZ.pick,!!A)}`;}
  const fb=A?`<div class="st-fb ${A.good?"ok":"ng"}">${A.html}</div><div class="row" style="margin-top:.6rem;gap:.4rem">${QZ.kind!=="order"?`<button type="button" class="btn ghost sm" data-q="read">📖 본문 보기</button>`:""}<button type="button" class="btn" data-q="next" style="margin-left:auto">${QZ.i+1<n?"다음 ›":"결과 보기"}</button></div>`
    :(QZ.kind==="where"?"":`<div class="row" style="margin-top:.6rem;gap:.4rem"><button type="button" class="btn ghost sm" data-q="undo">↺ 다시 고르기</button><button type="button" class="btn" data-q="check" style="margin-left:auto">확인</button></div>`);
  body.innerHTML=`<div class="card st-qcard"><div class="progress"><i style="width:${Math.round(QZ.i/n*100)}%"></i></div>
    <div class="row" style="align-items:center;margin:.2rem 0 .5rem"><span class="pill">${QZ.i+1} / ${n}</span><span class="muted" style="font-size:.78rem;margin-left:.4rem">${QI[QZ.kind].t}</span>
    <button type="button" class="btn ghost sm" data-q="quit" style="margin-left:auto">그만</button></div>${mid}${fb}</div>`;
}
function check(choice){
  const q=QZ.list[QZ.i];let good,html;
  if(QZ.kind==="where"){QZ.sel=choice;good=choice===q.right;const B=D.books[q.a];
    html=`${good?"✅ 정답":"❌ 오답"} · ${h(bname(q.a))} ${q.c}장 → ${CIRC[q.right]||""} ${h(B.o[q.right][1])} (${dash(B.o[q.right][0])}장)`;}
  else{const items=QZ.kind==="sec"?D.books[q.a].o.map(x=>`${x[1]} (${dash(x[0])}장)`):q.items.map(bname);
    if(QZ.pick.length<items.length){toast("항목을 모두 눌러 주세요");return;}
    good=QZ.pick.every((k,i)=>k===i);html=`${good?"✅ 정답":"❌ 오답"}<ol class="st-fbo">${items.map(x=>`<li>${h(x)}</li>`).join("")}</ol>`;}
  QZ.ans={good,html};QZ.res[QZ.i]=good;renderQuiz();
}
function tabClick(e){
  const gv=e.target.closest("[data-gv]");if(gv){QZ=null;UI.view=gv.dataset.gv;saveUI();renderTab();return;}
  const gb=e.target.closest("[data-gb]");if(gb){UI.gb=gb.dataset.gb;saveUI();renderTab();const c=$("#bg-body .card:nth-child(2)");if(c)c.scrollIntoView({behavior:"smooth",block:"start"});return;}
  const go=e.target.closest("[data-go]");if(go){const [a,c,v]=go.dataset.go.split("|");const r=$('#tabs button[data-v="read"]');if(r)r.click();if(typeof readGoto==="function")readGoto(a,+c,v?+v:undefined);return;}
  const sc=e.target.closest("[data-qsc]");if(sc){UI.qScope=sc.dataset.qsc;saveUI();renderTab();return;}
  const op=e.target.closest("[data-op]");if(op&&QZ&&!QZ.ans){check(+op.dataset.op);return;}
  const ok=e.target.closest("[data-ok]");if(ok&&QZ&&!QZ.ans){QZ.pick.push(+ok.dataset.ok);renderQuiz();return;}
  const pk=e.target.closest("[data-pk]");if(pk&&QZ&&!QZ.ans){const k=+pk.dataset.pk;QZ.pick=QZ.pick.slice(0,QZ.pick.indexOf(k));renderQuiz();return;}
  const b=e.target.closest("[data-q]");if(!b)return;const a=b.dataset.q;
  if(a==="start")startQuiz(UI.view);
  else if(a==="quit"){QZ=null;renderTab();}
  else if(a==="hint"){QZ.hint=true;renderQuiz();}
  else if(a==="check")check();
  else if(a==="undo"){QZ.pick=[];renderQuiz();}
  else if(a==="next"){QZ.ans=null;QZ.pick=[];QZ.sel=null;QZ.hint=false;if(QZ.i+1<QZ.list.length){QZ.i++;renderQuiz();}else{QZ.done=true;renderQuiz();}window.scrollTo({top:0});}
  else if(a==="retry"){const kind=QZ.kind,l=QZ.list.filter((x,i)=>!QZ.res[i]).map(x=>Object.assign({},x,x.sh?{sh:shuffle(x.sh)}:{},x.opts?{opts:shuffle(x.opts)}:{}));startQuiz(kind,l);}
  else if(a==="read"){const q=QZ.list[QZ.i];const r=$('#tabs button[data-v="read"]');if(r)r.click();if(typeof readGoto==="function")readGoto(q.a,q.c||1);}
}
function tabChange(e){if(e.target.id==="bg-qn"){UI.qN=+e.target.value;saveUI();}}

/* =====================================================================
   켜기·끄기 반영 · 모양
   ===================================================================== */
function applyAll(){
  try{bgReadApply();}catch(e){}
  try{mountTab();}catch(e){console.warn(e);}
}
function injectCSS(){
  if($("#bg-css"))return;const s=document.createElement("style");s.id="bg-css";
  s.textContent=`
  .bg-top{margin:-.2rem 0 .7rem}
  .bg-card{border:1px solid #D7E3DA;background:#F5F9F6;border-radius:12px;padding:.05rem .8rem}
  .bg-card summary{display:flex;flex-wrap:wrap;align-items:baseline;gap:.15rem .5rem;padding:.55rem 0;cursor:pointer;list-style:none;font-size:.86rem}
  .bg-card summary::-webkit-details-marker{display:none}
  .bg-bk{font-weight:800;color:var(--green)}
  .bg-cat{font-size:.72rem;color:var(--muted)}
  .bg-loc{font-weight:700;color:#2F5546}.bg-loc small{font-weight:600;color:var(--muted)}
  .bg-tg{margin-left:auto;font-size:.74rem;color:var(--green);font-weight:700}
  .bg-tg::after{content:"펼치기 ▾"}.bg-card[open] .bg-tg::after{content:"접기 ▴"}
  .bg-sum{font-size:.82rem;line-height:1.65;color:#2F4A3E;background:#E7F0EA;border-radius:8px;padding:.45rem .6rem;margin-bottom:.5rem}
  .bg-out{list-style:none;margin:0 0 .3rem;padding:0}
  .bg-out li{display:flex;align-items:baseline;gap:.45rem;padding:.32rem .2rem;border-top:1px dashed #D7E3DA;font-size:.84rem;cursor:pointer;line-height:1.5}
  .bg-out li:first-child{border-top:none}
  .bg-out li.cur{background:#FFF8E6;border-radius:8px}
  .bg-out.big li{font-size:.9rem;padding:.45rem .2rem}
  .bg-no{flex:none;color:var(--green);font-weight:800}
  .bg-rg{flex:none;font-size:.72rem;color:var(--muted);min-width:3.6rem}
  .bg-here{margin-left:auto;flex:none;font-size:.72rem;color:#9A7B33}
  .bg-subh{font-size:.76rem;font-weight:800;color:#2F5546;margin:.7rem 0 .3rem}.bg-subh small{font-weight:600;color:var(--muted)}
  .bg-chips{display:flex;flex-wrap:wrap;gap:.3rem}
  .bg-chip{border:1px solid #D7E3DA;background:#fff;border-radius:999px;padding:.22rem .6rem;font-size:.82rem;cursor:pointer;color:var(--ink);font-family:var(--font-scr)}
  .bg-chip i{font-style:normal;font-size:.68rem;color:var(--muted);margin-left:.25rem}
  .bg-chip.p{border-color:#C9D7EC}.bg-chip.g{border-color:#D9CFB2}
  .bg-chip.on{background:#FFE58A;border-color:#E3C14A}
  .bg-none{font-size:.78rem;color:var(--muted)}
  .bg-ninfo{font-size:.8rem;line-height:1.75;margin-top:.4rem}
  .bg-ninfo:empty{display:none}
  .bg-lnk{border:none;background:none;color:#2C5F8A;font-weight:700;padding:0 .1rem;cursor:pointer;font-size:inherit;text-decoration:underline;text-underline-offset:2px}
  .bg-lnk.cur{color:#9A7B33;text-decoration:none}
  .bg-legend{display:flex;flex-wrap:wrap;gap:.3rem .7rem;font-size:.74rem;margin-top:.7rem;color:var(--muted)}
  .bg-foot{display:flex;gap:.4rem;flex-wrap:wrap;padding:.6rem 0 .65rem}
  .bg-ctx{font-size:.8rem;line-height:1.6;color:#8A918A;border-left:3px solid #D7E3DA;padding:.3rem .6rem;margin:.2rem 0 .6rem;cursor:pointer;font-family:var(--font-scr)}
  .bg-ctx.next{margin:.6rem 0 .2rem}
  .bg-cl{display:block;font-size:.7rem;font-weight:700;color:#6E8A7C;font-family:var(--font-ui)}
  .bg-m{text-decoration-line:underline;text-decoration-thickness:2px;text-underline-offset:3px}
  .bg-m-logic{text-decoration-color:#7FA6D6}
  .bg-m-time{text-decoration-color:#D9B45E;text-decoration-style:double}
  .bg-m-say{text-decoration-color:#E59AB8;text-decoration-style:dotted;text-decoration-thickness:3px}
  .bg-m-look{text-decoration-color:#9CC5A6;text-decoration-style:wavy}
  .bg-legend .bg-m{color:var(--ink)}
  .bg-h{background:#FFE58A;border-radius:3px;box-shadow:0 0 0 1px #F3D35B}
  .bg-cath{font-size:.78rem;font-weight:800;color:#2F5546;margin:.6rem 0 .3rem}.bg-cath small{font-weight:600;color:var(--muted)}
  .bg-bks{display:flex;flex-wrap:wrap;gap:.3rem}
  .bg-bkb{border:1px solid var(--line);background:#fff;border-radius:8px;padding:.3rem .55rem;font-size:.8rem;cursor:pointer;color:var(--ink)}
  .bg-bkb.on{background:var(--green);border-color:var(--green);color:#fff}
  .bg-hint{font-size:.74rem;color:var(--muted);margin:.35rem 0 0}
  .bg-qbig{font-size:1.05rem;line-height:1.6;margin:.2rem 0 .5rem;font-family:var(--font-scr)}
  .bg-qhint{font-size:.86rem;line-height:1.7;background:#F5F9F6;border-radius:8px;padding:.5rem .65rem;font-family:var(--font-scr);color:#3E4A42}
  `;
  document.head.appendChild(s);
}
function init(){
  injectCSS();mountSettings();hookRead();mountTab();
}
window.BibleGuide={features:F,data:D,refresh:applyAll,index:()=>getIndex()||buildIndex()};
try{init();}catch(e){console.warn("읽기 길잡이 시작 오류",e);}
})();
