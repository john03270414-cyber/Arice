/* 學習島 2D 新地圖：等級解鎖、我的小島、老師後台（M2.home）
   資料：
   - 學生自己的紀錄 stu/{sid}.sh＝{e 總共得到, s 總共花掉, t:{k 日期,n 當天得到}, b 當天 20 題獎勵日期, g 開島禮物,
     inv 背包{'d:tree':2,'p:cat':1,'f:gold':1}, pl 擺放[[裝飾,x,y]], pet 跟班, fr 名牌框, roof 顏色, l 上次看到的等級（升等通知用）}
   - 公開給同學看的 home/{sid}＝{v,lv,pl,pet,fr,roof,at}（只有小島外觀，沒有貝殼數和作答紀錄）
   - 老師設定 cfg/map＝{mode:'off'|'sched'|'open', from:'YYYY-MM-DD', cap 每天貝殼上限, foot 顯示同學足跡}
   老師 12/21：不用貝殼了（sh 裡舊的 e/s 貝殼數留著不用）。
   老師 12/22：裝飾、跟班、名牌框改成升等解鎖（tiles.js 的 UNLOCK），已經拿到的東西不會被收走；屋頂和衣服顏色一律免費。 */
(function(){
'use strict';
const M2=window.M2=window.M2||{};
const T=M2.T,TS=T.T;
let api=null;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const MAX_PL=40,MAX_EACH=10;
const TRIAL={};

/* ---------- 貝殼帳本 ---------- */
function blank(){return {e:0,s:0,t:{k:'',n:0},b:'',g:0,inv:{},pl:[],pet:'',fr:'',roof:-1,l:0}}
function norm(s){const o=blank();if(!s||typeof s!=='object')return o;
  o.e=Math.max(0,+s.e||0);o.s=Math.max(0,+s.s||0);o.t=s.t&&typeof s.t==='object'?{k:String(s.t.k||''),n:+s.t.n||0}:o.t;o.b=String(s.b||'');o.g=s.g?1:0;o.l=Math.max(0,Math.min(10,s.l|0));
  o.inv={};if(s.inv&&typeof s.inv==='object')for(const k in s.inv){const n=Math.min(MAX_EACH,Math.max(0,s.inv[k]|0));if(n&&validItem(k))o.inv[k]=n}
  o.pet=T.PETS[s.pet]&&o.inv['p:'+s.pet]?s.pet:'';o.fr=T.FRAMES[s.fr]&&o.inv['f:'+s.fr]?s.fr:'';
  o.roof=Number.isInteger(s.roof)&&s.roof>=0&&s.roof<T.ROOFS.length?s.roof:-1;
  o.pl=cleanPl(s.pl,o.inv);return o}
function validItem(k){const [t,n]=String(k).split(':');return t==='d'?!!T.DECO[n]:t==='p'?!!T.PETS[n]:t==='f'?!!T.FRAMES[n]:false}
const HL=T.homeLayout();
function cleanPl(pl,inv){const out=[],used={},occ={};if(!Array.isArray(pl))return out;
  for(const it of pl){if(!Array.isArray(it))continue;const[k,x,y]=it;if(!T.DECO[k]||!Number.isInteger(x)||!Number.isInteger(y)||!T.homeCellOK(HL,x,y)||occ[x+','+y])continue;
    if(inv&&(used[k]||0)>=(inv['d:'+k]||0))continue;used[k]=(used[k]||0)+1;occ[x+','+y]=1;out.push([k,x,y]);if(out.length>=MAX_PL)break}
  return out}
const hashS=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h};
/* 讀：不寫進 S.stu（還沒讀到雲端紀錄前不要先放一份空的） */
function mine(sid){if(api.isTrialSid(sid))return TRIAL[sid]||(TRIAL[sid]=Object.assign(blank(),{e:200,g:1,roof:1}));
  const d=api.S.stu[sid];const o=norm(d&&d.sh);if(o.roof<0)o.roof=hashS(sid)%T.ROOFS.length;return o}
/* 改：一定要讀到自己的紀錄後才改 */
function edit(sid,fn){if(api.isTrialSid(sid)){const o=mine(sid);fn(o);return true}
  if(api.S.db&&!api.S.stuReady){api.toast('還在讀取你的紀錄，等一下再試');return false}
  const d=api.S.stu[sid]=api.S.stu[sid]||api.stuDoc(sid),o=mine(sid);fn(o);d.sh=o;persist(sid);return true}
function bal(sid){const o=mine(sid);return Math.max(0,o.e-o.s)}
/* 老師試玩固定 Lv5：看得到已解鎖和還沒解鎖的樣子 */
function level(sid){return api.isTrialSid(sid)?5:T.level(api.masteredCount(sid))}
const locked=(sid,key)=>T.unlockLv(key)>level(sid);
function needTxt(sid,lv){const n=T.LV[lv-1]-api.masteredCount(sid);return api.isTrialSid(sid)||n<=0?`Lv${lv} 解鎖`:`再學會 ${n} 題，升到 Lv${lv} 就能拿`}
let pT={};
function persist(sid){if(api.isTrialSid(sid))return;clearTimeout(pT[sid]);pT[sid]=setTimeout(()=>{const o=mine(sid);
  api.saveStu(sid,1);api.save('home/'+sid,{v:1,lv:level(sid),pl:o.pl,pet:o.pet,fr:o.fr,roof:o.roof,at:Date.now()})},900)}

/* ---------- 視窗 ---------- */
let H=null;
function modal(html,cls){document.querySelectorAll('.m2-modal').forEach(m=>m.remove());const m=document.createElement('div');m.className='m2-modal '+(cls||'');m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');
  m.innerHTML=`<div class="m2-scrim" data-act="m2Close"></div><div class="m2-box">${html}</div>`;document.body.appendChild(m);
  const b=m.querySelector('.m2-x');if(b)try{b.focus({preventScroll:true})}catch(e){}return m}
function close(){if(H&&H.raf)cancelAnimationFrame(H.raf);H=null;document.querySelectorAll('.m2-modal').forEach(m=>m.remove())}
const isOpen=()=>!!document.querySelector('.m2-modal');
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&isOpen()){e.preventDefault();close()}});

/* ---------- 同學的小島（公開那份） ---------- */
const PEEK={};
function peek(id){if(api.isTrialSid(id))return Promise.resolve(pub(id));const c=PEEK[id];if(c&&Date.now()-c.at<120e3)return Promise.resolve(c.d);
  if(!api.S.db)return Promise.resolve(null);
  return api.S.db.doc('home/'+id).get().then(s=>{const d=s.exists?s.data():null;const o=d?{lv:Math.min(10,Math.max(1,d.lv|0)),pl:cleanPl(d.pl,null),pet:T.PETS[d.pet]?d.pet:'',fr:T.FRAMES[d.fr]?d.fr:'',roof:Number.isInteger(d.roof)&&d.roof>=0&&d.roof<T.ROOFS.length?d.roof:hashS(id)%T.ROOFS.length}:null;
    PEEK[id]={at:Date.now(),d:o};return o}).catch(()=>null)}
function pub(sid){const o=mine(sid);return {lv:level(sid),pl:o.pl,pet:o.pet,fr:o.fr,roof:o.roof}}

/* ---------- 小島畫面 ---------- */
const TABS=[['bag','背包'],['shop','裝飾'],['pet','跟班'],['fr','名牌'],['col','顏色']];
/* 商品小圖：直接用島上的像素畫（不用 emoji），畫一次存起來 */
const ICO={};
function ico(key){if(ICO[key])return ICO[key];const [t,k]=key.split(':'),cv=mk(32,36),c=cv.getContext('2d');c.imageSmoothingEnabled=false;
  if(t==='d'){c.translate(8,18);T.drawDeco(c,k,0,0,null)}else if(t==='p')T.drawPet(c,k,16,30,0,1);
  /* 裁掉透明邊，小東西（小花、蘑菇）才不會小到看不見 */
  const d=c.getImageData(0,0,32,36).data;let x0=32,y0=36,x1=-1,y1=-1;for(let y=0;y<36;y++)for(let x=0;x<32;x++)if(d[(y*32+x)*4+3]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  let out=cv;if(x1>=0){const w=x1-x0+3,h=y1-y0+3,s=Math.max(w,h);out=mk(s,s);out.getContext('2d').drawImage(cv,x0-1,y0-1,w,h,Math.floor((s-w)/2),s-h,w,h)}
  return ICO[key]=`<img class="m2-px" src="${out.toDataURL()}" alt="">`}
function open(sid){close();H={sid,mode:'mine',tab:'bag',sel:null,pv:null,t0:performance.now()};drawModal();anim()}
function visit(id){close();const esc=api.esc,st=api.stuById(id)||{name:''};
  H={sid:id,mode:'visit',data:null};
  modal(`<div class="m2-head"><h3>⛵ ${esc(st.name)} 的小島</h3><button type="button" class="m2-x" data-act="m2Close" aria-label="關閉">✕</button></div>
   <div class="m2-stage"><canvas id="m2HomeCv" width="768" height="576" aria-label="${esc(st.name)} 的小島"></canvas><div class="m2-load" id="m2Load">讀取中…</div></div>
   <div class="m2-tip" id="m2Info"></div><div class="m2-acts"><button type="button" class="m2-btn" data-act="m2Close">回地圖</button></div>`,'m2-home');
  peek(id).then(d=>{if(!H||H.sid!==id)return;const ld=document.getElementById('m2Load');
    if(!d){if(ld)ld.textContent=`${st.name} 還沒有布置小島`;H.data={lv:1,pl:[],pet:'',fr:'',roof:hashS(id)%T.ROOFS.length}}else if(ld)ld.remove();
    H.data=H.data||d;const inf=document.getElementById('m2Info');if(inf)inf.textContent=`Lv${H.data.lv}・裝飾 ${H.data.pl.length} 樣${H.data.pet?'・跟班：'+T.PETS[H.data.pet].n:''}`;anim()})}
function drawModal(){if(!H||H.mode!=='mine')return;const sid=H.sid,esc=api.esc,o=mine(sid),b=Math.max(0,o.e-o.s);
  const had=document.querySelector('.m2-modal.m2-home');
  const head=`<div class="m2-head"><h3>🏝️ 我的小島</h3><span class="m2-bal">⭐ Lv${level(sid)}</span><button type="button" class="m2-x" data-act="m2Close" aria-label="關閉">✕</button></div>`;
  const tabs=`<div class="m2-tabs" role="tablist">${TABS.map(([k,n])=>`<button type="button" role="tab" aria-selected="${H.tab===k}" class="${H.tab===k?'on':''}" data-act="m2Tab" data-v="${k}">${n}</button>`).join('')}</div>`;
  const html=`${head}<div class="m2-stage"><canvas id="m2HomeCv" width="768" height="576" aria-label="我的小島，點草地放裝飾"></canvas></div>
    <div class="m2-tip" id="m2Tip">${tipHTML()}</div>${tabs}<div class="m2-grid" id="m2Grid">${grid()}</div>
    <p class="m2-foot">${footTxt(sid)}</p>`;
  if(had){had.querySelector('.m2-box').innerHTML=html}else modal(html,'m2-home m2-mine');
  const cv=document.getElementById('m2HomeCv');if(cv)cv.onpointerdown=onHomeDown}
function cap(){const c=(api.S.mapCfg||{}).cap;return c==null||c===''||isNaN(+c)?30:Math.max(0,+c)}
function footTxt(sid){if(api.isTrialSid(sid))return '老師試玩固定是 Lv5。學生的等級看「已學會」幾題，升等會解鎖新的東西。';
  const nx=T.nextLv(api.masteredCount(sid));if(!nx)return '🎉 你已經是最高的 Lv10，全部的東西都解鎖了！';const lv=level(sid)+1;
  return `再學會 <b>${nx.need}</b> 題就升到 Lv${lv}，解鎖：${T.UNLOCK[lv].map(k=>api.esc(priceOf(k).n)).join('、')}。`}
/* 升等通知：進新地圖時比對上次看到的等級，升了就說解鎖了什麼（第一次進來只記下來，不跳） */
function checkLv(sid){if(api.isTrialSid(sid)||(api.S.db&&!api.S.stuReady)||isOpen()||document.querySelector('.modal'))return;const lv=level(sid),o=mine(sid);if(o.l===lv)return;
  if(!edit(sid,z=>{z.l=lv})||!o.l||lv<o.l)return;const got=[];for(let i=o.l+1;i<=lv;i++)got.push(...T.UNLOCK[i]);
  modal(`<div class="m2-head"><h3>🎉 升到 Lv${lv} 了！</h3><button type="button" class="m2-x" data-act="m2Close" aria-label="關閉">✕</button></div>
   <div class="m2-body"><p class="m2-lvp">你已經學會 ${api.masteredCount(sid)} 題，小島多了這些東西可以拿：</p><div class="m2-got">${got.map(k=>`<div>${k[0]==='f'?`<i class="m2-frs fr-${k.slice(2)}">名</i>`:ico(k)}<b>${api.esc(priceOf(k).n)}</b></div>`).join('')}</div></div>
   <div class="m2-acts"><button type="button" class="m2-btn" data-act="m2Close">等一下再說</button><button type="button" class="m2-btn pri" data-act="m2Home">🏝️ 去布置小島</button></div>`,'m2-lv');
  api.SFX&&api.SFX.win&&api.SFX.win()}
function placed(o,k){return o.pl.filter(p=>p[0]===k).length}
function tipHTML(){if(!H.pv)return api.esc(tipText());const it=priceOf(H.pv);
  return `<div class="m2-buy">${H.pv[0]==='f'?`<i class="m2-frs fr-${H.pv.slice(2)}">名</i>`:ico(H.pv)}<span><b>${api.esc(it.n)}</b><small>${H.pv[0]==='d'?'小島上閃閃的就是它':H.pv[0]==='p'?'牠會在小島上跟著你':'會套在你的名字外面'}</small></span><button type="button" class="m2-btn" data-act="m2PvX">不要</button><button type="button" class="m2-btn pri" data-act="m2BuyGo">${H.pv[0]==='d'?'擺上去':H.pv[0]==='p'?'帶牠回家':'換上'}</button></div>`}
function tipText(){const o=mine(H.sid);if(H.sel){const n=(o.inv['d:'+H.sel]||0)-placed(o,H.sel);return `✋ 點草地或沙灘，把「${T.DECO[H.sel].n}」放上去（還有 ${n} 個）・再點一次「${T.DECO[H.sel].n}」就不放了`}
  if(H.tab==='bag')return o.pl.length?'👆 點背包裡的東西再點小島擺上去・點已經擺好的東西可以收回背包':'👆 先到「裝飾」挑東西，會直接擺到小島上';
  if(H.tab==='shop')return '👆 點一個，先看看擺在小島上的樣子，喜歡就擺上去';if(H.tab==='pet')return '👆 點一隻先看看，帶牠回家後會在地圖上跟著你走，同學也看得到';
  if(H.tab==='fr')return '🏷️ 名牌框會套在你頭上的名字';return '🎨 屋頂和衣服的顏色，免費換'}
const byLv=(t,o)=>Object.keys(o).sort((a,b)=>T.unlockLv(t+':'+a)-T.unlockLv(t+':'+b));
function grid(){const o=mine(H.sid),esc=api.esc,b=Math.max(0,o.e-o.s);
  if(H.tab==='bag'){const ks=Object.keys(T.DECO).filter(k=>o.inv['d:'+k]);if(!ks.length)return '<p class="m2-empty">背包空空的，去「裝飾」挑一個吧</p>';
    return ks.map(k=>{const left=o.inv['d:'+k]-placed(o,k),d=T.DECO[k];return `<button type="button" class="m2-it ${H.sel===k?'sel':''}" data-act="m2Sel" data-v="${k}" ${left<=0&&H.sel!==k?'aria-disabled="true"':''}><span class="ic">${ico('d:'+k)}</span><b>${esc(d.n)}</b><small>${left>0?'可以擺 '+left:'都擺上去了'}</small></button>`}).join('')}
  if(H.tab==='shop')return byLv('d',T.DECO).map(k=>{const d=T.DECO[k],own=o.inv['d:'+k]||0,full=own>=MAX_EACH,lk=!own&&locked(H.sid,'d:'+k);return `<button type="button" class="m2-it ${H.pv==='d:'+k?'sel':''} ${full?'poor':''} ${lk?'lock':''}" data-act="m2Buy" data-v="d:${k}"><span class="ic">${ico('d:'+k)}</span><b>${esc(d.n)}</b><small>${lk?'🔒 Lv'+T.unlockLv('d:'+k):full?'最多 10 個':own?'有 '+own+' 個':'可以擺'}</small></button>`}).join('');
  if(H.tab==='pet')return byLv('p',T.PETS).map(k=>{const d=T.PETS[k],own=!!o.inv['p:'+k],on=o.pet===k,lk=!own&&locked(H.sid,'p:'+k);return `<button type="button" class="m2-it ${on||H.pv==='p:'+k?'sel':''} ${lk?'lock':''}" data-act="${own?'m2Use':'m2Buy'}" data-v="p:${k}"><span class="ic">${ico('p:'+k)}</span><b>${esc(d.n)}</b><small>${lk?'🔒 Lv'+T.unlockLv('p:'+k):on?'正在跟著你':own?'帶牠出門':'帶牠回家'}</small></button>`}).join('');
  if(H.tab==='fr')return byLv('f',T.FRAMES).map(k=>{const d=T.FRAMES[k],own=!!o.inv['f:'+k],on=o.fr===k,lk=!own&&locked(H.sid,'f:'+k);return `<button type="button" class="m2-it ${on||H.pv==='f:'+k?'sel':''} ${lk?'lock':''}" data-act="${own?'m2Use':'m2Buy'}" data-v="f:${k}"><span class="ic"><i class="m2-frs fr-${k}">名</i></span><b>${esc(d.n)}</b><small>${lk?'🔒 Lv'+T.unlockLv('f:'+k):on?'正在用':own?'換上':'可以換'}</small></button>`}).join('');
  return T.ROOFS.map((c,i)=>`<button type="button" class="m2-it ${o.roof===i?'sel':''}" data-act="m2Col" data-v="${i}" aria-label="顏色 ${i+1}"><span class="ic"><i class="m2-sw" style="background:${c}"></i></span><small>${o.roof===i?'正在用':'換這個'}</small></button>`).join('')}
function refresh(){if(!H||H.mode!=='mine')return;const g=document.getElementById('m2Grid'),t=document.getElementById('m2Tip'),b=document.querySelector('.m2-home .m2-bal b');
  if(g)g.innerHTML=grid();if(t)t.innerHTML=tipHTML();if(b)b.textContent=bal(H.sid);
  document.querySelectorAll('.m2-home .m2-tabs button').forEach(x=>{const on=x.dataset.v===H.tab;x.classList.toggle('on',on);x.setAttribute('aria-selected',on)});
  if(M2.map)M2.map.refresh()}
function pvCell(pl){const occ={};pl.forEach(p=>occ[p[1]+','+p[2]]=1);const cx=HL.door.x+2,cy=HL.door.y+1;
  for(let r=0;r<12;r++)for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;const x=cx+i,y=cy+j;if(T.homeCellOK(HL,x,y)&&!occ[x+','+y])return [x,y]}return null}
function homeData(){if(!H)return null;if(H.mode==='visit')return H.data;const o=mine(H.sid),d={pl:o.pl,pet:o.pet,roof:o.roof};
  if(H.pv){const [t,k]=H.pv.split(':');if(t==='p')d.pet=k;if(t==='d'){const c=pvCell(o.pl);if(c){d.pl=o.pl.concat([[k,c[0],c[1]]]);d.pvAt=c}}}return d}
function anim(){if(!H)return;if(H.raf)cancelAnimationFrame(H.raf);
  const off=mk(T.HW*TS,T.HH*TS+16);
  const fr=t=>{if(!H)return;const cv=document.getElementById('m2HomeCv');if(!cv){H.raf=0;return}const d=homeData();
    if(d){const roof=T.ROOFS[(d.roof|0)%T.ROOFS.length],ex=[];
      /* 跟班在房子前面晃來晃去；主人站在門口（只有自己的小島） */
      if(d.pet){const a=(t/2600)%1,px=HL.door.x*TS+8+Math.sin(a*Math.PI*2)*34,py=(HL.door.y+1.4)*TS+Math.cos(a*Math.PI*2)*7;ex.push({y:py,fn:c=>T.drawPet(c,d.pet,px,py,Math.floor(t/260)%2,Math.cos(a*Math.PI*2)>0?-1:1)})}
      if(H.mode==='mine'){const g=api.walkKid(H.sid)==='g';ex.push({y:(HL.door.y+1)*TS-1,fn:c=>T.drawKid(c,HL.door.x*TS+8,(HL.door.y+1)*TS-1,{dir:0,shirt:roof,girl:g})})}
      T.renderHome(HL,mk,roof,d.pl,t,off,ex);
      if(H.mode==='mine'&&H.sel){const c=off.getContext('2d');c.setTransform(1,0,0,1,0,16);const occ={};d.pl.forEach(p=>occ[p[1]+','+p[2]]=1);const a=.25+.15*Math.sin(t/250);
        c.fillStyle=`rgba(255,255,255,${a.toFixed(2)})`;for(let y=0;y<T.HH;y++)for(let x=0;x<T.HW;x++)if(T.homeCellOK(HL,x,y)&&!occ[x+','+y]){c.fillRect(x*TS+1,y*TS+1,TS-2,1);c.fillRect(x*TS+1,y*TS+TS-2,TS-2,1);c.fillRect(x*TS+1,y*TS+1,1,TS-2);c.fillRect(x*TS+TS-2,y*TS+1,1,TS-2)}}
      if(d.pvAt){const c=off.getContext('2d');c.setTransform(1,0,0,1,0,16);const a=.5+.4*Math.sin(t/180);c.strokeStyle=`rgba(255,213,74,${a.toFixed(2)})`;c.lineWidth=2;c.strokeRect(d.pvAt[0]*TS+1,d.pvAt[1]*TS+1,TS-2,TS-2)}
      const c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(off,0,0,cv.width,cv.height)}
    H.raf=requestAnimationFrame(fr)};
  H.raf=requestAnimationFrame(fr)}
function onHomeDown(e){if(!H||H.mode!=='mine')return;const cv=e.currentTarget,r=cv.getBoundingClientRect();
  const x=Math.floor((e.clientX-r.left)/r.width*T.HW),y=Math.floor(((e.clientY-r.top)/r.height*(T.HH*TS+16)-16)/TS);
  const sid=H.sid,o=mine(sid);const at=o.pl.findIndex(p=>p[1]===x&&p[2]===y);
  if(at>=0){const k=o.pl[at][0];if(edit(sid,z=>{z.pl.splice(at,1)})){api.SFX&&api.SFX.tap&&api.SFX.tap();api.toast(`「${T.DECO[k].n}」收回背包了`)}refresh();return}
  if(!H.sel){if(T.homeCellOK(HL,x,y))api.toast(H.tab==='bag'?'先點背包裡的東西，再點這裡':'先到「🎒 背包」選一個東西');return}
  if(!T.homeCellOK(HL,x,y))return api.toast('這裡不能放，要放在草地或沙灘上（門口要留路）');
  if(o.pl.length>=MAX_PL)return api.toast(`小島最多擺 ${MAX_PL} 樣東西`);
  const k=H.sel;if((o.inv['d:'+k]||0)-placed(o,k)<=0){H.sel=null;refresh();return}
  if(edit(sid,z=>{z.pl.push([k,x,y])})){if((mine(sid).inv['d:'+k]||0)-placed(mine(sid),k)<=0)H.sel=null;api.SFX&&api.SFX.tap&&api.SFX.tap()}refresh()}
function priceOf(key){const [t,k]=key.split(':');return t==='d'?T.DECO[k]:t==='p'?T.PETS[k]:T.FRAMES[k]}
const HA={
  m2Close:()=>close(),
  m2Home:()=>{const sid=api.S.view&&api.S.view.sid;if(sid)open(sid)},
  m2Tab:e=>{if(!H)return;H.tab=e.dataset.v;H.pv=null;if(H.tab!=='bag')H.sel=null;refresh()},
  m2Sel:e=>{if(!H)return;const k=e.dataset.v,o=mine(H.sid);if(H.sel===k){H.sel=null}else{if((o.inv['d:'+k]||0)-placed(o,k)<=0)return api.toast('這個都擺上去了，點小島上的它可以收回來');H.sel=k}refresh()},
  m2Buy:e=>{if(!H)return;const key=e.dataset.v;if(!validItem(key))return;const o=mine(H.sid);
    if(key[0]==='d'&&(o.inv[key]||0)>=MAX_EACH)return api.toast('這個最多 10 個');
    if(key[0]!=='d'&&o.inv[key])return;if(!o.inv[key]&&locked(H.sid,key))return api.toast('🔒 '+needTxt(H.sid,T.unlockLv(key)));H.pv=H.pv===key?null:key;refresh()},
  m2PvX:()=>{if(!H)return;H.pv=null;refresh()},
  m2BuyGo:()=>{if(!H||!H.pv)return;const key=H.pv;if(!validItem(key))return;const it=priceOf(key),o=mine(H.sid);const [t,k]=key.split(':');
    if(t==='d'&&(o.inv[key]||0)>=MAX_EACH)return api.toast('這個最多 10 個');
    if(t!=='d'&&o.inv[key])return;if(!o.inv[key]&&locked(H.sid,key))return;
    const at=t==='d'?pvCell(o.pl):null;H.pv=null;
    if(!edit(H.sid,z=>{z.inv[key]=(z.inv[key]||0)+1;if(t==='p')z.pet=k;if(t==='f')z.fr=k}))return;
    api.SFX&&api.SFX.tap&&api.SFX.tap();
    if(t==='d'){const ok=at&&mine(H.sid).pl.length<MAX_PL&&edit(H.sid,z=>{z.pl.push([k,at[0],at[1]])});if(ok)api.toast(`「${it.n}」擺上去了！點它可以收回背包`);else{H.tab='bag';H.sel=k;api.toast(`「${it.n}」放進背包了！點小島上的草地擺上去`)}}else api.toast(t==='p'?`${it.n}開始跟著你了`:`換上${it.n}了`);refresh()},
  m2Use:e=>{if(!H)return;const [t,k]=e.dataset.v.split(':');const o=mine(H.sid);if(!o.inv[t+':'+k])return;
    edit(H.sid,z=>{if(t==='p')z.pet=z.pet===k?'':k;if(t==='f')z.fr=z.fr===k?'':k});refresh()},
  m2Col:e=>{if(!H)return;const i=+e.dataset.v;if(!(i>=0&&i<T.ROOFS.length))return;edit(H.sid,z=>{z.roof=i});refresh()}};

/* ---------- 老師後台 ---------- */
let TD=null;
const mcfg=()=>api.S.mapCfg||{};
function tDraft(){const c=mcfg();if(!TD)TD={mode:api.mapMode(),from:c.from||'',cap:c.cap==null?30:+c.cap,foot:c.foot!==false};return TD}
function tView(){const esc=api.esc,d=tDraft(),c=mcfg(),S=api.S;
  const cur={mode:api.mapMode(),from:c.from||'',cap:c.cap==null?30:+c.cap,foot:c.foot!==false};
  const dirty=JSON.stringify(d)!==JSON.stringify(cur);const on=api.mapOnFor();
  const full=api.stuFull();
  const set=`<div class="card stack"><div class="spread"><h3>🗺️ 新地圖（2D 像素島）</h3><span class="pill ${on?'p-good':'p-none'}">${on?'學生現在看得到新地圖':'學生現在看不到新地圖'}</span></div>
   <p class="small muted">12/26 10:00 起學生進島就是新地圖。想先關掉，選「先不開放」再按存設定，學生會改用「省電 2D」。學生也可以在「我的島」選單換成省電 2D，再按一下就換回新地圖。老師試玩一律看得到新地圖。${full?'':'（12/26 10:00 之前，學生還看不到）'}</p>
   <div class="row">${[['off','先不開放'],['sched','從某天開始'],['open',full?'開放':'12/26 起開放']].map(([k,n])=>`<button class="btn ${d.mode===k?'':'ghost'} sm" data-act="m2TMode" data-v="${k}">${n}</button>`).join('')}</div>
   ${d.mode==='sched'?`<div class="row"><label>從 <input type="date" data-m2t="from" value="${esc(d.from)}"></label><span class="small muted">那天 00:00 起打開</span></div>`:''}
   <div class="row"><button class="btn sm ${d.foot?'':'ghost'}" data-act="m2TFoot">${d.foot?'✅':'⬜'} 地圖上顯示今天來過的同學（名字＋練哪一科）</button></div>
   <div class="row"><button class="btn" data-act="m2TSave" ${dirty?'':'disabled'}>💾 存設定</button>${dirty?'<button class="btn ghost sm" data-act="m2TReset">取消修改</button>':''}${d.mode==='sched'&&!d.from?'<span class="small" style="color:var(--bad)">請選開始日期</span>':''}</div></div>`;
  const rows=api.kids().map(st=>{const d=S.stu[st.id],o=norm(d&&d.sh),b=Math.max(0,o.e-o.s),today=o.t.k===api.ymd()?o.t.n:0;
    return `<tr><td><b>${esc(st.name)}</b> <span class="small muted">${esc(st.school||'')}</span></td><td>Lv${T.level(api.masteredCount(st.id))}</td><td>${o.pl.length}${o.pet?'・'+T.PETS[o.pet].ic:''}</td>
      <td><button class="btn ghost sm" data-act="m2TClear" data-id="${esc(st.id)}" ${o.pl.length?'':'disabled'}>清空小島</button></td></tr>`}).join('');
  const guide=`<div class="card stack" style="margin-top:14px"><h3>規則一覽</h3><ul class="small">
   <li>🏝️ 裝飾、跟班、名牌框升等就解鎖，不用貝殼；顏色隨時可以換。每樣裝飾最多 10 個，小島最多擺 40 樣。</li>
   <li>🔓 ${Object.keys(T.UNLOCK).map(l=>`Lv${l}：${T.UNLOCK[l].map(k=>priceOf(k).n).join('、')}`).join('；')}。</li>
   <li>⭐ 等級 Lv1–10 看「已學會」題數（${T.LV.join('、')} 題）。升等時學生會看到解鎖了什麼。</li>
   <li>👣 同學足跡：學生進地圖時讀一次「今天練過的人」，之後最多每 5 分鐘再讀一次，不會一直佔讀取額度。</li></ul></div>`;
  return `${set}<h3 style="margin:18px 0 8px">學生的小島</h3>${rows?`<div class="tbl"><table><thead><tr><th>學生</th><th>等級</th><th>小島裝飾</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`:'<p class="muted">還沒有學生。</p>'}${guide}`}
function tSaveStuSh(id,fn,msg){const S=api.S,d=S.stu[id];if(!d)return api.toast('還沒讀到這位學生的紀錄');const o=norm(d.sh);fn(o);d.sh=o;
  S.db.doc('stu/'+id).set({sh:o},{merge:true}).then(()=>{api.toast(msg);if(!o.pl.length)api.save('home/'+id,{v:1,lv:T.level(api.masteredCount(id)),pl:[],pet:o.pet,fr:o.fr,roof:o.roof,at:Date.now()});api.render()}).catch(()=>api.toast('沒有存成功，請再試一次'))}
const TA={
  m2TMode:e=>{tDraft().mode=e.dataset.v;api.render()},
  m2TFoot:()=>{const d=tDraft();d.foot=!d.foot;api.render()},
  m2TReset:()=>{TD=null;api.render()},
  m2TSave:()=>{const d=tDraft();if(d.mode==='sched'&&!d.from)return api.toast('請選開始日期');d.cap=Math.max(0,Math.min(200,Math.round(+d.cap||0)));
    api.S.db.doc('cfg/map').set({mode:d.mode,from:d.mode==='sched'?d.from:'',cap:d.cap,foot:!!d.foot,at:Date.now()}).then(()=>{TD=null;api.toast('新地圖設定存好了')}).catch(()=>api.toast('沒有存成功，請再試一次'))},
  m2TClear:e=>{const id=e.dataset.id,st=api.stuById(id)||{name:''};if(!confirm(`把 ${st.name} 小島上的裝飾全部收回背包？（東西不會不見）`))return;tSaveStuSh(id,o=>{o.pl=[]},`${st.name} 的小島清空了，東西都回到背包`)}};
document.addEventListener('input',e=>{const k=e.target&&e.target.dataset&&e.target.dataset.m2t;if(!k||!TD)return;if(k==='from')TD.from=e.target.value;if(k==='cap')TD.cap=e.target.value});
document.addEventListener('change',e=>{const k=e.target&&e.target.dataset&&e.target.dataset.m2t;if(!k||!TD)return;if(k==='from'||k==='cap')api.render()});

/* ---------- 樣式 ---------- */
const CSS=`
.walk.m2 canvas#walkCv{image-rendering:pixelated;cursor:pointer}
.m2-ov{position:absolute;inset:0;z-index:5;pointer-events:none;overflow:hidden}
.m2-ov>*{position:absolute;left:0;top:0;will-change:transform}
.m2-sign{display:flex;flex-direction:column;align-items:center;pointer-events:none;white-space:nowrap}
.m2-sign b{font-size:14px;font-weight:900;color:#fff;background:var(--c);border:2px solid #fff;border-radius:999px;padding:2px 11px;box-shadow:0 3px 8px rgba(0,0,0,.22);letter-spacing:.5px}
.m2-sign.lock b{background:#8E9597}.m2-sign small{margin-top:2px;font-size:12px;font-weight:800;color:#3a4a50;background:rgba(255,255,255,.9);border-radius:99px;padding:1px 8px}
.m2-name{display:flex;flex-direction:column;align-items:center;gap:2px;white-space:nowrap;font:800 12.5px/1.2 system-ui,sans-serif;color:#24414d;pointer-events:none;background:none;border:0;padding:0}
.m2-name span,.m2-name.me{background:rgba(255,255,255,.95);border-radius:99px;padding:2px 9px;box-shadow:0 2px 6px rgba(0,0,0,.18)}
.m2-name.me{flex-direction:row;gap:5px;font-size:13.5px;border:2.5px solid #fff}
.m2-name.me i{font-style:normal;font-size:11px;font-weight:900;color:#fff;background:#E2574C;border-radius:99px;padding:0 6px}
.m2-name.kid{pointer-events:auto;cursor:pointer}.m2-name.kid em{font-style:normal;font-size:11px;font-weight:800;color:#5a4300;background:#FFE58A;border-radius:8px;padding:1px 7px}
.m2-name.kid em.on{background:#C8F2D4;color:#14652F}.m2-name.kid.on span{box-shadow:0 0 0 2px #2ECC71,0 2px 6px rgba(0,0,0,.18)}
.fr-wood{border-color:#B07646!important}.fr-silver{border-color:#B8C2CC!important;box-shadow:0 0 0 1.5px #8E9AA6,0 2px 6px rgba(0,0,0,.18)!important}
.fr-gold{border-color:#F2C230!important;box-shadow:0 0 0 1.5px #C99700,0 0 10px rgba(242,194,48,.7)!important}
.fr-rainbow{border-color:transparent!important;background:linear-gradient(#fff,#fff) padding-box,linear-gradient(90deg,#E2574C,#FFD54A,#2A9550,#2C79C9,#7656BE) border-box!important}
.m2-chips{display:flex;gap:8px;flex:none}
.m2-chip{display:flex;align-items:center;gap:5px;min-height:44px;padding:0 14px;border-radius:999px;border:2.5px solid #fff;background:var(--ui);color:var(--ink);box-shadow:var(--sh);font:800 15px system-ui,sans-serif;white-space:nowrap}
.m2-chip b{font-size:17px;font-weight:900}.m2-chip span{font-size:12.5px;color:var(--sub)}
@media (max-width:700px){.m2-chip span{display:none}.m2-chip{padding:0 11px}}
.m2-modal{position:fixed;inset:0;z-index:9000;display:grid;place-items:center;padding:14px}
.m2-scrim{position:absolute;inset:0;background:rgba(15,35,50,.55)}
.m2-box{position:relative;width:min(560px,100%);max-height:calc(100dvh - 28px);overflow:auto;background:#FFFBF2;border:3px solid #fff;border-radius:22px;box-shadow:0 18px 50px rgba(0,0,0,.35);color:#24414d;font-family:system-ui,-apple-system,"PingFang TC","Noto Sans TC",sans-serif}
.m2-home .m2-box{width:min(620px,100%)}
.m2-head{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:10px;padding:12px 14px 10px;background:#FFFBF2;border-bottom:2px solid #F1E6CF}
.m2-head h3{margin:0;flex:1;font-size:19px;font-weight:900}
.m2-bal{font-weight:900;font-size:16px;background:#FFF1C9;border-radius:99px;padding:5px 12px}
.m2-x{width:44px;height:44px;border-radius:50%;border:0;background:#F1E6CF;font-size:18px;font-weight:900;color:#5b4a2e}
.m2-body{padding:12px 16px 16px}
.m2-stage{position:relative;padding:10px 12px 0}
.m2-stage canvas{display:block;background:#58ACE4;width:100%;height:auto;aspect-ratio:4/3;image-rendering:pixelated;border-radius:14px;touch-action:manipulation;cursor:pointer}
.m2-load{position:absolute;inset:10px 12px 0;display:grid;place-items:center;font-weight:900;color:#fff;text-shadow:0 2px 6px rgba(0,0,0,.4)}
.m2-tip{margin:8px 14px 0;font-size:14px;font-weight:700;color:#5b6f78;min-height:1.4em}
.m2-tabs{display:flex;gap:6px;overflow-x:auto;padding:10px 12px 4px;scrollbar-width:none}
.m2-tabs button{flex:1 0 auto;min-height:42px;padding:0 12px;border-radius:999px;border:2px solid #EADFC6;background:#fff;font:800 14.5px system-ui,sans-serif;color:#5b4a2e}
.m2-tabs button.on{background:#24414d;border-color:#24414d;color:#fff}
.m2-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;padding:8px 12px 4px}
.m2-it{display:flex;flex-direction:column;align-items:center;gap:2px;min-height:92px;padding:8px 4px;border-radius:16px;border:2.5px solid #EADFC6;background:#fff;color:#24414d;font-family:inherit}
.m2-it .ic{font-size:28px;line-height:1.15;height:34px;display:grid;place-items:center}.m2-it b{font-size:14px;font-weight:900}.m2-it small{font-size:12px;font-weight:700;color:#7b8a90}
.m2-it.sel{border-color:#2C79C9;background:#EAF3FD;box-shadow:0 0 0 2px #2C79C9 inset}.m2-it.poor{opacity:.55}.m2-it[aria-disabled=true]{opacity:.5}.m2-it.lock{background:#F4F1EA;border-style:dashed}.m2-it.lock .ic{filter:grayscale(1);opacity:.45}.m2-it.lock b{color:#8a979c}
.m2-lvp{margin:0 0 12px;font-size:16px;font-weight:700}.m2-got{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:10px}.m2-got div{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:6px;min-height:92px;padding:10px 6px;border-radius:16px;background:#FFF1C9;border:2px solid #F2D27A;font-size:15px}
.m2-sw{display:block;width:30px;height:30px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1.5px #ccc}
.m2-frs{display:grid;place-items:center;width:34px;height:26px;border-radius:99px;background:#fff;border:3px solid #ddd;font-style:normal;font-size:13px;font-weight:900;color:#24414d}
.m2-px{width:46px;height:46px;image-rendering:pixelated;object-fit:contain}.m2-it .ic{height:50px}.m2-grid{grid-auto-rows:max-content}.m2-it{min-height:0}
.m2-buy{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:16px;background:#FFF1C9;border:2px solid #F2D27A}
.m2-buy .m2-px{width:40px;height:40px}.m2-buy span{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.25}.m2-buy b{font-size:16px;color:#24414d}.m2-buy small{font-size:12px;color:#7b6a3a}
.m2-buy .m2-btn{min-height:44px;padding:0 14px;font-size:15px}.m2-buy .m2-btn[disabled]{opacity:.6}
.m2-mine .m2-stage canvas{width:min(100%,calc((100dvh - 360px)*4/3));min-width:min(100%,260px);margin:0 auto}
/* iPad 橫放、電腦：小島在左、商店在右，不用往下滑 */
@media (min-width:760px) and (orientation:landscape){
  .m2-mine .m2-box{width:min(1040px,100%);height:min(680px,calc(100dvh - 28px));overflow:hidden;display:grid;grid-template-columns:minmax(0,1.2fr) minmax(320px,1fr);grid-template-rows:auto auto auto minmax(0,1fr) auto;grid-template-areas:"head head" "stage tip" "stage tabs" "stage grid" "stage foot"}
  .m2-mine .m2-head{grid-area:head}.m2-mine .m2-stage{grid-area:stage;align-self:center;padding:10px 0 12px 12px}.m2-mine .m2-tip{grid-area:tip}.m2-mine .m2-tabs{grid-area:tabs}
  .m2-mine .m2-grid{grid-area:grid;overflow:auto;align-content:start}.m2-mine .m2-foot{grid-area:foot}
  .m2-mine .m2-stage canvas{width:min(100%,calc((min(680px,100dvh - 28px) - 90px)*4/3))}}
@media (max-width:700px){.m2-sign b{font-size:12px;padding:1px 8px}.m2-sign small{font-size:11px}}
.m2-foot{margin:8px 14px 14px;font-size:12.5px;line-height:1.55;color:#7b8a90}
.m2-empty{color:#7b8a90;font-weight:700;text-align:center;padding:14px 0;grid-column:1/-1}
.m2-acts{display:flex;gap:10px;justify-content:flex-end;padding:4px 16px 16px}
.m2-btn{min-height:48px;padding:0 20px;border-radius:999px;border:2.5px solid #EADFC6;background:#fff;font:900 16px system-ui,sans-serif;color:#24414d}
.m2-btn.pri{background:linear-gradient(#ffe68a,#ffc53d);border-color:#fff;color:#4a3200;box-shadow:0 6px 16px rgba(150,95,0,.3)}
.m2-note{display:flex;gap:10px;padding:12px;border-radius:14px;background:#fff;border:2px solid #F1E6CF;margin-bottom:8px;font-size:16px;line-height:1.55;font-weight:700}
.m2-note small{display:block;color:#8a979c;font-size:12.5px;margin-top:3px}
.m2-kidcard{display:flex;gap:14px;align-items:center}.m2-kidcard b{font-size:20px}.m2-kidcard small{display:block;color:#5b6f78;font-weight:700;margin-top:3px}
.m2-av{flex:none;width:64px;height:64px;border-radius:50%;display:grid;place-items:center;background:var(--av);font-size:36px;overflow:hidden}.m2-av .av3d{width:100%;height:100%}
.m2-row{display:flex;align-items:center;gap:10px;width:100%;min-height:50px;padding:6px 12px;margin-bottom:6px;border-radius:14px;border:2px solid #F1E6CF;background:#fff;text-align:left;font-family:inherit;color:#24414d}
.m2-row b{font-size:16px}.m2-row small{margin-left:auto;color:#6b7d84;font-weight:700}
.m2-row .dot{width:10px;height:10px;border-radius:50%;background:#FFB74D}.m2-row .dot.on{background:#2ECC71}
.m2-tip.m2-tip,.m2-body .m2-tip{font-size:12.5px;color:#8a979c}
`;
function injectCSS(){if(document.getElementById('m2css'))return;const s=document.createElement('style');s.id='m2css';s.textContent=CSS;document.head.appendChild(s)}

M2.home={mine,bal,level,checkLv,open,visit,peek,close,isOpen,modal,teacherView:tView,norm,_test:{cleanPl,HL}};
M2.A=Object.assign(M2.A||{},HA,TA);
M2.init=a=>{api=a;if(M2.initMap)M2.initMap(a);injectCSS();Object.assign(a.A,M2.A);M2.ready=true};
})();
