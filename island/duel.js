/* 學習島・雙人決鬥場（參考勇者衝鋒的決鬥場，改成海島主題）
   - 兩台平板：房主的平板跑整場比賽，寫一份房間文件 duel/<房主代號>_<4位數>；
     對手只寫自己的作答 duelin/<對手代號>_<房間>，畫面照房間文件畫。
     文件 id 都用自己的學生代號開頭，資料庫規則本來就允許，不用改規則。
   - 同一台平板：兩個人輪流作答，不用連線。
   - 跟電腦比（老師 12/22，在家一個人也能玩）：規則和兩台平板一樣，對手由 botTick 作答、用道具。強度固定、不看比分放水，也不寫房間文件；成績照樣存到 duelres（bot:1）。
   - 題目只從老師在學習島「已經開放」的單元出（＝學過的），每個人用自己學校的版本。
   - 老師在後台「⚔️ 決鬥場」設定開放日期和學校；沒設定＝學生看不到。
   - 12/26 10:00 起的新畫面在 duel3.js／duel3.css（D3() 有值的時候用新的）；這裡的 v 開頭畫面是舊的，規則兩邊共用。
   - 斷線：雙方每 8 秒互報一次平安，超過 20 秒沒消息就顯示提醒；重新整理後可以「回到決鬥」。 */
(function(){
'use strict';
let X=null;
const HB_MS=8000,LOST_MS=20000,START_MS=3500,FREEZE_MS=6000,RES_MS=5200,RESL_MS=6500,FB_MS=9000;
const qms=subj=>subj==='數學'?40000:30000;
const CELLS=[
 {t:'start',n:'碼頭',ic:'⚓'},{t:'land',n:'椰子灘',ic:'🌴'},{t:'chance',n:'漂流瓶',ic:'🍾'},{t:'land',n:'珊瑚礁',ic:'🪸'},{t:'chest',n:'沉船寶箱',ic:'🎁'},{t:'land',n:'燈塔',ic:'🗼'},
 {t:'boss',n:'大章魚',ic:'🐙'},{t:'land',n:'海星灣',ic:'⭐'},{t:'shop',n:'小賣店',ic:'🏪'},{t:'land',n:'漁村',ic:'🛖'},{t:'portal',n:'大漩渦',ic:'🌀'},{t:'land',n:'火山口',ic:'🌋'},
 {t:'trap',n:'流沙',ic:'⏳'},{t:'land',n:'貝殼沙洲',ic:'🐚'},{t:'chance',n:'漂流瓶',ic:'🍾'},{t:'land',n:'紅樹林',ic:'🌳'},{t:'chest',n:'沉船寶箱',ic:'🎁'},{t:'land',n:'鯨魚灣',ic:'🐋'},
 {t:'boss',n:'大章魚',ic:'🐙'},{t:'land',n:'雨林瀑布',ic:'🏞️'},{t:'shop',n:'小賣店',ic:'🏪'},{t:'land',n:'海龜島',ic:'🐢'},{t:'portal',n:'大漩渦',ic:'🌀'},{t:'land',n:'星光沙灘',ic:'🌙'}];
const LV=['','🚩','🏠','🏰'],TOLL=[0,8,16,30],LANDV=[0,10,25,45];
const ITEMS={shield:{n:'防護罩',ic:'🛡️',cost:15,d:'自動擋下一次過路費、偷分或扣分'},freeze:{n:'冰凍',ic:'❄️',cost:20,d:'對手 6 秒不能作答'},steal:{n:'海鷗偷分',ic:'🐦',cost:20,d:'立刻偷走對手 15 分'},swap:{n:'交換位置',ic:'🔄',cost:15,d:'和對手的船交換位置'},dice:{n:'雙倍骰',ic:'🎲',cost:15,d:'下一次擲骰點數 ×2'}};
const EVENTS={tide:{n:'滿月大潮',ic:'🌕',d:'接下來 3 回合，所有得分 ×2！'},wave:{n:'大浪來了',ic:'🌊',d:'大浪打來，兩人都後退 3 格！'},storm:{n:'龍捲風',ic:'🌪️',d:'兩人都被吹到隨機的地方！'},meteor:{n:'流星雨',ic:'☄️',d:'落後的人 +20，領先的人 +5！'},fog:{n:'海上濃霧',ic:'🌫️',d:'接下來 3 回合，選項晚 2 秒才出現！'},kraken:{n:'章魚來襲',ic:'🐙',d:'大章魚纏住領先的人！'}};
const OKT=new Set(['mc','num','multi','listen']);
const MINS=[6,8,10];
/* 電腦對手：答對率和作答秒數（最快、最慢）。要調強度改這裡就好 */
const BOT={name:'電腦船長',av:'f:4',acc:.8,sec:{mc:[7,16],listen:[6,12],multi:[12,24],num:[13,27]}};
const C={bt:null,phase:'lobby',me:null,roomId:null,code:null,role:null,R:null,local:false,unsub:[],acts:[],seq:0,gs:'',lastSeq:-1,ggs:'',off:-1e15,qs:{},setup:null,gset:null,pools:[[],[]],decks:[[],[]],tick:null,dirty:false,pushing:false,joinBuf:'',disp:[0,0],animT:null,flashSeen:0,lastRes:0,lastQn:0,saved:false,lastPush:0,lastIn:0,roomSeen:0,gSeen:0,resume:[],connKey:'',busy:false,lh:null};
const rnd=n=>Math.random()*n|0;
const hnow=()=>C.role==='h'?Date.now():Date.now()+(C.off>-1e14?C.off:0);
const esc=s=>X.esc(s);
const sfx=(k,a)=>{try{X.SFX[k]&&X.SFX[k](a)}catch(e){}};
const db=()=>X.S.db;

/* ---------- 開放設定（老師後台存在 cfg/duel） ---------- */
const twDay=t=>new Date(t+8*3600e3).toISOString().slice(0,10);
function dcfg(){return X.S.duelCfg||{}}
function schoolOK(c,school){return !(c.schools&&c.schools[school]===false)}
function openNow(c,school,t){c=c||dcfg();if(!schoolOK(c,school))return false;if(c.mode==='open')return true;if(c.mode==='sched'){const d=twDay(t||Date.now());return !!(c.from&&c.to&&d>=c.from&&d<=c.to)}return false}
/* 學生看得到入口：老師開放了他的學校；老師開「試玩新版本」時一律看得到（學生登入會自動關掉試玩） */
function visible(sid){const st=X.stuById(sid);if(!st)return false;return openNow(null,st.school)||!!window.ARPV}
function statusLine(c){c=c||dcfg();if(c.mode==='open')return '現在開放中';if(c.mode==='sched'&&c.from&&c.to){const d=twDay(Date.now());return (d<c.from?'還沒開始・':d>c.to?'已經結束・':'開放中・')+fmtD(c.from)+' ～ '+fmtD(c.to)}return '關閉'}
const fmtD=s=>{const p=String(s||'').split('-');return p.length===3?(+p[1])+'/'+(+p[2]):s};

/* ---------- 題庫：只出老師已經開放的單元 ---------- */
const okItems=u=>(u.items||[]).filter(it=>OKT.has(it.type)&&!it.passage&&(it.type!=='mc'&&it.type!=='listen'||Array.isArray(it.opts)&&it.opts.length>1)&&(it.type!=='num'||it.ans)&&(it.type!=='multi'||Array.isArray(it.items)&&Array.isArray(it.ans)));
function openUnits(subj,pub){if(!pub)return [];return X.unitsOf(subj,pub).filter(u=>X.isOpen(subj,pub,u.id)&&okItems(u).length)}
function poolOf(subj,pub,units){const items=[];(units||[]).forEach(uid=>{const u=X.unitsOf(subj,pub).find(x=>x.id===uid);if(u)okItems(u).forEach(it=>items.push(uid+'|'+it.id))});return items}
const cntOf=(subj,pub,units)=>poolOf(subj,pub,units).length;
function itemBy(subj,pub,key){if(!key)return null;const k=String(key).split('|');const u=X.unitsOf(subj,pub).find(x=>x.id===k[0]);return u?u.items.find(x=>x.id===k[1])||null:null}
const unitName=(subj,pub,key)=>{const u=key&&X.unitsOf(subj,pub).find(x=>x.id===String(key).split('|')[0]);return u?u.name:''};
const pubFor=(R,i)=>(R.P[i]&&R.P[i].pub)||R.pub;
const qkFor=(r,i)=>r.qks?r.qks[i]:r.qk;
function itemFor(i){const R=C.R;return R&&R.r&&R.P[i]?itemBy(R.subj,pubFor(R,i),qkFor(R.r,i)):null}
function pubOfSid(sid,subj){return sid&&sid!=='guest'?X.pubOf(sid,subj):''}
function subjChoices(sid){return X.SUBJS.map(s=>{const pub=pubOfSid(sid,s);const us=openUnits(s,pub);const n=us.reduce((a,u)=>a+okItems(u).length,0);return {subj:s,pub,units:us,n}})}
function qText(it){return it.type==='listen'?'聽音：'+it.say:it.q}

/* ---------- 資料庫 ---------- */
function roomDoc(){return db().doc('duel/'+C.roomId)}
function push(){C.lastPush=Date.now();if(C.role==='h'&&!C.rq){C.rq=true;requestAnimationFrame(()=>{C.rq=false;onState();if(inView())render()})}
  if(C.local||!db()||(C.R&&C.R.bot)){return}
  C.dirty=true;if(C.pushing)return;C.pushing=true;(async()=>{while(C.dirty){C.dirty=false;const R=Object.assign({},C.R,{hostNow:Date.now(),hb:Date.now(),gseq:C.lastSeq,ggs:C.ggs});try{await roomDoc().set(R)}catch(e){console.warn('duel push',e)}}C.pushing=false})()}
let inPending=false,inBusy=false;
function pushIn(){C.lastIn=Date.now();inPending=true;if(inBusy||!db())return;inBusy=true;(async()=>{while(inPending){inPending=false;const m=C.me;try{await db().doc('duelin/'+m.sid+'_'+C.roomId).set({room:C.roomId,sid:m.sid,name:m.name,school:m.school,av:m.av,pub:m.pub||'',units:m.units||[],gs:C.gs,acts:C.acts.slice(-30),at:C.joinAt||Date.now(),hb:Date.now()})}catch(e){console.warn('duel in',e)}}inBusy=false})()}
function act(a,i){a.s=++C.seq;if(C.role==='h'){applyAct(i||0,a);push()}else{C.acts.push(a);pushIn()}}
const qkey=(n,i)=>C.local?n+'_'+i:String(n);
const who=e=>{if(!C.local)return myIdx();const x=e&&e.closest?e.closest('[data-p]'):null;return x?+x.dataset.p:0};
function myIdx(){return C.role==='h'?0:1}
function reset0(){Object.assign(C,{bt:null,roomId:null,code:null,role:null,R:null,local:false,lh:null,acts:[],seq:0,gs:Math.random().toString(36).slice(2,10),lastSeq:-1,ggs:'',off:-1e15,qs:{},joinBuf:'',disp:[0,0],flashSeen:0,lastRes:0,lastQn:0,saved:false,lastPush:0,lastIn:0,roomSeen:0,gSeen:0,connKey:'',busy:false,gset:null,joinAt:0,liveAt:0,joinFlash:false})}
function cleanup(){document.body.classList.remove('dz-local');C.unsub.forEach(f=>{try{f()}catch(e){}});C.unsub=[];clearInterval(C.tick);C.tick=null;clearInterval(C.animT);C.animT=null}
const inView=()=>(X.S.view||{}).n==='duel';
const D3=()=>window.DUEL3&&DUEL3.on()?DUEL3:null;

/* ---------- 進場／大廳 ---------- */
function enter(sid){cleanup();reset0();C.phase='lobby';C.resume=[];
  const st=X.stuById(sid)||{id:sid,name:'',school:''};C.me={sid:st.id,name:st.name,school:st.school,av:X.avCode(st.id)};
  X.go('duel',{sid});findResume();guideAuto(sid)}
async function findResume(){if(!db()||!C.me)return;const sid=C.me.sid;try{const q=await db().collection('duel').where('sids','array-contains',sid).get();const now=Date.now();const L=[];
  q.docs.forEach(d=>{const R=d.data();if(!R)return;const fresh=now-(R.at||0)<3*3600e3;
    if((R.status==='play'||R.status==='wait')&&fresh){const host=R.P&&R.P[0]&&R.P[0].sid===sid;if(host||(R.P[1]&&R.P[1].sid===sid&&now-(R.hb||0)<60000))L.push(Object.assign({id:d.id},R))}
    else if(R.P&&R.P[0]&&R.P[0].sid===sid&&now-(R.at||0)>24*3600e3)db().doc('duel/'+d.id).delete().catch(()=>{}); /* 自己一天前的舊房間順手清掉 */});
  C.resume=L.sort((a,b)=>(b.at||0)-(a.at||0));if(inView()&&C.phase==='lobby')render()}catch(e){}}
function dropEnded(){if(C.role==='h'&&!C.local&&C.R&&!C.R.bot&&C.R.status==='end'&&C.roomId&&db()){const id=C.roomId;setTimeout(()=>db().doc('duel/'+id).delete().catch(()=>{}),2000)}}
function leave(){guideClose(false);dropEnded();cleanup();document.body.classList.remove('induel');document.documentElement.classList.remove('d3');const sid=(X.S.view||{}).sid;C.phase='lobby';X.go(sid?'stu':'home',{sid})}

/* ---------- 畫面 ---------- */
let lastHTML='';
let shownPhase='';
function render(){const el=X.$('#app');if(!el)return;document.body.classList.add('induel');
  if(C.phase!==shownPhase){shownPhase=C.phase;window.scrollTo(0,0)} /* 換畫面回到最上面，不然手機往下滑過再換頁，「返回」會被蓋住 */
  const n3=D3();document.documentElement.classList.toggle('d3',!!n3);if(n3){document.documentElement.classList.add('u3');if(C.phase==='play'&&C.R){lastHTML='';n3.play();return}
    const v=n3.view(C.phase);if(v!==lastHTML||!el.querySelector(':scope>.dz')){el.innerHTML=v;lastHTML=v}return}
  if(C.local&&C.phase==='play'&&C.R){renderLocal();tickUI();return}
  let h='';
  if(C.phase==='lobby')h=vLobby();else if(C.phase==='setup')h=vSetup();else if(C.phase==='join')h=vJoin();else if(C.phase==='gsetup')h=vGSetup();else if(C.phase==='wait')h=vWait();else if(C.phase==='play')h=vPlay();else if(C.phase==='end')h=vEnd();
  h=`<div class="dz">${connBanner()}${h}</div>`;
  if(h!==lastHTML||!el.querySelector(':scope>.dz')){el.innerHTML=h;lastHTML=h}
  tickUI()}
function connState(){if(C.R&&C.R.bot)return '';if(!navigator.onLine&&!C.local)return 'off';const R=C.R;if(!R||C.local||!(C.phase==='play'||C.phase==='wait'))return '';const now=Date.now();
  if(C.role==='g'){if(R.status!=='end'&&C.roomSeen&&now-C.roomSeen>LOST_MS)return now-C.roomSeen>60000?'host2':'host';return ''}
  if(C.role==='h'&&R.P[1]&&R.status==='play'&&C.gSeen&&now-C.gSeen>LOST_MS)return 'guest';return ''}
function connBanner(){const s=connState();C.connKey=s;if(!s)return '';const R=C.R;
  if(s==='off')return '<div class="dz-conn">📡 這台平板沒有網路，請檢查 Wi-Fi。連回來就會自動接上。</div>';
  if(s==='guest')return `<div class="dz-conn">📡 ${esc(R.P[1].name)} 的平板好像斷線了。比賽照常進行，對方重新打開決鬥場、按「回到剛剛的決鬥」就能接著玩。</div>`;
  if(s==='host')return '<div class="dz-conn">📡 連不到房主的平板…請等一下，房主的平板要保持打開。</div>';
  return '<div class="dz-conn">📡 房主的平板一直沒有回應。可以再等一下，或先離開。<button class="btn sm" data-act="dzQuit">離開這場</button></div>'}
const head=(t,back,label)=>`<div class="dz-head"><button class="btn ghost sm" data-act="${back}">${label||'← 返回'}</button><h1>${t}</h1></div>`;
function vLobby(){const sid=C.me.sid,trial=X.isTrialSid(sid);const c=dcfg();
  const why=!c.mode||c.mode==='off'?'後台「⚔️ 決鬥場」還沒開放':!schoolOK(c,C.me.school)?'後台沒有勾選「'+esc(C.me.school)+'」':'開放時間是 '+esc(statusLine(c));
  const pv=!openNow(null,C.me.school)&&window.ARPV?`<div class="dz-note">🧪 老師預覽：學生現在看不到決鬥場（${why}）。</div>`:'';
  const res=C.resume.map(R=>`<button class="dz-resume" data-act="dzResume" data-id="${esc(R.id)}"><span>🔁</span><b>回到剛剛的決鬥</b><small>${esc(R.subj)}・${(R.P||[]).filter(Boolean).map(p=>esc(p.name)).join(' vs ')}・${R.local?'同一台平板':'代碼 '+esc(R.code)}</small></button>`).join('');
  return `${head('⚔️ 雙人決鬥場','dzLeave','← 回我的島')}${pv}${trial?'<div class="dz-note">🧪 老師試玩：比賽紀錄不會存到後台。</div>':''}${res}
  <div class="dz-lobby"><button class="dz-card host" data-act="dzHost"><span class="ic">🏝️</span><b>開一個房間</b><span>選科目和範圍，拿到 4 位數代碼給對手</span></button>
  <button class="dz-card join" data-act="dzJoinView"><span class="ic">🔑</span><b>加入房間</b><span>輸入對手平板上的 4 位數代碼</span></button>
  <button class="dz-card local" data-act="dzLocal"><span class="ic">🤝</span><b>同一台平板雙人</b><span>兩個人共用一台，輪流作答，不用代碼</span></button>
  <button class="dz-card bot" data-act="dzBot"><span class="ic">🤖</span><b>跟電腦比</b><span>一個人也能玩，電腦會認真跟你比</span></button></div>
  <button class="dz-how" data-act="dzGuide">❓ 怎麼玩？看圖卡</button>`}

/* ---------- 圖卡教學（老師 12/22：規則太長，改成一張一張看圖，看完就不再出現） ----------
   第一次進大廳自動打開；看完或跳過都算看過，記在學生紀錄 stu.gd 和這台平板。大廳的「怎麼玩？」可以再看。 */
const gk=(me,cls)=>`<span class="gk ${me?'g0':'g1'} ${cls||''}">${avH(me?C.me.av:'a:12','sm')}</span>`;
const gt=(ic,n,t,cls,x)=>`<span class="gt c-${t} ${cls||''}"><i>${ic}</i><small>${n}</small>${x||''}</span>`;
const gv=(l,m,r)=>`<div class="gv"><div class="gp">${gk(1)}<b>你</b>${l||''}</div><div class="gm">${m||''}</div><div class="gp">${gk(0)}<b>對手</b>${r||''}</div></div>`;
const GUIDE=[
 {e:'玩法',t:'答對，就能往前划',d:'答對一題得 10 分，還能擲骰子前進。答錯就留在原地。',a:()=>`<div class="gr g-top"><b class="gb ok">✔ 答對了！</b><span class="g-die">🎲</span></div><div class="gr g-path">${gt('⚓','碼頭','start')}${gt('🌴','椰子灘','land')}${gt('🍾','漂流瓶','chance')}${gt('🪸','珊瑚礁','land')}${gk(1,'g-hop')}</div>`},
 {e:'玩法',t:'插旗佔地，收過路費',d:'走到空地就插旗，再走到自己的地會升級。對手踩到，就要付分數給你。',a:()=>`<div class="gr g-up">${[['🚩','插旗',8],['🏠','小屋',16],['🏰','城堡',30]].map((x,k)=>`${k?'<em class="ga">➜</em>':''}<div class="g-lv" style="--i:${k}">${gt(x[0],x[1],'land','own')}<b class="gb pay">收 ${x[2]} 分</b></div>`).join('')}</div>`},
 {e:'玩法',t:'道具怎麼拿、怎麼用',d:'走到寶箱會撿到，走到小賣店可以用分數買。點自己名字下面的道具就能用，最多帶 4 個。',a:()=>`<div class="gr g-get"><div class="g-col">${gt('🎁','沉船寶箱','chest')}${gt('🏪','小賣店','shop')}</div><em class="ga">➜</em><div class="g-card"><div class="row">${avH(C.me.av,'sm')}<b>${esc(C.me.name||'你')}</b></div><div class="g-its"><span>🛡️</span><span class="hit">❄️<i class="g-tap">👆</i></span><span>🐦</span></div></div></div>`},
 {e:'道具 1／5',t:'🛡️ 防護罩',d:'自動擋下一次過路費、偷分或扣分。帶著就有用，不用點。',a:()=>gv('<i class="g-sh">🛡️</i>','<b class="gb bad g-bounce">−16</b>','')},
 {e:'道具 2／5',t:'❄️ 冰凍',d:'對手 6 秒不能作答。如果對手已經答完，就改成下一題冰凍。',a:()=>gv('','<i class="g-fly">❄️</i>','<i class="g-ice"></i><b class="gb ice">6 秒</b>')},
 {e:'道具 3／5',t:'🐦 海鷗偷分',d:'海鷗飛過去，立刻偷走對手 15 分。對手有防護罩就偷不到。',a:()=>gv('<b class="gb ok g-late">+15</b>','<i class="g-bird">🐦</i>','<b class="gb bad">−15</b>')},
 {e:'道具 4／5',t:'🔄 交換位置',d:'和對手的船交換位置。對手快到碼頭時最好用，換你去拿經過碼頭的 20 分！',a:()=>`<div class="gr g-swap">${gt('🌴','椰子灘','land')}${gt('🎁','寶箱','chest')}${gt('🌙','星光沙灘','land')}${gt('⚓','碼頭 +20','start')}${gk(1,'g-s0')}${gk(0,'g-s1')}<i class="g-sw">🔄</i></div>`},
 {e:'道具 5／5',t:'🎲 雙倍骰',d:'下一次擲骰子，點數變成 2 倍，划得更遠。',a:()=>`<div class="gr g-dbl"><span class="g-num">3</span><b class="gx">× 2</b><em class="ga">＝</em><span class="g-num big">6</span></div>`},
 {e:'分勝負',t:'最後 1 分鐘，得分 2 倍！',d:'時間到就比「分數＋地產」。地產是插旗 10 分、小屋 25 分、城堡 45 分。',a:()=>`<div class="gr g-end"><div class="g-win">👑</div><div class="g-sum"><b class="gb ok">分數</b><em class="ga">＋</em><b class="gb pay">🚩10　🏠25　🏰45</b></div><b class="gb hot">🔥 最後衝刺 ×2</b></div>`}];
let GI=-1,GX=null;
const gSeen=sid=>{try{if(localStorage.getItem('dz-guide-'+sid))return true}catch(e){}const d=X.S.stu[sid];return !!(d&&d.gd)};
function gMark(sid){try{localStorage.setItem('dz-guide-'+sid,'1')}catch(e){}
  if(!sid||X.isTrialSid(sid)||!db()||!X.S.stuReady)return;const d=X.stuDoc(sid);if(d.gd)return;d.gd=1;X.S.stu[sid]=d;X.saveStu(sid,1)}
/* 還沒讀到學生的紀錄先等一下，免得在別台平板看過的又跳一次 */
function guideAuto(sid,n){if(!inView()||C.phase!=='lobby'||!C.me||C.me.sid!==sid||GI>=0)return;
  if(!X.isTrialSid(sid)&&db()&&!X.S.stuReady&&(n||0)<10){setTimeout(()=>guideAuto(sid,(n||0)+1),400);return}
  if(!gSeen(sid))guideOpen()}
function guideOpen(){GI=0;guideDraw()}
function guideClose(done){const el=document.getElementById('dzg');if(el)el.remove();if(GI>=0&&done&&C.me)gMark(C.me.sid);GI=-1}
function guideGo(k){const n=GI+k;if(n<0)return;if(n>=GUIDE.length){sfx('start');return guideClose(true)}sfx('tap');GI=n;guideDraw()}
function guideDraw(){let el=document.getElementById('dzg');const G=GUIDE[GI],last=GI===GUIDE.length-1,n3=D3(),ic=h=>n3?n3.ico(h):h;
  if(!el){el=document.createElement('div');el.id='dzg';el.className='dz dzg';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');document.body.appendChild(el);
    el.addEventListener('pointerdown',e=>{GX=[e.clientX,e.clientY]});
    el.addEventListener('pointerup',e=>{if(!GX)return;const dx=e.clientX-GX[0],dy=e.clientY-GX[1];GX=null;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.6)guideGo(dx<0?(GI<GUIDE.length-1?1:0):-1)})}
  el.classList.toggle('d3',!!n3);el.setAttribute('aria-label','怎麼玩：'+G.t);
  el.innerHTML=`<div class="dzg-box"><div class="dzg-hd"><span>${G.e}</span><small>${GI+1} / ${GUIDE.length}</small><button type="button" data-act="dzGX">${last?'關閉':'跳過'}</button></div>
   <div class="dzg-art" aria-hidden="true">${ic(G.a())}</div><h2>${ic(G.t)}</h2><p>${G.d}</p>
   <div class="dzg-dots" aria-hidden="true">${GUIDE.map((_,i)=>`<i class="${i===GI?'on':''}"></i>`).join('')}</div>
   <div class="dzg-ft"><button type="button" class="dzg-b" data-act="dzGP" ${GI?'':'disabled'}>← 上一張</button><button type="button" class="dzg-b pri" data-act="dzGN">${last?(n3?'我會了！':'⚔️ 我會了！'):'下一張 →'}</button></div></div>`;
  const b=el.querySelector('.pri');if(b)try{b.focus({preventScroll:true})}catch(e){}}
document.addEventListener('keydown',e=>{if(GI<0)return;if(e.key==='ArrowRight')guideGo(1);else if(e.key==='ArrowLeft')guideGo(-1);else if(e.key==='Escape')guideClose(true);else return;e.preventDefault()});
/* 範圍的按鈕：第幾單元放大、名字放小，手機一排放兩個 */
const uLabel=u=>{const t=X.unitTag(u.name),n=String(u.name).slice(t.length).trim();return n?`<b>${esc(t)}</b><small>${esc(n)}</small>`:`<b>${esc(u.name)}</b>`};
function vSetup(){const s=C.setup;const L=!!s.local;const ch=subjChoices(C.me.sid).filter(x=>x.n>=8);
  if(!ch.length)return `${head(L?'同一台平板雙人':s.bot?'🤖 跟電腦比':'開房間','dzBack')}<div class="dz-panel"><p>你的科目還沒有開放足夠的單元（每科至少要 8 題）。等老師開放更多單元再來比吧！</p></div>`;
  const cur=s.subj?ch.find(x=>x.subj===s.subj):null;const n=cur?cntOf(s.subj,cur.pub,s.units):0;
  const others=L?X.kids().filter(x=>x.id!==C.me.sid).sort((a,b)=>(b.school===C.me.school)-(a.school===C.me.school)||String(a.name).localeCompare(String(b.name),'zh-Hant')):[];
  const g=s.g;const oppMixed=L&&s.p2&&g&&cur&&g.pub!==cur.pub;const gunits=oppMixed?openUnits(s.subj,g.pub):[];const n2=oppMixed?cntOf(s.subj,g.pub,g.units):0;
  const oppBad=L&&s.p2&&cur&&g&&!g.pub;
  const ready=cur&&n>=8&&(!L||(s.p2&&!oppBad&&(!oppMixed||n2>=8)));
  return `${head(L?'同一台平板雙人':s.bot?'🤖 跟電腦比':'開房間','dzBack')}
  <div class="dz-panel dz-set">${L?`<div><h3>對手是誰？（${esc(C.me.name)} 先答第一題）</h3><div class="dz-chips">${others.map(x=>`<button class="dz-chip ${s.p2&&s.p2.sid===x.id?'on':''}" data-act="dzP2" data-v="${esc(x.id)}">${esc(x.name)}</button>`).join('')}<button class="dz-chip ${s.p2&&s.p2.sid==='guest'?'on':''}" data-act="dzP2" data-v="guest">訪客</button></div></div>`:''}
  <div><h3>科目</h3><div class="dz-chips">${ch.map(x=>`<button class="dz-chip ${s.subj===x.subj?'on':''}" data-act="dzSubj" data-v="${x.subj}">${x.subj}<small>${esc(x.pub)}版</small></button>`).join('')}</div></div>
  ${cur?`<div><div class="spread"><h3>${L&&oppMixed?esc(C.me.name)+' 的範圍':'範圍'}</h3><button class="btn ghost sm" data-act="dzAllU">${s.units.length===cur.units.length?'全部取消':'全選（總複習）'}</button></div><div class="dz-chips dz-us">${cur.units.map(u=>`<button class="dz-chip ${s.units.includes(u.id)?'on':''}" data-act="dzUnit" data-v="${esc(u.id)}">${uLabel(u)}</button>`).join('')}</div><p class="small muted">目前 ${n} 題可以出。</p></div>`:''}
  ${oppMixed?`<div><div class="spread"><h3>${esc(s.p2.name)} 的範圍（${esc(g.pub)}版）</h3><button class="btn ghost sm" data-act="dzLAll">${g.units.length===gunits.length?'全部取消':'全選（總複習）'}</button></div>${gunits.length?`<div class="dz-chips dz-us">${gunits.map(u=>`<button class="dz-chip ${g.units.includes(u.id)?'on':''}" data-act="dzLUnit" data-v="${esc(u.id)}">${uLabel(u)}</button>`).join('')}</div>`:''}<p class="small muted">${esc(s.p2.name)} 用 ${esc(g.pub)}版，各考各的。目前 ${n2} 題可以出。</p></div>`:''}
  <div><h3>比賽時間</h3><div class="dz-chips">${MINS.map(m=>`<button class="dz-chip ${s.mins===m?'on':''}" data-act="dzMins" data-v="${m}">${m} 分鐘</button>`).join('')}</div></div>
  <button class="btn dz-go" data-act="dzCreate" ${ready&&!C.busy?'':'disabled'}>${L||s.bot?'⚔️ 開始決鬥':'🏝️ 建立房間'}</button>${!cur?'<p class="small muted">先選一個科目。</p>':n<8?'<p class="small muted">至少要 8 題才能開始，再多選一些單元。</p>':L&&!s.p2?'<p class="small muted">先選對手。</p>':oppBad?'<p class="small muted">'+esc(s.p2.name)+' 的學校這一科還沒有開放的單元，換一科或換對手。</p>':oppMixed&&n2<8?'<p class="small muted">'+esc(s.p2.name)+' 的範圍至少要 8 題。</p>':''}</div>`}
function vJoin(){return `${head('加入房間','dzBack')}
  <div class="dz-panel dz-joinbox"><p class="muted">輸入房主平板上的 4 位數代碼</p><div class="dz-jcode">${[0,1,2,3].map(i=>`<i>${esc(C.joinBuf[i]||'')}</i>`).join('')}</div>${C.busy?'<p class="small muted">尋找房間中…</p>':''}<div class="pinpad">${['1','2','3','4','5','6','7','8','9','清除','0','⌫'].map(k=>`<button data-act="dzJKey" data-k="${k}">${k}</button>`).join('')}</div></div>`}
function vGSetup(){const R=C.R,g=C.gset;const units=openUnits(R.subj,g.pub);const n=cntOf(R.subj,g.pub,g.units);
  return `${head('加入房間 '+esc(C.code),'dzGBack')}
  <div class="dz-panel dz-set"><p>${esc(R.P[0].name)} 開了一場 <b>${esc(R.subj)}</b> 決鬥（${esc(R.pub)}版）。你的學校用 <b>${esc(g.pub)}版</b>，所以各考各的版本，只看答對答錯。選你的範圍：</p>
  <div><div class="spread"><h3>你的範圍</h3><button class="btn ghost sm" data-act="dzGAll">${g.units.length===units.length?'全部取消':'全選（總複習）'}</button></div><div class="dz-chips dz-us">${units.map(u=>`<button class="dz-chip ${g.units.includes(u.id)?'on':''}" data-act="dzGUnit" data-v="${esc(u.id)}">${uLabel(u)}</button>`).join('')}</div><p class="small muted">目前 ${n} 題可以出。</p></div>
  <button class="btn dz-go" data-act="dzGJoin" ${n>=8&&!C.busy?'':'disabled'}>⚔️ 加入決鬥</button>${n<8?'<p class="small muted">至少要 8 題，再多選一些單元。</p>':''}</div>`}
function vWait(){const R=C.R;if(!R)return '<p class="muted">連線中…</p>';const P=R.P||[];
  return `${head('決鬥房間','dzQuit','← 離開')}
  <div class="dz-panel dz-wait"><div class="dz-eyebrow">${esc(R.subj)}・${P[1]&&R.mixed?'不同版本・各考各的':esc(R.pub)+'版・'+(R.units||[]).length+' 個單元'}・${R.mins} 分鐘</div>
  ${C.role==='h'?`<p>請對手在另一台平板按「加入房間」，輸入這組代碼：</p><div class="dz-bigcode">${esc(R.code)}</div>`:`<p>已加入房間 <b>${esc(R.code)}</b>，等房主按「開始決鬥」。</p>`}
  <div class="dz-vs">${pc(P[0],0)}<span class="dz-vsx">VS</span>${P[1]?pc(P[1],1):'<div class="dz-pc empty"><span class="dz-av q">❔</span><b>等待對手…</b></div>'}</div>
  ${C.role==='h'?`<button class="btn dz-go" data-act="dzStart" ${P[1]?'':'disabled'}>⚔️ 開始決鬥</button>`:''}</div>`}
function avH(code,cls){const a=X.avById(code||'a:0');return `<span class="dz-av ${cls||''}" style="--av:${a.c}">${a.e}</span>`}
function pc(p,i){const R=C.R;const mx=R&&R.mixed;return `<div class="dz-pc p${i}">${avH(p.av)}<b>${esc(p.name)}</b><small>${esc(p.school||'')}</small>${mx?`<small>${esc(p.pub)}版・${(p.units||[]).length} 個單元</small>`:''}</div>`}

/* ---------- 房主：開房到結束 ---------- */
function pInit(m){return {name:m.name,sid:m.sid,av:m.av,school:m.school||'',pub:m.pub||'',units:(m.units||[]).slice(),pos:0,score:0,items:[],shop:0,boss:null,stuck:0,dbl:false,frozenUntil:0,freezeNext:false,ok:0,n:0,streak:0,best:0,wrong:[],us:{}}}
async function create(){const s=C.setup;const cur=subjChoices(C.me.sid).find(x=>x.subj===s.subj);if(!cur||C.busy)return;
  C.role='h';C.me.pub=cur.pub;C.me.units=s.units.slice();
  if(s.local){const p2=Object.assign({},s.p2,{pub:s.g&&s.g.pub||cur.pub,units:s.g&&s.g.pub!==cur.pub?s.g.units.slice():s.units.slice()});
    C.local=true;C.lh=null;document.body.classList.add('dz-local');C.code='';C.roomId=C.me.sid+'_L'+Date.now().toString(36);
    C.R={code:'',at:Date.now(),status:'wait',local:true,subj:s.subj,pub:cur.pub,mixed:p2.pub!==cur.pub,units:s.units.slice(),mins:s.mins,qms:qms(s.subj),P:[pInit(C.me),pInit(p2)],sids:[C.me.sid,p2.sid],land:{},r:null,ev:null,log:[],flash:null,startAt:0,endAt:0};
    C.tick=setInterval(hostTick,250);startGame();render();return}
  if(s.bot){C.code='';C.roomId=C.me.sid+'_B'+Date.now().toString(36);C.gSeen=0;
    C.R={code:'',at:Date.now(),status:'wait',bot:1,subj:s.subj,pub:cur.pub,mixed:false,units:s.units.slice(),mins:s.mins,qms:qms(s.subj),P:[pInit(C.me),pInit({name:BOT.name,sid:'bot',av:BOT.av,school:'',pub:cur.pub,units:s.units})],sids:[C.me.sid],land:{},r:null,ev:null,log:[],flash:null,startAt:0,endAt:0};
    C.tick=setInterval(hostTick,250);startGame();render();return}
  if(!db())return X.toast('這台平板沒有連到雲端，可以玩「同一台平板雙人」或「跟電腦比」');
  C.busy=true;render();
  let code='',ok=false;
  for(let k=0;k<8&&!ok;k++){code=String(1000+rnd(9000));try{const q=await db().collection('duel').where('code','==',code).get();ok=!q.docs.some(d=>{const R=d.data()||{};return R.status!=='end'&&Date.now()-(R.hb||R.at||0)<3*3600e3})}catch(e){ok=true}}
  C.code=code;C.roomId=C.me.sid+'_'+code;
  C.R={code,at:Date.now(),status:'wait',subj:s.subj,pub:cur.pub,mixed:false,units:s.units.slice(),mins:s.mins,qms:qms(s.subj),P:[pInit(C.me),null],sids:[C.me.sid],land:{},r:null,ev:null,log:[],flash:null,startAt:0,endAt:0};
  try{await roomDoc().set(Object.assign({},C.R,{hostNow:Date.now(),hb:Date.now()}))}catch(e){C.busy=false;C.role=null;X.toast('建立房間失敗，請再試一次');render();return}
  C.busy=false;listenGuest();C.phase='wait';sfx('hello');render();C.tick=setInterval(hostTick,250)}
function listenGuest(){C.unsub.push(db().collection('duelin').where('room','==',C.roomId).onSnapshot(q=>{const R=C.R;if(!R)return;
  const docs=q.docs.map(d=>d.data()).filter(Boolean).sort((a,b)=>(a.at||0)-(b.at||0));
  if(!R.P[1]&&R.status==='wait'){const d=docs.find(d=>d.sid&&d.sid!==R.P[0].sid&&d.name&&d.pub&&(d.units||[]).length);
    if(d){R.P[1]=pInit(d);R.mixed=d.pub!==R.pub;R.sids=[R.P[0].sid,d.sid];C.ggs=d.gs||'';C.lastSeq=-1;C.gSeen=Date.now();sfx('hello');push();render();X.toast(d.name+' 加入了！')}}
  const g=R.P[1]&&docs.find(d=>d.sid===R.P[1].sid);if(!g)return;
  C.gSeen=Date.now();
  if(g.gs&&g.gs!==C.ggs){C.ggs=g.gs;C.lastSeq=-1}
  (g.acts||[]).forEach(a=>{if(a.s>C.lastSeq){C.lastSeq=a.s;applyAct(1,a)}});push()},()=>{}))}
function startGame(){const R=C.R;if(!R.P[1]||R.status!=='wait')return;
  buildPools();const now=Date.now();R.status='play';R.startAt=now+START_MS;R.endAt=R.startAt+R.mins*60000;R.log=['決鬥開始！'];C.phase='play';push();sfx('start')}
function buildPools(){const R=C.R;C.pools=[0,1].map(i=>poolOf(R.subj,pubFor(R,i),R.mixed?R.P[i].units:R.units));if(!R.mixed&&!R.local)C.pools[1]=C.pools[0];C.decks=C.pools.map(x=>X.shuffle(x))}
function hostTick(){const R=C.R;if(!R)return;const now=Date.now();
  if(R.status!=='play'){if(R.status==='wait'&&!C.local&&now-C.lastPush>HB_MS)push();return tickUI()}
  const QM=R.qms||30000;
  if(R.bot)botTick(now);
  if(!R.r){if(now>=R.startAt)nextRound()}
  else if(!R.r.done&&R.local){const r=R.r,t=r.turn;
    if(!r.fbAt){if(r.ans[t]){r.fbAt=now;push()}else if(now-r.at>QM){r.fbAt=now-FB_MS+4000;r.tout=true;push()}}
    else if(r.go||now-r.fbAt>FB_MS){if(r.step===1)resolve();else{r.step=1;r.turn=1-t;r.at=now;r.fbAt=0;r.go=false;r.tout=false;const p=R.P[r.turn];if(p.freezeNext){p.freezeNext=false;p.frozenUntil=now+FREEZE_MS}push()}}}
  else if(!R.r.done){const got=R.r.ans.filter(Boolean).length;const gone=C.gSeen&&now-C.gSeen>LOST_MS;if(got>=2||(got>=1&&gone&&R.r.ans[0])||now-R.r.at>QM)resolve()}
  else if(now-R.r.doneAt>(R.bot?(R.r.res&&R.r.res[0]&&R.r.res[0].ok?RESL_MS:FB_MS):R.local?RESL_MS:RES_MS)||R.r.go2){if(now>=R.endAt)finish();else nextRound()}
  if(!C.local&&now-C.lastPush>HB_MS)push();
  tickUI()}
/* 電腦的一回合：先想要不要用道具，再作答。會不會、想多久都在出題時就決定，不看比分，所以不會放水也不會突然變強。
   學生先答完的話，電腦很快就把答案交出來（不讓學生乾等），但算「誰比較快」還是用它原本要想的時間。 */
function botTick(now){const R=C.R,r=R.r,p=R.P[1],o=R.P[0];if(!r||r.done)return;
  let B=C.bt;if(!B||B.n!==r.n||B.id!==C.roomId){const it=itemFor(1)||{},[a,b]=BOT.sec[it.type]||[8,18];
    B=C.bt={id:C.roomId,n:r.n,ok:Math.random()<BOT.acc,ms:Math.round((a+Math.random()*(b-a))*1000),item:now+1500+rnd(3500),fz:false,hand:0};
    if(!B.ok&&it.type==='mc'){const w=it.opts.filter((_,i)=>i!==it.a);B.a=w[rnd(w.length)]}else B.a=B.ok&&it.type?X.rightText(it):''}
  if(now>=B.item){B.item=Infinity;botItem()}
  if(r.ans[1])return;
  if(now<p.frozenUntil){if(!B.fz){B.fz=true;B.ms+=p.frozenUntil-now}return}
  if(r.ans[0]&&!B.hand)B.hand=now+700+rnd(1300);
  if(now-r.at>=B.ms||(B.hand&&now>=B.hand)){applyAct(1,{t:'ans',n:r.n,ok:B.ok,a:B.a,ms:B.ms});push()}}
function botItem(){const R=C.R,r=R.r,p=R.P[1],o=R.P[0];const has=k=>p.items.includes(k);let did=false;
  if(p.shop&&p.items.length<4){const want=['steal','shield','freeze','dice'].filter(k=>!has(k)&&p.score>=ITEMS[k].cost+10);if(want.length){applyAct(1,{t:'buy',k:want[rnd(want.length)]});did=true}}
  const use=k=>{applyAct(1,{t:'use',k});did=true};
  if(has('steal')&&o.score>=15&&!o.items.includes('shield'))use('steal');
  else if(has('freeze')&&!r.ans[0]&&hnow()>=o.frozenUntil)use('freeze');
  else if(has('dice')&&!p.dbl&&!p.stuck&&!p.boss)use('dice');
  else if(has('swap')&&o.pos-p.pos>=8)use('swap');
  if(did)push()}
function drawQ(i){if(!C.decks[i]||!C.decks[i].length)C.decks[i]=X.shuffle(C.pools[i]);return C.decks[i].pop()}
function x2(){const R=C.R,n=R.r?R.r.n:0;return (R.ev&&R.ev.k==='tide'&&n<=R.ev.until)||Date.now()>=R.endAt-60000}
function nextRound(){const R=C.R;const n=(R.r?R.r.n:0)+1;const now=Date.now();
  if(R.local){const t=(n+1)%2;let q0=drawQ(0),q1=drawQ(1);if(q1===q0&&C.pools[1].length>1)q1=drawQ(1);
    R.r={n,qk:null,qks:[q0,q1],at:now,ans:[null,null],done:false,res:null,turn:t,step:0,fbAt:0,go:false,tout:false};
    const p=R.P[t];if(p.freezeNext){p.freezeNext=false;p.frozenUntil=now+FREEZE_MS}}
  else{R.r=R.mixed?{n,qk:null,qks:[drawQ(0),drawQ(1)],at:now,ans:[null,null],done:false,res:null}:{n,qk:drawQ(0),at:now,ans:[null,null],done:false,res:null};
    R.P.forEach(p=>{if(p&&p.freezeNext){p.freezeNext=false;p.frozenUntil=now+FREEZE_MS}})}
  if(n>=4&&n%4===0)doEvent(n);
  push()}
function addLog(t){const R=C.R;R.log=(R.log||[]).concat(t).slice(-8)}
function flash(t,ic){const R=C.R;R.flash={id:(R.flash?R.flash.id:0)+1,t,ic:ic||''}}
function pay(p,amt,msgs,why){if(amt<=0)return 0;const i=p.items.indexOf('shield');if(i>=0){p.items.splice(i,1);msgs.push('🛡️ 防護罩擋下了'+why);return 0}const v=Math.min(amt,Math.max(0,p.score));p.score-=v;msgs.push(why+' −'+v);return v}
function gain(p,amt,msgs,why){p.score+=amt;msgs.push(why+' +'+amt)}
const landCells=()=>CELLS.map((c,i)=>c.t==='land'?i:-1).filter(i=>i>=0);
function doEvent(n){const R=C.R;const ks=Object.keys(EVENTS).filter(k=>!R.ev||R.ev.k!==k);const k=ks[rnd(ks.length)];const E=EVENTS[k];R.ev={k,n:E.n,ic:E.ic,d:E.d,at:n,until:n+2};const P=R.P;
  if(k==='wave')P.forEach(p=>{if(p)p.pos=(p.pos+21)%24});
  if(k==='storm'){const L=landCells();P.forEach(p=>{if(p)p.pos=L[rnd(L.length)]})}
  if(k==='meteor'&&P[1]){const lead=P[0].score>=P[1].score?0:1;P[1-lead].score+=20;P[lead].score+=5}
  if(k==='kraken'&&P[1]){const lead=P[0].score>=P[1].score?0:1;if(!P[lead].boss)P[lead].boss={hp:2,r:0}}
  addLog(E.ic+' '+E.n+'：'+E.d);flash(E.n+'！'+E.d,E.ic)}
function cellEffect(i,msgs,mult,depth){const R=C.R,p=R.P[i],o=R.P[1-i];const c=CELLS[p.pos];
  if(c.t==='land'){const L=R.land[p.pos];
    if(!L){R.land[p.pos]={o:i,lv:1};msgs.push('🚩 佔領「'+c.n+'」！')}
    else if(L.o===i){if(L.lv<3){L.lv++;msgs.push((L.lv===2?'🏠':'🏰')+' 「'+c.n+'」升級'+(L.lv===3?'成城堡！':'成小屋！'))}else gain(p,5*mult,msgs,'🏰 回到自己的城堡')}
    else{const v=pay(p,TOLL[L.lv]*mult,msgs,'付過路費給 '+(o?o.name:'對手'));if(v&&o)o.score+=v}}
  else if(c.t==='chance')chance(i,msgs,mult,depth);
  else if(c.t==='chest'){const ks=Object.keys(ITEMS);const k=ks[rnd(ks.length)];if(p.items.length<4){p.items.push(k);msgs.push('🎁 寶箱開出 '+ITEMS[k].ic+ITEMS[k].n+'！')}else gain(p,15*mult,msgs,'🎁 道具滿了，換成金幣')}
  else if(c.t==='boss'){if(!p.boss){p.boss={hp:3,r:0};msgs.push('🐙 大章魚纏住你了！接下來答對 3 題才甩得掉')}}
  else if(c.t==='shop'){p.shop=R.r.n+1;msgs.push('🏪 小賣店開門！這一回合可以買道具')}
  else if(c.t==='portal'&&depth<2){const L=landCells();p.pos=L[rnd(L.length)];msgs.push('🌀 被漩渦捲到「'+CELLS[p.pos].n+'」');cellEffect(i,msgs,mult,depth+1)}
  else if(c.t==='trap'){p.stuck=1;pay(p,5,msgs,'⏳ 陷進流沙，下一題答對也不能走')}}
function chance(i,msgs,mult,depth){const R=C.R,p=R.P[i],o=R.P[1-i];const behind=o&&o.score-p.score>=20;
  const cards=[['獎學金',3],['零用錢',3],['買冰棒',2],['順風',2],['逆風',2],['防護罩',2],['雙倍骰',2]].concat(behind?[['逆轉',6]]:[]);
  let x=rnd(cards.reduce((a,c)=>a+c[1],0)),k=cards[0][0];for(const [n,w] of cards){if(x<w){k=n;break}x-=w}
  if(k==='獎學金')gain(p,15*mult,msgs,'🍾 漂流瓶：獎學金');
  else if(k==='零用錢')gain(p,10*mult,msgs,'🍾 漂流瓶：撿到零用錢');
  else if(k==='買冰棒')pay(p,5,msgs,'🍾 漂流瓶：買冰棒');
  else if(k==='順風'&&depth<2){msgs.push('🍾 漂流瓶：順風前進 3 格');p.pos=(p.pos+3)%24;cellEffect(i,msgs,mult,depth+1)}
  else if(k==='逆風'){p.pos=(p.pos+22)%24;msgs.push('🍾 漂流瓶：逆風，後退 2 格')}
  else if(k==='防護罩'){if(p.items.length<4){p.items.push('shield');msgs.push('🍾 漂流瓶：得到 🛡️ 防護罩')}else gain(p,10,msgs,'🍾 漂流瓶：防護罩換成金幣')}
  else if(k==='雙倍骰'){p.dbl=true;msgs.push('🍾 漂流瓶：下次擲骰 ×2')}
  else if(k==='逆轉'&&o){gain(p,15,msgs,'🍾 逆轉卡！');const v=pay(o,10,[],'');msgs.push('對手 −'+v)}
  else gain(p,10*mult,msgs,'🍾 漂流瓶：零用錢')}
function resolve(){const R=C.R,r=R.r;r.done=true;r.doneAt=Date.now();const mult=x2()?2:1;const its=[0,1].map(i=>itemFor(i)||{});const uns=[0,1].map(i=>R.P[i]?unitName(R.subj,pubFor(R,i),qkFor(r,i)):'');
  const res=[null,null];const live=[0,1].filter(i=>R.P[i]);
  live.forEach(i=>{const p=R.P[i];if(p.shop&&p.shop<=r.n)p.shop=0;p.n++;const a=r.ans[i];res[i]={ok:!!(a&&a.ok),msgs:[],from:p.pos,roll:0};
    if(uns[i]){p.us=p.us||{};const st=p.us[uns[i]]||(p.us[uns[i]]=[0,0]);st[1]++;if(a&&a.ok)st[0]++}
    if(a&&a.ok){p.ok++;p.streak++;p.best=Math.max(p.best,p.streak)}else{p.streak=0;const it=its[i];p.wrong=(p.wrong||[]).concat({u:uns[i],q:String(qText(it)||'').slice(0,140),a:a?a.a:'',r:it.type?X.rightText(it):'',x:String(it.exp||'').slice(0,160)}).slice(-30)}});
  const both=live.length===2&&res[0].ok&&res[1].ok;
  const order=live.slice().sort((x,y)=>((r.ans[x]||{}).ms||9e9)-((r.ans[y]||{}).ms||9e9));
  order.forEach(i=>{const p=R.P[i],m=res[i].msgs;
    if(res[i].ok){gain(p,10*mult,m,'答對');
      if(both&&!R.mixed&&!R.local&&order[0]===i)gain(p,5*mult,m,'⚡ 搶先');
      if(p.streak>0&&p.streak%3===0)gain(p,5*mult,m,'🔥 連對 '+p.streak+' 題');
      if(p.boss){p.boss.hp--;if(p.boss.hp<=0){p.boss=null;gain(p,30*mult,m,'🐙 甩掉大章魚！');const ks=Object.keys(ITEMS);const k=ks[rnd(ks.length)];if(p.items.length<4){p.items.push(k);m.push('🎁 撿到 '+ITEMS[k].ic+ITEMS[k].n)}res[i].boss='win'}else{m.push('🐙 打中大章魚！還要 '+p.boss.hp+' 題');res[i].boss='hit'}}
      else if(p.stuck){p.stuck=0;m.push('⏳ 爬出流沙了，下回合就能走')}
      else{let roll=1+rnd(6);if(p.dbl){p.dbl=false;roll*=2;m.push('🎲 雙倍骰！')}res[i].roll=roll;const to=p.pos+roll;if(to>=24)gain(p,20*mult,m,'⚓ 經過碼頭');p.pos=to%24;m.push('擲出 '+roll+' 點，划到「'+CELLS[p.pos].n+'」');cellEffect(i,m,mult,0)}}
    else{m.push(r.ans[i]?'答錯了，留在原地':'沒有作答，留在原地');
      if(p.boss){pay(p,5,m,'🐙 被大章魚打到');p.boss.r++;if(p.boss.r>=4){p.boss=null;m.push('大章魚累了，游走了')}}}
    res[i].to=p.pos});
  r.res=res;r.mult=mult;
  live.forEach(i=>addLog(R.P[i].name+'：'+res[i].msgs.join('，')));
  push()}
function applyAct(i,a){const R=C.R;if(!R||R.status!=='play')return;const p=R.P[i],o=R.P[1-i];if(!p)return;
  if(a.t==='ans'){if(R.local&&R.r&&(R.r.turn!==i||R.r.fbAt))return;if(R.r&&!R.r.done&&a.n===R.r.n&&!R.r.ans[i])R.r.ans[i]={ok:!!a.ok,a:String(a.a||'').slice(0,80),ms:+a.ms||R.qms||30000}}
  else if(a.t==='buy'){const I=ITEMS[a.k];if(I&&p.shop&&p.score>=I.cost&&p.items.length<4){p.score-=I.cost;p.items.push(a.k);addLog(p.name+' 買了 '+I.ic+I.n)}}
  else if(a.t==='use'){const j=p.items.indexOf(a.k);if(j<0||a.k==='shield'||!o)return;p.items.splice(j,1);const I=ITEMS[a.k];const m=[];
    if(a.k==='freeze'){if(R.local){if(R.r&&!R.r.done&&R.r.turn===1-i&&!R.r.fbAt)o.frozenUntil=Date.now()+FREEZE_MS;else o.freezeNext=true}else if(R.r&&!R.r.done&&!R.r.ans[1-i])o.frozenUntil=Date.now()+FREEZE_MS;else o.freezeNext=true;m.push('冰凍了 '+o.name)}
    else if(a.k==='steal'){const v=pay(o,15,[],'');if(v){p.score+=v;m.push('偷走 '+o.name+' '+v+' 分')}else m.push('想偷分，被防護罩擋下了')}
    else if(a.k==='swap'){const t=p.pos;p.pos=o.pos;o.pos=t;m.push('和 '+o.name+' 交換了位置');C.disp=R.P.map(x=>x?x.pos:0)}
    else if(a.k==='dice'){p.dbl=true;m.push('準備好雙倍骰')}
    addLog(I.ic+' '+p.name+' '+m.join(''));flash(p.name+' 使出 '+I.ic+I.n+'！'+m.join(''),I.ic)}
  else if(a.t==='quit'){addLog(p.name+' 離開了比賽');finish()}}
async function finish(){const R=C.R;if(!R||R.status==='end')return;R.status='end';
  const F=R.P.map((p,i)=>{if(!p)return null;let land=0;for(const k in R.land)if(R.land[k].o===i)land+=LANDV[R.land[k].lv];return {name:p.name,sid:p.sid,av:p.av,school:p.school,pub:p.pub||R.pub,us:p.us||{},score:p.score,land,total:p.score+land,ok:p.ok,n:p.n,best:p.best,wrong:p.sid==='bot'?[]:p.wrong||[]}});
  let win='';if(F[1]){const a=F[0],b=F[1];const k=x=>x.total*1e4+Math.round(x.ok/Math.max(1,x.n)*1000);win=k(a)>k(b)?a.name:k(b)>k(a)?b.name:''}
  R.final={P:F,win};push();clearInterval(C.tick);C.tick=null;C.phase='end';
  pushLive(true);
  const trial=X.isTrialSid(R.P[0].sid);
  if(db()&&!trial&&F[0]&&F[1]&&F.some(p=>p.n>0)){try{await db().doc('duelres/'+R.P[0].sid+'_'+R.at).set({at:Date.now(),code:R.code||'',subj:R.subj,pub:R.pub,mixed:!!R.mixed,units:R.units,mins:R.mins,local:!!R.local,bot:R.bot?1:0,P:F.filter(Boolean),win})}catch(e){console.warn('duelres',e)}}
  if(C.local&&db()&&!trial){db().doc('duel/'+C.roomId).delete().catch(()=>{})}
  render()}

/* ---------- 對手 ---------- */
async function join(code){if(!db())return X.toast('這台平板沒有連到雲端，只能玩「同一台平板雙人」');C.busy=true;render();let q;
  try{q=await db().collection('duel').where('code','==',code).get()}catch(e){C.busy=false;render();X.toast('連線失敗，請再試一次');return}
  C.busy=false;const now=Date.now();
  const rooms=q.docs.map(d=>Object.assign({id:d.id},d.data())).filter(R=>R.status!=='end'&&now-(R.hb||R.at||0)<90000&&R.P&&R.P[0]).sort((a,b)=>(b.at||0)-(a.at||0));
  const mine=rooms.find(R=>R.P[1]&&R.P[1].sid===C.me.sid);
  if(mine)return attachGuest(mine);
  const R=rooms.find(R=>R.status==='wait'&&!R.P[1]);
  if(!R){render();X.toast(rooms.length?'這個房間已經開始或有人加入了':'找不到這個代碼，請看房主平板上的 4 位數');return}
  if(R.P[0].sid===C.me.sid){render();X.toast('這是你自己開的房間，要用另一台平板、另一個人加入');return}
  const pub=pubOfSid(C.me.sid,R.subj);const units=openUnits(R.subj,pub);
  if(!pub||units.reduce((a,u)=>a+okItems(u).length,0)<8){render();X.toast('你的'+R.subj+'還沒有開放足夠的單元，請房主換一科');return}
  C.code=code;C.roomId=R.id;C.role='g';C.R=R;
  if(pub!==R.pub){C.gset={pub,units:units.map(u=>u.id)};C.phase='gsetup';render();return}
  Object.assign(C.me,{pub,units:R.units.slice()});attachGuest(R,true)}
function attachGuest(R,fresh){C.code=R.code;C.roomId=R.id;C.role='g';C.R=R;C.acts=[];C.seq=0;C.joinAt=fresh?Date.now():(C.joinAt||Date.now());
  if(!fresh&&R.P[1]){C.me.pub=R.P[1].pub;C.me.units=R.P[1].units}
  C.roomSeen=Date.now();pushIn();
  C.unsub.push(roomDoc().onSnapshot(s=>{if(!s.exists){if(C.role==='g'&&C.phase!=='end'){X.toast('房主關掉房間了');cleanup();C.phase='lobby';C.R=null;render()}return}onRoom(s.data())},()=>{}));
  C.phase=R.status==='play'?'play':'wait';sfx('hello');render();clearInterval(C.tick);C.tick=setInterval(guestTick,250)}
async function gJoin(){const g=C.gset;if(!g||C.busy)return;C.busy=true;render();let sn;try{sn=await roomDoc().get()}catch(e){C.busy=false;render();X.toast('連線失敗，請再試一次');return}
  C.busy=false;const d=sn.exists?sn.data():null;if(!d||d.status!=='wait'||(d.P&&d.P[1])){X.toast('這個房間已經開始或有人加入了');C.phase='lobby';C.R=null;render();return}
  Object.assign(C.me,{pub:g.pub,units:g.units.slice()});attachGuest(Object.assign({id:C.roomId},d),true)}
function guestTick(){const R=C.R;if(R&&R.status!=='end'&&Date.now()-C.lastIn>HB_MS)pushIn();
  tickUI()}
function onRoom(d){if(d&&d.P&&d.P[1]&&d.P[1].sid!==C.me.sid&&C.phase!=='end'){X.toast('有人先加入這個房間了');cleanup();C.phase='lobby';C.R=null;render();return}
  C.R=d;C.roomSeen=Date.now();if(typeof d.hostNow==='number'){const est=d.hostNow-Date.now();if(est>C.off||C.off<-1e14)C.off=est}
  if(d.status==='play'&&C.phase!=='play'){C.phase='play';sfx('start')}
  if(d.status==='end'){if(d.final&&C.phase!=='end'){C.phase='end';clearInterval(C.tick);C.tick=null;pushLive(true);const rid=C.roomId,sid=C.me.sid;setTimeout(()=>{try{db().doc('duelin/'+sid+'_'+rid).delete().catch(()=>{})}catch(e){}},3000)}
    else if(!d.final&&C.phase!=='end'){X.toast('房主關掉房間了');cleanup();C.phase='lobby';C.R=null;render();return}}
  onState();if(inView())render()}

/* ---------- 兩邊共用：看狀態放音效、動畫 ---------- */
function onState(){const R=C.R;if(!R)return;
  if(R.flash&&R.flash.id>C.flashSeen){const first=!C.flashSeen&&R.flash.id>1&&C.role==='g'&&!C.joinFlash;C.flashSeen=R.flash.id;C.joinFlash=true;if(!first){bigFlash(R.flash.t,R.flash.ic);sfx(R.flash.ic==='❄️'?'no':'jingle')}}
  const r=R.r;if(r&&r.done&&r.res&&C.lastRes!==r.n){C.lastRes=r.n;const me=myIdx();const ms=C.local?r.res.filter(Boolean):[r.res[me]].filter(Boolean);if(ms.some(m=>m.boss==='win'))sfx('unlock');else if(ms.some(m=>m.boss==='hit'))sfx('heart');else if(ms.some(m=>m.roll))sfx('dice');animate();pushLive(false)}
  const qn=r?(R.local?r.n+'_'+r.turn:r.n):0;if(r&&!r.done&&C.lastQn!==qn){C.lastQn=qn;const it=itemFor(R.local?r.turn:myIdx());if(it&&it.type==='listen')setTimeout(()=>{try{X.say(it.say)}catch(e){}},400)}}
function animate(){const R=C.R;clearInterval(C.animT);const n3=D3();
  if(n3&&document.getElementById('d3play')){const f=n3.sail(()=>{clearInterval(C.animT);C.animT=null;if(C.phase==='play'&&C.R)n3.play()});C.animT=setInterval(()=>{if(f()==='go')sfx('tap')},190);return}
  const tgt=R.P.map(p=>p?p.pos:0);
  C.animT=setInterval(()=>{let moving=false;for(let i=0;i<2;i++){if(!R.P[i])continue;const d=(tgt[i]-C.disp[i]+24)%24;if(d>0&&d<=12){C.disp[i]=(C.disp[i]+1)%24;moving=true}else if(d!==0)C.disp[i]=tgt[i]}
    const b=document.getElementById('dzboard');if(b){const bh=boardInner();b.innerHTML=bh;if(C.lh)C.lh.dzboard=bh}if(moving)sfx('tap');else{clearInterval(C.animT);C.animT=null}},190)}
function bigFlash(t,ic){const f=document.createElement('div');f.className='dz-flash';const n3=D3();f.innerHTML=n3?n3.flash(t,ic):`<span>${esc(ic||'⚡')}</span><b>${esc(t)}</b>`;document.body.appendChild(f);setTimeout(()=>f.remove(),2600)}
/* 老師後台「即時狀況」：每回合更新一次這位學生（只寫自己的，不寫對手的） */
function pushLive(done){const R=C.R;if(!R||!db()||!C.me)return;const me=C.local?0:myIdx();const p=R.P[me];if(!p||p.sid!==C.me.sid||X.isTrialSid(p.sid))return;
  if(!done&&Date.now()-(C.liveAt||0)<4000)return;C.liveAt=Date.now();const o=R.P[1-me];const r=R.r;const it=r?itemFor(me):null;
  try{X.save('live/'+p.sid,{sid:p.sid,name:p.name,school:p.school||'',subj:R.subj,pub:pubFor(R,me),unit:'⚔️ 雙人決鬥場',mode:'duel',game:'⚔️ 決鬥'+(o?' vs '+o.name:''),type:R.bot?'跟電腦比':R.local?'同一台平板':'兩台平板',qi:r?r.n:0,qn:'',answered:p.n,correct:p.ok,recent:[],qtext:it?String(qText(it)).slice(0,40):'',q:'',qts:r?r.at:Date.now(),ts:Date.now(),done:!!done,lw:null,score:p.score,lives:null})}catch(e){}}

/* ---------- 比賽畫面 ---------- */
function vPlay(){const R=C.R;if(!R)return '';const me=myIdx();const P=R.P;
  if(!C.animT&&!(R.r&&R.r.done&&C.lastRes!==R.r.n))C.disp=P.map(p=>p?p.pos:0);
  return `<div class="dz-play">
   <div class="dz-top">${pcard(P[0],0,me)}<div class="dz-mid"><div class="dz-timer" data-tick="timer">--:--</div><div class="small muted">第 ${R.r?R.r.n:0} 回合</div>${evBadge()}</div>${pcard(P[1],1,me)}</div>
   <div class="dz-grid"><div class="dz-boardw"><div class="dz-board" id="dzboard">${boardInner()}</div></div><div class="dz-side">${qPanel()}${shopPanel()}</div></div>
   <div class="dz-foot">${C.role==='h'?'<button class="btn ghost sm" data-act="dzEndNow">提前結束</button>':'<button class="btn ghost sm" data-act="dzQuit">離開比賽</button>'}</div></div>`}
function renderLocal(){const R=C.R,P=R.P,r=R.r,t=r?r.turn:0;const el=X.$('#app');
  if(!document.getElementById('dzl')){el.innerHTML=`<div class="dz"><div class="dz-play dz-l" id="dzl"><div class="dz-top"><div data-p="0" id="dzl-c0"></div><div class="dz-mid"><div class="dz-timer" data-tick="timer">--:--</div><div id="dzl-mid"></div></div><div data-p="1" id="dzl-c1"></div></div>
   <div class="dz-grid"><div class="dz-boardw"><div class="dz-board" id="dzboard"></div></div><div class="dz-side" id="dzl-side"></div></div>
   <div class="dz-foot"><button class="btn ghost sm" data-act="dzEndNow">提前結束</button></div></div></div>`;C.lh={};lastHTML=''}
  if(!C.animT&&!(r&&r.done&&C.lastRes!==r.n))C.disp=P.map(p=>p?p.pos:0);
  const turnOn=r&&!r.done;
  const parts={'dzl-c0':pcard(P[0],0,turnOn?t:-1),'dzl-c1':pcard(P[1],1,turnOn?t:-1),'dzl-mid':`<div class="small muted">第 ${r?r.n:0} 回合</div>${evBadge()}`,dzboard:boardInner(),
    'dzl-side':`<div data-p="${t}" class="dz-stack">${qPanelL()}</div>${[0,1].map(i=>P[i].shop?`<div data-p="${i}">${shopPanel(i)}</div>`:'').join('')}`};
  for(const k in parts)if(C.lh[k]!==parts[k]){C.lh[k]=parts[k];const x=document.getElementById(k);if(x)x.innerHTML=parts[k]}}
function fbHTML(it,ok,label){return `<div class="dz-fb ${ok?'ok':'no'}"><b>${label}</b>${ok?'':`<div>正確答案：<b>${esc(X.rightText(it))}</b></div>`}${it.exp?`<div class="small">💡 ${esc(it.exp)}</div>`:''}</div>`}
function newQ(it){return {t0:Date.now(),order:X.shuffle(it.opts?it.opts.map((_,i)=>i):[]),s:'',w:'',n:'',d:'',f:it.ans&&it.ans.mix?'w':'n',sel:[],done:null}}
function qPanelL(){const R=C.R,r=R.r;
  if(!r)return `<div class="dz-q center"><div class="dz-cd" data-tick="cd">準備…</div><p class="muted">輪流作答，${esc(R.P[0].name)} 先答</p></div>`;
  if(r.done&&r.res){const rs=r.res;return `<div class="dz-q"><h3>第 ${r.n} 回合結果${r.mult>1?' <span class="dz-evb hot">得分 ×2</span>':''}</h3>${[0,1].map(i=>`<div class="dz-rres ${rs[i].ok?'ok':'no'}"><b>${esc(R.P[i].name)}</b><div>${rs[i].msgs.map(esc).join('<br>')}</div></div>`).join('')}<button class="btn dz-next" data-act="dzNext2">下一回合 ▶</button></div>`}
  const t=r.turn,p=R.P[t],o=R.P[1-t];const it=itemFor(t);if(!it)return '<div class="dz-q">題目載入中…</div>';
  const qk=qkey(r.n,t);const q=C.qs[qk]||(C.qs[qk]=newQ(it));
  const ban=`<div class="dz-turn p${t}">${avH(p.av,'sm')}<span>輪到 ${esc(p.name)} 作答</span></div>`;
  if(q.done||r.fbAt){const ok=q.done&&q.done.ok;const nx=r.step===1?'看這回合結果 ▶':'換 '+esc(o.name)+' 作答 ▶';
    return `${ban}<div class="dz-q"><div class="dz-qt">${qHTML(it)}</div>${fbHTML(it,ok,ok?'答對了！':q.done?'答錯了':'⏰ 時間到，沒有作答')}<button class="btn dz-next" data-act="dzNext">${nx}</button></div>`}
  const frozen=hnow()<p.frozenUntil;const fog=R.ev&&R.ev.k==='fog'&&r.n<=R.ev.until&&hnow()<r.at+2000;
  return `${ban}<div class="dz-q ${frozen?'frozen':''}"><div class="spread"><span class="small muted">${esc(pubFor(R,t))}版・答對才能擲骰前進</span><span class="dz-qtime" data-tick="qt"></span></div><div class="dz-qt">${qHTML(it)}</div>${frozen?`<div class="dz-ice">❄️ ${esc(p.name)} 被冰凍了！<span data-tick="ice" data-p="${t}"></span></div>`:fog?'<div class="dz-ice fog">🌫️ 濃霧中…選項馬上出現</div>':aHTML(it,q)}</div>`}
function evBadge(){const R=C.R;const n=R.r?R.r.n:0;const on=[];if(R.ev&&n<=R.ev.until&&(R.ev.k==='tide'||R.ev.k==='fog'))on.push(`<span class="dz-evb">${R.ev.ic} ${esc(R.ev.n)}</span>`);if(R.status==='play'&&R.endAt&&hnow()>=R.endAt-60000)on.push('<span class="dz-evb hot">🔥 最後衝刺 ×2</span>');return on.join('')}
function pcard(p,i,me){if(!p)return '<div class="dz-pcard"></div>';const st=[];if(p.boss)st.push(`<span class="dz-st boss">🐙 章魚 ${'❤️'.repeat(Math.max(0,p.boss.hp))}</span>`);if(p.stuck)st.push('<span class="dz-st">⏳ 流沙</span>');if(p.dbl)st.push('<span class="dz-st">🎲×2</span>');if(hnow()<p.frozenUntil)st.push('<span class="dz-st ice">❄️ 冰凍</span>');if(p.shop)st.push('<span class="dz-st">🏪 小賣店</span>');
  const items=p.items.map(k=>{const I=ITEMS[k];if(!I)return '';const usable=(C.local||i===me)&&k!=='shield'&&C.R.status==='play';return usable?`<button class="dz-itm" data-act="dzUse" data-k="${k}" title="${esc(I.n)}：${esc(I.d)}">${I.ic}<small>${I.n}</small></button>`:`<span class="dz-itm" title="${esc(I.n)}">${I.ic}<small>${I.n}</small></span>`}).join('');
  return `<div class="dz-pcard p${i} ${i===me?'on':''}"><div class="row">${avH(p.av,'sm')}<div style="min-width:0;flex:1"><b>${esc(p.name)}${i===me?(C.local?'<em>作答中</em>':'<em>你</em>'):''}</b><div class="dz-sc">${p.score}<small> 分</small></div></div></div><div class="dz-sts">${st.join('')}</div><div class="dz-itms">${items||'<span class="small muted dz-noit">沒有道具</span>'}</div></div>`}
function cellRC(i){if(i<=6)return [7-i,1];if(i<=12)return [1,i-5];if(i<=18)return [i-11,7];return [7,25-i]}
function boardInner(){const R=C.R;let h='';CELLS.forEach((c,i)=>{const [r,col]=cellRC(i);const L=R.land[i];const tok=[0,1].filter(k=>R.P[k]&&C.disp[k]===i).map(k=>`<span class="dz-tok t${k}">${avH(R.P[k].av,'tk')}</span>`).join('');
  h+=`<div class="dz-cell c-${c.t} ${L?'own o'+L.o:''}" style="grid-row:${r};grid-column:${col}"><span class="ci">${c.ic}</span><span class="cn">${esc(c.n)}</span>${L?`<span class="lv">${LV[L.lv]}</span>`:''}${tok}</div>`});
  const r=R.r;h+=`<div class="dz-center"><div class="dz-ct">${R.ev&&r&&r.n<=R.ev.until?`${R.ev.ic} ${esc(R.ev.n)}`:'🏝️ 決鬥中'}</div><div class="dz-cl">${(R.log||[]).slice(-3).map(l=>`<div>${esc(l)}</div>`).join('')}</div></div>`;return h}
function qPanel(){const R=C.R,r=R.r,me=myIdx();
  if(!r)return `<div class="dz-q center"><div class="dz-cd" data-tick="cd">準備…</div><p class="muted">${R.bot?'你和電腦同時答同一題，比誰快又準':R.mixed?'兩台會同時出題，各考各的版本':'兩台會同時出同一題'}</p></div>`;
  if(r.done&&r.res){const rs=r.res;return `<div class="dz-q"><h3>第 ${r.n} 回合結果${r.mult>1?' <span class="dz-evb hot">得分 ×2</span>':''}</h3>${[me,1-me].filter(i=>R.P[i]&&rs[i]).map(i=>`<div class="dz-rres ${rs[i].ok?'ok':'no'}"><b>${esc(R.P[i].name)}${i===me?'（你）':''}</b><div>${rs[i].msgs.map(esc).join('<br>')}</div></div>`).join('')}${ansExplain(me)}${R.bot?'<button class="btn dz-next" data-act="dzNext2">下一題 ▶</button>':'<p class="small muted">下一題準備中…</p>'}</div>`}
  const it=itemFor(me);if(!it)return '<div class="dz-q">題目載入中…</div>';
  const qk=qkey(r.n,me);const q=C.qs[qk]||(C.qs[qk]=newQ(it));
  const P=R.P[me];const opp=R.P[1-me];const oppAns=r.ans[1-me];const mine=r.ans[me];
  if(q.done||mine){const ok=q.done?q.done.ok:!!mine.ok;return `<div class="dz-q"><div class="dz-qt">${qHTML(it)}</div>${fbHTML(it,ok,ok?'答對了！':'答錯了')}<p class="muted small">${opp?(oppAns?'對手也答完了，馬上結算…':'等對手作答…'):''}</p></div>`}
  const frozen=hnow()<P.frozenUntil;const fog=R.ev&&R.ev.k==='fog'&&r.n<=R.ev.until&&hnow()<r.at+2000;
  return `<div class="dz-q ${frozen?'frozen':''}"><div class="spread"><span class="small muted">${oppAns?'⚡ 對手已經答了！':R.mixed?'你的版本：'+esc(pubFor(R,me))+'・答對才能走':'同一題，比誰快又準'}</span><span class="dz-qtime" data-tick="qt"></span></div><div class="dz-qt">${qHTML(it)}</div>${frozen?`<div class="dz-ice">❄️ 你被冰凍了！<span data-tick="ice" data-p="${me}"></span></div>`:fog?'<div class="dz-ice fog">🌫️ 濃霧中…選項馬上出現</div>':aHTML(it,q)}</div>`}
function qHTML(it){if(it.type==='listen')return `<div class="row"><button class="btn ghost" data-act="dzSay">🔊 再聽一次</button><span>聽聽看，選出你聽到的</span></div>`;return `<div class="dz-qtext">${esc(it.q)}</div>${it.img?`<div class="dz-fig">${it.img}</div>`:''}`}
function aHTML(it,q){
  if(it.type==='mc'||it.type==='listen'){const big=it.opts.every(o=>String(o).length<=3);return `<div class="dz-opts">${q.order.map(i=>`<button class="dz-opt ${big?'big':''}" data-act="dzPick" data-i="${i}">${esc(it.opts[i])}</button>`).join('')}</div>`}
  if(it.type==='multi')return `<div class="small muted">符合的全部點起來，不能漏也不能多</div><div class="dz-mchips">${it.items.map((x,i)=>`<button class="dz-mchip ${q.sel.includes(i)?'on':''}" data-act="dzTog" data-i="${i}">${esc(x)}</button>`).join('')}</div><button class="btn" data-act="dzCheck" ${q.sel.length?'':'disabled'}>送出</button>`;
  if(it.type==='num'){const fr=it.ans.t==='frac';const keys=['7','8','9','4','5','6','1','2','3',fr?'':'.','0','⌫'];
    const box=fr?`<div class="row">${it.ans.mix?`<button class="dz-nbox dz-w ${q.f==='w'?'on':''}" data-act="dzNF" data-f="w" aria-label="整數">${esc(q.w)||'<span class="muted">整數</span>'}</button>`:''}<div class="dz-frac"><button class="dz-nbox ${q.f==='n'?'on':''}" data-act="dzNF" data-f="n">${esc(q.n)||'&nbsp;'}</button><i></i><button class="dz-nbox ${q.f==='d'?'on':''}" data-act="dzNF" data-f="d">${esc(q.d)||'&nbsp;'}</button></div>${it.ans.u?`<b>${esc(it.ans.u)}</b>`:''}</div>`:`<div class="row"><span class="dz-nbox on wide">${esc(q.s)||'&nbsp;'}</span>${it.ans.u?`<b>${esc(it.ans.u)}</b>`:''}</div>`;
    return `<div class="dz-numw">${box}<div class="dz-keypad">${keys.map(k=>k?`<button data-act="dzKey" data-k="${k}">${k}</button>`:'<span></span>').join('')}</div><button class="btn" data-act="dzCheck" ${(fr?q.n&&q.d:q.s)?'':'disabled'}>送出</button></div>`}
  return ''}
function ansExplain(i){const it=itemFor(i);if(!it)return '';return `<div class="small muted">正確答案：<b style="color:var(--good)">${esc(X.rightText(it))}</b>${it.exp?'・'+esc(it.exp):''}</div>`}
function shopPanel(mi){const R=C.R;const p=R.P[mi==null?myIdx():mi];if(!p||!p.shop||R.status!=='play')return '';return `<div class="dz-shop"><div class="spread"><b>🏪 小賣店</b><span class="small muted">${C.local?esc(p.name):'你'}有 ${p.score} 分・道具 ${p.items.length}/4</span></div><div class="dz-shopg">${Object.entries(ITEMS).map(([k,I])=>`<button class="dz-si" data-act="dzBuy" data-k="${k}" ${p.score>=I.cost&&p.items.length<4?'':'disabled'}><span>${I.ic}</span><b>${I.n}</b><small>${I.d}</small><em>${I.cost} 分</em></button>`).join('')}</div></div>`}
function tickUI(){const R=C.R;const n3=D3();if(n3){if(!inView())return;if(C.phase==='play'&&R)n3.play();else if(connState()!==C.connKey)render();return}
  if(connState()!==C.connKey&&inView()&&!(C.local&&C.phase==='play')){render();return}
  if(!R||C.phase!=='play')return;const now=hnow();if(C.local)renderLocal();
  const t=document.querySelector('[data-tick="timer"]');if(t){const left=Math.max(0,(now<R.startAt?R.mins*60000:R.endAt-now));const m=Math.floor(left/60000),s=Math.floor(left/1000)%60;t.textContent=m+':'+String(s).padStart(2,'0');t.classList.toggle('hot',left<60000)}
  document.querySelectorAll('[data-tick="cd"]').forEach(cd=>{const l=Math.ceil((R.startAt-now)/1000);cd.textContent=l>0?l:'開始！'});
  if(R.r&&!R.r.done){const QM=R.qms||30000;document.querySelectorAll('[data-tick="qt"]').forEach(qt=>{const l=Math.max(0,Math.ceil((R.r.at+QM-now)/1000));qt.textContent='⏱ '+l;qt.classList.toggle('hot',l<=5)});
    if(C.local){document.querySelectorAll('[data-tick="ice"]').forEach(x=>{const p=R.P[+x.dataset.p];if(p&&now<p.frozenUntil)x.textContent=' 還有 '+Math.ceil((p.frozenUntil-now)/1000)+' 秒'});return}
    const me=R.P[myIdx()];if(!me)return;const ice=document.querySelector('[data-tick="ice"]');const box=document.querySelector('.dz-q');
    const frozen=now<me.frozenUntil;const fog=R.ev&&R.ev.k==='fog'&&R.r.n<=R.ev.until&&now<R.r.at+2000;
    if(ice&&frozen)ice.textContent=' 還有 '+Math.ceil((me.frozenUntil-now)/1000)+' 秒';
    if(box&&((box.classList.contains('frozen')&&!frozen)||(box.querySelector('.fog')&&!fog)))render()}}

/* ---------- 作答 ---------- */
function submit(ok,a,i){const R=C.R,r=R.r;const q=C.qs[qkey(r.n,i)];if(!q||q.done)return;q.done={ok,a};const ms=Date.now()-q.t0;
  if(ok)sfx('ok',1);else sfx('no');act({t:'ans',n:r.n,ok,a,ms},i);render()}
const curItem=i=>itemFor(i==null?myIdx():i);
const myQ=i=>C.qs[qkey(C.R.r.n,i)];
function canAnswer(i){const R=C.R;if(!R||!R.r||R.r.done||R.status!=='play')return false;if(C.local&&(R.r.turn!==i||R.r.fbAt))return false;if(!C.local&&R.r.ans[i])return false;const p=R.P[i];return p&&hnow()>=p.frozenUntil&&!!myQ(i)}
function resume(id){const R=C.resume.find(x=>x.id===id);if(!R)return;const me=C.me.sid;
  if(R.P[0]&&R.P[0].sid===me){C.role='h';C.roomId=id;C.code=R.code;C.R=Object.assign({},R);delete C.R.id;C.local=!!R.local;C.lastSeq=typeof R.gseq==='number'?R.gseq:-1;C.ggs=R.ggs||'';C.flashSeen=R.flash?R.flash.id:0;C.lastRes=R.r&&R.r.done?R.r.n:0;
    C.me.pub=R.P[0].pub;C.me.units=R.P[0].units;
    if(C.local){document.body.classList.add('dz-local');C.lh=null}
    if(R.P[1])buildPools();C.phase=R.status==='play'?'play':'wait';C.disp=R.P.map(p=>p?p.pos:0);
    if(!C.local&&db()){listenGuest();C.gSeen=Date.now()}
    clearInterval(C.tick);C.tick=setInterval(hostTick,250);push();render();return}
  C.flashSeen=R.flash?R.flash.id:0;C.lastRes=R.r&&R.r.done?R.r.n:0;C.disp=R.P.map(p=>p?p.pos:0);attachGuest(R,false)}

const DA={
  dzLeave:()=>leave(),
  dzGuide:()=>{sfx('tap');guideOpen()},dzGN:()=>guideGo(1),dzGP:()=>guideGo(-1),dzGX:()=>guideClose(true),
  dzBack:()=>{C.phase='lobby';render();findResume()},
  dzHost:(e,local,bot)=>{sfx('tap');const ch=subjChoices(C.me.sid).filter(x=>x.n>=8);const s={subj:null,units:[],mins:8,local:!!local,bot:!!bot,p2:null,g:null};
    if(ch.length===1){s.subj=ch[0].subj;s.units=ch[0].units.map(u=>u.id)}C.setup=s;C.phase='setup';render()},
  dzLocal:e=>DA.dzHost(e,true),
  dzBot:e=>DA.dzHost(e,false,true),
  dzP2:e=>{sfx('tap');const s=C.setup,v=e.dataset.v;const st=v==='guest'?null:X.stuById(v);s.p2=st?{sid:st.id,name:st.name,school:st.school,av:X.avCode(st.id)}:{sid:'guest',name:'訪客',school:'',av:'a:12'};gDef();render()},
  dzLUnit:e=>{sfx('tap');const g=C.setup.g,v=e.dataset.v;g.units=g.units.includes(v)?g.units.filter(x=>x!==v):g.units.concat(v);render()},
  dzLAll:()=>{const s=C.setup,g=s.g;const all=openUnits(s.subj,g.pub).map(u=>u.id);g.units=g.units.length===all.length?[]:all;render()},
  dzSubj:e=>{sfx('tap');const s=C.setup;s.subj=e.dataset.v;const cur=subjChoices(C.me.sid).find(x=>x.subj===s.subj);s.units=cur?cur.units.map(u=>u.id):[];gDef();render()},
  dzUnit:e=>{sfx('tap');const s=C.setup,v=e.dataset.v;s.units=s.units.includes(v)?s.units.filter(x=>x!==v):s.units.concat(v);render()},
  dzAllU:()=>{const s=C.setup;const cur=subjChoices(C.me.sid).find(x=>x.subj===s.subj);const all=cur?cur.units.map(u=>u.id):[];s.units=s.units.length===all.length?[]:all;render()},
  dzMins:e=>{sfx('tap');C.setup.mins=+e.dataset.v;render()},
  dzGUnit:e=>{sfx('tap');const g=C.gset,v=e.dataset.v;g.units=g.units.includes(v)?g.units.filter(x=>x!==v):g.units.concat(v);render()},
  dzGAll:()=>{const g=C.gset;const all=openUnits(C.R.subj,g.pub).map(u=>u.id);g.units=g.units.length===all.length?[]:all;render()},
  dzGJoin:()=>gJoin(),
  dzGBack:()=>{C.phase='lobby';C.R=null;C.roomId=null;C.code=null;C.role=null;render()},
  dzCreate:()=>create(),
  dzJoinView:()=>{sfx('tap');delete C.me.pub;delete C.me.units;C.joinBuf='';C.phase='join';render()},
  dzJKey:e=>{if(C.busy)return;const k=e.dataset.k;if(k==='清除')C.joinBuf='';else if(k==='⌫')C.joinBuf=C.joinBuf.slice(0,-1);else if(C.joinBuf.length<4){C.joinBuf+=k;sfx('tap')}render();if(C.joinBuf.length===4){const c=C.joinBuf;C.joinBuf='';join(c)}},
  dzStart:()=>startGame(),
  dzResume:e=>resume(e.dataset.id),
  dzQuit:()=>{if(C.role==='h'&&C.R&&C.R.status==='wait'){C.R.status='end';push()}
    else if(C.role==='g'&&C.R&&C.R.status==='play'){if(!confirmEnd('再按一次「離開比賽」就離開，這場會直接結算'))return;act({t:'quit'})}
    cleanup();C.phase='lobby';C.R=null;C.role=null;render();findResume()},
  dzEndNow:()=>{if(C.role==='h'&&confirmEnd('再按一次「提前結束」就結算'))finish()},
  dzPick:e=>{const w=who(e);if(!canAnswer(w))return;const it=curItem(w);const i=+e.dataset.i;submit(i===it.a,it.opts[i],w)},
  dzTog:e=>{const w=who(e);if(!canAnswer(w))return;const q=myQ(w);const i=+e.dataset.i;sfx('tap');q.sel=q.sel.includes(i)?q.sel.filter(x=>x!==i):q.sel.concat(i);render()},
  dzNF:e=>{const q=myQ(who(e));if(q){q.f=e.dataset.f;render()}},
  dzKey:e=>{const w=who(e);if(!canAnswer(w))return;const it=curItem(w);const q=myQ(w);sfx('tap');const fr=it.ans.t==='frac';const f=fr?q.f:'s';let v=q[f];const k=e.dataset.k;if(k==='⌫')v=v.slice(0,-1);else if(k==='.'){if(!v.includes('.'))v=(v||'0')+'.'}else if(v.length<10)v=(v==='0'?'':v)+k;q[f]=v;render()},
  dzCheck:e=>{const w=who(e);if(!canAnswer(w))return;const it=curItem(w);const q=myQ(w);
    if(it.type==='multi'){if(!q.sel.length)return;const a=q.sel.slice().sort((x,y)=>x-y),b=it.ans.slice().sort((x,y)=>x-y);submit(a.length===b.length&&a.every((x,i)=>x===b[i]),q.sel.map(i=>it.items[i]).join('、'),w)}
    else if(it.ans.t==='frac'&&it.ans.mix){if(!q.n||!q.d)return;const a=it.ans,iw=+q.w||0,n=+q.n,d=+q.d;submit(d>0&&(iw*d+n)*a.d===(a.w*a.d+a.n)*d,(iw?iw+'又':'')+q.n+'/'+q.d+(a.u?' '+a.u:''),w)}
    else if(it.ans.t==='frac'){if(!q.n||!q.d)return;const n=+q.n,d=+q.d;const g=(a,b)=>b?g(b,a%b):a;submit(d>0&&n*it.ans.d===d*it.ans.n&&(!it.ans.simp||g(n,d)===1),q.n+'/'+q.d,w)}
    else{if(!q.s)return;const x=parseFloat(q.s);submit(isFinite(x)&&Math.abs(x-it.ans.v)<1e-9,q.s+(it.ans.u||''),w)}},
  dzSay:e=>{const it=curItem(who(e));if(it)X.say(it.say)},
  dzBuy:e=>{const w=who(e);const p=C.R&&C.R.P[w];const I=ITEMS[e.dataset.k];if(!p||!I||!p.shop||p.score<I.cost||p.items.length>=4)return;sfx('sticker');act({t:'buy',k:e.dataset.k},w);X.toast('買了 '+I.ic+I.n)},
  dzUse:e=>{const w=who(e);const p=C.R&&C.R.P[w];if(!p||p.items.indexOf(e.dataset.k)<0)return;act({t:'use',k:e.dataset.k},w)},
  dzNext:()=>{const r=C.R&&C.R.r;if(C.local&&r&&!r.done&&(r.fbAt||r.ans[r.turn])){sfx('tap');r.go=true;hostTick()}},
  dzNext2:()=>{const r=C.R&&C.R.r;if((C.local||C.R&&C.R.bot)&&r&&r.done){sfx('tap');r.go2=true;hostTick()}},
  dzAgain:()=>{const s=C.setup;dropEnded();cleanup();reset0();C.setup=s;C.phase=s?'setup':'lobby';render()},
  dzHome:()=>{dropEnded();cleanup();reset0();C.phase='lobby';render();findResume()},
};
function gDef(){const s=C.setup;if(!s||!s.local||!s.subj)return;const cur=subjChoices(C.me.sid).find(x=>x.subj===s.subj);const mine=cur?cur.pub:'';
  const pb=s.p2&&s.p2.sid!=='guest'?pubOfSid(s.p2.sid,s.subj):mine;s.g={pub:pb,units:pb&&pb!==mine?openUnits(s.subj,pb).map(u=>u.id):[]}}
let endAsk=0;function confirmEnd(msg){if(Date.now()-endAsk<3000)return true;endAsk=Date.now();X.toast(msg);return false}
function wrongList(p,you){return p.wrong&&p.wrong.length?`<ul class="dz-wl">${p.wrong.map(w=>`<li><div>${esc(w.q)}</div><span class="bad">${you?'你的答案':'答'}：${esc(w.a||'沒作答')}</span>　<span class="good">正確答案：${esc(w.r)}</span>${w.x?`<div class="small muted">💡 ${esc(w.x)}</div>`:''}</li>`).join('')}</ul>`:'<p><b>這場全部答對，太強了！</b></p>'}
function vEnd(){const R=C.R;const F=R&&R.final;if(!F)return '<p class="muted">結算中…</p>';const me=myIdx();const mine=F.P[me];const iWin=F.win&&mine&&F.win===mine.name;
  const cards=F.P.map((p,i)=>p?`<div class="dz-pc p${i} ${F.win===p.name?'win':''}">${avH(p.av)}<b>${esc(p.name)}</b><div class="dz-tot">${p.total}</div><small>分數 ${p.score}＋地產 ${p.land}</small><small>答對 ${p.ok}/${p.n}・最長連對 ${p.best}</small></div>`:'').join('<span class="dz-vsx">VS</span>');
  const back='<button class="btn ghost sm" data-act="dzHome">← 回決鬥場</button>';
  if(C.local){if(!C.saved){C.saved=true;sfx('win');setTimeout(()=>{try{X.confetti()}catch(e){}},200)}
    return `<div class="dz-head">${back}</div><div class="dz-panel dz-res"><div class="dz-crown">${F.win?'👑':'🤝'}</div><h1>${F.win?esc(F.win)+' 獲勝！':'平手！'}</h1><div class="dz-vs">${cards}</div><button class="btn dz-go" data-act="dzAgain">🔄 再比一場</button></div>
  <div class="dz-wr">${F.P.filter(Boolean).map(p=>`<div class="dz-panel"><h3>${esc(p.name)} 答錯的題目</h3>${wrongList(p,false)}</div>`).join('')}</div>`}
  if(!C.saved){C.saved=true;if(iWin){sfx('win');setTimeout(()=>{try{X.confetti()}catch(e){}},200)}else if(F.win)sfx('lose');else sfx('ok',1)}
  return `<div class="dz-head">${back}</div><div class="dz-panel dz-res"><div class="dz-crown">${iWin?'👑':F.win?'🏝️':'🤝'}</div><h1>${F.win?(iWin?'你贏了！':esc(F.win)+' 獲勝！'):'平手！'}</h1><div class="dz-vs">${cards}</div>${!iWin&&F.win?'<p class="muted">看看下面答錯的題目，學會了再來挑戰！</p>':''}${R.bot?'<button class="btn dz-go" data-act="dzAgain">🔄 再比一場</button>':''}</div>
  ${mine?`<div class="dz-panel"><h3>你這場答錯的題目</h3>${wrongList(mine,true)}</div>`:''}`}

/* ---------- 老師後台：⚔️ 決鬥場 ---------- */
const T={draft:null,open:null};
function tDraft(){if(!T.draft){const c=dcfg();T.draft={mode:c.mode||'off',from:c.from||'',to:c.to||'',schools:Object.assign({},c.schools||{})}}return T.draft}
function tView(){const S=X.S;const d=tDraft();const sch=X.schoolsList().filter(s=>s!=='測試');const c=dcfg();
  const dirty=JSON.stringify({mode:d.mode,from:d.from,to:d.to,schools:d.schools})!==JSON.stringify({mode:c.mode||'off',from:c.from||'',to:c.to||'',schools:c.schools||{}});
  const now=Date.now();const vis=sch.filter(s=>openNow(c,s));
  const set=`<div class="card stack dz-tset"><div class="spread"><h3>開放設定</h3><span class="pill ${vis.length?'p-good':'p-none'}">${vis.length?'學生現在看得到：'+vis.map(esc).join('、'):'學生現在看不到'}</span></div>
   <div class="row">${[['off','關閉'],['sched','照日期開放'],['open','現在就開放']].map(([k,n])=>`<button class="btn ${d.mode===k?'':'ghost'} sm" data-act="dzTMode" data-v="${k}">${n}</button>`).join('')}</div>
   ${d.mode==='sched'?`<div class="row"><label>從 <input type="date" data-dzt="from" value="${esc(d.from)}"></label><label>到 <input type="date" data-dzt="to" value="${esc(d.to)}"></label></div><p class="small muted">台灣時間，開始那天 00:00 打開、結束那天 23:59 關閉。考試前一個多禮拜開比較剛好。</p>`:''}
   <div><b class="small">開放的學校</b><div class="row" style="margin-top:6px">${sch.map(s=>`<button class="btn sm ${d.schools[s]===false?'ghost':''}" data-act="dzTSch" data-v="${esc(s)}">${d.schools[s]===false?'⬜':'✅'} ${esc(s)}</button>`).join('')}</div></div>
   <p class="small muted">題目只從各校在「設定」裡已經開放的單元出，每個學生用自己學校的版本。</p>
   <div class="row"><button class="btn" data-act="dzTSave" ${dirty?'':'disabled'}>💾 存設定</button>${dirty?'<button class="btn ghost sm" data-act="dzTReset">取消修改</button>':''}${d.mode==='sched'&&(!d.from||!d.to||d.from>d.to)?'<span class="small" style="color:var(--bad)">請選好開始和結束日期</span>':''}</div></div>`;
  const rooms=(S.duels||[]).filter(R=>R.status!=='end'&&now-(R.hb||R.at||0)<10*60e3).sort((a,b)=>(b.at||0)-(a.at||0));
  const liveH=rooms.length?`<div class="dz-tlive">${rooms.map(R=>{const P=R.P||[];const r=R.r;const lost=!R.local&&now-(R.hb||0)>LOST_MS;
    const left=R.status==='play'&&R.endAt?Math.max(0,R.endAt-now):0;
    return `<div class="card dz-tcard ${lost?'lost':''}"><div class="spread"><b>${esc(R.subj)}・${R.mixed?'不同版本（'+P.filter(Boolean).map(p=>esc(p.pub)).join(' vs ')+'）':esc(R.pub)+'版'}</b><span class="pill ${lost?'p-bad':R.status==='wait'?'p-warn':'p-good'}">${lost?'房主斷線 '+Math.round((now-(R.hb||0))/1000)+' 秒':R.status==='wait'?'等待加入':'第 '+((r&&r.n)||0)+' 回合'}</span></div>
    <div class="small muted">${R.local?'同一台平板':'代碼 '+esc(R.code)}・${R.mins} 分鐘${left?'・還剩 '+Math.floor(left/60000)+':'+String(Math.floor(left/1000)%60).padStart(2,'0'):''}</div>
    ${P.map((p,i)=>{if(!p)return '<div class="small muted">等待對手…</div>';const it=r&&!r.done?itemBy(R.subj,pubFor(R,i),qkFor(r,i)):null;const a=r&&r.ans&&r.ans[i];
      return `<div class="dz-trow">${avH(p.av,'sm')}<div style="flex:1;min-width:0"><b>${esc(p.name)}</b> <span class="small muted">${esc(p.school||'')}</span><div class="small">${p.score} 分・答對 ${p.ok}/${p.n}${p.boss?'・🐙':''}</div>${it?`<div class="small muted dz-tq">${a?(a.ok?'✅ ':'❌ '):'✏️ '}${esc(String(qText(it)).slice(0,50))}</div>`:''}</div></div>`}).join('')}</div>`}).join('')}</div>`:'<p class="muted">現在沒有進行中的決鬥。</p>';
  const rows=(S.dres||[]).slice(0,80).map(r=>{const P=r.P||[];return `<tr class="click" data-act="dzTOpen" data-id="${esc(r.id)}"><td>${new Date(r.at).toLocaleString('zh-TW',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}</td><td>${esc(r.subj)}・${esc(r.mixed?P.map(p=>p.pub).join(' vs '):r.pub)}${r.bot?'・跟電腦比':r.local?'・同平板':''}</td><td>${P.map(p=>`${esc(p.name)} <b>${p.total}</b>`).join(' vs ')}</td><td>${esc(r.win||'平手')}</td><td>${P.map(p=>Math.round((p.ok/Math.max(1,p.n))*100)+'%').join(' / ')}</td></tr>`}).join('');
  const open=T.open?(S.dres||[]).find(r=>r.id===T.open):null;
  const det=open?`<div class="card stack" style="margin-top:14px"><div class="spread"><h3>${esc((open.P||[]).map(p=>p.name).join(' vs '))}</h3><button class="btn ghost sm" data-act="dzTClose">收起</button></div>${(open.P||[]).filter(p=>p.sid!=='bot').map(p=>`<div><b>${esc(p.name)}</b> <span class="small">（${esc(p.pub||'')}版）</span> <span class="muted small">分數 ${p.score}＋地產 ${p.land}＝${p.total}・答對 ${p.ok}/${p.n}・最長連對 ${p.best||0}</span>
    ${p.us&&Object.keys(p.us).length?`<div class="small" style="margin-top:4px">${Object.entries(p.us).map(([u,v])=>`<span class="pill ${v[0]/Math.max(1,v[1])>=.8?'p-good':v[0]/Math.max(1,v[1])>=.5?'p-warn':'p-bad'}">${esc(u)} ${v[0]}/${v[1]}</span>`).join(' ')}</div>`:''}
    ${(p.wrong||[]).length?`<ul class="small">${p.wrong.map(w=>`<li>${w.u?`<span class="muted">［${esc(w.u)}］</span>`:''}${esc(w.q)}<br><span style="color:var(--bad)">答：${esc(w.a||'沒作答')}</span>　<span style="color:var(--good)">正解：${esc(w.r)}</span></li>`).join('')}</ul>`:'<p class="small muted">全部答對！</p>'}</div>`).join('')}</div>`:'';
  return `${set}<div class="spread" style="margin:18px 0 8px"><h3>進行中</h3><button class="btn ghost sm" data-act="dzTClean">清掉舊房間</button></div>${liveH}
  <h3 style="margin:18px 0 8px">決鬥紀錄</h3>${rows?`<div class="tbl"><table><thead><tr><th>時間</th><th>科目</th><th>總分</th><th>勝方</th><th>答對率</th></tr></thead><tbody>${rows}</tbody></table></div><p class="small muted">點一列可以看每個人答錯的題目和各單元答對率。</p>`:'<p class="muted">還沒有決鬥紀錄。</p>'}${det}`}
const TA={
  dzTMode:e=>{tDraft().mode=e.dataset.v;X.render()},
  dzTSch:e=>{const d=tDraft(),s=e.dataset.v;if(d.schools[s]===false)delete d.schools[s];else d.schools[s]=false;X.render()},
  dzTReset:()=>{T.draft=null;X.render()},
  dzTSave:async()=>{const d=tDraft();if(d.mode==='sched'&&(!d.from||!d.to||d.from>d.to))return X.toast('請選好開始和結束日期');
    const c={mode:d.mode,from:d.from,to:d.to,schools:d.schools,at:Date.now()};try{await db().doc('cfg/duel').set(c);X.S.duelCfg=c;T.draft=null;X.toast('決鬥場設定已儲存');X.render()}catch(err){X.toast('存不進去：'+(err&&err.code||'請再試一次'))}},
  dzTOpen:e=>{T.open=T.open===e.dataset.id?null:e.dataset.id;X.render()},
  dzTClose:()=>{T.open=null;X.render()},
  dzTClean:async()=>{const now=Date.now();const old=(X.S.duels||[]).filter(R=>now-(R.hb||R.at||0)>6*3600e3||(R.status==='end'&&now-(R.at||0)>3600e3));let n=0;
    for(const R of old){try{await db().doc('duel/'+R.id).delete();n++}catch(e){}}
    try{const q=await db().collection('duelin').get();for(const d of q.docs){const x=d.data()||{};if(now-(x.hb||x.at||0)>6*3600e3){await db().doc('duelin/'+d.id).delete().catch(()=>{});n++}}}catch(e){}
    X.toast(n?'清掉 '+n+' 份舊資料':'沒有要清的舊房間')}
};
document.addEventListener('change',e=>{const k=e.target&&e.target.dataset&&e.target.dataset.dzt;if(!k)return;tDraft()[k]=e.target.value;X.render()});
window.addEventListener('online',()=>{if(inView())render()});window.addEventListener('offline',()=>{if(inView())render()});

/* ---------- 樣式（只套在決鬥場裡） ---------- */
const CSS=`
.dz{--p0:#E8643C;--p1:#2C79C9;--sea1:#9EDCF0;--sea2:#4FB3D9;--sand:#FFF7E3;--sandl:#F1E2B8;--land:#E8F6DC;--landl:#B6DC9C;--gold:#E2A21B;
 --c-start:#FFE9B8;--c-boss:#FCE0E8;--c-shop:#E2F5EA;--c-chest:#FFF1C9;--c-portal:#E7DEFF;--c-trap:#EFE6D8;--c-chance:#DDF1FF;--ice-bg:#DDF1FF;--ice:#1E6FA8;--fig:#FBF8EF}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .dz{--sea1:#14485C;--sea2:#0A2430;--sand:#2B2A22;--sandl:#4A4530;--land:#1C3320;--landl:#3D6A40;--gold:#F0C04A;
 --c-start:#3E3216;--c-boss:#3E1C24;--c-shop:#173A28;--c-chest:#3B3317;--c-portal:#2B2445;--c-trap:#352E24;--c-chance:#163247;--ice-bg:#163247;--ice:#8FD0FF}}
:root[data-theme="dark"] .dz{--sea1:#14485C;--sea2:#0A2430;--sand:#2B2A22;--sandl:#4A4530;--land:#1C3320;--landl:#3D6A40;--gold:#F0C04A;
 --c-start:#3E3216;--c-boss:#3E1C24;--c-shop:#173A28;--c-chest:#3B3317;--c-portal:#2B2445;--c-trap:#352E24;--c-chance:#163247;--ice-bg:#163247;--ice:#8FD0FF}
.dz,.dz-play{display:grid;gap:14px;min-width:0}
.dz-head{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.dz-head h1{font-size:28px}
.dz-panel{background:var(--surface);border-radius:var(--r);box-shadow:var(--shadow);padding:18px;display:grid;gap:12px;min-width:0}
.dz-note{padding:10px 14px;border-radius:12px;background:var(--warn-bg);color:var(--warn);font-weight:600;font-size:15px}
.dz-conn{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 14px;border-radius:12px;background:var(--bad-bg);color:var(--bad);font-weight:700;font-size:15px;animation:popin .3s}
.dz-lobby{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.dz-card{display:grid;gap:6px;justify-items:start;text-align:left;padding:22px;border-radius:24px;min-height:170px;color:#fff;box-shadow:0 10px 24px -12px rgba(0,0,0,.45);animation:rise .4s both;transition:transform .15s}
.dz-card .ic{font-size:50px;line-height:1}.dz-card b{font-size:24px}.dz-card span:last-child{opacity:.92;font-size:15px}
.dz-card.host{background:linear-gradient(150deg,#F49A3E,#E8643C)}.dz-card.join{background:linear-gradient(150deg,#4FB3D9,#2C79C9)}.dz-card.local{background:linear-gradient(150deg,#4CC27E,#1D9A57)}.dz-card.bot{background:linear-gradient(150deg,#9A7BE8,#5E43B8)}
.dz-card:active{transform:scale(.97)}
.dz-resume{display:flex;align-items:center;gap:12px;flex-wrap:wrap;text-align:left;padding:14px 18px;border-radius:18px;background:var(--good-bg);border:2px solid var(--good);color:var(--ink);font-size:17px}
.dz-resume span{font-size:28px}.dz-resume small{color:var(--muted);flex-basis:100%;padding-left:40px}
.dz-how{justify-self:center;min-height:48px;padding:0 22px;border-radius:999px;background:var(--surface);border:2px solid var(--line);font-size:17px;font-weight:800;color:var(--ink);box-shadow:var(--shadow)}
.dz-us{display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr))}.dz-us .dz-chip{display:grid;justify-items:start;align-content:center;gap:0;padding:6px 14px;text-align:left;min-width:0}.dz-us .dz-chip b{font-size:16px}.dz-us .dz-chip small{max-width:100%;font-size:13px;line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dzg{position:fixed;inset:0;z-index:9500;display:grid;place-items:center;padding:calc(14px + env(safe-area-inset-top,0px)) 14px calc(14px + env(safe-area-inset-bottom,0px));background:rgba(8,34,50,.62);touch-action:pan-y;user-select:none;-webkit-user-select:none}
.dzg-box{width:min(500px,100%);max-height:100%;overflow:auto;background:var(--surface);color:var(--ink);border-radius:28px;padding:16px 18px 18px;display:grid;gap:12px;text-align:center;box-shadow:0 30px 80px -20px rgba(0,30,50,.7);animation:popin .25s}
.dzg-hd{display:flex;align-items:center;gap:10px}.dzg-hd span{font-size:14px;font-weight:800;color:#fff;background:var(--p0);border-radius:99px;padding:3px 12px}.dzg-hd small{color:var(--muted);font-weight:700;font-variant-numeric:tabular-nums}.dzg-hd button{margin-left:auto;min-height:44px;padding:0 14px;border-radius:99px;font-size:15px;font-weight:700;color:var(--muted);background:none}
.dzg-art{position:relative;height:clamp(180px,32vh,250px);border-radius:22px;overflow:hidden;display:grid;place-items:center;padding:12px;color:#15302E;background:radial-gradient(120% 60% at 50% 118%,#FFE9B8 0 46%,#F1D48F 47% 50%,transparent 51%),linear-gradient(#C9F0FB,#6CC5E4 70%,#4FB3D9)}
.dzg h2{font-size:25px;line-height:1.25}.dzg p{font-size:17px;line-height:1.6;color:var(--ink);min-height:3.2em}
.dzg-dots{display:flex;justify-content:center;gap:7px}.dzg-dots i{width:8px;height:8px;border-radius:9px;background:var(--line);transition:width .2s}.dzg-dots i.on{width:24px;background:var(--p0)}
.dzg-ft{display:grid;grid-template-columns:auto 1fr;gap:10px}.dzg-b{min-height:54px;padding:0 18px;border-radius:18px;background:var(--sunk);border:2px solid var(--line);font-size:17px;font-weight:800;color:var(--ink)}.dzg-b[disabled]{visibility:hidden}.dzg-b.pri{background:linear-gradient(180deg,#F49A3E,#E8643C);border:0;color:#fff;font-size:19px;box-shadow:0 8px 18px -8px #E8643C}.dzg-b:active{transform:scale(.97)}
.gr{position:relative;display:flex;align-items:center;justify-content:center;gap:10px;width:100%}.dzg-art{align-content:center;row-gap:16px}
.gt{position:relative;flex:none;width:clamp(58px,17vw,76px);aspect-ratio:1;border-radius:16px;background:#E8F6DC;border:3px solid #B6DC9C;display:grid;place-content:center;justify-items:center;gap:2px;box-shadow:0 5px 0 rgba(20,80,110,.16)}
.gt i{font-style:normal;font-size:30px;line-height:1}.gt small{font-size:11px;font-weight:700;color:#4B6260;white-space:nowrap}
.gt.c-start{background:#FFE9B8;border-color:#E2A21B}.gt.c-chance{background:#DDF1FF;border-color:#2C79C9}.gt.c-chest{background:#FFF1C9;border-color:#C9A227}.gt.c-shop{background:#E2F5EA;border-color:#1D9A57}.gt.own{border-color:#E8643C;background:#FFE7DC}
.gk .dz-av{border-radius:18px;width:52px;height:52px;font-size:30px;background:var(--av,#D6E8FF)}.gk.g0 .dz-av{box-shadow:0 0 0 4px #fff,0 0 0 8px #E8643C}.gk.g1 .dz-av{box-shadow:0 0 0 4px #fff,0 0 0 8px #2C79C9}
.gb{display:inline-block;padding:4px 13px;border-radius:99px;background:#fff;font-size:17px;font-weight:900;box-shadow:0 4px 12px -4px rgba(0,50,80,.4);white-space:nowrap}.gb.ok{color:#1D8A4E}.gb.bad{color:#D2443F}.gb.ice{color:#1E6FA8}.gb.pay{color:#B06A00;font-size:15px}.gb.hot{background:#D2443F;color:#fff}
.ga{font-style:normal;font-size:24px;font-weight:900;color:#0F4E6E}
.g-die{font-size:44px;line-height:1;animation:gdie 2.8s ease-in-out infinite}
@keyframes gdie{0%,12%{transform:rotate(0)}38%,100%{transform:rotate(720deg)}}
.g-path{--w:calc(clamp(58px,17vw,76px) + 10px)}.g-path .gk{position:absolute;left:calc(50% - var(--w)*1.5 - 26px);bottom:-14px;transform:scale(.8);animation:ghop 2.8s ease-in-out infinite}
@keyframes ghop{0%,36%{transform:translate(0,0) scale(.8)}42%{transform:translate(calc(var(--w)*.5),-26px) scale(.8)}48%,52%{transform:translate(var(--w),0) scale(.8)}58%{transform:translate(calc(var(--w)*1.5),-26px) scale(.8)}64%,68%{transform:translate(calc(var(--w)*2),0) scale(.8)}74%{transform:translate(calc(var(--w)*2.5),-26px) scale(.8)}80%,100%{transform:translate(calc(var(--w)*3),0) scale(.8)}}
.g-up{gap:6px}.g-lv{display:grid;justify-items:center;gap:10px;animation:gpop 3s calc(var(--i)*.45s) both infinite}
@keyframes gpop{0%{transform:scale(.6);opacity:0}10%{transform:scale(1.12);opacity:1}16%,100%{transform:none;opacity:1}}
.g-get{gap:14px}.g-col{display:grid;gap:8px}.g-col .gt{width:66px}.g-card{display:grid;gap:12px;padding:12px 14px;border-radius:18px;background:#fff;border:3px solid #E8643C;box-shadow:0 8px 20px -8px rgba(0,50,80,.45);text-align:left}.g-card .row{display:flex;align-items:center;gap:8px;flex-wrap:nowrap}.g-card b{font-size:18px;max-width:6em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.g-its{display:flex;gap:8px}.g-its span{position:relative;width:46px;height:46px;display:grid;place-items:center;border-radius:13px;background:#F3F7F6;border:2px solid #D2E0DD;font-size:25px}.g-its .hit{border-color:#E2A21B;animation:ghit 1.6s infinite}.g-tap{position:absolute;left:18px;top:26px;font-style:normal;font-size:32px;animation:gtap 1.6s infinite}
@keyframes ghit{0%,45%,100%{box-shadow:0 0 0 0 rgba(226,162,27,.7)}60%{box-shadow:0 0 0 9px rgba(226,162,27,0);transform:scale(.93)}}@keyframes gtap{0%,100%{transform:translateY(12px)}50%{transform:none}}
.gv{display:grid;grid-template-columns:1fr minmax(64px,1fr) 1fr;align-items:center;width:100%}.gp{position:relative;display:grid;justify-items:center;gap:12px;min-height:132px;align-content:center}.gp>b:not(.gb){font-size:16px}.gp .gb{position:absolute;top:-2px}.gp .gk .dz-av{width:62px;height:62px;border-radius:20px;font-size:36px}.gm{display:grid;place-items:center}.gm i{font-style:normal;font-size:46px}
.g-sh{position:absolute;right:2px;top:44px;font-style:normal;font-size:50px;z-index:1;filter:drop-shadow(0 4px 6px rgba(0,50,80,.35));animation:gsh 2s infinite}@keyframes gsh{0%,38%,62%,100%{transform:scale(1)}48%{transform:scale(1.25)}}
.g-bounce{animation:gbn 2s infinite}@keyframes gbn{0%{transform:translateX(56px);opacity:0}15%{opacity:1}45%{transform:translateX(-26px)}70%{transform:translate(34px,-38px) rotate(24deg);opacity:1}85%,100%{transform:translate(52px,-54px) rotate(40deg);opacity:0}}
.g-fly{animation:gfl 2.4s infinite}@keyframes gfl{0%{transform:translateX(-52px) rotate(0);opacity:0}15%{opacity:1}42%{transform:translateX(56px) rotate(300deg);opacity:1}48%,100%{transform:translateX(60px) rotate(320deg);opacity:0}}
.g-ice{position:absolute;top:30px;width:86px;height:86px;border-radius:26px;background:linear-gradient(140deg,rgba(255,255,255,.85),rgba(140,205,250,.72));border:3px solid #fff;animation:gic 2.4s infinite}.gp:has(.g-ice) .gb{animation:gic 2.4s infinite}@keyframes gic{0%,40%{opacity:0}48%,92%{opacity:1}100%{opacity:0}}
.g-bird{animation:gbd 2.6s ease-in-out infinite}@keyframes gbd{0%{transform:translateX(-64px)}42%{transform:translate(62px,-8px)}46%{transform:translate(62px,-8px) scaleX(-1)}90%,100%{transform:translateX(-64px) scaleX(-1)}}
.g-late{animation:glt 2.6s infinite}@keyframes glt{0%,76%{opacity:0;transform:translateY(10px)}84%,97%{opacity:1;transform:none}100%{opacity:0}}
.g-swap{--w:calc(clamp(58px,17vw,76px) + 10px)}.g-swap .gk{position:absolute;bottom:-16px;transform:scale(.72)}.g-s0{left:calc(50% - var(--w)*1.5 - 26px);animation:gs0 3s ease-in-out infinite}.g-s1{left:calc(50% + var(--w)*.5 - 26px);animation:gs1 3s ease-in-out infinite}
@keyframes gs0{0%,30%{transform:scale(.72)}50%{transform:translate(var(--w),-54px) scale(.72)}66%,100%{transform:translate(calc(var(--w)*2),0) scale(.72)}}@keyframes gs1{0%,30%{transform:scale(.72)}50%{transform:translate(calc(var(--w)*-1),26px) scale(.72)}66%,100%{transform:translate(calc(var(--w)*-2),0) scale(.72)}}
.g-sw{position:absolute;top:-52px;left:50%;margin-left:-20px;font-style:normal;font-size:38px;line-height:1;animation:gdie 3s infinite}
.g-dbl{gap:16px}.g-num{width:70px;height:70px;border-radius:18px;display:grid;place-items:center;background:#fff;border:4px solid #E2A21B;font-size:40px;font-weight:900;box-shadow:0 7px 0 rgba(20,80,110,.18)}.g-num.big{width:92px;height:92px;font-size:56px;color:#E8643C;border-color:#E8643C;animation:gbg 1.8s infinite}.gx{font-size:32px;font-weight:900;color:#0F4E6E}@keyframes gbg{0%,100%{transform:scale(1)}50%{transform:scale(1.12) rotate(-4deg)}}
.g-end{display:grid;justify-items:center;gap:10px}.g-win{font-size:56px;line-height:1;animation:bob 2.4s ease-in-out infinite}.g-sum{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center}.g-end .hot{animation:pulse 1.4s infinite}
.dz-set{gap:18px}.dz-set h3{font-size:17px;margin-bottom:8px}
.dz-chips{display:flex;flex-wrap:wrap;gap:8px}
.dz-chip{display:inline-flex;align-items:center;gap:6px;min-height:46px;padding:0 16px;border-radius:14px;background:var(--sunk);border:2px solid var(--line);font-weight:600;font-size:16px}
.dz-chip small{font-size:12px;color:var(--muted);font-weight:600}
.dz-chip.on{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}.dz-chip.on small{color:inherit;opacity:.85}
.btn.dz-go{min-height:56px;font-size:19px;padding:0 28px;justify-self:start;background:linear-gradient(180deg,#F49A3E,#E8643C);color:#fff;box-shadow:0 6px 16px -8px #E8643C}
.dz-joinbox{justify-items:center;text-align:center}
.dz-jcode{display:flex;gap:10px}.dz-jcode i{width:58px;height:68px;border-radius:14px;border:2.5px solid var(--accent);display:grid;place-items:center;font-style:normal;font-size:34px;font-weight:800;background:var(--sunk)}
.dz-wait{justify-items:center;text-align:center;padding:24px}
.dz-eyebrow{font-size:14px;color:var(--muted);font-weight:600}
.dz-bigcode{font-size:80px;font-weight:900;letter-spacing:.22em;color:var(--p0);line-height:1;padding-left:.22em;font-variant-numeric:tabular-nums}
.dz-vs{display:flex;align-items:center;gap:16px;flex-wrap:wrap;justify-content:center}
.dz-vsx{font-weight:900;font-size:30px;color:var(--p0)}
.dz-av{position:relative;flex:none;width:64px;height:64px;border-radius:20px;background:var(--av,var(--sunk));display:grid;place-items:center;font-size:36px;overflow:hidden}
.dz-av.sm{width:42px;height:42px;border-radius:13px;font-size:24px}.dz-av.tk{width:clamp(18px,3.6vw,32px);height:clamp(18px,3.6vw,32px);border-radius:9px;font-size:16px;box-shadow:0 0 0 2px #fff}
.dz-av.q{background:var(--sunk)}
.dz-av .jsy{width:88%;height:88%}.dz-av .qv{width:92%;height:92%;display:block}.dz-av img.arav{width:100%;height:100%;object-fit:cover;display:block}
.dz-pc{display:grid;justify-items:center;gap:4px;min-width:150px;padding:16px;border-radius:20px;background:var(--sunk);border:2.5px solid var(--line)}
.dz-pc.p0{border-color:var(--p0)}.dz-pc.p1{border-color:var(--p1)}.dz-pc.empty{opacity:.65;border-style:dashed}
.dz-pc.win{transform:scale(1.05);box-shadow:0 0 0 3px var(--gold),0 10px 30px -10px var(--gold)}
.dz-pc small{color:var(--muted)}.dz-tot{font-size:42px;font-weight:900;color:var(--gold);line-height:1.1}
.dz-top{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:stretch}
.dz-top>div[data-p]{display:grid;min-width:0}.dz-top>div[data-p]>.dz-pcard{height:100%;align-content:start}
.dz-pcard{padding:10px 12px;border-radius:18px;background:var(--surface);border:2.5px solid var(--line);display:grid;gap:6px;min-width:0;box-shadow:var(--shadow)}
.dz-pcard.p0{border-color:color-mix(in srgb,var(--p0) 55%,transparent)}.dz-pcard.p1{border-color:color-mix(in srgb,var(--p1) 55%,transparent)}
.dz-pcard.p0.on{border-color:var(--p0);box-shadow:0 0 0 3px color-mix(in srgb,var(--p0) 25%,transparent)}.dz-pcard.p1.on{border-color:var(--p1);box-shadow:0 0 0 3px color-mix(in srgb,var(--p1) 25%,transparent)}
.dz-l .dz-pcard{opacity:.7}.dz-l .dz-pcard.on{opacity:1}
.dz-pcard b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dz-pcard b em{font-style:normal;font-size:12px;margin-left:6px;padding:1px 8px;border-radius:99px;color:#fff;vertical-align:2px}
.dz-pcard.p0 b em{background:var(--p0)}.dz-pcard.p1 b em{background:var(--p1)}
.dz-sc{font-weight:900;font-size:26px;line-height:1.1;color:var(--ink)}.dz-sc small{font-size:13px;color:var(--muted)}
.dz-sts{display:flex;gap:4px;flex-wrap:wrap}.dz-st{font-size:12px;padding:2px 8px;border-radius:99px;background:var(--sunk)}
.dz-st.boss{background:var(--bad-bg);color:var(--bad)}.dz-st.ice{background:var(--ice-bg);color:var(--ice)}
.dz-itms{display:flex;gap:6px;flex-wrap:wrap}
.dz-itm{display:inline-grid;justify-items:center;min-width:46px;padding:4px 6px;border-radius:12px;background:var(--sunk);border:1.5px solid var(--line);font-size:22px;line-height:1.1;color:var(--ink)}
.dz-itm small{font-size:10px;color:var(--muted)}button.dz-itm{border-color:var(--gold);box-shadow:0 0 10px -3px var(--gold)}button.dz-itm:active{transform:scale(.92)}
.dz-mid{display:grid;justify-items:center;align-content:center;gap:4px;min-width:100px;text-align:center}
.dz-timer{font-weight:900;font-size:32px;font-variant-numeric:tabular-nums}.dz-timer.hot{color:var(--bad);animation:pulse 1s infinite}
.dz-evb{display:inline-block;font-size:13px;padding:3px 10px;border-radius:99px;background:var(--ice-bg);color:var(--ice);font-weight:700}.dz-evb.hot{background:var(--bad-bg);color:var(--bad)}
.dz-grid{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:14px;align-items:start}
.dz-boardw{width:100%;max-width:560px;justify-self:center}
.dz-board{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));grid-template-rows:repeat(7,minmax(0,1fr));gap:4px;aspect-ratio:1;width:100%;padding:7px;border-radius:22px;background:radial-gradient(circle at 50% 45%,var(--sea1),var(--sea2));box-shadow:inset 0 0 30px rgba(0,40,70,.25),var(--shadow)}
.dz-cell{position:relative;min-width:0;min-height:0;border-radius:10px;background:var(--sand);border:2px solid var(--sandl);display:grid;place-items:center;align-content:center;text-align:center;padding:2px;overflow:hidden}
.dz-cell .ci{font-size:clamp(14px,2.6vw,22px);line-height:1}.dz-cell .cn{font-size:clamp(8px,1.15vw,11px);color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.dz-cell.c-land{background:var(--land);border-color:var(--landl)}.dz-cell.c-start{background:var(--c-start);border-color:#E2A21B}.dz-cell.c-boss{background:var(--c-boss);border-color:#D2443F}.dz-cell.c-shop{background:var(--c-shop);border-color:#1D9A57}.dz-cell.c-chest{background:var(--c-chest);border-color:#C9A227}.dz-cell.c-portal{background:var(--c-portal);border-color:#7656BE}.dz-cell.c-trap{background:var(--c-trap);border-color:#A58A5E}.dz-cell.c-chance{background:var(--c-chance);border-color:#2C79C9}
.dz-cell.own.o0{box-shadow:inset 0 0 0 3px var(--p0);background:color-mix(in srgb,var(--p0) 18%,var(--land))}.dz-cell.own.o1{box-shadow:inset 0 0 0 3px var(--p1);background:color-mix(in srgb,var(--p1) 18%,var(--land))}
.dz-cell .lv{position:absolute;right:1px;top:0;font-size:clamp(9px,1.4vw,14px)}
.dz-tok{position:absolute;bottom:2px;line-height:1;animation:popin .2s}.dz-tok.t0{left:2px}.dz-tok.t1{right:2px}
.dz-tok.t0 .dz-av{box-shadow:0 0 0 2px var(--p0)}.dz-tok.t1 .dz-av{box-shadow:0 0 0 2px var(--p1)}
.dz-center{grid-row:2/7;grid-column:2/7;display:grid;align-content:center;justify-items:center;gap:8px;padding:10px;text-align:center;color:#fff}
.dz-ct{font-weight:900;font-size:clamp(18px,3vw,28px);text-shadow:0 2px 8px rgba(0,40,70,.5)}
.dz-cl{font-size:clamp(11px,1.5vw,14px);display:grid;gap:4px;max-width:100%;text-shadow:0 1px 4px rgba(0,40,70,.6)}
.dz-side,.dz-stack{display:grid;gap:12px;min-width:0}
.dz-q{padding:16px;border-radius:20px;background:var(--surface);box-shadow:var(--shadow);display:grid;gap:12px;min-width:0;border:2px solid transparent}
.dz-q.center{justify-items:center;text-align:center;padding:30px}.dz-q.frozen{border-color:#5CB8F0}
.dz-cd{font-size:60px;font-weight:900;color:var(--p0)}
.dz-qt{font-size:20px;font-weight:600;display:grid;gap:10px}.dz-qtext{white-space:pre-line}
.dz-fig{border-radius:12px;overflow:hidden;background:var(--fig);max-width:420px}.dz-fig svg{display:block;width:100%;height:auto}
.dz-qtime{font-weight:700;font-variant-numeric:tabular-nums}.dz-qtime.hot{color:var(--bad)}
.dz-opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
.dz-opt{min-height:56px;padding:8px 14px;border-radius:14px;background:var(--sunk);border:2px solid var(--line);font-size:18px;text-align:left}
.dz-opt.big{font-size:26px;text-align:center}.dz-opt:active{border-color:var(--accent);transform:scale(.98)}
.dz-mchips{display:flex;flex-wrap:wrap;gap:8px}
.dz-mchip{min-width:64px;min-height:52px;padding:4px 14px;border-radius:12px;border:2px solid var(--line);background:var(--sunk);font-size:19px;font-weight:700}.dz-mchip.on{border-color:var(--accent);box-shadow:inset 0 0 0 2px var(--accent);background:color-mix(in srgb,var(--accent) 12%,var(--sunk))}
.dz-numw{display:grid;gap:10px;justify-items:start}.dz-numw>.btn{min-width:204px;min-height:50px;font-size:19px}
.dz-nbox{min-width:110px;min-height:52px;padding:4px 14px;border-radius:12px;border:2.5px solid var(--line);background:var(--sunk);font-size:26px;font-weight:700;display:grid;place-items:center}.dz-nbox.on{border-color:var(--accent)}.dz-nbox.wide{min-width:180px}.dz-nbox.dz-w{min-width:84px;min-height:66px;font-size:22px}
.dz-frac{display:grid;justify-items:center;gap:4px}.dz-frac i{display:block;width:130px;height:3px;background:var(--ink)}
.dz-keypad{display:grid;grid-template-columns:repeat(3,64px);gap:6px}.dz-keypad button{height:50px;border-radius:12px;background:var(--sunk);border:1.5px solid var(--line);font-size:22px;font-weight:700}
.dz-ice{padding:18px;border-radius:14px;background:var(--ice-bg);color:var(--ice);font-weight:700;text-align:center;font-size:18px}.dz-ice.fog{background:var(--sunk);color:var(--muted)}
.dz-fb{padding:12px 14px;border-radius:14px;display:grid;gap:4px}.dz-fb.ok{background:var(--good-bg)}.dz-fb.ok>b{color:var(--good);font-size:20px}.dz-fb.no{background:var(--bad-bg)}.dz-fb.no>b{color:var(--bad);font-size:20px}
.dz-rres{padding:10px 12px;border-radius:12px;background:var(--sunk);border-left:5px solid var(--line);font-size:15px}.dz-rres.ok{border-left-color:var(--good)}.dz-rres.no{border-left-color:var(--bad)}
.dz-turn{display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:14px;font-weight:800;font-size:19px;background:var(--surface);border:2.5px solid var(--line)}
.dz-turn.p0{border-color:var(--p0);color:var(--p0)}.dz-turn.p1{border-color:var(--p1);color:var(--p1)}
.btn.dz-next{min-height:56px;font-size:19px}
.dz-shop{padding:14px;border-radius:18px;background:var(--good-bg);border:2px solid color-mix(in srgb,var(--good) 40%,transparent)}
.dz-shopg{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:8px;margin-top:10px}
.dz-si{display:grid;justify-items:center;gap:2px;padding:10px 6px;border-radius:14px;background:var(--surface);border:1.5px solid var(--line);text-align:center}
.dz-si span{font-size:28px}.dz-si b{font-size:15px}.dz-si small{font-size:11px;color:var(--muted);line-height:1.3}.dz-si em{font-style:normal;font-weight:800;color:var(--warn);font-size:13px}.dz-si[disabled]{opacity:.4}
.dz-foot{display:flex;justify-content:center}
.dz-flash{position:fixed;left:50%;top:38%;transform:translate(-50%,-50%);z-index:70;display:grid;justify-items:center;gap:6px;padding:22px 30px;border-radius:24px;background:rgba(10,50,70,.92);color:#fff;box-shadow:0 20px 60px -10px rgba(0,60,90,.6);text-align:center;max-width:min(560px,90vw);animation:popin .35s cubic-bezier(.2,1.6,.4,1);pointer-events:none}
.dz-flash span{font-size:60px}.dz-flash b{font-size:21px}
.dz-res{justify-items:center;text-align:center;padding:26px}.dz-crown{font-size:66px;animation:bob 2.4s ease-in-out infinite}.dz-res h1{font-size:36px}.dz-res .dz-go{justify-self:center;min-width:220px}
.dz-wl{margin:0;padding-left:20px;display:grid;gap:12px;font-size:15px}.dz-wl .bad{color:var(--bad)}.dz-wl .good{color:var(--good)}
.dz-wr{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px}
.dz-tlive{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
.dz-tcard{display:grid;gap:8px}.dz-tcard.lost{outline:2px solid var(--bad)}
.dz-trow{display:flex;gap:10px;align-items:flex-start}.dz-tq{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dz-tset input[type=date]{min-height:42px}
.dz-ban{display:flex;align-items:center;gap:14px;width:100%;text-align:left;margin:0 0 16px;padding:14px 18px;border-radius:22px;border:0;color:#fff;background:linear-gradient(120deg,#F49A3E,#E8643C 55%,#2C79C9);box-shadow:0 10px 24px -12px rgba(232,100,60,.8);animation:rise .4s both}
.dz-ban .ic{font-size:40px;line-height:1}.dz-ban .tx{flex:1;display:grid;gap:2px;min-width:0}.dz-ban b{font-size:20px}.dz-ban small{opacity:.92;font-size:14px}.dz-ban em{font-style:normal;font-weight:900;padding:8px 14px;border-radius:99px;background:rgba(255,255,255,.22)}
.dz-ban:active{transform:scale(.98)}
.wh-duel{flex:none;display:flex;align-items:center;gap:6px;height:52px;padding:0 16px 0 12px;border-radius:999px;border:1.5px solid #fff;background:linear-gradient(120deg,#F49A3E,#E8643C);color:#fff;font-size:22px;box-shadow:var(--sh);animation:pulse 2.4s ease-in-out infinite}
.wh-duel b{font-size:16px;font-weight:900}
body.induel #chatw,body.induel #tlock,body.induel #fsbtn{display:none!important}
/* 手機、直放平板：題目放在棋盤上面，不用往下滑才能作答 */
@media (max-width:860px){.dz-grid{grid-template-columns:1fr}.dz-side{order:-1}.dz-boardw{max-width:430px}}
@media (max-width:560px){.dz-lobby{grid-template-columns:1fr;gap:12px}.dz-card{grid-template-columns:auto 1fr;column-gap:16px;row-gap:2px;align-content:center;min-height:104px;padding:14px 18px}.dz-card .ic{grid-row:1/3;align-self:center;font-size:46px}.dz-card b{font-size:22px;align-self:end}.dz-card span:last-child{align-self:start}
.dz-set{gap:14px}.dz-us{grid-template-columns:1fr 1fr;gap:8px}.dz-us .dz-chip{padding:5px 11px}.dz-set>.dz-go{position:sticky;bottom:calc(10px + env(safe-area-inset-bottom,0px));justify-self:stretch;z-index:2}
.dz-play{gap:10px}.dz-pcard{padding:7px 9px;gap:4px}.dz-pcard .dz-av.sm{width:34px;height:34px;font-size:20px}.dz-pcard b em{font-size:11px;padding:0 6px;margin-left:4px}.dz-noit{display:none}.dz-sts:empty,.dz-itms:not(:has(.dz-itm)){display:none}.dz-turn{padding:6px 10px;font-size:17px}.dz-turn .dz-av.sm{width:30px;height:30px;font-size:18px}.dz-q{padding:12px}.dz-boardw{max-width:310px}.dz-cell .cn{display:none}.dz-cell .ci{font-size:20px}
.dz-top{grid-template-columns:1fr 1fr;gap:8px}.dz-mid{grid-column:1/-1;grid-row:1;grid-auto-flow:column;justify-content:center;gap:10px}.dz-timer{font-size:26px}.dz-sc{font-size:22px}.dz-bigcode{font-size:58px}.dz-numw{justify-items:stretch}.dz-keypad{grid-template-columns:repeat(3,1fr)}.dz-numw>.btn{min-width:0;width:100%}.dz-nbox.wide{flex:1}
.dz-res{padding:20px 12px}.dz-res .dz-crown{font-size:52px}.dz-res h1{font-size:29px}.dz-res .dz-vs{display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%;align-items:stretch}.dz-res .dz-vsx{display:none}.dz-res .dz-pc{min-width:0;padding:14px 6px;align-content:start}.dz-res .dz-pc.win{transform:none}}
@media (prefers-reduced-motion: reduce){.dz *{animation:none!important;transition:none!important}.g-bounce{opacity:1!important}}
`;
function injectCSS(){if(document.getElementById('dz-css'))return;const s=document.createElement('style');s.id='dz-css';s.textContent=CSS;document.head.appendChild(s)}

function banner(sid){const c=dcfg();return `<button class="dz-ban" data-act="duelOpen" data-id="${esc(sid)}"><span class="ic">⚔️</span><span class="tx"><b>雙人決鬥場開放中！</b><small>找同學一起比，複習學過的單元${c.mode==='sched'&&c.to?'・開到 '+fmtD(c.to):''}</small></span><em>進入 ▶</em></button>`}
window.IDUEL={init(api){X=api;injectCSS();if(window.DUEL3)DUEL3.init({X,C,CELLS,ITEMS,EVENTS,LANDV,MINS,hnow,myIdx,itemFor,pubFor,qkey,newQ,avH,connBanner,dcfg,schoolOK,openNow,statusLine,subjChoices,openUnits,cntOf})},banner,enter,render:()=>render(),visible,openNow,statusLine,A:Object.assign({},DA,TA),teacherView:tView,
  /* 離開決鬥場畫面（例如被切到別頁）時收掉計時器和監聽 */
  leaveView(){guideClose(false);if(C.tick||C.unsub.length){if(C.role==='h'&&C.R&&C.R.status==='wait'){C.R.status='end';push()}cleanup();C.phase='lobby';C.R=null}document.body.classList.remove('induel');document.documentElement.classList.remove('d3')},
  _C:C,_it:i=>itemFor(i),_X:()=>X};
})();
