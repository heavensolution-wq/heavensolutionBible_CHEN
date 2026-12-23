/* =====================================================================
   Godday Bible Light — 📌 주요성구 탭 (keyverses.js)
   자료는 keyverses-data.js (window.KV_DATA)
   · 주제별 보기 / 찾기(장절·낱말) / 본문 가리기(외우기) / 읽기 화면으로 가기
   · 저장: ub_kv_ui (고른 주제·가리기 상태)
   ===================================================================== */
(function(){
"use strict";
const D=window.KV_DATA;if(!D||!D.topics)return;
const K_UI="ub_kv_ui";
const $q=s=>document.querySelector(s),$$q=s=>Array.from(document.querySelectorAll(s));
const h=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const loadJ=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v;}catch(e){return d;}};
const saveJ=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
const UI=Object.assign({topic:"all",hide:false,q:""},loadJ(K_UI,{}));
const saveUI=()=>saveJ(K_UI,{topic:UI.topic,hide:UI.hide});
const TOTAL=D.topics.reduce((s,t)=>s+t.v.length,0);
const norm=s=>String(s||"").replace(/\s/g,"");
const shown=new Set();   // 가리기 모드에서 펼친 구절

/* ---------- 탭과 화면 붙이기 ---------- */
function mount(){
  const nav=$q("#tabs");if(!nav)return false;
  if(!nav.querySelector('button[data-v="keyv"]')){
    const b=document.createElement("button");b.dataset.v="keyv";b.innerHTML='<span class="ic">📌</span>주요성구';
    const rd=nav.querySelector('button[data-v="read"]');if(rd)rd.after(b);else nav.prepend(b);
  }
  if(!$q("#v-keyv")){
    const sec=document.createElement("section");sec.className="view";sec.id="v-keyv";
    const rv=$q("#v-read");(rv&&rv.parentNode?rv.parentNode:document.querySelector("main")||document.body).appendChild(sec);
    sec.innerHTML=`<div class="card kv-head">
        <h2><span class="dot"></span>주요성구 <span class="muted kv-cnt">${D.topics.length}개 주제 · ${TOTAL}구절</span></h2>
        <div class="kv-search"><input type="search" id="kv-q" placeholder="장절이나 낱말로 찾기  예) 요6:63 · 비유 · 씨" autocomplete="off"></div>
        <div class="kv-topics" id="kv-topics"></div>
        <div class="kv-opts"><label class="toggle"><input type="checkbox" id="kv-hide"> 본문 가리기 (외우기 · 누르면 보임)</label>
          <span class="kv-open" id="kv-open"></span></div>
      </div><div id="kv-list"></div>`;
    sec.addEventListener("click",onClick);
    sec.querySelector("#kv-q").addEventListener("input",e=>{UI.q=e.target.value;renderList();});
    sec.querySelector("#kv-hide").addEventListener("change",e=>{UI.hide=e.target.checked;shown.clear();saveUI();renderList();});
  }
  return true;
}
/* ---------- 그리기 ---------- */
function renderTopics(){
  const box=$q("#kv-topics");if(!box)return;
  box.innerHTML=`<button type="button" data-kt="all" class="${UI.topic==="all"?"on":""}">전체 <small>${TOTAL}</small></button>`+
    D.topics.map((t,i)=>`<button type="button" data-kt="${i}" class="${String(UI.topic)===String(i)?"on":""}">${h(t.t)} <small>${t.v.length}</small></button>`).join("");
}
function mark(text,q){
  if(!q)return h(text);
  // 띄어쓰기를 무시하고 찾은 낱말을 표시
  const n=norm(q);if(!n)return h(text);
  const map=[];let flat="";for(let i=0;i<text.length;i++){if(!/\s/.test(text[i])){map.push(i);flat+=text[i];}}
  const hits=[];let k=0;while((k=flat.indexOf(n,k))>=0){hits.push([map[k],map[k+n.length-1]+1]);k+=n.length;}
  if(!hits.length)return h(text);
  let out="",p=0;hits.forEach(([s,e])=>{out+=h(text.slice(p,s))+`<mark class="kv-m">${h(text.slice(s,e))}</mark>`;p=e;});
  return out+h(text.slice(p));
}
function match(item,q){
  if(!q)return true;const n=norm(q);
  return norm(item[1]).includes(n)||norm(item[6]).includes(n)||(window.META&&META[item[2]]&&norm(META[item[2]].name+item[3]+":"+item[4]).includes(n));
}
function renderList(){
  const box=$q("#kv-list");if(!box)return;
  const q=(UI.q||"").trim();
  const tops=D.topics.map((t,i)=>({t,i})).filter(x=>UI.topic==="all"||String(UI.topic)===String(x.i));
  let n=0;
  const html=tops.map(({t,i})=>{
    const items=t.v.filter(it=>match(it,q));n+=items.length;if(!items.length)return "";
    return `<div class="card kv-topic"><div class="kv-th"><b>&lt;${h(t.t)}&gt;</b><span>${items.length}${q?` / ${t.v.length}`:""}구절</span></div>
      ${items.map(it=>{const key=it[0];const hid=UI.hide&&!shown.has(key);
        return `<div class="kv-item${hid?" hid":""}" data-kn="${key}">
          <div class="kv-ref"><span class="kv-no">${key}.</span><span class="kv-r">${mark(it[1],q)}</span>
            <button type="button" class="iconbtn kv-go" data-kgo="${key}" title="읽기 화면에서 보기">📖</button></div>
          <div class="kv-txt">${hid?`<span class="kv-ph">눌러서 본문 보기</span>`:mark(it[6],q)}</div></div>`;}).join("")}</div>`;
  }).join("");
  box.innerHTML=html||`<div class="card"><div class="empty">찾는 구절이 없습니다.</div></div>`;
  const op=$q("#kv-open");if(op)op.textContent=q?`찾은 구절 ${n}개`:"";
}
function render(){if(!mount())return;$q("#kv-hide").checked=!!UI.hide;renderTopics();renderList();}
/* ---------- 동작 ---------- */
const byNo={};D.topics.forEach(t=>t.v.forEach(it=>byNo[it[0]]=it));
function onClick(e){
  const kt=e.target.closest("[data-kt]");if(kt){UI.topic=kt.dataset.kt==="all"?"all":+kt.dataset.kt;saveUI();renderTopics();renderList();window.scrollTo({top:0});return;}
  const go=e.target.closest("[data-kgo]");if(go){const it=byNo[go.dataset.kgo];if(!it)return;
    const rb=$q('#tabs button[data-v="read"]');if(rb)rb.click();
    if(typeof readGoto==="function")readGoto(it[2],it[3],it[4],it[5]);else if(typeof gotoChap==="function")gotoChap(it[2],it[3]);return;}
  const item=e.target.closest(".kv-item.hid");if(item){shown.add(+item.dataset.kn);renderList();}
}
function init(){
  if(!mount())return;
  const nav=$q("#tabs");
  nav.addEventListener("click",e=>{const b=e.target.closest('button[data-v="keyv"]');if(b)setTimeout(render,0);});
  const css=document.createElement("style");css.id="kv-css";
  css.textContent=`
  .kv-cnt{font-size:.8rem;font-weight:600}
  .kv-search input{width:100%;font-size:16px;padding:.6rem .75rem;border:1px solid var(--line,#ddd);border-radius:10px;margin:.2rem 0 .6rem;box-sizing:border-box}
  .kv-topics{display:flex;flex-wrap:wrap;gap:.35rem}
  .kv-topics button{border:1px solid var(--line,#ddd);background:#fff;border-radius:999px;padding:.35rem .7rem;font-size:.84rem;font-weight:700;color:#4A544D;cursor:pointer}
  .kv-topics button small{color:var(--muted,#888);font-weight:600}
  .kv-topics button.on{background:var(--green,#2F5D46);border-color:var(--green,#2F5D46);color:#fff}
  .kv-topics button.on small{color:#DDE9E2}
  .kv-opts{display:flex;align-items:center;gap:.6rem;margin-top:.7rem;flex-wrap:wrap}
  .kv-open{margin-left:auto;font-size:.8rem;color:var(--muted,#888)}
  .kv-th{display:flex;align-items:baseline;gap:.5rem;padding-bottom:.4rem;border-bottom:2px solid #F3D3E0;margin-bottom:.2rem}
  .kv-th b{font-size:1rem;color:#B0306A}.kv-th span{font-size:.78rem;color:var(--muted,#888)}
  .kv-item{padding:.6rem 0;border-top:1px dashed var(--line,#e5e5e5)}
  .kv-item:first-of-type{border-top:none}
  .kv-ref{display:flex;align-items:center;gap:.35rem}
  .kv-no{color:var(--muted,#888);font-size:.8rem;font-weight:700;min-width:2.1rem}
  .kv-r{font-weight:800;font-size:.95rem}
  .kv-go{margin-left:auto}
  .kv-txt{font-family:var(--font-scr,inherit);font-size:1rem;line-height:1.75;margin:.15rem 0 0 2.45rem;word-break:keep-all}
  .kv-item.hid{cursor:pointer}
  .kv-ph{display:inline-block;color:var(--muted,#999);font-size:.82rem;background:#F2F0EA;border-radius:6px;padding:.15rem .5rem}
  .kv-m{background:#FFF27A;border-radius:3px;padding:0 1px}
  @media (max-width:420px){.kv-txt{margin-left:0}}`;
  document.head.appendChild(css);
  if($q("#v-keyv.on"))render();
}
window.KeyVerses={render};
try{init();}catch(e){console.warn("주요성구",e);}
})();
