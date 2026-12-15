/* 學習島 2D 新地圖：圖塊美術＋地圖配置（M2.T）
   - 一套自己畫的 16×16 像素圖塊（不混別的素材），全部用程式畫在畫布上，不用下載圖片檔。
   - 地圖 64×44 格：中央廣場、五科館、決鬥場、碼頭（去「我的小島」）、池塘、樹林。
   - 這個檔案只負責「長什麼樣子」和「哪裡能走」；走路、點擊、同學、貝殼在 map.js / plaza.js / home.js。 */
(function(){
'use strict';
const T=16,MW=64,MH=44;
/* 色票：柔和、黑白影印也分得出深淺 */
const P={
  water:'#58ACE4',water2:'#4A98D4',water3:'#86C8F0',foam:'#EAF7FF',
  sand:'#F3DDA2',sand2:'#E4C784',sand3:'#FAEBC2',
  grass:'#7FCC62',grass2:'#68B84F',grass3:'#9BDD7C',grassEdge:'#4F9A3E',
  dirt:'#DDBB82',dirt2:'#C9A26A',dirt3:'#EBD3A4',
  stone:'#DCD5C6',stone2:'#C3B9A6',stone3:'#EEE9DE',
  wood:'#B07646',wood2:'#8A5530',wood3:'#CF975F',
  leaf:'#4AA851',leaf2:'#2F8240',leaf3:'#73C86A',trunk:'#7E4E2B',
  pine:'#3B8F55',pine2:'#276B3F',pine3:'#5BB070',
  rock:'#A9ADB2',rock2:'#868B91',rock3:'#CDD0D3',
  wall:'#FFF4DE',wall2:'#E9D6B4',glass:'#9ED8F5',glass2:'#6FB6DF',
  ink:'#3A2B20',gray:'#AEB4B6',gray2:'#8E9597',gray3:'#C9CED0',
  red:'#E2574C',yellow:'#FFD54A',white:'#FFFFFF',pink:'#F48FB1',purple:'#B388FF'
};
/* 簡單雜湊亂數：同一格每次都長一樣 */
function hash(x,y,s){let h=(x*374761393+y*668265263+(s||0)*2147483647)|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return (h>>>0)/4294967296}
function shade(hex,f){const n=parseInt(hex.slice(1),16);let r=n>>16,g=(n>>8)&255,b=n&255;
  if(f<0){r*=1+f;g*=1+f;b*=1+f}else{r+=(255-r)*f;g+=(255-g)*f;b+=(255-b)*f}
  return '#'+[r,g,b].map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('')}
function gray(hex){const n=parseInt(hex.slice(1),16);const v=Math.round(((n>>16)*.3+((n>>8)&255)*.59+(n&255)*.11)*.85+30);const h=Math.min(255,v).toString(16).padStart(2,'0');return '#'+h+h+h}

/* ---------- 地圖配置 ---------- */
const G={W:0,S:1,G:2,P:3,T:4,D:5}; /* 水、沙、草、泥土路、廣場石板、木棧道 */
const SUBJ=[
  {subj:'國語',name:'國語書屋',c:'#D2503F',x:13,y:9,style:'book'},
  {subj:'數學',name:'數學工坊',c:'#2C79C9',x:30,y:5,style:'work'},
  {subj:'英語',name:'英語小屋',c:'#7656BE',x:46,y:9,style:'cottage'},
  {subj:'社會',name:'社會博物館',c:'#B98000',x:13,y:25,style:'museum'},
  {subj:'自然',name:'自然實驗室',c:'#2A9550',x:46,y:25,style:'lab'}];
const BW=5,BH=4;
function build(){
  const ground=new Uint8Array(MW*MH),solid=new Uint8Array(MW*MH),keep=new Uint8Array(MW*MH),objs=[],flowers=[];
  const at=(x,y)=>y*MW+x,inb=(x,y)=>x>=0&&y>=0&&x<MW&&y<MH;
  /* 島形：橢圓加一點起伏 */
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){
    const dx=(x+.5-32)/30,dy=(y+.5-22)/20,a=Math.atan2(dy,dx),n=.045*Math.sin(a*5+.7)+.035*Math.sin(a*3+2.1)+.02*Math.sin(a*9+.3);
    const d=Math.sqrt(dx*dx+dy*dy)-n;ground[at(x,y)]=d<.90?G.G:d<1?G.S:G.W}
  const rect=(x0,y0,x1,y1,g)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(inb(x,y)){ground[at(x,y)]=g;keep[at(x,y)]=1}};
  const reserve=(x0,y0,x1,y1)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(inb(x,y))keep[at(x,y)]=1};
  const block=(x0,y0,w,h)=>{for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++)if(inb(x,y)){solid[at(x,y)]=1;keep[at(x,y)]=1}};
  /* 廣場（切掉四個角，比較圓） */
  rect(26,17,38,27,G.T);for(const[x,y]of[[26,17],[38,17],[26,27],[38,27]])ground[at(x,y)]=G.G;
  /* 路：上下兩條大路、左右兩條連接、廣場四方向 */
  rect(13,14,50,15,G.P);rect(13,30,50,31,G.P);rect(11,14,12,31,G.P);rect(51,14,52,31,G.P);
  rect(31,9,33,16,G.P);rect(31,28,33,29,G.P);rect(31,32,33,40,G.P);
  rect(18,22,25,23,G.P);
  /* 碼頭（往海裡伸出去） */
  rect(31,41,33,42,G.D);reserve(30,40,34,43);
  /* 五科館＋門口踏墊 */
  const doors=[];
  SUBJ.forEach((b,i)=>{rect(b.x-1,b.y-1,b.x+BW,b.y+BH,G.G);block(b.x,b.y,BW,BH);const dx=b.x+2,dy=b.y+BH;ground[at(dx,dy)]=G.P;keep[at(dx,dy)]=1;
    reserve(b.x-1,b.y-2,b.x+BW,b.y+BH+1);objs.push({k:'bld',x:b.x,y:b.y,w:BW,h:BH,i,style:b.style});
    doors.push({id:'s'+i,kind:'subj',subj:b.subj,name:b.name,c:b.c,dx,dy,rx:b.x,ry:b.y,rw:BW,rh:BH})});
  /* 數學館門口接到大路：門 (32,9) 正好在路上 */
  /* 決鬥場（廣場西邊） */
  rect(15,17,21,21,G.G);block(16,18,BW,BH);ground[at(18,22)]=G.P;reserve(15,16,21,23);
  objs.push({k:'arena',x:16,y:18,w:BW,h:BH});
  doors.push({id:'duel',kind:'duel',name:'雙人決鬥場',c:'#C0392B',dx:18,dy:22,rx:16,ry:18,rw:BW,rh:BH});
  /* 廣場上的東西：噴水池、學習之星雕像、公告板、長椅、路燈、花壇 */
  block(31,21,3,3);objs.push({k:'fountain',x:31,y:21,w:3,h:3});
  block(28,19,1,1);objs.push({k:'statue',x:28,y:19});
  doors.push({id:'lb',kind:'lb',name:'學習之星',c:'#E0A800',dx:28,dy:20,rx:28,ry:18,rw:1,rh:2});
  block(35,19,2,1);objs.push({k:'board',x:35,y:19});
  doors.push({id:'notice',kind:'notice',name:'公告板',c:'#8A5530',dx:35.5,dy:20,rx:35,ry:18,rw:2,rh:2});
  for(const[x,y]of[[28,25],[36,25]]){block(x,y,1,1);objs.push({k:'bench',x,y})}
  for(const[x,y]of[[27,18],[37,18],[27,26],[37,26],[30,12],[34,12],[22,13],[42,13],[22,32],[42,32],[30,36],[34,36]]){block(x,y,1,1);objs.push({k:'lamp',x,y})}
  for(const[x,y]of[[29,17],[35,17],[29,27],[35,27]])flowers.push({x,y,big:1});
  /* 碼頭的船＋「我的小島」 */
  objs.push({k:'boat',x:32,y:43});
  doors.push({id:'home',kind:'home',name:'我的小島',c:'#1E88E5',dx:32,dy:42,rx:31,ry:42,rw:3,rh:2});
  /* 池塘（東邊） */
  for(let y=18;y<=26;y++)for(let x=40;x<=49;x++){const dx=(x+.5-44.5)/4.3,dy=(y+.5-22)/3.1;if(dx*dx+dy*dy<1){ground[at(x,y)]=G.W;solid[at(x,y)]=1;keep[at(x,y)]=1}}
  reserve(39,17,50,26);objs.push({k:'lily',x:42,y:21},{k:'lily',x:46,y:22},{k:'lily',x:44,y:20});
  for(const[x,y]of[[40,25],[48,19]]){objs.push({k:'rock',x,y});solid[at(x,y)]=1}
  /* 水和沙灘不能走水 */
  for(let i=0;i<MW*MH;i++)if(ground[i]===G.W)solid[i]=1;
  /* 石頭（沙灘上） */
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const i=at(x,y);if(ground[i]===G.S&&!keep[i]&&hash(x,y,3)<.035){objs.push({k:'rock',x,y});solid[i]=1;keep[i]=1}}
  /* 樹：離路、建築、廣場至少一格；島邊多一點，形成樹林 */
  const nearKeep=(x,y,r)=>{for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const X=x+i,Y=y+j;if(inb(X,Y)&&(keep[at(X,Y)]||ground[at(X,Y)]!==G.G))return true}return false};
  for(let y=1;y<MH;y++)for(let x=0;x<MW;x++){const i=at(x,y);if(ground[i]!==G.G||keep[i]||solid[i])continue;
    const dx=(x+.5-32)/30,dy=(y+.5-22)/20,edge=dx*dx+dy*dy;const p=edge>.5?.30:.07;
    if(hash(x,y,11)<p&&!nearKeep(x,y,1)&&!solid[at(x,y-1)]&&!solid[i-1]){const pine=hash(x,y,12)<(y<20?.45:.2);objs.push({k:pine?'pine':'tree',x,y});solid[i]=1;keep[i]=1}
    else if(hash(x,y,13)<.035&&!nearKeep(x,y,0)){objs.push({k:'bush',x,y});solid[i]=1;keep[i]=1}}
  /* 花：可以走過去的草地裝飾 */
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const i=at(x,y);if(ground[i]===G.G&&!solid[i]&&hash(x,y,21)<.09)flowers.push({x,y})}
  objs.sort((a,b)=>(a.y+(a.h||1))-(b.y+(b.h||1)));
  return {ground,solid,objs,flowers,doors,spawn:{x:32*T+8,y:26*T+8}}
}

/* ---------- 畫圖 ---------- */
function px(c,col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w||1,h||1)}
function drawGround(c,L,x,y){const g=L.ground[y*MW+x],X=x*T,Y=y*T;
  const nb=(i,j)=>{const X2=x+i,Y2=y+j;return X2<0||Y2<0||X2>=MW||Y2>=MH?G.W:L.ground[Y2*MW+X2]};
  if(g===G.W){px(c,P.water,X,Y,T,T);
    if(hash(x,y,31)<.35){const a=(hash(x,y,32)*10)|0,b=(hash(x,y,33)*12)|0;px(c,P.water3,X+a,Y+b+2,4,1);px(c,P.water3,X+a+2,Y+b+1,2,1)}
    if(hash(x,y,34)<.3)px(c,P.water2,X+((hash(x,y,35)*12)|0),Y+((hash(x,y,36)*14)|0),3,1);
    /* 靠岸的浪花 */
    const land=k=>k!==G.W;
    if(land(nb(0,-1)))for(let i=0;i<T;i+=2)px(c,P.foam,X+i,Y+(hash(X+i,Y,1)<.5?0:1),2,1);
    if(land(nb(0,1)))for(let i=0;i<T;i+=2)px(c,P.foam,X+i,Y+T-1-(hash(X+i,Y,2)<.5?0:1),2,1);
    if(land(nb(-1,0)))for(let i=0;i<T;i+=2)px(c,P.foam,X+(hash(X,Y+i,3)<.5?0:1),Y+i,1,2);
    if(land(nb(1,0)))for(let i=0;i<T;i+=2)px(c,P.foam,X+T-1-(hash(X,Y+i,4)<.5?0:1),Y+i,1,2);
    return}
  if(g===G.S||g===G.G){px(c,P.sand,X,Y,T,T);for(let k=0;k<4;k++)px(c,hash(x,y,40+k)<.5?P.sand2:P.sand3,X+((hash(x,y,50+k)*15)|0),Y+((hash(x,y,60+k)*15)|0))}
  if(g===G.G){px(c,P.grass,X,Y,T,T);
    for(let k=0;k<5;k++){const a=(hash(x,y,70+k)*14)|0,b=(hash(x,y,80+k)*13)|0;px(c,P.grass2,X+a,Y+b+1,1,2);px(c,P.grass2,X+a+1,Y+b+2)}
    for(let k=0;k<3;k++)px(c,P.grass3,X+((hash(x,y,90+k)*15)|0),Y+((hash(x,y,95+k)*15)|0),2,1);
    /* 草地邊緣：旁邊是沙灘時畫一圈深綠和小草尖 */
    const sandy=k=>k===G.S||k===G.W;
    if(sandy(nb(0,1))){px(c,P.grassEdge,X,Y+T-2,T,2);for(let i=0;i<T;i+=3)px(c,P.grass,X+i,Y+T-2,2,1)}
    if(sandy(nb(0,-1)))for(let i=0;i<T;i+=4)px(c,P.sand,X+i+(hash(x,y,7)*2|0),Y,2,1);
    if(sandy(nb(-1,0)))px(c,P.grassEdge,X,Y,1,T);
    if(sandy(nb(1,0)))px(c,P.grassEdge,X+T-1,Y,1,T);
    return}
  if(g===G.S)return;
  if(g===G.P){px(c,P.dirt,X,Y,T,T);for(let k=0;k<5;k++)px(c,hash(x,y,100+k)<.5?P.dirt2:P.dirt3,X+((hash(x,y,110+k)*14)|0),Y+((hash(x,y,120+k)*14)|0),2,1);
    const gr=k=>k===G.G;
    if(gr(nb(0,-1)))for(let i=0;i<T;i+=2)px(c,P.grass2,X+i,Y,2,hash(X+i,Y,5)<.5?1:2);
    if(gr(nb(0,1)))for(let i=0;i<T;i+=2)px(c,P.grass2,X+i,Y+T-(hash(X+i,Y,6)<.5?1:2),2,2);
    if(gr(nb(-1,0)))for(let i=0;i<T;i+=2)px(c,P.grass2,X,Y+i,hash(X,Y+i,7)<.5?1:2,2);
    if(gr(nb(1,0)))for(let i=0;i<T;i+=2)px(c,P.grass2,X+T-(hash(X,Y+i,8)<.5?1:2),Y+i,2,2);
    return}
  if(g===G.T){px(c,P.stone,X,Y,T,T);const off=(y%2)*4;
    px(c,P.stone2,X,Y+7,T,1);px(c,P.stone2,X,Y+15,T,1);px(c,P.stone2,X+((off+6)%T),Y,1,7);px(c,P.stone2,X+((off+14)%T),Y+8,1,7);
    px(c,P.stone3,X+1+((off+1)%8),Y+1,3,1);px(c,P.stone3,X+((off+9)%T),Y+9,3,1);return}
  if(g===G.D){px(c,P.water,X,Y,T,T);px(c,P.wood,X,Y,T,T);for(let i=3;i<T;i+=4)px(c,P.wood2,X,Y+i,T,1);
    px(c,P.wood3,X+2,Y+1,5,1);px(c,P.wood3,X+9,Y+5,4,1);px(c,P.wood2,X+1,Y+2,1,1);px(c,P.wood2,X+14,Y+10,1,1);
    if(nb(-1,0)!==G.D){px(c,P.wood2,X,Y,2,T)}if(nb(1,0)!==G.D){px(c,P.wood2,X+T-2,Y,2,T)}
    if(nb(0,1)===G.W){px(c,P.wood2,X+1,Y+T-2,3,2);px(c,P.wood2,X+T-4,Y+T-2,3,2)}return}
}
function drawFlower(c,f){const X=f.x*T,Y=f.y*T;const cols=[P.pink,P.yellow,P.white,P.purple,P.red];
  const n=f.big?5:2+((hash(f.x,f.y,130)*2)|0);
  if(f.big){px(c,P.wood2,X+1,Y+9,14,6);px(c,P.dirt2,X+2,Y+10,12,4)}
  for(let k=0;k<n;k++){const a=f.big?2+k*2.6:((hash(f.x,f.y,140+k)*12)|0)+1,b=f.big?4+(k%2)*3:((hash(f.x,f.y,150+k)*11)|0)+2,col=cols[((hash(f.x,f.y,160+k)*cols.length)|0)];
    px(c,P.grass2,a+X+1,b+Y+2,1,2);px(c,col,X+a,Y+b,3,1);px(c,col,X+a+1,Y+b-1,1,3);px(c,P.yellow,X+a+1,Y+b)}}
function drawTree(c,x,y){const X=x*T,Y=y*T;
  px(c,'rgba(0,0,0,.18)',X+2,Y+13,12,3);
  px(c,P.trunk,X+6,Y+7,4,8);px(c,shade(P.trunk,-.25),X+9,Y+7,1,8);
  const blob=(cx,cy,r,col)=>{for(let j=-r;j<=r;j++){const w=Math.round(Math.sqrt(r*r-j*j));px(c,col,X+cx-w,Y+cy+j,w*2,1)}};
  blob(8,-1,9,P.leaf2);blob(8,-2,8,P.leaf);blob(6,-5,4,P.leaf3);px(c,shade(P.leaf3,.35),X+4,Y-7,2,1);
  px(c,P.leaf2,X+12,Y+1,2,2);px(c,P.leaf2,X+3,Y+2,2,1);
  if(hash(x,y,170)<.3){px(c,P.red,X+5,Y,2,2);px(c,P.red,X+11,Y-4,2,2);px(c,P.red,X+9,Y+3,2,2)}}
function drawPine(c,x,y){const X=x*T,Y=y*T;px(c,'rgba(0,0,0,.18)',X+3,Y+13,10,3);px(c,P.trunk,X+7,Y+10,2,5);
  const tri=(cy,h,w,col)=>{for(let j=0;j<h;j++){const hw=Math.round(w*(j+1)/h);px(c,col,X+8-hw,Y+cy+j,hw*2,1)}};
  tri(-10,8,4,P.pine2);tri(-5,8,6,P.pine2);tri(0,10,8,P.pine2);
  tri(-10,7,3,P.pine);tri(-5,7,5,P.pine);tri(0,9,7,P.pine);px(c,P.pine3,X+6,Y-6,2,1);px(c,P.pine3,X+5,Y,2,1);px(c,P.pine3,X+4,Y+5,2,1)}
function drawBush(c,x,y){const X=x*T,Y=y*T;px(c,'rgba(0,0,0,.15)',X+2,Y+12,12,3);
  const blob=(cx,cy,r,col)=>{for(let j=-r;j<=r;j++){const w=Math.round(Math.sqrt(r*r-j*j));px(c,col,X+cx-w,Y+cy+j,w*2,1)}};
  blob(8,8,6,P.leaf2);blob(8,7,5,P.leaf);px(c,P.leaf3,X+5,Y+4,3,1);if(hash(x,y,171)<.5){px(c,P.pink,X+6,Y+8,2,2);px(c,P.pink,X+10,Y+6,2,2)}}
function drawRock(c,x,y){const X=x*T,Y=y*T;px(c,'rgba(0,0,0,.15)',X+3,Y+12,11,2);px(c,P.rock2,X+3,Y+6,10,7);px(c,P.rock,X+4,Y+5,8,6);px(c,P.rock3,X+5,Y+6,3,1)}
function drawLamp(c,x,y){const X=x*T,Y=y*T;px(c,'rgba(0,0,0,.18)',X+5,Y+14,6,2);px(c,'#4A4F55',X+7,Y,2,15);px(c,'#4A4F55',X+5,Y+13,6,2);
  px(c,'#4A4F55',X+4,Y-6,8,2);px(c,P.yellow,X+5,Y-4,6,4);px(c,'#FFF3B0',X+6,Y-3,2,2);px(c,'#4A4F55',X+5,Y,6,1)}
function drawBench(c,x,y){const X=x*T,Y=y*T;px(c,'rgba(0,0,0,.18)',X+1,Y+13,14,2);px(c,P.wood2,X+1,Y+4,14,3);px(c,P.wood,X+1,Y+8,14,3);px(c,P.wood3,X+2,Y+8,12,1);px(c,P.wood2,X+2,Y+11,2,3);px(c,P.wood2,X+12,Y+11,2,3)}
function drawStatue(c,x,y){const X=x*T,Y=y*T;px(c,'rgba(0,0,0,.2)',X+1,Y+13,14,3);px(c,P.stone2,X+2,Y+6,12,9);px(c,P.stone,X+3,Y+6,10,7);px(c,P.stone3,X+3,Y+6,10,1);
  const star=[[7,-12,2,2],[5,-10,6,2],[1,-8,14,2],[3,-6,10,2],[4,-4,8,2],[3,-2,3,2],[10,-2,3,2],[2,0,2,2],[12,0,2,2]];
  for(const[a,b,w,h]of star)px(c,'#C99700',X+a,Y+b,w,h);for(const[a,b,w,h]of star)px(c,P.yellow,X+a,Y+b,Math.max(1,w-1),Math.max(1,h-1));px(c,'#FFF3B0',X+6,Y-8,2,1)}
function drawBoard(c,x,y){const X=x*T,Y=y*T;px(c,'rgba(0,0,0,.18)',X+1,Y+13,30,3);px(c,P.wood2,X+3,Y+4,2,11);px(c,P.wood2,X+27,Y+4,2,11);
  px(c,P.wood2,X+1,Y-9,30,15);px(c,P.wood,X+2,Y-8,28,13);px(c,P.wood2,X,Y-11,32,3);
  px(c,P.white,X+4,Y-6,8,9);px(c,'#FFF3B0',X+14,Y-7,7,7);px(c,'#D6EDFF',X+23,Y-5,5,7);px(c,P.red,X+7,Y-7,2,2);px(c,P.red,X+17,Y-8,2,2);
  for(let i=0;i<3;i++)px(c,P.gray2,X+5,Y-4+i*2,6,1)}
function drawFountain(c,x,y,t){const X=x*T,Y=y*T;px(c,'rgba(0,0,0,.15)',X+1,Y+44,46,4);
  px(c,P.stone2,X+2,Y+4,44,42);px(c,P.stone,X+3,Y+5,42,39);px(c,P.water2,X+7,Y+9,34,31);px(c,P.water,X+8,Y+10,32,29);
  px(c,P.stone3,X+3,Y+5,42,2);px(c,P.stone2,X+19,Y+19,10,12);px(c,P.stone,X+20,Y+18,8,10);
  const ph=t==null?0:Math.floor(t/180)%3;px(c,P.water3,X+21,Y+12-ph,6,8);px(c,P.foam,X+23,Y+10-ph,2,4);
  for(let i=0;i<4;i++){const a=(i*7+ph*3)%28;px(c,P.water3,X+9+a,Y+33,3,1);px(c,P.water3,X+10+((a+13)%28),Y+14,3,1)}}
function drawLily(c,x,y){const X=x*T,Y=y*T;px(c,P.leaf2,X+3,Y+6,10,6);px(c,P.leaf,X+4,Y+6,8,5);px(c,P.water,X+8,Y+6,2,3);px(c,P.pink,X+5,Y+5,3,2)}
function drawBoat(c,x,y){const X=x*T-8,Y=y*T;px(c,'rgba(0,0,0,.15)',X+2,Y+12,28,3);
  px(c,P.wood2,X+2,Y+5,28,7);px(c,P.wood,X+4,Y+5,24,5);px(c,P.wood3,X+4,Y+5,24,1);px(c,P.wood2,X+5,Y+11,22,2);
  px(c,P.wood2,X+15,Y-14,2,19);for(let j=0;j<14;j++)px(c,j%4<2?P.white:'#E3F0FA',X+17,Y-13+j,Math.round(10*(1-j/18)),1);px(c,P.red,X+15,Y-17,6,3)}
function wallBase(c,X,Y,w,h,col,col2){px(c,col2,X,Y,w,h);px(c,col,X+1,Y,w-2,h-1)}
function windowAt(c,X,Y,w,h,col){px(c,P.ink,X-1,Y-1,w+2,h+2);px(c,P.glass2,X,Y,w,h);px(c,P.glass,X,Y,w-1,h-1);px(c,'#E8F7FF',X+1,Y+1,2,1);px(c,P.ink,X+(w>>1),Y,1,h);if(col)px(c,col,X-2,Y+h+1,w+4,2)}
function roof(c,X,Y,w,h,col,locked){const c1=locked?P.gray:col,c2=locked?P.gray2:shade(col,-.28),c3=locked?P.gray3:shade(col,.25);
  px(c,c2,X,Y,w,h);for(let j=0;j<h-2;j+=3){px(c,c1,X+1,Y+j+1,w-2,2);for(let i=(j%6?4:0);i<w;i+=8)px(c,c2,X+1+i,Y+j+1,1,2)}
  px(c,c3,X+1,Y+1,w-2,1);px(c,c2,X,Y+h-1,w,1)}
function doorAt(c,X,Y,col){px(c,P.ink,X-1,Y-1,14,19);px(c,col||P.wood2,X,Y,12,18);px(c,col?shade(col,-.2):P.wood,X+1,Y+1,10,16);px(c,P.yellow,X+8,Y+9,2,2);px(c,P.stone2,X-3,Y+17,18,2)}
function drawBuilding(c,o,b,locked){const X=o.x*T,Y=o.y*T,w=BW*T,h=BH*T,col=b.c;
  px(c,'rgba(0,0,0,.18)',X+2,Y+h-3,w,5);
  const st=o.style;
  if(st==='museum'){/* 博物館：石牆、柱子、三角山牆 */
    wallBase(c,X+2,Y+22,w-4,h-22,P.stone3,P.stone2);for(const i of[6,22,52,68])px(c,P.stone2,X+i,Y+24,4,h-26),px(c,P.white,X+i,Y+24,2,h-26);
    px(c,P.stone2,X,Y+h-4,w,4);px(c,P.stone,X,Y+h-4,w,2);
    const c1=locked?P.gray:col,c2=locked?P.gray2:shade(col,-.3);for(let j=0;j<18;j++){const hw=Math.round(40*(j+1)/18);px(c,c2,X+40-hw,Y+4+j,hw*2,1);if(j>1)px(c,c1,X+41-hw,Y+4+j,hw*2-2,1)}
    px(c,c2,X,Y+21,w,3);px(c,locked?P.gray3:shade(col,.3),X+36,Y+12,8,6);
    doorAt(c,X+34,Y+42,locked?P.gray2:'#6D4C2E');windowAt(c,X+12,Y+32,8,10);windowAt(c,X+60,Y+32,8,10);return}
  if(st==='lab'){/* 實驗室：淺綠牆＋右邊玻璃溫室 */
    wallBase(c,X+2,Y+24,50,h-24,'#E8F6E8','#C5E2C5');roof(c,X,Y+6,56,20,col,locked);
    px(c,P.glass2,X+54,Y+20,24,h-20);for(let i=0;i<4;i++)px(c,P.glass,X+55+i*6,Y+21,5,h-23);px(c,'#E8F7FF',X+56,Y+22,2,6);
    for(let i=0;i<5;i++)px(c,P.ink,X+54+i*6,Y+20,1,h-20);px(c,P.ink,X+54,Y+20,24,1);px(c,P.leaf,X+56,Y+h-12,20,6);px(c,P.leaf3,X+58,Y+h-14,4,3);px(c,P.leaf3,X+68,Y+h-15,4,4);
    px(c,locked?P.gray2:'#5A5F66',X+40,Y,6,10);px(c,'#E8F6E8',X+41,Y-3,4,3);
    doorAt(c,X+22,Y+42);windowAt(c,X+8,Y+34,9,9);windowAt(c,X+39,Y+34,9,9);
    px(c,'#9ED8F5',X+12,Y+12,2,4);/* 小燒瓶招牌 */px(c,P.white,X+25,Y+12,6,2);px(c,P.glass,X+24,Y+14,8,6);return}
  if(st==='work'){/* 工坊：木板牆＋煙囪＋齒輪圓窗 */
    wallBase(c,X+2,Y+26,w-4,h-26,P.wood3,P.wood2);for(let j=Y+30;j<Y+h-2;j+=5)px(c,P.wood2,X+3,j,w-6,1);
    px(c,locked?P.gray2:'#7A5A44',X+60,Y,8,14);px(c,'#5A5F66',X+59,Y,10,2);px(c,'#E6E6E6',X+62,Y-5,4,3);
    roof(c,X,Y+8,w,20,col,locked);
    const gx=X+40,gy=Y+15;px(c,P.ink,gx-6,gy-6,12,12);px(c,P.yellow,gx-5,gy-5,10,10);px(c,P.ink,gx-2,gy-2,4,4);for(const[a,b]of[[-7,-1],[5,-1],[-1,-7],[-1,5]])px(c,P.ink,gx+a,gy+b,2,2);
    doorAt(c,X+34,Y+42);windowAt(c,X+10,Y+35,11,9);windowAt(c,X+59,Y+35,11,9);return}
  if(st==='cottage'){/* 小屋：白牆、圓頂窗、花箱 */
    wallBase(c,X+4,Y+24,w-8,h-24,P.white,'#DADFE6');roof(c,X+1,Y+4,w-2,22,col,locked);
    for(const wx of[X+12,X+56]){px(c,P.ink,wx-1,Y+32,14,13);px(c,P.glass,wx,Y+33,12,11);px(c,P.ink,wx+6,Y+33,1,11);px(c,'#E8F7FF',wx+1,Y+34,3,1);px(c,P.wood2,wx-2,Y+45,16,3);px(c,P.pink,wx,Y+43,3,2);px(c,P.red,wx+5,Y+43,3,2);px(c,P.yellow,wx+10,Y+43,3,2)}
    doorAt(c,X+34,Y+42,locked?P.gray2:'#6A4FB0');px(c,P.white,X+37,Y+12,6,6);px(c,P.ink,X+39,Y+13,2,4);return}
  /* 書屋：暖色牆、條紋遮雨棚、書本招牌 */
  wallBase(c,X+2,Y+24,w-4,h-24,P.wall,P.wall2);roof(c,X,Y+4,w,22,col,locked);
  const a1=locked?P.gray:col;for(let i=0;i<w-8;i+=6){px(c,i%12?P.white:a1,X+4+i,Y+28,6,5)}px(c,shade(a1,-.25),X+4,Y+33,w-8,1);
  windowAt(c,X+10,Y+36,12,9);windowAt(c,X+58,Y+36,12,9);doorAt(c,X+34,Y+42);
  px(c,P.white,X+33,Y+10,14,10);px(c,P.ink,X+39,Y+10,2,10);for(let j=0;j<3;j++){px(c,P.gray2,X+34,Y+12+j*3,4,1);px(c,P.gray2,X+42,Y+12+j*3,4,1)}}
function drawArena(c,o,locked){const X=o.x*T,Y=o.y*T,w=BW*T,h=BH*T;px(c,'rgba(0,0,0,.18)',X+2,Y+h-3,w,5);
  px(c,P.stone2,X+2,Y+10,w-4,h-10);px(c,P.stone,X+4,Y+12,w-8,h-14);for(let i=0;i<w-8;i+=10)px(c,P.stone2,X+8+i,Y+16,2,h-22);
  for(let i=0;i<w-4;i+=8)px(c,P.stone2,X+2+i,Y+6,6,5);px(c,P.stone3,X+4,Y+12,w-8,2);
  px(c,P.ink,X+28,Y+36,24,h-36);px(c,'#3B2A1E',X+29,Y+37,22,h-37);px(c,P.stone2,X+26,Y+34,28,3);
  for(const fx of[X+8,X+70]){px(c,P.wood2,fx,Y-6,2,14);px(c,locked?P.gray:'#E74C3C',fx+2,Y-6,8,5);px(c,locked?P.gray2:'#C0392B',fx+2,Y-2,6,2)}
  const sx=X+40,sy=Y+22;px(c,P.ink,sx-1,sy-7,2,12);px(c,P.ink,sx-5,sy-3,10,2);px(c,P.ink,sx-7,sy-7,2,12);px(c,P.ink,sx-11,sy-3,10,2)}

function drawObj(c,o,locks,t){
  if(o.k==='bld')drawBuilding(c,o,SUBJ[o.i],locks&&locks[o.i]);else if(o.k==='arena')drawArena(c,o,locks&&locks.duel);
  else if(o.k==='tree')drawTree(c,o.x,o.y);else if(o.k==='pine')drawPine(c,o.x,o.y);else if(o.k==='bush')drawBush(c,o.x,o.y);
  else if(o.k==='rock')drawRock(c,o.x,o.y);else if(o.k==='lamp')drawLamp(c,o.x,o.y);else if(o.k==='bench')drawBench(c,o.x,o.y);
  else if(o.k==='statue')drawStatue(c,o.x,o.y);else if(o.k==='board')drawBoard(c,o.x,o.y);else if(o.k==='fountain')drawFountain(c,o.x,o.y,t);
  else if(o.k==='lily')drawLily(c,o.x,o.y);else if(o.k==='boat')drawBoat(c,o.x,o.y)}
/* 平的東西（地面、花、睡蓮）畫進地面圖；有高度的東西各自一張小圖，和人物一起依前後排序 */
const FLAT={lily:1};
function renderGround(L,mk){const cv=mk(MW*T,MH*T),c=cv.getContext('2d');c.imageSmoothingEnabled=false;
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)drawGround(c,L,x,y);
  for(const f of L.flowers)drawFlower(c,f);
  for(const o of L.objs)if(FLAT[o.k])drawObj(c,o,null,0);
  return cv}
const PADX=16,PADT=24;
function objSprite(o,mk,locks){const w=(o.w||1)*T+PADX*2,h=(o.h||1)*T+PADT+6,cv=mk(w,h),c=cv.getContext('2d');c.imageSmoothingEnabled=false;
  c.translate(-o.x*T+PADX,-o.y*T+PADT);drawObj(c,o,locks,0);return {cv,wx:o.x*T-PADX,wy:o.y*T-PADT,fy:(o.y+(o.h||1))*T,o}}
/* 整張圖（導覽圖、小地圖用）：1024×704 */
function renderBase(L,mk,locks){const cv=renderGround(L,mk),c=cv.getContext('2d');
  for(const o of L.objs)if(!FLAT[o.k])drawObj(c,o,locks,null);
  return cv}

/* 會動的東西（每一幀畫在底圖上面）：水面亮點、噴泉 */
function waterSpots(L){const s=[];for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(L.ground[y*MW+x]===G.W&&hash(x,y,201)<.22)s.push([x*T+((hash(x,y,202)*12)|0),y*T+((hash(x,y,203)*14)|0),hash(x,y,204)*6.28]);return s}

/* ---------- 我的小島（裝飾用的小場景）：16×11 格 ---------- */
const HW=16,HH=11;
function homeLayout(){const g=new Uint8Array(HW*HH);for(let y=0;y<HH;y++)for(let x=0;x<HW;x++){const dx=(x+.5-8)/7.4,dy=(y+.5-5.5)/5,d=dx*dx+dy*dy;g[y*HW+x]=d<.62?G.G:d<.98?G.S:G.W}
  /* 房子 3×2 在 (5,1)；門口小路 */
  return {g,house:{x:6,y:2,w:3,h:2},door:{x:7,y:4}}}
/* 可以擺的格子：草地或沙灘、不是房子、不是門口 */
function homeCellOK(H,x,y){if(x<0||y<0||x>=HW||y>=HH)return false;const k=H.g[y*HW+x];if(k!==G.G&&k!==G.S)return false;const h=H.house;if(x>=h.x&&x<h.x+h.w&&y>=h.y&&y<h.y+h.h)return false;if(x===H.door.x&&(y===H.door.y||y===H.door.y+1))return false;return true}
/* 裝飾目錄（價格＝貝殼） */
const DECO={
  flower:{n:'小花',p:2,ic:'🌼'},tulip:{n:'鬱金香',p:3,ic:'🌷'},bush:{n:'灌木',p:3,ic:'🌿'},rock:{n:'石頭',p:2,ic:'🪨'},
  tree:{n:'大樹',p:5,ic:'🌳'},pine:{n:'松樹',p:5,ic:'🌲'},fruit:{n:'蘋果樹',p:8,ic:'🍎'},mush:{n:'蘑菇',p:3,ic:'🍄'},
  fence:{n:'籬笆',p:2,ic:'🪵'},bench:{n:'長椅',p:6,ic:'🪑'},lamp:{n:'路燈',p:8,ic:'💡'},mailbox:{n:'信箱',p:6,ic:'📮'},
  pumpkin:{n:'南瓜',p:4,ic:'🎃'},flag:{n:'旗子',p:10,ic:'🚩'},tent:{n:'帳篷',p:15,ic:'⛺'},fountain:{n:'小噴泉',p:20,ic:'⛲'},
  snowman:{n:'雪人',p:12,ic:'⛄'},star:{n:'星星燈',p:25,ic:'⭐'}};
function drawDeco(c,k,x,y,t){const X=x*T,Y=y*T;
  switch(k){
  case 'flower':for(const[a,b,col]of[[2,5,P.pink],[8,3,P.yellow],[11,8,P.white],[4,10,P.purple]]){px(c,P.grass2,X+a+1,Y+b+2,1,3);px(c,col,X+a,Y+b,3,1);px(c,col,X+a+1,Y+b-1,1,3);px(c,P.yellow,X+a+1,Y+b)}break;
  case 'tulip':for(const[a,b,col]of[[3,6,P.red],[8,4,P.pink],[12,7,P.yellow]]){px(c,P.grass2,X+a+1,Y+b+3,1,5);px(c,col,X+a,Y+b,3,3);px(c,col,X+a,Y+b-1,1,1);px(c,col,X+a+2,Y+b-1,1,1)}break;
  case 'bush':drawBush(c,x,y);break;case 'rock':drawRock(c,x,y);break;case 'tree':drawTree(c,x,y);break;case 'pine':drawPine(c,x,y);break;
  case 'fruit':drawTree(c,x,y);px(c,P.red,X+5,Y-3,2,2);px(c,P.red,X+11,Y-5,2,2);px(c,P.red,X+9,Y+1,2,2);px(c,P.red,X+3,Y+1,2,2);break;
  case 'mush':px(c,P.white,X+6,Y+8,4,6);px(c,P.red,X+3,Y+4,10,5);px(c,P.white,X+5,Y+5,2,2);px(c,P.white,X+9,Y+6,2,1);break;
  case 'fence':px(c,P.wood2,X,Y+6,T,2);px(c,P.wood2,X,Y+10,T,2);for(const a of[1,12])px(c,P.wood,X+a,Y+3,3,11),px(c,P.wood3,X+a,Y+3,3,1);break;
  case 'bench':drawBench(c,x,y);break;case 'lamp':drawLamp(c,x,y);break;
  case 'mailbox':px(c,P.wood2,X+7,Y+8,2,7);px(c,P.red,X+3,Y+2,10,7);px(c,shade(P.red,-.25),X+3,Y+8,10,1);px(c,P.yellow,X+11,Y+1,2,4);break;
  case 'pumpkin':px(c,'#E67E22',X+3,Y+7,10,7);px(c,'#F39C12',X+4,Y+7,3,6);px(c,'#F39C12',X+9,Y+7,3,6);px(c,P.leaf2,X+7,Y+5,2,3);break;
  case 'flag':px(c,P.wood2,X+5,Y-6,2,20);px(c,P.red,X+7,Y-6,8,6);px(c,P.white,X+9,Y-4,3,2);break;
  case 'tent':for(let j=0;j<12;j++){const hw=Math.round(8*(j+1)/12);px(c,'#E67E22',X+8-hw,Y+2+j,hw*2,1)}px(c,'#A04000',X+7,Y+6,2,8);px(c,P.ink,X+7,Y+10,2,4);break;
  case 'fountain':px(c,P.stone2,X+1,Y+5,14,10);px(c,P.water,X+3,Y+7,10,6);px(c,P.stone,X+7,Y+1,2,8);{const ph=t==null?0:Math.floor(t/200)%2;px(c,P.water3,X+6,Y-1+ph,4,3)}break;
  case 'snowman':px(c,P.white,X+4,Y+7,8,8);px(c,P.white,X+5,Y+2,6,6);px(c,P.ink,X+6,Y+4,1,1);px(c,P.ink,X+9,Y+4,1,1);px(c,'#E67E22',X+7,Y+5,2,1);px(c,P.red,X+4,Y+7,8,1);break;
  case 'star':px(c,'#4A4F55',X+7,Y+2,2,13);{const on=t==null||Math.floor(t/400)%2===0;const col=on?P.yellow:'#E0B000';for(const[a,b,w,h]of[[6,-6,4,2],[3,-4,10,2],[5,-2,6,2],[4,0,3,2],[9,0,3,2]])px(c,col,X+a,Y+b,w,h)}break;
  }}
/* 跟班小動物（2 個走路畫格） */
const PETS={chick:{n:'小雞',p:30,ic:'🐥'},cat:{n:'小貓',p:40,ic:'🐱'},dog:{n:'小狗',p:40,ic:'🐶'},bunny:{n:'小兔',p:50,ic:'🐰'},turtle:{n:'小海龜',p:60,ic:'🐢'}};
function drawPet(c,k,X,Y,fr,face){/* X,Y 是腳底中心（世界像素） */
  c.save();c.translate(Math.round(X),Math.round(Y));if(face<0)c.scale(-1,1);const b=fr?1:0;
  px(c,'rgba(0,0,0,.2)',-5,-1,10,2);
  if(k==='chick'){px(c,'#F7C531',-4,-8+b,8,7);px(c,'#FFE27A',-3,-8+b,4,3);px(c,P.ink,1,-6+b,1,1);px(c,'#E67E22',3,-5+b,2,1);px(c,'#E67E22',-2,-1,1,1);px(c,'#E67E22',1,-1,1,1)}
  else if(k==='cat'){px(c,'#F0A35E',-5,-7+b,9,5);px(c,'#F0A35E',1,-11+b,6,5);px(c,'#F0A35E',1,-13+b,2,2);px(c,'#F0A35E',5,-13+b,2,2);px(c,P.ink,3,-9+b,1,1);px(c,P.ink,5,-9+b,1,1);px(c,'#F0A35E',-7,-10+b,2,4);px(c,'#C77A36',-4,-2,2,2);px(c,'#C77A36',1,-2+(fr?-1:0),2,2)}
  else if(k==='dog'){px(c,'#C8A27A',-5,-7+b,9,5);px(c,'#C8A27A',1,-12+b,7,6);px(c,'#8A6440',1,-12+b,2,5);px(c,P.ink,5,-10+b,1,1);px(c,P.ink,7,-8+b,1,1);px(c,'#C8A27A',-7,-9+b,2,3);px(c,'#8A6440',-4,-2,2,2);px(c,'#8A6440',1,-2+(fr?-1:0),2,2)}
  else if(k==='bunny'){px(c,P.white,-5,-7+b,9,6);px(c,P.white,0,-12+b,6,6);px(c,P.white,1,-17+b,2,5);px(c,P.white,4,-17+b,2,5);px(c,P.pink,1,-16+b,1,3);px(c,P.ink,4,-10+b,1,1);px(c,'#DDDDDD',-6,-6+b,2,2)}
  else{px(c,'#5E9F5A',-6,-6+b,11,5);px(c,'#3D7A3A',-4,-6+b,7,1);px(c,'#8FCB79',4,-8+b,5,4);px(c,P.ink,7,-7+b,1,1);px(c,'#8FCB79',-6,-2,2,2);px(c,'#8FCB79',3,-2+(fr?-1:0),2,2)}
  c.restore()}
function renderHome(H,mk,roofCol,items,t,reuse,extra){const cv=reuse||mk(HW*T,HH*T+16),c=cv.getContext('2d');c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false;
  c.fillStyle=P.water;c.fillRect(0,0,cv.width,cv.height);c.translate(0,16);
  if(!H.gc){H.gc=mk(HW*T,HH*T);const g=H.gc.getContext('2d');g.imageSmoothingEnabled=false;for(let y=0;y<HH;y++)for(let x=0;x<HW;x++)drawGroundSmall(g,H,x,y)}
  c.drawImage(H.gc,0,0);
  px(c,P.dirt,H.door.x*T+3,H.door.y*T,10,T);
  const h=H.house,X=h.x*T,Y=h.y*T;
  /* 依前後順序畫：房子當成一個東西，腳在房子下緣 */
  const list=(items||[]).map(([k,x,y])=>({y:(y+1)*T,f:()=>drawDeco(c,k,x,y,t)}));
  list.push({y:(h.y+h.h)*T,f:()=>{px(c,'rgba(0,0,0,.18)',X+2,Y+h.h*T-3,h.w*T,5);
    wallBase(c,X+3,Y+10,h.w*T-6,h.h*T-10,P.wall,P.wall2);roof(c,X,Y-6,h.w*T,18,roofCol||'#E2574C',false);
    doorAt(c,X+18,Y+15);windowAt(c,X+7,Y+17,7,7);windowAt(c,X+35,Y+17,7,7)}});
  for(const e of extra||[])list.push({y:e.y,f:()=>e.fn(c)});
  list.sort((a,b)=>a.y-b.y);for(const e of list)e.f();
  return cv}
function drawGroundSmall(c,H,x,y){/* 小島：同一套地面畫法，邊界外當海 */
  const g=H.g[y*HW+x],X=x*T,Y=y*T,nb=(i,j)=>{const a=x+i,b=y+j;return a<0||b<0||a>=HW||b>=HH?G.W:H.g[b*HW+a]};
  if(g===G.W){px(c,P.water,X,Y,T,T);if(hash(x,y,31)<.35)px(c,P.water3,X+((hash(x,y,32)*10)|0),Y+((hash(x,y,33)*12)|0)+2,4,1);
    const land=k=>k!==G.W;if(land(nb(0,-1)))for(let i=0;i<T;i+=2)px(c,P.foam,X+i,Y,2,1);if(land(nb(0,1)))for(let i=0;i<T;i+=2)px(c,P.foam,X+i,Y+T-1,2,1);
    if(land(nb(-1,0)))for(let i=0;i<T;i+=2)px(c,P.foam,X,Y+i,1,2);if(land(nb(1,0)))for(let i=0;i<T;i+=2)px(c,P.foam,X+T-1,Y+i,1,2);return}
  px(c,P.sand,X,Y,T,T);for(let k=0;k<3;k++)px(c,P.sand2,X+((hash(x,y,50+k)*15)|0),Y+((hash(x,y,60+k)*15)|0));
  if(g===G.G){px(c,P.grass,X,Y,T,T);for(let k=0;k<4;k++){const a=(hash(x,y,70+k)*14)|0,b=(hash(x,y,80+k)*13)|0;px(c,P.grass2,X+a,Y+b+1,1,2)}
    px(c,P.grass3,X+((hash(x,y,90)*14)|0),Y+((hash(x,y,95)*14)|0),2,1);
    const s=k=>k!==G.G;if(s(nb(0,1)))px(c,P.grassEdge,X,Y+T-2,T,2);if(s(nb(-1,0)))px(c,P.grassEdge,X,Y,1,T);if(s(nb(1,0)))px(c,P.grassEdge,X+T-1,Y,1,T)}}


/* 小人物（主角、同學共用）：X,Y＝腳底中心；dir 0下 1上 2左 3右；fr 0/1 走路畫格 */
const SKIN='#F6CFA8',SKIN2='#E3B48A',HAIRS=['#3A2B20','#5A3A22','#2B2B33','#7A4A26'];
function drawKid(c,X,Y,o){o=o||{};const dir=o.dir||0,fr=o.fr||0,sh=o.shirt||'#2C79C9',hr=o.hair||HAIRS[0],girl=!!o.girl,pants=o.pants||'#3E4A6B';
  c.save();c.translate(Math.round(X)-6,Math.round(Y)-20);
  px(c,'rgba(0,0,0,.22)',1,18,10,3);
  /* 腳 */
  if(dir<2){const a=fr?1:0;px(c,pants,3,14,2,4-a);px(c,pants,7,14,2,3+a);px(c,'#3A2B20',3,18-a,2,1);px(c,'#3A2B20',7,17+a,2,1)}
  else{const a=fr?1:0;px(c,pants,4+(a?-1:0),14,2,4);px(c,pants,6+(a?1:0),14,2,4);px(c,'#3A2B20',4+(a?-1:0),18,2,1);px(c,'#3A2B20',6+(a?1:0),18,2,1)}
  /* 身體 */
  px(c,shade(sh,-.25),2,9,8,6);px(c,sh,2,9,8,5);px(c,shade(sh,.25),3,9,2,1);
  if(girl){px(c,sh,1,13,10,2);px(c,shade(sh,-.25),1,14,10,1)}
  /* 手 */
  const sw=fr?1:0;if(dir<2){px(c,sh,0,10,2,3);px(c,sh,10,10,2,3);px(c,SKIN,0,12+sw,2,2);px(c,SKIN,10,13-sw,2,2)}
  else{px(c,sh,dir===2?7:3,10,2,3);px(c,SKIN,dir===2?7:3,12,2,2)}
  /* 頭 */
  px(c,SKIN2,2,1,8,8);px(c,SKIN,2,1,8,7);
  if(dir===1){px(c,hr,1,0,10,7);if(girl){px(c,hr,1,6,10,4);px(c,'#F48FB1',8,1,2,2)}}
  else{px(c,hr,1,0,10,3);
    if(dir===0){px(c,hr,1,2,2,3);px(c,hr,9,2,2,3);px(c,'#2B2026',4,5,1,2);px(c,'#2B2026',7,5,1,2);px(c,'#F2A0A0',3,7,1,1);px(c,'#F2A0A0',8,7,1,1)}
    if(dir===2){px(c,hr,6,2,5,4);px(c,'#2B2026',3,5,1,2)}
    if(dir===3){px(c,hr,1,2,5,4);px(c,'#2B2026',8,5,1,2)}
    if(girl){if(dir!==3)px(c,hr,1,3,2,6);if(dir!==2)px(c,hr,9,3,2,6);px(c,'#F48FB1',dir===2?7:3,0,2,2)}}
  c.restore()}
/* 頭像等級：看「已學會」題數（答對兩次）；不能用貝殼買 */
const LV=[0,10,25,50,80,120,170,230,300,400];
function level(mastered){let lv=1;for(let i=0;i<LV.length;i++)if(mastered>=LV[i])lv=i+1;return Math.min(10,lv)}
function nextLv(mastered){const lv=level(mastered);return lv>=10?null:{need:LV[lv]-mastered,at:LV[lv]}}
const FRAMES={wood:{n:'木頭框',p:10,c:'#B07646'},silver:{n:'銀色框',p:25,c:'#B8C2CC'},gold:{n:'金色框',p:50,c:'#F2C230'},rainbow:{n:'彩虹框',p:80,c:'rainbow'}};
const ROOFS=['#E2574C','#2C79C9','#7656BE','#2A9550','#E67E22','#D81B60'];

window.M2=window.M2||{};
window.M2.T={T,MW,MH,P,G,SUBJ,BW,BH,hash,shade,gray,build,renderBase,drawFountain,waterSpots,drawPet,drawKid,HAIRS,objSprite,renderGround,drawObj,FLAT,PAD:{X:16,T:24},
  HW,HH,homeLayout,homeCellOK,renderHome,drawDeco,DECO,PETS,FRAMES,ROOFS,LV,level,nextLv};
})();
