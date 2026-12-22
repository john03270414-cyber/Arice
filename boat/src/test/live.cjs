// real time, real pointer input
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
const c=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1});const p=await c.newPage();const err=[];p.on('pageerror',e=>err.push(e.message));p.on('console',m=>m.type()==='error'&&err.push(m.text()));
await p.goto('file:///home/claude/g1/dist/index.html');await p.waitForFunction('window.READY===true',null,{timeout:60000});await p.waitForTimeout(1500);
await p.tap('#go');await p.waitForTimeout(600);
const st=()=>p.evaluate(()=>{const G=GAME.G;return{st:G.st,x:Math.round(G.boat.x),side:G.boat.side,t:+G.t.toFixed(1),got:G.got,ask:!!G.ask,charge:G.charge,n:G.n,w:document.querySelector('#gl').width}});
console.log('start',JSON.stringify(await st()));
// drag
await p.mouse.move(560,200);await p.mouse.down();for(let i=0;i<8;i++){await p.mouse.move(560-i*22,200);await p.waitForTimeout(40)}await p.waitForTimeout(700);console.log('drag left',JSON.stringify(await st()));await p.mouse.up();
await p.tap('#turn');await p.waitForTimeout(1500);console.log('turned',JSON.stringify(await st()));
await p.tap('#drum');await p.waitForTimeout(200);console.log('drum early',JSON.stringify(await st()));
await p.evaluate(()=>{GAME.G.charge=GAME.CHARGE});await p.tap('#drum');await p.waitForTimeout(1500);console.log('asking',JSON.stringify(await st()));
await p.setViewportSize({width:390,height:844});await p.waitForTimeout(800);await p.screenshot({path:'dist/l_rot.png'});
const k=await p.evaluate(()=>GAME.G.ask.o.findIndex(o=>o.ok));await p.tap(`#ans button[data-k="${k}"]`);await p.waitForTimeout(500);await p.screenshot({path:'dist/l_ok.png'});await p.waitForTimeout(2200);console.log('answered',JSON.stringify(await st()));await p.screenshot({path:'dist/l_rain.png'});
await p.setViewportSize({width:844,height:390});await p.waitForTimeout(500);
await p.evaluate(()=>{GAME.G.charge=GAME.CHARGE;GAME.G.storm=0});await p.tap('#drum');await p.waitForTimeout(1500);const j=await p.evaluate(()=>GAME.G.ask.o.findIndex(o=>!o.ok));await p.tap(`#ans button[data-k="${j}"]`);await p.waitForTimeout(900);await p.screenshot({path:'dist/l_no.png'});await p.waitForTimeout(3600);console.log('wrong',JSON.stringify(await st()));await p.screenshot({path:'dist/l_no2.png'});
await p.evaluate(()=>{GAME.G.time=.2});await p.waitForTimeout(9000);await p.screenshot({path:'dist/l_end.png'});console.log('end',JSON.stringify(await st()));
await p.tap('#again');await p.waitForTimeout(900);console.log('again',JSON.stringify(await st()));
await p.keyboard.down('ArrowRight');await p.waitForTimeout(500);await p.keyboard.up('ArrowRight');console.log('key',JSON.stringify(await st()));await p.tap('#mute');console.log('mute',await p.getAttribute('#mute','aria-label'));
console.log('errors',err);await b.close()})();
