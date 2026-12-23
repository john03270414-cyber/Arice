/* 學習島・決鬥場新畫面（12/26 10:00 開放，islFullOn() 判斷；老師按「試玩新版本」可以先看）
   - 只管畫面：規則、連線、存成績都還在 duel.js。按鈕的 data-act 和 duel.js 一樣。
   - 比賽時整個畫面就是棋盤：24 座小島排成一圈，題目在中間。橫的平板 9×5、直的 5×9、手機 7×7（題目在上面，看結果時棋盤在上面）。
   - 圖都在 assets/duel/：sprite.webp 是 6×6 格的小圖，順序看 IX；ico() 會把文字裡的表情符號換成這些圖。 */
(function(){
'use strict';
let K=null,X=null,C=null,M={};
const $=id=>document.getElementById(id);
const on=()=>!!(K&&X.fullOn&&X.fullOn());
const esc=s=>X.esc(s);
const AS='assets/duel/',V='?v=20261224a';
/* ---------- 小圖 ---------- */
const IX={'⚓':0,'🌴':1,'🍾':2,'🪸':3,'🎁':4,'🗼':5,'🐙':6,'⭐':7,'🏪':8,'🛖':9,'🌀':10,'🌋':11,'⏳':12,'🐚':13,'🌳':14,'🐋':15,'🏞':16,'🐢':17,'🌙':18,'🛡':19,'❄':20,'🐦':21,'🔄':22,'🎲':23,'🌕':24,'🌊':25,'🌪':26,'☄':27,'🌫':28,'⚡':29,'🔥':30,'👑':31,'🤝':32,'⚔':33,'🏝':34,'🤖':35};
const ds=(n,c)=>`<i class="ds ${c||''}" style="--c:${n%6};--r:${n/6|0}"></i>`;
const LVS={'🚩':'<path d="M6 22V3.500" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/><path d="M6 4h13l-3.600 4L19 12H6z"/>','🏠':'<path d="M12 3.200L2.600 11.600h2.700V21h5v-5.600h3.400V21h5v-9.400h2.700z"/>','🏰':'<path d="M3 21V6.500h3v2.400h2.500V4h2.400v2.200h2.200V4h2.400v4.900H18V6.500h3V21h-6.600v-3.600a2.400 2.400 0 0 0-4.800 0V21z"/>'};
const lv=k=>`<svg class="lv3q" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${LVS[k]}</svg>`;
const RE=new RegExp('('+Object.keys(IX).concat(Object.keys(LVS)).join('|')+')\uFE0F?','gu');
const ico=h=>String(h).replace(RE,(m,k)=>LVS[k]?lv(k):ds(IX[k]));
const sv=d=>`<svg class="ic3" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I={back:sv('<path d="M15 5l-7 7 7 7"/>'),ok:sv('<path d="M5 12.500l4.500 4.500L19 7.500"/>'),no:sv('<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>'),go:sv('<path d="M9 5l7 7-7 7"/>'),snd:sv('<path d="M4 10v4h3.500L12 18V6L7.500 10z" fill="currentColor"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>'),del:sv('<path d="M9 6h11v12H9l-6-6z"/><path d="M12 9.500l5 5M17 9.500l-5 5"/>'),clk:sv('<circle cx="12" cy="13" r="7.500"/><path d="M12 9v4l2.500 2M9.500 2.500h5"/>')};
/* 骰子點數 */
const PIP={1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],4:[[-1,-1],[1,-1],[-1,1],[1,1]],5:[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],6:[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]};
const die=n=>`<svg class="die3q" viewBox="0 0 60 60" role="img" aria-label="${n} 點"><rect x="3" y="5" width="54" height="54" rx="13" fill="#D9CDB8"/><rect x="3" y="2" width="54" height="54" rx="13" fill="#FFFEFA"/>${PIP[n].map(p=>`<circle cx="${30+p[0]*14}" cy="${29+p[1]*14}" r="${n===1?7.500:5.400}" fill="${n===1||n===4?'#D8493C':'#17343C'}"/>`).join('')}</svg>`;
const ZK={國語:'zh',數學:'ma',社會:'so',自然:'sc',英語:'en'},z=s=>'z-'+(ZK[s]||'zh');
const av=(p,c)=>p&&p.sid==='bot'?`<span class="dz-av r3q ${c||''}" style="--av:#DDD5F1">${ds(35)}</span>`:K.avH(p?p.av:'a:0','r3q '+(c||''));
const boat=(p,c)=>`<span class="bt3q ${c||''}">${av(p)}<img src="assets/ui/hull.webp" alt="" width="152" height="54"></span>`;
const unitName=u=>{const t=X.unitTag(u.name),n=String(u.name).slice(t.length).trim();return n?`<b>${esc(t)}</b><small>${esc(n)}</small>`:`<b>${esc(u.name)}</b>`};

/* ---------- 共用的頁首 ---------- */
const top=(t,p,act,label)=>`<header class="h3dq"><button class="u3b" data-act="${act}">${I.back}${label}</button><div><h1>${t}</h1>${p?`<p>${p}</p>`:''}</div></header>`;

/* ---------- 大廳 ---------- */
function vLobby(){const sid=C.me.sid,c=K.dcfg();
  const why=!c.mode||c.mode==='off'?'後台「決鬥場」還沒開放':!K.schoolOK(c,C.me.school)?'後台沒有勾選「'+esc(C.me.school)+'」':'開放時間是 '+esc(K.statusLine(c));
  const note=(!K.openNow(null,C.me.school)&&window.ARPV?`<p class="n3dq">老師預覽：學生現在看不到決鬥場（${why}）。</p>`:'')+(X.isTrialSid(sid)?'<p class="n3dq">老師試玩：比賽紀錄不會存到後台。</p>':'');
  const res=C.resume.map(R=>`<button class="rs3q" data-act="dzResume" data-id="${esc(R.id)}">${ds(33)}<span><b>回到剛剛的決鬥</b><small>${esc(R.subj)}，${(R.P||[]).filter(Boolean).map(p=>esc(p.name)).join(' 對 ')}（${R.local?'同一台平板':'代碼 '+esc(R.code)}）</small></span>${I.go}</button>`).join('');
  const m=[['dzHost',0,'開一個房間','拿到 4 個數字，唸給對手'],['dzJoinView',1,'加入房間','輸入對手的 4 個數字'],['dzLocal',2,'同一台平板','兩個人輪流作答'],['dzBot',3,'跟電腦比','一個人也能玩']];
  return `<div class="lb3q"><section class="hr3q"><img class="q-pic" src="${AS}hero.webp${V}" alt="" width="1800" height="516"><span class="cp3q q-a">${av(C.me)}</span><span class="cp3q q-b"><span class="dz-av r3q q3q">?</span></span>
   <button class="u3b" data-act="dzLeave">${I.back}回島上</button><div class="ht3q"><h1>雙人決鬥場</h1><p>答對才能划船。插旗佔島，時間到比誰的分數多！</p></div></section>
   ${note}${res}<div class="md3q">${m.map(x=>`<button class="mc3q" data-act="${x[0]}"><img src="${AS}m${x[1]}.webp${V}" alt="" width="572" height="352"><span><b>${x[2]}</b><small>${x[3]}</small></span></button>`).join('')}</div>
   <button class="u3b hw3q" data-act="dzGuide">怎麼玩？看圖卡</button></div>`}

/* ---------- 開房間、選科目 ---------- */
const chips=(us,sel,act)=>`<div class="us3q">${us.map(u=>`<button class="uc3q ${sel.includes(u.id)?'on':''}" aria-pressed="${sel.includes(u.id)}" data-act="${act}" data-v="${esc(u.id)}"><i>${I.ok}</i><span>${unitName(u)}</span></button>`).join('')}</div>`;
const all=(n,m,act)=>`<button class="lk3" data-act="${act}">${n===m?'全部取消':'全選'}</button>`;
function vSetup(){const s=C.setup,L=!!s.local;const ch=K.subjChoices(C.me.sid).filter(x=>x.n>=8);const T=L?'同一台平板雙人':s.bot?'跟電腦比':'開一個房間';
  if(!ch.length)return top(T,'','dzBack','決鬥場')+'<section class="pn3q"><p>你的科目還沒有開放足夠的單元（每科至少要 8 題）。等老師開放更多單元再來比吧！</p></section>';
  const cur=s.subj?ch.find(x=>x.subj===s.subj):null,n=cur?K.cntOf(s.subj,cur.pub,s.units):0;
  const others=L?X.kids().filter(x=>x.id!==C.me.sid).sort((a,b)=>(b.school===C.me.school)-(a.school===C.me.school)||String(a.name).localeCompare(String(b.name),'zh-Hant')):[];
  const g=s.g,mix=L&&s.p2&&g&&cur&&g.pub!==cur.pub,gu=mix?K.openUnits(s.subj,g.pub):[],n2=mix?K.cntOf(s.subj,g.pub,g.units):0,bad=L&&s.p2&&cur&&g&&!g.pub;
  const ready=cur&&n>=8&&(!L||(s.p2&&!bad&&(!mix||n2>=8)));
  const tip=!cur?'先選一個科目':n<8?'至少要 8 題，再多選一些單元':L&&!s.p2?'先選對手':bad?esc(s.p2.name)+' 的學校這一科還沒有開放的單元，換一科或換對手':mix&&n2<8?esc(s.p2.name)+' 的範圍至少要 8 題':'可以出 '+n+' 題';
  const p2=(x,id)=>`<button class="pk3q ${s.p2&&s.p2.sid===id?'on':''}" aria-pressed="${!!(s.p2&&s.p2.sid===id)}" data-act="dzP2" data-v="${esc(id)}">${K.avH(id==='guest'?'a:12':X.avCode(id),'r3q')}<b>${esc(x)}</b></button>`;
  return `<div class="st3 ${cur?z(s.subj):''}">${top(T,'','dzBack','決鬥場')}
  ${L?`<section class="pn3q"><h2>對手是誰？<small>${esc(C.me.name)} 先答第一題</small></h2><div class="ps3dq">${others.map(x=>p2(x.name,x.id)).join('')}${p2('訪客','guest')}</div></section>`:''}
  <section class="pn3q"><h2>科目</h2><div class="sj3q">${ch.map(x=>`<button class="sc3q ${z(x.subj)} ${s.subj===x.subj?'on':''}" aria-pressed="${s.subj===x.subj}" data-act="dzSubj" data-v="${x.subj}"><img src="assets/ui/isl-${ZK[x.subj]}-2.webp" alt="" width="460" height="330"><b>${x.subj}</b><small>${esc(x.pub)}版</small></button>`).join('')}</div>
   ${cur?`<div class="sp3"><h2>${mix?esc(C.me.name)+' 的範圍':'範圍'}<small>${esc(cur.pub)}版，選了 ${s.units.length} 個</small></h2>${all(s.units.length,cur.units.length,'dzAllU')}</div>${chips(cur.units,s.units,'dzUnit')}`:''}
   ${mix?`<div class="sp3"><h2>${esc(s.p2.name)} 的範圍<small>${esc(g.pub)}版，各考各的</small></h2>${all(g.units.length,gu.length,'dzLAll')}</div>${gu.length?chips(gu,g.units,'dzLUnit'):''}`:''}</section>
  <footer class="ft3dq"><div class="tm3q" role="group" aria-label="比賽時間">${K.MINS.map(m=>`<button class="${s.mins===m?'on':''}" aria-pressed="${s.mins===m}" data-act="dzMins" data-v="${m}">${m} 分鐘</button>`).join('')}</div><p>${tip}</p><button class="go3q" data-act="dzCreate" ${ready&&!C.busy?'':'disabled'}>${L||s.bot?'開始決鬥':'建立房間'}${I.go}</button></footer></div>`}
const pad=()=>`<div class="kp3q">${['1','2','3','4','5','6','7','8','9','清除','0','⌫'].map(k=>`<button data-act="dzJKey" data-k="${k}" ${k==='⌫'?'aria-label="刪掉一個"':''}>${k==='⌫'?I.del:k}</button>`).join('')}</div>`;
const dg=a=>`<div class="dg3q">${[0,1,2,3].map(i=>`<i class="${a[i]?'q-f':''}">${esc(a[i]||'')}</i>`).join('')}</div>`;
function vJoin(){return `<div class="st3">${top('加入房間','','dzBack','決鬥場')}<section class="pn3q jn3q"><div class="jl3q"><img src="${AS}m1.webp${V}" alt="" width="572" height="352"><p>${C.busy?'尋找房間中…':'看對手平板上的 4 個數字，<br>輸入完會自動加入。'}</p>${dg(C.joinBuf)}</div>${pad()}</section></div>`}
function vGSetup(){const R=C.R,g=C.gset,us=K.openUnits(R.subj,g.pub),n=K.cntOf(R.subj,g.pub,g.units);
  return `<div class="st3 ${z(R.subj)}">${top('加入房間 '+esc(C.code),'','dzGBack','決鬥場')}<section class="pn3q"><p class="lead3q">${esc(R.P[0].name)} 開了一場 <b>${esc(R.subj)}</b> 決鬥（${esc(R.pub)}版）。你的學校用 <b>${esc(g.pub)}版</b>，所以各考各的版本，只看答對答錯。</p>
   <div class="sp3"><h2>你的範圍<small>選了 ${g.units.length} 個</small></h2>${all(g.units.length,us.length,'dzGAll')}</div>${chips(us,g.units,'dzGUnit')}</section>
   <footer class="ft3dq"><p>${n<8?'至少要 8 題，再多選一些單元':'可以出 '+n+' 題'}</p><button class="go3q" data-act="dzGJoin" ${n>=8&&!C.busy?'':'disabled'}>加入決鬥${I.go}</button></footer></div>`}
function vWait(){const R=C.R;if(!R)return '<p class="lead3q">連線中…</p>';const P=R.P||[];const mix=P[1]&&R.mixed;
  const one=(p,i)=>`<div class="wp3q p${i} ${p?'':'q-em'}">${p?boat(p):`<span class="bt3q"><span class="dz-av r3q q3q">?</span><img src="assets/ui/hull.webp" alt="" width="152" height="54"></span>`}<b>${p?esc(p.name):'等對手加入…'}</b>${p?`<small>${esc(p.school||'')}${mix?`<br>${esc(p.pub)}版，${(p.units||[]).length} 個單元`:''}</small>`:''}</div>`;
  return `<div class="st3 ${z(R.subj)}">${top('決鬥房間',esc(R.subj)+'，'+(mix?'各考各的版本':esc(R.pub)+'版 '+(R.units||[]).length+' 個單元')+'，'+R.mins+' 分鐘','dzQuit','離開')}
   <section class="wt3q"><div class="sg3q"><p>${C.role==='h'?'請對手按「加入房間」，輸入這 4 個數字':'已經加入房間，等房主按「開始決鬥」'}</p>${dg(String(R.code))}</div><div class="wv3q">${one(P[0],0)}<em>VS</em>${one(P[1],1)}</div>
   ${C.role==='h'?`<button class="go3q" data-act="dzStart" ${P[1]?'':'disabled'}>開始決鬥${I.go}</button>`:''}</section></div>`}

/* ---------- 棋盤的位置：三種排法，用 CSS 規則存起來，船只要換 class 就會滑過去 ---------- */
const GRID={l:{q:'(min-width:701px) and (min-height:560px) and (orientation:landscape)',x:[0,11.11,22.22,33.33,44.44,55.55,66.66,77.77,88.88,100],y:[0,17,39,61,83,100],
   rc:i=>i<5?[4-i,0]:i<13?[0,i-4]:i<17?[i-12,8]:[4,24-i]},
  p:{q:'(min-width:701px) and (min-height:560px) and (orientation:portrait)',x:[0,17.500,39.170,60.830,82.500,100],y:[0,11.11,22.22,33.33,44.44,55.55,66.66,77.77,88.88,100],rc:i=>i<9?[8-i,0]:i<13?[0,i-8]:i<21?[i-12,4]:[8,24-i]},
  s:{q:'(max-width:700px),(max-height:559px)',x:[0,1,2,3,4,5,6,7].map(k=>k*100/7),y:[0,1,2,3,4,5,6,7].map(k=>k*100/7),rc:i=>i<7?[6-i,0]:i<13?[0,i-6]:i<19?[i-12,6]:[6,24-i]}};
function posCSS(){let s='';for(const k in GRID){const g=GRID[k];s+='@media '+g.q+'{';for(let i=0;i<24;i++){const[r,c]=g.rc(i);const f=v=>v.toFixed(3)+'%';s+=`.at${i}{left:${f(g.x[c])};top:${f(g.y[r])};width:${f(g.x[c+1]-g.x[c])};height:${f(g.y[r+1]-g.y[r])}}`}s+='}'}return s}

/* ---------- 比賽 ---------- */
function mount(){const R=C.R,L=!!C.local;X.$('#app').innerHTML=`<div class="dz d3" id="d3play"><div id="d3cn"></div>
  <header class="tb3q"><div class="tc3q p0" id="d3c0" data-p="0"><div class="tn3q"></div></div><div class="md3tq"><div class="tm3dq"><b id="d3tm">--:--</b></div><div id="d3md"></div><button class="qu3q" data-act="${C.role==='h'?'dzEndNow':'dzQuit'}">${C.role==='h'?'提前結束':'離開比賽'}</button></div><div class="tc3q p1" id="d3c1" data-p="1"><div class="tn3q"></div></div></header>
  <div class="br3q" id="d3br"><div class="rg3q" id="dzboard">${K.CELLS.map((c,i)=>`<div class="c3q at${i} k-${c.t}" id="d3k${i}">${ds(IX[c.ic.replace('\uFE0F','')])}<b>${esc(c.n)}</b></div>`).join('')}<div class="cs3q" id="d3cs"></div>${[0,1].map(i=>`<span class="tk3dq t${i}" id="d3t${i}"></span>`).join('')}</div>
  <main class="ct3q" id="d3ct" ${L?'':'data-p="'+K.myIdx()+'"'}></main></div></div>`;
  M={at:R.at,h:{},sc:[null,null],ln:[landN(0),landN(1)]}}
function set(id,h,el){if(M.h[id]===h)return false;M.h[id]=h;const e=el||$(id);if(e)e.innerHTML=h;return true}
const landN=i=>{let n=0,v=0;for(const k in C.R.land){const L=C.R.land[k];if(L.o===i){n++;v+=K.LANDV[L.lv]}}return [n,v]};
function card(p,i){const now=K.hnow(),st=[];
  if(p.boss)st.push(`<span class="s-b">${ds(6)}還要答對 ${Math.max(0,p.boss.hp)} 題</span>`);if(p.stuck)st.push(`<span>${ds(12)}卡在流沙</span>`);if(p.dbl)st.push(`<span class="s-d">${ds(23)}下次 ×2</span>`);if(now<p.frozenUntil)st.push(`<span class="s-i">${ds(20)}冰凍中</span>`);
  const slot=[0,1,2,3].map(j=>{const k=p.items[j],T=k&&K.ITEMS[k];if(!T)return '<span class="s3q q-e"></span>';const use=(C.local||i===K.myIdx())&&k!=='shield'&&C.R.status==='play';const h=ico(T.ic)+`<small>${T.n.replace('海鷗偷分','偷分').replace('交換位置','交換')}</small>`;return use?`<button class="s3q" data-act="dzUse" data-k="${k}" aria-label="使用${esc(T.n)}：${esc(T.d)}">${h}</button>`:`<span class="s3q q-h">${h}</span>`}).join('');
  const[n,v]=M.ln[i];
  return `${av(p)}<div class="nm3q"><b>${esc(p.name)}</b>${!C.local&&i===K.myIdx()?'<em>你</em>':''}</div><div class="sc3dq"><strong>${p.score}</strong><small>分</small><span aria-label="佔了 ${n} 座島，地產 ${v} 分">${lv('🚩')}${n}</span></div><div class="it3q">${st.length?`<div class="ss3q">${st.join('')}</div>`:''}<div class="sl3q">${slot}</div></div>`}
function evs(){const R=C.R,r=R.r,n=r?r.n:0,o=[];if(R.ev&&n<=R.ev.until&&(R.ev.k==='tide'||R.ev.k==='fog'))o.push(`<span class="ev3dq">${ico(R.ev.ic)}${esc(R.ev.n)}${R.ev.k==='tide'?' ×2':''}</span>`);
  if(R.status==='play'&&R.endAt&&K.hnow()>=R.endAt-60000)o.push(`<span class="ev3dq q-hot">${ds(30)}得分 ×2</span>`);return o.join('')||`<span class="rn3q">${n?'第 '+n+' 回合':'準備開始'}</span>`}
/* 題目 */
const big=it=>it.opts.every(o=>String(o).length<=3);
function ansBox(it,q){const d=q.done;
  if(it.type==='mc'||it.type==='listen'){let hit=false;return `<div class="op3q ${big(it)?'q-bg':it.opts.some(o=>String(o).length>8)?'q-one':''}">${q.order.map(i=>{let c='';if(d){if(i===it.a)c='q-rt';else if(!hit&&it.opts[i]===d.a){c='q-wr';hit=true}else c='q-of'}return `<button class="o3q ${c}" ${d?'disabled':''} data-act="dzPick" data-i="${i}">${esc(it.opts[i])}${c==='q-rt'?`<i>${I.ok}</i>`:c==='q-wr'?`<i>${I.no}</i>`:''}</button>`}).join('')}</div>`}
  if(it.type==='multi'){const A=new Set(it.ans);return `${d?'':'<p class="hi3q">符合的全部點起來，不能漏也不能多</p>'}<div class="mu3dq">${it.items.map((x,i)=>{const s=q.sel.includes(i),c=d?(A.has(i)?(s?'q-rt':'q-ms'):s?'q-wr':'q-of'):s?'on':'';return `<button class="m3q ${c}" ${d?'disabled':''} aria-pressed="${s}" data-act="dzTog" data-i="${i}">${esc(x)}</button>`}).join('')}</div>${d?'':`<button class="go3q sm" data-act="dzCheck" ${q.sel.length?'':'disabled'}>送出</button>`}`}
  if(it.type==='num'){const fr=it.ans.t==='frac';if(d)return `<p class="ya3q">你的答案：<b class="${d.ok?'q-g':'q-r'}">${esc(d.a||'')}</b></p>`;
    const nb=(f,v,ph)=>`<button class="nb3q ${q.f===f?'on':''}" data-act="dzNF" data-f="${f}" aria-label="${ph}">${esc(v)||`<span>${ph}</span>`}</button>`;
    return `<div class="nu3q"><div class="nl3q">${fr?`<div class="fr3q">${it.ans.mix?nb('w',q.w,'整數'):''}<div class="fc3q">${nb('n',q.n,'分子')}<i></i>${nb('d',q.d,'分母')}</div></div>`:`<span class="nb3q on q-w">${esc(q.s)||'<span>答案</span>'}</span>`}${it.ans.u?`<b class="un3q">${esc(it.ans.u)}</b>`:''}</div>
     <div class="kp3q">${['7','8','9','4','5','6','1','2','3',fr?'':'.','0','⌫'].map(k=>k?`<button data-act="dzKey" data-k="${k}" ${k==='⌫'?'aria-label="刪掉一個"':''}>${k==='⌫'?I.del:k}</button>`:'<span></span>').join('')}</div><button class="go3q sm" data-act="dzCheck" ${(fr?q.n&&q.d:q.s)?'':'disabled'}>送出</button></div>`}
  return ''}
const qBody=it=>it.type==='listen'?`<div class="ls3dq"><button data-act="dzSay" aria-label="再聽一次">${I.snd}</button><p>聽聽看，選出你聽到的</p></div>`:`<div class="qt3q">${esc(it.q)}</div>${it.img?`<div class="fg3dq">${it.img}</div>`:''}`;
const why=(it,ok,t)=>`<div class="wh3q ${ok?'ok':'no'}"><b>${t}</b>${ok?'':`<p>正確答案：<strong>${esc(X.rightText(it))}</strong></p>`}${it.exp?`<p>${esc(it.exp)}</p>`:''}</div>`;
function shop(i){const R=C.R,p=R.P[i];if(!p||!p.shop||R.status!=='play')return '';
  return `<div class="sh3q" data-p="${i}"><p>${ds(8)}<b>${C.local?esc(p.name)+' 的':''}小賣店開門了</b><span>你有 ${p.score} 分，道具 ${p.items.length}/4</span></p><div>${Object.entries(K.ITEMS).map(([k,T])=>`<button data-act="dzBuy" data-k="${k}" ${p.score>=T.cost&&p.items.length<4?'':'disabled'}>${ico(T.ic)}<span><b>${T.n}</b><em>${T.cost} 分</em><small>${T.d}</small></span></button>`).join('')}</div></div>`}
/* 一回合的結果：骰子、划到哪裡、發生什麼事。骰子那一排（rolls）手機放在棋盤中間，平板放在兩人的卡片裡 */
const num=s=>s.replace(/([+＋]\d+)/g,'<em class="q-up">$1</em>').replace(/([−-]\d+)/g,'<em class="q-dn">$1</em>');
const tGo=x=>x.roll?.55+x.roll*.19:0;
function rolls(x){let roll=x.roll,dbl=false;if(roll&&x.msgs.includes('🎲 雙倍骰！')){dbl=true;roll/=2}const cell=K.CELLS[x.roll?(x.from+x.roll)%24:x.from];
  return `<div class="rm3q">${x.roll?`<span class="dw3q">${die(Math.max(1,Math.min(6,Math.round(roll))))}${dbl?'<em>×2</em>':''}</span>${I.go}`:''}<span class="rl3q" style="--d:${tGo(x).toFixed(2)}s">${ds(IX[cell.ic.replace('\uFE0F','')])}<small>${x.roll?esc(cell.n):'留在'+esc(cell.n)}</small></span></div>`}
function resCard(i,rs){const p=C.R.P[i],x=rs[i];if(!p||!x)return '';const t0=tGo(x);let past=false;const li=x.msgs.map(m=>{if(/^擲出/.test(m)){past=true;return ''}if(/^🎲 雙倍骰！$/u.test(m))return '';const d=past?t0:0;return `<li style="--d:${d.toFixed(2)}s">${ico(num(esc(m)))}</li>`}).join('');
  return `<div class="rc3q p${i} ${x.ok?'ok':'no'}"><div class="rh3q">${av(p)}<b>${esc(p.name)}</b><i>${x.ok?I.ok:I.no}</i></div>${rolls(x)}<ul>${li}</ul></div>`}
function center(){const R=C.R,r=R.r,L=!!C.local,now=K.hnow();
  if(!r){const l=Math.ceil((R.startAt-now)/1000);return {k:'cd',c:'q-cd',h:`<div class="cd3q"><b>${l>0?l:'開始！'}</b><p>${L?esc(R.P[0].name)+' 先答，輪流作答':R.bot?'你和電腦同時答同一題，比誰快又準':R.mixed?'兩台會同時出題，各考各的版本':'兩台會同時出同一題'}</p></div>`}}
  const me=L?r.turn:K.myIdx(),opp=1-me;
  if(r.done&&r.res){const it=L?null:K.itemFor(me);const ord=L?[0,1]:[me,opp];
    return {k:'r'+r.n,c:'q-res',h:`<div class="rw3q">${ord.map(i=>resCard(i,r.res)).join('')}</div>${it?`<p class="ae3q"><b>正確答案：${esc(X.rightText(it))}</b>${it.exp?`<span>${esc(it.exp)}</span>`:''}</p>`:''}${L?shop(0)+shop(1):shop(me)}${L||R.bot?`<button class="go3q nx3dq" data-act="dzNext2">${L?'下一回合':'下一題'}${I.go}</button>`:'<p class="wa3q">下一題準備中<i></i><i></i><i></i></p>'}`}}
  const it=K.itemFor(me);if(!it)return {k:'w',c:'',h:'<p class="wa3q">題目載入中<i></i><i></i><i></i></p>'};
  const qk=K.qkey(r.n,me),q=C.qs[qk]||(C.qs[qk]=K.newQ(it)),p=R.P[me],o=R.P[opp],mine=r.ans[me];
  const who=L?`<span class="tu3q p${me}">${av(p)}輪到 ${esc(p.name)}</span>`:'';
  if(q.done||mine||(L&&r.fbAt)){const d=q.done||mine;const qq=q.done?q:Object.assign({},q,{done:d||{ok:false,a:''}});const ok=!!(d&&d.ok);
    const nx=L?`<button class="go3q nx3dq" data-act="dzNext">${r.step===1?'看這回合結果':'換 '+esc(o.name)+' 作答'}${I.go}</button>`:o?`<p class="wa3q">${r.ans[opp]?'馬上結算':R.bot?'電腦船長還在想':'等對手作答'}<i></i><i></i><i></i></p>`:'';
    return {k:qk+'f',c:'q-fb '+(ok?'ok':'no')+(it.img?' q-im':''),h:`${who}${qBody(it)}${ansBox(it,qq)}${why(it,ok,ok?'答對了！':d?'答錯了':'時間到，沒有作答')}${nx}`}}
  const ice=now<p.frozenUntil,fog=R.ev&&R.ev.k==='fog'&&r.n<=R.ev.until&&now<r.at+2000;
  const say=L?esc(K.pubFor(R,me))+'版，答對才能擲骰子':r.ans[opp]?`<b class="hu3q">${ds(29)}對手已經答了！</b>`:R.mixed?'你考 '+esc(K.pubFor(R,me))+'版，答對才能走':'同一題，比誰快又準';
  return {k:qk,c:'q-qs t-'+it.type+(it.img?' q-im':'')+(ice?' q-ice':''),h:`<div class="qh3q">${who}<span>${say}</span><b class="qs3q" id="d3qs"></b></div><div class="qb3q"><i id="d3qb"></i></div>${qBody(it)}${ice?`<div class="ic3dq">${ds(20)}<b>${L?esc(p.name)+' ':'你'}被冰凍了！</b><span id="d3ice"></span></div>`:fog?`<div class="ic3dq q-fg">${ds(28)}<b>海上起大霧</b><span>選項馬上出現…</span></div>`:ansBox(it,q)}${shop(me)}`}}
function fit(){const c=$('d3ct');if(!c)return;c.classList.remove('f1','f2','f3q');for(const k of['f1','f2','f3q']){if(c.scrollHeight<=c.clientHeight+3)break;c.classList.add(k)}}
function clock(){const R=C.R,now=K.hnow();const t=$('d3tm');if(!t)return;const left=Math.max(0,now<R.startAt?R.mins*60000:R.endAt-now);const s=Math.floor(left/60000)+':'+String(Math.floor(left/1000)%60).padStart(2,'0');if(t.textContent!==s)t.textContent=s;t.parentNode.classList.toggle('q-hot',left<60000&&now>=R.startAt);
  if(R.r&&!R.r.done){const Q=R.qms||30000,l=Math.max(0,R.r.at+Q-now),b=$('d3qb'),n=$('d3qs');if(b){b.style.transform=`scaleX(${(l/Q).toFixed(4)})`;b.parentNode.classList.toggle('q-hot',l<=5500)}if(n){const v=Math.ceil(l/1000)+' 秒';if(n.textContent!==v)n.textContent=v;n.classList.toggle('q-hot',l<=5500)}
    const e=$('d3ice'),p=R.P[C.local?R.r.turn:K.myIdx()];if(e&&p)e.textContent='還有 '+Math.max(0,Math.ceil((p.frozenUntil-now)/1000))+' 秒'}}
function tokens(warp){const R=C.R,P=R.P,two=P[0]&&P[1]&&C.disp[0]===C.disp[1];for(let i=0;i<2;i++){const e=$('d3t'+i),p=P[i];if(!e)continue;if(!p){e.hidden=true;continue}
  set('tk'+i,boat(p),e);const far=warp===i||warp===2||(M.d&&M.d[i]!=null&&(C.disp[i]-M.d[i]+24)%24>1);const c=`tk3dq t${i} at${C.disp[i]}${two?' q-two':''}${!C.local&&i===K.myIdx()||C.local&&R.r&&!R.r.done&&R.r.turn===i?' q-me':''}${far?' q-wp':''}`;if(e.className!==c){const mv=M.d&&M.d[i]!=null&&M.d[i]!==C.disp[i];e.className=c;if(mv&&!far&&e.firstChild&&e.firstChild.animate&&!X.calm())e.firstChild.animate([{transform:'translate(-50%,0) rotate(0)'},{transform:'translate(-50%,-26%) rotate(-7deg)',offset:.45},{transform:'translate(-50%,0) rotate(0)'}],{duration:190,easing:'ease-out'})}}
  M.d=C.disp.slice()}
function lands(){const R=C.R;for(let i=0;i<24;i++){const L=R.land[i],k=L?L.o+'-'+L.lv:'';if(M.h['l'+i]===k)continue;const first=M.h['l'+i]===undefined&&!k;M.h['l'+i]=k;if(first)continue;const e=$('d3k'+i);if(!e)continue;e.classList.remove('o0','o1');const u=e.querySelector('u');if(u)u.remove();if(L){e.classList.add('o'+L.o);const n=document.createElement('u');n.innerHTML=lv(['','🚩','🏠','🏰'][L.lv]);e.appendChild(n)}}}
function float(i,d){const e=$('d3c'+i);if(!e||X.calm())return;const f=document.createElement('span');f.className='fl3q '+(d>0?'q-up':'q-dn');f.textContent=(d>0?'+':'−')+Math.abs(d);e.appendChild(f);setTimeout(()=>f.remove(),1700)}
function play(){const R=C.R;if(!$('d3play')||M.at!==R.at){mount();window.scrollTo(0,0)}
  const r=R.r,P=R.P;if(!C.animT&&!(r&&r.done&&C.lastRes!==r.n))C.disp=P.map(p=>p?p.pos:0);
  const sail3=!!C.animT||!!(r&&r.done&&C.lastRes!==r.n);if(!sail3)M.ln=[landN(0),landN(1)]; /* 船還在走：先不插旗、不加座數 */
  set('d3cn',K.connBanner());set('d3md',evs());
  for(let i=0;i<2;i++){const p=P[i];if(!p)continue;const hot=C.local&&r&&!r.done&&r.turn===i;const box=$('d3c'+i);set('c'+i,card(p,i),box.firstElementChild);box.classList.toggle('on',C.local?!!hot:i===K.myIdx());box.classList.toggle('q-dim',!!(C.local&&r&&!r.done&&!hot));if(M.sc[i]!=null&&M.sc[i]!==p.score)float(i,p.score-M.sc[i]);M.sc[i]=p.score}
  const c=center(),ct=$('d3ct'),br=$('d3br');const cls='ct3q '+z(R.subj)+' '+c.c;if(M.cls!==cls){M.cls=cls;ct.className=cls;br.classList.toggle('q-res',c.c==='q-res');if(C.local&&r)ct.dataset.p=r.turn}
  if(set('d3ct',c.h)){fit();if(M.k!==c.k){M.k=c.k;ct.scrollTop=0;if(!/f$/.test(c.k)&&scrollY>4&&matchMedia(GRID.s.q).matches)scrollTo(0,0);if(ct.animate&&!X.calm()&&c.k!=='cd')ct.animate([{transform:'translateY(14px)',opacity:.35},{transform:'none',opacity:1}],{duration:240,easing:'cubic-bezier(.2,1,.4,1)'})}}
  set('d3cs',r&&r.done&&r.res?r.res.map((x,i)=>x&&P[i]?`<div class="cr3q">${av(P[i])}${rolls(x)}</div>`:'').join(''):'');
  if(!C.animT)tokens();if(!sail3)lands();
  clock()}
/* 擲骰子、划船：先等骰子停下來，再一格一格走；被漩渦或風帶走就直接滑過去 */
function sail(done){const R=C.R,rs=(R.r&&R.r.res)||[];const Q=[0,1].map(i=>{const p=R.P[i],x=rs[i];if(!p)return [];const L=[];let at=x?x.from:p.pos;if(x){C.disp[i]=x.from;for(let k=1;k<=(x.roll||0);k++){at=(x.from+k)%24;L.push(at)}}if(p.pos!==at)L.push(-1,-1,p.pos+100);return L});
  let wait=Q.some(q=>q.length&&q[0]>=0&&q[0]<100)?3:0;tokens();
  return ()=>{if(wait>0){wait--;return 'wait'}let mv=false,wp=null;Q.forEach((q,i)=>{if(!q.length)return;const v=q.shift();mv=true;if(v<0)return;if(v>=100){C.disp[i]=v-100;wp=wp==null?i:2}else C.disp[i]=v});if(mv){tokens(wp);return 'go'}done&&done();return ''}}

/* ---------- 結果 ---------- */
function wrong(p,you){return p.wrong&&p.wrong.length?`<ul class="wl3q">${p.wrong.map(w=>`<li><p>${esc(w.q)}</p><div><span class="q-r">${you?'你答':'答'} ${esc(w.a||'（沒作答）')}</span><span class="q-g">正確答案 ${esc(w.r)}</span></div>${w.x?`<small>${esc(w.x)}</small>`:''}</li>`).join('')}</ul>`:'<p class="lead3q">這場全部答對，太強了！</p>'}
function vEnd(){const R=C.R,F=R&&R.final;if(!F)return '<p class="lead3q">結算中…</p>';const L=!!C.local,me=K.myIdx(),mine=F.P[me],win=F.win,iWin=!!(win&&mine&&win===mine.name);
  const t=!win?'平手！':L||!iWin?esc(win)+' 獲勝！':'你贏了！';
  const c=(p,i)=>p?`<div class="ec3q p${i} ${win===p.name?'q-w':''}"><h2>${esc(p.name)}</h2><strong>${p.total}</strong><p><span>分數 ${p.score}</span><span>${lv('🚩')}地產 ${p.land}</span></p><p><span>答對 ${p.ok}／${p.n} 題</span><span>最長連對 ${p.best} 題</span></p></div>`:'';
  const cap=(p,s)=>p?`<span class="cp3q ${s} ${win===p.name?'q-w':''}">${win===p.name?ds(31,'q-cw'):''}${av(p)}</span>`:'';
  return `<div class="en3q"><section class="hr3q"><img class="q-pic" src="${AS}hero.webp${V}" alt="" width="1800" height="516">${cap(F.P[0],'q-a')}${cap(F.P[1],'q-b')}<button class="u3b" data-act="dzHome">${I.back}決鬥場</button><div class="ht3q"><h1>${t}</h1></div></section>
   <div class="es3q">${c(F.P[0],0)}${c(F.P[1],1)}</div>${L||R.bot?`<button class="go3q" data-act="dzAgain">再比一場${I.go}</button>`:''}
   ${L?`<div class="ew3q">${F.P.filter(Boolean).map(p=>`<section class="pn3q"><h2>${esc(p.name)} 答錯的題目</h2>${wrong(p,false)}</section>`).join('')}</div>`:mine?`<section class="pn3q"><h2>你這場答錯的題目${!iWin&&win&&mine.wrong&&mine.wrong.length?'<small>學會了再來挑戰！</small>':''}</h2>${wrong(mine,true)}</section>`:''}</div>`}

const VIEW={lobby:vLobby,setup:vSetup,join:vJoin,gsetup:vGSetup,wait:vWait,end:vEnd};
function init(k){K=k;X=k.X;C=k.C;X.calm=X.calm||(()=>matchMedia('(prefers-reduced-motion:reduce)').matches);if(!$('d3pos')){const s=document.createElement('style');s.id='d3pos';s.textContent=posCSS();document.head.appendChild(s)}
  let t=0;addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(()=>{if($('d3play'))fit()},120)})}
window.DUEL3={init,on,ico,play,tokens,lands,sail,view:p=>VIEW[p]?`<div class="dz d3 v-${p}">${K.connBanner()}${VIEW[p]()}</div>`:'',
  flash:(t,ic)=>`<i class="fi3q">${ico(ic||'⚡')}</i><b>${esc(String(t).replace(RE,'')).replace(/！(?=.)/,'！<br>')}</b>`};
})();
