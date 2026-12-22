// plays whole games with bots of different skill, on fixed time steps
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
for(const [w,h] of [[1180,820],[390,844]]){const p=await b.newPage({viewport:{width:w,height:h}});p.on('pageerror',e=>console.log('ERR',e.message,e.stack.slice(0,300)));
await p.goto('file:///home/claude/g1/dist/index.html?test=1');await p.waitForFunction('window.READY===true',null,{timeout:60000});
for(const sk of [{lag:.9,err:170,ok:.4,turnLag:3,name:'弱'},{lag:.45,err:90,ok:.7,turnLag:1.2,name:'中'},{lag:.2,err:35,ok:.95,turnLag:.4,name:'強'}]){
 const r=await p.evaluate(async sk=>{const g=GAME,G=g.G;const real=window.setTimeout;const T=[];let now=0;window.setTimeout=(f,ms)=>{T.push([now+ms/1000,f]);return T.length};window.clearTimeout=()=>{};
  g.start('solo');let full=0,drums=0,ask=0,wait=0,n=0;const dt=1/60;
  while(G.st==='play'&&n<60*400){now+=dt;n++;for(let i=0;i<T.length;i++)if(T[i][1]&&T[i][0]<=now){const f=T[i][1];T[i][1]=null;f()}
   if(G.ask){if(G.ask.done==null&&G.ask.t>4){const ok=Math.random()<sk.ok;g.answer(G.ask.o.findIndex(o=>o.ok===ok))}}
   else{const v=G.vol.filter(v=>G.t>v.t0+sk.lag&&v.land>G.t).sort((a,b)=>a.land-b.land)[0];if(v&&v.id!==wait){wait=v.id;G.boat.tx=v.x+(Math.random()-.5)*2*sk.err}
    const b=G.boat;if(b.load[b.side].length>=g.CAP){full+=dt;if(full>sk.turnLag){g.turn();full=0}}else full=0;
    if(G.charge>=g.CHARGE&&!b.out){g.drum();drums++}}
   g.update(dt)}
  const out={arrows:G.got*66,boats:G.done,drums,ok:G.ok,n:G.n,real:Math.round(n/60)};window.setTimeout=real;G.st='title';return out},sk);
 console.log(w,sk.name,JSON.stringify(r));}
await p.close();}
await b.close()})();
