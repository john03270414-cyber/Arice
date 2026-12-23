/* 立體臺灣（WebGL）：地形是內政部 20 公尺數值地形模型，河川是用同一份地形算出來的水流，海岸線是內政部界線資料。
   GEO.TW(canvas) → {ready, draw(o), proj(lon,lat,h)}；沒有 WebGL 的裝置會改用平面的浮雕圖。 */
(function(){
'use strict';
const G=window.GEO=window.GEO||{};
const D={W:119.2,E:122.2,S:21.7,N:25.5,KX:102.01,KY:110.75,EX:4.2}; /* 高度放大 4.2 倍，不然山看不出來 */
const kmX=lo=>(lo-120.7)*D.KX,kmY=la=>(la-23.6)*D.KY;
const img=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('圖片載入失敗 '+u));i.src=u});
const VS='attribute vec3 p;uniform mat4 M;uniform float R;varying vec2 u;varying float z;void main(){float h=p.z>.5?p.z-(1.-R)*4100.:-60.;z=h;float y=p.z>.5?max(h,0.)*.0042:0.;u=vec2((p.x+153.)/306.03,.5-p.y/420.85);gl_Position=M*vec4(p.x,p.y,y,1.);}';
const FS='precision mediump float;varying vec2 u;varying float z;uniform sampler2D T,A,B;uniform vec3 Ha;uniform vec2 Hb;uniform vec3 C;uniform float K,t,L,Q;'+
'void main(){vec3 c=texture2D(T,u).rgb;vec3 a=texture2D(A,u).rgb,b=texture2D(B,u).rgb;'+
'float w=sin(u.x*430.+t*1.1+sin(u.y*300.+t*.7)*1.4)*sin(u.y*560.-t*.8);float sea=1.-smoothstep(-55.,-20.,z);'+
'vec3 sub=mix(vec3(.17,.50,.62),vec3(.55,.83,.83),smoothstep(-1500.,0.,z));float land=smoothstep(-20.,45.,z);'+
'if(Q<.999&&z>-55.)c=mix(sub,c,land);'+
'if(Q>.998)land=1.-sea;float m=clamp(dot(a,Ha)+dot(b.rg,Hb),0.,1.);float g=dot(c,vec3(.3,.59,.11));'+
'vec3 dim=mix(vec3(g),c,.45)*.66+vec3(.02,.05,.07);c=mix(c,dim,K*(1.-sea*.55));c=mix(c,mix(vec3(g),C,.74)*(.60+g*.62),m*land*L*.92);'+
'c+=sea*smoothstep(.84,1.,w)*.09;float e=min(min(u.x,1.-u.x)*.73,min(u.y,1.-u.y));float al=smoothstep(.0,.13,e);gl_FragColor=vec4(c*al,al);}';
const mul=(a,b)=>{const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o};
function matrix(c,asp){const f=1/Math.tan(15*Math.PI/180),n=8,r=3000,pj=[f/asp,0,0,0,0,f,0,0,0,0,(r+n)/(n-r),-1,0,0,2*r*n/(n-r),0];
  const pi=Math.min(88.5,c.pi)*Math.PI/180,ya=(c.ya||0)*Math.PI/180,tx=kmX(c.lo),ty=kmY(c.la),tz=c.z||0;
  const e=[tx-Math.sin(ya)*Math.cos(pi)*c.d,ty-Math.cos(ya)*Math.cos(pi)*c.d,tz+Math.sin(pi)*c.d];
  let zx=e[0]-tx,zy=e[1]-ty,zz=e[2]-tz,l=Math.hypot(zx,zy,zz);zx/=l;zy/=l;zz/=l;let xx=-zy,xy=zx,xz=0;l=Math.hypot(xx,xy);xx/=l;xy/=l;
  const yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
  const v=[xx,yx,zx,0,xy,yy,zy,0,xz,yz,zz,0,-(xx*e[0]+xy*e[1]+xz*e[2]),-(yx*e[0]+yy*e[1]+yz*e[2]),-(zx*e[0]+zy*e[1]+zz*e[2]),1];return mul(pj,v)}
G.TW=function(cv,base){
  base=base||'geo/data/';const S={ok:false,flat:false,cv,data:null,hz:null,M:null,view:[1600,900,800,450]};let gl=null,L={},cnt=0,ix=0,tex=[];
  const sh=(ty,s)=>{const o=gl.createShader(ty);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
  const mkTex=(im,i,mip)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    const v2=typeof WebGL2RenderingContext!=='undefined'&&gl instanceof WebGL2RenderingContext;if(mip&&v2){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);const x=gl.getExtension('EXT_texture_filter_anisotropic');if(x)gl.texParameterf(gl.TEXTURE_2D,x.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(x.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))}
    else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);tex.push(t)};
  function init(im,hm,ma,mb){const o={alpha:true,antialias:true,premultipliedAlpha:true};gl=S.noGL?null:(cv.getContext('webgl2',o)||cv.getContext('webgl',o));if(!gl)return false;const v2=typeof WebGL2RenderingContext!=='undefined'&&gl instanceof WebGL2RenderingContext;if(!v2&&!gl.getExtension('OES_element_index_uint'))return false;
    if(gl.getParameter(gl.MAX_TEXTURE_SIZE)<2816){const k=document.createElement('canvas');k.width=1024;k.height=1408;k.getContext('2d').drawImage(im,0,0,1024,1408);im=k}
    const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error('link');gl.useProgram(pr);
    for(const k of['M','R','Q','T','A','B','Ha','Hb','C','K','t','L'])L[k]=gl.getUniformLocation(pr,k);
    const w=240,h=330,vs=new Float32Array(w*h*3),id=new Uint32Array((w-1)*(h-1)*6);let n=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;vs[i*3]=-153.015+(x+.5)/w*306.03;vs[i*3+1]=210.425-(y+.5)/h*420.85;vs[i*3+2]=S.hz[i]}
    for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){const i=y*w+x;id[n++]=i;id[n++]=i+w;id[n++]=i+1;id[n++]=i+1;id[n++]=i+w;id[n++]=i+w+1}cnt=n;
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,vs,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,id,gl.STATIC_DRAW);
    const a=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,0,0);
    mkTex(im,0,1);mkTex(ma,1);mkTex(mb,2);gl.uniform1i(L.T,0);gl.uniform1i(L.A,1);gl.uniform1i(L.B,2);gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);return true}
  S.ready=Promise.all([img(base+'tw.webp').catch(()=>img(base+'tw-s.webp')),img(base+'hgt.png'),img(base+'maskA.png'),img(base+'maskB.png'),fetch(base+'tw.json').then(r=>r.json())]).then(([im,hm,ma,mb,js])=>{
    const k=document.createElement('canvas');k.width=240;k.height=330;const x=k.getContext('2d',{willReadFrequently:true});x.drawImage(hm,0,0);const d=x.getImageData(0,0,240,330).data;S.hz=new Float32Array(79200);for(let i=0;i<79200;i++){const v=d[i*4]/255;S.hz[i]=v*v*3952}
    /* 平面版用的圖：四邊慢慢變透明，才不會看到圖的邊 */const soft=()=>{if(S.sf)return;S.sf=1;try{const k=document.createElement('canvas');k.width=1024;k.height=1408;const x=k.getContext('2d');x.drawImage(S.im,0,0,1024,1408);x.globalCompositeOperation='destination-in';for(const[a,b,c2,d]of[[0,0,1024,0],[0,0,0,1408]]){const g=x.createLinearGradient(a,b,c2,d);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.12,'#000');g.addColorStop(.88,'#000');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,1024,1408)}S.im=k}catch(e){}};
    S.data=js;S.im=im;{const md=im2=>{const q=document.createElement('canvas');q.width=192;q.height=264;const w=q.getContext('2d',{willReadFrequently:true});w.drawImage(im2,0,0,192,264);return w.getImageData(0,0,192,264).data};S.mk=[md(ma),md(mb)]}let ok=false;try{ok=init(im,hm,ma,mb)}catch(e){console.warn('3D 關閉',e)}if(!ok){gl=null;S.flat=true;soft()}
    cv.addEventListener('webglcontextlost',e=>{e.preventDefault();S.flat=true;gl=null;soft()},{once:true});S.ok=true;return S});
  S.hAt=(lo,la)=>{if(!S.hz)return 0;const x=Math.max(0,Math.min(239,Math.round((lo-D.W)/(D.E-D.W)*240-.5))),y=Math.max(0,Math.min(329,Math.round((D.N-la)/(D.N-D.S)*330-.5)));return S.hz[y*240+x]};
  /* 經緯度 → 舞台座標（1600×900） */
  S.proj=(lo,la,h)=>{const m=S.M,x=kmX(lo),y=kmY(la),r=S.rise==null?1:S.rise;let hh=h==null?S.hAt(lo,la):h;hh=Math.max(0,hh-(1-r)*4100);const z=hh*.0042,w=m[3]*x+m[7]*y+m[11]*z+m[15],V=S.view;
    return [V[2]+(m[0]*x+m[4]*y+m[8]*z+m[12])/w*V[0]/2,V[3]-(m[1]*x+m[5]*y+m[9]*z+m[13])/w*V[1]/2]};
  /* 舞台座標 → 經緯度＋地形種類（點地圖用） */
  S.pick=(x,y)=>{const m=S.M,V=S.view,nx=(x-V[2])*2/V[0],ny=(V[3]-y)*2/V[1];let z=0,lo=0,la=0;for(let i=0;i<5;i++){const a=m[0]-nx*m[3],b=m[4]-nx*m[7],c=-(m[8]-nx*m[11])*z-(m[12]-nx*m[15]),d=m[1]-ny*m[3],e=m[5]-ny*m[7],f=-(m[9]-ny*m[11])*z-(m[13]-ny*m[15]),D2=a*e-b*d;const X=(c*e-b*f)/D2,Y=(a*f-c*d)/D2;lo=X/D.KX+120.7;la=Y/D.KY+23.6;z=S.hAt(lo,la)*.0042}
    const u=(lo-D.W)/(D.E-D.W),v=(D.N-la)/(D.N-D.S);let cls='sea';if(u>0&&u<1&&v>0&&v<1&&S.mk&&S.hAt(lo,la)>.5){const i=(Math.min(263,v*264|0)*192+Math.min(191,u*192|0))*4,a=S.mk[0],b=S.mk[1];const L=[['tab',b[i]*1.3],['bas',b[i+1]*1.3],['mtn',a[i]],['hil',a[i+1]],['pla',a[i+2]]].sort((p,q)=>q[1]-p[1]);cls=L[0][1]>50?L[0][0]:'hil'}return {lo,la,cls}};
  S.uv=(p)=>[D.W+p[0]*(D.E-D.W),D.N-p[1]*(D.N-D.S)];
  /* o: cam, rise, hl:{mtn,hil,pla,tab,bas}, col:[r,g,b], dim, on */
  S.draw=(o,t,view)=>{S.view=view;S.rise=o.rise==null?1:o.rise;S.M=matrix(o.cam,view[0]/view[1]);if(!S.ok)return;const h=o.hl||{};
    if(gl){gl.viewport(0,0,cv.width,cv.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(L.M,false,S.M);gl.uniform1f(L.R,S.rise);gl.uniform1f(L.Q,S.rise);gl.uniform3f(L.Ha,h.mtn||0,h.hil||0,h.pla||0);gl.uniform2f(L.Hb,h.tab||0,h.bas||0);const c=o.col||[1,.8,.3];gl.uniform3f(L.C,c[0],c[1],c[2]);gl.uniform1f(L.K,o.dim||0);gl.uniform1f(L.L,o.on==null?1:o.on);gl.uniform1f(L.t,t%600);gl.drawElements(gl.TRIANGLES,cnt,gl.UNSIGNED_INT,0)}
    else{/* 平面版：把浮雕圖切成橫條貼到透視後的位置 */let c=S.c2;if(!c){try{c=cv.getContext('2d')}catch(e){}if(!c){/* 這張畫布已經給過 WebGL，要換一張新的才能畫平面圖 */const n=cv.cloneNode(false);cv.replaceWith(n);cv=S.cv=n;if(S.onswap)S.onswap(n);c=n.getContext('2d')}S.c2=c}if(!c)return;const k=cv.width/view[0],ox=view[2]-view[0]/2,oy=view[3]-view[1]/2;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);const N=40,iw=S.im.width,ih=S.im.height,la=i=>D.N-(D.N-D.S)*i/N;
      for(let i=0;i<N;i++){const a=S.proj(D.W,la(i),0),b=S.proj(D.E,la(i),0),e=S.proj(D.W,la(i+1),0);c.drawImage(S.im,0,ih*i/N,iw,ih/N,(a[0]-ox)*k,(a[1]-oy)*k,(b[0]-a[0])*k,(e[1]-a[1])*k+1)}}};
  S.free=()=>{if(gl){const x=gl.getExtension('WEBGL_lose_context');if(x)x.loseContext();gl=null}};
  return S};
})();
