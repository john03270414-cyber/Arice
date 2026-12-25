/* 動畫館（地理動畫、數學教學、自然教學）：播放器（動畫、旁白、字幕、先猜猜看、動手試、考考你）。
   - 每一部動畫寫在 geo/ep-*.js：GEO.add(id,{t 標題, c 主色, three 是不是立體臺灣, steps:[{s 旁白/字幕,d 最少幾秒,fx 音效}], cam, draw, lab 動手試, quiz 考考你})
   - 步驟可以加 ask:{o:['選項',…],a:正確的是第幾個}：旁白唸完會停下來讓小朋友先猜，猜完（或按下一段）才往下；v 是旁白跟字幕不一樣時要唸的字。
   - 字幕裡的 3/4、2又1/6 會自動變成直的分數，旁白會唸「4分之3」。
   - 畫面是「第幾步、這一步過了幾秒」算出來的，所以可以往前往後跳，不會亂掉。
   - 旁白用裝置內建的臺灣中文語音；沒有聲音的裝置照字數停留。
   - 放在學習島裡（embed=1）時，看完、答題的結果用 postMessage 傳給 island/index.html 存。 */
(function(){
'use strict';
const G=window.GEO=window.GEO||{};G.eps=G.eps||{};G.order=G.order||[];
G.add=(id,o)=>{o.id=id;if(!G.eps[id])G.order.push(id);G.eps[id]=o};
const $=s=>document.querySelector(s),esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* *關鍵字* → 螢光筆 */
const frac=s=>s.replace(/(?:(\d+)又)?(\d+)\/(\d+)/g,(m,w,a,b)=>`${w?'<span class="mx">'+w:''}<span class="fr" role="img" aria-label="${b}分之${a}"><i>${a}</i><i>${b}</i></span>${w?'</span>':''}`);const mark=s=>frac(esc(s).replace(/\*(.+?)\*/g,'<mark>$1</mark>'));const plain=s=>String(s).replace(/\*/g,'');
const cl=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const E={io:t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,out:t=>1-Math.pow(1-t,3),back:t=>1+2.3*Math.pow(t-1,3)+1.3*Math.pow(t-1,2),lin:t=>t};
Object.assign(G,{esc,mark,plain,cl,lerp,E});

/* ---------- 音效（合成，不用下載） ---------- */
const FX=(()=>{let c=null,bus=null,amb=null;const ac=()=>{try{if(!c){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}c=new C();bus=c.createGain();bus.gain.value=.55;const l=c.createDynamicsCompressor();bus.connect(l);l.connect(c.destination)}if(c.state!=='running')c.resume();return c}catch(e){return null}};
  const env=(g,n,a,d,v)=>{g.gain.setValueAtTime(.0001,n);g.gain.exponentialRampToValueAtTime(v,n+a);g.gain.exponentialRampToValueAtTime(.0001,n+a+d)};
  const tone=(f,t,d,v,ty,f2)=>{const x=ac();if(!x)return;const n=x.currentTime+t,o=x.createOscillator(),g=x.createGain();o.type=ty||'sine';o.frequency.setValueAtTime(f,n);if(f2)o.frequency.exponentialRampToValueAtTime(f2,n+d);env(g,n,.008,d,v);o.connect(g);g.connect(bus);o.start(n);o.stop(n+d+.1)};
  let nb=null;const noise=(t,d,f,q,v,f2,ty)=>{const x=ac();if(!x)return;if(!nb){nb=x.createBuffer(1,x.sampleRate*2,x.sampleRate);const a=nb.getChannelData(0);let l=0;for(let i=0;i<a.length;i++){const w=Math.random()*2-1;l=(l+.04*w)/1.04;a[i]=w*.5+l*6}}const n=x.currentTime+t,s=x.createBufferSource(),b=x.createBiquadFilter(),g=x.createGain();s.buffer=nb;s.loop=true;b.type=ty||'bandpass';b.frequency.setValueAtTime(f,n);if(f2)b.frequency.exponentialRampToValueAtTime(f2,n+d);b.Q.value=q;env(g,n,Math.min(.4,d*.3),d,v);s.connect(b);b.connect(g);g.connect(bus);s.start(n,Math.random());s.stop(n+d+.5)};
  const F={pop:()=>tone(520,0,.12,.22,'sine',880),tick:()=>tone(1200,0,.05,.08),ok:()=>[659,784,1047].forEach((f,i)=>tone(f,i*.08,.3,.2,'triangle')),no:()=>{tone(300,0,.2,.16,'triangle',220);tone(220,.14,.3,.14,'triangle',160)},star:()=>[784,988,1175,1568].forEach((f,i)=>tone(f,i*.09,.5,.16,'triangle')),
    whoosh:()=>noise(0,.55,500,1.2,.5,1800),wave:()=>noise(0,1.8,420,.6,.35,900),rumble:()=>{noise(0,1.8,70,.8,1.6,45,'lowpass');tone(48,0,1.4,.35,'sine',34)},rain:()=>noise(0,2.6,3800,.4,.16,3000,'highpass'),splash:()=>{noise(0,.5,1400,.7,.5,500);noise(.08,.4,700,.8,.3,300)},crack:()=>{noise(0,.16,1500,.7,.9,400);noise(.1,.3,300,.8,.8,90)},dig:()=>{noise(0,.12,900,.8,.6,400);noise(.28,.12,700,.8,.6,300)},bird:()=>[0,.16,.5].forEach(t=>tone(2300,t,.1,.06,'sine',3100)),bubble:()=>[0,.12,.26].forEach((t,i)=>tone(420+i*120,t,.1,.13,'sine',800+i*160)),horn:()=>{tone(196,0,.9,.16,'triangle');tone(247,0,.9,.12,'triangle')},ding:()=>tone(1319,0,.6,.16,'triangle')};
  return {on:true,unlock:ac,play(k){if(this.on&&F[k])try{F[k]()}catch(e){}}}})();
G.FX=FX;

/* ---------- 旁白 ---------- */
const V={on:true,v:null,tok:0,dead:false};try{V.on=localStorage.getItem('isl-geo-voice')!=='0'}catch(e){}
const SY=window.speechSynthesis;
function pickVoice(){if(!SY)return null;const L=SY.getVoices().filter(v=>/^zh[-_]?(TW|Hant)|^cmn[-_]Hant[-_]TW/i.test(v.lang));const sc=v=>(/premium|enhanced|natural|online|siri/i.test(v.name+v.voiceURI)?8:0)+(/hsiaochen|曉臻|meijia|美佳|mei-jia/i.test(v.name)?6:0)+(/google/i.test(v.name)?4:0)+(v.default?1:0);L.sort((a,b)=>sc(b)-sc(a));return V.v=L[0]||null}
if(SY){pickVoice();try{SY.addEventListener('voiceschanged',pickVoice)}catch(e){}}
/* 算式要唸成話：3/4 → 4分之3、× → 乘以 */
const spk=s=>plain(s).replace(/→/g,'，').replace(/（.*?）/g,'').replace(/(\d+)又(\d+)\/(\d+)/g,'$1又$3分之$2').replace(/(\d+)\/(\d+)/g,'$2分之$1').replace(/ ?× ?/g,'乘以').replace(/ ?÷ ?/g,'除以').replace(/ ?− ?/g,'減').replace(/ ?[+＋] ?/g,'加').replace(/ ?[=＝] ?/g,'等於').replace(/[()]/g,'，');G.spk=spk;
function speak(txt,done){hush();const tok=++V.tok;if(!V.on||!SY||V.dead)return false;let ended=false,began=false;const fin=ok=>{if(ended||tok!==V.tok)return;ended=true;clearTimeout(w1);clearTimeout(w2);done(ok)};
  const u=new SpeechSynthesisUtterance(spk(txt));u.lang='zh-TW';if(!V.v)pickVoice();if(V.v)u.voice=V.v;u.rate=.96;u.pitch=1.06;u.onstart=()=>{began=true};u.onend=()=>fin(true);u.onerror=e=>{if(e&&/not-allowed|synthesis|language|voice/.test(e.error||''))V.dead=true;fin(false)};
  const w1=setTimeout(()=>{if(!began){V.miss=(V.miss||0)+1;if(V.miss>1)V.dead=true;fin(false)}},2600),w2=setTimeout(()=>fin(true),txt.length*380+5000);V.u=u; /* 留著參照：有的瀏覽器會把講到一半的語音回收掉 */
  try{SY.speak(u)}catch(e){V.dead=true;fin(false)}return true}
function hush(){V.tok++;if(SY)try{SY.cancel()}catch(e){}}

/* ---------- 舞台 ---------- */
const ST={dm:1,cw:0,ch:0,k:1,vw:1600,vh:900,cv:null,g:null,gl:null,tags:{},seen:{}};let TW=null;
/* 標題照詞組換行，才不會從詞的中間斷開 */
const phr=t=>(String(t).replace(/(.{2})(為什麼|其實)/,'$1\n$2').match(/[^，：、？\n]+[，：、？]?/g)||[t]).map(x=>`<span>${esc(x)}</span>`).join('');
function fit(){const s=$('#stage'),r=s.getBoundingClientRect();if(!r.width)return;const dpr=Math.min(window.devicePixelRatio||1,r.width>900?1.75:2)*ST.dm;if(ST.sb!==r.bottom||ST.st!==r.top){ST.sb=r.bottom;ST.st=r.top;const y=document.documentElement.style;y.setProperty('--sb',r.bottom+'px');y.setProperty('--st',r.top+'px')}ST.cw=r.width;ST.ch=r.height;ST.k=r.height/900;ST.vw=r.width/ST.k;ST.vh=900;
  const W=Math.round(r.width*dpr),H=Math.round(r.height*dpr);for(const c of[ST.cv,ST.gl])if(c&&(c.width!==W||c.height!==H)){c.width=W;c.height=H}ST.px=H/900}
/* 動畫用的工具：A.p(第幾步,延遲,長度) 回傳 0~1；已經過去的步驟是 1、還沒到是 0 */
const A={t:0,ts:0,i:0,lab:false,v:{},p(k,dl,du,ez){if(this.lab||k<this.i)return 1;if(k>this.i)return 0;return (ez||E.io)(cl((this.ts-(dl||0))/(du||1),0,1))},
  now(k){return !this.lab&&this.i===k},fs(px){return Math.max(px,(ST.cw<620?13:15)/ST.k)},get k(){return ST.k},get x0(){return 800-ST.vw/2},get x1(){return 800+ST.vw/2},geo(lo,la,h){return TW.proj(lo,la,h)},get tw(){return TW},
  /* 紙標籤：key 相同就沿用同一個元素；o.p 出現的進度、o.dir 尖角方向（d 朝下指著點、u、l、r、n 沒有） */
  tag(key,x,y,txt,o){o=o||{};const p=o.p==null?1:o.p;ST.seen[key]=1;let e=ST.tags[key];if(p<=.01){if(e&&!e.hidden)e.hidden=true;return}
    if(!e){e=ST.tags[key]=document.createElement('div');e.className='tg n'+(o.cls?' '+o.cls:'');$('#tags').appendChild(e)}
    if(e._t!==txt){e.innerHTML=mark(txt).replace(/\n/g,'<br>');e._t=txt}if(o.c&&e._k!==o.c){e.style.setProperty('--c',o.c);e._k=o.c}e.hidden=false;
    const s=o.big||1,q=E.back(cl(p,0,1)),m=txt+ST.cw;if(e._m!==m){e._w=e.offsetWidth;e._h=e.offsetHeight;e._m=e._w?m:''}const w=(e._w||0)*s,h=(e._h||0)*s;let X=(x-this.x0)*ST.k,Y=y*ST.k,d=o.dir||'d';
    /* 不要超出畫面：左右的標籤放不下就改放上面，其他的往裡面推一點 */if(w&&o.cls!=='map'&&w<ST.cw-8){if((d==='l'&&X+12*s+w>ST.cw-2)||(d==='r'&&X-12*s-w<2))d='d';if(d!=='l'&&d!=='r')X=cl(X,w/2+4,ST.cw-w/2-4);const t=d==='d'?-(11*s+h):d==='u'?11*s:-h/2;if(Y+t<3)Y=3-t;else if(Y+t+h>ST.ch-3)Y=ST.ch-3-t-h}
    const cls='tg '+d+(o.cls?' '+o.cls:'');if(e._c!==cls){e.className=cls;e._c=cls}X=X.toFixed(1);Y=Y.toFixed(1);e.style.opacity=Math.min(1,p*2.2)*(o.a==null?1:o.a);e.style.transform=`translate(${X}px,${Y}px) translate(var(--tx),var(--ty)) scale(${(Math.max(.01,q)*s).toFixed(3)})`}};
G.A=A;
const P={ep:null,mode:'',run:false,last:0,raf:0,fxi:0,wait:0,vo:false,voDone:false,list:null,done:{}};G.P=P;
function sweep(){for(const k in ST.tags)if(!ST.seen[k]&&!ST.tags[k].hidden)ST.tags[k].hidden=true;ST.seen={}}
function clearTags(){$('#tags').innerHTML='';ST.tags={};ST.seen={}}
function frame(n){P.raf=requestAnimationFrame(frame);const dt=Math.min(.05,(n-(P.last||n))/1000)*(G.speed||1);/* speed 只有測試時用 */P.last=n;const ep=P.ep;if(!ep||P.err)return;fit();if(!ST.cw)return;
  /* 平板跑不動時（每秒不到 25 張），自動把畫面細緻度降一點 */const iv=n-(P.lt||n);P.lt=n;if(iv<250&&!document.hidden){P.fa=(P.fa||0)+iv;P.fn=(P.fn||0)+1;if(P.fn>=60){if(P.fa/P.fn>40&&ST.dm>.6)ST.dm*=.82;P.fa=P.fn=0}}
  const go=P.run||P.mode==='lab'||P.mode==='quiz'||P.mode==='end'||P.mode==='cover';if(go)A.t+=dt;if(P.run&&P.mode==='play')A.ts+=dt;
  if(P.mode==='play'&&P.run)tick();
  try{paint();if(P.mode==='lab')labSay()}catch(e){P.err=1;console.error('geo',ep.id,e);$('#cap').innerHTML='這部動畫暫時放不出來，請先看重點卡。'}}
function paint(){const ep=P.ep,g=ST.g;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,ST.cv.width,ST.cv.height);g.setTransform(ST.px,0,0,ST.px,-A.x0*ST.px,0);
  if(ep.three&&TW){const o=ep.cam(A);if(o){ST.gl.style.opacity=1;TW.draw(o,A.t,[ST.vw,900,800,450])}else ST.gl.style.opacity=0;if(!TW.ok&&o)return sweep()}
  g.save();ep.draw(g,A);g.restore();if(A.lab&&ep.lab&&ep.lab.over)ep.lab.over(g,A);sweep()}
G.paint=()=>{fit();paint()};
function tick(){const ep=P.ep,s=ep.steps[A.i],fx=s.fx||[];while(P.fxi<fx.length&&A.ts>=fx[P.fxi][0]){FX.play(fx[P.fxi][1]);P.fxi++}
  const need=P.vo?0:Math.max(2.2,plain(s.s).length*.2+1.1),ok=A.ts>=Math.max(s.d||0,need)&&(!P.vo||P.voDone);
  $('#bar').style.setProperty('--w',(ok?1:cl(A.ts/Math.max(s.d||0,need||plain(s.s).length*.24+.8),0,.98)).toFixed(3));
  if(ok&&s.ask&&P.asked!==A.i)return askUI();/* 先猜猜看：停在這裡等小朋友按 */
  if(ok){P.wait+=(G.speed||1)/60;if(P.wait>.55){if(A.i<ep.steps.length-1)step(A.i+1);else{P.run=false;finish()}}}}
function askUI(){if(P.ask===A.i)return;P.ask=A.i;const q=P.ep.steps[A.i].ask;$('#talk').classList.add('asking');$('#dots').innerHTML=`<span class="aqs">猜猜看</span>`+q.o.map((t,i)=>`<button type="button" class="aq" data-aq="${i}">${mark(t)}</button>`).join('');FX.play('pop')}
function askPick(i){if(P.ask!==A.i||P.asked===A.i)return;const q=P.ep.steps[A.i].ask,ok=i===q.a;P.asked=A.i;FX.play(ok?'ok':'tick');document.querySelectorAll('.aq').forEach((b,j)=>{b.disabled=true;b.classList.add(j===i?(ok?'ok':'pk'):'dim')});$('.aqs').textContent=ok?'猜對了！':'往下看就知道';P.wait=-.75}
function askOff(){P.ask=P.asked=null;$('#talk').classList.remove('asking')}
function step(i){const ep=P.ep;askOff();A.i=cl(i,0,ep.steps.length-1);A.ts=0;P.fxi=0;P.wait=0;caption(ep.steps[A.i].s);dots();if(P.run)talk();else{A.ts=Math.max(ep.steps[A.i].d||0,6)}post('step',{i:A.i})}
function talk(){P.voDone=false;P.vo=speak(P.ep.steps[A.i].v||P.ep.steps[A.i].s,ok=>{P.voDone=true;if(!ok)P.vo=false}) /* 沒唸成功就照字數停留 */}
function caption(h){const c=$('#cap');c.innerHTML=mark(h);c.classList.remove('in');void c.offsetWidth;c.classList.add('in')}
function dots(){const ep=P.ep;$('#dots').innerHTML=ep.steps.map((_,i)=>`<button type="button" data-go="${i}" class="${i<A.i?'past':i===A.i?'on':''}" aria-label="第 ${i+1} 段"${i===A.i?' aria-current="step"':''}><i></i></button>`).join('');$('#prev').disabled=A.i===0;$('#next').disabled=A.i===ep.steps.length-1&&!P.run}
function playBtn(){const b=$('#play');b.innerHTML=P.run?IC.pause:P.over?IC.again:IC.play;b.setAttribute('aria-label',P.run?'暫停':P.over?'重新播放':'播放')}
function play(){askOff();if(P.over){P.over=false;A.i=0;A.t=0}P.run=true;FX.unlock();const s=P.ep.steps[A.i];if(A.ts>=(s.d||0)||P.over===false&&A.ts>1)A.ts=0;P.fxi=0;P.wait=0;caption(s.s);dots();talk();playBtn()}
function pause(){P.run=false;hush();playBtn()}
function finish(){P.over=true;playBtn();dots();FX.play('star');P.seen=true;post('seen',{});tabs();const n=P.ep.lab?'lab':P.ep.quiz?'quiz':'';if(n){const b=$(`#tabs [data-tab=${n}]`);if(b)b.classList.add('hint')}
  $('#cap').innerHTML+=`<button type="button" class="nxt" data-tab="${n||'end'}">${n==='lab'?'換你動手試試看':n==='quiz'?'考考你':'看完了'}${IC.next}</button>`}
function post(ev,o){if(window.parent!==window)try{parent.postMessage(Object.assign({geo:1,ev,ep:P.ep&&P.ep.id},o),location.origin)}catch(e){}}

/* ---------- 圖示 ---------- */
const sv=(d,x)=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}${x||''}</svg>`;
const IC=G.IC={play:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.6c0-1 1.100-1.600 2-1.100l11 7.200c.8.5.8 1.600 0 2.100L9 20.500c-.9.600-2 0-2-1z" fill="currentColor"/></svg>',pause:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5.500" y="4" width="4.600" height="16" rx="1.600" fill="currentColor"/><rect x="13.900" y="4" width="4.600" height="16" rx="1.600" fill="currentColor"/></svg>',again:sv('<path d="M4.500 12a7.500 7.500 0 1 0 2.600-5.700"/><path d="M4 4v5h5"/>'),prev:sv('<path d="M15 5l-7 7 7 7"/>'),next:sv('<path d="M9 5l7 7-7 7"/>'),x:sv('<path d="M6 6l12 12M18 6L6 18"/>'),
  on:sv('<path d="M4 9.500v5h3.500L13 19V5L7.500 9.500z" fill="currentColor"/><path d="M16.500 9a4.500 4.500 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>'),off:sv('<path d="M4 9.500v5h3.500L13 19V5L7.500 9.500z" fill="currentColor"/><path d="M17 9.500l4.500 5M21.500 9.500l-4.500 5"/>'),film:sv('<rect x="3.500" y="5" width="17" height="14" rx="2.500"/><path d="M10 9.200v5.600l4.800-2.800z" fill="currentColor"/>'),hand:sv('<path d="M8.500 12.500V6a1.700 1.700 0 0 1 3.400 0v5m0-1.200a1.600 1.600 0 0 1 3.200 0V12m0-1a1.600 1.600 0 0 1 3.100.300V15a6 6 0 0 1-6 6c-2.800 0-4-1.300-5.300-3.400L5 14.600a1.600 1.600 0 0 1 2.700-1.700l.8 1.100"/>'),quiz:sv('<path d="M8.500 9a3.500 3.500 0 1 1 5 3.200c-1 .5-1.500 1.100-1.500 2.300"/><circle cx="12" cy="18.600" r=".8" fill="currentColor"/>'),check:sv('<path d="M5 12.500l4.500 4.500L19 7.500"/>')};

/* ---------- 三個分頁：看動畫、動手試、考考你 ---------- */
function tabs(){const ep=P.ep,T=[['play','看動畫',IC.film]];if(ep.lab)T.push(['lab','動手試',IC.hand]);if(ep.quiz)T.push(['quiz','考考你',IC.quiz]);const m=P.mode==='cover'?'play':P.mode==='end'?'quiz':P.mode;
  $('#tabs').innerHTML=T.map(([k,n,ic])=>`<button type="button" data-tab="${k}" class="${m===k?'on':''}" ${m===k?'aria-current="page"':''}>${ic}<span>${n}</span></button>`).join('')}
function mode(m){const ep=P.ep;hush();P.run=false;P.mode=m;A.lab=m==='lab';document.body.dataset.mode=m;tabs();$('#panel').innerHTML='';clearTags();
  if(m==='cover'){A.i=ep.poster==null?ep.steps.length-1:ep.poster;A.ts=8;$('#cover').hidden=false;$('#cover').innerHTML=`<div class="cvb"><div><h1>${phr(ep.t)}</h1><p>${esc(ep.sub||'')}</p></div><button type="button" class="big" id="go">${IC.play}開始看</button></div>`;return}
  $('#cover').hidden=true;askOff();
  if(m==='play'){P.over=false;A.i=0;A.ts=0;A.t=0;play()}
  if(m==='lab'){A.i=ep.steps.length-1;A.ts=99;A.v={};A.t=0;const L=ep.lab;(L.ctl||[]).forEach(c=>{if(c.k)A.v[c.k]=c.v==null?0:c.v});if(L.init)L.init(A.v,A);labUI()}
  if(m==='quiz'){A.i=ep.steps.length-1;A.ts=99;P.q={i:0,ok:0,pick:null};quizUI()}
  if(m==='end')endUI()}
function labUI(){const L=P.ep.lab;$('#panel').innerHTML=`<div class="lab"><div class="ltx"><b>${esc(L.t)}</b><span id="labSay" aria-live="polite"></span></div><div class="ctl ${L.cls||''}">${(L.ctl||[]).map((c,i)=>c.b?`<div class="seg" role="group">${c.b.map(([v,n])=>`<button type="button" data-lk="${c.k}" data-lv="${v}" class="${A.v[c.k]===v?'on':''}">${mark(n)}</button>`).join('')}</div>`:c.act?`<button type="button" class="abtn" data-lact="${c.act}">${esc(c.n)}</button>`:`<label class="sl"><span>${esc(c.n)}</span><input type="range" min="${c.a||0}" max="${c.z||1}" step="${c.s||.01}" value="${A.v[c.k]}" data-lr="${c.k}" aria-label="${esc(c.n)}"><em>${esc(c.l||'')}</em><em>${esc(c.r||'')}</em></label>`).join('')}</div></div>`;labSay()}
function labSay(){const e=$('#labSay');if(e){const t=P.ep.lab.say(A.v,A);if(e._t!==t){e._t=t;e.innerHTML=mark(t)}}}G.labSay=labSay;G.labUI=labUI;
function quizUI(){const Q=P.ep.quiz,q=P.q,it=Q[q.i];if(!q.ord||q.oi!==q.i){q.ord=it.o.map((_,i)=>i);if(!it.keep)for(let i=q.ord.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[q.ord[i],q.ord[j]]=[q.ord[j],q.ord[i]]}q.oi=q.i}
  const lk=q.pick!=null,ok=q.pick===it.a;$('#panel').innerHTML=`<div class="qz"><div class="qh"><span class="qn">第 ${q.i+1} 題，共 ${Q.length} 題</span><b>${mark(it.q)}</b></div><div class="qo">${q.ord.map(i=>`<button type="button" data-qa="${i}" ${lk?'disabled':''} class="${lk?(i===it.a?'ok':i===q.pick?'no':'dim'):''}"><span>${mark(it.o[i])}</span>${lk&&i===it.a?IC.check:''}</button>`).join('')}</div>${lk?`<div class="qe ${ok?'ok':'no'}"><p><b>${ok?'答對了！':'正確答案：'+mark(it.o[it.a])}</b>${mark(it.e)}</p><button type="button" class="nxt" data-qn="1">${q.i<Q.length-1?'下一題':'看結果'}${IC.next}</button></div>`:''}</div>`}
function endUI(){const Q=P.ep.quiz||[],ok=P.q?P.q.ok:0,all=ok===Q.length,nx=nextEp();$('#panel').innerHTML=`<div class="fin"><b>${all?'全部答對，這一部你看懂了！':`答對 ${ok} 題，共 ${Q.length} 題`}</b><div class="fa"><button type="button" class="ghost" data-tab="play">再看一次</button>${embed&&P.canPrac?`<button type="button" class="big" data-prac="1">去練這一課的題目${IC.next}</button>`:''}${nx?`<button type="button" class="${embed&&P.canPrac?'ghost':'big'}" data-ep="${nx}">下一部：${esc(G.eps[nx].t)}${IC.next}</button>`:''}</div></div>`}
function nextEp(){const sb=sbOf(P.ep.id),L=P.list&&P.list.includes(P.ep.id)?P.list.filter(x=>sbOf(x)===sb):G.order.filter(x=>sbOf(x)===sb),i=L.indexOf(P.ep.id);return i>=0&&i<L.length-1?L[i+1]:''}

/* ---------- 開啟、片單 ---------- */
let embed=false;
G.open=id=>{const ep=G.eps[id];if(!ep)return G.gallery();P.last_=id;$('#gal').hidden=true;$('#pl').hidden=false;P.ep=ep;P.err=0;P.over=false;P.seen=!!P.done[id];P.q=null;document.documentElement.style.setProperty('--ep',ep.c);$('#ttl').textContent=ep.t;$('#dots').innerHTML='';$('#cap').innerHTML='';A.t=0;
  $('#stage').classList.toggle('three',!!ep.three);clearTags();mode('cover');
  if(ep.three&&!TW){$('#load').hidden=false;mk3()}else $('#load').hidden=!(ep.three&&TW&&!TW.ok);
  if(ep.need){$('#load').hidden=false;ep.need().then(()=>{$('#load').hidden=true}).catch(()=>{$('#load').hidden=true})}
  if(!P.raf)P.raf=requestAnimationFrame(frame);post('open',{})};
function mk3(){const old=ST.gl,c=old.cloneNode(false);old.replaceWith(c);ST.gl=c;ST.cw=0;TW=G.tw=G.TW(c);TW.onswap=n=>{ST.gl=n;ST.cw=0};TW.ready.then(()=>{$('#load').hidden=true}).catch(()=>{$('#load').hidden=true;P.err=1;$('#cap').innerHTML='地圖沒有載入成功，請檢查網路後再打開一次。'});c.addEventListener('webglcontextlost',()=>setTimeout(()=>{if(P.ep&&P.ep.three)mk3();else TW=null},300))}
/* 主題：三科各自的片單（soc 社會、math 數學、sci 自然） */
G.SB={soc:{n:'社會',t:'地理動畫館',f:'地形：內政部 20 公尺網格數值地形模型。海岸線：內政部界線資料（taiwan-atlas）。世界底圖：Natural Earth。動畫是幫助理解的示意圖，大小和距離沒有照真的比例。',g:[['臺灣島和地形',['plates','rivers','landa','landb']],['四種海岸',['coast4','sand','cape','fault','coral','lagoon']],['開發和保護',['slope','sink','dam']],['山、田、海的寶藏',['farm','fish','mine','live','deer']],['地圖上的歷史',['sites','routes','hub','forts','early','ports']]]},
 math:{n:'數學',t:'數學動畫教室',f:'每一部都是：先猜猜看，再看圖，最後自己動手試。',g:[['分數',['mfadd','mfsub']],['算式',['mcalc','mquick','mtime']],['圖形和面積',['msym','mpara','mtri','mtrap']],['立體形體',['mcube','mprism']]]},
 sci:{n:'自然',t:'自然動畫教室',f:'動畫是幫助理解的示意圖，大小、距離和顏色沒有照真的比例。做實驗要有老師或大人陪。',g:[['水溶液',['sdiss','sacid','selec','srain']],['力',['sgrav','shill','sspring','stug','sfric']],['太陽和星星',['ssun','sseason','splanet','snorth','sstar4']],['燃燒和生鏽',['sburn','soxy','sfire','srust']]]}};
G.groups=G.SB.soc.g;const sbOf=id=>{for(const k in G.SB)if(G.SB[k].g.some(x=>x[1].includes(id)))return k;return 'soc'};G.sbOf=sbOf;
G.gallery=k=>{pause0();if(k)P.sb=k;else if(P.last_)P.sb=sbOf(P.last_);P.ep=null;$('#pl').hidden=true;const el=$('#gal');el.hidden=false;const B=G.SB[P.sb]||G.SB.soc,card=id=>{const e=G.eps[id];return `<button type="button" class="gc" data-ep="${id}" style="--ep:${e.c}"><img src="geo/thumb/${id}.webp" alt="" width="480" height="270" loading="lazy"><b>${esc(e.t)}</b><span>${esc(e.sub||'')}</span>${P.done[id]?`<i>${IC.check}看過了</i>`:''}</button>`};
  const gs=B.g.map(([t,ids])=>[t,ids.filter(x=>G.eps[x])]),all=gs.flatMap(x=>x[1]),L=(P.list||[]).filter(x=>all.includes(x)),n=L.filter(x=>P.done[x]).length,sec=(t,ids,m)=>ids.length?`<section><h2>${t}${m?`<small>${m}</small>`:''}</h2><div class="gr">${ids.map(card).join('')}</div></section>`:'';
  el.innerHTML=`<header><button type="button" class="ic" id="gx" aria-label="離開">${IC.x}</button><h1>${B.t}</h1>${P.all?`<nav class="gsb" aria-label="選一科">${Object.keys(G.SB).map(x=>`<button type="button" data-sb="${x}" class="${x===P.sb?'on':''}"${x===P.sb?' aria-current="page"':''}>${G.SB[x].n}</button>`).join('')}</nav>`:''}</header>${sec('你的課本有教',L,`看過 ${n} 部，共 ${L.length} 部`)}${L.length?sec('其他動畫',all.filter(x=>!L.includes(x))):gs.map(([t,ids])=>sec(t,ids)).join('')}<footer>${B.f}</footer>`;const at=!k&&P.last_&&el.querySelector(`[data-ep="${P.last_}"]`);if(at)at.scrollIntoView({block:'center'});else el.scrollTop=0};
function pause0(){P.run=false;hush();if(P.raf)cancelAnimationFrame(P.raf);P.raf=0;P.last=0}
function quit(){hush();if(embed)return post('quit',{});if(!$('#gal').hidden){if(history.length>1)history.back();else location.href='./';return}G.gallery()}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;FX.unlock();
  if(b.id==='go'){FX.play('pop');return mode('play')}
  if(b.id==='close'||b.id==='gx')return P.fromGal&&b.id==='close'?G.gallery():quit();
  if(b.id==='play'){return P.run?pause():play()}
  if(b.id==='prev'){FX.play('tick');P.over=false;const r=P.run;P.run=r;step(A.i-1);playBtn();return}
  if(b.id==='next'){FX.play('tick');step(A.i+1);playBtn();return}
  if(b.id==='vo'){V.on=!V.on;V.dead=false;V.miss=0;try{localStorage.setItem('isl-geo-voice',V.on?'1':'0')}catch(x){}voBtn();if(!V.on){hush();P.vo=false}else if(P.run)talk();return}
  if(d.aq!=null)return askPick(+d.aq);
  if(d.go!=null){FX.play('tick');P.over=false;step(+d.go);playBtn();return}
  if(d.tab){FX.play('tick');if(d.tab==='end')return quit();return mode(d.tab)}
  if(d.sb){FX.play('tick');return G.gallery(d.sb)}
  if(d.ep){FX.play('tick');P.fromGal=P.fromGal||!$('#gal').hidden;return G.open(d.ep)}
  if(d.prac){hush();return post('practice',{})}
  if(d.lk){A.v[d.lk]=isNaN(+d.lv)?d.lv:+d.lv;FX.play('pop');if(P.ep.lab.on)P.ep.lab.on(d.lk,A.v,A);b.parentNode.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));labSay();return}
  if(d.lact){if(P.ep.lab.act)P.ep.lab.act(d.lact,A.v,A);labSay();return}
  if(d.qa!=null){const q=P.q,it=P.ep.quiz[q.i];if(q.pick!=null)return;q.pick=+d.qa;const ok=q.pick===it.a;if(ok)q.ok++;FX.play(ok?'ok':'no');quizUI();return}
  if(d.qn){const q=P.q;if(q.i<P.ep.quiz.length-1){q.i++;q.pick=null;return quizUI()}post('quiz',{ok:q.ok,n:P.ep.quiz.length});P.done[P.ep.id]=1;if(q.ok===P.ep.quiz.length)FX.play('star');return mode('end')}});
document.addEventListener('input',e=>{const k=e.target.dataset&&e.target.dataset.lr;if(k){A.v[k]=+e.target.value;labSay()}});
document.addEventListener('keydown',e=>{if(!P.ep||/INPUT/.test(e.target.tagName))return;if(e.key==='ArrowRight'&&P.mode==='play')$('#next').click();else if(e.key==='ArrowLeft'&&P.mode==='play')$('#prev').click();else if(e.key==='Escape')$('#close').click()});
function voBtn(){const b=$('#vo');b.innerHTML=(V.on?IC.on:IC.off)+`<span>${V.on?'旁白開':'旁白關'}</span>`;b.setAttribute('aria-pressed',V.on)}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&P.run)pause()});window.addEventListener('pagehide',hush);
/* 舞台上的點擊：動手試用 */
function stagePt(e){const r=ST.cv.getBoundingClientRect();return [(e.clientX-r.left)/ST.k+A.x0,(e.clientY-r.top)/ST.k]}
G.boot=()=>{G.order=Object.values(G.SB).flatMap(b=>b.g.flatMap(x=>x[1])).filter(x=>G.eps[x]);const q=new URLSearchParams(location.search);P.sb=G.SB[q.get('sj')]?q.get('sj'):'soc';P.all=q.get('all')==='1';embed=q.get('embed')==='1'&&window.parent!==window;P.canPrac=q.get('prac')==='1';const L=(q.get('list')||'').split(',').filter(x=>G.eps[x]);P.list=L.length?L:null;(q.get('done')||'').split(',').forEach(x=>{if(x)P.done[x]=1});
  document.body.innerHTML=`<div id="pl" hidden><header><button type="button" class="ic" id="close" aria-label="離開">${IC.x}</button><b id="ttl"></b><nav id="tabs" aria-label="看動畫、動手試、考考你"></nav><button type="button" class="vo" id="vo"></button></header>
  <main><div id="stage"><canvas id="gl"></canvas><canvas id="cv"></canvas><div id="tags"></div><div id="load" hidden><i></i>地圖載入中</div><div id="cover" hidden></div></div>
  <div id="talk"><p id="cap" aria-live="polite"></p><div id="bar"><i></i></div><div id="ctrl"><button type="button" id="prev" aria-label="上一段">${IC.prev}</button><button type="button" id="play">${IC.play}</button><button type="button" id="next" aria-label="下一段">${IC.next}</button><div id="dots"></div></div></div><div id="panel"></div></main></div><div id="gal" hidden></div>`;
  ST.cv=$('#cv');ST.g=ST.cv.getContext('2d');ST.gl=$('#gl');voBtn();playBtn();
  ST.cv.addEventListener('pointerdown',e=>{if(P.mode==='play'){return P.run?pause():play()}const L=P.ep&&P.ep.lab;if(P.mode==='lab'&&L&&L.tap){L.tap(...stagePt(e),A.v,A);labSay();if(L.drag){A.v._d=stagePt(e);try{ST.cv.setPointerCapture(e.pointerId)}catch(x){}}}});
  ST.cv.addEventListener('pointermove',e=>{const L=P.ep&&P.ep.lab;if(P.mode==='lab'&&L&&L.drag&&A.v._d&&e.buttons){const p=stagePt(e);L.drag(p[0]-A.v._d[0],p[1]-A.v._d[1],A.v,A);A.v._d=p}});ST.cv.addEventListener('pointerup',()=>{if(A.v)A.v._d=null});
  const id=q.get('ep');if(id&&G.eps[id])G.open(id);else G.gallery()};
/* 測試、拍縮圖用：直接擺到某一步 */
G.pose=(id,i,ts,md)=>{if(!P.ep||P.ep.id!==id)G.open(id);if(P.raf)cancelAnimationFrame(P.raf);P.raf=0;mode(md||'play');P.run=false;hush();playBtn();if(!md||md==='play'){A.i=i;A.ts=ts;caption(P.ep.steps[i].s);dots()}A.t=ts+i*7;G.paint()};
G.stage=()=>ST;
})();
