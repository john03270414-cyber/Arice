/* 地理動畫：四種海岸（翰林 4-2）、潟湖和台江內海（南一 4-1、康軒 4-2 也看得到） */
(function(){
'use strict';
const G=window.GEO,U=G.U,{cl,lerp,E}=G,C=U.C;const sm=U.ss;
/* ---------- 海岸分段：淡水河口、三貂角、旭海、楓港 ---------- */
const CI={n:['北部：岬灣海岸','#F2A33A',[121.60,25.29]],e:['東部：斷層海岸','#E4604E',[121.62,24.0]],s:['南部：珊瑚礁海岸','#F28BA8',[120.84,21.92]],w:['西部：沙岸','#FFD861',[120.12,23.4]]};let SG=null;
function segs(){if(SG)return SG;const P=G.tw.data.coast[0].map(G.tw.uv),n=P.length,near=(lo,la)=>{let b=0,d=9;P.forEach((p,i)=>{const e=Math.hypot(p[0]-lo,p[1]-la);if(e<d){d=e;b=i}});return b};const J={ts:near(121.41,25.17),sd:near(122.00,25.01),xh:near(120.89,22.19),fg:near(120.68,22.19)};
  const arc=(a,b,k)=>{const f=(i,j)=>{const o=[P[i]];while(i!==j){i=(i+1)%n;o.push(P[i])}return o},A1=f(a,b),A2=f(b,a),dd=L=>Math.min(...L.map(p=>Math.hypot(p[0]-CI[k][2][0],p[1]-CI[k][2][1])));return dd(A1)<dd(A2)?A1:A2.reverse()};
  return SG={n:arc(J.ts,J.sd,'n'),e:arc(J.sd,J.xh,'e'),s:arc(J.xh,J.fg,'s'),w:arc(J.fg,J.ts,'w')}}
const cl3=(g,k,p,w)=>{if(p<=.01)return;const P=segs()[k].map(q=>G.tw.proj(q[0],q[1],0));U.line(g,P,p,{c:'rgba(8,36,46,.55)',w:(w||12)+6});U.line(g,P,p,{c:CI[k][1],w:w||12})};
const LB={n:[121.68,25.24,'d'],e:[121.63,23.85,'l'],s:[120.86,21.93,'l'],w:[120.15,23.55,'r']};
/* 看整個臺灣時，北部的字放旁邊才不會被切掉 */const LH=Object.assign({},LB,{n:[121.42,25.2,'r']});
G.add('coast4',{t:'四種海岸繞一圈',sub:'北岬灣、東斷層、西沙岸、南珊瑚',c:'#D98A25',three:true,poster:5,
steps:[{s:'臺灣四面都是海，可是東西南北的海岸，長得都*不一樣*。',d:6,fx:[[.4,'wave']]},
 {s:'*北部*是*岬灣海岸*：海岸線彎彎曲曲，有凸有凹。',d:6.5,fx:[[.3,'whoosh'],[1.4,'pop']]},
 {s:'*東部*是*斷層海岸*：山緊靠著海，又高又陡。',d:6.5,fx:[[.3,'whoosh'],[1.4,'pop']]},
 {s:'*西部*是*沙岸*：又平又直，有沙灘、沙洲和潟湖。',d:6.5,fx:[[.3,'whoosh'],[1.4,'pop']]},
 {s:'*南部*是*珊瑚礁海岸*：海水溫暖又乾淨，珊瑚長得好。',d:6.5,fx:[[.3,'whoosh'],[1.4,'pop']]},
 {s:'一起念：*北岬灣、東斷層、西沙岸、南珊瑚*。',d:7,fx:[[.4,'pop'],[1.4,'pop'],[2.4,'pop'],[3.4,'pop'],[4.6,'star']]}],
cam(A){const h=G.HOME,L=[h,{lo:121.68,la:25.10,d:190,pi:42,ya:-6},{lo:121.52,la:24.05,d:330,pi:30,ya:-62},{lo:120.32,la:23.62,d:430,pi:48,ya:26},{lo:120.82,la:22.10,d:190,pi:44,ya:0},h];return {cam:G.camAt(A,L,2.3)}},
draw(g,A){if(A.lab){const v=A.v;for(const k in CI)cl3(g,k,v.f&&v.f[k]?1:0,14);if(v.f)for(const k in CI)if(v.f[k]){const p=A.geo(LH[k][0],LH[k][1],0);A.tag(k,p[0],p[1],CI[k][0],{p:1,c:CI[k][1],dir:LH[k][2]})}if(v.x){const p=A.geo(v.x[0],v.x[1]);U.put(g,'pin',p[0],p[1],1)}return}
  const o={1:'n',2:'e',3:'w',4:'s'}[A.i];if(A.i===0){for(const k in CI)cl3(g,k,A.p(0,1,3)*.999,8)}else if(o){for(const k in CI)if(k!==o)cl3(g,k,1,6);cl3(g,o,A.p(A.i,1.2,1.6),16);const p=A.geo(LB[o][0],LB[o][1],0);A.tag(o,p[0],p[1],CI[o][0],{p:A.p(A.i,2,.5),c:CI[o][1],dir:LB[o][2],big:1.25})}
  else['n','e','w','s'].forEach((k,i)=>{cl3(g,k,A.p(5,.4+i,.8),13);const p=A.geo(LH[k][0],LH[k][1],0);A.tag(k,p[0],p[1],CI[k][0],{p:A.p(5,.7+i,.5),c:CI[k][1],dir:LH[k][2],big:1.12})})},
lab:{t:'找找看：在海岸線上點出來',init(v){v.L=['e','w','n','s'];v.n=0;v.f={};v.m=0},tap(x,y,v,A){if(v.n>=4||v.wt)return;let b='',bd=1e9;for(const k in CI)for(const q of segs()[k]){const p=G.tw.proj(q[0],q[1],0),d=Math.hypot(p[0]-x,p[1]-y);if(d<bd){bd=d;b=k}}const r=G.tw.pick(x,y);v.x=[r.lo,r.la];if(bd>150){v.m=3;return}if(b===v.L[v.n]){v.m=1;v.f[b]=1;v.wt=1;G.FX.play('ok');setTimeout(()=>{v.wt=0;v.n++;v.m=0;v.x=null;G.labSay()},1900)}else{v.m=2;v.got=b;G.FX.play('no')}},
 say:v=>v.n>=4?'四種海岸都找到了，好厲害！':v.m===1?'答對了！':v.m===2?`那裡是${CI[v.got][0]}。再找找*${CI[v.L[v.n]][0].slice(3)}*。`:v.m===3?'要點在海岸線旁邊喔。':`請點出*${CI[v.L[v.n]][0].slice(3)}*。`},
quiz:[{q:'海岸線又高又陡，山緊靠著海，是哪一邊？',o:['東部','西部','北部'],a:0,e:'東部是斷層海岸，全臺灣最陡。'},{q:'哪一邊的海岸最平緩，有沙洲和潟湖？',o:['西部','東部','南部'],a:0,e:'西部是沙岸，河川帶來的泥沙堆積出來的。'},{q:'珊瑚礁海岸在哪裡？',o:['南部的墾丁','北部的基隆','東部的花蓮'],a:0,e:'南部是熱帶氣候，海水溫暖又乾淨，適合珊瑚生長。'}]});

/* ========== 沙岸 ========== */
const RVP=[[1640,60],[1480,150],[1390,280],[1240,330],[1130,430]];
/* s：沙子的量 0~1 */
function sandy(g,A,s,o){o=o||{};U.seaTop(g,A,'#3B97AE','#86CCD0');const beach=60+s*70,cx=y=>985+Math.sin(y*.006+1)*46+Math.sin(y*.017)*14;
  /* 潟湖比較淺、比較亮 */
  const lag=sm(.55,.95,s);if(lag>0){g.save();g.globalAlpha=lag*.75;const P=[];for(let y=-30;y<=940;y+=24)P.push([655+Math.sin(y*.006+.6)*44,y]);const Q=[];for(let y=940;y>=-30;y-=24)Q.push([cx(y)-beach+10,y]);U.paper(g,'#A9DFD9',U.poly(P.concat(Q)),{sh:0});g.restore()}
  const edge=(d)=>{const P=[];for(let y=-20;y<=920;y+=20)P.push([cx(y)-d-(Math.exp(-Math.pow((y-470)/120,2))*(30+86*s)),y]);return P.concat([[A.x1+30,920],[A.x1+30,-20]])};
  U.paper(g,'#CFEDE8',U.poly(edge(beach+14+Math.sin(A.t*1.4)*5)),{sh:0});U.paper(g,C.wet,U.poly(edge(beach)),{sh:14,sy:4});U.paper(g,C.sand,U.poly(edge(beach*.72)),{sh:0});U.paper(g,'#A9D08B',U.poly(edge(-26)),{sh:9,sy:3});
  U.paper(g,'#8CC07E',c=>{c.moveTo(1330,-20);for(let y=-20;y<=920;y+=30)c.lineTo(1300+Math.sin(y*.008)*50+Math.abs(y-300)*.12,y);c.lineTo(A.x1+30,920);c.lineTo(A.x1+30,-20);c.closePath()},{sh:10,sy:3});
  const RIV=U.curve(RVP.concat([[1010,466],[cx(474)-beach-30-86*s-6,476]]),16);U.line(g,RIV,1,{c:'#5FAEBE',w:50});U.line(g,RIV,1,{c:'#7CC6CF',w:38});U.line(g,RIV,1,{c:'rgba(255,255,255,.55)',w:5,dash:[30,50],off:A.t*70});U.dots(g,A,RIV,Math.round(16+s*26),{c:'#D8B473',r:6,v:.13,j:13,a:o.dots==null?1:o.dots});
  for(const[x,y,k]of[[1500,250,'pine'],[1560,300,'pine'],[1540,420,'tree'],[1470,520,'tree'],[1570,640,'tree'],[1420,800,'tree'],[1520,790,'tree'],[1240,200,'tree']])U.put(g,k,x,y,.9);
  /* 沙洲 */
  const bar=sm(.3,.85,s);if(bar>.02)for(const[y0,y1,ph]of[[70,300,0],[375,600,.12],[680,860,.2]]){const b=cl((bar-ph)/(1-ph),0,1);if(b<=0)continue;const m=(y0+y1)/2,h=(y1-y0)/2*b,P=[];for(let i=0;i<14;i++){const a=i/14*6.283,yy=m+Math.sin(a)*h,xx=640+Math.sin(yy*.006+.6)*44+Math.cos(a)*(11+25*b);P.push([xx,yy])}const S=U.blob(P);U.paper(g,'#CFEDE8',c=>{U.poly(S.map(p=>[(p[0]-640)*1.18+640,(p[1]-m)*1.06+m]))(c)},{sh:0});U.paper(g,C.sand,U.poly(S),{sh:10,sy:4});if(b>.7){U.put(g,'bush',640+Math.sin(m*.006+.6)*44-4,m-20,.55,{a:(b-.7)*3})}}}
G.add('sand',{t:'沙岸：沙子堆出來的海岸',sub:'沙灘、沙洲和潟湖',c:'#C98F2B',poster:3,
steps:[{s:'*西部*地形平緩，河川帶著泥沙，慢慢流向大海。',d:6,fx:[[.4,'wave']]},
 {s:'到了*出海口*，水流變慢，泥沙就沉下來。這叫做*堆積作用*。',d:7,fx:[[1.4,'dig']]},
 {s:'沙子愈堆愈多，變成寬寬的*沙灘*，海上還冒出長長的*沙洲*。',d:7.5,fx:[[.6,'dig'],[3,'pop']]},
 {s:'沙洲和陸地中間，*風浪平靜*的水域，就叫做*潟湖*。',d:7,fx:[[1,'splash'],[2,'pop']]},
 {s:'人們在這裡曬*鹽*、養*牡蠣*、挖*魚塭*養魚。',d:8,fx:[[.8,'pop'],[2.6,'pop'],[4.4,'pop']]},
 {s:'沙岸的水很淺，*大船靠不了岸*，要換小船接駁，或停在潟湖和河口。',d:9,fx:[[1,'horn'],[4.5,'wave']]}],
draw(g,A){const s=A.lab?A.v.s:A.i===0?.04:A.i===1?.04+.3*A.p(1,.5,5):A.i===2?.34+.5*A.p(2,.3,5.5):A.i===3?.84+.16*A.p(3,0,2):1;sandy(g,A,s);const t=(k,x,y,n,o)=>A.tag(k,x,y,n,o);
  if(A.lab){t('a',640,320,'沙洲',{p:s>.55?1:0,dir:'r'});t('b',800,470,'潟湖',{p:s>.85?1:0,dir:'n',big:1.2,c:'#2F8FA6'});t('c',930-s*50,200,'沙灘',{p:s>.25?1:0,dir:'d',c:C.sand2});return}
  t('r',1300,312,'河川',{p:A.i===0?A.p(0,.8,.5):0,c:'#2F8FA6'});t('m',905,430,'出海口：水流變慢',{p:A.i===1?A.p(1,1.2,.5):0,dir:'r'});t('d',860,560,'堆積作用',{p:A.i===1?A.p(1,3.4,.5):0,dir:'n',big:1.25});
  t('c',900,190,'沙灘',{p:A.i===2?A.p(2,2,.5):0,c:C.sand2});t('a',632,190,'沙洲',{p:A.i===2||A.i===3?A.p(2,4,.5):0,dir:'r'});t('b',790,330,'潟湖',{p:A.i>=3&&A.i<5?A.p(3,1.6,.6):0,dir:'n',big:1.35,c:'#2F8FA6'});t('b2',790,420,'風平浪靜',{p:A.i===3?A.p(3,2.8,.5):0,dir:'n'});
  if(A.i>=4){const P=[[1090,700],[1180,712],[1128,760],[1220,772]];U.paper(g,'#E4EEF0',c=>U.rr(c,1050,664,230,140,8),{sh:8,sy:4,}),P.forEach(([x,y],i)=>U.pop(g,'salt',x,y+18,.9,A.p(4,.8+i*.15,.5)));for(let i=0;i<4;i++)U.pop(g,'rack',722+(i%2)*34,590+i*78,.62,A.p(4,2.6+i*.15,.5));for(let i=0;i<4;i++){const p=A.p(4,4.4+i*.15,.5);if(p>0){const x=1120+(i%2)*110,y=560-(i>>1)*70;U.paper(g,'#B98A54',c=>U.rr(c,x-46*p,y-28*p,92*p,56*p,8),{sh:4,sy:2});U.paper(g,'#4FA9BC',c=>U.rr(c,x-38*p,y-21*p,76*p,42*p,5),{sh:0})}}
   if(A.i===4){t('e1',1165,662,'鹽田',{p:A.p(4,1.2,.5)});t('e2',735,566,'養牡蠣的蚵架',{p:A.p(4,3,.5),c:'#2F8FA6'});t('e3',1175,458,'魚塭',{p:A.p(4,4.8,.5),c:'#2F8FA6'})}}
  if(A.i===5){const x=lerp(130,430,A.p(5,0,3,E.out));U.put(g,'galleon',x,470+Math.sin(A.t*1.4)*4,1.25,{r:Math.sin(A.t*1.1)*.015});t('g1',x,300,'水太淺，過不去',{p:A.p(5,2.6,.5),c:'#C8553D'});const q=A.p(5,4.4,3.6);if(A.ts>4.2){const w=U.at([[500,520],[655,640],[800,655]],q);U.put(g,'raft',w[0],w[1]+Math.sin(A.t*2)*3,1.1);t('g2',w[0],w[1]-62,'小船接駁',{p:A.p(5,4.6,.5)})}}},
lab:{t:'拉拉看：河水帶來多少沙？',ctl:[{k:'s',n:'泥沙的量',l:'一點點',r:'好多好多',v:.1}],say:v=>v.s<.25?'沙子很少，海岸還沒什麼變化。':v.s<.55?'泥沙*堆積*，沙灘變寬了。':v.s<.86?'海上冒出長長的*沙洲*。':'沙洲圍出一片平靜的*潟湖*！'},
quiz:[{q:'沙灘和沙洲是怎麼形成的？',o:['河川帶來的泥沙堆積','海浪把岩石挖掉','地層往上抬升'],a:0,e:'是「堆積作用」。海浪挖掉岩石的是「侵蝕作用」。'},{q:'沙洲和陸地中間，風浪平靜的水域叫什麼？',o:['潟湖','海灣','埤塘'],a:0,e:'潟湖風浪小，適合養牡蠣，也能停船。'},{q:'下面哪一個不是沙岸常見的利用？',o:['在岬角看奇岩怪石','曬鹽','養牡蠣'],a:0,e:'岬角和奇岩怪石在北部的岬灣海岸，沙岸看不到。'}]});

/* ========== 岬灣海岸 ========== */
const hard=x=>{const L=[[250,150],[760,170],[1290,160]];let m=0;for(const[c,w]of L)m=Math.max(m,Math.exp(-Math.pow((x-c)/w,4)));return m};
function capey(g,A,e){U.seaTop(g,A,'#4BA5B8','#2F86A0','v');const top=x=>330+(1-hard(x))*e*330-hard(x)*e*36+U.noise(x*1.7)*(6+e*10);
  g.save();g.strokeStyle='rgba(255,255,255,.75)';g.lineCap='round';for(let r=0;r<4;r++){const f=((A.t*.22+r/4)%1);g.lineWidth=7*(1-f*.4);g.globalAlpha=Math.sin(f*3.14)*.85;g.beginPath();for(let x=A.x0-20;x<A.x1+20;x+=18){const y=lerp(20,top(x)-14,f)+Math.sin(x*.02+r)*7;x<A.x0?g.moveTo(x,y):g.lineTo(x,y)}g.stroke()}g.restore();
  U.land(g,A,'#CDECE8',x=>top(x)-15+Math.sin(A.t*1.6+x*.01)*4,{sh:0});U.land(g,A,'#D9B98A',top,{sh:16,sy:6,edge:'rgba(120,85,50,.35)'});
  /* 硬岩用深色標出來 */
  g.save();g.beginPath();for(let x=A.x0-20;x<A.x1+20;x+=10)g.lineTo(x,top(x));g.lineTo(A.x1+20,920);g.lineTo(A.x0-20,920);g.closePath();g.clip();for(const[c,w]of[[250,150],[760,170],[1290,160]]){U.paper(g,'#8C9A98',U.poly(U.blob([[c-w*1.02,200],[c+w*1.02,200],[c+w*1.12,470],[c+w*.8,640],[c-w*.8,640],[c-w*1.12,470]])),{sh:8,sy:3});g.strokeStyle='rgba(60,80,82,.35)';g.lineWidth=5;for(let i=0;i<5;i++){g.beginPath();g.moveTo(c-w+i*w*.45,240+i*40);g.lineTo(c-w*.6+i*w*.42,330+i*52);g.stroke()}}g.restore();
  U.land(g,A,'#A9D08B',x=>Math.max(top(x)+92+U.noise(x*2)*12,420+e*110),{sh:10,sy:3});return top}
const QH=(g,A,x,y,k,s)=>{/* 女王頭：k 是被海水磨了多久（0 一大塊石頭 → 1 細脖子） */g.save();g.translate(x,y);g.scale(s,s);const n=lerp(78,21,k),f=U.ss(.25,.9,k);
  const P=[[-150,0],[-104,-16],[lerp(-92,-50,k),-44],[-n-2,-96],[-n,-140],[-n-4-f*4,-168],[lerp(-84,-40,f),-190],[lerp(-90,-62,f),-203],[lerp(-93,-60,f),-216],[lerp(-95,-86,f),-229],[lerp(-94,-70,f),-254],[-72,-282],[-40,-318],[14,-340],[70,-330],[106,-296],[112,-254],[92,-218],[lerp(88,n+26,f),-196],[n+6,-168],[n,-136],[n+2,-92],[lerp(94,54,k),-42],[108,-14],[150,0]];
  U.paper(g,'#C99A62',U.poly(U.blob(P,6)),{sh:14,sy:6});g.save();g.beginPath();U.poly(U.blob(P,6))(g);g.clip();g.strokeStyle='rgba(122,80,42,.42)';g.lineCap='round';g.lineWidth=5;for(let i=0;i<6;i++){g.beginPath();g.moveTo(-90,-262-i*13);g.bezierCurveTo(-20,-286-i*13,50,-276-i*13,130,-238-i*15);g.stroke()}g.fillStyle='rgba(255,236,200,.35)';g.beginPath();g.ellipse(-30,-250,60,26,-.3,0,7);g.fill();g.fillStyle='rgba(122,80,42,.16)';g.fillRect(8,-200,160,220);g.restore();g.restore()};
G.add('cape',{t:'岬灣海岸：海浪雕刻師',sub:'岬角、海灣和奇岩怪石',c:'#C77A2E',poster:2,
steps:[{s:'*北部*的海邊，有的岩石*硬*，有的岩石*軟*。',d:6,fx:[[.4,'wave'],[1.2,'pop'],[2.2,'pop']]},
 {s:'海浪天天拍打。軟的地方被挖進去，硬的地方留下來，這是*侵蝕作用*。',d:8,fx:[[.3,'wave'],[2.6,'crack'],[4.6,'wave']]},
 {s:'凸出去的叫*岬角*，凹進來的叫*海灣*。',d:6,fx:[[.8,'pop'],[2.4,'pop']]},
 {s:'海灣可以躲避風浪，是*天然良港*，像*基隆港*、深澳漁港。',d:7,fx:[[.8,'horn'],[3,'wave']]},
 {s:'海水慢慢磨，還會雕出*奇岩怪石*。野柳的*女王頭*，脖子就是這樣變細的。',d:9,fx:[[.5,'wave'],[3,'wave'],[5.4,'wave']]},
 {s:'*野柳地質公園*現在是有名的景點，去參觀的時候要好好保護它。',d:7,fx:[[.8,'pop'],[2,'bird']]}],
draw(g,A){if(A.lab||A.i<4){const e=A.lab?A.v.e:A.i===0?0:A.i===1?A.p(1,.6,6.4):1;const top=capey(g,A,e);const t=(k,x,y,n,o)=>A.tag(k,x,y,n,o);
   t('h',760,470,'硬的岩石',{p:A.lab?(e<.3?1:0):A.i===0?A.p(0,1.2,.5):0,dir:'n',c:'#72837F'});t('s',505,480,'軟的岩石',{p:A.lab?(e<.3?1:0):A.i===0?A.p(0,2.2,.5):0,dir:'n',c:'#CDA766'});t('q',505,Math.max(330,top(505)-20),'侵蝕作用',{p:!A.lab&&A.i===1?A.p(1,2.4,.5):0,dir:'d',big:1.2});
   const c=A.lab?e>.6:A.i>=2;t('j',760,top(760)-4,'岬角（凸）',{p:c?(A.lab?1:A.p(2,.8,.5)):0,big:1.2});t('w',505,top(505)-26,'海灣（凹）',{p:c&&(A.lab||A.i===2)?(A.lab?1:A.p(2,2.4,.5)):0,big:1.2,c:'#2F8FA6'});
   if(!A.lab&&A.i===3){const q=A.p(3,0,3,E.out);U.put(g,'cargo',lerp(420,1020,q),lerp(150,top(1020)-34,q)+Math.sin(A.t*1.3)*3,.92);U.pop(g,'lh',1290,top(1290)+44,1.1,A.p(3,2,.5));U.pop(g,'fishb',505,top(505)-46+Math.sin(A.t*1.6)*3,1,A.p(3,1.4,.6));U.pop(g,'fishb',548,top(530)-150+Math.sin(A.t*1.6+1)*3,.85,A.p(3,1.7,.6));for(let i=0;i<4;i++)U.pop(g,i%2?'home2':'apt2',905+i*64,top(1020)+150,.8,A.p(3,2.6+i*.15,.5));t('k',1020,top(1020)-150,'天然良港',{p:A.p(3,3.4,.5),dir:'n',big:1.2,c:'#2F8FA6'})}return}
  /* 女王頭 */
  U.sky(g,A,'#BFE3E6','#FBF1DA',560);U.put(g,'cloud',340+Math.sin(A.t*.1)*20,150,1);U.put(g,'cloud',1290,120,.8);U.sea(g,A,520,{am:9,c:['#9ED6D8','#5FB4C4','#3F9DB5'],b:760});const k=A.i===4?A.p(4,.4,7,E.lin):1;U.land(g,A,'#D8B27A',x=>690+U.noise(x)*12,{sh:14,sy:-3});U.land(g,A,'#C99A62',x=>760+U.noise(x+500)*10,{sh:8});for(let i=0;i<9;i++)U.paper(g,'#BC8C55',c=>c.ellipse(130+i*180+(i%2)*40,810+(i%3)*28,42,16,0,0,7),{sh:4,sy:2});
  QH(g,A,800,724,k,1.42);const sp=A.i===4?Math.max(0,Math.sin(A.t*1.8)):Math.max(0,Math.sin(A.t*.9))*.4;if(sp>0){g.save();g.globalAlpha=sp*.9;for(let i=0;i<16;i++){const a=i*.7,x=800-190+i*7+Math.sin(a)*50,y=690-Math.abs(Math.sin(a*1.7+A.t*2))*150*sp;g.fillStyle='#F4FBF8';g.beginPath();g.arc(x,y,7+(i%4)*4,0,7);g.arc(990-i*7-Math.sin(a)*50,y+10,6+(i%4)*4,0,7);g.fill()}g.restore()}
  if(A.i===4){A.tag('n',842,545,k<.35?'一開始脖子粗粗的':k<.8?'海水一直磨':'脖子愈來愈細',{p:A.p(4,.8,.5),dir:'l'});A.tag('q',812,226,'女王頭',{p:A.p(4,5.2,.5),big:1.3})}else{for(const[n,x,d]of[['man',420,.8],['kid',480,1],['kid2',535,1.2],['manh',1130,1.5],['kid',1190,1.7]])U.pop(g,n,x,772,1.9,A.p(5,d,.5));A.tag('y',800,232,'野柳地質公園',{p:A.p(5,.6,.5),big:1.3})}},
lab:{t:'拉拉看：海浪拍打了多久？',ctl:[{k:'e',n:'時間',l:'剛開始',r:'過了很久很久',v:0}],say:v=>v.e<.2?'海岸線還是平平的。':v.e<.6?'軟的岩石被海浪*侵蝕*，開始凹進去。':'凸出去的是*岬角*，凹進來的是*海灣*。'},
quiz:[{q:'海岸線凸出去、伸進海裡的地方叫什麼？',o:['岬角','海灣','沙洲'],a:0,e:'凸岬角、凹海灣。'},{q:'為什麼基隆港是天然良港？',o:['海灣可以讓船躲避風浪','那裡的沙灘很寬','那裡的海水很熱'],a:0,e:'凹進去的海灣風浪小，船可以安全停靠。'},{q:'野柳的女王頭是怎麼來的？',o:['海水長時間侵蝕','河川泥沙堆積','人們雕刻出來的'],a:0,e:'海水慢慢把岩石磨掉，才變成奇岩怪石。'}]});

/* ========== 斷層海岸 ========== */
function cliff(g,A,u,o){o=o||{};U.sky(g,A,'#BFE3E6','#F5F2DC',560);U.put(g,'cloud',1180+Math.sin(A.t*.1)*20,140,1);U.put(g,'cloud',1460,220,.7);const sea=560;const lt=x=>lerp(470,205,u)-Math.max(0,560-x)*.20*(.35+.65*u)+U.noise(x*1.1)*(8+18*u);const rt=x=>lerp(490,760,u)+(x-820)*.10+U.noise(x)*9;const xf=y=>805-(y-300)*.10;
  /* 右邊（下沉的一塊）、海、左邊（抬升的一塊） */
  ['#C9A06C','#B4844F','#9A6B3E','#7E5533'].forEach((c,j)=>U.land(g,A,c,x=>rt(x)+j*56,{x0:700,sh:7,sy:-2}));
  if(u>.12){U.sea(g,A,sea+(1-sm(.12,.3,u))*90,{x0:690,am:7})}
  g.save();g.beginPath();g.moveTo(A.x0-30,-40);g.lineTo(xf(-40)+4,-40);g.lineTo(xf(920)+4,920);g.lineTo(A.x0-30,920);g.closePath();g.clip();['#D9B37C','#C99A62','#B4814C','#9A6B3E','#7E5533'].forEach((c,j)=>U.land(g,A,c,x=>lt(x)+j*(62+u*26),{x1:840,sh:7,sy:-2}));g.lineWidth=30;g.strokeStyle=C.g2;g.beginPath();for(let x=A.x0-20;x<830;x+=12)g.lineTo(x,lt(x)+8);g.stroke();g.lineWidth=11;g.strokeStyle=C.g1;g.stroke();g.restore();
  U.line(g,[[xf(lt(800)-4)+4,lt(800)-4],[xf(900)+4,900]],1,{c:'rgba(60,40,25,.55)',w:6});
  if(u>.4&&!o.noTree)for(const[x,k,s]of[[70,'pine',1],[150,'pine',.9],[240,'tree',.9],[330,'pine',.95],[60,'tree',.8]])U.put(g,k,x,lt(x)+10,s,{a:cl((u-.4)*4,0,1)});return {lt,rt,sea}}
/* 從海上看東部海岸：公路和鐵路沿著海邊走 */
function coastRoad(g,A){U.sky(g,A,'#BFE3E6','#F5F2DC',420);U.put(g,'cloud',380+Math.sin(A.t*.1)*20,110,1);U.put(g,'cloud',1240,80,.8);U.land(g,A,'#A9CDB2',x=>250+U.noise(x*.8+40)*70,{sh:10});U.land(g,A,'#6FAE7C',x=>330+U.noise(x*.9+300)*62,{sh:12});U.land(g,A,'#559560',x=>412+U.noise(x*1.2+90)*36,{sh:12});for(let i=0;i<13;i++)U.put(g,i%3?'pine':'tree',30+i*130,446+U.noise((30+i*130)*1.2+90)*36+(i%3)*22,.85);
  U.land(g,A,'#C99A62',x=>520+U.noise(x*1.5)*12,{sh:14});U.land(g,A,'#B4814C',x=>640+U.noise(x*1.4+50)*10,{sh:10});g.strokeStyle='rgba(120,80,40,.28)';g.lineWidth=5;g.lineCap='round';for(let i=0;i<22;i++){const x=A.x0+i*82;g.beginPath();g.moveTo(x,540+(i%3)*12);g.lineTo(x-16,612+(i%4)*8);g.stroke()}
  const p=A.p(5,.2,1.4),q=A.p(5,1,1.4);U.line(g,[[A.x0-20,560],[A.x1+20,560]],p,{c:'#6F7F83',w:34});U.line(g,[[A.x0-20,560],[A.x1+20,560]],p,{c:'#F6F0DC',w:4,dash:[34,26]});U.line(g,[[A.x0-20,668],[A.x1+20,668]],q,{c:'#8E7A66',w:26});U.line(g,[[A.x0-20,660],[A.x1+20,660]],q,{c:'#4F3F33',w:6});U.sea(g,A,742,{am:9});
  const w=A.x1-A.x0+500;if(A.ts>.8)for(let i=0;i<3;i++){const x=A.x0-200+((A.ts*150+i*620)%w);U.put(g,'truck',x,560,.95)}if(A.ts>1.8){const x=A.x0-300+((A.ts-1.8)*260)%w;U.put(g,'mrt',x,658,1.25);U.put(g,'mrt',x-256,658,1.25)}
  A.tag('r',560,530,'公路',{p:A.p(5,1.6,.5),big:1.2});A.tag('r2',1060,690,'鐵路',{p:A.p(5,2.6,.5),dir:'u',big:1.2})}
G.add('fault',{t:'斷層海岸：又高又陡的東部',sub:'清水斷崖和海邊的梯田',c:'#B85C3E',poster:2,
steps:[{s:'*東部*的山，緊緊靠著太平洋。這裡的地底下有*斷層*。',d:6,fx:[[.6,'rumble'],[1.6,'pop']]},
 {s:'地層沿著斷層錯開：一邊*抬高*，一邊*下沉*，中間變成又高又陡的崖壁。',d:8.5,fx:[[.4,'rumble'],[2.4,'crack'],[4,'rumble'],[6,'splash']]},
 {s:'花蓮的*清水斷崖*就是代表，站在這裡可以看到遼闊的*太平洋*。',d:7,fx:[[.8,'pop'],[2,'bird']]},
 {s:'海岸太陡，船*很難靠岸*，又有高山擋住，所以東部*開發最晚*，保留很多自然生態。',d:9,fx:[[1,'wave'],[3.4,'crack']]},
 {s:'人們在被抬高的平坦*階地*上開墾*梯田*，像花蓮*豐濱*。',d:7.5,fx:[[.6,'dig'],[1.4,'pop'],[2.2,'pop']]},
 {s:'現在有*公路*和*鐵路*沿著海岸走，來往方便多了。',d:7,fx:[[.8,'horn'],[2.4,'whoosh']]}],
draw(g,A){if(!A.lab&&A.i===5)return coastRoad(g,A);const u=A.lab?A.v.u:A.i===0?0:A.i===1?A.p(1,.5,6.5):1;const sh=!A.lab&&A.i===1&&A.ts<7?Math.sin(A.t*50)*2.4:0;g.save();g.translate(sh,sh*.5);const R=cliff(g,A,u);
  if(A.lab||A.i===1){const p=A.lab?cl(u*3,0,1):A.p(1,.6,.6),w=Math.sin(A.t*2.4)*8;U.arrow(g,560,770+w,560,640+w,{c:C.w,w:30,p});U.arrow(g,1120,730-w,1120,860-w,{c:C.w,w:30,p});A.tag('u',630,705,'抬高',{p,dir:'l',c:'#7DB770'});A.tag('d',1190,800,'下沉',{p,dir:'l',c:'#2F8FA6'})}
  g.restore();const t=(k,x,y,n,o)=>A.tag(k,x,y,n,o);t('f',760,700,'斷層',{p:!A.lab&&A.i===0?A.p(0,1.6,.5):0,dir:'r',big:1.2});t('m',300,R.lt(300)+90,'山地',{p:!A.lab&&A.i===0?A.p(0,.8,.5):0,dir:'n'});
  if(A.lab){t('c',812,360,'崖壁',{p:u>.6?1:0,dir:'l',big:1.2});return}
  if(A.i===2){t('q',806,330,'清水斷崖',{p:A.p(2,.8,.5),dir:'l',big:1.35});t('p',1240,610,'太平洋',{p:A.p(2,2,.5),dir:'n',cls:'map',big:1.7});U.pop(g,'man',716,R.lt(716)+8,1.25,A.p(2,2.6,.5));U.pop(g,'kid',670,R.lt(670)+8,1.2,A.p(2,2.9,.5))}
  if(A.i===3){const q=A.p(3,.2,2.6,E.out),b=A.ts>3?Math.max(0,1-(A.ts-3)/1.2):0;U.put(g,'junk',lerp(1560,960,q)+(A.ts>3?(1-b)*110:0),570+Math.sin(A.t*2)*5,1.15,{fx:1,r:Math.sin(A.t*2)*.03});t('n',960,430,'太陡了，上不去！',{p:A.p(3,2.8,.5),c:'#C8553D',dir:'l'});U.pop(g,'deer',420,R.lt(420)+8,.95,A.p(3,4.4,.5));U.pop(g,'deer',520,R.lt(520)+8,.8,A.p(3,4.7,.5),{fx:1});for(let i=0;i<5;i++)U.pop(g,i%2?'tree':'pine',580+i*42,R.lt(580+i*42)+8,.85,A.p(3,5+i*.15,.5));t('e',470,R.lt(470)-96,'自然生態保留得多',{p:A.p(3,5.4,.5),c:'#1F8A55'})}
  if(A.i>=4){const p=A.i===4?A.p(4,.4,1.2):1;U.paper(g,'#C99A62',c=>{c.moveTo(790,920);c.lineTo(790,lerp(560,470,p));c.lineTo(lerp(800,1120,p),lerp(560,492,p));c.lineTo(lerp(800,1150,p),920);c.closePath()},{sh:12,sy:-2});for(let i=0;i<4;i++){const q=A.p(4,1.2+i*.4,.6);if(q<=0)continue;const y=474+i*30,x1=lerp(800,1120-i*2,q);U.paper(g,i%2?'#9CCB72':'#B7DB86',c=>{c.moveTo(792,y);c.lineTo(x1,y+16);c.lineTo(x1,y+44);c.lineTo(792,y+30);c.closePath()},{sh:6,sy:2});for(let j=0;j<6;j++)U.pop(g,'rice',830+j*50,y+22+j*2.6,.5,A.p(4,1.6+i*.4+j*.06,.4))}t('l',960,470,'海階上的梯田（豐濱）',{p:A.i===4?A.p(4,3.4,.5):0,big:1.1})}
},
lab:{t:'拉拉看：地層錯開多少？',ctl:[{k:'u',n:'斷層錯動',l:'沒有動',r:'錯開很多',v:.15}],say:v=>v.u<.2?'還沒錯開，地面平平的。':v.u<.6?'一邊*抬高*、一邊*下沉*，海水流進來了。':'變成又高又陡的*斷崖*，就是*斷層海岸*。'},
quiz:[{q:'早期移民為什麼很難從東部登陸？',o:['海岸線太陡峭','沙灘太寬','海水太熱'],a:0,e:'東部是斷層海岸，全臺灣最陡，船很難靠岸。'},{q:'斷層海岸的代表景點是哪裡？',o:['清水斷崖','野柳女王頭','墾丁珊瑚礁'],a:0,e:'清水斷崖在花蓮，可以遠看太平洋。'},{q:'東部居民在哪裡開墾梯田？',o:['被抬升的階地','沙洲上','潟湖裡'],a:0,e:'被抬高的平坦階地可以種稻，像花蓮豐濱。'}]});

/* ========== 珊瑚礁海岸 ========== */
const CK=['coral1','coral2','coral3'];
function reef(g,A,p,o){/* p 生長 0~1；o.hot 白化；o.dirt 髒 */const hot=o.hot||0,dirt=o.dirt||0;U.sky(g,A,hot>.5?'#F6D9B0':'#BFE3E6','#FBF3DC',260);U.put(g,'sun',1330,120,1+hot*.35,{r:A.t*.1});U.put(g,'cloud',300,110,.8);
  const y0=268;g.save();const k=g.createLinearGradient(0,y0,0,900),mixc=(a,b,t)=>{const h=s=>[1,3,5].map(i=>parseInt(s.substr(i,2),16)),x=h(a),y=h(b);return `rgb(${x.map((v,i)=>Math.round(lerp(v,y[i],t))).join()})`};k.addColorStop(0,mixc('#8FE0DC','#B4B07A',dirt));k.addColorStop(1,mixc('#2F8FB4','#6E7A4A',dirt));g.fillStyle=k;g.beginPath();g.moveTo(A.x0-30,y0);for(let x=A.x0-30;x<=A.x1+30;x+=14)g.lineTo(x,y0+Math.sin(x*.02+A.t*1.2)*6);g.lineTo(A.x1+30,920);g.lineTo(A.x0-30,920);g.closePath();g.fill();g.restore();
  /* 光線 */g.save();g.globalAlpha=.13*(1-dirt*.9);g.fillStyle='#fff';for(let i=0;i<5;i++){const x=640+i*190+Math.sin(A.t*.4+i)*20;g.beginPath();g.moveTo(x,y0+6);g.lineTo(x+70,y0+6);g.lineTo(x-30,880);g.lineTo(x-150,880);g.closePath();g.fill()}g.restore();
  const fl=x=>x<300?196+x*.05:x<820?211+Math.pow((x-300)/520,1.25)*592:803+U.noise(x*.8)*12;U.land(g,A,C.sand,fl,{sh:14,sy:-2});
  g.save();const kk=g.createLinearGradient(330,0,960,0),kc=dirt>.5?'96,104,60':'38,120,160';kk.addColorStop(0,`rgba(${kc},0)`);kk.addColorStop(1,`rgba(${kc},.40)`);g.fillStyle=kk;g.beginPath();for(let x=330;x<=A.x1+30;x+=14)g.lineTo(x,Math.max(y0,fl(x)-1));g.lineTo(A.x1+30,920);g.lineTo(330,920);g.closePath();g.fill();g.restore();for(const[x,y,s]of[[60,206,1.2],[170,212,1],[262,216,1.1]])U.put(g,'palm',x,y,s);const rk=p*(o.rock==null?1:o.rock);const rt=x=>815-rk*(150+U.noise(x*2)*34)*Math.exp(-Math.pow((x-1070)/430,4)),gy=x=>Math.min(fl(x)+6,rt(x));if(rk>.02)U.paper(g,'#D9B9A0',c=>{c.moveTo(680,fl(680)+10);for(let x=680;x<=1720;x+=20)c.lineTo(x,gy(x));for(let x=1720;x>=680;x-=20)c.lineTo(x,Math.max(gy(x)+1,fl(x)+40*sm(690,900,x)));c.closePath()},{sh:12,sy:-3});
  const N=17;for(let i=0;i<N;i++){const x=600+i*56+(i%3)*8,q=cl(p*1.7-(i*.618%1)*.7,0,1);if(q<=0)continue;const y=gy(x)+4;const s=(1+(i*.37%1)*.65)*1.1;U.pop(g,CK[i%3],x,y+6,s,q,{r:Math.sin(A.t*.8+i)*.03});if(hot>0){g.save();g.globalAlpha=hot*.93;g.filter='none';U.white(g,CK[i%3],x,y+6,s*E.back(q),Math.sin(A.t*.8+i)*.03);g.restore()}}
  const nf=Math.round(12*p*(1-Math.max(hot,dirt)*.85));for(let i=0;i<nf;i++){const d=i%2?1:-1,x=620+(((i*137+A.t*(34+i*5)*d)%980)+980)%980,y=400+(i*71)%300+Math.sin(A.t*1.2+i)*14;U.put(g,i%3?'fish1':'fish2',x,Math.min(y,gy(x)-54),1+(i%3)*.2,{fx:d<0})}}
/* 白化：同一個形狀塗成白色 */
const wc={};U.white=(g,n,x,y,s,r)=>{let c=wc[n];if(!c){const d=U.S[n],q=2.4,p=6;c=wc[n]=document.createElement('canvas');c.width=(d[2]-d[0]+p*2)*q;c.height=(d[3]-d[1]+p*2)*q;const z=c.getContext('2d');z.setTransform(q,0,0,q,(p-d[0])*q,(p-d[1])*q);d[4](U.B(z));z.globalCompositeOperation='source-atop';z.fillStyle='rgba(248,250,246,.90)';z.fillRect(-200,-200,400,400);c.d=[d[0]-p,d[1]-p,c.width/q,c.height/q]}g.save();g.translate(x,y);g.rotate(r||0);g.scale(s,s);g.drawImage(c,c.d[0],c.d[1],c.d[2],c.d[3]);g.restore()};
const snork=(g,A,x,y)=>{g.save();g.translate(x,y);g.rotate(Math.sin(A.t*1.5)*.05);const b=U.B(g);b.s('#F0C79E',12,'M-60 0L-110 '+(8+Math.sin(A.t*6)*8).toFixed(0));b.f('#F2BE4A','M-104 0L-140 '+(-10+Math.sin(A.t*6)*8).toFixed(0)+'L-138 '+(20+Math.sin(A.t*6)*8).toFixed(0)+'Z');b.e('#E98A3A',-22,0,44,15);b.s('#F0C79E',11,'M10 4L44 26');b.o('#F0C79E',36,-4,17);b.r('#2F6FB0',36,-12,20,14,5);b.s('#E4604E',6,'M44 -16V-46');g.restore()};
G.add('coral',{t:'珊瑚礁海岸：海底花園',sub:'墾丁溫暖又乾淨的海',c:'#D9637F',poster:3,
steps:[{s:'臺灣最*南部*的墾丁，屬於*熱帶氣候*，天氣很溫暖。',d:6,fx:[[.4,'wave'],[2,'bird']]},
 {s:'這裡的海水*溫暖又乾淨*，陽光照得到海底，最適合*珊瑚*生長。',d:7.5,fx:[[1,'bubble'],[2.4,'bubble'],[3.6,'bubble']]},
 {s:'珊瑚一代一代長，骨骼慢慢堆起來，就變成*珊瑚礁*。',d:7,fx:[[.6,'bubble'],[3,'pop']]},
 {s:'景觀很特別，是*浮潛*的好地方，吸引很多觀光客來*墾丁國家公園*。',d:7.5,fx:[[.6,'splash'],[2,'bubble']]},
 {s:'可是水*太熱*或*太髒*，珊瑚就會生病變白。這片海底花園，要靠大家保護。',d:9,fx:[[2,'no'],[5.6,'star']]}],
draw(g,A){const i=A.i;if(A.lab){const h=A.v.h===2?1:0,c=A.v.h===0?1:0,d=A.v.d?1:0;A.v._h=(A.v._h==null?h:A.v._h)+(h-(A.v._h||0))*.05;A.v._d2=(A.v._d2||0)+(d-(A.v._d2||0))*.05;A.v._p=(A.v._p==null?1:A.v._p)+((c?.35:1)-(A.v._p==null?1:A.v._p))*.04;reef(g,A,A.v._p,{hot:Math.max(A.v._h,A.v._d2*.8),dirt:A.v._d2});return}
  const p=i===0?0:i===1?.75*A.p(1,.8,5.5,E.lin):i===2?.75+.25*A.p(2,.3,4):1,hot=i===4?A.p(4,1.2,2.4)*(1-A.p(4,5.4,2)):0;reef(g,A,p,{hot,rock:i<2?.15:i===2?.15+.85*A.p(2,.4,5):1});
  A.tag('a',250,170,'墾丁',{p:i===0?A.p(0,.8,.5):0,big:1.25,dir:'n'});A.tag('b',1330,205,'熱帶氣候',{p:i===0?A.p(0,1.8,.5):0,dir:'u'});A.tag('c',1060,380,'溫暖、乾淨、有陽光',{p:i===1?A.p(1,2,.5):0,dir:'n',big:1.15});A.tag('d',1070,600,'珊瑚礁',{p:i===2?A.p(2,3.6,.5):0,big:1.3});
  if(i===3){snork(g,A,lerp(520,900,A.p(3,0,5,E.out)),330+Math.sin(A.t)*8);snork(g,A,lerp(420,640,A.p(3,.6,5,E.out)),420+Math.sin(A.t+1)*8);A.tag('e',900,276,'浮潛',{p:A.p(3,1.4,.5),big:1.2})}
  if(i===4){A.tag('f',1050,420,'水太熱，珊瑚變白了',{p:A.p(4,2.2,.5)*(1-A.p(4,5.2,.5)),dir:'n',c:'#C8553D',big:1.2});A.tag('h',1050,420,'保護海洋，珊瑚才會健康',{p:A.p(4,6.2,.5),dir:'n',c:'#1F8A55',big:1.2})}},
lab:{t:'當小小照顧員：把水調到珊瑚喜歡的樣子',ctl:[{k:'h',b:[[0,'水太冷'],[1,'剛剛好'],[2,'水太熱']],v:2},{k:'d',b:[[0,'乾淨的水'],[1,'髒髒的水']],v:1}],say:v=>v.h===1&&!v.d?'太棒了！*溫暖又乾淨*的水，珊瑚長得最好。':v.d?'水太髒，陽光照不進來，珊瑚*生病*了。':v.h===2?'水*太熱*，珊瑚變白了。':'水*太冷*，珊瑚長不好。'},
quiz:[{q:'珊瑚為什麼喜歡長在南部的墾丁？',o:['海水溫暖又乾淨','有很多河川泥沙','海浪特別大'],a:0,e:'南部是熱帶氣候，海水溫暖乾淨，適合珊瑚生長。'},{q:'下面哪一個會傷害珊瑚？',o:['把溫熱的水排進海裡','到海邊淨灘','減少用塑膠'],a:0,e:'水溫太高，珊瑚會生病變白。'},{q:'墾丁是什麼氣候？',o:['熱帶','溫帶','寒帶'],a:0,e:'墾丁在臺灣最南部，屬於熱帶氣候。'}]});

/* ========== 台江內海 ========== */
const LX=[[1010,-20],[1040,120],[1000,250],[1050,380],[1020,470],[1070,590],[1030,720],[1075,840],[1050,920]];
function taijiang(g,A,f,o){o=o||{};U.seaTop(g,A,'#2F86A0','#5FB4C4');const base=U.curve(LX,10);
  /* 陸地：東岸往西長 */
  const shore=f2=>base.map(([x,y])=>{const w=x-(560+Math.sin(y*.007+.4)*36);const k=cl(f2*1.25-(Math.sin(y*.011+2)*.5+.5)*.25,0,1);return [x-w*k,y]});
  g.save();g.globalAlpha=.8;U.paper(g,'#A9DFD9',U.poly(base.concat(U.curve(LX.map(([x,y])=>[585+Math.sin(y*.007+.4)*36,y]),10).reverse())),{sh:0});g.restore();
  const S=shore(f),R=[[A.x1+30,920],[A.x1+30,-20]];U.paper(g,'#C9B07A',U.poly(S.map(([x,y])=>[x-16,y]).concat(R)),{sh:12,sy:3});U.paper(g,'#B7D68E',U.poly(S.concat(R)),{sh:0});U.paper(g,'#9CC77E',U.poly(base.map(([x,y])=>[x+150+Math.sin(y*.01)*30,y]).concat(R)),{sh:8,sy:3});
  /* 三條河帶來泥沙 */
  const sx=(P)=>{const y=P[P.length-1][1];let b=S[0];for(const q of S)if(Math.abs(q[1]-y)<Math.abs(b[1]-y))b=q;return P.concat([[b[0]-10,y]])};const RV=[[[1640,120],[1420,150],[1240,190],[1080,200]],[[1640,470],[1450,450],[1260,520],[1090,520]],[[1640,800],[1420,770],[1230,740],[1090,760]]];RV.forEach((r,i)=>{const P=U.curve(sx(r),12);U.line(g,P,1,{c:'#5FAEBE',w:24});U.line(g,P,1,{c:'#7CC6CF',w:16});U.dots(g,A,P,o.mud?26:9,{c:'#C99A5E',r:o.mud?6:4,j:7,v:.12})});
  /* 一鯤鯓到七鯤鯓：一排沙洲 */
  const bars=[[60,190],[230,330],[372,452],[500,600],[640,720],[760,880]];bars.forEach(([a,b],i)=>{const m=(a+b)/2,h=(b-a)/2,P=[];for(let j=0;j<12;j++){const t=j/12*6.283,yy=m+Math.sin(t)*h;P.push([575+Math.sin(yy*.007+.4)*36+Math.cos(t)*30,yy])}U.paper(g,C.sand,U.poly(U.blob(P)),{sh:9,sy:3})});return {x:y=>575+Math.sin(y*.007+.4)*36,S}}
G.add('lagoon',{t:'滄海變桑田：台江內海',sub:'四百年前，臺南安平外面是海',c:'#3E8E9E',poster:1,
steps:[{s:'四百年前，臺南的海邊有一排*沙洲*，圍出一大片*潟湖*，叫做*台江內海*。',d:7.5,fx:[[.4,'wave'],[2.6,'pop']]},
 {s:'裡面*風浪平靜*，大船可以停泊。*大員*就是現在的*安平*，變成貿易據點。',d:8,fx:[[1,'horn'],[3.6,'pop']]},
 {s:'十七世紀，這裡的帆船來來往往，還有*牛車*下到海裡搬貨。',d:7.5,fx:[[.6,'splash'],[2.4,'horn']]},
 {s:'可是西部的河川，一直帶來好多*泥沙*，愈堆愈多。',d:6.5,fx:[[.6,'dig'],[3,'dig']]},
 {s:'加上人們*開墾*，潟湖一點一點被填平，海岸線往*西邊*推進。',d:8,fx:[[.4,'dig'],[2.4,'dig'],[4.4,'dig']]},
 {s:'現在的安平，房子一棟接一棟、車子來來往往，看不到那片海了。',d:7.5,fx:[[.6,'pop'],[1.6,'pop'],[2.6,'pop']]}],
draw(g,A){const lb=A.lab,f=lb?A.v.f:A.i<3?0:A.i===3?.12*A.p(3,.6,5):A.i===4?.12+.88*A.p(4,.4,6.5):1;const R=taijiang(g,A,f,{mud:!lb&&(A.i===3||A.i===4)||lb&&f>.02&&f<.98});const t=(k,x,y,n,o)=>A.tag(k,x,y,n,o);
  const land=(x,y)=>{let b=R.S[0];for(const q of R.S)if(Math.abs(q[1]-y)<Math.abs(b[1]-y))b=q;return b[0]<x-20};
  /* 熱蘭遮城 */const fp=lb?1:A.i===0?0:A.p(1,3.4,.6);U.pop(g,'fortA',R.x(410)-6,428,.62,fp);
  const boats=[['galleon',760,300,.72,.2],['junk',870,640,.8,.6],['galleon',800,760,.66,1],['junk',720,560,.7,1.4],['junk',900,150,.66,1.8]];if(f<.75)boats.forEach(([n,x,y,s,d],i)=>{const on=lb?1:A.i===0?0:A.p(1,d,.8);const a=land(x,y)?0:1;if(on>0&&a)U.pop(g,n,x+Math.sin(A.t*.5+i)*16,y+Math.sin(A.t*1.3+i*2)*4,s,on,{a:1-sm(.35,.7,f),fx:i%2})});
  if(!lb&&A.i===2){for(let i=0;i<3;i++){const q=(A.t*.09+i*.33)%1,x=lerp(1000,840,Math.sin(q*3.14)),y=330+i*150;U.put(g,'ox',x,y,.62,{fx:q<.5});U.put(g,'box',x+(q<.5?44:-44),y,.8)}t('ox',905,300,'牛車下海搬貨',{p:A.p(2,1.2,.5),dir:'l'})}
  if(f>.8){const L=[['apt',820,300],['apt2',900,320],['home2',760,350],['apt2',700,230],['home2',930,470],['apt',760,620],['apt2',850,650],['home2',700,700],['home2',640,600],['apt',960,700],['tree',650,760],['tree',900,800],['tree',760,820],['tree',1000,300]];L.forEach(([n,x,y],i)=>{const p=lb?cl((f-.8)*8-i*.06,0,1):A.i===5?A.p(5,.3+i*.16,.5):0;U.pop(g,n,x,y,n==='tree'?.7:.8,p)});if(!lb&&A.i===5){U.line(g,[[600,470],[1600,560]],A.p(5,.2,1),{c:'#7C8A8D',w:24});U.put(g,'truck',lerp(620,1700,(A.ts*.12)%1),478+((A.ts*.12)%1)*96,.62)}}
  t('b',R.x(100),64,'沙洲',{p:lb?(f<.2?1:0):A.i===0?A.p(0,1.6,.5):0,c:C.sand2});t('n',815,460,'台江內海（潟湖）',{p:lb?(f<.35?1:0):A.i<2?A.p(0,2.8,.6):0,dir:'n',big:1.3,c:'#2F8FA6'});t('d',R.x(410)-4,352,'大員（今安平）',{p:lb?1:A.i>=1?A.p(1,3.8,.5):0,dir:'r'});t('s',1290,440,'河川泥沙',{p:!lb&&A.i===3?A.p(3,1.4,.5):0,big:1.15});if(!lb&&A.i===4){U.arrow(g,1000,430,730,430,{c:C.w,w:26,p:A.p(4,2,1.4)});t('w',980,500,'海岸線往西推',{p:A.p(4,3,.5),dir:'n',big:1.15})}t('z',830,520,'變成陸地了',{p:lb?(f>.9?1:0):A.i===5?A.p(5,3,.5):0,dir:'n',big:1.25,c:'#7DB770'})},
lab:{t:'拉拉看：從四百年前到現在',ctl:[{k:'f',n:'時間',l:'四百年前',r:'現在',v:0}],say:v=>v.f<.1?'沙洲圍著*潟湖*，大船可以開進來。':v.f<.55?'河川的*泥沙*一直堆，潟湖變淺、變小了。':v.f<.9?'海岸線往*西*推進，船進不來了。':'潟湖被*填平*，變成今天的臺南安平。'},
quiz:[{q:'四百年前的「台江內海」是什麼？',o:['沙洲圍成的潟湖','一座高山','一條大河'],a:0,e:'外面有沙洲擋住風浪，裡面是平靜的潟湖。'},{q:'台江內海後來為什麼變成陸地？',o:['河川泥沙堆積，加上人們開墾','海水被太陽曬乾','板塊把它抬高'],a:0,e:'泥沙愈堆愈多，再加上人為開發，潟湖就被填平了。'},{q:'「大員」是現在的哪裡？',o:['臺南安平','臺北淡水','高雄左營'],a:0,e:'大員就是今天的臺南安平。'}]});
})();
