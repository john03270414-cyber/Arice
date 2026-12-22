const {chromium}=require('playwright'),mock=require('./mock.cjs'),http=require('http'),fs=require('fs'),path=require('path');
const root=__dirname+'/site';fs.copyFileSync(__dirname+'/../dist/site.html',root+'/camp/zh1/index.html');
const srv=http.createServer((q,s)=>{let p=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';fs.readFile(p,(e,b)=>{s.writeHead(e?404:200,{'content-type':p.endsWith('.js')?'text/javascript':'text/html'});s.end(b||'')})}).listen(8123);
const NAMES=['王小明','陳怡君','林冠宇','張雅婷','黃志豪','李欣怡','吳承恩','劉子涵','蔡宜蓁','楊博翔','許家豪','鄭雅文'];
(async()=>{const NP=+(process.argv[2]||4);const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});const errs=[];
const mk=async(teacher,vp,qs)=>{const c=await b.newContext({viewport:vp,hasTouch:!teacher});await mock.attach(c,{teacher});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').slice(0,200)));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));await p.goto('http://localhost:8123/camp/zh1/'+qs);await p.waitForFunction('window.READY===true',null,{timeout:90000});await p.waitForTimeout(400);return p};
const T=await mk(true,{width:1366,height:768},'?test=1&r=1');
const shot=(p,n)=>p.screenshot({path:`dist/r_${n}.png`});
console.log('teacher menu:',await T.textContent('#m-race'));await T.click('#m-race');await T.waitForTimeout(300);await shot(T,'t_home');
await T.click('[data-a=new]');await T.waitForTimeout(300);
const S=[];for(let i=0;i<NP;i++){const p=await mk(false,i%2?{width:1180,height:820}:{width:390,height:844},'?test=1&r=1');await p.waitForSelector('#nm');if(i===0)await shot(p,'s_name');await p.fill('#nm',NAMES[i]);await p.click('#nmok');await p.waitForTimeout(250);S.push(p)}
await T.waitForTimeout(500);await T.evaluate(()=>0);await T.waitForTimeout(1200);await shot(T,'t_lobby');await shot(S[0],'s_lobby');
await T.click('[data-a=start]');await S[0].waitForFunction(()=>GAME.G.st==='play',null,{timeout:15000});await Promise.all(S.map(p=>p.waitForFunction(()=>GAME.G.st==='play',null,{timeout:15000})));console.log('all started');
// drive every pupil on fixed steps, interleaved, with different skill
const step=(p,sec,sk)=>p.evaluate(([sec,sk])=>{const g=GAME,G=g.G;for(let i=0;i<sec*30&&G.st==='play';i++){if(G.ask){if(G.ask.done==null&&G.ask.t>2){const w=Math.random()<sk;g.answer(G.ask.o.findIndex(o=>o.ok===w))}}else{const v=G.vol.filter(v=>v.land>G.t).sort((a,b)=>a.land-b.land)[0];if(v&&v.w1===undefined){v.w1=1;G.boat.tx=v.x+(Math.random()-.5)*600*(1-sk)}const B=G.boat;if(B.load[B.side].length>=g.CAP&&Math.random()<.1)g.turn();if(G.charge>=g.CHARGE)g.drum()}g.update(1/30)}return{st:G.st,got:G.got,fog:G.fogT,r:g.race.rank,of:g.race.of}},[sec,sk]);
let sawFog=0,t0=Date.now();for(let k=0;k<60;k++){const R=await Promise.all(S.map((p,i)=>step(p,3,.95-.8*i/NP)));sawFog+=R.filter(r=>r.fog>0).length;const fi=R.findIndex(r=>r.fog>3);if(fi>=0&&!mk.f){mk.f=1;await S[fi].evaluate(()=>GAME.render());await S[fi].waitForTimeout(100);await shot(S[fi],'s_fog')}await T.waitForTimeout(700);if(k===12){await shot(T,'t_live');await S[0].evaluate(()=>GAME.render());await shot(S[0],'s_play');console.log('mid',JSON.stringify(R))}if(R.every(r=>r.st!=='play'))break}
console.log('fog hits seen',sawFog,'sim seconds real',Math.round((Date.now()-t0)/1000));
await S[1].evaluate(()=>{for(let i=0;i<200;i++)GAME.update(1/30);GAME.render()});await S[1].waitForTimeout(500);await shot(S[1],'s_wait');
for(const p of S)await p.evaluate(()=>{for(let i=0;i<200;i++)GAME.update(1/30);GAME.render()});await T.waitForTimeout(5500);await shot(T,'t_end');await S[0].waitForTimeout(300);await shot(S[0],'s_end');
console.log('room',JSON.stringify(mock.store.get('camp_rooms/zh1')).slice(0,400));console.log('stats',JSON.stringify(mock.stats()));
// second race: pupils come back by themselves
await T.click('[data-a=new]');await T.waitForTimeout(1500);console.log('rejoined',await T.textContent('.cnt'));await S[0].waitForTimeout(300);console.log('pupil sees',(await S[0].textContent('#race')).slice(0,40));
await T.click('[data-a=start]');await S[1].waitForFunction(()=>GAME.G.st==='play',null,{timeout:15000});await Promise.all(S.map(p=>step(p,20,.8)));await T.waitForTimeout(4500);await T.click('[data-a=stop]');await S[1].waitForTimeout(800);console.log('stopped early ->',await S[1].evaluate(()=>GAME.G.st));
console.log('errors',errs);await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
