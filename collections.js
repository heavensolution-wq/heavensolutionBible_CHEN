/* =====================================================================
   Godday Bible — 📂 성구 모음 (collections.js)
   가름끈(한 절씩 쌓이는 목록)은 그대로 두고, 주제별 '모음'을 따로 만든다.
   · 모음 여러 개 (이름·메모), 모음 순서 바꾸기
   · 모음 안: 성구(한 절 또는 범위)와 소제목을 원하는 순서로, 성구마다 메모
   · 넣는 법: 성구 직접 입력(여러 개 한 번에: 요 3:16, 롬 8:28~30) / 가름끈에서 가져오기 /
             읽기 탭 '성구 모아 보기'의 📂 모음에 넣기
   · 모음 복사, 시험지에 담기, 성구 누르면 읽기 화면으로
   · 저장: ub_col  [{id,name,memo,ts,items:[{id,t:"v",a,c,v,c2,v2,note}|{id,t:"h",h}]}]  (동기화·백업 포함)
   ===================================================================== */
(function(){
"use strict";
const K="ub_col";
const loadJ=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v;}catch(e){return d;}};
const h=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const say=m=>{try{toast(m);}catch(e){}};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
let COL=loadJ(K,[]);if(!Array.isArray(COL))COL=[];
const store=()=>{try{localStorage.setItem(K,JSON.stringify(COL));}catch(e){say("저장 공간이 부족합니다");}};
const nm=a=>(META[a]&&META[a].name)||a, sh=a=>(META[a]&&META[a].abbr)||a;
const find=id=>COL.find(c=>c.id===id);

/* ---------- 성구 ---------- */
function refPart(it){
  if(it.c===it.c2)return `${it.c}:${it.v}${it.v2!==it.v?"~"+it.v2:""}`;
  return `${it.c}:${it.v}~${it.c2}:${it.v2}`;
}
const fullRef=it=>nm(it.a)+" "+refPart(it), shortRef=it=>sh(it.a)+" "+refPart(it);
function verses(it){
  const out=[];const bk=BIBLE&&BIBLE[it.a];if(!bk)return out;
  for(let c=it.c;c<=it.c2;c++){const ch=bk.chapters[c-1]||[];const from=c===it.c?it.v:1,to=c===it.c2?it.v2:ch.length;
    for(let v=from;v<=to;v++)if(ch[v-1])out.push([c,v,ch[v-1]]);}
  return out;
}
function groupToItem(g){const f=g.items[0],l=g.items[g.items.length-1];
  return {id:uid(),t:"v",a:g.a,c:f[0],v:f[1],c2:l[0],v2:l[1],note:""};}
function parse(raw){
  if(typeof window.parseRefs!=="function")return {items:[],bad:[{bad:raw,why:"성구 해석 기능을 찾을 수 없음"}]};
  const r=window.parseRefs(raw);return {items:r.groups.map(groupToItem),bad:r.bad};
}

/* ---------- 탭과 화면 ---------- */
const nav=document.getElementById("tabs");if(!nav)return;
if(!nav.querySelector('button[data-v="col"]')){
  const b=document.createElement("button");b.dataset.v="col";b.innerHTML='<span class="ic">📂</span>성구 모음';
  const after=nav.querySelector('button[data-v="mark"]');if(after)after.after(b);else nav.appendChild(b);
}
let sec=document.getElementById("v-col");
if(!sec){sec=document.createElement("section");sec.className="view";sec.id="v-col";
  const ref=document.getElementById("v-mark");(ref&&ref.parentNode?ref.parentNode:document.querySelector("main")).insertBefore(sec,ref?ref.nextSibling:null);}

const UI={open:null,reorder:false,edit:null,note:null,arm:null,ren:false,pickFav:false};
function render(){
  COL=loadJ(K,[]);if(!Array.isArray(COL))COL=[];
  if(UI.open&&!find(UI.open))UI.open=null;
  sec.innerHTML=UI.open?detailHTML(find(UI.open)):listHTML();
  const f=sec.querySelector(".cl-autofocus");if(f){f.focus();if(f.select)f.select();}
}
function listHTML(){
  let x=`<div class="card"><h2><span class="dot"></span>성구 모음 <span class="pill">${COL.length}개</span></h2>
    <p class="muted cl-help">주제별로 성구를 모으고 <b>순서를 직접 정해요</b>. 가름끈은 그대로 두고 따로 모읍니다.</p>
    <form class="cl-row" id="cl-newf"><input id="cl-name" placeholder="새 모음 이름  예) 믿음 · 새 언약 · 설교 준비" autocomplete="off" maxlength="40">
      <button class="btn sm" type="submit">＋ 만들기</button></form>
    ${COL.length>1?`<div class="cl-tools"><button type="button" class="btn ${UI.reorder?"gold":"ghost"} sm" data-k="reorder">${UI.reorder?"✓ 순서 바꾸기 끝":"↕ 모음 순서 바꾸기"}</button></div>`:""}</div>`;
  if(!COL.length)return x+`<div class="card"><div class="empty"><span class="big">📂</span>아직 모음이 없습니다.<br>위에서 이름을 적고 <b>＋ 만들기</b>를 눌러 시작하세요.</div></div>`;
  x+=COL.map((c,i)=>{const vs=c.items.filter(it=>it.t==="v");
    return `<div class="card cl-card" data-open="${c.id}"><div class="cl-ct"><b>📂 ${h(c.name)}</b><span class="cl-n">성구 ${vs.length}개</span>
      ${UI.reorder?`<span class="cl-ctl"><button type="button" class="iconbtn" data-cm="${i}" data-d="-1" ${i?"":"disabled"}>↑</button><button type="button" class="iconbtn" data-cm="${i}" data-d="1" ${i<COL.length-1?"":"disabled"}>↓</button></span>`:`<span class="cl-arrow">›</span>`}</div>
      ${c.memo?`<div class="cl-pm">${h(c.memo)}</div>`:""}
      <div class="cl-prev">${vs.slice(0,8).map(it=>`<span>${h(shortRef(it))}</span>`).join("")}${vs.length>8?`<span>…</span>`:""}${vs.length?"":`<em>비어 있음</em>`}</div></div>`;}).join("");
  return x;
}
function detailHTML(c){
  const vs=c.items.filter(it=>it.t==="v");
  let x=`<div class="cl-top"><button type="button" class="btn ghost sm" data-k="back">‹ 모음 목록</button></div>
  <div class="card cl-dh">
    ${UI.ren?`<form class="cl-row" id="cl-renf"><input id="cl-rn" class="cl-autofocus" value="${h(c.name)}" maxlength="40"><button class="btn sm" type="submit">저장</button><button type="button" class="btn ghost sm" data-k="renx">취소</button></form>`
      :`<div class="cl-title"><h2><span class="dot"></span>${h(c.name)} <span class="pill">성구 ${vs.length}개</span></h2><button type="button" class="iconbtn" data-k="ren" title="이름 바꾸기">✏️</button></div>`}
    <textarea class="cl-memo" id="cl-memo" rows="1" placeholder="이 모음에 대한 메모 (선택)">${h(c.memo||"")}</textarea>
    <form class="cl-row" id="cl-addf"><input id="cl-q" placeholder="성구 넣기  예) 요 3:16, 롬 8:28~30" autocomplete="off" enterkeyhint="done"><button class="btn sm" type="submit">넣기</button></form>
    <div class="cl-tools">
      <button type="button" class="btn ghost sm" data-k="addh">＋ 소제목</button>
      <button type="button" class="btn ghost sm" data-k="fav">🔖 가름끈에서 가져오기</button>
      <button type="button" class="btn ghost sm" data-k="copy" ${vs.length?"":"disabled"}>📋 복사</button>
      <button type="button" class="btn ghost sm" data-k="test" ${vs.length?"":"disabled"}>✎ 시험지에 담기</button>
      <button type="button" class="btn ${UI.arm==="col"?"warn":"ghost"} sm" data-k="delcol">${UI.arm==="col"?"정말 지우기?":"🗑 모음 지우기"}</button>
    </div>
    ${UI.pickFav?favPickHTML(c):""}
  </div>`;
  if(!c.items.length)x+=`<div class="card"><div class="empty"><span class="big">✍️</span>성구를 넣어 보세요.<br>위 칸에 <b>요 3:16, 롬 8:28~30</b>처럼 여러 개를 한 번에 넣을 수 있어요.</div></div>`;
  c.items.forEach((it,i)=>{
    const ctl=`<span class="cl-ctl"><button type="button" class="iconbtn" data-mv="${i}" data-d="-1" ${i?"":"disabled"} title="위로">↑</button><button type="button" class="iconbtn" data-mv="${i}" data-d="1" ${i<c.items.length-1?"":"disabled"} title="아래로">↓</button>
      ${it.t==="v"?`<button type="button" class="iconbtn${it.note?" on":""}" data-note="${i}" title="메모">📝</button>`:`<button type="button" class="iconbtn" data-edh="${i}" title="고치기">✏️</button>`}
      <button type="button" class="iconbtn${UI.arm===it.id?" arm":""}" data-rm="${i}" title="빼기">${UI.arm===it.id?"빼기?":"✕"}</button></span>`;
    if(it.t==="h"){
      x+=UI.edit===it.id?`<form class="cl-h cl-row" data-hf="${i}"><input class="cl-autofocus" id="cl-hin" value="${h(it.h)}" maxlength="60" placeholder="소제목"><button class="btn sm" type="submit">확인</button></form>`
        :`<div class="cl-h"><b>${h(it.h)}</b>${ctl}</div>`;
      return;}
    const vv=verses(it),multi=vv.length>1,multiC=it.c!==it.c2;
    x+=`<div class="card cl-it"><div class="cl-ih"><button type="button" class="cl-ref" data-go="${i}" title="읽기 화면에서 보기">${h(fullRef(it))}</button>${ctl}</div>
      <div class="cl-txt">${vv.map(([cc,v,t])=>`<p>${multi?`<sup>${multiC?cc+":":""}${v}</sup>`:""}${h(t)}</p>`).join("")||`<p class="muted">본문을 찾을 수 없습니다</p>`}</div>
      ${UI.note===it.id?`<form class="cl-nf" data-nf="${i}"><textarea class="cl-autofocus" id="cl-nin" rows="2" placeholder="이 성구 메모">${h(it.note||"")}</textarea><div class="cl-row"><button class="btn sm" type="submit">메모 저장</button><button type="button" class="btn ghost sm" data-k="notex">닫기</button></div></form>`
        :(it.note?`<div class="cl-note">📝 ${h(it.note)}</div>`:"")}</div>`;
  });
  return x;
}
function favPickHTML(c){
  const F=(typeof fav!=="undefined"&&Array.isArray(fav))?fav:[];
  if(!F.length)return `<div class="cl-pick"><div class="muted">가름끈이 비어 있어요.</div></div>`;
  return `<div class="cl-pick"><div class="cl-row"><b>가름끈에서 고르기</b><button type="button" class="btn ghost sm" data-k="favall">모두 선택</button></div>
    <div class="cl-plist">${F.map((f,i)=>`<label><input type="checkbox" data-fi="${i}"><span class="r">${h(refLabel(f.a,f.c,f.v))}</span><span class="t">${h((getVerse(f.a,f.c,f.v)||"").slice(0,40))}</span></label>`).join("")}</div>
    <div class="cl-row"><button type="button" class="btn sm" data-k="favadd">고른 성구 넣기</button><button type="button" class="btn ghost sm" data-k="favx">닫기</button></div></div>`;
}

/* ---------- 동작 ---------- */
function move(arr,i,d){const j=i+d;if(j<0||j>=arr.length)return;const t=arr[i];arr[i]=arr[j];arr[j]=t;}
function textOf(c){
  const L=[`[${c.name}]`];if(c.memo)L.push(c.memo);
  c.items.forEach(it=>{
    if(it.t==="h"){L.push("","■ "+it.h);return;}
    const vv=verses(it);L.push("",fullRef(it));
    if(vv.length===1)L.push(vv[0][2]);else vv.forEach(([cc,v,t])=>L.push((it.c!==it.c2?cc+":":"")+v+" "+t));
    if(it.note)L.push("(메모: "+it.note+")");
  });
  return L.join("\n");
}
function copy(t){
  const ok=()=>say("복사했습니다");
  const fb=()=>{const ta=document.createElement("textarea");ta.value=t;ta.setAttribute("readonly","");ta.style.cssText="position:fixed;top:0;left:0;opacity:0";
    document.body.appendChild(ta);ta.select();ta.setSelectionRange(0,t.length);let r=false;try{r=document.execCommand("copy");}catch(e){}ta.remove();r?ok():say("복사하지 못했습니다");};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(ok,fb);else fb();
}
function addItems(c,items){c.items.push(...items);c.ts=Date.now();store();}
let armT=null;const arm=k=>{UI.arm=k;clearTimeout(armT);armT=setTimeout(()=>{UI.arm=null;render();},3000);};

sec.addEventListener("submit",e=>{
  e.preventDefault();const f=e.target;
  if(f.id==="cl-newf"){const n=f.querySelector("#cl-name").value.trim();if(!n){say("모음 이름을 적어 주세요");return;}
    const c={id:uid(),name:n,memo:"",items:[],ts:Date.now()};COL.unshift(c);store();UI.open=c.id;render();
    const q=sec.querySelector("#cl-q");if(q)q.focus();return;}
  const c=find(UI.open);if(!c)return;
  if(f.id==="cl-renf"){const n=f.querySelector("#cl-rn").value.trim();if(n){c.name=n;c.ts=Date.now();store();}UI.ren=false;render();return;}
  if(f.id==="cl-addf"){const inp=f.querySelector("#cl-q"),raw=inp.value.trim();if(!raw)return;
    const r=parse(raw);
    if(r.items.length){addItems(c,r.items);say(`${r.items.length}개를 넣었습니다`);}
    if(r.bad.length)say("못 넣은 것: "+r.bad.map(b=>b.bad+(b.why?" ("+b.why+")":"")).join(", "));
    render();const q=sec.querySelector("#cl-q");if(q&&r.bad.length){q.value=r.bad.map(b=>b.bad).join(", ");}
    window.scrollTo({top:document.body.scrollHeight,behavior:"smooth"});return;}
  if(f.dataset.hf!=null){const it=c.items[+f.dataset.hf];const v=f.querySelector("#cl-hin").value.trim();
    if(it){if(v)it.h=v;else c.items.splice(+f.dataset.hf,1);}c.ts=Date.now();store();UI.edit=null;render();return;}
  if(f.dataset.nf!=null){const it=c.items[+f.dataset.nf];if(it){it.note=f.querySelector("#cl-nin").value.trim();c.ts=Date.now();store();}UI.note=null;render();return;}
});
sec.addEventListener("change",e=>{
  if(e.target.id==="cl-memo"){const c=find(UI.open);if(c){c.memo=e.target.value.trim();c.ts=Date.now();store();}}
});
sec.addEventListener("input",e=>{if(e.target.id==="cl-memo"){e.target.style.height="auto";e.target.style.height=e.target.scrollHeight+"px";}});
sec.addEventListener("click",e=>{
  const t=e.target.closest("button,[data-open]");if(!t||t.disabled)return;
  if(t.dataset.cm!=null){e.stopPropagation();move(COL,+t.dataset.cm,+t.dataset.d);store();render();return;}
  if(t.dataset.open&&!UI.reorder&&!e.target.closest("button")){UI.open=t.dataset.open;UI.pickFav=false;UI.arm=null;render();window.scrollTo({top:0});return;}
  const k=t.dataset.k;
  if(k==="reorder"){UI.reorder=!UI.reorder;render();return;}
  if(k==="back"){UI.open=null;UI.ren=false;UI.edit=UI.note=null;UI.pickFav=false;render();window.scrollTo({top:0});return;}
  const c=find(UI.open);if(!c)return;
  if(k==="ren"){UI.ren=true;render();return;}
  if(k==="renx"){UI.ren=false;render();return;}
  if(k==="notex"){UI.note=null;render();return;}
  if(k==="addh"){const it={id:uid(),t:"h",h:"소제목"};c.items.push(it);store();UI.edit=it.id;render();return;}
  if(k==="fav"){UI.pickFav=!UI.pickFav;render();return;}
  if(k==="favx"){UI.pickFav=false;render();return;}
  if(k==="favall"){const bs=sec.querySelectorAll("[data-fi]");const all=[...bs].every(b=>b.checked);bs.forEach(b=>b.checked=!all);return;}
  if(k==="favadd"){const F=fav||[];const items=[...sec.querySelectorAll("[data-fi]:checked")].map(b=>F[+b.dataset.fi]).filter(Boolean)
      .map(f=>({id:uid(),t:"v",a:f.a,c:f.c,v:f.v,c2:f.c,v2:f.v,note:""}));
    if(!items.length){say("넣을 성구를 골라 주세요");return;}
    addItems(c,items);UI.pickFav=false;say(`${items.length}절을 넣었습니다`);render();return;}
  if(k==="copy"){copy(textOf(c));return;}
  if(k==="test"){let n=0;c.items.forEach(it=>{if(it.t!=="v")return;verses(it).forEach(([cc,v])=>{if(!inList(tset,it.a,cc,v)){tset.push({a:it.a,c:cc,v});n++;}});});
    save("ub_set",tset);try{syncViews();}catch(_){}say(n?`${n}절을 시험지에 담았습니다`:"이미 모두 시험지에 있습니다");return;}
  if(k==="delcol"){if(UI.arm!=="col"){arm("col");render();return;}
    COL=COL.filter(x=>x.id!==c.id);store();UI.open=null;UI.arm=null;say(`‘${c.name}’ 모음을 지웠습니다`);render();return;}
  if(t.dataset.mv!=null){move(c.items,+t.dataset.mv,+t.dataset.d);c.ts=Date.now();store();render();return;}
  if(t.dataset.rm!=null){const it=c.items[+t.dataset.rm];if(!it)return;
    if(UI.arm!==it.id){arm(it.id);render();return;}
    c.items.splice(+t.dataset.rm,1);c.ts=Date.now();store();UI.arm=null;render();return;}
  if(t.dataset.note!=null){const it=c.items[+t.dataset.note];UI.note=UI.note===it.id?null:it.id;render();return;}
  if(t.dataset.edh!=null){UI.edit=c.items[+t.dataset.edh].id;render();return;}
  if(t.dataset.go!=null){const it=c.items[+t.dataset.go];if(!it)return;
    const rb=nav.querySelector('button[data-v="read"]');if(rb)rb.click();
    try{readGoto(it.a,it.c,it.v,it.c===it.c2?it.v2:undefined);}catch(_){}return;}
});
nav.addEventListener("click",e=>{if(e.target.closest('button[data-v="col"]'))setTimeout(render,0);});

/* ---------- 다른 곳에서 모음에 넣기 (성구 모아 보기 등) ---------- */
let sheet=null;
function pick(groups){
  const items=(groups||[]).map(groupToItem);if(!items.length)return;
  if(sheet)sheet.remove();
  sheet=document.createElement("div");sheet.className="cl-sheet";
  COL=loadJ(K,[]);if(!Array.isArray(COL))COL=[];
  sheet.innerHTML=`<div class="cl-sbox" role="dialog" aria-label="모음에 넣기"><div class="cl-row"><b>📂 어느 모음에 넣을까요?</b><span class="muted">${items.length}개 성구</span><button type="button" class="iconbtn" data-x style="margin-left:auto">✕</button></div>
    <div class="cl-slist">${COL.map(c=>`<button type="button" class="cl-sitem" data-to="${c.id}"><b>📂 ${h(c.name)}</b><span>성구 ${c.items.filter(i=>i.t==="v").length}개</span></button>`).join("")||`<div class="muted" style="padding:.4rem 0">아직 모음이 없어요. 새로 만드세요.</div>`}</div>
    <form class="cl-row" data-newto><input placeholder="새 모음 이름" maxlength="40"><button class="btn sm" type="submit">＋ 새 모음에 넣기</button></form></div>`;
  document.body.appendChild(sheet);
  const close=()=>{if(sheet){sheet.remove();sheet=null;}};
  sheet.addEventListener("click",e=>{
    if(e.target===sheet||e.target.closest("[data-x]")){close();return;}
    const b=e.target.closest("[data-to]");if(!b)return;const c=find(b.dataset.to);if(!c)return;
    addItems(c,items);close();say(`‘${c.name}’에 ${items.length}개를 넣었습니다`);});
  sheet.querySelector("[data-newto]").addEventListener("submit",e=>{e.preventDefault();const n=e.target.querySelector("input").value.trim();if(!n){say("모음 이름을 적어 주세요");return;}
    const c={id:uid(),name:n,memo:"",items:[],ts:Date.now()};COL.unshift(c);addItems(c,items);close();say(`새 모음 ‘${n}’에 ${items.length}개를 넣었습니다`);});
}
window.Collections={render:()=>{if(sec.classList.contains("on"))render();},pick};

/* ---------- 모양 ---------- */
const css=document.createElement("style");css.id="cl-css";
css.textContent=`
.cl-help{font-size:.82rem;margin:0 0 .6rem}
.cl-row{display:flex;gap:.4rem;align-items:center;flex-wrap:wrap}
.cl-row input{flex:1;min-width:0;font-size:16px;padding:.55rem .7rem;border:1px solid var(--line,#ddd);border-radius:10px;box-sizing:border-box}
.cl-tools{display:flex;gap:.35rem;flex-wrap:wrap;margin-top:.6rem}
.cl-card{cursor:pointer}
.cl-ct{display:flex;align-items:center;gap:.5rem}.cl-ct b{font-size:1.02rem;color:var(--green,#2F5D46)}
.cl-n{font-size:.78rem;color:var(--muted,#888)}.cl-arrow{margin-left:auto;color:var(--muted,#aaa);font-size:1.3rem;line-height:1}
.cl-ctl{margin-left:auto;display:inline-flex;gap:.1rem;flex:none}
.cl-ctl .iconbtn{min-width:2rem}.cl-ctl .iconbtn.on{filter:none;opacity:1}
.cl-ctl .iconbtn.arm{color:#fff;background:#E5484D;border-radius:8px;font-size:.75rem;font-weight:800;padding:0 .4rem}
.cl-pm{font-size:.8rem;color:var(--muted,#888);margin-top:.25rem}
.cl-prev{display:flex;flex-wrap:wrap;gap:.3rem;margin-top:.45rem}
.cl-prev span{background:var(--green-soft,#E7F0EA);color:var(--green,#2F5D46);border-radius:999px;padding:.1rem .55rem;font-size:.76rem;font-weight:700}
.cl-prev em{font-size:.78rem;color:var(--muted,#999)}
.cl-top{margin:.2rem 0 .6rem}
.cl-title{display:flex;align-items:center;gap:.4rem}.cl-title h2{flex:1;margin:0}
.cl-memo{width:100%;box-sizing:border-box;font-size:16px;line-height:1.5;border:1px dashed var(--line,#ddd);border-radius:10px;padding:.45rem .65rem;margin:.55rem 0;resize:none;background:#FFFDF8;min-height:2.4rem;font-family:inherit}
.cl-pick{margin-top:.7rem;border:1px solid var(--line,#e5e5e5);border-radius:10px;padding:.6rem;background:#FAFAF6}
.cl-plist{max-height:42vh;overflow:auto;margin:.4rem 0;display:flex;flex-direction:column;gap:.15rem}
.cl-plist label{display:flex;align-items:center;gap:.45rem;padding:.3rem .2rem;border-bottom:1px dashed #eee;font-size:.86rem;cursor:pointer}
.cl-plist input{width:1.1rem;height:1.1rem;accent-color:var(--green,#2F5D46);flex:none}
.cl-plist .r{font-weight:800;color:var(--green,#2F5D46);white-space:nowrap}.cl-plist .t{color:var(--muted,#888);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.cl-h{display:flex;align-items:center;gap:.4rem;margin:1.1rem .15rem .5rem;padding:.2rem 0 .35rem;border-bottom:2px solid #E9D9B4}
.cl-h b{font-size:1.02rem;color:#8A6A1F}.cl-h b::before{content:"■ ";font-size:.7rem;vertical-align:.15em}
.cl-it .cl-ih{display:flex;align-items:center;gap:.3rem}
.cl-ref{border:0;background:none;padding:0;font:inherit;font-weight:800;font-size:.98rem;color:var(--green,#2F5D46);cursor:pointer;text-align:left}
.cl-txt{font-family:var(--font-scr,inherit);line-height:1.75;margin-top:.35rem;word-break:keep-all}
.cl-txt p{margin:.15rem 0}.cl-txt sup{color:var(--gold,#9A7A2F);font-weight:800;margin-right:.25rem;font-size:.72em}
.cl-note{margin-top:.45rem;font-size:.86rem;color:#6E5A22;background:#FFF8E6;border-radius:8px;padding:.35rem .55rem;white-space:pre-wrap}
.cl-nf{margin-top:.5rem}.cl-nf textarea{width:100%;box-sizing:border-box;font-size:16px;border:1px solid var(--line,#ddd);border-radius:8px;padding:.45rem .6rem;margin-bottom:.35rem;font-family:inherit}
.cl-sheet{position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:80;display:flex;align-items:flex-end;justify-content:center}
.cl-sbox{background:#fff;width:100%;max-width:560px;border-radius:16px 16px 0 0;padding:.9rem .9rem calc(.9rem + env(safe-area-inset-bottom));box-shadow:0 -6px 24px rgba(0,0,0,.15);max-height:80vh;overflow:auto}
.cl-slist{display:flex;flex-direction:column;gap:.35rem;margin:.6rem 0}
.cl-sitem{display:flex;align-items:center;gap:.5rem;border:1px solid var(--line,#e5e5e5);background:#FFFDF8;border-radius:10px;padding:.6rem .7rem;font:inherit;text-align:left;cursor:pointer}
.cl-sitem b{color:var(--green,#2F5D46)}.cl-sitem span{margin-left:auto;font-size:.78rem;color:var(--muted,#888)}
`;
document.head.appendChild(css);
if(sec.classList.contains("on"))render();
})();
