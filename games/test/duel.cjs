// node duel.cjs sun —— 雙人對戰：兩個人同時用手指點，兩種方向，玩到結束
const { serve, chrome } = require('./pw.cjs'), fs = require('fs');
(async () => {
  const L = process.argv[2] || 'sun', DIR = { sun: 'sun', mackay: 'mackay', canal: 'canal', vote: 'vote' }[L], out = '/tmp/duel_' + L; fs.mkdirSync(out, { recursive: true });
  const srv = await serve(8123, true), b = await chrome(), errs = [];
  for (const [k, w, h] of [['L', 1180, 820], ['P', 820, 1180], ['pP', 390, 844]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }); await c.addInitScript({ path: __dirname + '/bots.js' }); const p = await c.newPage(); p.on('pageerror', e => errs.push(k + ' ' + e.message));
    await p.goto(`http://localhost:8123/${DIR}/?test=1`); await p.waitForFunction('window.READY===true'); await p.waitForTimeout(1400);
    await p.tap('#m-duel'); await p.waitForTimeout(700); await p.screenshot({ path: `${out}/${k}_1cards.png` });
    const bs = await p.$$('[data-r]'); await bs[0].tap(); await bs[1].tap(); await p.waitForFunction(() => GAME.G.st === 'play', null, { timeout: 9000 });
    // 兩根手指同時點：各點自己那一半
    const cdp = await c.newCDPSession(p), port = h > w; const A = port ? [w * .5, h * .75] : [w * .25, h * .5], B = port ? [w * .5, h * .25] : [w * .75, h * .5];
    const before = await p.evaluate(() => KF.S.L.map(l => l.air));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: A[0], y: A[1], id: 1 }, { x: B[0], y: B[1], id: 2 }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await p.evaluate(() => { GAME.step(1 / 30); }); const after = await p.evaluate(() => KF.S.L.map(l => l.air > 0));
    console.log(k, '兩人同時跳：', JSON.stringify(after));
    await p.evaluate(L => DRIVE(L, 12, .8), L); await p.evaluate(() => GAME.draw()); await p.screenshot({ path: `${out}/${k}_2play.png` });
    await p.evaluate(() => { for (let i = 0; i < 900 && !GAME.Q.cur; i++) { BOTS.sun(.9, 0); BOTS.sun(.9, 1); GAME.step(1 / 30); } GAME.draw(); }); await p.waitForTimeout(600); await p.screenshot({ path: `${out}/${k}_3ask.png` });
    await p.evaluate(L => DRIVE(L, 200, .8), L); await p.evaluate(() => { for (let i = 0; i < 200 && GAME.G.st !== 'end'; i++) GAME.step(1 / 30); }); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/${k}_4end.png` });
    console.log(k, await p.evaluate(() => [GAME.G.st, GAME.SCENE.duelRes().join(':'), document.querySelector('#end .rank') && document.querySelector('#end .rank').textContent].join(' ')));
    await c.close();
  }
  console.log('錯誤', errs); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
