/* 學習島「省電 2D」新畫面：航海圖（12/26 10:00 對學生開放；老師開「試玩新版本」可以先看）
   五科和四個小地方都是紙雕小島，全部在同一個畫面。點一座島，小船開過去就打開。
   省電：海和天空只畫一次；小船在開的時候才一格一格動，15 秒沒碰就整個停下來。
   只管畫面：進科目、題數、鎖不鎖都用 index.html 原本的（用 init 傳進來）。圖在 assets/ui/sea-*.webp（-n 是晚上）。
   改了這個檔或 sea.css，index.html 的 ?v= 要一起換。 */
window.SEA=(function(){
'use strict';
let X=null,S=null,A=null,esc=null,Q=null;
const SUBJ=[['國語','國語書屋','zh'],['數學','數學工坊','ma'],['英語','英語小屋','en'],['社會','社會博物館','so'],['自然','自然實驗室','sc']];
const IMW=340,IMH=278,BASE=226/IMH; /* 島圖的大小；BASE＝沙灘那條線在圖上的高度 */
const NIGHT=()=>{const d=new Date(),h=d.getHours()+d.getMinutes()/60;return h>=17.500||h<5.500};
const calm=()=>{try{return matchMedia('(prefers-reduced-motion:reduce)').matches}catch(e){return false}};
const IC={lock:'<svg class="sz-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.500" width="14" height="9.500" rx="2"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500"/></svg>'};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/* ---------- 每座島要顯示什麼 ---------- */
function places(sid){const L=SUBJ.map(([s,n,z])=>{const ss=X.subjState(sid,s),o={k:z,n,s,big:1,lock:ss.lock||''};let d=0,t=0;if(!ss.lock)ss.units.forEach(u=>{const q=X.unitSummary(sid,s,ss.pub,u);d+=q.c.done;t+=q.tot});o.d=d;o.t=t;
    o.sub=o.lock?IC.lock+(o.lock==='版本還沒設定'?'還沒設定版本':esc(o.lock)):d>=t&&t?'全部學會了':`<span class="sz-bar"><u style="width:${t?Math.max(d?4:0,d/t*100).toFixed(0):0}%"></u></span><span class="sz-num">學會 ${d}／${t} 題</span>`;return o});
  if(X.mapOn())L.push({k:'home',n:'我的小島',sub:'擺上自己的裝飾'});
  if(window.UI3){const g=X.stuDoc(sid).geo||{},n=Object.keys(g).filter(k=>g[k]&&g[k].n).length;L.push({k:'geo',n:UI3.eduOn()?'動畫館':'地理動畫館',sub:n?`看過 ${n} 部`:UI3.eduOn()?'社會、數學、自然':'24 部動畫'})}
  if(window.IDUEL&&IDUEL.visible(sid))L.push({k:'duel',n:'雙人決鬥場',sub:'跟同學比一場'});
  L.push({k:'star',n:'學習之星',sub:'看本週排名'});return L}

/* ---------- 排位置：橫的 3＋4＋2、直的 2＋3＋2＋2、很矮的 5＋4 ---------- */
function plan(W,H,t0,due,L){const P={},by=k=>L.find(p=>p.k===k),small=['home','geo','duel','star'].filter(by),up=.655,dn=.085;
  const set=(k,x,y,w)=>{if(by(k))P[k]={x:x*W,y,w}};let boat,hz,u,tiny=0;
  if(H<540&&W>H){const top=Math.max(t0+6,due?due.b+4:0),ph=30,ps=26,w2=Math.min(W*.118,110);u=Math.min(W/5.700,(H-top-ph-ps-14-(up+dn)*w2)/(up+dn));const y1=top+up*u,y2=H-8-ps-dn*w2;SUBJ.forEach((s,i)=>set(s[2],.1+.2*i,y1+(i%2?5:0),u));
    small.forEach((k,i)=>set(k,.070+.124*i,y2,w2));boat=[.555*W,H-24,60];hz=top+up*u*.42}
  else if(W/H>=1.080){const top=t0+18,ph=clamp(W*.052,46,62),ps=clamp(W*.042,38,48),bot=H-14,R=[.88,.64,1];
    u=Math.min(W*.232,(bot-top-2*ph-ps)/((up+dn)*(R[0]+R[1]+R[2])-.10),340);const free=Math.max(0,bot-top-2*ph-ps-(up+dn)*(R[0]+R[1]+R[2])*u),g=free/2.400;
    const y1=top+g*.40+up*u*R[0],y2=y1+dn*u*R[0]+ph+g+up*u*R[1],y3=bot-ph-dn*u;
    set('zh',.180,y1+u*.05,u*R[0]);set('ma',.5,y1,u*R[0]);set('en',.820,y1+u*.05,u*R[0]);
    const xs={4:[.085,.352,.648,.915],3:[.090,.5,.910],2:[.090,.910],1:[.5]}[small.length]||[];small.forEach((k,i)=>set(k,xs[i],y2-(xs[i]>.3&&xs[i]<.7?u*(small.length===4?.07:.10):-u*.05),u*R[1]));
    set('so',.235,y3,u);set('sc',.765,y3,u);boat=[.5*W,Math.min(y3-u*.02,H-118),u*.50];hz=y1-up*u*R[0]*.36}
  else{const top=Math.max(t0+6,due&&W*.26-W*.2<due.r?due.b+2:0),bot=H-(W<560?84:104);let ph=W<560?44:clamp(W*.07,50,62),ps=W<560?26:46;
    const ft=()=>(bot-top-3*ph-ps)/((up+dn)*3.640);let fit=ft();if(W<560&&fit<W*.36){tiny=1;ph=29;ps=25;fit=ft()}u=Math.min(W*.415,fit,330);const g=Math.max(0,(fit-u)*(up+dn)*3.640/3);const us=u*.64,step=(up+dn)*u+ph+g;
    const y1=top+up*u,y2=y1+step,y3=y2+step,y4=bot-ps-dn*us;
    set('zh',.255,y1,u);set('ma',.745,y1,u);set('en',.5,y2,u);set('so',.255,y3,u);set('sc',.745,y3,u);set('home',.135,y2+u*.10,us);set('star',.865,y2+u*.10,us);set('geo',.165,y4,us);set('duel',.835,y4,us);boat=W<560?[.5*W,bot-4,Math.min(u*.480,62)]:[.5*W,y4+4,u*.50];hz=y1-up*u*.36}
  return {P,boat,u,tiny,hz:clamp(hz,t0+18,H*.4)}}

/* ---------- 天空和海（只畫一次） ---------- */
function paper(g,c,f,sh,sy){g.save();g.shadowColor=sh===0?'transparent':g._n?'rgba(8,14,52,.38)':'rgba(16,62,80,.26)';g.shadowBlur=(sh==null?9:sh)*g._k;g.shadowOffsetY=(sy==null?-2:sy)*g._k;g.fillStyle=c;g.beginPath();f(g);g.fill();g.restore()}
const rnd=i=>{const v=Math.sin(i*127.1+3.700)*43758.5453;return v-Math.floor(v)};
function cloud(g,x,y,s,c){paper(g,c,q=>{q.arc(x-20*s,y-10*s,28*s,0,7);q.moveTo(x+42*s,y-14*s);q.arc(x+16*s,y-14*s,26*s,0,7);q.moveTo(x-24*s,y+4*s);q.arc(x-42*s,y+4*s,18*s,0,7);q.moveTo(x+62*s,y+2*s);q.arc(x+42*s,y+2*s,20*s,0,7);q.roundRect(x-58*s,y,118*s,21*s,10*s)},7*s,3*s)}
const mix=(a,b,t)=>{const h=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),p=h(a),q=h(b);return 'rgb('+p.map((v,i)=>Math.round(v+(q[i]-v)*t)).join()+')'};
function paint(cv,W,H,hz,sunX,night,dpr){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);const g=cv.getContext('2d');if(!g)return;g._k=dpr;g._n=night;g.setTransform(dpr,0,0,dpr,0,0);const z=clamp(W/1080,.55,1.500);
  const s=g.createLinearGradient(0,0,0,hz);if(night){s.addColorStop(0,'#2E3767');s.addColorStop(.500,'#7C6295');s.addColorStop(.860,'#EE9F81');s.addColorStop(1,'#F6C79A')}else{s.addColorStop(0,'#86CDE6');s.addColorStop(.650,'#C6E9EE');s.addColorStop(1,'#EAF6EC')}g.fillStyle=s;g.fillRect(0,0,W,hz+40);
  if(night)for(let i=0;i<W/16;i++){g.fillStyle=`rgba(255,246,214,${.300+.550*rnd(i+3)})`;g.beginPath();g.arc(rnd(i)*W,rnd(i+77)*hz*.620,(.800+rnd(i+9)*1.200)*Math.sqrt(z),0,7);g.fill()}
  const r=25*z,sy=hz-46*z;if(night){g.fillStyle='rgba(255,240,196,.180)';g.beginPath();g.arc(sunX,sy,r*1.650,0,7);g.fill();paper(g,'#FFF0BC',q=>q.arc(sunX,sy,r,0,7),5,1);g.fillStyle='#F3DA97';for(const[a,b,c]of[[-.300,-.200,.200],[.320,.180,.240],[-.120,.460,.130]]){g.beginPath();g.arc(sunX+a*r,sy+b*r,c*r,0,7);g.fill()}}
  else{g.fillStyle='rgba(255,243,208,.800)';g.beginPath();g.arc(sunX,sy,r*1.500,0,7);g.fill();paper(g,'#FFDF86',q=>q.arc(sunX,sy,r,0,7),5,1)}
  g.save();if(night)g.globalAlpha=.500;const cc=night?'#D9C4DC':'#FFFEFA',ch=Math.max(30,hz-92*z);for(const[x,y,k]of W/H<1.080?[[.090,.30,.52],[.900,.12,.60],[.420,.02,.42]]:[[.055,.26,.60],[.345,.30,.62],[.955,.20,.66],[.690,-.22,.44],[.415,-.30,.40]])cloud(g,x*W,ch+y*70*z,k*z,cc);g.restore();
  const hill=(c,h,f,p,sh)=>paper(g,c,q=>{q.moveTo(-20,hz+30);for(let x=-20;x<=W+20;x+=8){const v=x/z;q.lineTo(x,hz+3-(Math.max(0,Math.sin(v*f+p))*h+Math.max(0,Math.sin(v*f*2.300+p*3))*h*.34+4)*z)}q.lineTo(W+20,hz+30);q.closePath()},6,-1);
  hill(night?'#8A7199':'#B9DBCF',30,.0068,.600);hill(night?'#67608C':'#97C9B8',19,.0105,2.500);
  /* 一層一層的紙海浪：愈近顏色愈深 */
  const c0=night?'#7D7BAA':'#B7E1E2',c1=night?'#2A3A6E':'#3E9DB6',D=H-hz,N=clamp(Math.round(D/92),5,9);g.fillStyle=c0;g.fillRect(0,hz,W,D);
  const sea=g.createLinearGradient(0,hz,0,H);sea.addColorStop(0,c0);sea.addColorStop(1,mix(c0,c1,.500));g.fillStyle=sea;g.fillRect(0,hz,W,D);
  for(let i=1;i<=N;i++){const t=i/N,y=hz+D*Math.pow(i/(N+.600),1.180),a=(2.500+7*t)*z,f=(.0150-.0072*t)/z;paper(g,mix(c0,c1,t*.960),q=>{q.moveTo(-20,H+20);for(let x=-20;x<=W+20;x+=8)q.lineTo(x,y+Math.sin(x*f+i*2.100)*a+Math.sin(x*f*2.370+i*4.700)*a*.42);q.lineTo(W+20,H+20);q.closePath()},7+5*t,-2)}
  /* 太陽（月亮）的倒影和小浪花 */
  g.fillStyle=night?'rgba(255,226,170,.42)':'rgba(255,250,222,.62)';for(let i=0;i<9;i++){const y=hz+6*z+i*i*1.700*z+i*5*z;if(y>hz+D*.300)break;g.beginPath();g.ellipse(sunX+Math.sin(i*2.300)*5*z,y,(20-i*1.300+rnd(i)*8)*z,(1.500+i*.160)*z,0,0,7);g.fill()}
  g.strokeStyle=night?'rgba(214,220,255,.24)':'rgba(255,255,255,.52)';g.lineCap='round';const n=Math.round(W*D/21000);for(let i=0;i<n;i++){const t=(i+.500)/n,y=hz+D*(.050+.930*Math.pow(t,.800)),x=((i*.618034+.130)%1)*W,q=(.450+.750*t)*z,w=11*q;g.lineWidth=2.700*q;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+w*.500,y-8*q,x+w,y);g.quadraticCurveTo(x+w*1.500,y+8*q,x+w*2,y);g.quadraticCurveTo(x+w*2.500,y-8*q,x+w*3,y);g.stroke()}}

/* ---------- 畫面 ---------- */
const src=k=>`assets/ui/sea-${k}${Q.night?'-n':''}.webp`;
function build(sid,host){Q={sid,at:'',night:NIGHT(),L:[],P:{},el:document.createElement('div'),I:{},go:0,b:{x:0,y:0,f:1}};const el=Q.el;el.className='sz'+(Q.night?' night':'');
  el.innerHTML='<canvas class="sz-bg" aria-hidden="true"></canvas><svg class="sz-rt" aria-hidden="true"><path/></svg><div class="sz-is"></div><div class="sz-b" aria-hidden="true"><i class="sz-wk"></i><span class="sz-bb"><img class="sz-bk" src="assets/ui/sea-boat-b.webp" width="212" height="168" alt=""><span class="av"></span><img class="sz-bf" src="assets/ui/sea-boat-f.webp" width="212" height="62" alt=""></span><span class="sz-tip"></span></div>';
  host.appendChild(el);Q.bg=el.querySelector('.sz-bg');Q.path=el.querySelector('.sz-rt path');Q.box=el.querySelector('.sz-is');Q.boat=el.querySelector('.sz-b');
  el.addEventListener('pointerdown',e=>{wake();if(e.target.closest('.sz-i'))return;const r=el.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;ring(x,y);if(y>Q.hz+Q.b.w*.300)sail(clamp(x,Q.b.w*.4,Q.W-Q.b.w*.4),y,'')});
  el.addEventListener('click',e=>{const b=e.target.closest('.sz-i');if(b)tap(b.dataset.k)})}
function refresh(){const sid=Q.sid,L=Q.L=places(sid),td=X.todayPick(sid),box=Q.box;Q.td=td;
  const keep=new Set(L.map(p=>p.k));for(const k in Q.I)if(!keep.has(k)){Q.I[k].remove();delete Q.I[k]}
  L.forEach(p=>{let b=Q.I[p.k];if(!b){b=Q.I[p.k]=document.createElement('button');b.type='button';b.dataset.k=p.k;b.innerHTML=`<img width="${IMW}" height="${IMH}" alt="" decoding="async"><span class="sz-p"><b></b><span class="sz-s"></span></span><span class="sz-td" hidden>今天先練</span>`;const im=b.firstChild;im.onload=()=>b.classList.add('ok');im.src=src(p.k);if(im.complete&&im.naturalWidth)b.classList.add('ok');box.appendChild(b)}
    b.className='sz-i'+(b.classList.contains('ok')?' ok':'')+(p.big?' big':'')+(p.lock?' lock':'');b.querySelector('b').textContent=p.n;const s=b.querySelector('.sz-s');if(s.innerHTML!==p.sub)s.innerHTML=p.sub;b.querySelector('.sz-td').hidden=!(td&&p.s&&td.subj===p.s&&!p.lock);
    b.setAttribute('aria-label',p.n+(p.lock?'，'+p.lock:p.t?`，學會 ${p.d} 題，共 ${p.t} 題`:''))});
  const a=X.avatar(sid),av=Q.boat.querySelector('.av');av.style.setProperty('--av',a.c);if(av.innerHTML!==a.e)av.innerHTML=a.e;
  const tip=Q.boat.querySelector('.sz-tip');tip.textContent=innerWidth<560?'點一座小島出發':'點一座小島，船就開過去';tip.hidden=seen();btn()}
const seen=()=>{try{return localStorage.getItem('island-sea-tip')==='1'}catch(e){return true}};
function rc(e){if(typeof e==='string')e=document.querySelector(e);if(!e||e.hidden||!e.offsetWidth)return null;const r=e.getBoundingClientRect(),o=Q.el.getBoundingClientRect();return {l:r.left-o.left,r:r.right-o.left,t:r.top-o.top,b:r.bottom-o.top}}
/* 「今天先練」的牌子被左上角「救回錯題」擋到，就往右移一點 */
function tags(){const du=rc('.walk .walk-due');for(const k in Q.I){const t=Q.I[k].querySelector('.sz-td');t.style.removeProperty('--dx');const r=du&&rc(t);if(r&&r.l<du.r+8&&r.t<du.b+4&&r.b>du.t-4)t.style.setProperty('--dx',(du.r+10-r.l).toFixed(0)+'px')}}
function layout(force){if(!Q||!Q.el.isConnected)return;const el=Q.el,W=el.clientWidth,H=el.clientHeight;if(!W||!H)return;
  const tb=rc('.walk .walk-top'),du=rc('.walk .walk-due'),key=[W,H,Q.night,tb&&Math.round(tb.b),du&&Math.round(du.b),Q.L.map(p=>p.k).join()].join('|');if(key===Q.key&&!force)return tags();Q.key=key;Q.W=W;Q.H=H;const p=plan(W,H,tb?tb.b:12,du,Q.L);Q.P=p.P;Q.hz=p.hz;Q.home=p.boat;el.classList.toggle('tiny',!!p.tiny);
  el.style.setProperty('--u',(W<560?W/30:H<540?13.500:clamp(Math.max(W/72,p.u*.070),12.500,21)).toFixed(1)+'px');
  for(const k in p.P){const q=p.P[k],b=Q.I[k];if(!b)continue;const h=q.w*IMH/IMW;b.style.cssText=`left:${(q.x-q.w/2).toFixed(1)}px;top:${(q.y-h*BASE).toFixed(1)}px;width:${q.w.toFixed(1)}px;z-index:${Math.round(q.y)}`}
  paint(Q.bg,W,H,p.hz,W/H<1.080?W*.5:W*.660,Q.night,Math.min(window.devicePixelRatio||1,W*H>1.6e6?1.250:2));
  const rt=el.querySelector('.sz-rt');rt.setAttribute('viewBox',`0 0 ${W} ${H}`);
  Q.b.w=p.boat[2];Q.boat.style.width=Q.b.w.toFixed(1)+'px';Q.boat.style.setProperty('--bw',Q.b.w.toFixed(1)+'px');stopSail();const d=Q.at&&p.P[Q.at]?dock(Q.at):[p.boat[0],p.boat[1]];if(!(Q.at&&p.P[Q.at]))Q.at='';put(d[0],d[1],Q.at&&d[2]||1);tags()}
/* 船停在島的旁邊：左半邊的島停右邊、右半邊的島停左邊，名牌和島都不會被擋住 */
function dock(k){const q=Q.P[k],w=Q.b.w,s=q.x<Q.W*.5-2?1:-1;return [clamp(q.x+s*(q.w*.440+w*.360),w*.52,Q.W-w*.52),q.y+q.w*.035,-s]}
function put(x,y,f){const b=Q.b;b.x=x;b.y=y;if(f)b.f=f;Q.boat.style.transform=`translate(${(x-b.w/2).toFixed(1)}px,${(y-b.w*.960).toFixed(1)}px)`;Q.boat.style.zIndex=Math.round(y)+1;Q.boat.classList.toggle('lf',b.f<0)}
function stopSail(){if(Q.go)cancelAnimationFrame(Q.go);Q.go=0;Q.boat.classList.remove('go');Q.el.classList.remove('sail');Q.to=''}
/* 路線：先拉直線，碰到島就往外推，再把線磨順 */
function route(x0,y0,x1,y1){const n=26,p=[];for(let i=0;i<=n;i++){const t=i/n;p.push([x0+(x1-x0)*t,y0+(y1-y0)*t])}const B=Object.values(Q.P);
  for(let k=0;k<26;k++){for(let i=1;i<n;i++)for(const q of B){const rx=q.w*.420+Q.b.w*.300,ry=q.w*.130+Q.b.w*.100,dx=(p[i][0]-q.x)/rx,dy=(p[i][1]-q.y-q.w*.030)/ry,d=Math.hypot(dx,dy);if(d<1){const m=(1-d)*.500+.020,dn=dy>=-.150?1:-1;p[i][1]+=dn*m*ry;p[i][0]+=(dx<0?-1:1)*m*rx*.060}}
    for(let i=1;i<n;i++){p[i][0]+=((p[i-1][0]+p[i+1][0])/2-p[i][0])*.500;p[i][1]+=((p[i-1][1]+p[i+1][1])/2-p[i][1])*.500}}
  for(const q of p)q[1]=clamp(q[1],Q.hz+Q.b.w*.2,Q.H-6);return p}
function sail(x1,y1,k,done){stopSail();const b=Q.b,d0=Math.hypot(x1-b.x,y1-b.y);Q.at='';Q.to=k||'';if(d0<4||calm()){put(x1,y1,0);Q.at=k||'';btn();if(done)done();return}
  const p=route(b.x,b.y,x1,y1),len=[0];for(let i=1;i<p.length;i++)len.push(len[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));const tot=len[len.length-1],dur=clamp(tot/(Q.W*.60)*1000,420,1250),t0=performance.now();
  Q.path.setAttribute('d','M'+p.map(q=>q[0].toFixed(1)+' '+(q[1]-1).toFixed(1)).join('L'));Q.el.classList.add('sail');Q.boat.classList.add('go');btn();
  const step=now=>{if(!Q||!Q.el.isConnected){if(Q)Q.go=0;return}const t=clamp((now-t0)/dur,0,1),e=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2,L=e*tot;let i=1;while(i<p.length-1&&len[i]<L)i++;const u=(L-len[i-1])/Math.max(.001,len[i]-len[i-1]),x=p[i-1][0]+(p[i][0]-p[i-1][0])*u,y=p[i-1][1]+(p[i][1]-p[i-1][1])*u,vx=p[i][0]-p[i-1][0];put(x,y,Math.abs(vx)>.600?Math.sign(vx):0);
    if(t<1){Q.go=requestAnimationFrame(step);return}const to=Q.to;stopSail();Q.at=to;if(to&&Q.P[to])put(x1,y1,dock(to)[2]);btn();if(done)done()};Q.go=requestAnimationFrame(step)}
function tap(k){const p=Q.L.find(q=>q.k===k);if(!p)return;wake();X.SFX.tap();try{localStorage.setItem('island-sea-tip','1')}catch(e){}Q.boat.querySelector('.sz-tip').hidden=true;
  if(p.lock)return enter(k);if(Q.at===k&&!Q.go)return enter(k);const d=dock(k);sail(d[0],d[1],k,()=>{const me=Q;setTimeout(()=>{if(Q===me&&Q.at===k&&!Q.go&&Q.el.isConnected&&!Q.off)enter(k)},150)})}
function enter(k){const p=Q&&Q.L.find(q=>q.k===k);if(!p)return;
  if(p.s)return A.walkEnter({dataset:{s:p.s,f:'',m:p.lock||''}});if(k==='star')return A.walkLbOpen();if(k==='geo'||k==='duel')return A.walkEnter({dataset:{f:k}});
  if(k==='home'){const sid=Q.sid;X.m2Load().then(()=>{if(Q&&Q.sid===sid&&!Q.off&&S.view&&S.view.n==='stu')window.M2.home.open(sid)}).catch(()=>X.toast('小島打不開，看一下網路再試一次'))}}
function btn(){const b=document.getElementById('walkEnter');if(!b||!Q||Q.off)return;const td=Q.td,D=b.dataset;D.tu=D.go=D.s=D.f=D.m=D.mt=D.mgo='';if(td){b.hidden=false;D.tu=td.subj+'|'+td.uid;if(b.textContent!==td.txt)b.textContent=td.txt}else b.hidden=true}
function ring(x,y){if(calm()||y<Q.hz)return;const r=document.createElement('i');r.className='sz-rg';r.style.left=x+'px';r.style.top=y+'px';Q.el.appendChild(r);setTimeout(()=>r.remove(),700)}
function gulls(){if(!Q||calm()||Q.night||Q.gl||!Q.W)return;Q.gl=1;const me=Q,g=document.createElement('div');g.className='sz-gl';g.style.top=Math.max(70,Q.hz*.560).toFixed(0)+'px';g.innerHTML='<i></i><i></i><i></i>'.replace(/<i>/g,'<i><svg viewBox="-16 -10 32 14" aria-hidden="true"><path d="M-14 0Q-7 -10 0 0Q7 -10 14 0"/></svg>');Q.el.appendChild(g);g.addEventListener('animationend',e=>{if(e.target===g){g.remove();setTimeout(()=>{me.gl=0},25000)}})}
function wake(){if(!Q)return;if(Q.el.classList.contains('rest')||!Q.woke){Q.woke=1;gulls()}Q.el.classList.remove('rest');clearTimeout(Q.zz);Q.zz=setTimeout(()=>{if(Q)Q.el.classList.add('rest')},15000)}
/* 方向鍵：跳到那個方向最近的島，按 Enter 開過去 */
function key(k){if(!Q||Q.off)return false;const D={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1],a:[-1,0],d:[1,0],w:[0,-1],s:[0,1]}[k];if(!D)return false;const f=document.activeElement&&document.activeElement.closest&&document.activeElement.closest('.sz-i'),o=f?Q.P[f.dataset.k]:Q.b;let best='',bs=1e9;
  for(const n in Q.P){if(f&&f.dataset.k===n)continue;const q=Q.P[n],dx=q.x-o.x,dy=q.y-o.y,a=dx*D[0]+dy*D[1],c=Math.abs(dx*D[1])+Math.abs(dy*D[0]);if(a<12)continue;const s=a+c*2;if(s<bs){bs=s;best=n}}if(best)Q.I[best].focus();wake();return true}

/* ---------- 開始、結束 ---------- */
function start(sid){const host=document.getElementById('seaBox');if(!host)return false;const wk=host.closest('.walk');if(wk)wk.classList.add('sz-on');host.hidden=false;
  const n=NIGHT();if(Q&&(Q.sid!==sid||Q.night!==n)){const old=Q;teardown();if(old.sid===sid)Q=null}
  if(!Q||!Q.el){build(sid,host)}else if(Q.el.parentNode!==host)host.appendChild(Q.el);
  Q.off=false;refresh();layout();
  if(!Q.ro&&window.ResizeObserver){Q.ro=new ResizeObserver(()=>{const me=Q;cancelAnimationFrame(me.lr);me.lr=requestAnimationFrame(()=>{if(Q===me&&!me.off)layout()})});Q.ro.observe(Q.el)}
  clearInterval(Q.tm);Q.tm=setInterval(()=>{if(!Q||Q.off)return;if(!Q.el.isConnected)return stop();if(Q.night!==NIGHT())start(Q.sid)},60000);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(Q&&!Q.off)layout()});wake();return true}
function teardown(){if(!Q)return;clearInterval(Q.tm);clearTimeout(Q.zz);if(Q.go)cancelAnimationFrame(Q.go);if(Q.ro)Q.ro.disconnect();Q.el.remove();Q=null}
/* 離開學生首頁：先收起來，回來時船還停在剛剛那座島 */
function stop(){if(!Q||Q.off)return;Q.off=true;if(Q.go){const to=Q.to;stopSail();if(to&&Q.P[to]){Q.at=to;const d=dock(to);put(d[0],d[1],d[2])}}clearInterval(Q.tm);clearTimeout(Q.zz);const w=document.querySelector('.walk.sz-on');if(w)w.classList.remove('sz-on');const h=document.getElementById('seaBox');if(h)h.hidden=true}
return {init(o){X=o;({S,A,esc}=o)},start,stop,key,on:()=>!!Q&&!Q.off,_q:()=>Q}})();
