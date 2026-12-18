/* 英語互動遊戲（12/26 10:00 上線；老師「試玩新版本」先看得到）
   🎣 主詞動詞抓抓樂（sv 題）・🎈 單字拼拼看（字母氣球）・🎤 錄音小主播・🃏 翻牌記憶
   掛在學習島原本的出題流程上（index.html 的 initQ / qBody / judge 會先問這裡），
   所以愛心、分數、連對、老師後台即時畫面、錯題都照舊。錄音和翻牌不寫進「學會幾題」。 */
(function(){
'use strict';
const css=`
.enp-tip{font-size:16px;color:var(--muted);line-height:1.5}
.enp-tip b.s,.svlab.s{color:#2563C9}.enp-tip b.v,.svlab.v{color:#D2443F}
:root[data-theme="dark"] .enp-tip b.s,:root[data-theme="dark"] .svlab.s{color:#7FB0FF}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .enp-tip b.s,:root:not([data-theme="light"]) .svlab.s{color:#7FB0FF}}
.svnets{display:flex;gap:10px;flex-wrap:wrap}
.svnet{flex:1;min-width:150px;min-height:54px;border-radius:14px;border:2.5px solid var(--line);background:var(--sunk);font-weight:700;font-size:17px;display:flex;align-items:center;justify-content:center;gap:8px;transition:transform .15s}
.svnet .dot{width:18px;height:18px;border-radius:50%;flex:none}
.svnet.s .dot{background:#2F74D8}.svnet.v .dot{background:#E0483F}
.svnet.on.s{border-color:#2F74D8;background:rgba(47,116,216,.12);transform:translateY(-2px)}
.svnet.on.v{border-color:#E0483F;background:rgba(224,72,63,.12);transform:translateY(-2px)}
.svnet .ok{font-size:14px;font-weight:600;color:var(--muted)}
.svpond{position:relative;overflow:hidden;border-radius:18px;padding:30px 14px 38px;display:flex;flex-wrap:wrap;justify-content:center;gap:14px 12px;
  background:linear-gradient(180deg,rgba(118,86,190,.10),rgba(60,140,220,.16));border:2px solid rgba(118,86,190,.18)}
.svpond::before,.svpond::after{content:"";position:absolute;left:-10%;right:-10%;height:22px;bottom:8px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,255,255,.35),transparent);animation:svwave 6s ease-in-out infinite alternate;pointer-events:none}
.svpond::after{bottom:auto;top:10px;opacity:.6;animation-duration:8s}
.svpond .bub{position:absolute;bottom:-14px;width:10px;height:10px;border-radius:50%;border:1.5px solid rgba(118,86,190,.35);animation:svbub 7s linear infinite;pointer-events:none}
.svw{position:relative;min-height:58px;padding:8px 18px;border-radius:16px;background:var(--surface);border:2.5px solid var(--line);font-size:24px;font-weight:600;box-shadow:0 3px 0 var(--line);animation:svbob 3.2s ease-in-out infinite;letter-spacing:.01em}
.svw.s{border-color:#2F74D8;background:rgba(47,116,216,.10);box-shadow:0 3px 0 #2F74D8}
.svw.v{border-color:#E0483F;background:rgba(224,72,63,.10);box-shadow:0 3px 0 #E0483F}
.svw .tag{position:absolute;left:50%;top:-13px;transform:translateX(-50%);font-size:12px;font-weight:700;color:#fff;border-radius:99px;padding:0 8px;line-height:20px;white-space:nowrap}
.svw.s .tag{background:#2F74D8}.svw.v .tag{background:#E0483F}
.svw.miss{border-style:dashed;border-color:var(--bad);background:var(--bad-bg);box-shadow:none}
.svw.miss .tag{background:var(--bad)}
.locked .svw{animation:none}
.svw.right-s,.svw.right-v{animation:svcaught .55s cubic-bezier(.3,1.6,.5,1) both}
.svlabs{display:flex;gap:16px;flex-wrap:wrap;font-size:15px}
.svlab{font-weight:700}
.svzh{font-size:16px;color:var(--muted);text-align:center}
:root[data-theme="dark"] .svpond::before,:root[data-theme="dark"] .svpond::after{opacity:.18}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .svpond::before,:root:not([data-theme="light"]) .svpond::after{opacity:.18}}
@keyframes svbob{0%,100%{transform:translateY(0) rotate(-.6deg)}50%{transform:translateY(-5px) rotate(.6deg)}}
@keyframes svwave{from{transform:translateX(-4%)}to{transform:translateX(4%)}}
@keyframes svbub{from{transform:translateY(0);opacity:0}15%{opacity:1}to{transform:translateY(-260px);opacity:0}}
@keyframes svcaught{0%{transform:scale(.7)}100%{transform:scale(1)}}

.popzh{display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap}
.popzh .zh{font-size:30px;font-weight:700}
.popslots{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;min-height:62px}
.popslots .sl{width:44px;height:56px;border-radius:10px;border-bottom:4px solid var(--line);background:var(--sunk);display:grid;place-items:center;font-size:30px;font-weight:700;font-family:"Andika","Comic Sans MS","Arial Rounded MT Bold",var(--font)}
.popslots .sl.f{border-bottom-color:var(--sc-c,var(--en));background:var(--surface);animation:svcaught .35s cubic-bezier(.3,1.6,.5,1) both}
.popslots .sl.nx{border-bottom-color:var(--sc-c,var(--en));animation:popnx 1s ease-in-out infinite}
.popslots .gap{width:18px}
.popsky{position:relative;border-radius:18px;padding:22px 10px 16px;display:flex;flex-wrap:wrap;justify-content:center;gap:16px 10px;background:linear-gradient(180deg,rgba(120,190,255,.22),rgba(118,86,190,.10));min-height:170px}
.bal{position:relative;width:62px;height:76px;border-radius:50% 50% 46% 46%/56% 56% 44% 44%;color:#fff;font-size:30px;font-weight:700;display:grid;place-items:center;padding-bottom:6px;
  font-family:"Andika","Comic Sans MS","Arial Rounded MT Bold",var(--font);background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.55) 0 9%,transparent 10%),var(--bc);
  box-shadow:inset -6px -8px 0 rgba(0,0,0,.12);animation:balf 3.4s ease-in-out infinite;text-shadow:0 1px 1px rgba(0,0,0,.25)}
.bal::after{content:"";position:absolute;left:50%;bottom:-16px;width:1.5px;height:16px;background:var(--muted);opacity:.6}
.bal::before{content:"";position:absolute;left:50%;bottom:-4px;transform:translateX(-50%);border:5px solid transparent;border-bottom:6px solid var(--bc);border-top:0}
.bal.used{visibility:hidden;animation:none}
.bal.boom{visibility:visible;animation:balboom .35s ease-out forwards}
.bal.shake{animation:balshake .45s ease}
.bal.hint{outline:4px solid #FFD23F;outline-offset:3px}
.popbar{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
.popmiss{font-size:15px;color:var(--muted)}
@keyframes balf{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-8px) rotate(2deg)}}
@keyframes balboom{0%{transform:scale(1);opacity:1}60%{transform:scale(1.45);opacity:.6}100%{transform:scale(1.7);opacity:0}}
@keyframes balshake{0%,100%{transform:translateX(0)}20%{transform:translateX(-8px) rotate(-6deg)}40%{transform:translateX(8px) rotate(6deg)}60%{transform:translateX(-6px)}80%{transform:translateX(5px)}}
@keyframes popnx{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}

.recw{display:grid;gap:14px;justify-items:center;text-align:center}
.recword{font-size:46px;font-weight:700;line-height:1.1;font-family:"Andika","Comic Sans MS","Arial Rounded MT Bold",var(--font)}
.reczh{font-size:20px;color:var(--muted)}
.recstage{display:flex;gap:18px;align-items:center;justify-content:center;flex-wrap:wrap}
.recbig{position:relative;width:112px;height:112px;border-radius:50%;background:#E0483F;color:#fff;font-size:46px;display:grid;place-items:center;box-shadow:0 6px 0 #A92F28}
.recbig:active{transform:translateY(3px);box-shadow:0 3px 0 #A92F28}
.recbig.on{background:#B4241C;box-shadow:0 0 0 0 rgba(224,72,63,.5);animation:recpulse 1.1s ease-out infinite}
.recbig svg{position:absolute;inset:-8px;width:128px;height:128px;transform:rotate(-90deg)}
.recbig svg circle{fill:none;stroke:#FFD23F;stroke-width:6;stroke-linecap:round}
.recside{width:84px;height:84px;border-radius:50%;background:var(--sc-c,var(--en));color:#fff;font-size:30px;display:grid;place-items:center;box-shadow:0 5px 0 rgba(0,0,0,.18)}
.recside small{display:block;font-size:12px;font-weight:700;margin-top:-6px}
.recside:disabled{opacity:.35}
.recmsg{min-height:24px;font-size:16px}
.recai{padding:8px 14px;border-radius:12px;background:var(--sunk);font-size:16px}
.recrate{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
.recrate .btn{min-height:54px;font-size:18px}
@media (max-width:520px){.recstage{gap:12px}.recbig{width:96px;height:96px;font-size:40px}.recbig svg{width:112px;height:112px}.recside{width:70px;height:70px;font-size:26px}.recword{font-size:40px}.svw{font-size:21px;padding:8px 14px}.bal{width:54px;height:68px;font-size:27px}}
@keyframes recpulse{0%{box-shadow:0 0 0 0 rgba(224,72,63,.55)}100%{box-shadow:0 0 0 26px rgba(224,72,63,0)}}

.flipgrid{display:grid;grid-template-columns:repeat(var(--fc),1fr);gap:10px}
.fcard{position:relative;aspect-ratio:4/3;min-height:78px;perspective:700px}
.fcard .in{position:absolute;inset:0;transition:transform .4s;transform-style:preserve-3d}
.fcard.open .in,.fcard.got .in{transform:rotateY(180deg)}
.fcard .fa,.fcard .fb2{position:absolute;inset:0;border-radius:14px;display:grid;place-items:center;backface-visibility:hidden;-webkit-backface-visibility:hidden;padding:6px;text-align:center}
.fcard .fa{background:radial-gradient(circle at 50% 50%,rgba(255,255,255,.22) 0 22%,transparent 23%),repeating-linear-gradient(45deg,rgba(255,255,255,.08) 0 8px,transparent 8px 16px),linear-gradient(135deg,var(--sc-c,var(--en)),#9C7BEA);color:#fff;font-size:30px;font-weight:700;box-shadow:0 4px 0 rgba(0,0,0,.18);border:3px solid rgba(255,255,255,.35)}
.fcard .fb2{transform:rotateY(180deg);background:var(--surface);border:2.5px solid var(--sc-c,var(--en));font-weight:700;font-size:clamp(16px,2.6vw,22px);line-height:1.2;word-break:break-word}
.fcard .fb2.en{font-family:"Andika","Comic Sans MS","Arial Rounded MT Bold",var(--font)}
.fcard.got .fb2{border-color:var(--good);background:var(--good-bg)}
.fcard.got{animation:svcaught .4s cubic-bezier(.3,1.6,.5,1)}
.flipbar{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:16px}

.sortbins{display:grid;grid-template-columns:repeat(var(--bc),1fr);gap:10px}
.sbin{min-height:132px;border-radius:16px;border:2.5px dashed var(--bcol);background:var(--bbg);padding:8px;display:flex;flex-direction:column;gap:6px;align-items:stretch;text-align:center}
.sbin .bl{font-weight:700;font-size:16px;color:var(--bcol);line-height:1.25}
.sbin .bl i{font-style:normal;font-size:24px;display:block}
.sbin.tgt{border-style:solid;box-shadow:0 0 0 4px var(--bbg);animation:popnx 1s ease-in-out infinite}
.sbin .in{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}
.sword{min-height:48px;padding:6px 14px;border-radius:12px;background:var(--surface);border:2.5px solid var(--line);font-size:21px;font-weight:600;box-shadow:0 3px 0 var(--line);font-family:"Andika","Arial Rounded MT Bold",var(--font)}
.sword.sel{border-color:var(--sc-c,var(--en));box-shadow:0 3px 0 var(--sc-c,var(--en));transform:translateY(-3px)}
.sword.ok{border-color:var(--good);background:var(--good-bg);box-shadow:none}
.sword.bad{border-color:var(--bad);background:var(--bad-bg);box-shadow:none}
.sword small{display:block;font-size:12px;font-weight:600;color:var(--bad)}
.sortpool{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;min-height:56px;padding:6px}
.ecbox{border-radius:20px;background:var(--sunk);border:2px solid var(--line);padding:14px;display:grid;gap:12px}
.echead{display:flex;align-items:center;gap:10px;font-weight:700;border-bottom:1px solid var(--line);padding-bottom:10px}
.ecav{flex:none;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font-size:22px;background:var(--surface);box-shadow:var(--shadow)}
.ecm{display:flex;gap:8px;align-items:flex-end}
.ecm.mine{justify-content:flex-end}
.ecb{max-width:82%;padding:10px 14px;border-radius:18px;font-size:21px;line-height:1.35;animation:svcaught .35s cubic-bezier(.3,1.6,.5,1) both}
.ecm.other .ecb{background:var(--surface);border-bottom-left-radius:6px;box-shadow:var(--shadow);text-align:left}
.ecm.other .ecb small{display:block;font-size:14px;color:var(--muted)}
.ecm.mine .ecb{background:var(--sc-c,var(--en));color:#fff;border-bottom-right-radius:6px}
.ecm.mine .ecb.draft{background:transparent;color:var(--ink);border:2.5px dashed var(--sc-c,var(--en));min-width:140px;min-height:50px;display:flex;flex-wrap:wrap;gap:6px;animation:none}
.ecm.mine .ecb.draft .hint{align-self:center}
.ecb .ecw{border:0;background:var(--surface);border-radius:10px;padding:4px 10px;font-size:19px;box-shadow:0 2px 0 var(--line)}
.ectyp{display:inline-flex;gap:4px}.ectyp i{width:7px;height:7px;border-radius:50%;background:var(--muted);animation:popnx .9s infinite}.ectyp i:nth-child(2){animation-delay:.15s}.ectyp i:nth-child(3){animation-delay:.3s}

.typpic{display:grid;justify-items:center;gap:4px;text-align:center}
.typpic .pic{font-size:84px;line-height:1.1;filter:drop-shadow(0 4px 6px rgba(0,0,0,.12));animation:svcaught .45s cubic-bezier(.3,1.6,.5,1) both}
.typpic .zh{font-size:28px;font-weight:700}
.typslots{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}
.typslots .sl{width:44px;height:56px;border-radius:10px;border-bottom:4px solid var(--line);background:var(--sunk);display:grid;place-items:center;font-size:30px;font-weight:700;font-family:"Andika","Arial Rounded MT Bold",var(--font)}
.typslots .sl.f{background:var(--surface);border-bottom-color:var(--sc-c,var(--en))}
.typslots .sl.nx{border-bottom-color:var(--sc-c,var(--en));animation:popnx 1s ease-in-out infinite}
.typslots .sl.hint{color:#B07A00}
.typslots .sl.ok{border-bottom-color:var(--good);background:var(--good-bg)}
.typslots .sl.bad{border-bottom-color:var(--bad);background:var(--bad-bg);color:var(--bad)}
.typslots .gap{width:18px}
.kb{display:grid;gap:7px;user-select:none;-webkit-user-select:none;touch-action:manipulation}
.kb .r{display:flex;justify-content:center;gap:6px}
.kb button{flex:1;max-width:58px;min-height:52px;border-radius:10px;background:var(--surface);border:2px solid var(--line);box-shadow:0 3px 0 var(--line);font-size:22px;font-weight:700;font-family:"Andika","Arial Rounded MT Bold",var(--font)}
.kb button:active{transform:translateY(2px);box-shadow:0 1px 0 var(--line)}
.kb button.wide{max-width:110px;flex:1.6;font-size:17px}
.typbar{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center}
@media (max-width:520px){.kb button{min-height:46px;font-size:19px}.kb .r{gap:4px}.typslots{gap:4px;flex-wrap:nowrap}.typslots .sl{flex:0 1 36px;min-width:0;width:auto;height:48px;font-size:min(25px,6vw)}.typslots .gap{flex:0 0 10px}.popslots{gap:4px;flex-wrap:nowrap}.popslots .sl{flex:0 1 36px;min-width:0;width:auto;height:48px;font-size:min(25px,6vw)}.popslots .gap{flex:0 0 10px}}
@media (prefers-reduced-motion:reduce){.typpic .pic,.typslots .sl.nx,.svw,.sbin.tgt,.ecb,.bal,.svpond::before,.svpond::after,.svpond .bub,.popslots .sl.nx{animation:none!important}.fcard .in{transition:none}}
`;
const st=document.createElement('style');st.textContent=css;(document.head||document.documentElement).appendChild(st);

/* 學習島主程式包在一個函式裡，用到的工具由 index.html 用 ENP.use() 交給這裡 */
let S,esc,render,say,sayEl,answer,shuffle,wrap,SFX;
const E=s=>esc(s);
const BCOL=['#E0483F','#2F74D8','#1D9A57','#C77D00','#7656BE','#0E8C86','#C2417A','#D9622B'];
const sess=()=>S.sess;
const cur=()=>{const s=sess();return s&&s.items[s.i]?s.items[s.i].it:null};
const norm=t=>String(t||'').toLowerCase().replace(/[^a-z]/g,'');

/* ---------- 🎣 主詞動詞 ---------- */
function initSv(){return {sel:{s:null,v:null},net:'s'}}
function svBody(it,q,locked){
  const pond=it.parts.map((p,i)=>{let c='',tag='';
    if(locked){if(i===it.s){c='s right-s';tag='主詞'}else if(i===it.v){c='v right-v';tag='動詞'}
      else if(i===q.sel.s||i===q.sel.v){c='miss';tag='✗ 不是'}}
    else{if(q.sel.s===i){c='s';tag='主詞'}else if(q.sel.v===i){c='v';tag='動詞'}}
    return `<button class="svw ${c}" ${locked?'disabled':''} data-act="enpSv" data-i="${i}" style="animation-delay:${-i*.55}s">${tag?`<span class="tag">${tag}</span>`:''}${E(p)}</button>`}).join('');
  const bubs=[8,26,47,66,85].map((x,i)=>`<i class="bub" style="left:${x}%;animation-delay:${-i*1.4}s"></i>`).join('');
  if(locked)return `<div class="enp-tip">藍色是<b class="s">主詞</b>（誰／什麼），紅色是<b class="v">動詞</b>（做什麼／是）。</div><div class="svpond locked">${bubs}${pond}</div><div class="svzh">${E(it.zh)}</div>`;
  const both=q.sel.s!=null&&q.sel.v!=null;
  return `<div class="enp-tip">先用 <b class="s">藍網</b> 抓<b class="s">主詞</b>（誰？什麼？），再用 <b class="v">紅網</b> 抓<b class="v">動詞</b>（做什麼？是？）。點錯了再點一次就能放掉。</div>
  <div class="svnets"><button class="svnet s ${q.net==='s'?'on':''}" data-act="enpNet" data-n="s"><i class="dot"></i>藍網・抓主詞${q.sel.s!=null?'<span class="ok">✔</span>':''}</button><button class="svnet v ${q.net==='v'?'on':''}" data-act="enpNet" data-n="v"><i class="dot"></i>紅網・抓動詞${q.sel.v!=null?'<span class="ok">✔</span>':''}</button></div>
  <div class="svpond">${bubs}${pond}</div><div class="svzh">${E(it.zh)}</div>
  <button class="btn" data-act="check" ${both?'':'disabled'}>${both?'抓好了，檢查！':'主詞和動詞都要抓到'}</button>`}
function svJudge(it,q){const P=it.parts,g=i=>i==null?'（沒抓）':P[i];const okS=q.sel.s===it.s,okV=q.sel.v===it.v;
  let note='';if(!okS&&okV)note='動詞抓對了！主詞再看一次：主詞是句子在說的「誰／什麼」。';else if(okS&&!okV)note='主詞抓對了！動詞再看一次：動詞是「做什麼」或 am / is / are。';
  return {ok:okS&&okV,ans:'主詞 '+g(q.sel.s)+'／動詞 '+g(q.sel.v),right:'主詞 '+P[it.s]+'／動詞 '+P[it.v],note}}
const svText=it=>it.parts.join(' ');

/* ---------- 🎈 拼拼看 ---------- */
function initPop(it){const L=[...it.word].map((c,i)=>({c,i})).filter(x=>x.c!==' ');
  const has=new Set(it.word.toLowerCase());const pool='abcdefghijklmnoprstuwy'.split('').filter(c=>!has.has(c));
  const nd=L.length>9?2:3;const dec=shuffle(pool).slice(0,nd).map(c=>({c,i:-1}));
  const bal=shuffle(L.concat(dec)).map((x,k)=>({k,c:x.c,col:BCOL[(k*3+L.length)%BCOL.length],used:false}));
  return {bal,got:0,miss:0,hints:0,fx:null,hint:null,done:false}}
const popNeed=it=>[...it.word].filter(c=>c!==' ');
function popBody(it,q,locked){const need=popNeed(it);let n=0;
  const slots=[...it.word].map(c=>{if(c===' ')return '<i class="gap"></i>';const j=n++;const f=j<q.got||locked;return `<span class="sl ${f?'f':''} ${!locked&&j===q.got?'nx':''}">${f?E(need[j]):''}</span>`}).join('');
  const now=Date.now();
  const bal=q.bal.map(b=>{const fx=q.fx&&q.fx.k===b.k&&now-q.fx.t<500?q.fx.c:'';const cls=b.used?(fx==='boom'?'used boom':'used'):fx==='shake'?'shake':'';
    return `<button class="bal ${cls} ${!b.used&&q.hint===b.k?'hint':''}" style="--bc:${b.col};animation-delay:${-(b.k*.37)%3.4}s;margin-top:${(b.k*29)%22}px" ${locked||b.used?'disabled':''} data-act="enpPop" data-k="${b.k}" aria-label="字母 ${E(b.c)}">${E(b.c)}</button>`}).join('');
  return `<div class="popzh"><span class="zh">${E(it.zh)}</span><button class="btn ghost sm" data-act="sayWord">🔊 聽發音</button></div>
  <div class="popslots" aria-label="已拼出 ${q.got} 個字母">${slots}</div>
  ${locked?'':`<div class="popsky">${bal}</div><div class="popbar"><span class="popmiss">按照順序戳破字母氣球・戳錯 ${q.miss} / 3 次</span><button class="btn ghost sm" data-act="enpHint">💡 提示下一個字母</button></div>`}`}
function popJudge(it,q){const ok=q.done&&q.miss<3;const parts=[];if(q.miss)parts.push('戳錯 '+q.miss+' 次');if(q.hints)parts.push('用了 '+q.hints+' 次提示');
  return {ok,ans:ok?it.word:(q.got?popNeed(it).slice(0,q.got).join('')+'…':'')+'（戳錯 3 次）',right:it.word,note:ok&&parts.length?'拼完了！這次'+parts.join('、')+'，下次挑戰一次都不錯。':''}}

/* ---------- 🎤 錄音小主播 ---------- */
const R={stream:null,mr:null,chunks:[],timer:null,q:null,t0:0,max:3500,url:null};
const canRec=()=>!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder);
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
function initRec(){return {st:'idle',url:null,tries:0,heard:false,msg:'',ai:null,aiOn:false}}
function setSession(t){try{if(navigator.audioSession)navigator.audioSession.type=t}catch(e){}}
function stopTracks(){try{R.stream&&R.stream.getTracks().forEach(t=>t.stop())}catch(e){}R.stream=null}
function recStop(){clearTimeout(R.timer);R.timer=null;try{if(R.mr&&R.mr.state!=='inactive')R.mr.stop();else{stopTracks();setSession('playback')}}catch(e){stopTracks();setSession('playback')}}
function recAbort(){const q=R.q;R.q=null;recStop();if(q&&q.st==='rec')q.st='idle'}
async function recStart(q){
  if(!canRec()){q.msg='這台裝置不能錄音。聽完標準發音後，自己大聲跟著唸，再幫自己打分數。';render();return}
  if(R.q)recAbort();
  try{try{speechSynthesis.cancel()}catch(e){}try{sayEl().pause()}catch(e){}
    setSession('play-and-record');
    const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
    if(sess()&&sess().qs!==q){stream.getTracks().forEach(t=>t.stop());setSession('playback');return}
    R.stream=stream;R.chunks=[];R.q=q;
    let mime='';for(const m of ['audio/mp4','audio/webm;codecs=opus','audio/webm'])try{if(MediaRecorder.isTypeSupported(m)){mime=m;break}}catch(e){}
    const mr=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);R.mr=mr;
    mr.ondataavailable=e=>{if(e.data&&e.data.size)R.chunks.push(e.data)};
    mr.onstop=()=>{stopTracks();setSession('playback');const qq=R.q;R.mr=null;if(!qq)return;R.q=null;
      const blob=new Blob(R.chunks,{type:mr.mimeType||mime||'audio/mp4'});
      if(!blob.size){qq.st='idle';qq.msg='沒有錄到聲音，再按一次 🎤 試試看。';if(sess()&&sess().qs===qq)render();return}
      if(R.url)try{URL.revokeObjectURL(R.url)}catch(e){}R.url=URL.createObjectURL(blob);
      qq.url=R.url;qq.st='done';qq.tries++;qq.msg='錄好了！聽聽自己的聲音，再跟標準發音比一比。';
      if(sess()&&sess().qs===qq){render();setTimeout(()=>playMine(qq),150)}};
    mr.start();R.t0=Date.now();q.st='rec';q.msg='🔴 錄音中…唸完再按一次停下來';render();
    R.timer=setTimeout(recStop,R.max);
  }catch(err){stopTracks();setSession('playback');R.q=null;q.st='idle';
    q.msg=err&&(err.name==='NotAllowedError'||err.name==='SecurityError')?'麥克風被擋住了：請按網址列的「aA」或鎖頭，允許使用麥克風；或者先自己大聲跟著唸。':'麥克風打不開，先自己大聲跟著唸，再幫自己打分數。';
    if(sess()&&sess().qs===q)render()}}
function playMine(q){if(!q.url)return;try{const a=sayEl();try{a.pause()}catch(e){}a.muted=false;a.onerror=null;a.src=q.url;const p=a.play();if(p&&p.catch)p.catch(()=>{})}catch(e){}}
function aiListen(it,q){if(!SR||q.aiOn)return;if(R.q)recAbort();let rec;try{rec=new SR()}catch(e){q.ai={ok:false,t:'這台裝置不能用電腦聽。'};render();return}
  try{sayEl().pause()}catch(e){}
  rec.lang='en-US';rec.interimResults=false;rec.maxAlternatives=5;q.aiOn=true;q.ai=null;render();
  let done=false;const end=(r)=>{if(done)return;done=true;q.aiOn=false;q.ai=r;if(sess()&&sess().qs===q){render();if(r.ok)SFX.ok(1)}};
  const kill=setTimeout(()=>{try{rec.abort()}catch(e){}end({ok:false,t:'沒聽到聲音，靠近一點、大聲一點再試一次。'})},7000);
  rec.onresult=e=>{clearTimeout(kill);const alts=[];const r=e.results&&e.results[0];if(r)for(let i=0;i<r.length;i++)alts.push(r[i].transcript);
    const w=norm(it.word);const ok=alts.some(a=>{const n=norm(a);return n===w||n.includes(w)});end({ok,t:alts[0]||''})};
  rec.onerror=e=>{clearTimeout(kill);const nm=e&&e.error;end({ok:false,t:nm==='not-allowed'||nm==='service-not-allowed'?'這台裝置沒有開「聽寫／語音辨識」，請自己比一比。':nm==='no-speech'?'沒聽到聲音，靠近一點、大聲一點再試一次。':'電腦沒聽清楚，再試一次或自己比一比。'})};
  rec.onend=()=>{setTimeout(()=>end({ok:false,t:'沒聽到聲音，靠近一點、大聲一點再試一次。'}),300)};
  try{rec.start()}catch(e){clearTimeout(kill);end({ok:false,t:'電腦沒聽清楚，再試一次或自己比一比。'})}}
function recBody(it,q,locked){
  const on=q.st==='rec';const ring=on?`<svg viewBox="0 0 128 128" aria-hidden="true"><circle cx="64" cy="64" r="58" stroke-dasharray="364.4" stroke-dashoffset="364.4"><animate attributeName="stroke-dashoffset" from="364.4" to="0" dur="${R.max/1000}s" fill="freeze"/></circle></svg>`:'';
  const ready=q.tries>0||q.heard&&!canRec()||(q.ai&&q.ai.ok)||/麥克風/.test(q.msg);
  const ai=SR&&!locked?`<button class="btn ghost sm" data-act="enpAi" ${q.aiOn||on?'disabled':''}>${q.aiOn?'👂 電腦在聽…請唸一次':'🤖 讓電腦聽聽看'}</button>`:'';
  const aiRes=q.ai?`<div class="recai">${q.ai.ok?'✅ 電腦聽懂了！':'🤔 '}${q.ai.ok?'':E(q.ai.t)}${q.ai.ok&&q.ai.t?`（聽到：${E(q.ai.t)}）`:''}</div>`:'';
  return `<div class="recw"><div class="reczh">${E(it.zh)}</div><div class="recword">${E(it.word)}</div>
  <div class="recstage"><button class="recside" data-act="enpModel" ${on?'disabled':''}>🔊<small>標準</small></button>
  ${locked?'':`<button class="recbig ${on?'on':''}" data-act="enpRec" aria-label="${on?'停止錄音':'開始錄音'}">${ring}${on?'⏹':'🎤'}</button>`}
  <button class="recside" data-act="enpMine" ${q.url&&!on?'':'disabled'}>🙋<small>我的</small></button></div>
  <div class="recmsg">${E(q.msg||(locked?'':'① 先聽 🔊 標準發音　② 按 🎤 錄下你唸的　③ 聽聽 🙋 自己的聲音'))}</div>
  ${ai}${aiRes}
  ${locked?'':`<div class="recrate"><button class="btn" data-act="enpRate" data-v="1" ${ready?'':'disabled'}>👍 唸得很像</button><button class="btn ghost" data-act="enpRate" data-v="0" ${ready?'':'disabled'}>💪 還要再練</button></div>${ready?'':'<div class="hint">錄一次（或讓電腦聽過）就能幫自己打分數</div>'}`}</div>`}
function recJudge(it,q){const ok=q.self===1;return {ok,ans:ok?'唸得很像':'還要再練',right:it.word,note:ok?'':'多聽幾次標準發音，下次再挑戰！'}}

/* ---------- 🃏 翻牌記憶 ---------- */
function flipDeck(subj,pub,un){const seen=new Set();const W=shuffle(un.items.filter(it=>it.type==='spell'&&it.zh&&!seen.has(it.word)&&seen.add(it.word)));
  if(W.length<3)return [];const sizes=[4,5,6].map(n=>Math.min(n,W.length));
  return sizes.map((n,r)=>{const pick=shuffle(W).slice(0,n);return wrap(subj,pub,un,{id:'flip'+(r+1),type:'flip',q:'翻牌配對：第 '+(r+1)+' 關（'+n+' 對）',pairs:pick.map(it=>({w:it.word,zh:it.zh})),exp:'英文：'+pick.map(it=>it.word+' '+it.zh).join('、')})})}
function initFlip(it){const cards=shuffle(it.pairs.flatMap((p,k)=>[{k,s:'en',t:p.w},{k,s:'zh',t:p.zh}]));return {cards,open:[],got:[],moves:0,lock:false}}
const flipGoal=it=>it.pairs.length*2-1;
function flipBody(it,q,locked){const n=it.pairs.length;const cols=n*2<=8?4:n*2<=10?5:4;
  const cards=q.cards.map((c,i)=>{const op=q.open.includes(i)||locked,got=q.got.includes(c.k);
    return `<button class="fcard ${op&&!got?'open':''} ${got?'got':''}" data-act="enpFlip" data-i="${i}" ${locked||got?'disabled':''} aria-label="${op||got?E(c.t):'蓋著的牌'}"><span class="in"><span class="fa">?</span><span class="fb2 ${c.s==='en'?'en':''}">${E(c.t)}</span></span></button>`}).join('');
  return `<div class="flipbar"><b>翻出「英文」和「中文」配成一對</b><span>翻了 ${q.moves} 次・目標 ${flipGoal(it)} 次內・配好 ${q.got.length} / ${n}</span></div><div class="flipgrid" style="--fc:${cols}">${cards}</div>`}
function flipJudge(it,q){const g=flipGoal(it),ok=q.moves<=g;return {ok,ans:'翻了 '+q.moves+' 次',right:'目標 '+g+' 次內',note:ok?'':'全部配好了！只是翻的次數多了一點，記住每張牌的位置就能更快。'}}


/* ---------- 🧺 發音分類籃 ---------- */
const BIN=[['#2F74D8','rgba(47,116,216,.08)','🧺'],['#D9622B','rgba(217,98,43,.08)','🧺'],['#1D9A57','rgba(29,154,87,.08)','🧺'],['#7656BE','rgba(118,86,190,.09)','🧺']];
function initSort(it){return {pool:shuffle(it.words.map((w,i)=>i)),map:{},sel:null}}
function sortBody(it,q,locked){const nb=it.cats.length;
  const card=(i,inBin)=>{const w=it.words[i];let c='';let sub='';
    if(locked){const ok=q.map[i]===w[1];c=ok?'ok':'bad';if(!ok)sub=`<small>→ ${E(it.cats[w[1]])}</small>`}else if(q.sel===i)c='sel';
    return `<button class="sword ${c}" ${locked?'disabled':''} data-act="enpSw" data-i="${i}" data-b="${inBin?1:0}">${E(w[0])}${sub}</button>`};
  const bins=it.cats.map((c,b)=>{const [col,bg]=BIN[b%4];const inside=Object.keys(q.map).filter(i=>q.map[i]===b).map(Number);
    return `<div class="sbin ${!locked&&q.sel!=null?'tgt':''}" style="--bcol:${col};--bbg:${bg}" ${locked?'':`data-act="enpBin" data-b="${b}" role="button" tabindex="0"`} aria-label="${E(c)}籃子"><span class="bl"><i>🧺</i>${E(c)}</span><span class="in">${inside.map(i=>card(i,1)).join('')}</span></div>`}).join('');
  const left=q.pool.filter(i=>q.map[i]==null);
  return `<div class="spread"><b style="font-size:19px">${E(it.title)}</b><span class="small muted">點單字聽發音，再點籃子放進去</span></div>
  <div class="sortbins" style="--bc:${nb>3?2:nb}">${bins}</div>
  ${locked?'':`<div class="sortpool">${left.length?left.map(i=>card(i,0)).join(''):'<span class="hint">全部放好了！放錯可以點籃子裡的字拿出來</span>'}</div><button class="btn" data-act="check" ${left.length?'disabled':''}>${left.length?'還有 '+left.length+' 個字沒放':'放好了，檢查！'}</button>`}`}
function sortJudge(it,q){const bad=it.words.map((w,i)=>i).filter(i=>q.map[i]!==it.words[i][1]);
  return {ok:!bad.length,ans:bad.length?'放錯：'+bad.map(i=>it.words[i][0]).join('、'):'全部放對',right:it.cats.map((c,b)=>c+'：'+it.words.filter(w=>w[1]===b).map(w=>w[0]).join(' ')).join('；'),note:bad.length?'紅框的字放錯了，下面小字是它該去的籃子。點一下字可以再聽一次。':''}}
const sortRight=it=>it.cats.map((c,b)=>c+'：'+it.words.filter(w=>w[1]===b).map(w=>w[0]).join(' ')).join('；');

/* ---------- 💬 對話聊天室 ---------- */
const AV={Amy:'👧',Ben:'👦',Tina:'👧',Tom:'🧒',Mom:'👩',Dad:'👨',Grandma:'👵'};
const chatJoin=a=>a.join(' ').replace(/ ([?.!,])/g,'$1');
function initChat(it){return {pool:shuffle(it.tiles.map((t,i)=>({t,k:i})).concat((it.extra||[]).map((t,i)=>({t,k:'x'+i})))),lane:[]}}
function chatBody(it,q,locked){const by=k=>q.pool.find(p=>String(p.k)===String(k));const words=q.lane.map(k=>by(k).t);
  const mine=locked?`<div class="ecb">${E(chatJoin(S.sess.fb&&S.sess.fb.ok?words:it.tiles))}</div>`:`<div class="ecb draft">${q.lane.length?q.lane.map((k,i)=>`<button class="ecw" data-act="ordOut" data-i="${i}">${E(by(k).t)}</button>`).join(''):'<span class="hint">用下面的字卡回答 <span class="ectyp"><i></i><i></i><i></i></span></span>'}</div>`;
  return `<div class="ecbox"><div class="echead"><span class="ecav">${AV[it.who]||'🙂'}</span><span>${E(it.who)}</span><span class="grow"></span><button class="btn ghost sm" data-act="say">🔊 再聽一次</button></div>
  <div class="ecm other"><span class="ecav" aria-hidden="true">${AV[it.who]||'🙂'}</span><button class="ecb" data-act="say">${E(it.a)}<small>${E(it.azh)}</small></button></div>
  <div class="ecm mine">${mine}</div></div>
  <div class="small muted" style="text-align:center">想說：${E(it.zh)}</div>
  ${locked?'':`<div class="pool" style="justify-content:center">${q.pool.map(p=>`<button class="chip ${q.lane.map(String).includes(String(p.k))?'used':''}" data-act="ordIn" data-k="${p.k}">${E(p.t)}</button>`).join('')}</div><button class="btn" data-act="check" ${q.lane.length?'':'disabled'}>送出 ➤</button>`}`}
function chatJudge(it,q){const a=q.lane.map(k=>q.pool.find(p=>String(p.k)===String(k)).t);const goods=[it.tiles].concat(it.accept||[]);const ok=goods.some(g=>g.join('\u0001')===a.join('\u0001'));return {ok,ans:chatJoin(a),right:chatJoin(it.tiles)}}


/* ---------- ⌨️ 看圖打單字：給圖片和中文，用大鍵盤（或實體鍵盤）打出整個英文字；大小寫不扣分，但會提醒 ---------- */
const PIC={bank:'🏦',park:'🏞️',museum:'🏛️',library:'📚',hospital:'🏥',boat:'⛵',bookstore:'📖',"post office":'🏤',supermarket:'🛒',
  tiger:'🐯',zebra:'🦓',monkey:'🐒',turtle:'🐢',cube:'🎲',fruit:'🍎',elephant:'🐘',koala:'🐨',lion:'🦁',horse:'🐴',
  star:'⭐',bell:'🔔',gift:'🎁',stocking:'🧦',candy:'🍬',"Christmas tree":'🎄',"Santa Claus":'🎅',
  weather:'🌦️',cloudy:'☁️',windy:'🌬️',rainy:'🌧️',city:'🏙️',cold:'🥶',music:'🎵',science:'🔬',class:'🏫',
  luck:'🍀',eat:'😋',red:'🔴',dinner:'🍲',tangerine:'🍊'};
const typNeed=it=>[...it.word].filter(c=>c!==' ');
function initType(){return {t:[],hints:[],done:false}}
function typeBody(it,q,locked){const need=typNeed(it);let n=0;
  const slots=[...it.word].map(c=>{if(c===' ')return '<i class="gap"></i>';const j=n++;const got=q.t[j];let cls=got!=null?'f':'';
    if(locked)cls=got!=null&&got.toLowerCase()===need[j].toLowerCase()?'ok':'bad';else if(q.hints.includes(j))cls+=' hint';else if(j===q.t.length)cls='nx';
    return `<span class="sl ${cls}">${E(locked?need[j]:(got||''))}</span>`}).join('');
  const pic=PIC[it.word];
  const kb=locked?'':`<div class="kb" aria-label="鍵盤">${['qwertyuiop','asdfghjkl','zxcvbnm'].map((r,ri)=>`<div class="r">${[...r].map(c=>`<button data-act="enpKey" data-k="${c}">${c}</button>`).join('')}${ri===2?'<button class="wide" data-act="enpKey" data-k="⌫" aria-label="刪掉一個字母">⌫</button>':''}</div>`).join('')}</div>`;
  const full=q.t.length>=need.length;
  return `<div class="typpic">${pic?`<span class="pic" aria-hidden="true">${pic}</span>`:''}<span class="zh">${E(it.zh)}</span></div>
  <div class="typslots" aria-label="已打 ${q.t.length} 個字母，共 ${need.length} 個">${slots}</div>
  ${locked?'':`${kb}<div class="typbar"><span class="row"><button class="btn ghost sm" data-act="sayWord">🔊 聽發音</button><button class="btn ghost sm" data-act="enpTHint" ${full?'disabled':''}>💡 給我下一個字母</button></span><button class="btn" data-act="check" ${full?'':'disabled'}>${full?'打好了，檢查！':'還差 '+(need.length-q.t.length)+' 個字母'}</button></div>`}`}
function typeJudge(it,q){const need=typNeed(it);const a=q.t.join('');const ok=a.toLowerCase()===need.join('').toLowerCase();const cap=ok&&a!==need.join('');
  const parts=[];if(q.hints.length)parts.push('用了 '+q.hints.length+' 次提示');if(cap)parts.push('記得大寫：'+it.word);
  let j=0;const shown=[...it.word].map(c=>c===' '?' ':(q.t[j++]||'')).join('').trim();
  return {ok,ans:shown||'（沒打）',right:it.word,note:ok?parts.join('；'):'紅色是打錯的字母，對照一下正確拼法。'}}
function typeKey(k){const s=sess();if(!s||s.phase!=='q'||!s.game||s.game.k!=='type'||!s.qs||s.qs.t==null)return false;const q=s.qs,it=cur(),need=typNeed(it);
  if(k==='⌫'){if(q.t.length){q.t.pop();const h=q.hints.indexOf(q.t.length);if(h>=0)q.hints.splice(h,1)}SFX.tap();render();return true}
  if(!/^[a-zA-Z]$/.test(k)||q.t.length>=need.length)return false;const j=q.t.length;q.t.push(need[j]===need[j].toUpperCase()&&need[j]!==need[j].toLowerCase()&&k.toLowerCase()===need[j].toLowerCase()?need[j]:k);SFX.tap();render();return true}
document.addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;const t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.isContentEditable))return;if(!S||!S.view||S.view.n!=='play')return;
  const k=e.key==='Backspace'?'⌫':e.key;if(k==='Enter'){const s=sess();if(s&&s.game&&s.game.k==='type'&&s.phase==='q'&&s.qs.t&&s.qs.t.length>=typNeed(cur()).length){e.preventDefault();answer()}return}
  if(typeKey(k))e.preventDefault()});

/* ---------- 給 index.html 呼叫 ---------- */
window.ENP={
  use(o){({S,esc,render,say,sayEl,answer,shuffle,wrap,SFX}=o)},
  flipDeck,
  init(it,g){if(it.type==='sv')return initSv();if(it.type==='sort')return initSort(it);if(it.type==='chat')return initChat(it);if(it.type==='flip')return initFlip(it);if(g&&it.type==='spell'){if(g.k==='pop')return initPop(it);if(g.k==='rec')return initRec();if(g.k==='type')return initType()}return null},
  body(it,q,locked,g){if(!q)return null;if(it.type==='sort'&&q.map)return sortBody(it,q,locked);if(it.type==='chat'&&q.lane)return chatBody(it,q,locked);if(it.type==='sv'&&q.sel)return svBody(it,q,locked);if(it.type==='flip'&&q.cards)return flipBody(it,q,locked);if(it.type==='spell'&&g){if(g.k==='pop'&&q.bal)return popBody(it,q,locked);if(g.k==='rec'&&q.st)return recBody(it,q,locked);if(g.k==='type'&&q.hints)return typeBody(it,q,locked)}return null},
  judge(it,q,g){if(!q)return null;if(it.type==='sort'&&q.map)return sortJudge(it,q);if(it.type==='chat'&&q.lane)return chatJudge(it,q);if(it.type==='sv'&&q.sel)return svJudge(it,q);if(it.type==='flip'&&q.cards)return flipJudge(it,q);if(it.type==='spell'&&g){if(g.k==='pop'&&q.bal)return popJudge(it,q);if(g.k==='rec'&&q.st)return recJudge(it,q);if(g.k==='type'&&q.hints)return typeJudge(it,q)}return null},
  chatText(it){return chatJoin(it.tiles)},
  fbExtra(it){if(it.type==='chat')return '<button class="btn ghost sm" data-act="enpSayChat" style="justify-self:start">🔊 聽正確的回答</button>';return it.type==='sv'?'<button class="btn ghost sm" data-act="enpSaySv" style="justify-self:start">🔊 聽這個句子</button>':''},
  right(it){if(it.type==='sort')return sortRight(it);if(it.type==='chat')return chatJoin(it.tiles);if(it.type==='sv')return '主詞 '+it.parts[it.s]+'／動詞 '+it.parts[it.v];if(it.type==='flip')return it.pairs.map(p=>p.w+'＝'+p.zh).join('、');return null},
  stop(){recAbort();try{sayEl().pause()}catch(e){}},
  cover:{
    sort:{h:'🧺',d:['oa','ow','o_e','ue','ui','u_e','🔊'],t:'單字掉滿地！聽聽看它怎麼唸，放進正確的發音籃子。'},
    chat:{h:'💬',d:['Hi!','?','👋','💬','OK!'],t:'朋友傳訊息給你了！用字卡排出正確的英文回答他。'},
    sv:{h:'🎣',d:['I','is','are','am','likes','has','🐟'],t:'句子掉進池塘了！用藍網抓「主詞」（誰），紅網抓「動詞」（做什麼／是）。'},
    type:{h:'⌨️',d:['🐯','🦁','A','B','C','📚','⭐'],t:'看圖片和中文，自己把英文單字打出來！'},
    pop:{h:'🎈',d:['a','b','c','e','o','🎈','🎈'],t:'字母氣球飛上天！聽發音，按照順序戳破氣球拼出單字。'},
    rec:{h:'🎤',d:['🔊','🙋','🎵','⭐','ABC'],t:'今天你是小主播！錄下自己唸的單字，和標準發音比一比。'},
    flip:{h:'🃏',d:['?','?','ABC','中','🃏'],t:'牌都蓋起來了！翻出英文和中文配成一對，記住位置越快越好。'}
  },
  acts:{
    enpNet:e=>{const q=sess().qs;if(sess().phase!=='q')return;SFX.tap();q.net=e.dataset.n;render()},
    enpSv:e=>{const s=sess(),q=s.qs;if(s.phase!=='q')return;const i=+e.dataset.i;SFX.tap();
      if(q.sel.s===i){q.sel.s=null;q.net='s'}else if(q.sel.v===i){q.sel.v=null;q.net='v'}
      else{q.sel[q.net]=i;if(q.net==='s'&&q.sel.v===i)q.sel.v=null;if(q.net==='s'&&q.sel.v==null)q.net='v';else if(q.net==='v'&&q.sel.s==null)q.net='s'}
      render()},
    enpSayChat:()=>{const it=cur();if(it)say(chatJoin(it.tiles))},
    enpSw:e=>{const s=sess(),q=s.qs,it=cur();if(s.phase!=='q')return;const i=+e.dataset.i;if(e.dataset.b==='1'&&q.sel!=null&&q.sel!==i){q.map[q.sel]=q.map[i];q.sel=null;SFX.tap();render();return}say(it.words[i][0]);if(e.dataset.b==='1'){delete q.map[i];q.sel=null}else q.sel=q.sel===i?null:i;render()},
    enpBin:e=>{const s=sess(),q=s.qs;if(s.phase!=='q'||q.sel==null)return;q.map[q.sel]=+e.dataset.b;q.sel=null;SFX.tap();render()},
    enpKey:e=>{typeKey(e.dataset.k)},
    enpTHint:()=>{const s=sess(),q=s.qs,it=cur();if(s.phase!=='q')return;const need=typNeed(it);if(q.t.length>=need.length)return;q.hints.push(q.t.length);q.t.push(need[q.t.length]);SFX.tap();render()},
    enpSaySv:()=>{const it=cur();if(it)say(svText(it))},
    enpPop:e=>{const s=sess(),q=s.qs,it=cur();if(s.phase!=='q'||q.done)return;const b=q.bal.find(x=>x.k===+e.dataset.k);if(!b||b.used)return;
      const need=popNeed(it)[q.got];
      if(b.c===need){b.used=true;q.got++;q.fx={k:b.k,c:'boom',t:Date.now()};q.hint=null;SFX.tap();
        if(q.got>=popNeed(it).length){q.done=true;render();setTimeout(()=>{if(S.sess===s&&s.qs===q&&s.phase==='q')answer()},420);return}}
      else{q.miss++;q.fx={k:b.k,c:'shake',t:Date.now()};SFX.no();if(q.miss>=3){render();setTimeout(()=>{if(S.sess===s&&s.qs===q&&s.phase==='q')answer()},450);return}}
      render()},
    enpHint:()=>{const s=sess(),q=s.qs,it=cur();if(s.phase!=='q'||q.done)return;const need=popNeed(it)[q.got];const b=q.bal.find(x=>!x.used&&x.c===need);if(!b)return;q.hint=b.k;q.hints++;say(it.word);render()},
    enpModel:()=>{const it=cur(),q=sess().qs;if(!it)return;q.heard=true;say(it.word);render()},
    enpMine:()=>{const q=sess().qs;playMine(q)},
    enpRec:()=>{const s=sess(),q=s.qs;if(s.phase!=='q')return;if(q.st==='rec'){recStop();return}q.msg='';q.ai=null;recStart(q)},
    enpAi:()=>{const s=sess();if(s.phase!=='q')return;aiListen(cur(),s.qs)},
    enpRate:e=>{const s=sess(),q=s.qs;if(s.phase!=='q'||q.st==='rec')return;q.self=+e.dataset.v;answer()},
    enpFlip:e=>{const s=sess(),q=s.qs,it=cur();if(s.phase!=='q'||q.lock)return;const i=+e.dataset.i,c=q.cards[i];if(!c||q.open.includes(i)||q.got.includes(c.k))return;
      q.open.push(i);if(c.s==='en')say(c.t);else SFX.tap();
      if(q.open.length===2){q.moves++;const [a,b]=q.open.map(j=>q.cards[j]);
        if(a.k===b.k&&a.s!==b.s){q.got.push(a.k);q.open=[];setTimeout(()=>{try{SFX.ok(Math.min(q.got.length,4))}catch(e){}},250);
          if(q.got.length===it.pairs.length){render();setTimeout(()=>{if(S.sess===s&&s.qs===q&&s.phase==='q')answer()},650);return}}
        else{q.lock=true;render();setTimeout(()=>{if(s.qs!==q)return;q.open=[];q.lock=false;if(S.sess===s&&s.phase==='q')render()},900);return}}
      render()}
  }
};
})();
