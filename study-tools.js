/* =====================================================================
   Godday Bible — 요한계시록 학습 도우미 (study-tools.js)
   ---------------------------------------------------------------------
   자료(장면 지도·도입구·나열·대조표)는 study-data.js 에 있습니다.
   이 파일은 그 자료로 기능을 만듭니다. 모든 기능은 자료 탭의 '학습 도우미' 스위치로 켜고 끕니다.

   ① 읽기 화면(계시록만)
      hl   도입구 색칠      — 보니(파랑) · 보매(초록) · 들으니(주황) / 내가 또 · 또 내가 · 이 일 후에
      ls   나열 순서 번호   — 족속·방언·백성·나라 같은 나열에 ①②③ 번호
      card 장 구조 카드     — 장 맨 위에 장면 지도(접힘)
      sc   장면 제목        — 장면이 바뀌는 절 앞에 작은 제목
   ② 계시록 암기 › 🧭 구조 탭 (tab)
      장면 지도 · 대조표 · 도입구 퀴즈 · 나열 순서 퀴즈 · 장면 순서 퀴즈
   ③ 천제고 모의고사 (exam) — 세부 설정에 '구조 문제'(도입구·나열 순서)를 추가
      본체(index.html)는 window.EXX 의 make/paper/grade/meta/print/key 만 부릅니다.

   저장 키: ub_feat(스위치) · ub_st_ui(화면 선택값) · ub_st_wrong(틀린 구조 문제) · ub_st_log(최근 결과)
   이 파일이 없거나 오류가 나도 기존 기능은 그대로 동작합니다.
   ===================================================================== */
(function(){
"use strict";
const D=window.ST_DATA;
if(!D||!window.document||typeof $!=="function"){console.warn("학습 도우미: 자료(study-data.js)를 찾지 못했습니다");return;}
const BK="계";
const K_FEAT="ub_feat",K_UI="ub_st_ui",K_WRONG="ub_st_wrong",K_LOG="ub_st_log";

/* ---------------- 스위치 ---------------- */
const FEATS=[
  {k:"hl",  g:"읽기 화면", t:"도입구 색칠", d:"보니·보매·들으니와 ‘내가 또 / 또 내가 / 이 일 후에’를 색으로 표시", def:true},
  {k:"ls",  g:"읽기 화면", t:"나열 순서 번호", d:"족속·방언·백성·나라, 찬송 목록 같은 나열에 작은 번호", def:true},
  {k:"card",g:"읽기 화면", t:"장 구조 카드", d:"장 맨 위에 장면 지도를 접어서 보여 줌 (누르면 펼침)", def:true},
  {k:"sc",  g:"읽기 화면", t:"본문 사이 장면 제목", d:"장면이 바뀌는 절 앞에 작은 제목을 끼워 넣음", def:false},
  {k:"tab", g:"계시록 암기", t:"🧭 구조 탭", d:"장면 지도 · 헷갈리는 표현 대조표 · 도입구/나열/장면 순서 퀴즈", def:true},
  {k:"exam",g:"천제고 모의고사", t:"구조 문제 넣기", d:"세부 설정에 도입구·나열 순서 문제가 생김 (문항 수를 0으로 두면 출제 안 함)", def:false}
];
function loadJ(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v;}catch(e){return d;}}
function saveJ(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
const LIGHT=!!window.GB_LIGHT;
if(LIGHT)for(let i=FEATS.length-1;i>=0;i--)if(FEATS[i].k==="tab"||FEATS[i].k==="exam")FEATS.splice(i,1);
const F=Object.assign({on:true},Object.fromEntries(FEATS.map(f=>[f.k,f.def])),loadJ(K_FEAT,{}));
if(LIGHT){F.tab=false;F.exam=false;}
const on=k=>!!(F.on&&F[k]);
const UI=Object.assign({open:false,view:"map",mapC:1,hide:false,
  qiC:null,qiN:10,qiMode:"choice",qoG:["사람 넷"],qoN:5,qsC:null,qsN:5,exI:5,exO:3},loadJ(K_UI,{}));
const saveUI=()=>saveJ(K_UI,UI);
const W=Object.assign({qi:[],qo:[],qs:[]},loadJ(K_WRONG,{}));
const saveW=()=>saveJ(K_WRONG,W);
function wrongMark(kind,key,good){const a=W[kind]||(W[kind]=[]);const i=a.indexOf(key);
  if(good){if(i>=0)a.splice(i,1);}else if(i<0)a.push(key);}

/* ---------------- 공통 도구 ---------------- */
const h=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const norm=s=>String(s||"").replace(/[\s.,·…'"‘’“”()［］\[\]?!:;~\-–—]/g,"");
function vt(c,v){try{const ch=BIBLE&&BIBLE[BK]&&BIBLE[BK].chapters[c-1];return (ch&&ch[v-1])||"";}catch(e){return "";}}
function vcount(c){try{const ch=BIBLE&&BIBLE[BK]&&BIBLE[BK].chapters[c-1];return ch?ch.length:0;}catch(e){return 0;}}
const dash=s=>String(s).replace("-","–");
function rng(s){const m=String(s).split("-");const a=+m[0],b=m[1]?+m[1]:a;return [a,b];}
function chOf(ref){return +String(ref).split(":")[0];}
const CIRC="①②③④⑤⑥⑦⑧⑨⑩⑪⑫";
const LET="ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌ";
/* 「인용」을 본문 인용 모양으로 */
const fmtQ=s=>h(s).replace(/「([^」]+)」/g,'<q class="st-q">$1</q>');

/* ---------------- 도입구 ---------------- */
function leadCls(l){return /이 일 후에/.test(l)?"l-ih":/내가 또/.test(l)?"l-nd":/또 내가/.test(l)?"l-dn":"l-x";}
function verbCls(v){return /들으/.test(v)?"v-dn":/보매/.test(v)?"v-bm":"v-bn";}
function parseForm(f){
  const m=f.match(/^(.*?)\{(.*?)\}\s*(.*)$/);let lead,mid="",verb;
  if(m){lead=m[1].trim();mid=m[2].trim();verb=m[3].trim();}
  else{const k=f.match(/^(.*?)\s*((?:보고 )?(?:보니|보매|들으니|들으매))$/);lead=k?k[1].trim():"";verb=k?k[2]:f;}
  return {lead,mid,verb,plain:f.replace(/[{}]/g,""),split:!!m};
}
/* 모든 도입구: [{key,ref,c,v,i,lead,mid,verb,plain,split}] */
const FO=[];
Object.keys(D.forms||{}).forEach(ref=>{const [c,v]=ref.split(":").map(Number);
  D.forms[ref].forEach((f,i)=>FO.push(Object.assign({key:ref+"#"+i,ref,c,v,i},parseForm(f))));});
FO.sort((a,b)=>a.c-b.c||a.v-b.v||a.i-b.i);
const FO_BY={};FO.forEach(x=>FO_BY[x.key]=x);
/* 절 본문 안에서 도입구 위치 찾기 */
function formSpans(c,v,t){
  const arr=(D.forms||{})[c+":"+v];if(!arr)return [];
  const out=[];let pos=0;
  arr.forEach((f,i)=>{const p=parseForm(f);const s=t.indexOf(p.plain,pos);if(s<0)return;pos=s+p.plain.length;
    out.push(Object.assign({s,e:pos,i},p));});
  return out;
}
/* 글로 된 도입구를 색칠한 HTML로 */
function fmtForm(p){
  const parts=[];
  if(p.lead)parts.push(`<span class="st-f ${leadCls(p.lead)}">${h(p.lead)}</span>`);
  if(p.split)parts.push(`<span class="st-mid">${h(p.mid)||"…"}</span>`);
  parts.push(`<span class="st-f ${verbCls(p.verb)}">${h(p.verb)}</span>`);
  return parts.join(" ");
}
function fmtLoose(s){   // 아무 글에서나 도입구 낱말만 색칠
  return h(s).replace(/(또 이 일 후에 내가|이 일 후에 내가|이 일 후에|내가 또|또 내가)/g,m=>`<span class="st-f ${leadCls(m)}">${m}</span>`)
    .replace(/(^|\s)((?:보고 )?(?:보니|보매|들으니|들으매))(?=\s|$)/g,(_,a,b)=>`${a}<span class="st-f ${verbCls(b)}">${b}</span>`);
}
function optLabel(lead,verb,split){return split?(lead?lead+" … "+verb:"… "+verb):(lead?lead+" "+verb:verb);}
const LEAD_ALT={"내가":["또 내가","내가 또"],"또 내가":["내가 또","내가"],"내가 또":["또 내가","내가"],"또":["또 내가","내가"],
  "이 일 후에 내가":["또 이 일 후에 내가","또 내가","이 일 후에"],"또 이 일 후에 내가":["이 일 후에 내가","또 내가"],
  "이 일 후에":["이 일 후에 내가","또 내가"],"내가 이에":["내가","또 내가"],"곧":["또","내가"],"":[]};
function makeOpts(fo){
  const vs=/보고/.test(fo.verb)?["보고 들으매","보고 들으니","보매","보니"]:["보니","보매","들으니"];
  const right=optLabel(fo.lead,fo.verb,fo.split);
  const alts=LEAD_ALT[fo.lead]||["또 내가","내가"];
  const g1=vs.filter(x=>x!==fo.verb).map(x=>optLabel(fo.lead,x,fo.split));
  const g2=alts.map(l=>optLabel(l,fo.verb,fo.split));
  const g3=[];alts.forEach(l=>vs.forEach(x=>{if(x!==fo.verb)g3.push(optLabel(l,x,fo.split));}));
  const pick=[],add=x=>{if(x!==right&&!pick.includes(x))pick.push(x);};
  shuffle(g1).slice(0,2).forEach(add);shuffle(g2).slice(0,2).forEach(add);shuffle(g3).forEach(x=>{if(pick.length<3)add(x);});
  const opts=shuffle([right,...pick.slice(0,3)]);
  return {opts,a:opts.indexOf(right)};
}
function fmtOpt(o){return fmtLoose(o);}   // 보기 글자에도 같은 색
/* 도입구를 빈칸으로 바꾼 절 (HTML) */
function maskedVerse(fo){
  const t=vt(fo.c,fo.v);const sp=formSpans(fo.c,fo.v,t).find(x=>x.i===fo.i);
  if(!sp)return h(t);
  const B=`<span class="st-blank">［ ? ］</span>`;
  if(!fo.split)return h(t.slice(0,sp.s))+B+h(t.slice(sp.e));
  const ls=sp.s,le=sp.s+fo.lead.length,ve=sp.e,vs0=sp.e-fo.verb.length;
  return h(t.slice(0,ls))+(fo.lead?B:"")+h(t.slice(le,vs0))+B+h(t.slice(ve));
}

/* ---------------- 나열 ---------------- */
const LISTS=D.lists||[];const L_BY={};LISTS.forEach(x=>L_BY[x.id]=x);
const LGROUPS=[...new Set(LISTS.map(x=>x.g))];
function listSpansIn(c,v,t){
  const out=[];
  LISTS.forEach(L=>{if(!L.p||L.r!==c+":"+v)return;const s=t.indexOf(L.p);if(s<0)return;
    let pos=0;L.it.forEach((it,n)=>{const k=L.p.indexOf(it,pos);if(k<0)return;pos=k+it.length;out.push({s:s+k,e:s+k+it.length,n:n+1});});});
  return out;
}
function listPrompt(L){
  if(!L.p)return `<div class="st-ptitle">${h(L.t||"")}</div>`;
  const c=chOf(L.r),v=+L.r.split(":")[1],t=vt(c,v),s=t.indexOf(L.p);
  const B=`<span class="st-blank">［ ${L.it.map((_,i)=>CIRC[i]).join(" ")} ］</span>`;
  return `<div class="rv-txt st-vtxt">${s<0?h(L.p):h(t.slice(0,s))+B+h(t.slice(s+L.p.length))}</div>`;
}
function listChOK(L,chaps){const c=chOf(L.r);return chaps.includes(c);}

/* =====================================================================
   ① 읽기 화면
   ===================================================================== */
function wrapRange(el,s,e,cls,attrs){
  const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),nodes=[];let pos=0,n;
  while((n=w.nextNode())){nodes.push({n,s:pos,e:pos+n.nodeValue.length});pos+=n.nodeValue.length;}
  for(let k=nodes.length-1;k>=0;k--){const nd=nodes[k],a=Math.max(s,nd.s),b=Math.min(e,nd.e);if(a>=b)continue;
    const mid=nd.n.splitText(a-nd.s);mid.splitText(b-a);
    const sp=document.createElement("span");sp.className=cls;if(attrs)for(const x in attrs)sp.dataset[x]=attrs[x];
    mid.parentNode.insertBefore(sp,mid);sp.appendChild(mid);}
}
function unwrapAll(root){
  root.querySelectorAll("span.st-f,span.st-li").forEach(sp=>sp.replaceWith(...sp.childNodes));
}
function sceneCardHTML(c){
  const S=D.scenes[String(c)];if(!S)return "";
  return `<details class="st-card"${UI.open?" open":""}><summary><b>🧭 ${c}장 구조</b><span class="st-n">장면 ${S.s.length}개</span><span class="st-tg"></span></summary>
    <div class="st-flow">${h(S.flow)}</div>
    <ol class="st-scenes">${S.s.map((x,i)=>{const [a,b]=rng(x[0]);
      return `<li data-a="${a}" data-b="${b}"><span class="st-no">${CIRC[i]||i+1}</span><div><div class="st-rg">${c}:${h(dash(x[0]))} · <span class="st-op">${fmtLoose(x[1])}</span></div>
        <div class="st-tx">${fmtQ(x[2])}</div>${x[3]?`<div class="st-who">🗣 ${h(x[3])}</div>`:""}</div></li>`;}).join("")}</ol>
    <div class="st-cfoot">${on("tab")?`<button type="button" class="btn ghost sm" data-st="totab">🧭 구조 탭에서 연습</button>`:""}
      <button type="button" class="btn ghost sm" data-st="toset">⚙︎ 표시 설정</button></div></details>`;
}
function legendHTML(){
  const a=[];
  if(on("hl"))a.push(`<span class="st-f v-bn">보니</span><span class="st-f v-bm">보매</span><span class="st-f v-dn">들으니</span><span class="st-f l-nd">내가 또</span><span class="st-f l-dn">또 내가</span><span class="st-f l-ih">이 일 후에</span>`);
  if(on("ls"))a.push(`<span class="st-li" data-n="1">나열</span>`);
  return a.length?`<div class="st-legend">${a.join("")}<button type="button" class="st-lgx" data-st="toset" aria-label="표시 설정">⚙︎</button></div>`:"";
}
let stBusy=false;
function stReadApply(){
  if(stBusy)return;stBusy=true;
  try{
    const out=$("#r-out");if(!out)return;
    const v0=out.querySelector(".verse");const rev=!!(v0&&v0.dataset.a===BK);
    const c=rev?+v0.dataset.c:0;
    // 위쪽 덧붙임(범례·구조 카드)
    const want=rev?legendHTML()+(on("card")?sceneCardHTML(c):""):"";
    let top=out.querySelector(".st-top");
    if(!want){if(top)top.remove();}
    else if(!top||top.dataset.k!==c+"|"+want.length){
      if(top)top.remove();
      top=document.createElement("div");top.className="st-top";top.dataset.k=c+"|"+want.length;top.innerHTML=want;
      const h2=out.querySelector("h2");if(h2)h2.after(top);else out.prepend(top);
    }
    // 장면 제목
    out.querySelectorAll(".st-sh").forEach(x=>{if(!rev||!on("sc"))x.remove();});
    if(rev&&on("sc")){const S=D.scenes[String(c)];
      if(S)S.s.forEach((x,i)=>{const [a]=rng(x[0]);const ve=out.querySelector(`.verse[data-v="${a}"]`);
        if(!ve||out.querySelector(`.st-sh[data-v="${a}"]`))return;
        const d=document.createElement("div");d.className="st-sh";d.dataset.v=a;
        d.innerHTML=`<span class="st-no">${CIRC[i]||i+1}</span><div><span class="st-shop">${fmtLoose(x[1])}</span><span class="st-shtx">${h(x[2].replace(/「|」/g,""))}</span></div>`;
        ve.before(d);});}
    // 본문 색칠
    out.querySelectorAll(".verse .txt").forEach(el=>{
      if(el.querySelector("span.st-f,span.st-li"))unwrapAll(el),el.normalize();
      const ve=el.closest(".verse");if(!rev||!ve||ve.dataset.a!==BK)return;
      const vv=+ve.dataset.v,t=el.textContent;
      if(on("hl"))formSpans(c,vv,t).forEach(p=>{
        if(p.lead)wrapRange(el,p.s,p.s+p.lead.length,"st-f "+leadCls(p.lead));
        wrapRange(el,p.e-p.verb.length,p.e,"st-f "+verbCls(p.verb));});
      if(on("ls"))listSpansIn(c,vv,t).forEach(p=>wrapRange(el,p.s,p.e,"st-li",{n:p.n}));
    });
  }catch(e){console.warn("학습 도우미(읽기)",e);}
  finally{stBusy=false;}
}
function hookRead(){
  const out=$("#r-out");if(!out)return;
  new MutationObserver(()=>stReadApply()).observe(out,{childList:true});
  const d=$("#r-dict");if(d)d.addEventListener("click",()=>setTimeout(stReadApply,0));
  out.addEventListener("toggle",e=>{if(e.target.classList&&e.target.classList.contains("st-card")){UI.open=e.target.open;saveUI();}},true);
  out.addEventListener("click",e=>{
    const b=e.target.closest("[data-st]");
    if(b){e.preventDefault();if(b.dataset.st==="totab")goTab("map",+(($("#r-chap")||{}).value||1));else goSettings();return;}
    const li=e.target.closest(".st-scenes li");
    if(li&&typeof readGoto==="function"){readGoto(BK,+$("#r-chap").value,+li.dataset.a,+li.dataset.b);}
  });
  stReadApply();
}

/* =====================================================================
   자료 탭: 스위치 카드
   ===================================================================== */
function settingsHTML(){
  let g="",rows="";
  FEATS.forEach(f=>{
    if(f.g!==g){g=f.g;rows+=`<div class="st-sg">${h(g)}</div>`;}
    rows+=`<label class="st-sw${F.on?"":" off"}"><input type="checkbox" data-f="${f.k}"${F[f.k]?" checked":""}${F.on?"":" disabled"}><i></i>
      <span><b>${h(f.t)}</b><small>${h(f.d)}</small></span></label>`;
  });
  return `<h2><span class="dot"></span>학습 도우미 — 요한계시록 구조</h2>
    <p class="muted" style="margin:0 0 .7rem;line-height:1.7;font-size:.86rem">${LIGHT?"요한계시록을 읽을 때 쓰는 장 구조 카드·도입구 색칠을":"장면 지도·도입구 색칠·구조 퀴즈를"} 켜고 끕니다. 꺼 두면 앱은 예전과 똑같이 동작합니다.</p>
    <label class="st-sw st-master"><input type="checkbox" data-f="on"${F.on?" checked":""}><i></i><span><b>학습 도우미 전체</b><small>끄면 아래 기능이 모두 꺼집니다</small></span></label>
    ${rows}
    <p class="muted" style="font-size:.74rem;margin:.7rem 0 0;line-height:1.6">장면 지도는 해석을 넣지 않고 본문의 말로만 장면을 나눈 <b>초안</b>입니다. 고치고 싶은 곳은 알려 주시면 반영합니다. · 자료 ${h(D.ver||"")}</p>`;
}
function mountSettings(){
  const sy=$("#sy-card");const host=sy?sy.parentNode:$("#v-data");if(!host)return;
  let card=$("#st-set");
  if(!card){card=document.createElement("div");card.className="card";card.id="st-set";
    if(sy)host.insertBefore(card,sy);else host.appendChild(card);
    card.addEventListener("change",e=>{const i=e.target.closest("input[data-f]");if(!i)return;
      F[i.dataset.f]=i.checked;saveJ(K_FEAT,F);card.innerHTML=settingsHTML();applyAll();
      if(typeof toast==="function"){const f=FEATS.find(x=>x.k===i.dataset.f);toast(`${f?f.t:"학습 도우미"} ${i.checked?"켬":"끔"}`);}});}
  card.innerHTML=settingsHTML();
}
function goSettings(){
  const b=$('#tabs button[data-v="data"]');if(b)b.click();
  setTimeout(()=>{const c=$("#st-set");if(c){c.scrollIntoView({behavior:"smooth",block:"start"});c.classList.add("st-flash");setTimeout(()=>c.classList.remove("st-flash"),1600);}},60);
}

/* =====================================================================
   ② 계시록 암기 › 🧭 구조 탭
   ===================================================================== */
const VIEWS=[["map","장면 지도"],["rule","대조표"],["qi","도입구"],["qo","나열 순서"],["qs","장면 순서"]];
let QZ=null;   // 진행 중인 퀴즈 {kind, list, i, ok, res:[], cur:{...}}
function mountTab(){
  const seg=$("#rv-seg"),rev=$("#v-rev");if(!seg||!rev)return;
  let btn=seg.querySelector('button[data-r="st"]'),pane=$("#rv-st");
  if(!on("tab")){
    if(btn){if(btn.classList.contains("on")&&typeof rvTab==="function")rvTab("plan");btn.remove();}
    if(pane)pane.remove();seg.classList.remove("st5");return;
  }
  if(!btn){btn=document.createElement("button");btn.dataset.r="st";btn.textContent="🧭 구조";seg.appendChild(btn);}
  seg.classList.add("st5");
  if(!pane){pane=document.createElement("div");pane.className="rv-pane";pane.id="rv-st";
    pane.innerHTML=`<div class="st-seg" id="st-seg">${VIEWS.map(([k,t])=>`<button type="button" data-sv="${k}">${t}</button>`).join("")}</div><div id="st-body"></div>`;
    rev.appendChild(pane);
    pane.addEventListener("click",tabClick);pane.addEventListener("change",tabChange);
  }
}
function goTab(view,c){
  if(!on("tab")){goSettings();return;}
  const b=$('#tabs button[data-v="rev"]');if(b)b.click();
  if(view)UI.view=view;if(c)UI.mapC=c;saveUI();
  if(typeof rvTab==="function")rvTab("st");window.scrollTo({top:0});
}
function tabRender(){
  const body=$("#st-body");if(!body)return;
  $$("#st-seg button").forEach(b=>b.classList.toggle("on",b.dataset.sv===UI.view));
  if(QZ&&QZ.kind===UI.view){renderQuiz();return;}
  if(UI.view==="map")body.innerHTML=mapHTML();
  else if(UI.view==="rule")body.innerHTML=rulesHTML();
  else body.innerHTML=quizSetupHTML(UI.view);
}
/* ---- 장면 지도 ---- */
function mapHTML(){
  const c=UI.mapC||1,S=D.scenes[String(c)];
  const chips=Array.from({length:22},(_,i)=>i+1).map(n=>`<button type="button" class="ex-chip${n===c?" on":""}" data-mc="${n}">${n}</button>`).join("");
  const fos=FO.filter(x=>x.c===c),ls=LISTS.filter(x=>x.p&&chOf(x.r)===c);
  return `<div class="card"><h2><span class="dot"></span>장면 지도</h2>
      <div class="ex-chips">${chips}</div>
      <div class="row" style="align-items:center;gap:.4rem">
        <label class="toggle"><input type="checkbox" id="st-hide"${UI.hide?" checked":""}>요약 가리기 (눌러서 확인)</label>
        <button type="button" class="btn ghost sm" data-go="read" style="margin-left:auto">📖 ${c}장 본문</button></div></div>
    ${S?`<div class="card st-map${UI.hide?" hide":""}">
      <h2 style="margin-bottom:.3rem"><span class="dot"></span>요한계시록 ${c}장 <span class="muted" style="font-size:.8rem;font-weight:600">· ${vcount(c)||""}절 · 장면 ${S.s.length}개</span></h2>
      <div class="st-flow">${h(S.flow)}</div>
      <ol class="st-scenes big">${S.s.map((x,i)=>`<li data-a="${rng(x[0])[0]}" data-b="${rng(x[0])[1]}"><span class="st-no">${CIRC[i]||i+1}</span><div>
        <div class="st-rg">${c}:${h(dash(x[0]))} · <span class="st-op">${fmtLoose(x[1])}</span></div>
        <div class="st-tx">${fmtQ(x[2])}</div>${x[3]?`<div class="st-who">🗣 ${h(x[3])}</div>`:""}</div></li>`).join("")}</ol>
      ${fos.length?`<div class="st-sub">이 장의 도입구</div><div class="st-fchips">${fos.map(x=>`<span><b>${x.ref}</b>${fmtForm(x)}</span>`).join("")}</div>`:""}
      ${ls.length?`<div class="st-sub">이 장의 나열</div>${ls.map(L=>`<div class="st-lrow"><b>${L.r}</b>${L.it.map((t,i)=>`<span class="st-li" data-n="${i+1}">${h(t)}</span>`).join(" ")}</div>`).join("")}`:""}
    </div>`:`<div class="card"><div class="empty">이 장의 장면 지도가 아직 없습니다.</div></div>`}`;
}
/* ---- 대조표 ---- */
function ruleAuto(kind){
  if(kind==="lead"){
    const a=FO.filter(x=>/내가 또/.test(x.lead)),b=FO.filter(x=>/또 내가/.test(x.lead));
    const col=(t,arr)=>`<div class="st-col"><div class="st-colh">${t} <small>${arr.length}곳 · ${arr.length?arr[0].c+"–"+arr[arr.length-1].c+"장":""}</small></div>${arr.map(x=>`<div><b>${x.ref}</b>${fmtForm(x)}</div>`).join("")}</div>`;
    return `<div class="st-cols">${col("내가 또",a)}${col("또 내가",b)}</div>`;
  }
  if(kind==="verb"){
    const cs=[...new Set(FO.map(x=>x.c))];
    return `<div class="st-vtab">${cs.map(c=>`<div class="st-vrow"><b>${c}장</b><div>${FO.filter(x=>x.c===c).map(x=>`<span class="st-vchip"><i>${x.v}</i>${fmtForm(x)}</span>`).join("")}</div></div>`).join("")}</div>`;
  }
  if(kind==="people"){
    return LISTS.filter(x=>x.g==="사람 넷").map(L=>`<div class="st-lrow"><b>${L.r}</b>${L.it.map((t,i)=>`<span class="st-li" data-n="${i+1}"><u>${h(t[0])}</u>${h(t.slice(1))}</span>`).join(" ")}</div>`).join("");
  }
  return "";
}
function rulesHTML(){
  return `<p class="muted" style="font-size:.8rem;margin:0 0 .6rem;line-height:1.6">헷갈리는 표현을 나란히 놓았습니다. 장절을 누르면 그 본문으로 갑니다.</p>`+
    (D.rules||[]).map(R=>`<div class="card st-rule"><h2><span class="dot"></span>${h(R.t)}</h2>
      ${R.tip?`<p class="st-tip">💡 ${h(R.tip)}</p>`:""}
      ${R.auto?ruleAuto(R.auto):""}
      ${(R.rows||[]).map(r=>`<div class="st-rrow"><b>${h(r[0])}</b><span>${fmtQ(r[1])}</span></div>`).join("")}</div>`).join("");
}
/* ---- 퀴즈 설정 ---- */
const QINFO={
  qi:{t:"도입구 맞히기",d:"본문에서 빠진 도입구(내가 보니 · 또 보매 · 내가 또 들으니 …)를 고릅니다."},
  qo:{t:"나열 순서 맞히기",d:"족속·방언·백성·나라, 찬송 목록 같은 나열을 본문 순서대로 누릅니다."},
  qs:{t:"장면 순서 맞히기",d:"한 장의 장면 요약을 섞어 놓으면 일어난 순서대로 누릅니다."}
};
const FO_CH=[...new Set(FO.map(x=>x.c))];
function chipsHTML(list,sel,attr){return `<div class="ex-chips">${list.map(n=>`<button type="button" class="ex-chip${sel.includes(n)?" on":""}" data-${attr}="${n}">${n}</button>`).join("")}</div>`;}
function quizSetupHTML(kind){
  const I=QINFO[kind];let body="";
  const wn=(W[kind]||[]).filter(k=>kind==="qi"?FO_BY[k]:kind==="qo"?L_BY[k]:D.scenes[k]).length;
  if(kind==="qi"){
    if(!UI.qiC)UI.qiC=FO_CH.slice();
    const n=FO.filter(x=>UI.qiC.includes(x.c)).length;
    body=`<label class="fld">범위 (도입구가 있는 장)</label>${chipsHTML(FO_CH,UI.qiC,"qc")}
      <div class="ex-quick"><button type="button" class="btn ghost sm" data-qa="all">전체</button><button type="button" class="btn ghost sm" data-qa="none">해제</button>
        <button type="button" class="btn ghost sm" data-qa="a">4–12장</button><button type="button" class="btn ghost sm" data-qa="b">13–21장</button></div>
      <div class="row" style="margin-top:.7rem">
        <div class="sel"><label class="fld">문항 수</label><select id="st-qn">${[5,10,20,0].map(x=>`<option value="${x}"${UI.qiN===x?" selected":""}>${x?x+"문항":"전부 ("+n+")"}</option>`).join("")}</select></div>
        <div class="sel"><label class="fld">방식</label><select id="st-qm"><option value="choice"${UI.qiMode==="choice"?" selected":""}>4지선다</option><option value="write"${UI.qiMode==="write"?" selected":""}>직접 쓰기</option></select></div></div>
      <p class="ex-info">선택 범위의 도입구 ${n}곳</p>`;
  }else if(kind==="qo"){
    const n=LISTS.filter(x=>UI.qoG.includes(x.g)).length;
    body=`<label class="fld">종류</label><div class="ex-chips t3">${LGROUPS.map(g=>`<button type="button" class="ex-chip${UI.qoG.includes(g)?" on":""}" data-qg="${h(g)}">${h(g)} <small>&nbsp;${LISTS.filter(x=>x.g===g).length}</small></button>`).join("")}</div>
      <div class="row" style="margin-top:.4rem"><div class="sel" style="max-width:200px"><label class="fld">문항 수</label><select id="st-qn">${[3,5,10,0].map(x=>`<option value="${x}"${UI.qoN===x?" selected":""}>${x?x+"문항":"전부 ("+n+")"}</option>`).join("")}</select></div></div>
      <p class="ex-info">선택한 종류의 나열 ${n}개</p>`;
  }else{
    if(!UI.qsC)UI.qsC=Array.from({length:22},(_,i)=>i+1);
    body=`<label class="fld">범위 (장마다 한 문제)</label>${chipsHTML(Array.from({length:22},(_,i)=>i+1),UI.qsC,"qc")}
      <div class="ex-quick"><button type="button" class="btn ghost sm" data-qa="all">전체</button><button type="button" class="btn ghost sm" data-qa="none">해제</button>
        <button type="button" class="btn ghost sm" data-qa="a">1–11장</button><button type="button" class="btn ghost sm" data-qa="b">12–22장</button></div>
      <div class="row" style="margin-top:.7rem"><div class="sel" style="max-width:200px"><label class="fld">문항 수</label><select id="st-qn">${[3,5,10,0].map(x=>`<option value="${x}"${UI.qsN===x?" selected":""}>${x?x+"문항":"고른 장 전부"}</option>`).join("")}</select></div></div>`;
  }
  const log=(loadJ(K_LOG,{})[kind]||[]).slice(0,5);
  return `<div class="card"><h2><span class="dot"></span>${I.t}</h2><p class="muted" style="margin:0 0 .7rem;font-size:.84rem;line-height:1.6">${I.d}</p>
    ${body}
    <div class="row" style="margin-top:.8rem;gap:.4rem">
      <button type="button" class="btn" data-qs="start" style="flex:1">시작하기</button>
      ${wn?`<button type="button" class="btn gold" data-qs="wrong">틀린 문제 다시 (${wn})</button>`:""}</div>
    ${log.length?`<p class="ex-info">최근: ${log.map(x=>`${x.ok}/${x.tot}`).join(" · ")}</p>`:""}</div>`;
}
/* ---- 퀴즈 진행 ---- */
function startQuiz(kind,onlyWrong){
  let list=[];
  if(kind==="qi"){
    let pool=onlyWrong?(W.qi||[]).map(k=>FO_BY[k]).filter(Boolean):FO.filter(x=>(UI.qiC||[]).includes(x.c));
    pool=shuffle(pool);if(!onlyWrong&&UI.qiN)pool=pool.slice(0,UI.qiN);
    list=pool.map(fo=>Object.assign({key:fo.key,mode:UI.qiMode},UI.qiMode==="choice"?makeOpts(fo):{}));
  }else if(kind==="qo"){
    let pool=onlyWrong?(W.qo||[]).map(k=>L_BY[k]).filter(Boolean):LISTS.filter(x=>UI.qoG.includes(x.g));
    pool=shuffle(pool);if(!onlyWrong&&UI.qoN)pool=pool.slice(0,UI.qoN);
    list=pool.map(L=>({key:L.id,sh:shuffle(L.it.map((_,i)=>i))}));
  }else{
    let pool=onlyWrong?(W.qs||[]).filter(k=>D.scenes[k]).map(Number):(UI.qsC||[]).filter(c=>D.scenes[String(c)]&&D.scenes[String(c)].s.length>1);
    pool=shuffle(pool);if(!onlyWrong&&UI.qsN)pool=pool.slice(0,UI.qsN);
    list=pool.map(c=>({key:String(c),sh:shuffle(D.scenes[String(c)].s.map((_,i)=>i))}));
  }
  if(!list.length){toast(onlyWrong?"다시 풀 문제가 없습니다":"범위를 하나 이상 고르세요");return;}
  QZ={kind,list,i:0,res:[],pick:[],done:false};renderQuiz();window.scrollTo({top:0});
}
function orderUI(items,sh,pick,locked,big){
  const left=sh.filter(k=>!pick.includes(k));
  return `<div class="st-ans${big?" big":""}">${pick.length?pick.map((k,n)=>`<button type="button" class="st-chip on" data-pk="${k}"${locked?" disabled":""}><i>${n+1}</i>${h(items[k])}</button>`).join(""):`<span class="st-ph">아래에서 순서대로 누르세요</span>`}</div>
    <div class="st-pool${big?" big":""}">${left.map(k=>`<button type="button" class="st-chip" data-ok="${k}"${locked?" disabled":""}>${h(items[k])}</button>`).join("")}</div>`;
}
function renderQuiz(){
  const body=$("#st-body");if(!body||!QZ)return;
  const q=QZ.list[QZ.i];const n=QZ.list.length;
  if(QZ.done){
    const ok=QZ.res.filter(Boolean).length;
    body.innerHTML=`<div class="card"><h2><span class="dot"></span>${QINFO[QZ.kind].t} 결과</h2>
      <div class="ex-total"><div class="ex-big" style="color:${typeof rvPctColor==="function"?rvPctColor(Math.round(ok/n*100)):"inherit"}">${ok}<small>/${n}</small></div>
      <div class="muted">${ok===n?"🎉 모두 맞혔습니다":`틀린 ${n-ok}문제는 ‘틀린 문제 다시’에 모아 두었습니다`}</div></div>
      <div class="st-rlist">${QZ.list.map((x,i)=>`<div class="${QZ.res[i]?"ok":"ng"}">${QZ.res[i]?"✅":"❌"} ${h(qTitle(QZ.kind,x))}</div>`).join("")}</div>
      <div class="row" style="margin-top:.8rem;gap:.4rem">
        ${ok<n?`<button type="button" class="btn gold" data-qs="retry">틀린 ${n-ok}문제 다시</button>`:""}
        <button type="button" class="btn" data-qs="again">같은 설정으로 새로</button>
        <button type="button" class="btn ghost" data-qs="setup" style="margin-left:auto">설정</button></div></div>`;
    return;
  }
  const head=`<div class="card st-qcard"><div class="progress"><i style="width:${Math.round(QZ.i/n*100)}%"></i></div>
    <div class="row" style="align-items:center;margin:.2rem 0 .5rem"><span class="pill">${QZ.i+1} / ${n}</span><span class="muted" style="font-size:.78rem;margin-left:.4rem">${QINFO[QZ.kind].t}</span>
    <button type="button" class="btn ghost sm" data-qs="quit" style="margin-left:auto">그만</button></div>`;
  let mid="";const ans=QZ.ans;   // ans: 채점 뒤 {good, html}
  if(QZ.kind==="qi"){
    const fo=FO_BY[q.key];
    mid=`<div class="rv-ref">요한계시록 ${fo.ref} — 빈칸에 들어갈 도입구는?</div><div class="rv-txt st-vtxt">${maskedVerse(fo)}</div>`;
    if(q.mode==="choice")mid+=`<div class="st-opts">${q.opts.map((o,k)=>`<button type="button" class="st-opt${ans?(k===q.a?" right":k===QZ.sel?" wrong":""):""}" data-op="${k}"${ans?" disabled":""}><i>${CIRC[k]}</i>${fmtOpt(o)}</button>`).join("")}</div>`;
    else mid+=fo.split
      ?`<div class="st-wrow">${fo.lead?`<input type="text" id="st-w1" placeholder="앞 빈칸" autocomplete="off" autocapitalize="off" spellcheck="false"${ans?" readonly":""} value="${h(QZ.w1||"")}">`:""}<input type="text" id="st-w2" placeholder="${fo.lead?"뒤 빈칸":"빈칸"}" autocomplete="off" autocapitalize="off" spellcheck="false"${ans?" readonly":""} value="${h(QZ.w2||"")}"></div>`
      :`<div class="st-wrow"><input type="text" id="st-w1" placeholder="예) 또 내가 보니" autocomplete="off" autocapitalize="off" spellcheck="false"${ans?" readonly":""} value="${h(QZ.w1||"")}"></div>`;
  }else if(QZ.kind==="qo"){
    const L=L_BY[q.key];
    mid=`<div class="rv-ref">요한계시록 ${h(L.r)} — 본문 순서대로 누르세요</div>${listPrompt(L)}${orderUI(L.it,q.sh,QZ.pick,!!ans)}`;
  }else{
    const S=D.scenes[q.key];
    mid=`<div class="rv-ref">요한계시록 ${q.key}장 — 장면을 일어난 순서대로 누르세요</div><div class="st-flowh">${S.s.length}개 장면</div>${orderUI(S.s.map(x=>x[2].replace(/「|」/g,"")),q.sh,QZ.pick,!!ans,true)}`;
  }
  const foot=ans?`<div class="st-fb ${ans.good?"ok":"ng"}">${ans.html}</div>
      <div class="row" style="margin-top:.6rem;gap:.4rem"><button type="button" class="btn ghost sm" data-qs="read">📖 본문 보기</button>
      <button type="button" class="btn" data-qs="next" style="margin-left:auto">${QZ.i+1<n?"다음 ›":"결과 보기"}</button></div>`
    :(QZ.kind==="qi"&&q.mode==="choice"?"":`<div class="row" style="margin-top:.6rem;gap:.4rem">${QZ.kind!=="qi"?`<button type="button" class="btn ghost sm" data-qs="undo">↺ 다시 고르기</button>`:""}
      <button type="button" class="btn" data-qs="check" style="margin-left:auto">확인</button></div>`);
  body.innerHTML=head+mid+foot+`</div>`;
  if(!ans&&QZ.kind==="qi"&&q.mode==="write"){const i=$("#st-w1")||$("#st-w2");if(i)i.focus({preventScroll:true});}
}
function qTitle(kind,x){
  if(kind==="qi"){const fo=FO_BY[x.key];return `${fo.ref} ${optLabel(fo.lead,fo.verb,fo.split)}`;}
  if(kind==="qo"){const L=L_BY[x.key];return `${L.r} ${L.it.join("·")}`;}
  return `${x.key}장 장면 순서`;
}
function checkQuiz(choice){
  const q=QZ.list[QZ.i];let good=false,html="";
  if(QZ.kind==="qi"){const fo=FO_BY[q.key];
    if(q.mode==="choice"){QZ.sel=choice;good=choice===q.a;}
    else{QZ.w1=($("#st-w1")||{}).value||"";QZ.w2=($("#st-w2")||{}).value||"";
      if(!norm(QZ.w1+QZ.w2)){toast("빈칸을 채워 주세요");return;}
      good=fo.split?(norm(QZ.w1)===norm(fo.lead)&&norm(QZ.w2)===norm(fo.verb)):norm(QZ.w1)===norm(fo.lead+fo.verb);}
    html=`${good?"✅ 정답":"❌ 오답"} · 정답 ${fmtForm(fo)}<div class="st-fbv">${h(vt(fo.c,fo.v))}</div>`;
  }else{
    const items=QZ.kind==="qo"?L_BY[q.key].it:D.scenes[q.key].s.map(x=>x[2]);
    if(QZ.pick.length<items.length){toast("항목을 모두 눌러 주세요");return;}
    good=QZ.pick.every((k,i)=>k===i);
    if(QZ.kind==="qo"){const L=L_BY[q.key];
      html=`${good?"✅ 정답":"❌ 오답"}<div class="st-fbl">${L.it.map((t,i)=>`<span class="st-li" data-n="${i+1}">${h(t)}</span>`).join(" ")}</div>${L.p?`<div class="st-fbv">${h(L.r)} … ${h(L.p)} …</div>`:""}`;}
    else{const S=D.scenes[q.key];
      html=`${good?"✅ 정답":"❌ 오답"} · ${h(S.flow)}<ol class="st-fbo">${S.s.map(x=>`<li><b>${q.key}:${h(dash(x[0]))}</b> ${fmtLoose(x[1])}</li>`).join("")}</ol>`;}
  }
  QZ.ans={good,html};QZ.res[QZ.i]=good;wrongMark(QZ.kind,q.key,good);saveW();renderQuiz();
}
function finishQuiz(){
  QZ.done=true;const lg=loadJ(K_LOG,{});(lg[QZ.kind]=lg[QZ.kind]||[]).unshift({when:Date.now(),ok:QZ.res.filter(Boolean).length,tot:QZ.list.length});
  lg[QZ.kind]=lg[QZ.kind].slice(0,20);saveJ(K_LOG,lg);renderQuiz();
}
function tabClick(e){
  const sv=e.target.closest("[data-sv]");if(sv){if(QZ&&!QZ.done&&QZ.kind!==sv.dataset.sv)QZ=null;else if(QZ&&QZ.done)QZ=null;UI.view=sv.dataset.sv;saveUI();tabRender();return;}
  const mc=e.target.closest("[data-mc]");if(mc){UI.mapC=+mc.dataset.mc;saveUI();tabRender();return;}
  const go=e.target.closest("[data-go]");if(go){readGo(UI.mapC);return;}
  const li=e.target.closest(".st-map .st-scenes li");
  if(li){if(UI.hide&&!li.classList.contains("show")){li.classList.add("show");return;}readGo(UI.mapC,+li.dataset.a,+li.dataset.b);return;}
  const qc=e.target.closest("[data-qc]");if(qc){const k=UI.view==="qi"?"qiC":"qsC",n=+qc.dataset.qc;const a=UI[k]||[];
    UI[k]=a.includes(n)?a.filter(x=>x!==n):[...a,n].sort((x,y)=>x-y);saveUI();tabRender();return;}
  const qa=e.target.closest("[data-qa]");if(qa){const k=UI.view==="qi"?"qiC":"qsC",all=UI.view==="qi"?FO_CH:Array.from({length:22},(_,i)=>i+1),r=qa.dataset.qa;
    const mid=UI.view==="qi"?12:11;UI[k]=r==="all"?all.slice():r==="none"?[]:r==="a"?all.filter(x=>x<=mid):all.filter(x=>x>mid);saveUI();tabRender();return;}
  const qg=e.target.closest("[data-qg]");if(qg){const g=qg.dataset.qg;UI.qoG=UI.qoG.includes(g)?UI.qoG.filter(x=>x!==g):[...UI.qoG,g];saveUI();tabRender();return;}
  const op=e.target.closest("[data-op]");if(op&&QZ&&!QZ.ans){checkQuiz(+op.dataset.op);return;}
  const ok=e.target.closest("[data-ok]");if(ok&&QZ&&!QZ.ans){QZ.pick.push(+ok.dataset.ok);renderQuiz();return;}
  const pk=e.target.closest("[data-pk]");if(pk&&QZ&&!QZ.ans){const k=+pk.dataset.pk;QZ.pick=QZ.pick.slice(0,QZ.pick.indexOf(k));renderQuiz();return;}
  const b=e.target.closest("[data-qs]");if(!b)return;const a=b.dataset.qs;
  if(a==="start")startQuiz(UI.view,false);
  else if(a==="wrong")startQuiz(UI.view,true);
  else if(a==="check")checkQuiz();
  else if(a==="undo"){QZ.pick=[];renderQuiz();}
  else if(a==="next"){QZ.ans=null;QZ.pick=[];QZ.sel=null;QZ.w1=QZ.w2="";if(QZ.i+1<QZ.list.length){QZ.i++;renderQuiz();}else finishQuiz();window.scrollTo({top:0});}
  else if(a==="quit"||a==="setup"){QZ=null;tabRender();}
  else if(a==="retry"){const kind=QZ.kind,keys=QZ.list.filter((x,i)=>!QZ.res[i]);
    QZ={kind,list:keys.map(x=>kind==="qi"&&x.mode==="choice"?Object.assign({},x,makeOpts(FO_BY[x.key])):Object.assign({},x,x.sh?{sh:shuffle(x.sh)}:{})),i:0,res:[],pick:[],done:false};renderQuiz();}
  else if(a==="again")startQuiz(QZ.kind,false);
  else if(a==="read"){const q=QZ.list[QZ.i];
    if(QZ.kind==="qi"){const fo=FO_BY[q.key];readGo(fo.c,fo.v,fo.v);}
    else if(QZ.kind==="qo"){const L=L_BY[q.key];const m=String(L.r).match(/(\d+):(\d+)(?:[–-](\d+))?/);if(m)readGo(+m[1],+m[2],m[3]?+m[3]:+m[2]);}
    else readGo(+q.key);}
}
function tabChange(e){
  const t=e.target;
  if(t.id==="st-hide"){UI.hide=t.checked;saveUI();tabRender();}
  else if(t.id==="st-qn"){const k=UI.view==="qi"?"qiN":UI.view==="qo"?"qoN":"qsN";UI[k]=+t.value;saveUI();}
  else if(t.id==="st-qm"){UI.qiMode=t.value;saveUI();}
}
function readGo(c,v1,v2){
  const b=$('#tabs button[data-v="read"]');if(b)b.click();
  if(typeof readGoto==="function")readGoto(BK,c,v1,v2);
}
document.addEventListener("keydown",e=>{
  if(e.key!=="Enter"||e.isComposing||!QZ||QZ.ans)return;
  if(e.target&&(e.target.id==="st-w1"||e.target.id==="st-w2")){e.preventDefault();
    if(e.target.id==="st-w1"&&$("#st-w2")){$("#st-w2").focus();return;}checkQuiz();}
});
function hookTab(){
  if(typeof rvTab!=="function")return;
  const orig=rvTab;
  rvTab=function(t){const r=orig.apply(this,arguments);if(t==="st")tabRender();return r;};
}

/* =====================================================================
   ③ 천제고 모의고사 — 구조 문제 (window.EXX 로 본체와 연결)
   EX.si = [{key, opts, a}]       도입구 (4지선다)
   EX.so = [{key, sh}]            나열 순서
   답: EX.ans["exsi-i"] = 보기 번호, EX.ans["exso-i"] = "2,0,1,3"
   ===================================================================== */
function curEX(){try{return typeof EX!=="undefined"?EX:null;}catch(e){return null;}}
function exOrder(i){const X=curEX();const s=(X&&X.ans&&X.ans["exso-"+i])||"";return s===""?[]:s.split(",").map(Number);}
const EXX={
  make(ex){
    if(!on("exam")||+ex.level===4)return;   // 마스터(전문 쓰기)에는 구조 문제를 넣지 않음
    const chaps=ex.chaps||[];
    if(UI.exI>0){const pool=shuffle(FO.filter(x=>chaps.includes(x.c))).slice(0,UI.exI).sort((a,b)=>a.c-b.c||a.v-b.v);
      if(pool.length)ex.si=pool.map(fo=>Object.assign({key:fo.key},makeOpts(fo)));}
    if(UI.exO>0){const pool=shuffle(LISTS.filter(L=>listChOK(L,chaps))).slice(0,UI.exO);
      if(pool.length)ex.so=pool.map(L=>({key:L.id,sh:shuffle(L.it.map((_,i)=>i))}));}
  },
  meta(parts){
    if(EX.si&&EX.si.length)parts.push(`도입구 ${EX.si.length}문항`);
    if(EX.so&&EX.so.length)parts.push(`나열 순서 ${EX.so.length}문항`);
  },
  paper(){
    let out="";const g=!!EX.graded;
    if(EX.si&&EX.si.length){
      out+=`<div class="ex-sec"><div class="ex-sech"><span class="ex-badge st">구조 A</span>도입구<span class="muted">· ${EX.si.length}문항</span></div>
        <p class="ex-inst">빈칸에 들어갈 도입구를 고르시오.</p>`;
      EX.si.forEach((q,i)=>{const fo=FO_BY[q.key];if(!fo)return;const cur=EX.ans["exsi-"+i];
        out+=`<div class="rv-vc ex-q" data-q="si-${i}"><div class="rv-ref"><span class="ex-no">A-${i+1}</span>요한계시록 ${fo.ref}</div>
          <div class="rv-txt">${maskedVerse(fo)}</div>
          <div class="st-opts ex">${q.opts.map((o,k)=>`<label class="st-opt"><input type="radio" name="exsi-${i}" value="${k}"${String(cur)===String(k)?" checked":""}${g?" disabled":""}><i>${CIRC[k]}</i><span>${h(o)}</span></label>`).join("")}</div>
          <div id="exsi-${i}-r"></div></div>`;});
      out+=`</div>`;
    }
    if(EX.so&&EX.so.length){
      out+=`<div class="ex-sec"><div class="ex-sech"><span class="ex-badge st">구조 B</span>나열 순서<span class="muted">· ${EX.so.length}문항</span></div>
        <p class="ex-inst">본문에 나오는 순서대로 누르시오. (잘못 누르면 위 칸의 항목을 눌러 되돌립니다)</p>`;
      EX.so.forEach((q,i)=>{const L=L_BY[q.key];if(!L)return;
        out+=`<div class="rv-vc ex-q" data-q="so-${i}"><div class="rv-ref"><span class="ex-no">B-${i+1}</span>요한계시록 ${h(L.r)}</div>
          ${listPrompt(L)}<div class="st-exo" data-so="${i}">${orderUI(L.it,q.sh,exOrder(i),g)}</div><div id="exso-${i}-r"></div></div>`;});
      out+=`</div>`;
    }
    return out;
  },
  grade(R,commit,markQ){
    if(EX.si&&EX.si.length){let ok=0;
      EX.si.forEach((q,i)=>{const fo=FO_BY[q.key];if(!fo)return;const u=EX.ans["exsi-"+i];const good=u!=null&&+u===q.a;if(good)ok++;
        markQ("si-"+i,!good);
        $$(`#ex-body input[name="exsi-${i}"]`).forEach(r=>{r.disabled=true;const l=r.closest(".st-opt");if(l){l.classList.toggle("right",+r.value===q.a);l.classList.toggle("wrong",!good&&r.checked);}});
        const el=document.getElementById(`exsi-${i}-r`);
        if(el)el.innerHTML=good?`<div class="ex-ok">✅ 정답</div>`:`<div class="rv-wl">❌ 오답</div><div class="rv-ans">정답: ${h(q.opts[q.a])}</div>`;
        if(commit)wrongMark("qi",q.key,good);});
      R.parts.push({k:"si",lab:"구조 A",name:"도입구",ok,tot:EX.si.length,unit:"문항",score:Math.round(ok/EX.si.length*100)});
    }
    if(EX.so&&EX.so.length){let ok=0;
      EX.so.forEach((q,i)=>{const L=L_BY[q.key];if(!L)return;const p=exOrder(i);const good=p.length===L.it.length&&p.every((k,j)=>k===j);if(good)ok++;
        markQ("so-"+i,!good);
        const box=$(`#ex-body .st-exo[data-so="${i}"]`);if(box)box.innerHTML=orderUI(L.it,q.sh,p,true);
        const el=document.getElementById(`exso-${i}-r`);
        if(el)el.innerHTML=good?`<div class="ex-ok">✅ 정답</div>`:`<div class="rv-wl">❌ 오답</div><div class="rv-ans">정답: ${L.it.map((t,j)=>CIRC[j]+" "+h(t)).join("  ")}</div>`;
        if(commit)wrongMark("qo",q.key,good);});
      R.parts.push({k:"so",lab:"구조 B",name:"나열 순서",ok,tot:EX.so.length,unit:"문항",score:Math.round(ok/EX.so.length*100)});
    }
    if(commit&&((EX.si&&EX.si.length)||(EX.so&&EX.so.length)))saveW();
  },
  print(){
    let out="";
    if(EX.si&&EX.si.length){
      out+=`<div class="xp-sec">구조 A. 도입구 <small>${EX.si.length}문항 · 빈칸에 들어갈 도입구의 번호를 쓰시오</small></div>`;
      EX.si.forEach((q,i)=>{const fo=FO_BY[q.key];if(!fo)return;
        out+=`<div class="xp-q xp-blk"><span class="xp-no">${i+1})</span><span class="xp-ref">${fo.ref}</span>${maskedVerse(fo).replace(/<span class="st-blank">［ \? ］<\/span>/g,'<span class="xp-bl" style="width:4.2em"></span>')}
          <div class="st-xopts">${q.opts.map((o,k)=>`${CIRC[k]} ${h(o)}`).join("&nbsp;&nbsp;&nbsp;")} &nbsp;&nbsp;답 (&nbsp;&nbsp;&nbsp;&nbsp;)</div></div>`;});
    }
    if(EX.so&&EX.so.length){
      out+=`<div class="xp-sec">구조 B. 나열 순서 <small>${EX.so.length}문항 · 본문 순서대로 기호를 쓰시오</small></div>`;
      EX.so.forEach((q,i)=>{const L=L_BY[q.key];if(!L)return;
        let ctx=h(L.t||"");
        if(L.p){const c=chOf(L.r),v=+L.r.split(":")[1],t=vt(c,v),k=t.indexOf(L.p);
          ctx=k<0?"":h(t.slice(0,k))+'<span class="xp-bl" style="width:5em"></span>'+h(t.slice(k+L.p.length));}
        out+=`<div class="xp-q"><span class="xp-no">${i+1})</span><span class="xp-ref">${h(L.r)}</span>${ctx}
          <div class="st-xopts">${q.sh.map((k,n)=>`${LET[n]}. ${h(L.it[k])}`).join("&nbsp;&nbsp;&nbsp;")}</div>
          <div class="st-xopts">순서: ${L.it.map(()=>"____").join(" → ")}</div></div>`;});
    }
    return out;
  },
  key(){
    let out="";
    if(EX.si&&EX.si.length){out+=`<div class="xp-sec">구조 A. 도입구</div><div class="xp-cols">`;
      EX.si.forEach((q,i)=>{const fo=FO_BY[q.key];if(!fo)return;out+=`<div class="xp-q"><span class="xp-no">${i+1})</span><span class="xp-ref">${fo.ref}</span>${CIRC[q.a]} <u>${h(q.opts[q.a])}</u></div>`;});
      out+=`</div>`;}
    if(EX.so&&EX.so.length){out+=`<div class="xp-sec">구조 B. 나열 순서</div><div class="xp-cols">`;
      EX.so.forEach((q,i)=>{const L=L_BY[q.key];if(!L)return;
        out+=`<div class="xp-q"><span class="xp-no">${i+1})</span><span class="xp-ref">${h(L.r)}</span>${L.it.map((t,j)=>LET[q.sh.indexOf(j)]).join("→")} <small>(${L.it.map(h).join("·")})</small></div>`;});
      out+=`</div>`;}
    return out;
  }
};
function hookExam(){
  window.EXX=EXX;
  const body=$("#ex-body");
  if(body){
    body.addEventListener("change",e=>{const r=e.target;const X=curEX();if(!r.name||!/^exsi-\d+$/.test(r.name)||!X||X.graded)return;
      EX.ans[r.name]=r.value;if(typeof exSaveCur==="function")exSaveCur();});
    body.addEventListener("click",e=>{const box=e.target.closest(".st-exo");const X=curEX();if(!box||!X||X.graded)return;
      const i=+box.dataset.so,q=EX.so&&EX.so[i];if(!q)return;const L=L_BY[q.key];let p=exOrder(i);
      const ok=e.target.closest("[data-ok]"),pk=e.target.closest("[data-pk]");
      if(ok)p.push(+ok.dataset.ok);else if(pk)p=p.slice(0,p.indexOf(+pk.dataset.pk));else return;
      EX.ans["exso-"+i]=p.join(",");if(typeof exSaveCur==="function")exSaveCur();box.innerHTML=orderUI(L.it,q.sh,p,false);});
  }
  // 세부 설정 칸
  const adv=$("#ex-setup details.ex-adv");
  if(adv&&!$("#st-extc")){
    const d=document.createElement("div");d.className="ex-tcard";d.id="st-extc";
    d.innerHTML=`<div class="ex-th"><span class="ex-badge st">구조</span>구조 문제 <small class="muted" style="font-weight:600">· 학습 도우미</small></div>
      <p class="ex-tdesc">출제 범위의 장에서 도입구(4지선다)와 나열 순서 문제를 냅니다. 0문항이면 내지 않습니다.</p>
      <div class="row"><div class="sel" style="max-width:160px"><label class="fld">도입구</label><select id="st-exi">${[0,3,5,10].map(x=>`<option value="${x}">${x}문항</option>`).join("")}</select></div>
        <div class="sel" style="max-width:160px"><label class="fld">나열 순서</label><select id="st-exo">${[0,2,3,5].map(x=>`<option value="${x}">${x}문항</option>`).join("")}</select></div></div>`;
    adv.appendChild(d);
    d.addEventListener("change",e=>{if(e.target.id==="st-exi")UI.exI=+e.target.value;else if(e.target.id==="st-exo")UI.exO=+e.target.value;else return;
      saveUI();if(typeof exSetupInfo==="function")exSetupInfo();});
  }
  if(typeof exSetupInfo==="function"){
    const orig=exSetupInfo;
    exSetupInfo=function(){const r=orig.apply(this,arguments);
      try{const box=$("#st-extc");if(box){box.hidden=!on("exam");$("#st-exi").value=String(UI.exI);$("#st-exo").value=String(UI.exO);}
        const sp=$("#ex-range-info span");const ms=(()=>{try{return +EXO.level===4;}catch(e){return false;}})();if(on("exam")&&sp&&(UI.exI||UI.exO)&&!ms){const a=[];if(UI.exI)a.push(`도입구 ${UI.exI}`);if(UI.exO)a.push(`나열 순서 ${UI.exO}`);sp.textContent+=` · 구조 ${a.join(" · ")}`;}
      }catch(e){}
      return r;};
  }
}

/* =====================================================================
   켜기·끄기 반영
   ===================================================================== */
function applyAll(){
  try{stReadApply();}catch(e){}
  try{mountTab();}catch(e){console.warn(e);}
  try{if($("#ex-setup")&&!$("#ex-setup").hidden&&typeof exSetupInfo==="function")exSetupInfo();else{const b=$("#st-extc");if(b)b.hidden=!on("exam");}}catch(e){}
}
function injectCSS(){
  if($("#st-css"))return;
  const s=document.createElement("style");s.id="st-css";
  s.textContent=`
  .st-f{border-radius:4px;padding:0 1px;-webkit-box-decoration-break:clone;box-decoration-break:clone}
  .st-f.v-bn{background:#DDEBF8;color:#1C4C78;font-weight:700}
  .st-f.v-bm{background:#DCF0E2;color:#1B5E3E;font-weight:700}
  .st-f.v-dn{background:#FBE7D1;color:#924C0E;font-weight:700}
  .st-f.l-nd{color:#6E36A8;font-weight:700;box-shadow:inset 0 -2px 0 #CDB0EA;border-radius:0}
  .st-f.l-dn{color:#AE2D66;font-weight:700;box-shadow:inset 0 -2px 0 #F0B5CF;border-radius:0}
  .st-f.l-ih{color:#7A5A1E;font-weight:700;box-shadow:inset 0 -2px 0 #D9BD7F;border-radius:0}
  .st-f.l-x{font-weight:700;box-shadow:inset 0 -2px 0 #CFD6CC;border-radius:0}
  .st-mid{color:var(--muted);font-size:.9em}
  .st-li{box-shadow:inset 0 -2px 0 #D9BD7F}
  .st-li::before{content:attr(data-n);font-size:.6em;font-weight:800;color:#9A7B33;vertical-align:super;margin-right:1px;font-family:var(--font-ui)}
  .st-q{quotes:"“" "”";color:#3E4A42}
  .st-top{margin:-.2rem 0 .7rem}
  .st-legend{display:flex;flex-wrap:wrap;gap:.3rem .45rem;align-items:center;font-size:.72rem;margin-bottom:.5rem;color:var(--muted)}
  .st-legend .st-f{padding:.05rem .3rem}
  .st-lgx{margin-left:auto;border:none;background:none;color:var(--muted);font-size:.9rem;padding:.1rem .3rem;cursor:pointer}
  .st-card{border:1px solid #E4DCC6;background:#FBF8EF;border-radius:12px;padding:.1rem .8rem}
  .st-card summary{display:flex;align-items:center;gap:.5rem;padding:.55rem 0;cursor:pointer;list-style:none;font-size:.9rem}
  .st-card summary::-webkit-details-marker{display:none}
  .st-card .st-n{font-size:.74rem;color:var(--muted)}
  .st-card .st-tg{margin-left:auto;font-size:.75rem;color:#9A7B33;font-weight:700}
  .st-card .st-tg::after{content:"펼치기 ▾"}.st-card[open] .st-tg::after{content:"접기 ▴"}
  .st-flow{font-size:.8rem;line-height:1.65;color:#5F5233;background:#F3ECDA;border-radius:8px;padding:.45rem .6rem;margin-bottom:.5rem}
  .st-scenes{list-style:none;margin:0;padding:0}
  .st-scenes li{display:flex;gap:.55rem;padding:.5rem .1rem;border-top:1px dashed #E4DCC6;cursor:pointer}
  .st-scenes li:first-child{border-top:none}
  .st-no{flex:none;width:1.45rem;height:1.45rem;border-radius:50%;background:#9A7B33;color:#fff;font-size:.78rem;font-weight:800;display:flex;align-items:center;justify-content:center;margin-top:.1rem}
  .st-rg{font-size:.76rem;color:#6E5A2C;font-weight:700;margin-bottom:.1rem}
  .st-op{font-weight:700;color:var(--ink)}
  .st-tx{font-size:.86rem;line-height:1.6}
  .st-who{font-size:.72rem;color:var(--muted);margin-top:.1rem}
  .st-cfoot{display:flex;gap:.4rem;flex-wrap:wrap;padding:.4rem 0 .65rem;border-top:1px dashed #E4DCC6}
  .st-sh{display:flex;align-items:flex-start;gap:.45rem;margin:.75rem 0 .3rem;padding:.35rem .55rem;background:#FBF8EF;border-left:3px solid #9A7B33;border-radius:6px;font-size:.78rem;line-height:1.55}
  .st-sh .st-no{width:1.2rem;height:1.2rem;font-size:.68rem;margin:.1rem 0 0}
  .st-shop{font-weight:700;margin-right:.35rem}
  .st-shtx{color:#5F5233}
  .rv-seg.st5 button{font-size:.78rem;padding:.55rem .1rem}
  .st-seg{display:flex;flex-wrap:wrap;gap:.3rem;margin:-.3rem 0 .8rem}
  .st-seg button{flex:1 0 auto;border:1px solid var(--line);background:#fff;border-radius:999px;padding:.4rem .6rem;font-size:.8rem;font-weight:700;color:var(--muted);cursor:pointer}
  .st-seg button.on{background:#9A7B33;border-color:#9A7B33;color:#fff}
  .st-map.hide .st-scenes li:not(.show) .st-tx,.st-map.hide .st-scenes li:not(.show) .st-who{color:transparent;background:#EFE8D6;border-radius:6px;user-select:none}
  .st-map.hide .st-scenes li:not(.show) .st-q{color:transparent}
  .st-scenes.big .st-tx{font-size:.92rem}
  .st-sub{font-size:.78rem;font-weight:800;color:#6E5A2C;margin:.9rem 0 .35rem}
  .st-fchips{display:flex;flex-wrap:wrap;gap:.35rem}
  .st-fchips>span{font-size:.8rem;background:#fff;border:1px solid var(--line);border-radius:8px;padding:.2rem .45rem}
  .st-fchips b,.st-lrow b,.st-vrow b,.st-rrow b,.st-col b{font-size:.72rem;color:#6E5A2C;margin-right:.3rem}
  .st-lrow{font-size:.86rem;padding:.3rem 0;border-top:1px dashed var(--line);display:flex;flex-wrap:wrap;gap:.15rem .5rem;align-items:baseline}
  .st-lrow u{text-decoration:none;font-weight:800;color:#9A7B33}
  .st-tip{font-size:.8rem;line-height:1.65;background:#FBF8EF;border-radius:8px;padding:.45rem .6rem;margin:0 0 .6rem;color:#5F5233}
  .st-rrow{display:flex;gap:.5rem;font-size:.85rem;line-height:1.6;padding:.4rem 0;border-top:1px dashed var(--line)}
  .st-rrow b{flex:none;min-width:4.6rem}
  .st-cols{display:grid;grid-template-columns:1fr 1fr;gap:.6rem}
  .st-col{font-size:.82rem;line-height:1.9}
  .st-colh{font-weight:800;margin-bottom:.2rem}.st-colh small{font-weight:600;color:var(--muted)}
  .st-vrow{display:flex;gap:.5rem;padding:.35rem 0;border-top:1px dashed var(--line);align-items:baseline}
  .st-vrow>b{flex:none;width:2.4rem}
  .st-vrow>div{display:flex;flex-wrap:wrap;gap:.3rem}
  .st-vchip{font-size:.78rem;white-space:nowrap}.st-vchip i{font-style:normal;color:var(--muted);font-size:.68rem;margin-right:.15rem}
  .st-vtxt{line-height:1.85}
  .st-blank{display:inline-block;color:#5B5BD6;font-weight:800;background:#EEEEFC;border-radius:6px;padding:0 .3rem;margin:0 .1rem}
  .st-opts{display:grid;gap:.4rem;margin-top:.7rem}
  .st-opts .st-opt{display:flex;align-items:center;gap:.5rem;text-align:left;border:1px solid var(--line);background:#fff;border-radius:10px;padding:.6rem .7rem;font-size:.95rem;cursor:pointer;color:var(--ink);font-family:var(--font-scr)}
  .st-opt i{font-style:normal;color:var(--muted);font-weight:700}
  .st-opt input{margin:0}
  .st-opt.right{border-color:var(--green);background:#F1F8F3}
  .st-opt.wrong{border-color:var(--red);background:#FFF5F5}
  .st-opts.ex{grid-template-columns:1fr 1fr}
  @media (max-width:420px){.st-opts.ex{grid-template-columns:1fr}}
  .st-ans,.st-pool{display:flex;flex-wrap:wrap;gap:.35rem;margin-top:.6rem}
  .st-ans{min-height:2.6rem;border:1.5px dashed #C9C9EF;border-radius:10px;padding:.35rem;background:#FAFAFF}
  .st-ans.big,.st-pool.big{flex-direction:column}
  .st-ph{font-size:.78rem;color:var(--muted);align-self:center;padding:0 .3rem}
  .st-chip{border:1px solid var(--line);background:#fff;border-radius:9px;padding:.45rem .65rem;font-size:.92rem;cursor:pointer;color:var(--ink);font-family:var(--font-scr);text-align:left;line-height:1.45}
  .st-chip.on{background:#EEEEFC;border-color:#C9C9EF}
  .st-chip i{font-style:normal;font-weight:800;color:#5B5BD6;margin-right:.35rem}
  .st-chip:disabled{cursor:default;opacity:.85}
  .st-wrow{display:flex;gap:.4rem;margin-top:.7rem}
  .st-wrow input{flex:1;min-width:0;font-size:16px;padding:.55rem .7rem;border:1px solid var(--line);border-radius:10px}
  .st-fb{margin-top:.7rem;border-radius:10px;padding:.6rem .7rem;font-size:.88rem;line-height:1.65}
  .st-fb.ok{background:#F1F8F3;border:1px solid #CFE6D6}.st-fb.ng{background:#FFF5F5;border:1px solid #F0CCCC}
  .st-fbv{font-size:.82rem;color:#4A544D;margin-top:.35rem;font-family:var(--font-scr)}
  .st-fbl{margin-top:.3rem;display:flex;flex-wrap:wrap;gap:.2rem .5rem}
  .st-fbo{margin:.4rem 0 0;padding-left:1.2rem;font-size:.82rem}
  .st-flowh{font-size:.76rem;color:var(--muted)}
  .st-ptitle{font-weight:700;font-size:.95rem}
  .st-rlist{font-size:.84rem;line-height:1.8;margin-top:.6rem}.st-rlist .ng{color:var(--red)}
  .ex-badge.st{background:#9A7B33}
  .st-sw{display:flex;align-items:flex-start;gap:.65rem;padding:.55rem 0;border-top:1px dashed var(--line);cursor:pointer}
  .st-sw input{position:absolute;opacity:0;pointer-events:none}
  .st-sw i{flex:none;width:2.4rem;height:1.4rem;border-radius:999px;background:#D5DAD2;position:relative;transition:.15s;margin-top:.1rem}
  .st-sw i::after{content:"";position:absolute;top:.15rem;left:.15rem;width:1.1rem;height:1.1rem;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.2);transition:.15s}
  .st-sw input:checked+i{background:var(--green)}
  .st-sw input:checked+i::after{left:1.15rem}
  .st-sw input:focus-visible+i{outline:2px solid #5B5BD6;outline-offset:2px}
  .st-sw span{display:flex;flex-direction:column;font-size:.9rem}
  .st-sw small{font-size:.76rem;color:var(--muted);line-height:1.5}
  .st-sw.off{opacity:.45}
  .st-master{border-top:none;padding-top:.2rem}
  .st-sg{font-size:.72rem;font-weight:800;color:#9A7B33;margin:.7rem 0 .1rem;letter-spacing:.02em}
  .st-flash{box-shadow:0 0 0 3px #E8D9B0}
  .st-xopts{font-size:.86em;margin-top:.15rem}
  `;
  document.head.appendChild(s);
}

/* ---------------- 시작 ---------------- */
function init(){
  injectCSS();
  mountSettings();
  hookRead();
  hookTab();
  hookExam();
  applyAll();
  // 새로고침 직후 채점된 모의고사를 보고 있었다면 구조 문제 결과까지 다시 그린다
  try{const X=curEX();if(X&&(X.si||X.so)&&$("#v-exam")&&$("#v-exam").classList.contains("on")&&typeof exRenderPaper==="function"&&!$("#ex-paper").hidden)exRenderPaper();}catch(e){}
}
window.StudyTools={features:F,data:D,refresh:applyAll,goTab,goSettings};
try{init();}catch(e){console.warn("학습 도우미 시작 오류",e);}
})();
