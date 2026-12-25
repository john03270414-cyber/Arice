/* 數學教學（一）：分數、算式、時間。背景是切割墊，東西都是紙做的。 */
(function(){
'use strict';
const G=window.GEO,{cl,lerp,E}=G,U=G.U,K=G.K,C=U.C;
const OR='#F2994A',BL='#4FA9D6',GN='#5DBB7A',RD='#E8736A',INK=C.ink;const inn=(a,b,x)=>U.ss(a,b,x);

/* ========== 分數加法 ========== */
const cake=(g,x,y,w,h,o)=>K.cake(g,x,y,w,h,o);
/* 一整組：A 是直的切、B 是橫的切。cut 0~1 切成一樣大；fly 0~1 小塊飛到右邊 */
function addScene(g,A,o){const{na,da,nb,db,cut,mv,fly}=o;const W=lerp(400,300,mv),H=lerp(300,240,mv),y=lerp(210,240,mv),ax=lerp(260,230,mv),bx=lerp(940,650,mv),cx=1070;
  const la=o.la||0,lb=o.lb||0;
  cake(g,ax,y,W,H,{cols:da,rows:cut>0?db:1,pr:cut,c:OR,on:(c,r)=>c<na,lift:la});const cb=o.cutB==null?cut:o.cutB;cake(g,bx,y,W,H,{cols:cb>0?da:1,rows:db,pc:cb,c:BL,on:(c,r)=>r<nb,lift:lb});
  if(mv>.02&&mv<1.01){g.save();g.globalAlpha*=mv;cake(g,cx,y,W,H,{cols:da,rows:db,on:()=>false});K.t(g,'+',(ax+W+bx)/2,y+H/2,74);K.t(g,'=',(bx+W+cx)/2,y+H/2,74);
    const cw=W/da,rh=H/db,n1=na*db,all=[];for(let c=0;c<na;c++)for(let r=0;r<db;r++)all.push([ax+c*cw,y+r*rh,OR]);for(let r=0;r<nb;r++)for(let c=0;c<da;c++)all.push([bx+c*cw,y+r*rh,BL]);
    all.forEach((q,i)=>{const t=cl(fly*(all.length+3)/3-i/3,0,1);if(t<=0)return;const k=E.io(t),tc=Math.floor(i/db),tr=i%db,X=lerp(q[0],cx+tc*cw,k),Y=lerp(q[1],y+tr*rh,k)-Math.sin(k*Math.PI)*90;K.slab(g,X+4.5,Y+4.5,cw-9,rh-9,q[2],1)});g.restore()}
  return {ax,bx,cx,y,W,H}}
G.add('mfadd',{t:'分母不一樣，怎麼加？',sub:'先通分，切成一樣大再加',c:'#E07F2E',poster:4,
steps:[{s:'兩個一樣大的蛋糕。阿杰吃了 *1/2* 個，小雨吃了 *1/3* 個，一共吃了多少？',d:7,fx:[[.4,'pop'],[1.2,'pop']],ask:{o:['2/5','5/6'],a:1}},
 {s:'先看這兩塊：一塊大、一塊小。*大小不一樣*，不能直接數成 2 塊。',d:7,fx:[[.5,'whoosh'],[2.6,'pop'],[3.4,'pop']]},
 {s:'那就把兩個蛋糕，都切成*一樣大*的小塊。2 和 3 的最小公倍數是 6，都切成 6 塊。',d:9,fx:[[1,'crack'],[2.2,'crack'],[3.6,'crack'],[5,'pop']]},
 {s:'數數看：1/2 變成 *3 小塊*，1/3 變成 *2 小塊*。這就叫做*通分*。',d:8.5,fx:[[.6,'tick'],[1.1,'tick'],[1.6,'tick'],[2.8,'tick'],[3.3,'tick'],[4.6,'pop'],[5.4,'pop']]},
 {s:'現在每一塊都一樣大，可以加了！3 塊加 2 塊，是 5 塊，就是 *5/6*。',d:9,fx:[[1.4,'pop'],[1.9,'pop'],[2.4,'pop'],[2.9,'pop'],[3.4,'pop'],[5.4,'ok']]},
 {s:'如果寫成 2/5，會比 1/2 還要小。*愈加愈少*，一定不對！',d:8,fx:[[.6,'pop'],[2,'pop'],[4.4,'no']]},
 {s:'記住三步：先*通分*，再把*分子相加*，*分母不變*。',d:8,fx:[[.5,'pop'],[1.8,'pop'],[3.1,'pop'],[4.6,'star']]}],
draw(g,A){K.mat(g,A);const i=A.i,p=A.p.bind(A);
  if(A.lab){const v=A.v,F=[[1,2],[1,3]][v.a],Q=[[1,5],[2,5]][v.b];v._c=(v._c||0)+((v.c?1:0)-(v._c||0))*.09;v._f=v.c?Math.min(1,(v._f||0)+.012):0;const o={na:F[0],da:F[1],nb:Q[0],db:Q[1],cut:v._c<.02?0:v._c,mv:1,fly:v._f};const R=addScene(g,A,o),d=F[1]*Q[1],x=F[0]*Q[1],y=Q[0]*F[1];
    const Y=640;K.eqc(g,v._c>.5?[{v:[x,d],c:'#C8651B'}]:[{v:F,c:'#C8651B'}],R.ax+R.W/2,Y,70);K.eqc(g,v._c>.5?[{v:[y,d],c:'#1F78A6'}]:[{v:Q,c:'#1F78A6'}],R.bx+R.W/2,Y,70);K.eqc(g,v._f>.9?[[x+y,d]]:['？'],R.cx+R.W/2,Y,70);return}
  if(i<=4){const cut=i<2?0:i===2?p(2,3.1,.5):1,cutB=i<2?0:i===2?p(2,4.5,.5):1,mv=i===4?p(4,0,1.1):0,fly=i===4?p(4,1.3,3.4,E.lin):0;const bob=i===1?Math.sin(Math.min(1,A.ts/.8)*Math.PI/2)*16:0;const R=addScene(g,A,{na:1,da:2,nb:1,db:3,cut,cutB,mv,fly,la:bob,lb:bob});
    if(i===0){U.pop(g,'boy',460,900,1.15,p(0,.2,.6));U.pop(g,'girl',1140,900,1.15,p(0,.9,.6));K.eqc(g,[{v:[1,2],c:'#C8651B'}],690,770,66,{p:p(0,1.6,.5)});K.eqc(g,[{v:[1,3],c:'#1F78A6'}],1345,770,66,{p:p(0,2.4,.5)})}
    if(i===1){A.tag('a',R.ax+R.W*.25,R.y-34,'這塊比較大',{p:p(1,2.4,.5),big:1.25,c:OR});A.tag('b',R.bx+R.W*.5,R.y-34,'這塊比較小',{p:p(1,3.2,.5),big:1.25,c:BL});K.eqc(g,[{v:[1,2],c:'#C8651B'},'和',{v:[1,3],c:'#1F78A6'},{v:'不能直接加',p:p(1,4.4,.5),c:'#C8453B'}],800,700,70,{p:p(1,3.8,.5)})}
    if(i===2){const kx=t=>cl((A.ts-t)/.9,0,1);[[1,0,R.y+R.H/3],[2.2,0,R.y+R.H*2/3]].forEach(([t,,y],j)=>{const k=kx(t);if(k>0&&cut<=0)U.line(g,[[R.ax,y],[R.ax+R.W*k,y]],1,{c:'rgba(120,70,20,.6)',w:6});if(k>0&&k<1){g.save();g.translate(R.ax-30+(R.W+60)*k,y);g.rotate(Math.PI/2);U.put(g,'knife',0,0,.8);g.restore()}});const k=kx(3.6);if(k>0&&cutB<=0)U.line(g,[[R.bx+R.W/2,R.y],[R.bx+R.W/2,R.y+R.H*k]],1,{c:'rgba(20,60,90,.55)',w:6});if(k>0&&k<1)U.put(g,'knife',R.bx+R.W/2,R.y-150+(R.H+60)*k,.8);
      K.eqc(g,['2 和 3 的最小公倍數：',{v:'6',c:'#C8453B'}],800,700,60,{p:p(2,4.6,.5)})}
    if(i===3){const n=(x,y,t,k)=>K.t(g,k,x,y,58,{c:C.w,p:p(3,t,.35),k:'rgba(23,52,60,.45)',kw:9});[0,1,2].forEach(r=>n(R.ax+R.W*.25,R.y+R.H*(r+.5)/3,.6+r*.5,r+1));[0,1].forEach(c=>n(R.bx+R.W*(c+.5)/2,R.y+R.H/6,2.8+c*.5,c+1));
      K.eqc(g,[{v:[1,2],c:'#C8651B'},'=',{v:[3,6],c:'#C8651B'}],R.ax+R.W/2,680,72,{p:p(3,4.4,.5)});K.eqc(g,[{v:[1,3],c:'#1F78A6'},'=',{v:[2,6],c:'#1F78A6'}],R.bx+R.W/2,680,72,{p:p(3,5.2,.5)})}
    if(i===4){const Y=650;K.eqc(g,[{v:[3,6],c:'#C8651B'}],R.ax+R.W/2,Y,72,{p:p(4,.6,.5)});K.eqc(g,[{v:[2,6],c:'#1F78A6'}],R.bx+R.W/2,Y,72,{p:p(4,.9,.5)});K.t(g,'+',(R.ax+R.W+R.bx)/2,Y,74,{p:p(4,.9,.5)});K.t(g,'=',(R.bx+R.W+R.cx)/2,Y,74,{p:p(4,4.8,.4)});K.eqc(g,[[5,6]],R.cx+R.W/2,Y,72,{p:p(4,5.2,.5),bg:'#FFE9A8'})}}
  if(i===5){const L=760,x=460,b=(y,n,d,c,t,w)=>{const q=p(5,t,.8);if(q<=0)return;U.paper(g,'rgba(255,255,255,.9)',z=>U.rr(z,x-12,y-12,L+24,134,16),{sh:12,sy:6});for(let j=0;j<d;j++){const on=j<n;K.slab(g,x+L/d*j+4,y,L/d-8,110,on?c:'#F0E6D2',on&&q>.5)}K.eqc(g,[{v:[n,d],c:w}],x-130,y+55,64,{p:q})};b(190,1,2,OR,.4,'#C8651B');b(400,2,5,'#B9C9CC',1.8,'#5B7178');U.line(g,[[x+L/2,150],[x+L/2,560]],p(5,2.8,.8),{c:C.y,w:7,dash:[18,14]});A.tag('s',x+L*.4+0,556,'比 1/2 還短！',{p:p(5,3.8,.5),dir:'u',big:1.3,c:RD});K.eqc(g,[[1,2],'+',[1,3],'=',{v:[2,5],c:'#C8453B'}],760,796,60,{p:p(5,4.2,.4)});K.x(g,1060,796,44,p(5,4.8,.6))}
  if(i===6){K.sum(g,A,[{n:1,c:OR,eq:['先通分：',[1,2],'=',[3,6],'，',[1,3],'=',[2,6]]},{n:2,c:BL,eq:['分子相加：3 + 2 = 5']},{n:3,c:GN,eq:['分母不變：',[5,6]]}],p(6,.3,4.6,E.lin),{rh:170,y:440,w:960,sz:64})}},
lab:{t:'換你切切看：怎樣才能加在一起？',ctl:[{k:'a',b:[[0,'1/2'],[1,'1/3']],v:0},{k:'b',b:[[0,'1/5'],[1,'2/5']],v:1},{k:'c',b:[[0,'還沒切'],[1,'切成一樣大']],v:0}],on(k,v){if(k!=='c')v._f=0;else v._f=0},say:v=>{const F=[[1,2],[1,3]][v.a],Q=[[1,5],[2,5]][v.b],d=F[1]*Q[1],x=F[0]*Q[1],y=Q[0]*F[1];return v.c?`都切成 *${d} 小塊*：${x} 塊加 ${y} 塊，是 ${x+y}/${d}。`:'一塊大、一塊小，還不能加。先把它們*切成一樣大*！'}},
quiz:[{q:'為什麼 1/2 + 1/3 要先通分？',o:['要切成一樣大的小塊，才能一起數','因為分子要一樣大','因為答案要比較小'],a:0,e:'每一塊一樣大，才能直接把塊數加起來。'},{q:'1/4 和 1/6 通分，最小公分母是多少？',o:['12','10','24'],a:0,e:'4 和 6 的最小公倍數是 12。24 也可以用，但是數字比較大。'},{q:'1/4 + 1/6 = ？',o:['5/12','2/10','2/12'],a:0,e:'通分成 3/12 + 2/12，分子相加是 5，分母不變。'}]});

/* ========== 帶分數減法：借 1 ========== */
const PX=[290,545,800,1055,1310],PY=300,PR=100;
G.add('mfsub',{t:'分數不夠減，怎麼辦？',sub:'帶分數減法，借 1 就好',c:'#D2603A',poster:3,
steps:[{s:'桌上有 *3又1/4* 個披薩，要分給隔壁班 *1又1/2* 個，會剩下多少？',d:7.5,fx:[[.4,'pop'],[.8,'pop'],[1.2,'pop'],[1.6,'pop'],[3.4,'whoosh']]},
 {s:'先看零散的那一塊：只有 1/4，要拿出 1/2。夠不夠？',d:5.5,fx:[[.6,'pop'],[1.6,'pop']],ask:{o:['夠','不夠'],a:1}},
 {s:'把 1/2 切成 *2/4*，塊塊一樣大。零散的只有 1 塊，要拿 2 塊，*不夠減*。',d:8.5,fx:[[.8,'crack'],[4.4,'no']]},
 {s:'別怕！打開一個完整的披薩，切成 4 塊。1 就是 *4/4*，這叫做*借 1*。',d:9,fx:[[.8,'whoosh'],[1.8,'crack'],[2.6,'crack'],[5,'pop']]},
 {s:'現在零散的有 4 + 1 = *5 塊*。拿走 2 塊，剩下 *3 塊*。',d:8,fx:[[2.6,'pop'],[3.3,'pop'],[5.2,'ok']]},
 {s:'完整的有 2 個，拿走 1 個，剩 1 個。所以答案是 *1又3/4*。',d:8,fx:[[1.4,'whoosh'],[4,'star']]},
 {s:'小心！不可以反過來，用大的減小的。*不夠減，就跟整數借 1*。',d:8,fx:[[1.6,'no'],[4.2,'ok']]}],
draw(g,A){K.mat(g,A,{a:'#3B7F8C',b:'#255A68'});const i=A.i,p=A.p.bind(A);
  if(A.lab){const k=Math.round(A.v.n),left=13-k,w=Math.floor(left/4),r=left%4;const need=k>1;/* 剩下的 */let x=0;for(let j=0;j<w;j++)K.pizza(g,PX[x++],PY,PR);if(r||!w){K.pizza(g,PX[x++],PY,PR,{n:4,k:r,ex:6})}for(;x<4;x++)K.pizza(g,PX[x],PY,PR,{n:1,k:0,dish:.35});const tw=Math.floor(k/4),tr=k%4;let y=0;const T=[330,520,710,900];for(let j=0;j<tw;j++)K.pizza(g,T[y++],690,78);if(tr)K.pizza(g,T[y++],690,78,{n:4,k:tr,ex:5});A.tag('l',220,PY-150,'剩下的',{dir:'n',big:1.2,c:GN});A.tag('m',220,560,'拿走的',{p:k?1:0,dir:'n',big:1.2,c:RD});const mix=n=>n%4===0?String(n/4):n<4?[n,4]:[Math.floor(n/4),n%4,4];K.eqc(g,[[3,1,4],'−',mix(k),'=',{v:mix(left),c:'#C8453B'}],1220,690,56);return}
  if(i<6){const brw=i<3?0:i===3?p(3,1.4,2):1,opn=i===3?p(3,.4,.9):i>3?1:0;
    const tk=j=>i===4?p(4,2.4+j*.7,.9):i>4?1:0,wh=i===5?p(5,1,1.1):0;
    PX.slice(0,2).forEach((x,j)=>{if(i===0&&p(0,.3+j*.4,.5)<=0)return;const q=i===0?E.back(p(0,.3+j*.4,.5)):1;if(j===1&&wh>0){K.pizza(g,x,PY,PR,{n:1,k:0,dish:.4});K.pizza(g,lerp(x,1055,wh),lerp(PY,690,wh)-Math.sin(wh*Math.PI)*60,lerp(PR,PR*.92,wh))}else K.pizza(g,x,PY,PR*q)});
    /* 第三個：借 1 的那個 */const q2=i===0?E.back(p(0,1.1,.5)):1;if(q2>0.05){const y=PY-Math.sin(opn*Math.PI)*24;K.pizza(g,PX[2],y,PR*q2,brw>0?{n:4,ex:brw*13,on:s=>!(i>=4&&s<2&&tk(s)>0)}:{})}
    const q3=i===0?E.back(p(0,1.5,.5)):1;if(q3>.05)K.pizza(g,PX[3],PY,PR*q3,{n:4,k:1,ex:brw*6});
    if(i===4||i===5)for(let s=0;s<2;s++){const t=tk(s);if(t<=0)continue;const a=-Math.PI/2+(s+.5)*Math.PI/2,x0=PX[2]+Math.cos(a)*13,y0=PY+Math.sin(a)*13;const X=lerp(x0,PX[4]+Math.cos(a)*5,t),Y=lerp(y0,PY+Math.sin(a)*5,t)-Math.sin(t*Math.PI)*110;if(s===0)K.pizza(g,PX[4],PY,PR,{n:1,k:0,dish:1});K.slice(g,X,Y,PR,-Math.PI/2+s*Math.PI/2,s*Math.PI/2)}
    /* 要拿走的樣子（虛線） */if(i>=1&&i<=4){const a=i===1?p(1,.8,.6):1;g.save();g.globalAlpha*=a*(i===4?.6:1);if(i<4)K.pizza(g,PX[4],PY,PR,{n:1,k:0,dish:.55});g.strokeStyle=C.y;g.lineWidth=6;g.setLineDash([14,12]);g.beginPath();g.moveTo(PX[4],PY-PR);g.arc(PX[4],PY,PR,-Math.PI/2,Math.PI/2);g.closePath();g.stroke();if(i>=2){const c=i===2?p(2,.8,.8):1;g.beginPath();g.moveTo(PX[4],PY);g.lineTo(PX[4]+PR*c,PY);g.stroke()}g.restore();A.tag('n',PX[4],PY-PR-26,i===1?(A.k<.45?'要 1/2':'要拿走 1/2'):A.k<.45?'要 2 塊':'要拿 2 塊',{p:i===4?0:a,c:C.y,big:1.1});A.tag('h',PX[3],PY-PR-26,i>=2?(A.k<.45?'有 1 塊':'只有 1 塊'):A.k<.45?'有 1/4':'零散的 1/4',{p:i===4?0:i===1?p(1,.2,.5):1,c:OR,big:1.1})}
    if(i===2)A.tag('no',(PX[3]+PX[4])/2,PY+PR+62,'只有 1 塊，不夠拿 2 塊',{p:p(2,4.2,.5),dir:'n',big:1.25,c:RD});
    if(i===3)A.tag('br',PX[2],PY+PR+22,'1 個 = 4/4',{p:p(3,4.8,.5),dir:'u',big:1.3,c:GN});
    if(i===4){A.tag('q',(PX[2]+PX[3])/2,PY-PR-66,p(4,4.8,.1)>0?'剩下 3 塊':'零散的一共 5 塊',{p:p(4,.6,.5),dir:'n',big:1.3,c:OR})}
    const e=['−'];const RC='#C8453B';let L;if(i===0)L=[[3,1,4],{v:'−',p:p(0,3.2,.4)},{v:[1,1,2],p:p(0,3.4,.5)}];else if(i===1)L=[{v:[3,1,4],cn:RC},'−',{v:[1,1,2],cn:RC}];else if(i===2)L=[{v:[3,1,4]},'−',{v:p(2,1.4,.1)>0?[1,2,4]:[1,1,2],c:RC}];else if(i===3)L=p(3,5,.1)>0?[{v:[2,5,4],c:RC},'−',[1,2,4]]:[[3,1,4],'−',[1,2,4]];else if(i===4)L=[[2,5,4],'−',[1,2,4],{v:'→',a:.5,p:p(4,4.8,.3)},{v:'剩 3 塊',c:RC,p:p(4,4.8,.4)}];else L=[[2,5,4],'−',[1,2,4],'=',{v:[1,3,4],c:RC,p:p(5,3.8,.5)}];K.eqc(g,L,i===5?590:800,i===5?690:680,84,{p:i===0?p(0,2.6,.5):1})}
  if(i===6){K.eqc(g,[[3,1,4],'−',[1,2,4]],800,180,72,{p:p(6,.2,.5)});K.card(g,800,400,1080,190,{p:p(6,.9,.5),c:'#FBE4E1'});if(p(6,1,.5)>.5){K.eq(g,[[2,4],'−',[1,4],'=',[1,4],'，所以是',[2,1,4]],740,400,60,{c:'#8E2A22'});K.x(g,1250,400,40,p(6,1.6,.6))}K.card(g,800,640,1080,190,{p:p(6,3.2,.5),c:'#DDF3E6'});if(p(6,3.3,.5)>.5){K.eq(g,['借 1：',[2,5,4],'−',[1,2,4],'=',[1,3,4]],740,640,60,{c:'#125B37'});K.ok(g,1250,640,40,p(6,4,.6))}}},
lab:{t:'拉拉看：從 3又1/4 個披薩拿走幾塊？',ctl:[{k:'n',n:'拿走幾塊（一塊是 1/4 個）',l:'0 塊',r:'13 塊',a:0,z:13,s:1,v:1}],say:v=>{const k=Math.round(v.n);return k===0?'還沒拿。桌上有 3又1/4 個。':k===1?'零散的剛好 1 塊，*夠減*。':k===13?'全部拿光了！':(k-1)%4===0?'零散的剛好拿完，只剩完整的披薩。':'零散的不夠，就打開一個完整的，*借 1* 變成 4 塊。'}},
quiz:[{q:'2又1/6 借 1，會變成什麼？',o:['1又7/6','1又1/6','3又1/6'],a:0,e:'1 就是 6/6，6/6 加上 1/6 是 7/6。'},{q:'分數部分不夠減的時候，要怎麼做？',o:['跟整數借 1','反過來，用大的減小的','直接寫 0'],a:0,e:'反過來減，答案就錯了。借 1 才對。'},{q:'3又1/4 − 1又2/3 = ？',o:['1又7/12','2又5/12','2又7/12'],a:0,e:'通分後 3又3/12 借 1，變成 2又15/12，再減 1又8/12。'}]});

/* ========== 四則運算 ========== */
const coin=(g,x,y,r,n)=>{g.save();g.fillStyle='rgba(8,36,40,.28)';g.beginPath();g.arc(x,y+6,r,0,7);g.fill();g.fillStyle='#C98A2E';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.fillStyle='#F2BE4A';g.beginPath();g.arc(x,y,r*.88,0,7);g.fill();g.strokeStyle='#FBE2A0';g.lineWidth=3;g.beginPath();g.arc(x,y,r*.74,0,7);g.stroke();K.t(g,n,x,y,r*.95,{c:'#8A5A16'});g.restore()};
/* 一點一點把算式算完：回傳哪些符號現在可以算 */
const isN=t=>typeof t==='number',MD=t=>t==='×'||t==='÷',AS=t=>t==='+'||t==='−';
const canDo=(T,i)=>{if(!isN(T[i-1])||!isN(T[i+1]))return false;let a=i,b=i;while(a>0&&T[a-1]!=='(')a--;while(b<T.length-1&&T[b+1]!==')')b++;const par=T[a-1]==='('&&T[b+1]===')';if(!par&&T.includes('('))return MD(T[i])&&!(MD(T[i-2]))&&T[i+2]!=='('&&T[i-2]!==')';if(MD(T[i]))return !(i-2>=a&&MD(T[i-2]));for(let j=a;j<=b;j++)if(MD(T[j]))return false;for(let j=a;j<i;j++)if(AS(T[j]))return false;return true};
const doOp=(T,i)=>{const[a,o,b]=[T[i-1],T[i],T[i+1]],r=o==='+'?a+b:o==='−'?a-b:o==='×'?a*b:a/b;const N=[...T.slice(0,i-1),r,...T.slice(i+2)];for(let j=1;j<N.length-1;j++)if(N[j-1]==='('&&N[j+1]===')'){N.splice(j+1,1);N.splice(j-1,1);break}return N};
const EX=[[36,'+',24,'÷',6],['(',36,'+',24,')','÷',6],[48,'÷',4,'×',2],[120,'−','(',15,'+',25,')','×',2]];
G.mcalc={canDo,doOp,EX};
/* 樓梯：愈高的愈先算 */
const stairs=(g,A,p1,p2,p3)=>{const b=(x,y,w,h,c,t,s,p,n)=>{if(p<=0)return;const k=E.back(cl(p,0,1));g.save();g.translate(0,(1-k)*60);g.globalAlpha*=Math.min(1,p*2);U.paper(g,c,z=>U.rr(z,x,y,w,900-y+40,16),{sh:14,sy:4});K.t(g,t,x+w/2,y+64,s,{});K.t(g,n,x+w/2,y+142,46,{a:.92});g.restore()};b(960,560,340,0,BL,'+  −',84,p1,p3>0?'最後算':'後算');b(630,430,340,0,OR,'×  ÷',84,p2,p3>0?'第二個算':'先算');b(300,300,340,0,RD,'(    )',84,p3,'最先算')};
G.add('mcalc',{t:'一長串的算式，要先算哪裡？',sub:'括號、乘除、加減的順序',c:'#D9593A',poster:2,
steps:[{s:'小明有 *100 元*，買了 3 枝筆，一枝 *20 元*。會剩下多少錢？',d:7,fx:[[.4,'pop'],[1.8,'pop'],[2.2,'pop'],[2.6,'pop']],ask:{o:['40 元','240 元'],a:0}},
 {s:'如果從左邊一直算：100 − 20 = 80，80 × 3 = 240。買東西，錢還*變多*？不對！',d:9.5,fx:[[1.6,'tick'],[3.6,'tick'],[5.4,'no']]},
 {s:'要先知道 3 枝筆花多少錢，所以*先算乘法*：20 × 3 = 60 元。',d:8.5,fx:[[1.2,'pop'],[2,'pop'],[2.8,'pop'],[4.6,'ok']]},
 {s:'再用 100 元去減：100 − 60 = *40 元*。',d:6,fx:[[2,'ok']]},
 {s:'所以算式裡有加減、也有乘除，要*先算乘除，後算加減*。',d:7,fx:[[.4,'pop'],[1.6,'pop']]},
 {s:'如果有*括號*，括號最大，要最先算！',d:7,fx:[[.4,'pop'],[1.8,'star']]},
 {s:'只有乘和除的時候，就*從左邊算到右邊*，不可以跳著算。',d:9,fx:[[1.4,'tick'],[2.8,'ok'],[5,'no']]}],
draw(g,A){K.mat(g,A,{a:'#4B6FA0',b:'#324E78'});const i=A.i,p=A.p.bind(A);const RC='#C8453B';
  if(A.lab){const v=A.v,T=v.T||EX[v.e];v._pp=(v._pp||0)+(1-(v._pp||0))*.12;v._sh=(v._sh||0)*.88;const sz=T.length>7?84:104,big=T.length===1;const L=T.map((t,j)=>({v:String(t),c:isN(t)?INK:t==='('||t===')'?RC:'#fff'}));const W=K.eqw(g,L,sz,.42)+sz*1.1,Y=350;K.card(g,800,Y,Math.max(W,360),sz*2.3,{c:big?'#DDF3E6':C.w});g.save();g.translate(Math.sin(A.t*46)*v._sh*22,0);
    /* 先量位置，再畫按鈕，最後寫字 */g.save();g.globalAlpha=0;const B=K.eq(g,L,800,Y,sz,{gp:.42});g.restore();v._B=B.map((b,j)=>({x:b.x,ok:!isN(T[j])&&T[j]!=='('&&T[j]!==')'}));B.forEach((b,j)=>{if(!v._B[j].ok)return;const pu=1+.05*Math.sin(A.t*4+j);g.fillStyle=v._bad===j?'#C8453B':'#4B6FA0';g.beginPath();g.arc(b.x,Y,sz*.5*pu,0,7);g.fill()});K.eq(g,L,800,Y,sz,{gp:.42});g.restore();
    (v.log||[]).forEach((s,j)=>{K.eqc(g,[s],800,560+j*92,54,{bg:'rgba(255,255,255,.9)',px:.9})});if(big)K.ok(g,800+Math.max(W,360)/2-10,Y-90,40,v._pp);return}
  if(i<=3){const nC=10;/* 硬幣 */const buy=j=>i===2?p(2,1.2+Math.floor(j/2)*.8+(j%2)*.12,.7):i>2?1:0;const px=[1010,1160,1310];px.forEach((x,j)=>{const q=i===0?p(0,1.8+j*.4,.5):1;U.pop(g,'pen1',x,470,1.75,q);if(q>.6&&(A.k>.45||j===1))A.tag('pt'+j,x,190,A.k>.45?'20 元':'一枝 20 元',{p:i===0?p(0,2.1+j*.4,.4):1,dir:'n',c:RD})});
    for(let j=0;j<nC;j++){const q=i===0?p(0,.4+j*.06,.4):1;if(q<=0)continue;const x0=300+(j%5)*110,y0=250+Math.floor(j/5)*120,b=j<6?buy(j):0,k=E.io(b),x=lerp(x0,(px[Math.floor(j/2)]||x0)+(j%2?36:-36),k),y=lerp(y0,540,k)-Math.sin(k*Math.PI)*120;const hl=i===3&&j>=6;if(hl){g.save();g.globalAlpha=.5+.5*Math.sin(A.t*5);g.strokeStyle=C.y;g.lineWidth=8;g.beginPath();g.arc(x,y,58,0,7);g.stroke();g.restore()}coin(g,x,y,48*Math.min(1,E.back(q)),10)}
    if(i===0)A.tag('m',520,170,'100 元',{p:p(0,1,.5),dir:'n',big:1.3,c:C.y});
    if(i===2)A.tag('c',1160,620,'一共 60 元',{p:p(2,4.4,.5),dir:'u',big:1.25,c:RD});if(i===3)A.tag('l',630,480,'剩下 40 元',{p:p(3,1.8,.5),dir:'u',big:1.35,c:GN});
    const Y=i===1?640:730;if(i===0)K.eqc(g,['100','−','20','×','3','=','？'],800,Y,84,{p:p(0,3.6,.5)});
    if(i===1){K.eqc(g,[{v:'100 − 20',c:RC},{v:'× 3'}],620,Y-20,70,{});K.eqc(g,['80 × 3'],620,Y+110,70,{p:p(1,1.8,.5)});K.eqc(g,[{v:'= 240 元？',c:RC}],1010,Y+110,70,{p:p(1,3.6,.5)});K.x(g,1335,Y+110,42,p(1,5.4,.6));U.pop(g,'boyw',1250,Y+30,.9,p(1,4.6,.5))}
    if(i===2)K.eqc(g,['100','−',{v:'20 × 3',c:RC,hl:'#FFE9A8'}],640,Y+40,84);
    if(i===3)K.eqc(g,['100','−','60','=',{v:'40',c:RC,p:p(3,1.8,.5)}],800,Y,84)}
  if(i===4){stairs(g,A,p(4,.3,.6),p(4,1.5,.6),0);K.eqc(g,['100','−',{v:'20 × 3',c:RC,hl:'#FFE9A8'}],800,190,84,{p:p(4,2.6,.5)})}
  if(i===5){stairs(g,A,1,1,p(5,.3,.7));K.eqc(g,[{v:'(36 + 24)',c:RC,hl:'#FFE9A8'},'÷','6',{v:'=',p:p(5,3.4,.4)},{v:'10',p:p(5,3.6,.4)}],880,170,78,{p:p(5,2,.5)})}
  if(i===6){K.card(g,800,290,1120,300,{c:'#DDF3E6',p:p(6,.2,.5)});if(p(6,.4,.5)>.5){K.eq(g,[{v:'48 ÷ 4',c:RC,hl:p(6,1.2,.1)>0?'#FFE9A8':null},'×','2'],520,290,78,{c:INK});K.eq(g,[{v:'= 12 × 2',p:p(6,1.8,.4)},{v:'= 24',p:p(6,2.8,.4),c:'#125B37'}],1000,290,72,{c:INK});K.ok(g,1300,200,34,p(6,3,.5))}K.card(g,800,620,1120,240,{c:'#FBE4E1',p:p(6,4,.5)});if(p(6,4.2,.5)>.5){K.eq(g,['48','÷',{v:'4 × 2',c:RC}],520,620,78,{c:INK});K.eq(g,['= 48 ÷ 8','= 6'],1000,620,72,{c:INK});K.x(g,1300,550,32,p(6,5,.6))}}},
lab:{t:'點一點：先算哪一個符號？',ctl:[{k:'e',b:[[0,'36 + 24 ÷ 6'],[1,'(36 + 24) ÷ 6'],[2,'48 ÷ 4 × 2'],[3,'120 − (15 + 25) × 2']],v:0}],init(v){v.T=EX[v.e].slice();v.log=[];v.m=''},on(k,v){v.T=EX[v.e].slice();v.log=[];v.m='';v._bad=null},
 tap(x,y,v){const B=v._B||[];let h=-1,d=80;B.forEach((b,j)=>{const q=Math.hypot(b.x-x,350-y);if(b.ok&&q<d){d=q;h=j}});if(h<0)return;if(canDo(v.T,h)){const T=v.T;v.log=[...v.log,`${T[h-1]} ${T[h]} ${T[h+1]}`].slice(-3);v.T=doOp(T,h);v._bad=null;v._pp=0;v.m='';G.FX.play(v.T.length===1?'star':'ok')}else{v._sh=1;v._bad=h;v.m='bad';G.FX.play('no')}},
 say:v=>{const T=v.T||EX[v.e];return T.length===1?`算完了，答案是 *${T[0]}*！換一題試試看。`:v.m==='bad'?(T.includes('(')?'還不能先算這個，*括號*裡面要最先算。':T.some(MD)?'還不能先算這個。先找*乘和除*，而且要*從左邊*開始。':'加減要*從左邊*開始。'):v.log&&v.log.length?'算對了！再來呢？':'點藍色的圓圈，照順序把它算完。'}},
quiz:[{q:'100 − 8 × 7 = ？',o:['44','644','92'],a:0,e:'先算 8 × 7 = 56，再算 100 − 56 = 44。'},{q:'120 − (15 + 25) × 2，要最先算哪裡？',o:['15 + 25','25 × 2','120 − 15'],a:0,e:'括號裡面最先算。再來乘法，最後才是減法。'},{q:'72 ÷ 8 × 3 = ？',o:['27','3','24'],a:0,e:'只有乘和除，從左邊開始：72 ÷ 8 = 9，9 × 3 = 27。'}]});

/* ========== 簡便算法 ========== */
const arr=(g,x,y,w,h,c,o)=>{o=o||{};K.slab(g,x,y,w,h,c,0);g.save();g.globalAlpha*=.35;g.strokeStyle='#fff';g.lineWidth=2;const n=o.n||0,m=o.m||0;g.beginPath();for(let i=1;i<n;i++){g.moveTo(x+w*i/n,y+4);g.lineTo(x+w*i/n,y+h-8)}for(let j=1;j<m;j++){g.moveTo(x+4,y+h*j/m);g.lineTo(x+w-4,y+h*j/m)}g.stroke();g.restore();if(o.t)K.t(g,o.t,x+w/2,y+h/2,o.sz||66,{k:'rgba(23,52,60,.28)',kw:10,p:o.tp})};
G.add('mquick',{t:'聰明算：湊成 100 最好算',sub:'找一樣的數，先合起來',c:'#8E6BB0',poster:2,
steps:[{s:'48 × 7 + 52 × 7，要乘兩次再相加，好麻煩。有沒有*聰明的方法*？',d:7.5,fx:[[.5,'pop'],[1.5,'pop']]},
 {s:'把它們畫成兩個長方形。看到了嗎？兩個*一樣高*，都是 7！',d:7,fx:[[2.2,'tick'],[2.8,'tick']]},
 {s:'一樣高，就可以推在一起，變成*一個大長方形*。',d:6.5,fx:[[.6,'whoosh'],[2,'pop']]},
 {s:'長是 48 + 52 = *100*，高是 7。100 × 7 = *700*，一次就算好了！',d:8.5,fx:[[1,'pop'],[4,'ok']]},
 {s:'再看 *99 × 8*。99 只差 1 就是 100，先當成 100 來算。',d:7.5,fx:[[.5,'pop'],[3,'pop']]},
 {s:'100 × 8 = 800，多算了 1 個 8，再把它*拿掉*：800 − 8 = *792*。',d:9,fx:[[1,'pop'],[3.4,'whoosh'],[5.4,'ok']]},
 {s:'還有一招：看到 *25* 就找 *4*，因為 25 × 4 剛好是 100。',d:8,fx:[[.5,'pop'],[.8,'pop'],[1.1,'pop'],[1.4,'pop'],[2.8,'star']]}],
draw(g,A){K.mat(g,A,{a:'#6A5A9E',b:'#473B75'});const i=A.i,p=A.p.bind(A);const RC='#C8453B';
  if(A.lab){const k=Math.round(A.v.k),n=14,u=74,x=800-n*u/2,y=210,h=330;v0(A.v,k);const X=A.v._x;arr(g,x-8,y,X*u-4,h,OR,{n:k,m:6,t:X>1.6?`${k} × 6`:'',sz:64});arr(g,x+X*u+8,y,(n-X)*u-4,h,BL,{n:n-k,m:6,t:n-X>1.6?`${n-k} × 6`:'',sz:64});K.dim(g,x,y-20,x+X*u-8,y-20,String(k),{of:-14,td:-46});K.dim(g,x+X*u+8,y-20,x+n*u,y-20,String(n-k),{of:-14,td:-46});K.eqc(g,[{v:String(k*6),c:'#C8651B'},'+',{v:String((n-k)*6),c:'#1F78A6'},'=',{v:'84',c:RC}],800,690,84);return}
  if(i<=3){const mg=i<2?0:i===2?p(2,.5,1.3):1,gap=lerp(90,0,mg),u=lerp(10,10.4,0),x=800-(1000+gap)/2,y=230,h=230;const q0=i===0?p(0,.4,.6):1,q1=i===0?p(0,1.4,.6):1;
    if(q0>0){g.save();g.globalAlpha*=q0;arr(g,x,y,480,h,OR,{m:7,t:i<3?'48 × 7':'',sz:74});g.restore()}if(q1>0){g.save();g.globalAlpha*=q1;arr(g,x+480+gap,y,520,h,BL,{m:7,t:i<3?'52 × 7':'',sz:74});g.restore()}
    if(i<3){K.dim(g,x,y-22,x+480,y-22,'48',{p:q0,of:-10,td:-46});K.dim(g,x+480+gap,y-22,x+1000+gap,y-22,'52',{p:q1,of:-10,td:-46})}else K.dim(g,x,y-22,x+1000,y-22,'48 + 52 = 100',{p:p(3,.4,1),of:-10,td:-48,c:C.y,sz:60});
    const hq=i===0?0:i===1?p(1,2,.8):1;K.dim(g,x-34,y+h,x-34,y,'7',{p:hq,td:-40,c:C.y,sz:64});if(i<3)K.dim(g,x+1034+gap,y,x+1034+gap,y+h,'7',{p:(i===1?p(1,2.6,.8):hq)*(1-mg),td:-40,c:C.y,sz:64});
    if(i===3)K.t(g,'100 × 7',800,y+h/2,96,{p:p(3,2,.5),k:'rgba(23,52,60,.35)',kw:14});
    const Y=660;if(i===0)K.eqc(g,[{v:'48 × 7',c:'#C8651B'},'+',{v:'52 × 7',c:'#1F78A6'},'=','？'],800,Y,84,{p:p(0,2.4,.5)});if(i===1)K.eqc(g,['48 ×',{v:'7',c:RC,hl:'#FFE9A8'},'+  52 ×',{v:'7',c:RC,hl:'#FFE9A8'}],800,Y,84);if(i===2)K.eqc(g,['(48 + 52) ×',{v:'7',c:RC,hl:'#FFE9A8'}],800,Y,84,{p:p(2,2,.5)});if(i===3)K.eqc(g,['(48 + 52) × 7 =',{v:'700',c:RC,p:p(3,3.8,.5)}],800,Y,84)}
  if(i===4||i===5){const x=290,y=230,h=240,q=i===4?p(4,.4,.8):1,off=i===5?p(5,3.2,1.2):0;g.save();g.globalAlpha*=q;arr(g,x,y,980,h,OR,{m:8,t:'99 × 8',sz:80});g.restore();const s=i===4?p(4,2.8,.6):1;if(s>0){g.save();g.globalAlpha*=s;K.slab(g,x+986+off*70,y+off*30,34,h,RD,0);g.restore();A.tag('one',x+1003+off*70,y+h+18+off*30,off>.4?'多的 1 × 8 = 8':'多補 1 排',{p:s,dir:'u',big:1.15,c:RD})}
    if(off<.3)K.dim(g,x,y-22,x+1020,y-22,'100',{p:s*(1-off*3),of:-10,td:-48,c:C.y,sz:64});else K.dim(g,x,y-22,x+980,y-22,'99',{p:(off-.3)*2,of:-10,td:-48,c:C.y,sz:64});
    if(i===4)K.eqc(g,['99 × 8',{v:'→',a:.5,p:p(4,3.4,.4)},{v:'先算 100 × 8',c:RC,p:p(4,3.6,.5)}],800,680,80,{p:p(4,1.2,.5)});else K.eqc(g,['100 × 8 = 800',{v:'→',a:.5,p:p(5,3.6,.4)},{v:'800 − 8 =',p:p(5,3.6,.4)},{v:'792',c:RC,p:p(5,5.2,.5)}],800,730,74,{p:p(5,.6,.5)})}
  if(i===6){const t=p(6,2.2,.9);[0,1,2,3].forEach(j=>{const q=p(6,.4+j*.3,.4);if(q<=0)return;const dx=lerp(340,300,t),cx=800+(j%2?1:-1)*lerp(170,121,t),cy=290+(j>1?1:-1)*lerp(110,86,t);K.card(g,cx,cy,236,164,{c:[OR,BL,GN,RD][j],p:q,r:lerp(18,4,t)});if(q>.6)K.t(g,'25',cx,cy,82,{k:'rgba(23,52,60,.28)',kw:12})});A.tag('h',800,64,'合起來 100',{p:p(6,3,.5),dir:'n',big:1.4,c:C.y});K.eqc(g,['25 × 16','=',{v:'25 × 4',c:RC,hl:'#FFE9A8'},'× 4 = 100 × 4 =',{v:'400',c:RC}],800,690,68,{p:p(6,4,.6)})}},
lab:{t:'拉拉看：14 × 6 可以切成兩塊來算',ctl:[{k:'k',n:'切在哪裡',l:'左邊少',r:'左邊多',a:1,z:13,s:1,v:5}],say:v=>{const k=Math.round(v.k);return k===10||k===4?`切成 10 和 4，*60 + 24* 最好算！`:`切成 ${k} 和 ${14-k}，加起來*還是 84*。哪一種切法最好算？`}},
quiz:[{q:'17 × 6 + 17 × 4，跟哪一個一樣？',o:['17 × 10','34 × 10','17 × 24'],a:0,e:'兩邊都有 17，把 6 和 4 合起來，就是 17 × 10 = 170。'},{q:'99 × 8 用聰明算，哪一個對？',o:['800 − 8','800 − 1','800 + 8'],a:0,e:'100 × 8 多算了 1 個 8，所以要減掉 8。'},{q:'25 × 37 × 4，先算哪兩個最快？',o:['25 × 4','25 × 37','37 × 4'],a:0,e:'25 × 4 = 100，再乘 37 就是 3700。'}]});
const v0=(v,k)=>{v._x=v._x==null?k:v._x+(k-v._x)*.22};

/* ========== 時間的乘除 ========== */
K.clock=(g,x,y,r,o)=>{o=o||{};const p=o.p==null?1:o.p;if(p<=.01)return;const k=E.back(cl(p,0,1));g.save();g.translate(x,y);g.scale(Math.max(.03,k),Math.max(.03,k));U.paper(g,o.rim||'#D9593A',c=>c.arc(0,0,r*1.12,0,7),{sh:12,sy:6,sc:'rgba(8,36,40,.34)'});g.fillStyle=C.w;g.beginPath();g.arc(0,0,r,0,7);g.fill();if(o.m!=null&&o.m>0){g.fillStyle=o.c||OR;g.beginPath();g.moveTo(0,0);g.arc(0,0,r*.92,-Math.PI/2,-Math.PI/2+Math.PI*2*cl(o.m/60,0,1)-.0001);g.closePath();g.fill()}g.strokeStyle='rgba(23,52,60,.55)';g.lineWidth=r*.035;for(let i=0;i<12;i++){const a=i*Math.PI/6,q=i%3?.86:.78;g.beginPath();g.moveTo(Math.cos(a)*r*q,Math.sin(a)*r*q);g.lineTo(Math.cos(a)*r*.94,Math.sin(a)*r*.94);g.stroke()}if(o.hand!==0){const a=-Math.PI/2+Math.PI*2*(o.m||0)/60;g.strokeStyle=INK;g.lineWidth=r*.07;g.lineCap='round';g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a)*r*.74,Math.sin(a)*r*.74);g.stroke();g.fillStyle=INK;g.beginPath();g.arc(0,0,r*.08,0,7);g.fill()}g.restore()};
/* 分鐘長條：60 格一段 */
const mbar=(g,x,y,w,h,m,c)=>{K.slab(g,x,y,Math.max(4,w*m/60),h,c,0);g.save();g.globalAlpha*=.4;g.strokeStyle='#fff';g.lineWidth=2.5;g.beginPath();for(let i=5;i<m;i+=5){g.moveTo(x+w*i/60,y+6);g.lineTo(x+w*i/60,y+h-10)}g.stroke();g.restore()};
G.add('mtime',{t:'時間乘一乘、分一分',sub:'滿 60 分，就變成 1 小時',c:'#2F8FA6',poster:2,
steps:[{s:'烤一個蛋糕要 *1 小時 25 分*。烤 3 個，一共要多久？',d:6.5,fx:[[.4,'pop'],[1,'pop'],[1.6,'pop']]},
 {s:'小時和分，*分開乘*。1 × 3 = 3 小時，25 × 3 = 75 分。',d:7.5,fx:[[1,'pop'],[3.4,'pop'],[4,'pop'],[4.6,'pop']]},
 {s:'可是 75 分超過 60 分了！*60 分就是 1 小時*，把它換成 1 小時。',d:8.5,fx:[[1,'tick'],[3.6,'whoosh'],[5,'star']]},
 {s:'75 − 60，還剩 15 分。3 小時再加 1 小時，答案是 *4 小時 15 分*。',d:8,fx:[[.8,'pop'],[4,'ok']]},
 {s:'再來分一分：*5 小時*的電影，平分成 4 天看完，一天看多久？',d:7,fx:[[.4,'pop'],[2.4,'pop']],ask:{o:['1小時15分','1小時25分'],a:0}},
 {s:'5 除以 4 分不完，就先*換成分*。5 × 60 = 300 分，300 ÷ 4 = *75 分*。',d:9,fx:[[1,'pop'],[4,'pop']]},
 {s:'75 分就是 *1 小時 15 分*。記住，時間是滿 *60* 才進位，不是滿 100！',d:8.5,fx:[[.8,'ok'],[4.4,'star']]}],
draw(g,A){K.mat(g,A,{a:'#C7774F',b:'#96502F'});const i=A.i,p=A.p.bind(A);const RC='#C8453B';
  if(A.lab){const v=A.v,m=v.m,n=Math.round(v.n),T=m*n;v._t=(v._t||0)+(T-(v._t||0))*.14;for(let j=0;j<5;j++){const q=cl(v._t-j*60,0,60);K.clock(g,310+j*245,280,92,{m:q,c:q>=59.5?GN:OR,rim:q>=59.5?'#2FA36B':q>0.5?'#D9593A':'#B9A08E',hand:q>.5&&q<59.5?1:0});if(q>=59.5)A.tag('h'+j,310+j*245,408,'1 小時',{dir:'u',c:GN});}const h=Math.floor(T/60),r=T%60;K.eqc(g,[`${m} 分 × ${n} =`,`${T} 分`,...(h?['=',{v:(h?h+' 小時':'')+(r?' '+r+' 分':''),c:RC}]:[])],800,650,70);return}
  if(i===0||i===1){const go=i===1?1:0;[0,1,2].forEach(j=>{const x=380+j*420,q=i===0?p(0,.4+j*.6,.5):1;K.clock(g,x,270,104,{p:q,m:i===0?25*p(0,.8+j*.6,1):25,c:OR});A.tag('t'+j,x,400,'1 小時 25 分',{p:i===0?p(0,.9+j*.6,.4):1,dir:'u',big:1.05,c:RD})});
    if(i===0)K.eqc(g,['1 小時 25 分','× 3 =','？'],800,680,80,{p:p(0,2.8,.5)});
    if(i===1){K.eqc(g,['1 × 3 =',{v:'3 小時',c:RC}],470,640,72,{p:p(1,.8,.5)});K.eqc(g,['25 × 3 =',{v:'75 分',c:RC}],1130,640,72,{p:p(1,3.2,.5)})}}
  if(i===2||i===3){const x=330,w=752,y=250,h=120;/* 60 分的盒子 */const mv=i===2?p(2,3.4,1.2):1;g.save();g.globalAlpha*=1-mv*.75;U.paper(g,'rgba(255,255,255,.22)',c=>U.rr(c,x-16,y-16,w+32,h+32,20),{sh:0});g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=6;g.setLineDash([18,12]);g.beginPath();U.rr(g,x-16,y-16,w+32,h+32,20);g.stroke();g.restore();
    const fl=i===2?p(2,.3,1.4):1;/* 三段 25 */const seg=[OR,BL,GN];if(mv<1)for(let j=0;j<3;j++){const a=j*25,b=Math.min(60,a+25);if(a>=60)continue;const m1=Math.min(b,75*fl)-a;if(m1<=0)continue;g.save();g.globalAlpha*=1-inn(.55,1,mv);g.translate(lerp(0,300,mv)*0,-mv*20);K.slab(g,x+w*a/60,y,w*m1/60-4,h,seg[j],0);g.restore()}
    const ex=fl>.8?1:0,rx=i===3?lerp(x+w+22,x+w+22,1):x+w+22;if(ex){g.save();K.slab(g,rx,y,w*15/60*cl((fl-.8)*5,0,1),h,GN,0);g.restore();K.t(g,'15 分',rx+94,y+h/2,50,{p:p(2,1.6,.4),k:'rgba(23,52,60,.35)'})}
    if(i===2){K.dim(g,x,y-30,x+w,y-30,'60 分 = 1 小時',{p:p(2,1.6,.8),of:-8,td:-48,c:'#FFE9A8',sz:58});K.eqc(g,['75 分 =',{v:'60 分',c:RC},'+','15 分'],800,680,80,{p:p(2,1,.5)})}
    if(mv>.55){K.clock(g,x+w/2,y+h/2,100,{p:cl((mv-.55)*2.4,0,1),m:60,c:GN,rim:'#2FA36B',hand:0});A.tag('one',x+w/2,y+h/2+124,'換成 1 小時',{p:cl((mv-.7)*3.3,0,1),dir:'u',big:1.3,c:GN})}
    if(i===3)K.eqc(g,['3 小時 +',{v:'1 小時',c:'#1F8A55'},'+ 15 分 =',{v:'4 小時 15 分',c:RC,p:p(3,3.8,.5)}],800,680,62,{p:p(3,.6,.5)})}
  if(i>=4){const y=230;[0,1,2,3,4].forEach(j=>{const q=i===4?p(4,.3+j*.12,.4):1;if(i<6)K.clock(g,320+j*240,y+20,84,{p:q,m:60,c:BL,rim:'#2F7F95',hand:0})});
    if(i===4){A.tag('a',800,96,'5 小時',{p:p(4,1,.5),dir:'n',big:1.35,c:BL});K.eqc(g,['5 小時 ÷ 4 =','？'],800,490,84,{p:p(4,2.4,.5)});[0,1,2,3].forEach(j=>{const q=p(4,3.2+j*.2,.4);if(q>0){g.save();g.globalAlpha*=q;K.slab(g,300+j*254,660,238,110,[OR,GN,RD,'#8E6BB0'][j],0);g.restore();K.t(g,`第 ${j+1} 天`,419+j*254,712,50,{p:q,k:'rgba(23,52,60,.3)'})}})}
    if(i===5){[0,1,2,3,4].forEach(j=>K.t(g,'60 分',320+j*240,y+150,48,{p:p(5,.6+j*.15,.4)}));K.eqc(g,['5 × 60 =',{v:'300 分',c:RC}],490,520,70,{p:p(5,1.4,.5)});K.eqc(g,['300 ÷ 4 =',{v:'75 分',c:RC}],1110,520,70,{p:p(5,3.8,.5)});[0,1,2,3].forEach(j=>{const q=p(5,5+j*.2,.5);if(q>0){g.save();g.globalAlpha*=q;K.slab(g,300+j*254,680,238,90,[OR,GN,RD,'#8E6BB0'][j],0);g.restore();K.t(g,'75 分',419+j*254,722,50,{p:q,k:'rgba(23,52,60,.3)'})}})}
    if(i===6){K.clock(g,600,250,120,{m:60,c:GN,rim:'#2FA36B',hand:0,p:p(6,.2,.5)});K.clock(g,1000,250,120,{m:15,c:OR,p:p(6,.7,.5)});A.tag('h',600,392,'1 小時',{p:p(6,.6,.5),dir:'u',big:1.3,c:GN});A.tag('m',1000,392,'15 分',{p:p(6,1.1,.5),dir:'u',big:1.3,c:OR});K.card(g,800,670,1060,200,{p:p(6,3,.5)});if(p(6,3.2,.4)>.5){K.eq(g,['滿',{v:'60',c:'#1F8A55',hl:'#DDF3E6'},'分  →  1 小時'],560,670,58,{c:INK});K.eq(g,[{v:'滿 100',c:'#9AA8AB'}],1080,670,58);K.x(g,1240,670,34,p(6,4.6,.6))}}}},
lab:{t:'拉拉看：做幾次，會變成幾小時幾分？',ctl:[{k:'m',b:[[25,'一次 25 分'],[40,'一次 40 分'],[50,'一次 50 分']],v:25},{k:'n',n:'做幾次',l:'1 次',r:'6 次',a:1,z:6,s:1,v:2}],say:v=>{const T=v.m*Math.round(v.n);return T<60?'還沒有滿 60 分，不用換。':T%60===0?`剛好滿 ${T/60} 個 60 分，就是 *${T/60} 小時*！`:`滿了 ${Math.floor(T/60)} 個 60 分，換成 *${Math.floor(T/60)} 小時*，還剩 ${T%60} 分。`}},
quiz:[{q:'3 分 20 秒是幾秒？',o:['200 秒','320 秒','180 秒'],a:0,e:'1 分是 60 秒，3 × 60 = 180，再加 20 秒。'},{q:'1 小時 25 分 × 3 = ？',o:['4 小時 15 分','3 小時 75 分','3 小時 15 分'],a:0,e:'75 分要換成 1 小時 15 分，小時那邊要加 1。'},{q:'1 天 8 小時 × 4 = ？',o:['5 天 8 小時','4 天 32 小時','7 天 2 小時'],a:0,e:'8 × 4 = 32 小時。滿 24 小時是 1 天，32 小時就是 1 天 8 小時。'}]});
})();
