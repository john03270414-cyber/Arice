// node wk.cjs sun —— 用 WebKit（Safari 的核心，WebKitGTK）打開遊戲：開得起來、沒有錯誤、玩一段、出題、結算
const { serve } = require('./pw.cjs'), { spawn } = require('child_process'), fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const dir = process.argv[2] || 'sun', out = '/tmp/wk_' + dir; fs.mkdirSync(out, { recursive: true });
  const srv = await serve(8123, true);
  const X = spawn('Xvfb', [':99', '-screen', '0', '1280x900x24'], { stdio: 'ignore' }); await sleep(800);
  const D = spawn('WebKitWebDriver', ['--port=4455'], { env: { ...process.env, DISPLAY: ':99' }, stdio: 'ignore' }); await sleep(1200);
  const W = async (m, p, b) => { const r = await fetch('http://127.0.0.1:4455' + p, { method: m, headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }); return r.json(); };
  try {
    const s = await W('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation', '--geometry=1180x820'] } } } });
    const id = s.value.sessionId; if (!id) throw new Error(JSON.stringify(s));
    const ex = async (script, args = []) => (await W('POST', `/session/${id}/execute/sync`, { script, args })).value;
    const shot = async n => { const r = await W('GET', `/session/${id}/screenshot`); fs.writeFileSync(`${out}/${n}.png`, Buffer.from(r.value, 'base64')); };
    await W('POST', `/session/${id}/url`, { url: `http://localhost:8123/${dir}/?test=1` });
    for (let i = 0; i < 60 && !(await ex('return !!window.READY')); i++) await sleep(500);
    console.log('READY', await ex('return !!window.READY'), 'UA', (await ex('return navigator.userAgent')).slice(0, 90));
    console.log('load text', await ex('return document.getElementById("load").innerText'), 'font', await ex('return document.fonts.check("40px Kai","夸父")'));
    await ex('window.__errs=[];window.addEventListener("error",e=>window.__errs.push(e.message));window.addEventListener("unhandledrejection",e=>window.__errs.push(String(e.reason)))');
    await sleep(1500); await shot('0title');
    console.log(await ex(`GAME.start('solo'); for (let i=0;i<150;i++) GAME.step(1/30); GAME.draw(); return GAME.G.st`)); await sleep(500); await shot('1play');
    console.log('ask', await ex(`for (let i=0;i<600&&!GAME.Q.cur;i++){BOTS_SUN(); GAME.step(1/30); if (window.KF && KF.CHG && i===60){ KF.S.L[0].charge=KF.CHG; KF.drum(0); }} GAME.draw(); return !!GAME.Q.cur`.replace('BOTS_SUN()', '0'))); await sleep(800); await shot('2ask');
    console.log('pick', await ex(`const A=GAME.Q.cur; A.t0-=1000; GAME.pickQ(A.o.findIndex(o=>o.ok),0); return A.done>0`)); await sleep(400); await shot('3ans');
    console.log('end', await ex(`GAME.closeQ(); let n=0; while(GAME.G.st!=='end'&&n++<30*400){ if(GAME.Q.cur){const A=GAME.Q.cur; if(A.done) GAME.closeQ(); else {A.t0-=1000; GAME.pickQ(0,0);} } GAME.step(1/30);} return GAME.G.st+' '+GAME.SCENE.score()`)); await sleep(800); await shot('4end');
    await ex(`GAME.menu(); GAME.openDuel()`); await sleep(800); await shot('5duel');
    console.log('errors', await ex('return window.__errs'));
    await W('DELETE', `/session/${id}`);
  } catch (e) { console.log('FAIL', e.message); }
  D.kill(); X.kill(); srv.close(); process.exit(0);
})();
