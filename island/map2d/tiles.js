/* 學習島 2D 新地圖：圖塊美術＋地圖配置（M2.T）
   - 一套自己畫的 16×16 像素圖塊（不混別的素材），全部用程式畫在畫布上，不用下載圖片檔。
   - 地圖 64×44 格：中央廣場、五科館、地理動畫館、決鬥場、碼頭（去「我的小島」）、池塘、樹林。
   - 海岸、池塘、路的轉角是 smoothGround() 把格子模糊後畫圓的；能不能走還是看格子。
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
/* 地理動畫館：社會博物館和廣場中間 */
const CINE={x:20,y:25,name:window.UI3&&UI3.eduOn&&UI3.eduOn()?'動畫館':'地理動畫館',c:'#1C6C8C',style:'cine'};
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
  {const b=CINE,dx=b.x+2,dy=b.y+BH;rect(b.x-1,b.y-1,b.x+BW,b.y+BH,G.G);block(b.x,b.y,BW,BH);ground[at(dx,dy)]=G.P;keep[at(dx,dy)]=1;objs.push({k:'cine',x:b.x,y:b.y,w:BW,h:BH});
    doors.push({id:'geo',kind:'geo',up:21,name:b.name,c:b.c,dx,dy,rx:b.x,ry:b.y,rw:BW,rh:BH})}
  /* 決鬥場（廣場西邊） */
  rect(15,17,21,21,G.G);block(16,18,BW,BH);ground[at(18,22)]=G.P;reserve(15,16,21,23);
  objs.push({k:'arena',x:16,y:18,w:BW,h:BH});
  doors.push({id:'duel',kind:'duel',name:'雙人決鬥場',c:'#C0392B',dx:18,dy:22,rx:16,ry:18,rw:BW,rh:BH});
  /* 廣場上的東西：噴水池、學習之星雕像、公告板、長椅、路燈、花壇 */
  block(31,21,3,3);objs.push({k:'fountain',x:31,y:21,w:3,h:3});
  block(30,19,1,1);objs.push({k:'statue',x:30,y:19});
  doors.push({id:'lb',kind:'lb',name:'學習之星',c:'#E0A800',dx:30,dy:20,rx:30,ry:17,rw:1,rh:3});
  block(34,19,2,1);objs.push({k:'board',x:34,y:19});
  doors.push({id:'notice',kind:'notice',name:'公告板',c:'#8A5530',dx:34.5,dy:20,rx:34,ry:17,rw:2,rh:3});
  for(const[x,y]of[[28,25],[36,25]]){block(x,y,1,1);objs.push({k:'bench',x,y})}
  for(const[x,y]of[[27,18],[37,18],[27,26],[37,26],[30,12],[34,12],[22,13],[42,13],[22,32],[42,32],[30,36],[34,36]]){block(x,y,1,1);objs.push({k:'lamp',x,y})}
  /* 上排兩個花盆拿掉，讓學習之星、公告板站得開 */
  for(const[x,y]of[[29,27],[35,27]])flowers.push({x,y,big:1});
  /* 碼頭的船＋「我的小島」 */
  objs.push({k:'boat',x:32,y:43});
  doors.push({id:'home',kind:'home',name:'我的小島',c:'#1E88E5',dx:32,dy:42,rx:31,ry:42,rw:3,rh:2});
  /* 池塘（東邊） */
  for(let y=18;y<=26;y++)for(let x=40;x<=49;x++){const dx=(x+.5-44.5)/4.3,dy=(y+.5-22)/3.1;if(dx*dx+dy*dy<1){ground[at(x,y)]=G.W;solid[at(x,y)]=1;keep[at(x,y)]=1}}
  reserve(39,17,50,26);objs.push({k:'lily',x:42,y:21},{k:'lily',x:46,y:22},{k:'lily',x:44,y:20});
  for(const[x,y]of[[40,25],[48,19]]){objs.push({k:'rock',x,y});solid[at(x,y)]=1}
  for(const[x,y]of[[41,24],[40,20],[48,24],[47,18],[43,25]])if(ground[at(x,y)]!==G.W)objs.push({k:'reed',x,y});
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
/* 五角星像素：點在多邊形裡就塗 */
function starAt(c,cx,cy,ro,ri,col){const pts=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?ri:ro;pts.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}
  for(let y=Math.floor(cy-ro);y<=cy+ro;y++)for(let x=Math.floor(cx-ro);x<=cx+ro;x++){let ins=false;const qx=x+.5,qy=y+.5;
    for(let i=0,j=9;i<10;j=i++){const[xi,yi]=pts[i],[xj,yj]=pts[j];if((yi>qy)!==(yj>qy)&&qx<(xj-xi)*(qy-yi)/(yj-yi)+xi)ins=!ins}if(ins)px(c,col,x,y,1,1)}}
function sparkle(c,x,y,k){px(c,k,x,y-2,1,5);px(c,k,x-2,y,5,1);px(c,'#FFFFFF',x,y,1,1)}
/* 學習之星（老師 12/21：要更顯眼）：石台＋金邊、大金星、月桂葉、閃光 */
function drawStatue(c,x,y){const X=x*T,Y=y*T;px(c,'rgba(0,0,0,.2)',X-6,Y+13,28,4);
  px(c,P.stone2,X-6,Y+7,28,7);px(c,P.stone,X-5,Y+7,26,4);px(c,P.stone2,X-3,Y,22,8);px(c,P.stone3,X-2,Y,20,2);px(c,'#C99700',X-3,Y+3,22,2);px(c,P.yellow,X-3,Y+3,22,1);px(c,P.stone3,X-5,Y-2,26,3);
  for(let i=0;i<6;i++){const a=Math.PI*(0.62+i*0.11),r=13;for(const s of[-1,1])px(c,i%2?'#4AA851':'#2F8240',Math.round(X+8+s*Math.cos(a)*r*-1)-1,Math.round(Y-11+Math.sin(a)*r)-1,2,2)}
  px(c,'#E2574C',X+3,Y-3,10,2);
  starAt(c,X+8,Y-12,12,5,'#B8860B');starAt(c,X+8,Y-12,10.5,4.3,'#F5B800');starAt(c,X+8,Y-13,7,3,P.yellow);px(c,'#FFF3B0',X+5,Y-17,2,2);px(c,'#FFF3B0',X+7,Y-20,1,2);
  sparkle(c,X-9,Y-17,'#FFE58A');sparkle(c,X+25,Y-12,'#FFE58A');sparkle(c,X+21,Y-21,'#FFF3B0')}
/* 公告板（老師 12/21：要更顯眼）：小紅屋頂、軟木板、彩色公告、紅色驚嘆號 */
function drawBoard(c,x,y){const X=x*T,Y=y*T;px(c,'rgba(0,0,0,.18)',X-2,Y+13,36,3);px(c,P.wood2,X+1,Y-4,3,18);px(c,P.wood2,X+28,Y-4,3,18);px(c,P.wood3,X+1,Y-4,1,18);px(c,P.wood3,X+28,Y-4,1,18);
  for(let j=0;j<8;j++){const hw=6+Math.round(j*1.9);px(c,'#B23A30',X+16-hw-2,Y-22+j,hw*2+4,1);px(c,j%3===2?'#B23A30':P.red,X+16-hw,Y-22+j,hw*2,1)}px(c,'#F07A6E',X+12,Y-22,8,1);
  px(c,P.wood2,X-3,Y-14,38,19);px(c,'#D7A86E',X-1,Y-13,34,16);for(let i=0;i<14;i++)px(c,'#C4935A',X+Math.floor(hash(i,1,7)*32),Y-12+Math.floor(hash(i,2,7)*14),1,1);
  px(c,P.white,X+1,Y-11,9,12);for(let i=0;i<4;i++)px(c,P.gray2,X+2,Y-8+i*2,7,1);px(c,'#E2574C',X+2,Y-10,5,1);
  px(c,'#FFF3B0',X+12,Y-10,8,8);px(c,'#E0C24A',X+12,Y-3,8,1);px(c,P.gray2,X+13,Y-8,6,1);px(c,P.gray2,X+13,Y-6,5,1);
  px(c,'#D6EDFF',X+22,Y-12,9,11);px(c,'#7FCC62',X+23,Y-5,7,3);px(c,'#4AA851',X+25,Y-7,3,2);px(c,'#FFD54A',X+28,Y-10,2,2);
  for(const[a,k]of[[5,'#E53935'],[15,'#2C79C9'],[26,'#43A047']])px(c,k,X+a,Y-13,2,2);
  px(c,'#B71C1C',X+29,Y-20,9,9);px(c,'#E53935',X+30,Y-19,7,7);px(c,P.white,X+33,Y-18,1,4);px(c,P.white,X+33,Y-13,1,1)}
function drawFountain(c,x,y,t){const X=x*T,Y=y*T;px(c,'rgba(0,0,0,.15)',X+1,Y+44,46,4);
  px(c,P.stone2,X+2,Y+4,44,42);px(c,P.stone,X+3,Y+5,42,39);px(c,P.water2,X+7,Y+9,34,31);px(c,P.water,X+8,Y+10,32,29);
  px(c,P.stone3,X+3,Y+5,42,2);px(c,P.stone2,X+19,Y+19,10,12);px(c,P.stone,X+20,Y+18,8,10);
  const ph=t==null?0:Math.floor(t/180)%3;px(c,P.water3,X+21,Y+12-ph,6,8);px(c,P.foam,X+23,Y+10-ph,2,4);
  for(let i=0;i<4;i++){const a=(i*7+ph*3)%28;px(c,P.water3,X+9+a,Y+33,3,1);px(c,P.water3,X+10+((a+13)%28),Y+14,3,1)}}
function drawReed(c,x,y){const X=x*T,Y=y*T;for(const[a,b,h]of[[3,4,11],[6,1,14],[9,5,10],[12,2,13]]){px(c,P.leaf2,X+a,Y+b,1,h);px(c,'#7E4E2B',X+a-(a%2),Y+b-3,2,5);px(c,P.leaf,X+a+1,Y+b+5,1,h-6)}}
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
/* 五科館（老師 12/21：照 Gemini 立體館的特色重畫成像素風）；位置、大小、門口不變，上鎖時整棟變灰 */
function drawBuilding(c,o,b,locked){const X=o.x*T,Y=o.y*T,col=b.c,st=o.k==='arena'?'arena':o.style;
  const R=(k,x,y,w,h)=>px(c,locked&&k[0]==='#'?gray(k):k,X+x,Y+y,w,h);
  const disc=(cx,cy,r,k)=>{for(let j=-r;j<=r;j++){const hw=Math.floor(Math.sqrt(r*r-j*j)+.35);R(k,cx-hw,cy+j,hw*2+1,1)}};
  const win=(x,y,w,h)=>{R(P.ink,x-1,y-1,w+2,h+2);R(P.glass2,x,y,w,h);R(P.glass,x,y,w-1,h-1);R('#E8F7FF',x+1,y+1,2,1)};
  const ins=(j,r)=>j<r?Math.round(r-Math.sqrt(Math.max(0,r*r-(r-j-.5)*(r-j-.5)))):0;
  const arch=(x,y,w,h,fill,fr)=>{const r=w/2;for(let j=-1;j<=h;j++){const i=ins(Math.max(0,j),r);R(fr,x+i-1,y+j,w-2*i+2,1)}for(let j=0;j<h;j++){const i=ins(j,r);R(fill,x+i,y+j,w-2*i,1)}};
  const gear=(cx,cy,r,k,k2)=>{for(let a=0;a<8;a++){const t=a*Math.PI/4;R(k2,cx+Math.round(Math.cos(t)*(r+1))-1,cy+Math.round(Math.sin(t)*(r+1))-1,3,3)}disc(cx,cy,r,k2);disc(cx,cy,r-1,k);disc(cx,cy,Math.max(1,r>>2),k2)};
  /* 中式屋頂：往外翹的屋簷＋瓦片直紋 */
  const cnRoof=(top,rows,h0,h1,k,noRidge)=>{const k2=shade(k,-.3),k3=shade(k,.22);for(let j=0;j<rows;j++){const t=j/(rows-1),hw=Math.round(h0+(h1-h0)*t*t),y=top+j;R(k2,40-hw,y,hw*2,1);R(j%3===2?k2:k,41-hw,y,hw*2-2,1);if(j%3!==2)for(let x=41-hw;x<39+hw;x++)if((x+100)%5===0)R(k2,x,y,1,1)}
    const b=top+rows;R(k2,40-h1-3,b-5,3,4);R(k3,40-h1-4,b-7,2,2);R(k2,40+h1,b-5,3,4);R(k3,40+h1+2,b-7,2,2);px(c,'rgba(0,0,0,.2)',X+40-h1+6,Y+b,h1*2-12,2);
    if(noRidge)return;const kd=shade(k,-.45);R(kd,40-h0+2,top-3,h0*2-4,3);R(k3,41-h0+2,top-3,h0*2-6,1);R(kd,40-h0-2,top-6,4,4);R(kd,40+h0-2,top-6,4,4)};
  /* 西式斜屋頂：魚鱗瓦 */
  const shingle=(top,rows,h0,h1,k,cx)=>{const k2=shade(k,-.28),k3=shade(k,.25);cx=cx||40;for(let j=0;j<rows;j++){const hw=Math.round(h0+(h1-h0)*j/(rows-1)),y=top+j;R(k2,cx-hw,y,hw*2,1);R(k,cx-hw+1,y,hw*2-2,1);if(j%3===2)for(let x=cx-hw+1+((j/3|0)%2)*2;x<cx+hw-2;x+=4)R(k2,x,y,2,1)}R(k3,cx-h0+1,top,h0*2-2,1);R(k2,cx-h1,top+rows-1,h1*2,1)};
  px(c,'rgba(0,0,0,.18)',X+2,Y+61,80,5);
  if((o.k==='cine')){/* 地理動畫館：屋頂上的大地球、底片、燈泡招牌、海報和紅毯 */
    const w1='#1F6580',w2='#17475A',w3='#2C7C99';
    R(w2,3,24,74,36);R(w1,4,24,72,35);for(let x=12;x<76;x+=9)R('#1A566D',x,26,1,31);R(w3,4,24,72,1);R(P.stone2,1,56,78,6);R(P.stone,1,56,78,4);R(P.stone3,1,56,78,1);
    R(w2,8,13,64,12);R(w1,9,13,62,11);R(w3,9,13,62,1);R(w2,20,6,40,8);R(w1,21,6,38,7);R(w3,21,6,38,1);
    R('#22292C',9,16,62,6);for(let x=11;x<70;x+=5){R('#F4EFE0',x,17,2,1);R('#F4EFE0',x,20,2,1)}
    disc(40,-6,14,'#1F5E8E');disc(40,-6,13,'#4A9BD8');for(const[a,b,w,h]of[[30,-13,8,3],[29,-10,11,4],[32,-6,6,4],[33,-2,3,4],[43,-15,5,2],[44,-12,8,4],[46,-8,6,5],[47,-3,4,3],[42,2,5,2]])R('#7CC86A',a,b,w,h);R('#A9DDF7',33,-16,4,1);R('#A9DDF7',31,-15,2,1);R('#E8B84A',25,-7,2,3);R('#E8B84A',53,-7,2,3);R('#B8860B',34,7,12,2);R('#E8B84A',35,6,10,1);
    R('#8E2A22',11,25,58,12);R('#E2574C',12,26,56,10);R('#FFF4DE',15,28,50,6);for(let i=0;i<15;i++){R(i%2?'#FFD54A':'#FFF3B0',11+i*4,24,2,2);R(i%2?'#FFF3B0':'#FFD54A',11+i*4,36,2,2)}
    for(let j=0;j<5;j++){const v=j<3?j+1:5-j;R('#1C6C8C',38,29+j-(j>4?1:0),v*2,1)}for(const[a,k]of[[19,'#3F9DB5'],[27,'#7DB770'],[49,'#E98A3A'],[57,'#8A5FB0']])R(k,a,30,4,3);
    for(const[a,k]of[[8,0],[58,1]]){R('#E8B84A',a-1,39,16,17);R('#0E2F3C',a,40,14,15);if(k){R('#9ED8F5',a+1,41,12,6);R('#3D8BD9',a+1,47,12,7);R('#EAF7FF',a+2,48,4,1);R('#EAF7FF',a+7,50,5,1);R('#FFD54A',a+9,42,3,3)}else{R('#F6DFB6',a+1,41,12,13);for(let j=0;j<8;j++)R(j<3?'#FFFFFF':'#6E8F5C',a+7-Math.min(j,5),43+j,Math.min(j,5)*2+1,1);R('#3D8BD9',a+1,51,12,3)}}
    R(P.ink,28,39,24,20);R('#5A1E18',29,40,22,19);R('#FFE9B0',36,42,8,17);R('#2A1E16',37,43,6,16);for(const a of[29,30,32,33,35])R('#C8453B',a,40,1,18);for(const a of[45,47,48,50])R('#C8453B',a,40,1,18);R('#E2574C',29,40,22,2);R('#E8B84A',35,49,1,3);R('#E8B84A',45,49,1,3);
    R('#8E2A22',32,59,16,5);R('#E2574C',33,59,14,5);for(const a of[26,53]){R('#E8B84A',a,52,1,9);R('#FFF3B0',a-1,51,3,2)}
    return}
  if(st==='book'){/* 國語書屋：中式紅瓦、紅柱、書架窗、紅燈籠、竹子 */
    for(const[bx,tp]of[[-12,18],[-9,8],[-5,14]]){R('#3F8F3A',bx,tp,2,60-tp);for(let j=tp+6;j<60;j+=7)R('#2E6B2A',bx,j,2,1);R('#5DB04F',bx-3,tp+2,3,1);R('#5DB04F',bx+2,tp+6,4,1);R('#5DB04F',bx-4,tp+12,4,1)}
    R(P.stone2,0,54,80,8);R(P.stone,1,54,78,4);R(P.stone3,1,54,78,1);R(P.stone2,30,58,20,4);R(P.stone3,31,58,18,1);
    R(P.wall2,6,28,68,26);R(P.wall,7,28,66,25);for(const x of[6,23,54,71]){R('#8E2F25',x,28,3,26);R('#B8473A',x,28,1,26)}
    const cs=['#E2574C','#4A90D9','#F2C14E','#5DB04F','#B388FF','#F48FB1'];
    for(const sx of[9,57]){R(P.wood2,sx-1,32,16,16);R('#5A3A22',sx,33,14,14);for(let r=0;r<2;r++){for(let i=0;i<7;i++){const s=i%3===1?1:0;R(cs[(i+r*3)%6],sx+i*2,33+r*7+1+s,2,6-s)}R(P.wood2,sx,33+r*7+6,14,1)}}
    R(P.ink,33,37,14,18);R('#9A5A34',34,38,12,17);for(let j=40;j<54;j+=3)R('#7A4426',35,j,10,1);R(P.ink,40,38,1,17);R(P.yellow,38,46,1,2);R(P.yellow,42,46,1,2);
    R('#5A2A20',28,28,24,8);R('#7A3A28',29,29,22,6);R(P.white,33,30,6,4);R(P.white,41,30,6,4);R(P.gray2,39,30,2,4);R(P.gray2,34,31,4,1);R(P.gray2,42,31,4,1);
    cnRoof(5,23,30,46,col);R(P.yellow,38,-3,4,4);R('#FFE58A',38,-3,2,1);
    for(const lx of[-3,80]){R(P.ink,lx+2,28,1,3);R('#B8860B',lx,31,5,1);R('#E53935',lx-1,32,7,7);R('#FF8A80',lx,33,2,4);R('#B8860B',lx,39,5,1);R('#F2C14E',lx+2,40,1,3)}
    return}
  if(st==='work'){/* 數學工坊：屋頂大齒輪、幾何形狀的窗、加減乘除招牌、彩色地磚 */
    R('#8A5530',63,-4,8,18);R('#5A3A22',62,-5,10,2);R('#EEEEEE',65,-10,4,3);R('#F7F7F7',68,-15,3,3);
    R('#E9D6B4',4,28,72,30);R('#FFF4DE',5,28,70,29);R('#E0913A',4,28,72,2);for(const x of[4,24,55,74])R('#E0913A',x,28,2,30);R('#C77A2A',4,56,72,2);
    for(let j=0;j<13;j++){const w=2*Math.floor(j*.55)+2;R(P.ink,14-w/2,33+j,w,1)}R(P.ink,7,45,14,1);for(let j=3;j<12;j++){const w=2*Math.floor(j*.55)-2;if(w>0)R(j<7?P.glass:P.glass2,14-w/2,33+j,w,1)}
    disc(65,40,6,P.ink);disc(65,40,5,P.glass2);disc(64,39,3,P.glass);R(P.ink,60,40,11,1);R(P.ink,65,35,1,11);
    R(P.ink,33,40,14,18);R(col,34,41,12,17);R(shade(col,.3),35,42,10,6);R(shade(col,.3),35,50,10,6);R(P.yellow,43,49,2,2);
    R('#5A3A22',29,30,22,8);R('#FFF4DE',30,31,20,6);R('#E2574C',32,33,3,1);R('#E2574C',33,32,1,3);R('#4A90D9',37,33,3,1);
    R('#2F8240',41,32,1,1);R('#2F8240',43,32,1,1);R('#2F8240',42,33,1,1);R('#2F8240',41,34,1,1);R('#2F8240',43,34,1,1);R('#B8860B',45,33,3,1);R('#B8860B',46,32,1,1);R('#B8860B',46,34,1,1);
    const ts=['#E2574C','#F2C14E','#5DB04F','#4A90D9'];for(let i=0;i<6;i++){R(ts[i%4],6+i*4,58,3,3);R(ts[(i+2)%4],51+i*4,58,3,3)}
    shingle(12,17,32,40,col);
    const k2=shade(col,-.35);for(let y=-6;y<29;y++){const hw=Math.round((y+8)*.62);R(k2,40-hw-2,y,hw*2+4,1);if(y>=-3)R('#FFF4DE',40-hw+1,y,hw*2-2,1)}
    gear(40,13,7,'#F2C14E','#B8860B');R('#FFE58A',36,9,2,1);gear(57,5,4,'#E0913A','#A35F1E');
    for(let i=0;i<3;i++)R(['#E2574C','#5DB04F','#4A90D9'][i],33+i*6,24,4,4);
    return}
  if(st==='cottage'){/* 英語小屋：倫敦風，大鐘塔、ABC 字母積木招牌、紅色電話亭 */
    const sd='#C9A86A',sd2='#A88848',sd3='#E6CD95';
    R(sd2,63,-2,12,62);R(sd,64,-2,10,62);R(sd3,64,-2,1,62);for(let y=22;y<60;y+=6)R(sd2,64,y,10,1);for(let y=24;y<58;y+=12)R(P.ink,68,y,2,4);
    R(sd2,61,2,16,18);R(sd3,62,3,14,16);disc(69,11,5,'#B8860B');disc(69,11,4,P.white);R(P.ink,69,8,1,4);R(P.ink,69,11,3,1);for(const[a,z]of[[69,7],[73,11],[69,15],[65,11]])R(P.gray2,a,z,1,1);
    R(sd2,62,-5,14,7);for(const x of[64,68,72])R(P.ink,x,-4,2,5);for(let j=0;j<14;j++){const hw=Math.round(7*(13-j)/13);R(j%3?col:shade(col,-.3),69-hw,-6-j,hw*2+1,1)}R(P.yellow,69,-22,1,3);
    R('#DADFE6',4,30,58,28);R('#FFF8EC',5,30,56,27);R(shade(col,-.2),4,30,58,2);R('#C8B89A',4,55,58,3);
    win(10,36,9,10);R(col,7,36,3,10);R(col,19,36,3,10);win(50,36,8,10);R(col,47,36,3,10);R(col,58,36,3,10);
    arch(34,40,12,18,col,P.ink);R(shade(col,.3),36,47,3,8);R(P.yellow,43,50,2,2);R(P.stone2,32,57,16,2);
    const F={A:['.###.','#...#','#####','#...#','#...#'],B:['####.','#...#','####.','#...#','####.'],C:['.####','#....','#....','#....','.####']};
    [['A','#E2574C'],['B','#4A90D9'],['C','#5DB04F']].forEach(([ch,k],i)=>{const bx=29+i*8;R(shade(k,-.3),bx,30,7,8);R(k,bx,30,7,7);F[ch].forEach((row,r)=>{for(let q=0;q<5;q++)if(row[q]==='#')R(P.white,bx+1+q,31+r,1,1)})});
    shingle(10,20,22,31,col,33);for(const dx of[16,42]){R(P.wall2,dx,13,9,8);win(dx+2,15,5,5);for(let j=0;j<5;j++)R(shade(col,-.3),dx+4-j,8+j,j*2+1,1)}
    R('#B71C1C',-12,30,13,30);R('#E53935',-11,32,11,27);R('#B71C1C',-13,29,15,3);R('#B71C1C',-10,27,9,2);R(P.white,-10,33,9,2);for(let r=0;r<4;r++)for(let k=0;k<2;k++)R(P.glass,-10+k*5,37+r*5,4,4);
    return}
  if(st==='museum'){/* 社會博物館：古城樓，紅磚城牆、拱門、兩層金色琉璃屋頂、大砲 */
    const bk='#C2674A',bk2='#A3523A',pl='#8E2F25',lt='#8A5530';
    for(const[cx,s]of[[-14,-1],[82,1]]){R('#6D4C2E',cx,53,12,4);disc(cx+3,58,2,P.ink);disc(cx+9,58,2,P.ink);R('#3A3F44',cx+1,47,11,6);R('#5A6168',cx+2,48,9,1);R('#2A2E32',s<0?cx-1:cx+11,46,2,8)}
    R(bk2,0,34,80,26);R(bk,1,36,78,23);for(let y=38;y<59;y+=3){R(bk2,1,y,78,1);for(let x=1+((y/3|0)%2?0:3);x<79;x+=6)R(bk2,x,y-2,1,2)}
    for(let x=0;x<80;x+=8){R(P.stone2,x,31,5,4);R(P.stone3,x,31,5,1)}R(P.stone2,0,34,80,2);
    arch(32,42,16,18,'#3A2B20',P.stone3);R(P.stone3,35,37,10,3);R(P.ink,37,38,6,1);
    R(pl,22,6,3,12);R(pl,55,6,3,12);R(lt,25,7,30,10);for(let x=27;x<54;x+=4)R('#F2D7A8',x,8,3,8);R(pl,32,8,16,6);R(P.yellow,33,9,14,4);R('#FFE58A',34,10,4,1);
    cnRoof(-6,12,18,30,col);
    for(const x of[10,24,53,67]){R(pl,x,24,3,11);R('#B8473A',x,24,1,11)}R(lt,13,25,11,9);R(lt,27,25,26,9);R(lt,56,25,11,9);for(let x=14;x<66;x+=3)if(x<24||x>26&&x<53||x>56)R('#F2D7A8',x,26,2,7);
    cnRoof(17,9,32,44,col,1);
    return}
  if(st==='arena'){/* 雙人決鬥場：圓形競技場，兩層拱門、紅藍隊旗、交叉雙劍盾牌、火把 */
    const s1='#D9C7A6',s2='#B8A27E',s3='#ECE0C8',dk='#4A3A2E';
    for(let x=0;x<80;x++){const t=Math.round(8*((x-39.5)/40)**2),y0=12+t;R(s2,x,y0,1,60-y0);R(x%7?s1:s2,x,y0+1,1,59-y0-1);R(s3,x,y0,1,1)}
    for(let x=1;x<79;x+=5){const t=Math.round(8*((x+1-39.5)/40)**2);R(s2,x,10+t,3,2)}
    R(s2,0,34,80,2);R(s3,0,34,80,1);R(s2,0,57,80,3);
    for(let i=0;i<8;i++){const x=3+i*10;if(x>30&&x<46)continue;const t=Math.round(8*((x+3-39.5)/40)**2);arch(x,20+t,6,10,dk,s2);arch(x,40,6,13,dk,s2);if(i%2===0)R(i<4?'#E53935':'#2C79C9',x+1,40,4,7)}
    arch(32,40,16,20,'#2A1E16',s2);
    R(P.ink,33,17,14,15);R('#E53935',34,18,6,13);R('#2C79C9',40,18,6,13);for(let j=0;j<4;j++){R('#E53935',35+j,31+j,6-2*j>0?6-2*j:1,1)}
    for(let i=0;i<9;i++){R(P.white,36+i,20+i,1,1);R(P.white,44-i,20+i,1,1)}R(P.yellow,35,28,2,2);R(P.yellow,43,28,2,2);
    for(const tx of[26,52]){R(P.wood2,tx,46,2,10);R('#FF9800',tx-1,41,4,5);R(P.yellow,tx,42,2,3);R('#FFF3C4',tx,43,1,1)}
    for(const[fx,k]of[[6,'#E53935'],[72,'#2C79C9']]){R(P.wood2,fx,-6,2,22);R(k,fx+2,-6,9,5);R(shade(k,-.25),fx+2,-2,7,2)}
    return}
  /* 自然實驗室：玻璃圓頂溫室、太陽能板、向日葵、燒瓶風向標 */
  const fr=shade(col,-.15);
  R('#C5E2C5',60,34,18,26);R('#E8F6E8',61,34,16,25);win(65,40,7,7);R(fr,58,30,22,5);R('#1F3A5F',60,24,18,7);R('#2E5A8A',61,25,16,5);for(let x=61;x<77;x+=4)R('#1F3A5F',x,25,1,5);R('#9ED8F5',62,25,2,1);R(P.gray2,62,31,1,3);R(P.gray2,75,31,1,3);
  R(P.glass2,5,31,54,26);R(P.glass,6,32,52,24);R(P.leaf,6,42,10,14);R(P.leaf3,8,40,5,4);R(P.leaf,48,44,10,12);R(P.leaf3,50,42,5,4);R('#E2574C',10,44,2,2);R(P.yellow,52,46,2,2);
  for(let x=4;x<=58;x+=9)R(fr,x,30,2,28);R(fr,4,30,56,1);R(fr,4,43,56,1);R(P.stone2,3,56,58,4);R(P.stone,4,56,56,2);
  for(let j=0;j<=26;j++){const hw=Math.round(Math.sqrt(26*26-j*j)),y=30-j;R(fr,32-hw,y,hw*2+1,1);if(hw>1)R(j%4<2?P.glass:P.glass2,33-hw,y,hw*2-1,1);if(j===9||j===18)R(fr,32-hw,y,hw*2+1,1);else for(const k of[-18,-9,0,9,18])if(Math.abs(k)<hw)R(fr,32+k,y,1,1)}
  R('#E8F7FF',18,14,3,1);R('#E8F7FF',16,17,2,2);R(P.leaf,7,24,2,4);R(P.leaf3,10,19,2,2);R(P.leaf,54,22,3,3);R(P.leaf3,57,27,2,2);
  R(fr,32,0,1,4);R(P.white,31,-9,3,3);R(fr,29,-6,7,1);R(P.glass,29,-5,7,6);R('#7CD992',30,-2,5,3);R(P.white,33,-13,1,1);R(P.white,30,-16,2,2);
  R(fr,33,41,14,17);R('#BFE8F8',34,42,12,16);R(fr,40,42,1,16);R(P.yellow,38,50,1,2);R(P.yellow,42,50,1,2);
  for(const[sx,sy]of[[-9,42],[-3,47],[2,40]]){R(P.leaf2,sx+2,sy+4,1,60-sy-4);R(P.leaf,sx+3,sy+10,3,2);disc(sx+2,sy+1,3,'#F2C14E');disc(sx+2,sy+1,1,'#7A4E1E')}}
function drawArena(c,o,locked){drawBuilding(c,o,{c:'#C0392B'},locked)}

function drawObj(c,o,locks,t){
  if(o.k==='bld')drawBuilding(c,o,SUBJ[o.i],locks&&locks[o.i]);else if(o.k==='arena')drawArena(c,o,locks&&locks.duel);
  else if(o.k==='tree')drawTree(c,o.x,o.y);else if(o.k==='pine')drawPine(c,o.x,o.y);else if(o.k==='bush')drawBush(c,o.x,o.y);
  else if(o.k==='rock')drawRock(c,o.x,o.y);else if(o.k==='lamp')drawLamp(c,o.x,o.y);else if(o.k==='bench')drawBench(c,o.x,o.y);
  else if(o.k==='statue')drawStatue(c,o.x,o.y);else if(o.k==='board')drawBoard(c,o.x,o.y);else if(o.k==='fountain')drawFountain(c,o.x,o.y,t);
  else if(o.k==='lily')drawLily(c,o.x,o.y);else if(o.k==='reed')drawReed(c,o.x,o.y);else if(o.k==='cine')drawBuilding(c,o,CINE,false);else if(o.k==='boat')drawBoat(c,o.x,o.y)}
/* 平的東西（地面、花、睡蓮）畫進地面圖；有高度的東西各自一張小圖，和人物一起依前後排序 */
const FLAT={lily:1,reed:1};
/* 圓滑的海岸、池塘和路：把每一種地形的格子模糊以後，用一半的地方當邊界，轉角就會變圓（還是一格一格的像素） */
function blurField(w,h,f,R){const W=w*T,H=h*T,A=new Float32Array(W*H),B=new Float32Array(W*H);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(!f(x,y))continue;for(let j=0;j<T;j++){const o=(y*T+j)*W+x*T;A.fill(1,o,o+T)}}
  R=R||4;const N=R*2+1;for(let k=0;k<2;k++){
    for(let y=0;y<H;y++){const o=y*W;let a=A[o]*R;for(let x=0;x<=R;x++)a+=A[o+x];for(let x=0;x<W;x++){B[o+x]=a/N;a+=A[o+Math.min(W-1,x+R+1)]-A[o+Math.max(0,x-R)]}}
    for(let x=0;x<W;x++){let a=B[x]*R;for(let y=0;y<=R;y++)a+=B[y*W+x];for(let y=0;y<H;y++){A[y*W+x]=a/N;a+=B[Math.min(H-1,y+R+1)*W+x]-B[Math.max(0,y-R)*W+x]}}}
  return A}
const rgb=h=>{const n=parseInt(h.slice(1),16);return [n>>16,(n>>8)&255,n&255]};
/* 慢慢變化的雜訊：讓草地、海面有深有淺 */
function vnoise(x,y,s){const X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y,a=u*u*(3-2*u),b=v*v*(3-2*v);const p=hash(X,Y,s)*(1-a)+hash(X+1,Y,s)*a,q=hash(X,Y+1,s)*(1-a)+hash(X+1,Y+1,s)*a;return p*(1-b)+q*b}
function smoothGround(w,h,get,mk,o){o=o||{};const W=w*T,H=h*T,cv=mk(W,H),c=cv.getContext('2d'),im=c.createImageData(W,H),D=im.data,CL=new Uint8Array(W*H);
  const land=blurField(w,h,(x,y)=>{const g=get(x,y);return g!==G.W&&g!==G.D},o.R||8),green=blurField(w,h,(x,y)=>{const g=get(x,y);return g===G.G||g===G.P||g===G.T},o.R||8),path=blurField(w,h,(x,y)=>get(x,y)===G.P),plaza=blurField(w,h,(x,y)=>get(x,y)===G.T);
  const K={};for(const k of['water','water2','water3','foam','sand','sand2','sand3','grass','grass2','grass3','grassEdge','dirt','dirt2','dirt3','stone','stone2','stone3'])K[k]=rgb(P[k]);
  K.deep=rgb('#4F9FD9');K.shal=rgb('#7CC4EC');K.wet=rgb('#DFC07A');K.g0=rgb('#76C45A');K.g1=rgb('#8AD46D');K.bank=rgb('#B98F58');K.d0=rgb('#D3AE74');K.lip=rgb('#A89C86');K.ma=rgb('#E9C98C');K.mb=rgb('#C98F6A');K.mc=rgb('#8FB7B0');
  const fx=o.cx,fy=o.cy;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,n=(hash(x,y,300)-.5)*.10,l=land[i]+n;let k,cl;
    if(l<.5){cl=G.W;if(l>.34)k=K.foam;else if(l>.10)k=K.shal;else{const v=vnoise(x/46,y/30,301);k=!o.flat&&v<.36+n?K.deep:K.water}}
    else{const g=green[i]+n,p=path[i],z=plaza[i],q=p+z+n*.6;
      if(g<.5){cl=G.S;k=l<.70?K.wet:vnoise(x/20,y/13,302)>.72+n?K.sand3:K.sand}
      else if(q>=.5){if(z>=p){cl=G.T;if(q<.60)k=K.lip;else if(q<.74)k=K.stone3;else{const r=(y/8)|0,bx=((x+(r%2)*8)/16)|0,yy=y%8,xx=(x+(r%2)*8)%16,v=hash(bx,r,303);k=yy===7||xx===15?K.stone2:yy===0||xx===0?K.stone3:v<.16?[211,202,186]:v>.86?[229,223,211]:K.stone;
            /* 噴水池外圍的圓形拼花 */
            if(fx!=null){const dx=x+.5-fx,dy=y+.5-fy,d=Math.sqrt(dx*dx+dy*dy);if(d<62&&d>28){const a=((Math.atan2(dy,dx)+Math.PI)/(Math.PI*2)*24)|0;if(d>58||d<32||d>=44&&d<47)k=K.lip;else if(d>=47)k=a%2?K.ma:K.stone3;else k=a%3===0?K.mb:a%3===1?K.stone3:K.mc}}}}
        else{cl=G.P;k=q<.62?K.dirt2:vnoise(x/17,y/11,304)>.66+n?K.dirt3:vnoise(x/14,y/10,305)<.24+n?K.d0:K.dirt}}
      else{cl=G.G;if(l<.62)k=K.bank;else if(l<.74&&g>.90)k=K.grassEdge;else if(g<.66)k=K.grassEdge;else if(q>.34)k=K.grass2;else{const v=vnoise(x/34,y/24,306);k=v<.33+n?K.g0:v>.70+n?K.g1:K.grass}}}
    CL[i]=cl;const e=i*4;D[e]=k[0];D[e+1]=k[1];D[e+2]=k[2];D[e+3]=255}
  c.putImageData(im,0,0);
  const on=(x,y,g)=>x>0&&y>0&&x<W-1&&y<H-1&&CL[y*W+x]===g&&CL[(y+1)*W+x]===g&&CL[(y-1)*W+x]===g&&CL[y*W+x+1]===g&&CL[y*W+x-1]===g;
  /* 小草、石子、水紋、貝殼 */
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const X=x*T,Y=y*T,h2=(k,m)=>(hash(x,y,k)*m)|0;
    for(let k=0;k<3;k++){const a=X+h2(70+k,13),b=Y+h2(80+k,12);if(on(a,b,G.G)&&on(a+2,b+2,G.G)&&path[(b+1)*W+a]<.02&&plaza[(b+1)*W+a]<.02){px(c,P.grass2,a,b+1,1,2);px(c,P.grass2,a+2,b+1,1,2);px(c,P.grass2,a+1,b+2,1,1);if(hash(x,y,330+k)<.4)px(c,P.grass3,a+1,b,1,2)}}
    if(hash(x,y,340)<.05){const a=X+3+h2(341,8),b=Y+3+h2(342,8);if(on(a,b,G.G)&&on(a+4,b+2,G.G)){px(c,P.rock2,a,b+1,4,2);px(c,P.rock3,a,b,3,1)}}
    for(let k=0;k<3;k++){const a=X+h2(110+k,14),b=Y+h2(120+k,14);if(on(a,b,G.P)&&on(a+2,b,G.P))px(c,hash(x,y,100+k)<.5?P.dirt2:P.dirt3,a,b,2,1)}
    if(hash(x,y,31)<.30){const a=X+h2(32,10),b=Y+h2(33,12)+1;if(land[b*W+Math.min(W-1,a)]<.02&&CL[b*W+a]===G.W){px(c,P.water3,a,b+1,4,1);px(c,P.water3,a+2,b,2,1);px(c,P.water2,a,b+2,3,1)}}
    for(let k=0;k<2;k++){const a=X+h2(50+k,14),b=Y+h2(60+k,14);if(on(a,b,G.S))px(c,hash(x,y,40+k)<.5?P.sand2:P.sand3,a,b,2,1)}
    if(hash(x,y,350)<.045){const a=X+5,b=Y+6;if(on(a,b,G.S)&&on(a+4,b+3,G.S)){if(hash(x,y,351)<.5){px(c,'#F2977A',a+1,b,1,4);px(c,'#F2977A',a-1,b+1,5,1);px(c,'#F2977A',a,b+3,1,1);px(c,'#F2977A',a+2,b+3,1,1)}else{px(c,P.white,a,b,3,2);px(c,'#E9D3C0',a,b+2,3,1)}}}
    if(get(x,y)===G.D&&o.L)drawGround(c,o.L,x,y)}
  return cv}
function renderGround(L,mk){const cv=smoothGround(MW,MH,(x,y)=>L.ground[y*MW+x],mk,{L,cx:32.5*T,cy:22.5*T}),c=cv.getContext('2d');c.imageSmoothingEnabled=false;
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
/* 裝飾目錄（p 是以前的貝殼價，已經不用；幾級解鎖看下面的 UNLOCK） */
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
  if(!H.gc)H.gc=smoothGround(HW,HH,(x,y)=>H.g[y*HW+x],mk,{flat:1});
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
/* 老師 12/22：不用貝殼，改成升等解鎖。等級看「已學會」題數（LV），學會愈多，能擺的東西愈多 */
const UNLOCK={1:['d:flower','d:bush','d:rock','d:fence'],2:['d:tulip','d:mush','f:wood'],3:['d:tree','d:pine','p:chick'],4:['d:bench','d:mailbox','p:cat'],5:['d:fruit','d:pumpkin','f:silver','p:dog'],
  6:['d:lamp','d:flag','p:bunny'],7:['d:tent','f:gold'],8:['d:snowman','p:turtle'],9:['d:fountain'],10:['d:star','f:rainbow']};
const UNLV={};for(const l in UNLOCK)UNLOCK[l].forEach(k=>{UNLV[k]=+l});
const unlockLv=k=>UNLV[k]||1;
const FRAMES={wood:{n:'木頭框',p:10,c:'#B07646'},silver:{n:'銀色框',p:25,c:'#B8C2CC'},gold:{n:'金色框',p:50,c:'#F2C230'},rainbow:{n:'彩虹框',p:80,c:'rainbow'}};
const ROOFS=['#E2574C','#2C79C9','#7656BE','#2A9550','#E67E22','#D81B60'];

window.M2=window.M2||{};
window.M2.T={T,MW,MH,P,G,SUBJ,BW,BH,hash,shade,gray,build,renderBase,drawFountain,waterSpots,drawPet,drawKid,HAIRS,objSprite,renderGround,drawObj,FLAT,PAD:{X:16,T:24},
  HW,HH,homeLayout,homeCellOK,renderHome,drawDeco,DECO,PETS,FRAMES,ROOFS,LV,level,nextLv,UNLOCK,unlockLv};
})();
