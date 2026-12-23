/* 地理動畫：土地開發和環境（翰林 4-3）、農林漁牧和礦產（南一 3-1、3-2）、與自然共存、梅花鹿（康軒 3-2、4-3） */
(function(){
'use strict';
const G=window.GEO,U=G.U,{cl,lerp,E}=G,C=U.C,sm=U.ss;

/* ========== 山坡地開發 ========== */
const slopeY=x=>x<240?250+U.noise(x)*10:x<1080?250+Math.pow((x-240)/840,1.12)*430+U.noise(x*1.4)*10:680+U.noise(x)*5;
/* c 開發程度、r 雨、m 土石流 0~1 */
function hillside(g,A,c,r,m){U.sky(g,A,r>.3?'#9DB4BB':'#BFE3E6',r>.3?'#D9DED6':'#F5F2DC',620);if(r<.9)U.put(g,'sun',1360,130,.9,{a:1-r});for(const[x,s]of[[330,1.2],[620,1.05],[900,1.15]])U.put(g,r>.2?'cloudr':'cloud',x+Math.sin(A.t*.2+x)*14,110+(x%3)*14,s);
  U.land(g,A,'#9CC7A2',x=>300+U.noise(x*.7+99)*60+Math.max(0,x-500)*.18,{sh:8});
  const sl=x=>slopeY(x)+m*70*Math.exp(-Math.pow((x-560)/230,2));['#B98A54','#A67645','#8A5F38'].forEach((k,j)=>U.land(g,A,k,x=>sl(x)+18+j*62,{sh:8,sy:-3}));
  /* 地表：有樹的地方綠，被挖過的地方是土 */const top=[];for(let x=A.x0-20;x<A.x1+30;x+=12)top.push([x,sl(x)+6]);g.lineCap='butt';g.lineWidth=30;for(let i=0;i<top.length-1;i++){const x=top[i][0],bare=x>330&&x<1000?c:0;g.strokeStyle=bare>.5?'#C89A62':C.g2;g.beginPath();g.moveTo(top[i][0]-1,top[i][1]);g.lineTo(top[i+1][0]+1,top[i+1][1]);g.stroke()}
  const T=[270,340,400,455,520,580,640,705,760,820,880,940,1000];T.forEach((x,i)=>{const cut=x>330&&x<1000?cl(c*12-(i*5)%11,0,1):0;if(cut>.6)U.put(g,'stump',x,sl(x)+8,.8,{a:1-m*.7});if(cut<1)U.put(g,i%3?'pine':'tree',x,sl(x)+8,1,{r:cut*1.3,a:1-cut})});
  if(c>.55){const a=cl((c-.55)*4,0,1);[[470,'home2'],[600,'fac'],[760,'home2'],[850,'apt2']].forEach(([x,n],i)=>{const go=m*(70+i*16);U.pop(g,n,x+m*130,sl(x+m*110)+12+go*.3,n==='fac'?.72:.85,a,{r:m*(.25+i*.12)*(i%2?1:-1)})})}
  /* 沒有樹根抓住土，雨水就帶走 */const S=[];for(let x=380;x<=1180;x+=20)S.push([x,sl(x)-6]);if(r>.2&&c>.4)U.dots(g,A,S,Math.round(20+m*46),{c:'#8A5F38',r:7+m*5,v:.16+m*.22,j:12+m*22,a:r});
  if(m>0){U.paper(g,'#8A5F38',k=>{const e=lerp(560,1420,m);k.moveTo(420,sl(420)+8);for(let x=420;x<=e;x+=16)k.lineTo(x,sl(x)-m*(26+18*Math.sin(x*.03+A.t*5))*Math.sin(cl((x-420)/(e-420),0,1)*3.14));for(let x=e;x>=420;x-=16)k.lineTo(x,sl(x)+16);k.closePath()},{sh:10,sy:3});for(let i=0;i<12;i++){const x=lerp(470,lerp(600,1390,m),(i+.5)/12);U.paper(g,i%2?'#9DAAA6':'#7D8B88',k=>k.ellipse(x,sl(x)-14-(i%3)*9,15+i%4*4,12+i%3*4,i,0,7),{sh:4,sy:2})}}
  for(const[x,n]of[[1230,'house'],[1370,'house'],[1500,'home2']])U.put(g,n,x,692,.95,{r:m>.8&&x<1300?-.08:0});U.rain(g,A,A.x0,A.x1+80,120,x=>sl(x),r)}
G.add('slope',{t:'山坡地亂開發，會怎麼樣？',sub:'水土流失、山崩和土石流',c:'#A8683A',poster:4,
steps:[{s:'山坡上長滿大樹，*樹根*會緊緊抓住泥土，也能留住雨水。',d:7,fx:[[.4,'bird'],[2,'pop']]},
 {s:'原住民族用祖先傳下來的山林知識耕種、打獵，和山*一起生活*。',d:7,fx:[[.6,'pop'],[2,'bird']]},
 {s:'近年來有人把樹砍掉，蓋房子、開餐廳、種水果，這叫*不當開發*。',d:8,fx:[[.4,'dig'],[1.4,'dig'],[4.4,'pop']]},
 {s:'沒有樹根抓住泥土，雨水就把土沖走，這是*水土流失*。',d:7.5,fx:[[.4,'rain'],[3,'rain']]},
 {s:'遇到*豪雨*或*地震*，就容易發生*山崩*和*土石流*。',d:8.5,fx:[[.2,'rain'],[1.6,'rumble'],[3,'crack'],[4.4,'rumble']]},
 {s:'南投*廬山溫泉*就是例子：過度開發，颱風時地層滑動，後來遷到埔里重建。',d:9,fx:[[1,'pop'],[4.6,'whoosh']]}],
draw(g,A){const i=A.i,lb=A.lab;if(lb){const v=A.v;v._c=(v._c||0)+((v.c?1:0)-(v._c||0))*.06;const bad=v._c>.6&&v.r===2;v._m=cl((v._m||0)+(bad?.010:-.03),0,1);hillside(g,A,v._c,[0,.45,1][v.r],v._m);A.tag('x',800,300,'土石流！',{p:v._m>.35?1:0,dir:'n',big:1.4,c:'#C8553D'});A.tag('y',620,390,'樹根抓住泥土',{p:v._c<.4&&v.r>0?1:0,dir:'n',c:'#1F8A55'});return}
  if(i===5){U.sky(g,A);hillside(g,A,1,.25,.9);g.fillStyle='rgba(14,58,73,.45)';g.fillRect(A.x0,0,A.x1-A.x0,900);G.card(g,A,A.p(5,.2,.6),{x:520,y:430,w:560,h:470},(g,w,h)=>{G.bg(g,w,h,'#AFC4C8','#E6E6D8');G.hillP(g,'#6E9A78',w,h,x=>120+U.noise(x)*30);G.hillP(g,'#A67645',w,h,x=>190+x*.18);const m=sm(2.2,4.4,A.ts);for(let j=0;j<4;j++)U.put(g,j%2?'apt2':'home2',110+j*110+m*26,246+j*22+m*34,.95,{r:m*(j%2?.22:-.16)});U.rain(g,A,0,w,0,h,.8)});G.card(g,A,A.p(5,4.4,.6),{x:1130,y:430,w:470,h:470,r:.02},(g,w,h)=>{G.bg(g,w,h,'#CDE6EA','#F4F3DC');G.hillP(g,'#A9D08B',w,h,x=>250+U.noise(x*.7)*8);for(let j=0;j<4;j++)U.pop(g,j%2?'house':'home2',80+j*104,320+(j%2)*50,.95,A.p(5,5+j*.2,.5));U.pop(g,'man',210,440,1.2,A.p(5,6,.4));U.pop(g,'kid',262,442,1.15,A.p(5,6.2,.4))});A.tag('a',520,712,'廬山溫泉：地層滑動',{p:A.p(5,1,.5),dir:'n',c:'#C8553D',big:1.1});A.tag('b',1130,712,'遷到埔里重建',{p:A.p(5,5,.5),dir:'n',c:'#1F8A55',big:1.1});return}
  const c=i<2?0:i===2?A.p(2,.3,5):1,r=i<3?0:i===3?.55*A.p(3,.2,1):1,m=i===4?A.p(4,1.4,5):0;const sk=i===4&&m>0&&m<1?Math.sin(A.t*48)*3:0;g.save();g.translate(sk,0);hillside(g,A,c,r,m);g.restore();
  if(i===0){const p=A.p(0,1.6,1.4);for(const x of[455,580,705]){const y=slopeY(x)+10;for(const d of[-1,-.4,.4,1])U.line(g,U.curve([[x,y],[x+d*22,y+34],[x+d*46,y+70]],6),p,{c:'#F6E2BC',w:6})}A.tag('a',705,slopeY(705)+96,'樹根抓住泥土',{p:A.p(0,2.6,.5),dir:'u',big:1.15,c:'#7DB770'})}
  if(i===1){U.pop(g,'abo',500,slopeY(500)+6,1.5,A.p(1,.5,.5));U.pop(g,'abo',860,slopeY(860)+6,1.5,A.p(1,.9,.5));U.pop(g,'deer',620,slopeY(620)+8,1,A.p(1,1.3,.5));A.tag('b',680,240,'適度利用，和環境共生',{p:A.p(1,2,.5),dir:'n',big:1.2,c:'#1F8A55'})}
  if(i===2){U.pop(g,'digger',560+Math.sin(A.t)*14,slopeY(560)+10,1,A.p(2,1.2,.6)*(1-A.p(2,5.6,.6)),{r:.22});A.tag('c',700,240,'不當開發',{p:A.p(2,3,.5),dir:'n',big:1.25,c:'#C8553D'})}
  if(i===3)A.tag('d',760,330,'水土流失',{p:A.p(3,2.6,.5),dir:'n',big:1.35,c:'#C8553D'});if(i===4)A.tag('e',820,300,'山崩、土石流',{p:A.p(4,3.4,.5),dir:'n',big:1.45,c:'#C8553D'})},
lab:{t:'試試看：山坡和大雨',ctl:[{k:'c',b:[[0,'留著樹'],[1,'把樹砍掉']],v:0},{k:'r',b:[[0,'晴天'],[1,'下雨'],[2,'豪雨']],v:0}],say:v=>!v.c?(v.r===2?'下豪雨也比較不怕，*樹根*抓住了泥土。':v.r?'雨水慢慢流進土裡，泥土沒有被沖走。':'山坡上長滿大樹，很安全。'):v.r===2?'沒有樹根抓住土，*土石流*衝下來了！':v.r?'泥土一直被沖走，這就是*水土流失*。':'樹不見了。換成下雨看看會怎樣？'},
quiz:[{q:'山坡地過度開發，最先會造成什麼？',o:['水土流失','地層下陷','海水倒灌'],a:0,e:'沒有樹根抓住土，雨水就把土沖走。'},{q:'什麼時候最容易發生土石流？',o:['下豪雨的時候','出大太陽的時候','起霧的時候'],a:0,e:'豪雨把鬆掉的泥土和石頭一起沖下來。'},{q:'看到山坡地被過度開墾，可以怎麼做？',o:['向政府機關檢舉','當作沒看到','跟著一起開墾'],a:0,e:'發現不當開發，可以向政府機關檢舉。'}]});

/* ========== 超抽地下水 ========== */
/* p 抽掉多少水 0~1；f 淹水；st 高腳屋 */
function aquifer(g,A,p,f,o){o=o||{};const d=p*150,gy=x=>400+d*sm(330,620,x)*(1-sm(1180,1420,x)*.35)+U.noise(x*.6)*4;U.sky(g,A,f>.2?'#A9BDC2':'#BFE3E6','#F5F2DC',430);if(f<.5)U.put(g,'sun',1350,110,.85,{a:1-f*2});else for(const x of[420,820,1220])U.put(g,'cloudr',x+Math.sin(A.t*.3+x)*10,90,1.1,{a:f});
  /* 海在左邊 */U.sea(g,A,418-f*0,{x1:330,am:6});
  const F=x=>392+d*.55*0;U.land(g,A,'#A9D08B',gy,{x0:230,sh:12,sy:-3});U.land(g,A,'#C99A62',x=>gy(x)+26,{x0:214,sh:7});U.land(g,A,'#B4814C',x=>gy(x)+92,{x0:200,sh:7});
  /* 含水層：水少了，土就壓扁 */const wt=x=>gy(x)+150-d*.25,wb=x=>820;U.land(g,A,'#D8C08E',wt,{x0:188,sh:7});g.save();g.beginPath();g.moveTo(188,920);for(let x=188;x<=A.x1+20;x+=16)g.lineTo(x,wt(x)+4);g.lineTo(A.x1+20,920);g.closePath();g.clip();const lv=lerp(560,800,p);const k=g.createLinearGradient(0,lv,0,900);k.addColorStop(0,'rgba(63,157,181,.88)');k.addColorStop(1,'rgba(27,95,123,.9)');g.fillStyle=k;g.beginPath();g.moveTo(180,920);for(let x=180;x<=A.x1+20;x+=16)g.lineTo(x,lv+Math.sin(x*.02+A.t)*3);g.lineTo(A.x1+20,920);g.closePath();g.fill();for(let i=0;i<150;i++){const x=200+(i*83.7)%(A.x1-180),y=560+(i*47.3)%330;g.fillStyle=i%3?'rgba(170,130,80,.55)':'rgba(120,95,65,.5)';g.beginPath();g.ellipse(x,y+d*.3*(1-(y-560)/330),10+i%5*2,7+i%4,i,0,7);g.fill()}g.restore();
  U.land(g,A,'#6F5A47',x=>846+U.noise(x)*6,{x0:170,sh:7});
  /* 抽水井 */const n=o.wells==null?3:o.wells;[560,790,1020].slice(0,n).forEach((x,i)=>{const y=gy(x);U.line(g,[[x-2,y-10],[x-2,Math.max(lv+30,y+200)]],1,{c:'#5B7178',w:13});U.line(g,[[x-2,y-10],[x-2,Math.max(lv+30,y+200)]],1,{c:'#8FA3A6',w:6});if(o.run)U.dots(g,A,[[x-2,Math.max(lv+30,y+200)],[x-2,y-30]],5,{c:'#9FE0EC',r:5,v:.8,j:0});U.put(g,'well',x,y+4,.86);if(o.run){g.save();g.strokeStyle='#5FC0DA';g.lineWidth=7;g.lineCap='round';g.beginPath();g.moveTo(x+29,y-24);g.quadraticCurveTo(x+34,y-6,x+36,y+6);g.stroke();g.restore()}});
  /* 魚塭、田、房子 */[[665,56],[900,56]].forEach(([x,w])=>{const y=gy(x);U.paper(g,'#B98A54',c=>c.ellipse(x,y+10,w+9,17,0,0,7),{sh:4,sy:2});U.paper(g,'#4FA9BC',c=>c.ellipse(x,y+9,w,12,0,0,7),{sh:0})});for(let i=0;i<4;i++)U.put(g,'rice',1110+i*36,gy(1110)+8,.8);
  const hs=[[430,'house'],[1290,'home2'],[1400,'house']];if(!o.st)hs.forEach(([x,n])=>U.put(g,n,x,gy(x)+4,.95));
  if(f>0){const y=lerp(gy(760)+30,Math.max(404,gy(760)-52),f);g.save();g.globalAlpha=.80;const q=g.createLinearGradient(0,y,0,y+120);q.addColorStop(0,'#7FB9BE');q.addColorStop(1,'#4F8E9A');g.fillStyle=q;g.beginPath();for(let x=250;x<=1500;x+=12)g.lineTo(x,Math.max(y+Math.sin(x*.03+A.t*2)*4,0));for(let x=1500;x>=250;x-=12)g.lineTo(x,Math.max(gy(x)+2,y+Math.sin(x*.03+A.t*2)*4));g.closePath();g.fill();g.restore();U.rain(g,A,A.x0,A.x1+60,140,x=>gy(x),f)}
  if(o.st)[[440,1],[1260,1.1],[1410,.95]].forEach(([x,s],i)=>U.pop(g,'stilt',x,gy(x)+4,s*.95,cl(o.st*3-i*.6,0,1)));return {gy,lv}}
G.add('sink',{t:'地下水抽太多，地會往下掉',sub:'地層下陷和高腳屋',c:'#2F7E93',poster:2,
steps:[{s:'地底下的沙石縫隙裡，藏著很多*地下水*，把地面撐得好好的。',d:7.5,fx:[[.6,'bubble'],[2,'pop']]},
 {s:'西南沿海的人為了*養魚*和*種田*，打了很多井，一直抽地下水。',d:7.5,fx:[[.4,'dig'],[1.2,'dig'],[2.6,'splash']]},
 {s:'水被抽走，地底下變空了，地面就往下掉，這叫*地層下陷*。',d:8.5,fx:[[.6,'bubble'],[3,'rumble'],[5,'crack']]},
 {s:'地變低了，下大雨水就流不出去。民國98年*莫拉克颱風*，農田和魚塭都被淹沒。',d:9.5,fx:[[.4,'rain'],[2.4,'splash'],[4.6,'rain']]},
 {s:'後來大家想辦法：蓋*高腳屋*、改種用水少的*高粱*，還設置保護區。',d:9,fx:[[.8,'pop'],[1.4,'pop'],[4,'pop'],[6.6,'star']]}],
draw(g,A){const i=A.i,lb=A.lab;if(lb){const v=A.v;v._f=(v._f||0)+((v.r&&v.p>.42?1:0)*sm(.42,.9,v.p)-(v._f||0))*.04;const R=aquifer(g,A,v.p,v._f,{run:v.p>.03,wells:v.p<.2?1:v.p<.5?2:3});if(v.r)U.rain(g,A,A.x0,A.x1,100,x=>R.gy(x),.7);dep(g,A,v.p,R,1);return}
  const p=i<2?.05*A.p(1,2,4):i===2?.05+.95*A.p(2,.6,6):1,f=i===3?A.p(3,1.6,3.6):i===4?1-A.p(4,0,1.4):0;const R=aquifer(g,A,p,f,{run:i===1||i===2,wells:i===0?0:i===1?Math.floor(cl((A.ts-.2)*1.4,0,3)):i===4?0:3,st:i===4?A.p(4,.8,1.8):0});
  A.tag('a',760,700,'地下水',{p:i===0?A.p(0,1.6,.5):0,dir:'n',big:1.4,c:'#2F8FA6'});A.tag('b',790,R.gy(790)-92,'抽地下水',{p:i===1?A.p(1,2.4,.5):0,big:1.15});if(i===2)dep(g,A,p,R,A.p(2,3,.6));A.tag('c',760,R.gy(760)-190,'莫拉克颱風：淹水了',{p:i===3?A.p(3,3.4,.5):0,dir:'n',big:1.2,c:'#C8553D'});
  if(i===4){A.tag('d',440,R.gy(440)-118,'高腳屋：把房子墊高',{p:A.p(4,1.8,.5),c:'#1F8A55'});for(let j=0;j<7;j++)U.pop(g,'rice',610+j*44,R.gy(700)+8,1.1,A.p(4,3.8+j*.08,.4));A.tag('e',740,R.gy(740)-58,'改種高粱，用水少',{p:A.p(4,4.6,.5),c:'#1F8A55'})}},
lab:{t:'拉拉看：抽多少地下水？',ctl:[{k:'p',n:'抽水量',l:'不抽',r:'一直抽',v:0},{k:'r',b:[[0,'晴天'],[1,'颱風豪雨']],v:0}],say:v=>v.p<.12?(v.r?'地面沒有變低，雨水流得掉。':'地下水很多，地面撐得好好的。'):v.p<.45?'地下水變少，地面開始往下掉。':v.r?'地變低了，雨水排不出去，*淹水*了！':'地面掉下去很多，這就是*地層下陷*。'},
quiz:[{q:'地層下陷是什麼原因造成的？',o:['超抽地下水','颱風太多','海浪侵蝕'],a:0,e:'水被抽走，地底下變空，地面才會往下掉。颱風是讓它更容易淹水。'},{q:'西南沿海為什麼要抽那麼多地下水？',o:['養殖漁業和灌溉農作物','工廠要做冰塊','要蓋游泳池'],a:0,e:'養魚和種田都需要很多水。'},{q:'下面哪一個不是解決的辦法？',o:['繼續多打幾口井','蓋高腳屋','改種用水少的高粱'],a:0,e:'再打井只會讓地層下陷更嚴重。'}]});
const dep=(g,A,p,R,a)=>{if(p<.08||a<=0)return;const x=1040,y0=400,y1=R.gy(x);g.save();g.globalAlpha=a;U.line(g,[[930,y0],[1170,y0]],1,{c:'#C8553D',w:4,dash:[12,10]});U.arrow(g,x+70,y0+4,x+70,y1-2,{c:'#C8553D',w:18});g.restore();A.tag('dp',x+70,y0-4,'原本的地面',{p:a,c:'#C8553D'});if(p>.4)A.tag('dq',x+94,(y0+y1)/2+8,'地層下陷',{p:a,dir:'l',big:1.2,c:'#C8553D'})};

/* ========== 石門水庫 ========== */
/* s 淤積 0~1、dry 沒下雨 0~1、dev 開發 */
function reservoir(g,A,s,dry,dev,rain){U.sky(g,A,rain>.3?'#9DB4BB':dry>.5?'#F3DDB4':'#BFE3E6','#F5F2DC',560);if(rain>.3)for(const x of[260,560])U.put(g,'cloudr',x,100,1.15);else U.put(g,'sun',1330,130,dry>.4?1.25:.95);
  const bed=x=>x<260?330+U.noise(x)*10:x<620?330+(x-260)*.62:x<1040?553+(x-620)*.46:747;U.land(g,A,'#9CC7A2',x=>240+U.noise(x*.8)*46+Math.max(0,x-300)*.16,{sh:9});
  const wl=430+dry*145;/* 水 */const sil=x=>bed(x)-s*sm(420,900,x)*(x<1066?1:0)*190*(1-.46*sm(760,1060,x));const y=Math.max(wl,0);U.paper(g,'#4FA9BC',c=>{c.moveTo(300,920);for(let x=300;x<=1064;x+=14)c.lineTo(x,y+Math.sin(x*.02+A.t)*3);c.lineTo(1064,920);c.closePath()},{sh:0});
  /* 淤泥 */if(s>.01)U.paper(g,'#A67645',c=>{c.moveTo(380,920);for(let x=380;x<=1064;x+=14)c.lineTo(x,sil(x));c.lineTo(1064,920);c.closePath()},{sh:8,sy:-3});
  ['#7DB770','#B98A54','#9A6B3E','#7E5533'].forEach((k,j)=>U.land(g,A,k,x=>bed(x)+(j?20+j*50-50+20:0),{sh:7,sy:-2}));
  /* 水壩 */U.paper(g,'#C3CDCB',c=>{c.moveTo(1050,392);c.lineTo(1096,392);c.lineTo(1190,770);c.lineTo(1050,770);c.closePath()},{sh:12,sy:3});U.paper(g,'#AEBBB9',c=>c.rect(1040,380,66,18),{sh:4});if(dry<.6){U.line(g,U.curve([[1106,560],[1180,600],[1222,740]],8),1,{c:'#9FE0EC',w:13})}U.sea(g,A,748,{x0:1186,am:4,b:920});
  if(dev>0){[[300,'home2'],[372,'house'],[450,'home2']].forEach(([x,n],i)=>U.pop(g,n,x,bed(x)+6,.78,cl(dev*3-i*.7,0,1)))}for(const[x,n,k]of[[230,'pine',1],[180,'tree',1],[330,'pine',.6],[410,'pine',.5],[500,'pine',.3]]){const a=n&&dev>k*.9&&x>260?1-cl((dev-k*.6)*3,0,1):1;if(a>0)U.put(g,n,x,bed(x)+6,.95,{a})}
  U.put(g,'fac',1370,752,.85);U.put(g,'home2',1500,752,.9);if(rain>.2){U.rain(g,A,A.x0,1000,120,x=>Math.min(bed(x),wl),rain);if(dev>.4){const P=[];for(let x=280;x<=760;x+=20)P.push([x,Math.min(bed(x)-6,x>500?bed(x)-30:9999)]);U.dots(g,A,P,34,{c:'#8A5F38',r:8,v:.2,j:14,a:rain})}}return {bed,wl,sil}}
G.add('dam',{t:'石門水庫為什麼變淺了？',sub:'泥沙把水庫填滿了',c:'#4C7F8F',poster:3,
steps:[{s:'*石門水庫*在桃園和新竹之間，能*防洪、發電、灌溉*，也供應大家喝的水。',d:8.5,fx:[[.6,'splash'],[2,'pop'],[2.8,'pop'],[3.6,'pop'],[4.4,'pop']]},
 {s:'後來山上開了路，蓋餐廳和咖啡廳，還種水果，泥土變得*不穩固*。',d:7.5,fx:[[.4,'dig'],[1.6,'pop'],[2.6,'pop']]},
 {s:'一下*豪雨*，泥土和石頭就被沖進水庫。',d:6.5,fx:[[.2,'rain'],[2,'splash'],[3.6,'rain']]},
 {s:'泥沙愈積愈多，水庫變淺，能裝的水就變少了，這叫*淤積*。',d:8,fx:[[.6,'dig'],[3,'dig']]},
 {s:'只要很久沒下雨，就會*缺水*。所以山上的樹，也在保護我們喝的水。',d:8.5,fx:[[.6,'no'],[5,'star']]}],
draw(g,A){const i=A.i,lb=A.lab;const s=lb?A.v.y*(A.v.d?1:.16):i<2?0:i===2?.3*A.p(2,1.6,4.6):i===3?.3+.7*A.p(3,.2,5):1,dry=lb?(A.v._q=(A.v._q||0)+((A.v.w?0:1)*(.35+s*.65)-(A.v._q||0))*.05):i===4?A.p(4,.4,3):0,dev=lb?(A.v._d2=(A.v._d2||0)+(A.v.d-(A.v._d2||0))*.08):i===0?0:i===1?A.p(1,.4,4):1,rain=lb?(A.v.w?.8:0):i===2?A.p(2,0,.5):i===3?.4*(1-A.p(3,2,1)):0;const R=reservoir(g,A,s,dry,dev,rain);
  if(i===0&&!lb){A.tag('a',1074,372,'水壩',{p:A.p(0,.8,.5)});['防洪','發電','灌溉','用水'].forEach((n,j)=>A.tag('u'+j,620+j*108,512,n,{p:A.p(0,2+j*.8,.5),dir:'n',c:'#2F8FA6',big:1.1}))}
  A.tag('b',380,250,'山坡被開發',{p:!lb&&i===1?A.p(1,2.4,.5):0,dir:'n',c:'#C8553D',big:1.15});A.tag('c',620,380,'土石沖進水庫',{p:!lb&&i===2?A.p(2,2,.5):0,dir:'n',c:'#C8553D',big:1.15});A.tag('d',670,Math.min(700,R.sil(670)+66),'泥沙淤積',{p:lb?(s>.35?1:0):i===3?A.p(3,2.4,.5):i===4?1:0,dir:'n',big:1.25,c:'#A67645'});const pe=lb?sm(.3,.6,dry):i===4?A.p(4,1.6,.8):0;if(pe>0){U.line(g,[[1040,430],[560,430]],pe,{c:'#C8553D',w:4,dash:[12,10]});U.arrow(g,985,438,985,R.wl-6,{c:'#C8553D',w:16,p:pe})}A.tag('ol',700,426,'原本的水位',{p:pe,c:'#C8553D'});A.tag('e',1012,(430+R.wl)/2-14,'水變少了',{p:lb?pe:i===4?A.p(4,2.6,.5):0,dir:'l',big:1.2,c:'#C8553D'})},
lab:{t:'試試看：過了很多年，水庫會怎樣？',ctl:[{k:'y',n:'經過的時間',l:'剛蓋好',r:'很多年後',v:0},{k:'d',b:[[0,'山上留著樹'],[1,'山上亂開發']],v:1},{k:'w',b:[[1,'有下雨'],[0,'很久沒下雨']],v:1}],say:v=>!v.d?(v.y>.5?'山上有樹，沖下來的泥沙很少，水庫還很深。':'水庫裝滿了水。'):v.y>.6?(v.w?'水庫被*泥沙淤積*，變得好淺。':'水庫變淺又沒下雨，*缺水*了！'):v.y>.25?'泥沙一直沖進來，水庫慢慢變淺。':'水庫裝滿了水。'},
quiz:[{q:'石門水庫為什麼蓄水量變少了？',o:['泥沙淤積，水庫變淺','水壩變矮了','魚養太多'],a:0,e:'山坡被開發，豪雨把土石沖進水庫，愈積愈多。'},{q:'下面哪一個不是石門水庫的功能？',o:['開採煤礦','防洪','供應生活用水'],a:0,e:'水庫能防洪、發電、灌溉、供水和觀光。'},{q:'石門水庫在哪裡？',o:['桃園市和新竹縣之間','屏東縣','花蓮縣'],a:0,e:'它在北部的桃園市和新竹縣之間。'}]});
})();
