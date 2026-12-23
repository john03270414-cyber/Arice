/* 地理動畫：臺灣島的誕生、河川、五種地形（翰林 4-1；其他版本共用） */
(function(){
'use strict';
const G=window.GEO,U=G.U,{cl,lerp,E}=G,C=U.C;
/* ---------- 立體地圖共用 ---------- */
const mix=(a,b,t)=>{const o={};for(const k of['lo','la','d','pi','ya','z'])o[k]=lerp(a[k]||0,b[k]||0,t);return o};
/* 每一步一個鏡頭，換步時慢慢飛過去 */
const camAt=G.camAt=(A,L,du)=>{const i=Math.min(A.i,L.length-1);if(A.lab||i===0)return L[A.lab?L.length-1:0];return mix(L[i-1],L[i],E.io(cl(A.ts/(du||1.9),0,1)))};
G.camMix=mix;G.HOME={lo:120.95,la:23.50,d:735,pi:62,ya:0};
const wv=(A,k,i,o)=>A.p(k,i,o);
const RV={};const rvLL=(n)=>RV[n]||(RV[n]=G.tw.data.rivers[n].map(L=>L.map(G.tw.uv)));
/* 河川：p 從源頭流到海 */
G.river=(g,A,n,p,o)=>{if(!G.tw.ok||p<=.01)return;o=o||{};const L=rvLL(n);for(let i=L.length-1;i>=0;i--){const P=L[i].map(q=>G.tw.proj(q[0],q[1])),pp=i?cl(p*1.6,0,1):p,w=(o.w||7)*(i?.6:1);U.line(g,P,pp,{c:'rgba(10,50,80,.45)',w:w+4});U.line(g,P,pp,{c:o.c||'#3FA9F0',w});if(pp>=1&&o.flow!==0)U.line(g,P,1,{c:'rgba(255,255,255,.75)',w:w*.32,dash:[10,26],off:A.t*60})}};
const RALL=['淡水河','濁水溪','高屏溪','大甲溪','大安溪','烏溪','曾文溪','八掌溪','蘭陽溪','花蓮溪','秀姑巒溪','卑南溪','立霧溪','頭前溪','後龍溪','北港溪'];
/* 旁邊的小舞台：一張立起來的紙卡，裡面演一小段 */
G.card=(g,A,p,o,draw)=>{if(p<=.01)return;const w=o.w||620,h=o.h||470,x=o.x==null?1130:o.x,y=o.y==null?400:o.y,e=E.back(cl(p,0,1));g.save();g.globalAlpha=Math.min(1,p*2.5);g.translate(x,y+(1-e)*90);g.rotate((1-e)*.05+(o.r||0));g.scale(.8+.2*e,.8+.2*e);U.paper(g,C.w,c=>U.rr(c,-w/2-14,-h/2-14,w+28,h+28,22),{sh:26,sy:10});g.beginPath();U.rr(g,-w/2,-h/2,w,h,12);g.clip();g.translate(-w/2,-h/2);draw(g,w,h);g.restore()};
const bg=(g,w,h,a,b)=>{const k=g.createLinearGradient(0,0,0,h);k.addColorStop(0,a);k.addColorStop(1,b);g.fillStyle=k;g.fillRect(-2,-2,w+4,h+4)};G.bg=bg;
const hillP=(g,c,w,h,f)=>{U.paper(g,c,k=>{k.moveTo(-20,h+20);for(let x=-20;x<=w+20;x+=14)k.lineTo(x,f(x));k.lineTo(w+20,h+20);k.closePath()},{sh:8,sy:-2})};G.hillP=hillP;

/* ========== 1 臺灣島的誕生 ========== */
const upl=(x,q)=>{const d=(x-790)/250,m=Math.exp(-d*d),e=Math.exp(-Math.pow((x-1010)/85,2));return q*(m*395+e*150+m*(1-m*.4)*46*Math.sin(x*.047)*Math.min(1,q*1.5))};
function crust(g,A,q,o){o=o||{};const sh=q*70,sea=372;U.sky(g,A,'#BFE3E6','#F1F3DF',420);U.put(g,'cloud',300+Math.sin(A.t*.1)*30,130,.9,{a:.9});U.put(g,'cloud',1320-Math.sin(A.t*.08)*30,100,.7,{a:.9});
  const top=(x,j)=>560+j*70-upl(x,q)*(o.er||1)*(1-j*.155)+U.noise(x+j*300)*7;const xc=y=>905-sh*.3+(y-560)*-.42;
  const L=[['#E0A66C','#CE8F58','#B87A48','#9F643B','#825033'],['#9DB4B8','#829DA4','#6A878F','#54717B','#415C67']];
  /* 海先畫在後面，島會擋住它 */
  U.sea(g,A,sea,{am:6});
  for(const s of[0,1]){g.save();g.beginPath();if(s===0){g.moveTo(A.x0-40,-50);g.lineTo(xc(0),-50);g.lineTo(xc(920),920);g.lineTo(A.x0-40,920)}else{g.moveTo(A.x1+40,-50);g.lineTo(xc(0),-50);g.lineTo(xc(920),920);g.lineTo(A.x1+40,920)}g.clip();
    L[s].forEach((c,j)=>U.land(g,A,c,x=>top(s?x+0:x,j),{sh:7,sy:-2,st:12}));g.restore()}
  /* 山頂綠色、海面前景 */
  if(q>.35){g.save();g.beginPath();for(let x=A.x0-20;x<A.x1+20;x+=10)g.lineTo(x,top(x,0)-1);g.lineTo(A.x1+20,sea+6);g.lineTo(A.x0-20,sea+6);g.closePath();g.clip();g.beginPath();g.rect(A.x0-20,0,ST_w(A),sea+3);g.clip();g.lineWidth=34;g.strokeStyle=C.g2;g.beginPath();for(let x=A.x0-20;x<A.x1+20;x+=10)g.lineTo(x,top(x,0)+8);g.stroke();g.lineWidth=12;g.strokeStyle=C.g1;g.stroke();g.restore()}
  g.save();g.globalAlpha=.5;g.beginPath();g.rect(A.x0-20,sea,ST_w(A),600);g.clip();const k=g.createLinearGradient(0,sea,0,640);k.addColorStop(0,'rgba(79,169,188,.95)');k.addColorStop(1,'rgba(27,95,123,.75)');g.fillStyle=k;g.beginPath();for(let x=A.x0-20;x<A.x1+20;x+=12)g.lineTo(x,Math.min(sea+Math.sin(x*.021+A.t*.9)*4,top(x,0)));for(let x=A.x1+20;x>A.x0-20;x-=12)g.lineTo(x,top(x,0));g.closePath();g.fill();g.restore();
  /* 斷層線 */
  if(q>.02)U.line(g,[[xc(top(xc(560),0)),top(xc(560),0)+6],[xc(900),900]],1,{c:'rgba(40,30,30,.55)',w:5,dash:[4,12]});return {top,sea}}
const ST_w=A=>A.x1-A.x0+60;
G.add('plates',{t:'臺灣島怎麼長出來的',sub:'板塊擠壓、隆起和侵蝕',c:'#D9743A',three:true,poster:3,
steps:[{s:'很久很久以前，這裡是一片大海，還沒有臺灣島。',d:4,fx:[[.3,'wave']]},
 {s:'海底下有兩塊巨大的*板塊*：西邊是*歐亞板塊*，東邊是*菲律賓海板塊*。',d:6,fx:[[.8,'pop'],[2.4,'pop']]},
 {s:'兩個板塊一直*互相擠壓*，海底的岩層被擠得彎彎的，慢慢隆起來。',d:7,fx:[[.4,'rumble'],[3,'rumble']]},
 {s:'愈擠愈高，最後冒出海面，這就是*臺灣島*！',d:6,fx:[[.2,'rumble'],[2.6,'splash']]},
 {s:'板塊到今天還在推，所以臺灣*地震很多*，*中央山脈*和*海岸山脈*也還在往上長。',d:7,fx:[[.5,'rumble'],[2,'crack']]},
 {s:'那山為什麼沒有一直變高？因為風、雨水、河水和海浪一直在*侵蝕*，把山磨低。',d:8,fx:[[.4,'rain'],[3.5,'wave']]},
 {s:'一邊隆起、一邊侵蝕，就變成有*山地、丘陵、台地、盆地、平原*的臺灣。',d:7,fx:[[.4,'whoosh'],[1.8,'star']]}],
cam(A){if(A.lab||A.i<6)return null;const e=E.io(cl(A.ts/3.6,0,1));return {cam:mix({lo:121.2,la:23.2,d:560,pi:30,ya:-24},{lo:120.95,la:23.52,d:750,pi:60,ya:0},e),rise:.72+.28*e}},
draw(g,A){const lb=A.lab,q=lb?A.v.q:A.i<2?0:A.i===2?.36*A.p(2,.3,5.5):A.i===3?.36+.64*A.p(3,0,4):1;
  if(!lb&&A.i===6){const f=1-cl(A.ts/.9,0,1);if(f>0){g.globalAlpha=f;crust(g,A,1,{er:.8});g.globalAlpha=1}const L=[['mtn','山地',121.05,23.95,2,'#B8603C'],['hil','丘陵',120.93,24.55,2.5,'#6B9A4F'],['tab','台地',121.2,24.98,3,'#8E6BB0'],['bas','盆地',121.52,25.05,3.5,'#2F8FA6'],['pla','平原',120.35,23.45,4,'#C99A2E']];for(const[k,n,lo,la,t,c]of L){const p=A.geo(lo,la);A.tag(k,p[0],p[1],n,{p:A.p(6,t,.5),c,dir:lo>121.3?'l':'d'})}return}
  const shake=(!lb&&(A.i===2||A.i===4)&&Math.sin(A.t*46)*2.2*Math.max(0,Math.sin(A.t*1.6)))||0;g.save();g.translate(shake,shake*.6);
  const er=lb?(A.v.e?.66:1):A.i<5?1:1-.2*A.p(5,1.5,5);const R=crust(g,A,q,{er});
  /* 推力箭頭 */
  const pa=lb?q:A.i<2?0:1,wob=Math.sin(A.t*2.4)*10;if(pa>.03){U.arrow(g,1540+wob,700,1270+wob,700,{c:'#F2BE4A',w:44,p:Math.min(1,(lb?.35+pa*.65:A.p(2,.2,.7)))});U.arrow(g,70-wob,730,280-wob,730,{c:'#F2BE4A',w:34,p:Math.min(1,(lb?.35+pa*.65:A.p(2,.6,.7)))})}
  if(!lb&&A.i>=4&&A.i<5||lb&&!A.v.e&&q>.5){const u=Math.sin(A.t*2)*8;U.arrow(g,790,470+u,790,330+u,{c:C.w,w:26,p:lb?1:A.p(4,.8,.6)});if(!lb)U.arrow(g,1010,540+u,1010,440+u,{c:C.w,w:20,p:A.p(4,1.3,.6)})}
  const ero=lb?(A.v.e?1:0):A.i===5?1:0;if(ero&&q>.4){const a=lb?q:A.p(5,.2,1);U.put(g,'cloudr',690,66,1.05,{a});U.put(g,'cloudr',900,84,.85,{a});U.rain(g,A,600,980,100,x=>Math.min(R.top(x,0),R.sea),a);
    const P=[];for(let x=770;x>430;x-=16)P.push([x,R.top(x,0)-4]);U.line(g,P,A.lab?1:A.p(5,1,1.6),{c:'#3FA9F0',w:9});U.dots(g,A,P,16,{c:'#B87A48',r:6,a:lb?1:A.p(5,2,1),v:.16,j:4});
    A.tag('er',612,R.top(612,0)-4,'雨水、河水把土石沖走',{p:lb?1:A.p(5,2.2,.5),c:'#3FA9F0',dir:'r'})}
  g.restore();
  if(!lb){A.tag('sea',800,430,'以前是大海',{p:A.i===0?A.p(0,.8,.5):0,dir:'n',big:1.2});A.tag('eu',360,640,'歐亞板塊',{p:A.i>=1&&A.i<5?A.p(1,.8,.5):0,c:'#CE8F58',dir:'n',big:1.25});A.tag('ph',1230,620,'菲律賓海板塊',{p:A.i>=1&&A.i<5?A.p(1,2.4,.5):0,c:'#6A878F',dir:'n',big:1.25});
    A.tag('tw',790,R.top(790,0)-10,'臺灣島',{p:A.i===3?A.p(3,2.8,.6):0,big:1.35});A.tag('m1',760,R.top(760,0)-6,'中央山脈',{p:A.i===4?A.p(4,1.4,.5):0,dir:'r'});A.tag('m2',1015,R.top(1015,0)-6,'海岸山脈',{p:A.i===4?A.p(4,1.9,.5):0,dir:'l'});A.tag('up',790,520,'還在往上長',{p:A.i===4?A.p(4,2.6,.5):0,dir:'n'})}
  else{A.tag('h',790,R.top(790,0)-8,q<.12?'還在海底':R.top(790,0)>R.sea?'快要冒出來了':A.v.e?'山不會一直變高':'山愈來愈高！',{p:1,big:1.15})}},
lab:{t:'拉拉看：板塊用多大的力氣推？',ctl:[{k:'q',n:'板塊推擠',l:'輕輕推',r:'用力推',v:.55},{k:'e',b:[[1,'有侵蝕'],[0,'沒有侵蝕']],v:1}],say:v=>v.q<.3?'推得不夠，岩層還在海底。':v.e?'*隆起*和*侵蝕*同時進行，所以山的高度差不多。':'如果沒有風、雨和河水來*侵蝕*，山就會一直變高。'},
quiz:[{q:'臺灣島是哪兩個板塊擠出來的？',o:['歐亞板塊和菲律賓海板塊','太平洋板塊和印度板塊','南海板塊和歐亞板塊'],a:0,e:'西邊歐亞、東邊菲律賓海，兩個一擠，臺灣島就浮出海面。'},
 {q:'板塊一直在推，山為什麼沒有一直變高？',o:['旺盛的侵蝕作用把山磨低','板塊已經不動了','山被人搬走了'],a:0,e:'隆起讓山變高，侵蝕讓山變低，兩個一直在比賽。'},
 {q:'臺灣常常有地震，是因為什麼？',o:['板塊還在推擠、碰撞','海浪太大','下雨太多'],a:0,e:'板塊到今天都還在推，所以地震很多。'}]});

/* ========== 2 河川又短又陡 ========== */
const flat=G.HOME;
G.add('rivers',{t:'臺灣的河為什麼又短又陡',sub:'從三千公尺的山衝到大海',c:'#2F86C9',three:true,poster:4,
steps:[{s:'臺灣的高山集中在*中間和東邊*，最高的玉山有三千九百多公尺。',d:6,fx:[[.4,'whoosh'],[2.4,'pop']]},
 {s:'雨水落在山上，小溪聚成大河，一路*往大海流*。',d:7,fx:[[.2,'rain'],[2.6,'splash']]},
 {s:'可是臺灣島*又窄又長*，最寬的地方只有一百四十多公里，河水很快就到海邊了。',d:7,fx:[[.8,'whoosh']]},
 {s:'所以臺灣的河*坡度大、長度短*，水一下子就流光，*不容易蓄存*。',d:9,fx:[[.6,'pop'],[3,'splash']]},
 {s:'三條主要的河要記住：北部*淡水河*、中部*濁水溪*、南部*高屏溪*。',d:8,fx:[[.6,'pop'],[2.2,'pop'],[3.8,'pop']]},
 {s:'跟著濁水溪走一趟：*山地、丘陵、平原*，最後流進*大海*。',d:9,fx:[[.4,'whoosh'],[7,'wave']]}],
cam(A){if(A.i===3&&!A.lab)return {cam:mix(CR[2],CR[3],E.io(cl(A.ts/1.2,0,1))),dim:.6*A.p(3,0,.8)};if(!A.lab&&A.i===5){const e=E.io(cl(A.ts/8,0,1));return {cam:mix(mix(CR[4],{lo:121.02,la:23.86,d:330,pi:44,ya:-12},E.io(cl(A.ts/1.8,0,1))),{lo:120.42,la:23.82,d:330,pi:50,ya:-6},e)}}
  return {cam:camAt(A,CR),hl:{mtn:A.i===0&&!A.lab?A.p(0,.8,1.2):0},col:[.93,.55,.32],dim:A.i===0&&!A.lab?.55*A.p(0,.6,1):0}},
draw(g,A){const T=G.tw,lb=A.lab,on=k=>!lb&&A.i===k;if(on(0)){const p=A.geo(120.957,23.47);A.tag('yu',p[0],p[1],'玉山',{p:A.p(0,2.4,.5)})}
  const pr=lb?1:A.i<1?0:A.p(1,1,5,E.io);const main=['淡水河','濁水溪','高屏溪'];const foc=on(4)||on(5)||lb;
  if(on(1)){for(const[lo,la]of[[121.3,24.4],[120.9,23.6],[120.75,22.9]]){const p=A.geo(lo,la);U.put(g,'cloudr',p[0],p[1]-150,.8,{a:A.p(1,0,.5)*(1-A.p(1,5,1))});U.rain(g,A,p[0]-50,p[0]+60,p[1]-130,p[1]-10,A.p(1,.2,.5)*(1-A.p(1,4.6,1)))}}
  if(!on(3))for(const n of RALL){const m=main.includes(n),k=lb&&A.v.r===n;if(foc&&!m&&!lb)G.river(g,A,n,pr,{w:4,c:'rgba(63,169,240,.55)',flow:0});else if(on(5)&&n!=='濁水溪')G.river(g,A,n,1,{w:4,c:'rgba(63,169,240,.5)',flow:0});else G.river(g,A,n,pr,{w:k?13:m&&(foc)?11:6,c:k?'#FFD34D':m&&foc?'#2FA4FF':undefined})}
  if(on(2)){const p=A.geo(120.12,23.35),q=A.geo(121.5,23.35),e=A.p(2,.8,1);U.arrow(g,(p[0]+q[0])/2,p[1]+20,p[0],p[1]+20,{c:C.w,w:14,p:e});U.arrow(g,(p[0]+q[0])/2,p[1]+20,q[0],p[1]+20,{c:C.w,w:14,p:e});A.tag('w',(p[0]+q[0])/2,p[1]+20,'很窄：約一百四十公里',{p:A.p(2,1.4,.5),dir:'n'});const a=A.geo(121.9,25.25),b=A.geo(121.2,21.95),f=A.p(2,2.6,1);U.arrow(g,(a[0]+b[0])/2+90,(a[1]+b[1])/2,a[0]+90,a[1],{c:C.w,w:14,p:f});U.arrow(g,(a[0]+b[0])/2+90,(a[1]+b[1])/2,b[0]+90,b[1],{c:C.w,w:14,p:f});A.tag('l',(a[0]+b[0])/2+90,(a[1]+b[1])/2,'很長',{p:A.p(2,3,.5),dir:'n'})}
  if(on(3)){const p=A.p(3,.3,.8);G.card(g,A,p,{x:800,y:440,w:1080,h:640},(g,w,h)=>{bg(g,w,h,'#CDE9EC','#F3F4E0');
      const f1=x=>150+Math.pow(cl(x/960,0,1),.62)*120,f2=x=>x<390?390+Math.pow(cl(x/390,0,1),.75)*205:595;hillP(g,'#B8CFA0',w,h,f1);U.paper(g,'#4FA9BC',k=>{k.rect(960,268,200,70)},{sh:0});U.paper(g,'#E9F2EE',k=>k.rect(-20,330,w+40,12),{sh:0});
      g.fillStyle='#D9EEF0';g.fillRect(-10,338,w+20,400);hillP(g,'#7DB770',w,h,f2);U.paper(g,'#2F8FA6',k=>k.rect(390,592,800,80),{sh:0});
      const L1=[],L2=[];for(let x=0;x<=960;x+=20)L1.push([x,f1(x)-3]);for(let x=0;x<=390;x+=10)L2.push([x,f2(x)-3]);U.line(g,L1,A.p(3,.9,4.5,E.lin),{c:'#3FA9F0',w:13});U.line(g,L2,A.p(3,2.6,.9,E.lin),{c:'#2F86E0',w:16});U.dots(g,A,L2,14,{c:'#fff',r:5,v:.75,j:4,a:A.p(3,3.4,.4)});U.dots(g,A,L1,10,{c:'#fff',r:5,v:.05,j:3,a:A.p(3,4,.6)});U.put(g,'pine',70,200,.7);U.put(g,'pine',40,430,.8);U.put(g,'pine',130,478,.7);U.put(g,'home2',820,262,.7);U.put(g,'tree',610,250,.6)});
    A.tag('c1',930,205,'外國的大河：長、坡度緩，慢慢流',{p:A.p(3,1,.5),dir:'n'});A.tag('c2',860,640,'臺灣的河：短、坡度大，一下就到海',{p:A.p(3,2.6,.5),dir:'n',c:'#C8553D',big:1.1})}
  const nm={淡水河:[121.46,25.1,'l'],濁水溪:[120.42,23.85,'r'],高屏溪:[120.45,22.62,'r']};if(on(4))main.forEach((n,i)=>{const p=A.geo(nm[n][0],nm[n][1]);A.tag(n,p[0],p[1],n,{p:A.p(4,.6+i*1.6,.5),big:1.2,dir:nm[n][2]})});
  if(on(5)){[['山地',121.17,23.95,.8],['丘陵',120.72,23.81,2.9],['平原',120.42,23.83,4.9],['大海',120.12,23.86,6.8]].forEach(([n,lo,la,t],i)=>{const p=A.geo(lo,la);A.tag('z'+i,p[0],p[1],n,{p:A.p(5,t,.5),big:1.15})})}
  if(lb&&A.v.r){const L=rvLL(A.v.r)[0],q=L[Math.floor(L.length*.6)],p=A.geo(q[0],q[1]);A.tag('pk',p[0],p[1],A.v.r,{p:1,big:1.2})}},
lab:{t:'點一條河，看看它是誰',init(v){v.r=''},tap(x,y,v,A){let b='',bd=60;for(const n of RALL)for(const L of rvLL(n))for(const q of L){const p=G.tw.proj(q[0],q[1]),d=Math.hypot(p[0]-x,p[1]-y);if(d<bd){bd=d;b=n}}v.r=b;G.FX.play(b?'splash':'tick')},say:v=>RI[v.r]||(v.r?`*${v.r}*也是從山上流下來，又短又陡。`:'藍色的線都是河，點點看。')},
quiz:[{q:'臺灣的河川有什麼特色？',o:['坡度大、長度短','坡度緩、長度長','坡度緩、水很多'],a:0,e:'高山離海邊很近，河又短又陡，水不容易留住。'},{q:'流過臺北盆地的是哪一條河？',o:['淡水河','濁水溪','高屏溪'],a:0,e:'淡水河在北部，流過臺北盆地；濁水溪在中部、高屏溪在南部。'},{q:'河川從上游到下游，會依序經過什麼地方？',o:['山地→丘陵→平原→大海','平原→丘陵→山地→大海','丘陵→山地→平原→大海'],a:0,e:'水往低處流：由高到低，最後進大海。'}]});
const CR=[flat,flat,{lo:120.95,la:23.52,d:800,pi:70,ya:0},{lo:120.95,la:23.52,d:900,pi:66,ya:0},{lo:120.95,la:23.55,d:745,pi:62,ya:0},flat];
const RI={淡水河:'*淡水河*：在北部，流過*臺北盆地*。',濁水溪:'*濁水溪*：在中部，是臺灣*最長*的河。',高屏溪:'*高屏溪*：在南部，流過*屏東平原*。',蘭陽溪:'*蘭陽溪*：在宜蘭，沖出蘭陽平原。',秀姑巒溪:'*秀姑巒溪*：在東部，穿過*海岸山脈*流進太平洋。'};

/* ========== 3、4 五種地形 ========== */
const TI={mtn:['山地',[.93,.50,.30],'#B8603C'],hil:['丘陵',[.62,.86,.36],'#6B9A4F'],tab:['台地',[.80,.60,.95],'#8E6BB0'],bas:['盆地',[.35,.80,.95],'#2F8FA6'],pla:['平原',[1,.84,.36],'#C99A2E']};
const LEFT={lo:121.62,la:23.5,d:745,pi:62,ya:0};
/* 小舞台裡的四季林場、茶園、埤塘…… */
const VG=G.VG={
 taiping(g,w,h,t){const cut=U.ss(2.2,3.6,t),re=U.ss(5.2,7,t);bg(g,w,h,'#CDE6EA','#EFF3DC');hillP(g,'#8FB9A6',w,h,x=>170+U.noise(x*1.2)*34);hillP(g,'#5E9A76',w,h,x=>250+U.noise(x*1.1+80)*30);const f=x=>352+U.noise(x+30)*16;hillP(g,'#4C8558',w,h,f);
  for(let i=0;i<11;i++){const x=30+i*56,y=f(x)+8+(i%3)*24,s=.72+(i%3)*.12,c=cl(cut*11-i*.8,0,1),r=cl(re*11-i*.7,0,1);if(c>.6)U.put(g,'stump',x,y,s*.9,{a:1-r});if(c<1)U.put(g,'pine',x,y,s,{r:c*1.4,a:1-c});if(r>0)U.pop(g,'pine',x,y,s*.95,r)}
  if(t>2.4&&t<5.6){const x=lerp(-150,w+260,(t-2.4)/3.2);U.line(g,[[-20,h-36],[w+20,h-36]],1,{c:'#6E5A48',w:7});U.put(g,'loco',x,h-38,.85);U.put(g,'wagon',x-104,h-38,.95);U.put(g,'wagon',x-190,h-38,.95)}
  if(re>.3){U.pop(g,'kid',210,h-22,1.05,cl((t-6.2)*2,0,1));U.pop(g,'man',262,h-20,1.1,cl((t-6.5)*2,0,1));U.pop(g,'kid2',312,h-22,1,cl((t-6.8)*2,0,1));U.put(g,'cloud',430+Math.sin(t)*10,170,.8,{a:re*.8})}},
 beipu(g,w,h,t){bg(g,w,h,'#CDE6EA','#F4F3DC');U.put(g,'sun',520,80,.7);hillP(g,'#A9D08B',w,h,x=>210+Math.sin(x*.008+1)*60);const rows=5;for(let r=0;r<rows;r++){const y0=226+r*52,p=cl((t-.5-r*.35)*2,0,1),f=x=>y0+Math.sin(x*.008+1+r*.1)*(54-r*9);hillP(g,r%2?'#C79A62':'#B98A54',w,h,x=>f(x)+(1-p)*40);hillP(g,r%2?'#6FAE62':'#7DB770',w,h,x=>f(x)+13+(1-p)*40);for(let i=0;i<6;i++)U.pop(g,'tea',45+i*108+(r%2)*40,f(45+i*108+(r%2)*40)+15,.82,cl(p*2-1-i*.05,0,1))}
  U.pop(g,'manh',190,322,1.15,cl((t-3)*2,0,1));U.pop(g,'manh',430,374,1.2,cl((t-3.4)*2,0,1));U.pop(g,'kid',360,428,1.15,cl((t-4.4)*2,0,1));U.pop(g,'kid2',300,432,1.1,cl((t-4.8)*2,0,1))},
 pond(g,w,h,t){const fill=U.ss(3.8,5.2,t),eco=U.ss(6.6,8,t);bg(g,w,h,'#CDE6EA','#F4F3DC');hillP(g,'#A9D08B',w,h,x=>150+Math.sin(x*.004)*6);U.paper(g,'#96C47C',c=>c.rect(-10,196,w+20,400),{sh:0});const P=[[120,250,86,26],[330,240,70,20],[500,262,82,26],[210,340,116,34],[450,360,104,34],[90,425,80,24]];
  P.forEach(([x,y,a,b],i)=>{const p=cl((t-.4-i*.28)*1.8,0,1),bad=i===1||i===2||i===4,k=p*(bad?1-fill:1);if(p>0){U.paper(g,'#B98A54',c=>c.ellipse(x,y,a*p+9,b*p+7,0,0,7),{sh:5,sy:2});U.paper(g,bad&&fill>.5?'#C9A878':'#3F9DB5',c=>c.ellipse(x,y,a*p,b*p,0,0,7),{sh:0});if(k>.3){g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=3;g.beginPath();g.ellipse(x-a*.2,y-b*.1,a*.35,b*.25,0,.2,2.4);g.stroke()}}
    if(bad&&fill>.6)U.pop(g,i===4?'fac':i===2?'apt':'home2',x,y+12,i===4?.95:i===2?.72:.9,cl((t-4.7-i*.2)*2,0,1));if(!bad&&eco>0){U.pop(g,'tree',x-a*.9,y+4,.62,eco);U.pop(g,'bush',x+a*.85,y+8,.8,eco)}});if(eco>.4){U.pop(g,'kid',330,430,1.15,cl((t-7.4)*2,0,1));U.pop(g,'man',376,432,1.2,cl((t-7.7)*2,0,1))}},
 basin(g,w,h,t){bg(g,w,h,'#CDE6EA','#F4F3DC');const f=x=>{const u=(x-w/2)/(w/2);return 380-Math.pow(Math.abs(u),2.6)*230+U.noise(x*1.6)*10*Math.abs(u)};hillP(g,'#8FBFA0',w,h,x=>f(x)-46-U.noise(x*1.3)*14);hillP(g,'#7DB770',w,h,f);hillP(g,'#B98A54',w,h,x=>f(x)+34);hillP(g,'#9A6B46',w,h,x=>f(x)+74);const p=cl((t-1)*1.6,0,1);U.line(g,[[60,f(60)-10],[170,f(170)-10],[250,372],[360,376],[450,f(450)-8],[560,f(560)-10]],1,{c:'rgba(0,0,0,0)',w:1});U.arrow(g,70,120,70,200,{c:C.w,w:14,p});U.arrow(g,w-70,120,w-70,200,{c:C.w,w:14,p});for(let i=0;i<5;i++)U.pop(g,i%2?'home2':'apt2',210+i*46,384,.5+(i%2)*.12,cl((t-2-i*.2)*2,0,1))},
 port(g,w,h,t){bg(g,w,h,'#CDE6EA','#F6EBD2');hillP(g,'#9CC7A2',w,h,x=>190+U.noise(x)*30);const grow=U.ss(3,6,t);U.paper(g,'#C9B68A',c=>c.rect(-10,250,w+20,110),{sh:8,sy:-2});for(let i=0;i<6;i++){const a=cl((t-.4-i*.15)*2,0,1),b=cl(grow*8-i,0,1);if(b<1)U.pop(g,'house',60+i*98,300,.78,a,{a:1-b});if(b>0)U.pop(g,i%2?'apt2':'apt',60+i*98,300,.88,b)}for(let i=0;i<5;i++)U.pop(g,'apt',106+i*98,284,.7,cl(grow*10-5-i,0,1));U.sea(g,{x0:-20,x1:w+20,t},352,{am:4,b:h+20,gap:16});U.put(g,'junk',lerp(-90,170,U.ss(.6,3,t))+Math.sin(t)*3,412,.95,{});U.put(g,'junk',lerp(-300,420,U.ss(1,4,t)),430,1.05)},
 mrt(g,w,h,t){const on=U.ss(3.2,4.4,t);bg(g,w,h,on>.5?'#CDE9EC':'#D5D3C6','#F1EBDA');for(let i=0;i<7;i++)U.put(g,i%2?'apt2':'apt',44+i*88,250,1.02+(i%3)*.12);U.paper(g,'#7C8A8D',c=>c.rect(-10,330,w+20,160),{sh:6,sy:-2});U.line(g,[[-10,410],[w+10,410]],1,{c:'#F6F0DC',w:5,dash:[34,26]});const n=on>.5?3:7;for(let i=0;i<7;i++){const a=i<3?1:1-on;if(a<=.02)continue;const sp=on>.5?70:9,x=((i*102+t*sp)%(w+140))-70,y=i%2?448:388;const c=['#C8553D','#F2BE4A','#3F9DB5','#7DB770'][i%4];g.save();g.globalAlpha=a;U.paper(g,c,k=>{U.rr(k,x-34,y-20,68,22,8);U.rr(k,x-20,y-36,42,20,8)},{sh:5,sy:3});g.fillStyle='#26383D';g.beginPath();g.arc(x-19,y+3,8,0,7);g.arc(x+20,y+3,8,0,7);g.fill();if(on<.5){g.fillStyle='rgba(120,120,110,.45)';for(let k=0;k<3;k++){g.beginPath();g.arc(x-46-k*13,y-6-k*7-Math.sin(t*3+k)*3,7+k*3,0,7);g.fill()}}g.restore()}
  if(on>0){U.paper(g,'#C3CDCB',c=>c.rect(-10,262-(1-on)*0+(1-on)*-300,w+20,16),{sh:8,sy:4});for(let i=0;i<4;i++)U.paper(g,'#AEBBB9',c=>c.rect(70+i*160,(1-on)*-300+276,20,66),{sh:4,sy:2});const x=lerp(-260,w+500,((t-4)%4.4)/4.4);if(t>4){U.put(g,'mrt',x,262,1.25);U.put(g,'mrt',x-256,262,1.25)}}},
 cane(g,w,h,t){const a=U.ss(3.4,4.6,t),b=U.ss(6.4,7.2,t);bg(g,w,h,'#CDE6EA','#F8EFD0');U.put(g,'sun',90,80,.72);hillP(g,'#A9D08B',w,h,x=>232);U.paper(g,'#C99A5E',c=>c.rect(-10,300,w+20,200),{sh:6,sy:-2});if(a<1)U.put(g,'fac',470,252,1.05,{a:1-a});for(let r=0;r<2;r++)for(let i=0;i<9;i++){const x=36+i*68+(r?30:0),y=366+r*66;if(a<1)U.pop(g,'cane',x,y,.95,cl((t-.3-i*.08-r*.3)*2,0,1)*(1-a));if(a>0){U.pop(g,'tree',x,y,.88,cl(a*9-i*.7,0,1));for(const[dx,dy]of[[-18,-54],[12,-66],[22,-44]])U.pop(g,'wax',x+dx,y+dy,.62,cl(a*9-i*.7-.8,0,1))}}
  if(b>0){U.pop(g,'kid',120,452,1.15,b);U.pop(g,'kid2',172,454,1.1,b);U.pop(g,'man',470,456,1.2,b);for(let i=0;i<8;i++){const x=40+i*76;U.paper(g,['#E98A3A','#3F9DB5','#F2BE4A','#D8465A'][i%4],c=>{c.moveTo(x-20,150+Math.sin(i)*8);c.lineTo(x+20,150+Math.sin(i)*8);c.lineTo(x,186*b);c.closePath()},{sh:4,sy:2})}U.line(g,[[0,150],[w,150]],b,{c:'#6E5A48',w:3})}}
};
const hl=(k,p)=>({hl:{[k]:p},col:TI[k][1],dim:.62*p});
G.add('landa',{t:'山地、丘陵、台地',sub:'高的地方，人們怎麼利用？',c:'#7E9B45',three:true,poster:3,
steps:[{s:'臺灣有五種主要的地形。先看比較高的三種：*山地、丘陵、台地*。',d:6,fx:[[.4,'whoosh'],[1.8,'pop'],[2.6,'pop'],[3.4,'pop']]},
 {s:'*山地*在中央和東部。這裡是河川的*發源地*，資源很多。',d:6,fx:[[.4,'whoosh']]},
 {s:'宜蘭*太平山*以前是林場。民國80年*禁止砍伐天然林*，後來變成*國家森林遊樂區*。',d:9.5,fx:[[2.6,'dig'],[3.4,'horn'],[6.4,'bird']]},
 {s:'*丘陵*也有起伏，但坡度比山地緩，*排水好*。',d:6,fx:[[.4,'whoosh']]},
 {s:'新竹*北埔*把山坡做成一層一層的*階梯式茶園*，現在還能去體驗採茶。',d:8,fx:[[.8,'pop'],[1.6,'pop'],[4.4,'bird']]},
 {s:'*台地*高高的，頂部平平的，可是*取水不容易*。',d:6,fx:[[.4,'whoosh']]},
 {s:'所以*桃園台地*挖了很多*埤塘*存水。後來有些被填平蓋工廠和房子，現在要好好保護。',d:10,fx:[[.8,'dig'],[4,'dig'],[7.2,'bird']]}],
cam(A){const i=A.lab?9:A.i,L=[flat,LEFT,{lo:122.12,la:24.42,d:470,pi:52,ya:-8},LEFT,{lo:121.66,la:24.66,d:430,pi:54,ya:-4},LEFT,{lo:121.80,la:24.92,d:400,pi:56,ya:-4}];if(A.lab)return {cam:flat,hl:A.v.hl?{[A.v.hl]:1}:{},col:A.v.hl?TI[A.v.hl][1]:[1,1,1],dim:A.v.hl?.55:0};
  const k={1:'mtn',2:'mtn',3:'hil',4:'hil',5:'tab',6:'tab'}[i];return Object.assign({cam:camAt(A,L)},k?hl(k,i%2?A.p(i,.5,1):.75):{hl:{}})},
draw(g,A){if(A.lab)return find(g,A);const i=A.i,at=(k,lo,la,n,t,o)=>{const p=A.geo(lo,la);A.tag(k,p[0],p[1],n,Object.assign({p:A.p(i,t,.5)},o))};
  if(i===0){at('a',121.1,23.9,'山地',1.8,{c:TI.mtn[2],big:1.2});at('b',120.9,24.6,'丘陵',2.6,{c:TI.hil[2],big:1.2});at('c',121.18,24.98,'台地',3.4,{c:TI.tab[2],big:1.2})}
  if(i===1){at('a',121.05,23.7,'山地',1,{c:TI.mtn[2],big:1.3});if(A.ts>1.6)for(const n of['濁水溪','大甲溪','高屏溪','蘭陽溪'])G.river(g,A,n,A.p(1,1.8,2.4),{w:5})}
  if(i===2){at('a',121.53,24.49,'太平山',.8,{c:TI.mtn[2]});G.card(g,A,A.p(2,.4,.7),{x:1110,y:430},(g)=>VG.taiping(g,620,470,A.ts-.6));A.tag('s1',1110,712,A.ts<3?'以前：滿山的大樹':A.ts<5.8?'林場時期：砍樹、用火車運走':'現在：國家森林遊樂區',{p:A.p(2,1,.4),dir:'n',c:TI.mtn[2]})}
  if(i===3)at('a',120.93,24.55,'丘陵',1,{c:TI.hil[2],big:1.3});
  if(i===4){at('a',121.06,24.70,'新竹北埔',.8,{c:TI.hil[2]});G.card(g,A,A.p(4,.4,.7),{x:1110,y:430},(g)=>VG.beipu(g,620,470,A.ts-.5));A.tag('s1',1110,712,A.ts<4.6?'階梯式茶園':'體驗採茶的休閒農業',{p:A.p(4,1.4,.4),dir:'n',c:TI.hil[2]})}
  if(i===5)at('a',121.18,24.98,'桃園台地',1,{c:TI.tab[2],big:1.3});
  if(i===6){at('a',121.18,24.98,'桃園台地',.6,{c:TI.tab[2]});G.card(g,A,A.p(6,.4,.7),{x:1110,y:430},(g)=>VG.pond(g,620,470,A.ts-.5));A.tag('s1',1110,712,A.ts<4.2?'挖埤塘存水灌溉':A.ts<7?'有些被填平，蓋工廠和房子':'保護埤塘的生態',{p:A.p(6,1.2,.4),dir:'n',c:TI.tab[2]})}},
lab:{t:'找找看：在地圖上點出來',init(v){v.L=['mtn','tab','hil'];v.n=0;v.hl='';v.m=0;v.x=null},tap:ftap,say:fsay},
quiz:[{q:'到處都是「埤塘」的，是哪一種地形？',o:['台地','山地','平原'],a:0,e:'台地地勢高、取水不容易，所以挖埤塘存水。'},{q:'茶樹排成一層一層的階梯，最可能在哪裡？',o:['丘陵','盆地','台地'],a:0,e:'丘陵坡度較緩、排水好，適合種茶。'},{q:'太平山從林場變成什麼？',o:['國家森林遊樂區','工業區','茶園'],a:0,e:'民國80年禁伐天然林，林業沒落後轉型。'}]});
/* 找地形小遊戲 */
function ftap(x,y,v){if(v.n>=v.L.length||v.w)return;const r=G.tw.pick(x,y),k=v.L[v.n];v.x=[r.lo,r.la];if(r.cls===k){v.ok=1;v.hl=k;v.m=1;v.w=1;G.FX.play('ok');setTimeout(()=>{v.w=0;v.n++;v.hl='';v.m=0;v.x=null;G.labSay()},2100)}else{v.m=2;v.got=r.cls;v.hl=(v.miss=(v.miss||0)+1)>1?k:'';G.FX.play('no')}}
function fsay(v){if(v.n>=v.L.length)return '全部找到了，好厲害！';const n=TI[v.L[v.n]][0];return v.m===1?`答對了！這裡是*${n}*。`:v.m===2?(v.hl?`亮起來的地方才是*${n}*，點點看。`:v.got==='sea'?'那裡是大海喔，再找找。':`那裡是${TI[v.got][0]}，再找找*${n}*。`):`請在地圖上點出*${n}*。`}
function find(g,A){const v=A.v;if(v.x){const p=A.geo(v.x[0],v.x[1]);U.put(g,'pin',p[0],p[1],1)}if(v.m===1){const p=A.geo(v.x[0],v.x[1]);A.tag('f',p[0],p[1]-58,TI[v.L[v.n]]?TI[v.L[v.n]][0]:'',{p:1,big:1.2})}}

G.add('landb',{t:'盆地和平原',sub:'低平的地方，人最多',c:'#2F8FA6',three:true,poster:3,
steps:[{s:'*盆地*四周高、中間低平，像一個大臉盆。',d:6.5,fx:[[.4,'whoosh'],[2.6,'pop']]},
 {s:'*臺北盆地*有*淡水河*流過。以前靠*河港*做生意，人愈來愈多。',d:8,fx:[[1,'wave'],[4,'pop']]},
 {s:'汽車、機車太多，塞車又有*汙染*，政府就蓋了*捷運*。',d:8.5,fx:[[1,'horn'],[4.6,'whoosh']]},
 {s:'*平原*地勢平坦、水源充足，在河川的下游，是種田的好地方。',d:6.5,fx:[[.4,'whoosh']]},
 {s:'*屏東平原*以前種*甘蔗*做糖。糖業沒落後改種*蓮霧*，還辦農業博覽會。',d:9.5,fx:[[.6,'pop'],[4.2,'pop'],[7,'star']]},
 {s:'東部的*花東縱谷平原*，夾在*中央山脈*和*海岸山脈*中間，種出有名的*池上米*。',d:9,fx:[[.4,'whoosh'],[4.6,'pop']]}],
cam(A){if(A.lab)return {cam:flat,hl:A.v.hl?{[A.v.hl]:1}:{},col:A.v.hl?TI[A.v.hl][1]:[1,1,1],dim:A.v.hl?.55:0};const i=A.i,L=[{lo:121.72,la:24.55,d:620,pi:58,ya:0},{lo:121.98,la:25.02,d:330,pi:54,ya:0},{lo:121.98,la:25.02,d:330,pi:54,ya:0},LEFT,{lo:121.24,la:22.66,d:430,pi:56,ya:0},{lo:121.36,la:23.32,d:300,pi:42,ya:8}];const k={0:'bas',1:'bas',2:'bas',3:'pla',4:'pla',5:'pla'}[i];return Object.assign({cam:camAt(A,L,i===5?2.6:1.9)},hl(k,i===0||i===3?A.p(i,.5,1):.7))},
draw(g,A){if(A.lab)return find(g,A);const i=A.i,at=(k,lo,la,n,t,o)=>{const p=A.geo(lo,la);A.tag(k,p[0],p[1],n,Object.assign({p:A.p(i,t,.5)},o))};
  if(i===0){at('a',121.52,25.05,'臺北盆地',1,{c:TI.bas[2]});at('b',120.68,24.15,'臺中盆地',1.5,{c:TI.bas[2]});at('c',120.96,23.97,'埔里盆地',2,{c:TI.bas[2],dir:'l'});G.card(g,A,A.p(0,2.4,.7),{x:1150,y:470,w:560,h:430},g=>VG.basin(g,560,430,A.ts-2.6));A.tag('s',1150,726,'四周高、中間低平',{p:A.p(0,3,.4),dir:'n',c:TI.bas[2]})}
  if(i===1||i===2){at('a',121.52,25.05,'臺北盆地',.6,{c:TI.bas[2]});G.river(g,A,'淡水河',i===1?A.p(1,.6,2):1,{w:10});if(i===1){G.card(g,A,A.p(1,.4,.7),{x:1110,y:430},g=>VG.port(g,620,470,A.ts-.5));A.tag('s1',1110,712,A.ts<4?'以前：河港做生意':'人愈來愈多，變成大城市',{p:A.p(1,1.2,.4),dir:'n',c:TI.bas[2]})}else{G.card(g,A,1,{x:1110,y:430},g=>VG.mrt(g,620,470,A.ts));A.tag('s1',1110,712,A.ts<3.6?'車子太多：塞車、汙染':'搭捷運：不塞車、比較乾淨',{p:A.p(2,.3,.4),dir:'n',c:A.ts<3.6?'#C8553D':'#1F8A55'})}}
  if(i===3){at('a',120.33,23.5,'嘉南平原',1,{c:TI.pla[2],dir:'r'});at('b',120.55,22.62,'屏東平原',1.4,{c:TI.pla[2],dir:'r'});at('c',121.76,24.72,'蘭陽平原',1.8,{c:TI.pla[2],dir:'l'});at('d',121.38,23.45,'花東縱谷平原',2.2,{c:TI.pla[2],dir:'l'})}
  if(i===4){at('a',120.55,22.62,'屏東平原',.8,{c:TI.pla[2]});G.card(g,A,A.p(4,.4,.7),{x:1110,y:430},g=>VG.cane(g,620,470,A.ts-.5));A.tag('s1',1110,712,A.ts<4.2?'早期：種甘蔗做糖':A.ts<7?'後來：改種蓮霧':'現在：農業博覽會',{p:A.p(4,1,.4),dir:'n',c:TI.pla[2]})}
  if(i===5){at('a',120.98,23.42,'中央山脈',1.6,{dir:'n',cls:'map',big:1.5});at('b',121.47,23.40,'海岸山脈',2.4,{dir:'l'});at('c',121.52,23.80,'花東縱谷平原',3.2,{c:TI.pla[2],dir:'l',big:1.15});const p=A.geo(121.205,23.09),k=A.p(5,4.6,.5);for(let j=0;j<4;j++)U.pop(g,'rice',p[0]-42+j*28,p[1]+(j%2)*8,.9,cl(k*2-j*.2,0,1));A.tag('d',p[0],p[1]+10,'池上米',{p:A.p(5,5,.5),c:TI.pla[2],dir:'u'})}},
lab:{t:'找找看：在地圖上點出來',init(v){v.L=['bas','pla','tab','mtn'];v.n=0;v.hl='';v.m=0;v.x=null},tap:ftap,say:fsay},
quiz:[{q:'四周高、中間低平，是哪一種地形？',o:['盆地','台地','丘陵'],a:0,e:'盆地像臉盆：四周高、中間低。臺北就在盆地裡。'},{q:'夾在中央山脈和海岸山脈之間，種出池上米的是哪裡？',o:['花東縱谷平原','屏東平原','嘉南平原'],a:0,e:'花東縱谷平原在東部，地形平坦、水源純淨。'},{q:'屏東平原的農作物怎麼改變？',o:['甘蔗→蓮霧','茶葉→甘蔗','稻米→茶葉'],a:0,e:'製糖業沒落後，改種蓮霧等熱帶水果。'}]});
})();
