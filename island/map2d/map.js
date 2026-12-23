/* 學習島 2D 新地圖：走路、進館、同學足跡（M2.map）
   - 畫在既有的 #walkCv 上，用既有的搖桿（WALK.joy）、方向鍵（WALK.keys）和「進入」大按鈕（#walkEnter）。
   - 同學足跡：進地圖讀一次 live 名單，之後最多每 5 分鐘再讀一次（省 Firebase 讀取額度）。
   - 不改點數、學習之星、排行榜。 */
(function(){
'use strict';
const M2=window.M2=window.M2||{};
const T=M2.T,TS=T.T,MW=T.MW,MH=T.MH;
let api=null;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const ST={sid:null,cv:null,raf:0,L:null,ground:null,spr:[],sprKey:'',fountain:null,spots:null,mini:null,miniAt:0,
  px:0,py:0,dir:0,step:0,moving:false,path:null,tgt:null,stuckT:0,near:null,nearest:null,trail:[],pos:{},
  P:4,tx:0,ty:0,vw:0,vh:0,kids:[],liveAt:0,liveN:0,ov:null,tags:{},chip:null,lastBtn:''};
const SPD=78; /* 每秒幾個像素（約 5 格） */
const solidAt=(tx,ty)=>tx<0||ty<0||tx>=MW||ty>=MH||!!ST.L.solid[ty*MW+tx];
function freeBox(x,y){const x0=Math.floor((x-5)/TS),x1=Math.floor((x+4)/TS),y0=Math.floor((y-5)/TS),y1=Math.floor(y/TS);
  for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++)if(solidAt(tx,ty))return false;return true}
const doorPt=d=>[Math.floor(d.dx)*TS+(d.dx%1?TS:TS/2),Math.floor(d.dy)*TS+8];

/* ---------- 路徑：格子 BFS ＋ 拉直 ---------- */
function bfs(sx,sy,gx,gy){const N=MW*MH,prev=new Int32Array(N).fill(-1),s=sy*MW+sx,g=gy*MW+gx;if(s===g)return [];
  const q=[s];prev[s]=s;for(let h=0;h<q.length;h++){const c=q[h];if(c===g)break;const x=c%MW,y=(c-x)/MW;
    for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=MW||Y>=MH)continue;const n=Y*MW+X;if(prev[n]>=0||ST.L.solid[n])continue;prev[n]=c;q.push(n)}}
  if(prev[g]<0)return null;const out=[];for(let c=g;c!==s;c=prev[c])out.push([(c%MW)*TS+8,Math.floor(c/MW)*TS+10]);return out.reverse()}
function los(ax,ay,bx,by){const d=Math.hypot(bx-ax,by-ay),n=Math.ceil(d/4);for(let i=1;i<=n;i++){const t=i/n;if(!freeBox(ax+(bx-ax)*t,ay+(by-ay)*t))return false}return true}
function nearestFree(tx,ty){if(!solidAt(tx,ty))return [tx,ty];for(let r=1;r<8;r++)for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;if(!solidAt(tx+i,ty+j))return [tx+i,ty+j]}return null}
function walkTo(x,y){const g=nearestFree(Math.floor(x/TS),Math.floor(y/TS));if(!g)return;const sx=Math.floor(ST.px/TS),sy=Math.floor((ST.py-1)/TS);
  const p=bfs(sx,sy,g[0],g[1]);if(!p)return;const fx=solidAt(Math.floor(x/TS),Math.floor(y/TS))?g[0]*TS+8:x,fy=solidAt(Math.floor(x/TS),Math.floor(y/TS))?g[1]*TS+10:y;
  if(p.length)p[p.length-1]=[fx,fy];else p.push([fx,fy]);
  /* 拉直：看得到下一個點就跳過中間的 */
  const out=[];let cx=ST.px,cy=ST.py,i=0;while(i<p.length){let j=p.length-1;while(j>i&&!los(cx,cy,p[j][0],p[j][1]))j--;out.push(p[j]);cx=p[j][0];cy=p[j][1];i=j+1}
  ST.path=out;ST.tgt=[fx,fy];ST.stuckT=0;api.WALK.tx=api.WALK.ty=null}
function goToDoor(id){const d=ST.L.doors.find(x=>x.id===id);if(!d)return;const p=doorPt(d);walkTo(p[0],p[1])}

/* ---------- 門口、按鈕 ---------- */
function doorInfo(d){const sid=ST.sid;
  if(d.kind==='subj'){const lock=api.walkLock(sid,d.subj);return {lock,txt:lock?`🔒 ${d.name}還沒開放`:`🚪 進入${d.name}`,ds:{s:d.subj,m:lock||''}}}
  if(d.kind==='duel'){const ok=window.IDUEL&&IDUEL.visible(sid);return {lock:!ok,txt:ok?'⚔️ 進入雙人決鬥場':'🔒 決鬥場還沒開放',ds:ok?{f:'duel'}:{mt:'決鬥場還沒開放，開放時老師會公告'}}}
  if(d.kind==='geo')return {txt:'🎬 看地理動畫',ds:{f:'geo'}};
  if(d.kind==='lb')return {txt:'🌟 看學習之星',ds:{f:'lb'}};
  if(d.kind==='notice')return {txt:'📋 看公告板',ds:{f:'notice'}};
  if(d.kind==='home')return {txt:'⛵ 坐船去我的小島',ds:{f:'home'}};
  return {txt:d.name,ds:{}}}
function setBtn(){const btn=document.getElementById('walkEnter');if(!btn)return;let key='',txt='',ds={};
  if(ST.near){const i=doorInfo(ST.near);txt=i.txt;ds=i.ds;key='n'+ST.near.id+txt}
  else{const td=api.todayPick(ST.sid); /* 沒站在門口：推薦今天先練的單元，按了直接進去（老師 12/22） */
    if(td){txt=td.txt;ds={tu:td.subj+'|'+td.uid};key='t'+ds.tu+txt}
    else if(ST.nearest&&ST.nearestD<200&&!ST.path){txt=`🚶 走去${ST.nearest.name}`;ds={mgo:ST.nearest.id};key='g'+ST.nearest.id}}
  if(key===ST.lastBtn&&!btn.hidden===!!key)return;ST.lastBtn=key;
  for(const k of['s','f','m','mt','mgo','go','tu'])btn.dataset[k]=ds[k]||'';
  btn.hidden=!key;if(key)btn.textContent=txt}
function enter(){if(!ST.near)return false;const i=doorInfo(ST.near);api.A.walkEnter({dataset:Object.assign({s:'',f:'',m:'',mt:'',mgo:'',go:''},i.ds)});return true}

/* ---------- 精靈圖快取 ---------- */
function locksKey(){const sid=ST.sid,l={};T.SUBJ.forEach((b,i)=>{l[i]=!!api.walkLock(sid,b.subj)});l.duel=!(window.IDUEL&&IDUEL.visible(sid));return l}
function buildSprites(){const l=locksKey(),key=JSON.stringify(l);if(key===ST.sprKey&&ST.spr.length)return;ST.sprKey=key;
  ST.spr=ST.L.objs.filter(o=>!T.FLAT[o.k]&&o.k!=='fountain').map(o=>T.objSprite(o,mk,l));
  ST.fountain=ST.L.objs.find(o=>o.k==='fountain');ST.mini=null}
function miniBase(){if(ST.mini)return ST.mini;const full=T.renderBase(ST.L,mk,locksKey()),m=mk(312,220),c=m.getContext('2d');
  c.fillStyle=T.P.water;c.fillRect(0,0,312,220);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';const k=Math.min(312/full.width,220/full.height),w=full.width*k,h=full.height*k;
  c.drawImage(full,(312-w)/2,(220-h)/2,w,h);ST.miniK=k;ST.miniOx=(312-w)/2;ST.miniOy=(220-h)/2;
  c.textAlign='center';c.textBaseline='middle';c.font='900 12px sans-serif';
  for(const d of ST.L.doors){if(d.kind!=='subj'&&d.kind!=='duel'&&d.kind!=='home'&&d.kind!=='geo')continue;const x=ST.miniOx+(d.rx+d.rw/2)*TS*k,y=ST.miniOy+(d.ry+d.rh/2)*TS*k;
    c.fillStyle=d.c;c.strokeStyle='#fff';c.lineWidth=2.5;c.beginPath();c.arc(x,y,10,0,7);c.fill();c.stroke();c.fillStyle='#fff';c.fillText(d.kind==='duel'?'⚔':d.kind==='home'?'⛵':d.kind==='geo'?'▶':d.subj[0],x,y+1)}
  return ST.mini=m}
function drawMini(){const cv=document.getElementById('walkMap');if(!cv)return;const c=cv.getContext('2d');if(!c)return;
  if(cv.width!==312){cv.width=312;cv.height=220}c.drawImage(miniBase(),0,0);const k=ST.miniK;
  for(const kd of ST.kids){c.fillStyle=kd.on?'#2ECC71':'#FFB74D';c.strokeStyle='#fff';c.lineWidth=1.5;c.beginPath();c.arc(ST.miniOx+kd.x*k,ST.miniOy+kd.y*k,4,0,7);c.fill();c.stroke()}
  const x=ST.miniOx+ST.px*k,y=ST.miniOy+ST.py*k;c.fillStyle='#fff';c.strokeStyle='#141414';c.lineWidth=3;c.beginPath();c.arc(x,y,7,0,7);c.fill();c.stroke();c.fillStyle='#E2574C';c.beginPath();c.arc(x,y,3,0,7);c.fill()}

/* ---------- 我的樣子 ---------- */
function me(){const now=performance.now();if(ST.meC&&ST.meC.sid===ST.sid&&now-ST.meC.at<1000)return ST.meC.v;const sid=ST.sid,h=M2.home?M2.home.mine(sid):{};
  const v={girl:api.walkKid(sid)==='g',shirt:T.ROOFS[(h.roof|0)%T.ROOFS.length],pet:h.pet||'',fr:h.fr||'',lv:M2.home?M2.home.level(sid):1};ST.meC={sid,at:now,v};return v}

/* ---------- 同學足跡 ---------- */
function footOn(){return (api.S.mapCfg||{}).foot!==false}
function dayStart(){const d=new Date();d.setHours(0,0,0,0);return d.getTime()}
function fetchLive(force){if(!footOn()||!api.S.db)return;const now=Date.now();
  if(!force&&ST.liveAt&&now-ST.liveAt<5*60e3)return;if(ST.liveN>=3&&!force)return;ST.liveAt=now;ST.liveN++;
  api.S.db.collection('live').get().then(q=>{const o={};q.docs.forEach(d=>{o[d.id]=d.data()});ST.live=o;placeKids()}).catch(()=>{ST.liveAt=0})}
function placeKids(){const live=ST.live||{},t0=dayStart(),now=Date.now(),me=ST.sid,used={};const list=[];
  const kids=api.kids();for(const st of kids){if(st.id===me)continue;const lv=live[st.id];if(!lv||!(lv.ts>=t0))continue;
    const door=ST.L.doors.find(d=>d.kind==='subj'&&d.subj===lv.subj);list.push({id:st.id,name:st.name,subj:lv.subj||'',n:lv.subj?(+lv.answered||0):0,ts:lv.ts,on:lv.online!==false&&now-lv.ts<3*60e3,door})}
  list.sort((a,b)=>b.ts-a.ts);
  /* 每一館門口最多站 6 位，其他站廣場 */
  const ring=[[-2,1],[2,1],[-1,2],[1,2],[-3,0],[3,0]],plaza=[[29,23],[35,23],[30,25],[34,25],[29,21],[35,21],[31,26],[33,26],[30,19],[34,19],[28,22],[36,22]];let pi=0;
  ST.kids=[];for(const k of list){let x=null,y=null;const d=k.door;
    if(d){const n=used[d.id]=(used[d.id]||0);if(n<ring.length){for(let j=n;j<ring.length;j++){const tx=Math.floor(d.dx)+ring[j][0],ty=Math.floor(d.dy)+ring[j][1];if(!solidAt(tx,ty)){x=tx*TS+8;y=ty*TS+12;used[d.id]=j+1;break}}}}
    if(x==null){if(pi>=plaza.length)continue;const p=plaza[pi++];x=p[0]*TS+8;y=p[1]*TS+12}
    const h=hashS(k.id);ST.kids.push(Object.assign(k,{x,y,girl:h%2===1,shirt:T.ROOFS[h%T.ROOFS.length],hair:T.HAIRS[(h>>3)%T.HAIRS.length],dir:(h>>5)%4===1?2:0,ph:(h%1000)/159}))}
  syncTags(true);setChip()}
const hashS=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h};

/* ---------- 疊在畫面上的字（館名、名牌） ---------- */
function ensureOv(){const sec=ST.cv&&ST.cv.closest('.walk');if(!sec)return null;let ov=sec.querySelector('.m2-ov');
  if(!ov){ov=document.createElement('div');ov.className='m2-ov';ov.setAttribute('aria-hidden','false');sec.insertBefore(ov,ST.cv.nextSibling);ST.tags={}}
  ST.ov=ov;return ov}
function tag(id,cls,html,act){let el=ST.tags[id];if(el&&!el.isConnected)el=null;if(!el){el=document.createElement(act?'button':'div');if(act){el.type='button';el.dataset.act=act.a;el.dataset.id=act.id}el.className=cls;ST.ov.appendChild(el);ST.tags[id]=el}
  if(el._h!==html){el.innerHTML=html;el._h=html}return el}
function syncTags(force){if(!ensureOv())return;const keep={};const sid=ST.sid,esc=api.esc;
  for(const d of ST.L.doors){const lock=d.kind==='subj'?api.walkLock(sid,d.subj):d.kind==='duel'?!(window.IDUEL&&IDUEL.visible(sid)):'';
    tag('d'+d.id,'m2-sign'+(lock?' lock':''),`<b style="--c:${d.c}">${esc(d.name)}</b>${lock?'<small>🔒 還沒開放</small>':''}`);keep['d'+d.id]=1}
  const m=me(),st=api.stuById(sid)||{name:''};
  tag('me','m2-name me fr-'+(m.fr||'none'),`<i>Lv${m.lv}</i>${esc(st.name||'')}`);keep.me=1;
  for(const k of ST.kids){const bub=k.on?'<em class="on">在島上</em>':'';
    tag('k'+k.id,'m2-name kid'+(k.on?' on':''),`${bub}<span>${esc(k.name)}</span>`,{a:'m2Kid',id:k.id});keep['k'+k.id]=1}
  for(const id in ST.tags)if(!keep[id]){ST.tags[id].remove();delete ST.tags[id]}}
function placeTags(){if(!ST.ov)return;const r=ST.cv.getBoundingClientRect(),sc=r.width/ST.cv.width,P=ST.P;
  const at=(el,wx,wy)=>{if(!el)return;const x=(wx*P+ST.tx)*sc,y=(wy*P+ST.ty)*sc;const vis=x>-80&&y>-40&&x<r.width+80&&y<r.height+60;
    if(vis!==!el.hidden)el.hidden=!vis;if(vis)el.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`};
  for(const d of ST.L.doors){const el=ST.tags['d'+d.id];if(el)at(el,(d.rx+d.rw/2)*TS,d.kind==='home'?(d.ry+2)*TS+10:d.ry*TS-2-(d.up||0))}
  at(ST.tags.me,ST.px,ST.py-24-(ST.moving?Math.abs(Math.sin(ST.step*Math.PI))*1:0));
  for(const k of ST.kids)at(ST.tags['k'+k.id],k.x,k.y-24)}
function setChip(){const top=ST.cv&&ST.cv.closest('.walk')&&ST.cv.closest('.walk').querySelector('.walk-top');if(!top)return;
  let c=top.querySelector('.m2-chips');if(!c){c=document.createElement('div');c.className='m2-chips';top.appendChild(c)}
  const lv=me().lv,n=ST.kids.length;
  const h=`<button type="button" class="m2-chip" data-act="m2Home" aria-label="我的小島">🏝️ <b>小島</b><span>Lv${lv}</span></button>`+
    (footOn()?`<button type="button" class="m2-chip" data-act="m2Foot" aria-label="今天來過的同學">👣 <b>${n}</b><span>位同學今天來過</span></button>`:'');
  if(c._h!==h){c.innerHTML=h;c._h=h}}

/* ---------- 畫面 ---------- */
function resize(){const cv=ST.cv,r=cv.getBoundingClientRect();if(!r.width||!r.height)return false;const dpr=Math.min(window.devicePixelRatio||1,2);
  const w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  ST.vw=w;ST.vh=h;/* 一格在螢幕上約 18～34px：iPad 看得到大約 40 格寬，手機約 24 格 */
  const css=Math.max(18,Math.min(34,r.width/42));ST.P=Math.max(1,Math.round(css*dpr/16));return true}
function camera(){const P=ST.P,vw=ST.vw,vh=ST.vh,W=MW*TS*P,H=MH*TS*P;let cx=ST.px*P-vw/2,cy=(ST.py-8)*P-vh/2;
  cx=W<=vw?(W-vw)/2:Math.max(0,Math.min(W-vw,cx));cy=H<=vh?(H-vh)/2:Math.max(0,Math.min(H-vh,cy));ST.tx=-Math.round(cx);ST.ty=-Math.round(cy)}
/* ---------- 島上會動的小東西：蝴蝶、小鳥、雲影、跳起來的魚、傍晚的路燈 ---------- */
const SWAY={tree:1,pine:1,bush:0};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const BF=['#F48FB1','#FFD54A','#B388FF','#FFFFFF','#FF8A65','#81D4FA'];
function lifeInit(){const L=ST.L,f=L.flowers.filter((x,i)=>i%9===4).slice(0,16);ST.bf=f.map((q,i)=>({x:q.x*TS+8,y:q.y*TS+4,c:BF[i%BF.length],p:i*1.7}));
  ST.pondP=[];for(let y=18;y<=26;y++)for(let x=39;x<=50;x++){let k=1;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(L.ground[(y+j)*MW+x+i]!==T.G.W)k=0;if(k)ST.pondP.push([x*TS+8,y*TS+8])}
  ST.lamps=L.objs.filter(o=>o.k==='lamp').map(o=>[o.x*TS+8,o.y*TS-2]).concat(L.doors.filter(d=>d.kind==='subj'||d.kind==='geo').map(d=>[(d.rx+d.rw/2)*TS,(d.ry+d.rh)*TS-14,1]))}
/* 池塘：漣漪和偶爾跳起來的魚 */
function pond(c,t,x0,y0,x1,y1){const P0=ST.pondP;if(calm||!P0||!P0.length)return;
  for(let i=0;i<2;i++){const T0=5200+i*1700,n=Math.floor(t/T0),u=(t%T0)/T0,q=P0[(n*7+i*5)%P0.length];if(q[0]<x0||q[0]>x1||q[1]<y0||q[1]>y1)continue;
    if(i===0&&u<.14){const k=u/.14,yy=q[1]-Math.sin(k*Math.PI)*13,xx=q[0]-7+k*14;c.fillStyle='#F28C38';c.fillRect(Math.round(xx)-3,Math.round(yy)-1,6,3);c.fillRect(Math.round(xx)-5,Math.round(yy)-2,2,5);c.fillStyle='#FFF';c.fillRect(Math.round(xx)+1,Math.round(yy)-1,1,1)}
    else if(u>.12&&u<.5){const k=(u-.12)/.38;c.strokeStyle=`rgba(255,255,255,${(.75*(1-k)).toFixed(2)})`;c.lineWidth=1;c.beginPath();c.ellipse(q[0]+(i?0:7),q[1]+2,3+k*13,1.500+k*5,0,0,7);c.stroke()}}}
function sky(c,t,x0,y0,x1,y1){if(calm)return;if(!ST.bf)lifeInit();
  for(const b of ST.bf){const x=b.x+Math.sin(t/1700+b.p)*20+Math.sin(t/610+b.p*2)*6,y=b.y-8+Math.cos(t/1300+b.p*1.3)*11;if(x<x0||x>x1||y<y0||y>y1)continue;const X=Math.round(x),Y=Math.round(y),w=((t/95+b.p*3)|0)%2;c.fillStyle='rgba(0,0,0,.14)';c.fillRect(X-1,Y+9,3,1);c.fillStyle=b.c;if(w){c.fillRect(X-3,Y-2,2,3);c.fillRect(X+2,Y-2,2,3);c.fillRect(X-2,Y+1,1,1);c.fillRect(X+2,Y+1,1,1)}else{c.fillRect(X-1,Y-2,1,3);c.fillRect(X+1,Y-2,1,3)}c.fillStyle='#3A2B20';c.fillRect(X,Y-2,1,3)}
  /* 雲的影子慢慢飄過 */
  c.fillStyle='rgba(18,52,72,.085)';for(let i=0;i<4;i++){const x=((t*.0075+i*330)%1500)-240,y=90+i*170+Math.sin(i*2.1)*40;if(x+90<x0||x-90>x1||y+40<y0||y-40>y1)continue;c.beginPath();c.ellipse(x,y,64,21,0,0,7);c.ellipse(x+38,y+9,44,17,0,0,7);c.ellipse(x-40,y+8,38,14,0,0,7);c.fill()}
  /* 一群小鳥 */
  {const D=26000,n=Math.floor(t/D),u=(t%D)/9000;if(u<1){const by=110+((n*137)%480),r=n%2,x=r?1100-u*1240:-70+u*1240;for(let i=0;i<4;i++){const bx=Math.round(x+(r?1:-1)*i*11),yy=Math.round(by+(i%2?i*5:-i*4)+Math.sin(t/400+i)*2);if(bx<x0||bx>x1||yy<y0-30||yy>y1)continue;const f=((t/130+i)|0)%3;c.fillStyle='rgba(0,0,0,.13)';c.fillRect(bx-2,yy+44,5,2);c.fillStyle='#FFFFFF';c.fillRect(bx-1,yy,3,2);c.fillStyle='#E3EDF2';if(f===0){c.fillRect(bx-4,yy-2,3,1);c.fillRect(bx+2,yy-2,3,1)}else if(f===1){c.fillRect(bx-4,yy,3,1);c.fillRect(bx+2,yy,3,1)}else{c.fillRect(bx-3,yy+2,2,1);c.fillRect(bx+2,yy+2,2,1)}}}}}
/* 傍晚以後天色變暗、路燈亮起來（用平板的時間） */
function dusk(){const now=Date.now();if(ST.dk&&now-ST.dk[0]<30e3)return ST.dk[1];const d=new Date(),h=d.getHours()+d.getMinutes()/60,k=h>=18.500||h<5.500?1:h>=17?(h-17)/1.500:h<6.500?6.500-h:0;ST.dk=[now,k];return k}
function glow(){if(ST.gl)return ST.gl;const g=mk(96,96),c=g.getContext('2d'),r=c.createRadialGradient(48,48,2,48,48,48);r.addColorStop(0,'rgba(255,214,120,.85)');r.addColorStop(.35,'rgba(255,190,90,.34)');r.addColorStop(1,'rgba(255,170,70,0)');c.fillStyle=r;c.fillRect(0,0,96,96);return ST.gl=g}
function evening(c,t,x0,y0,x1,y1){const k=dusk();if(k<=.02)return;c.fillStyle=`rgba(24,32,92,${(.40*k).toFixed(3)})`;c.fillRect(x0-40,y0-40,x1-x0+80,y1-y0+80);if(!ST.lamps)lifeInit();
  c.globalCompositeOperation='lighter';c.imageSmoothingEnabled=true;const g=glow();for(const q of ST.lamps){if(q[0]<x0-50||q[0]>x1+50||q[1]<y0-50||q[1]>y1+50)continue;const r=(q[2]?38:46)+(calm?0:Math.sin(t/700+q[0])*1.500);c.globalAlpha=(q[2]?.42:.70)*k;c.drawImage(g,q[0]-r,q[1]-r+6,r*2,r*2)}c.globalAlpha=1;c.globalCompositeOperation='source-over';c.imageSmoothingEnabled=false}
function draw(t){const c=ST.cv.getContext('2d');if(!c)return;const P=ST.P;c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false;
  c.fillStyle=T.P.water;c.fillRect(0,0,ST.vw,ST.vh);
  c.setTransform(P,0,0,P,ST.tx,ST.ty);c.drawImage(ST.ground,0,0);
  const vx0=-ST.tx/P-24,vy0=-ST.ty/P-40,vx1=vx0+ST.vw/P+48,vy1=vy0+ST.vh/P+80;
  /* 水面閃光 */
  for(const s of ST.spots){if(s[0]<vx0||s[0]>vx1||s[1]<vy0||s[1]>vy1)continue;const a=Math.sin(t/650+s[2]);if(a<.35)continue;c.fillStyle=a>.8?'#FFFFFF':'#BFE6FA';c.fillRect(s[0],s[1],a>.8?3:2,1)}
  pond(c,t,vx0,vy0,vx1,vy1);
  /* 門口提示 */
  if(ST.near){const p=doorPt(ST.near),a=.45+.35*Math.sin(t/220);c.fillStyle=`rgba(255,213,74,${a.toFixed(2)})`;c.fillRect(p[0]-9,p[1]-8,18,2);c.fillRect(p[0]-9,p[1]+6,18,2);c.fillRect(p[0]-9,p[1]-8,2,16);c.fillRect(p[0]+7,p[1]-8,2,16)}
  if(ST.tgt){const a=(t/300)%1;c.fillStyle=`rgba(255,255,255,${(1-a).toFixed(2)})`;const r=2+a*5;c.fillRect(ST.tgt[0]-r,ST.tgt[1]-1,r*2,1);c.fillRect(ST.tgt[0]-1,ST.tgt[1]-r/2,1,r)}
  /* 有高度的東西＋人物，依腳底前後排序 */
  const list=[];for(const s of ST.spr){if(s.wx>vx1||s.wy>vy1||s.wx+s.cv.width<vx0||s.wy+s.cv.height<vy0)continue;list.push([s.fy,0,s])}
  if(ST.fountain)list.push([(ST.fountain.y+3)*TS,1]);
  for(const k of ST.kids)if(k.x>vx0&&k.x<vx1&&k.y>vy0&&k.y<vy1)list.push([k.y,2,k]);
  const m=me();if(m.pet&&ST.trail.length){const q=ST.trail[0];list.push([q[1],3,q])}
  list.push([ST.py,4]);
  list.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  for(const it of list){const k=it[1];
    if(k===0){const s=it[2],a=SWAY[s.o.k]?Math.sin(t/1100+s.wx*.035+s.wy*.02):0,o=a>.72?1:a<-.72?-1:0;if(!o)c.drawImage(s.cv,s.wx,s.wy);else{const h=s.cv.height,m=h-16,w=s.cv.width;c.drawImage(s.cv,0,0,w,m,s.wx+o,s.wy,w,m);c.drawImage(s.cv,0,m,w,h-m,s.wx,s.wy+m,w,h-m)}}
    else if(k===1)T.drawFountain(c,ST.fountain.x,ST.fountain.y,t);
    else if(k===2){const kd=it[2],b=Math.sin(t/500+kd.ph)>.6?1:0;T.drawKid(c,kd.x,kd.y-b,{dir:kd.dir,fr:0,shirt:kd.shirt,hair:kd.hair,girl:kd.girl})}
    else if(k===3){const q=it[2];T.drawPet(c,m.pet,q[0],q[1],ST.moving?Math.floor(ST.step*2)%2:0,q[2])}
    else T.drawKid(c,ST.px,ST.py,{dir:ST.dir,fr:ST.moving?Math.floor(ST.step*2)%2:0,shirt:m.shirt,girl:m.girl})}
  sky(c,t,vx0,vy0,vx1,vy1);evening(c,t,vx0,vy0,vx1,vy1);c.setTransform(1,0,0,1,0,0)}

function step(dt){const W=api.WALK;let vx=W.joy.x,vy=W.joy.y;const k=W.keys;
  if(M2.home&&M2.home.isOpen())vx=vy=0;else{if(k.left)vx-=1;if(k.right)vx+=1;if(k.up)vy-=1;if(k.down)vy+=1}
  if(vx||vy){ST.path=null;ST.tgt=null}
  else if(ST.path&&ST.path.length){const p=ST.path[0],dx=p[0]-ST.px,dy=p[1]-ST.py,d=Math.hypot(dx,dy);
    if(d<1.5){ST.path.shift();if(!ST.path.length){ST.path=null;ST.tgt=null}}else{vx=dx/d;vy=dy/d}}
  const m=Math.hypot(vx,vy);ST.moving=m>.08;
  if(ST.moving){if(m>1){vx/=m;vy/=m}const sp=SPD*dt*(ST.path?1:Math.min(1,m*1.25)),ox=ST.px,oy=ST.py;
    let nx=ST.px+vx*sp;if(freeBox(nx,ST.py))ST.px=nx;let ny=ST.py+vy*sp;if(freeBox(ST.px,ny))ST.py=ny;
    if(Math.abs(vx)>Math.abs(vy))ST.dir=vx<0?2:3;else ST.dir=vy<0?1:0;
    const moved=Math.hypot(ST.px-ox,ST.py-oy);ST.step+=moved/9;
    if(ST.path){if(moved<sp*.2){ST.stuckT+=dt;if(ST.stuckT>.6){ST.path=null;ST.tgt=null}}else ST.stuckT=0}
    ST.trail.push([ST.px,ST.py,ST.dir===2?-1:1]);if(ST.trail.length>14)ST.trail.shift()}
  else if(!ST.trail.length)ST.trail.push([ST.px-12,ST.py,1]);
  /* 門口 */
  let best=null,bd=1e9;for(const d of ST.L.doors){const p=doorPt(d),dd=Math.hypot(ST.px-p[0],ST.py-p[1]-2);if(dd<bd){bd=dd;best=d}}
  ST.nearest=best;ST.nearestD=bd;ST.near=bd<15?best:null;
  ST.pos[ST.sid]=[ST.px,ST.py,ST.dir]}

function onDown(e){if(M2.home&&M2.home.isOpen())return;const cv=ST.cv,r=cv.getBoundingClientRect(),sc=cv.width/r.width;
  const wx=((e.clientX-r.left)*sc-ST.tx)/ST.P,wy=((e.clientY-r.top)*sc-ST.ty)/ST.P;
  /* 點到同學 */
  for(const k of ST.kids)if(Math.abs(wx-k.x)<8&&wy>k.y-22&&wy<k.y+2){openKid(k.id);return}
  /* 點到建築：走到門口；已經在門口就進去 */
  const tx=Math.floor(wx/TS),ty=Math.floor(wy/TS);
  for(const d of ST.L.doors){if(tx>=d.rx&&tx<d.rx+d.rw&&ty>=d.ry-1&&ty<d.ry+d.rh||Math.floor(d.dx)===tx&&Math.floor(d.dy)===ty){if(ST.near===d){enter();return}goToDoor(d.id);return}}
  walkTo(wx,wy);ST.dragAt=performance.now();try{cv.setPointerCapture(e.pointerId)}catch(_){}}
function onMove(e){if(!e.buttons||e.pointerType==='mouse'||performance.now()-(ST.dragAt||0)<120)return;ST.dragAt=performance.now();
  const cv=ST.cv,r=cv.getBoundingClientRect(),sc=cv.width/r.width;walkTo(((e.clientX-r.left)*sc-ST.tx)/ST.P,((e.clientY-r.top)*sc-ST.ty)/ST.P)}

function loop(t){if(!ST.cv||!ST.cv.isConnected||document.getElementById('walkCv')!==ST.cv){ST.raf=0;return}
  const dt=Math.min(.05,(t-(ST.last||t))/1000);ST.last=t;
  if(resize()){step(dt);camera();draw(t);placeTags();setBtn();if(t-ST.miniAt>180){ST.miniAt=t;drawMini()}}
  ST.raf=requestAnimationFrame(loop)}

function start(sid){api.WALK.near=null;api.WALK.nearest=null;
  if(!ST.L){ST.L=T.build();ST.ground=T.renderGround(ST.L,mk);ST.spots=T.waterSpots(ST.L);lifeInit()}
  if(ST.sid!==sid){ST.sid=sid;const p=ST.pos[sid]||(()=>{try{return JSON.parse(sessionStorage.getItem('m2pos-'+sid)||'null')}catch(e){return null}})();
    const ok=p&&freeBox(p[0],p[1]);ST.px=ok?p[0]:ST.L.spawn.x;ST.py=ok?p[1]:ST.L.spawn.y+2;ST.dir=ok?p[2]|0:0;ST.path=null;ST.tgt=null;ST.trail=[];ST.kids=[];ST.live=null;ST.liveAt=0;ST.liveN=0}
  const cv=document.getElementById('walkCv');if(!cv)return;ST.cv=cv;cv.hidden=false;
  const b3=document.getElementById('walk3d');if(b3)b3.hidden=true;const ld=document.getElementById('walkLoad');if(ld)ld.hidden=true;
  const cr=document.getElementById('walkCross');if(cr)cr.hidden=true;
  const tip=document.getElementById('walkTip');if(tip)tip.textContent='🚶 點地面就走過去・左下搖桿或方向鍵也可以・走到門口按「進入」';
  {const j=document.getElementById('walkJoy');if(j){j.querySelector('.l').textContent='◀';j.querySelector('.r').textContent='▶'}}
  const sec=cv.closest('.walk');if(sec){sec.classList.add('m2');const old=sec.querySelector('.m2-ov');if(old)old.remove() /* 載入中重畫過會連續啟動兩次：先清掉上一次的名牌，不然會有一疊卡在左上角 */}
  buildSprites();ST.lastBtn='';ST.ov=null;ST.tags={};ensureOv();if(ST.live)placeKids();else syncTags(true);setChip();
  cv.onpointerdown=onDown;cv.onpointermove=onMove;
  fetchLive(false);
  if(!ST.raf){ST.last=0;ST.raf=requestAnimationFrame(loop)}
  if(M2.home)M2.home.checkLv(sid)}
function stop(){if(ST.raf)cancelAnimationFrame(ST.raf);ST.raf=0;
  const sec=ST.cv&&ST.cv.closest('.walk');if(sec){sec.classList.remove('m2');const ov=sec.querySelector('.m2-ov');if(ov)ov.remove();const ch=sec.querySelector('.m2-chips');if(ch)ch.remove()}ST.tags={};ST.ov=null;if(ST.sid)try{sessionStorage.setItem('m2pos-'+ST.sid,JSON.stringify([Math.round(ST.px),Math.round(ST.py),ST.dir]))}catch(e){}
  const btn=document.getElementById('walkEnter');if(btn){for(const k of['mt','mgo','tu'])btn.dataset[k]=''}ST.lastBtn=''}
function leave(){stop();if(M2.home)M2.home.close()}

/* ---------- 公告板、同學卡、足跡清單 ---------- */
function modal(html,cls){return M2.home.modal(html,cls)}
function notices(){const st=api.stuById(ST.sid)||{},list=api.noticesFor(st.school||''),esc=api.esc;
  modal(`<div class="m2-head"><h3>📋 公告板</h3><button type="button" class="m2-x" data-act="m2Close" aria-label="關閉">✕</button></div>
   <div class="m2-body">${list.length?list.map(n=>`<div class="m2-note"><b>📢</b><div>${esc(n.text)}<small>老師公告・${esc(new Date(n.at||Date.now()).toLocaleDateString('zh-TW',{month:'numeric',day:'numeric'}))}</small></div></div>`).join(''):'<p class="m2-empty">目前沒有公告</p>'}</div>`,'m2-notice')}
function openKid(id){const k=ST.kids.find(x=>x.id===id),esc=api.esc,st=api.stuById(id)||{name:''},a=api.avatar(id);
  const where=k?(k.on?'現在在島上':'今天來過島上')+(k.subj?`・最近練${esc(k.subj)}`:''):'';
  modal(`<div class="m2-head"><h3>同學</h3><button type="button" class="m2-x" data-act="m2Close" aria-label="關閉">✕</button></div>
   <div class="m2-body m2-kidcard"><span class="m2-av" style="--av:${a.c}">${a.e}</span><div><b>${esc(st.name)}</b><small id="m2KidLv">讀取中…</small><small>${where}</small></div></div>
   <div class="m2-acts"><button type="button" class="m2-btn pri" data-act="m2Visit" data-id="${esc(id)}">⛵ 去看小島</button></div>`,'m2-kid');
  M2.home.peek(id).then(h=>{const el=document.getElementById('m2KidLv');if(el)el.textContent=h?`Lv${h.lv}・小島上有 ${h.pl.length} 樣裝飾`:'還沒有布置小島'})}
function footList(){const esc=api.esc;const rows=ST.kids.map(k=>`<button type="button" class="m2-row" data-act="m2Kid" data-id="${esc(k.id)}"><span class="dot ${k.on?'on':''}"></span><b>${esc(k.name)}</b><small>${k.on?'現在在島上':'今天來過'}${k.subj?'・最近練'+esc(k.subj):''}</small></button>`).join('');
  modal(`<div class="m2-head"><h3>👣 今天來過的同學</h3><button type="button" class="m2-x" data-act="m2Close" aria-label="關閉">✕</button></div>
   <div class="m2-body">${rows||'<p class="m2-empty">今天還沒有同學來過，你是第一個！</p>'}<p class="m2-tip">名單幾分鐘更新一次。綠點＝現在在島上。</p></div>`,'m2-foot')}

M2.map={start,stop,leave,enter,goTo:goToDoor,notices,openKid,footList,refresh:()=>{ST.meC=null;if(ST.cv&&ST.cv.isConnected&&ST.raf){buildSprites();syncTags(true);setChip()}},
  state:ST,_test:{bfs,walkTo,freeBox,step,doorPt,placeKids}};
M2.A=Object.assign(M2.A||{},{
  m2Kid:e=>{M2.home.close();openKid(e.dataset.id)},
  m2Foot:()=>{fetchLive(false);footList()},
  m2Visit:e=>M2.home.visit(e.dataset.id)});
M2.initMap=a=>{api=a};
})();
