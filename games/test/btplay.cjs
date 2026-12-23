// 第 4 課畫面細節截圖：難關看板、答對後的支流、結尾、結算
const { serve, chrome } = require('./pw.cjs'); const out = '/tmp/btp'; require('fs').mkdirSync(out, { recursive: true });
(async () => { const srv = await serve(), b = await chrome();
  for (const [n, w, h] of [['L', 1180, 820], ['P', 390, 844]]) {
    const c = await b.newContext({ viewport: { width: w, height: h } }); await c.addInitScript({ path: __dirname + '/bots.js' }); const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8123/boat/?test'); await p.waitForFunction('window.READY'); await p.waitForTimeout(1200);
    await p.evaluate(() => { GAME.start('solo'); for (let i = 0; i < 400 && (KF.S.L[0].charge<KF.CHG); i++) { BOTS.boat(.4); GAME.step(1 / 30); } KF.S.L[0].charge = KF.CHG; KF.drum(0); for (let i = 0; i < 8; i++) GAME.step(1 / 30); GAME.draw(); });
    await p.screenshot({ path: `${out}/${n}-sign.png` }); await p.evaluate(() => { for (let i = 0; i < 30; i++) GAME.step(1 / 30); GAME.draw(); }); await p.screenshot({ path: `${out}/${n}-ask.png` });
    await p.evaluate(() => { for (let i = 0; i < 80 && !GAME.Q.cur; i++) GAME.step(1 / 30); const A = GAME.Q.cur; A.t0 -= 2000; GAME.pickQ(A.o.findIndex(o => o.ok), 0); for (let i = 0; i < 60; i++) GAME.step(1 / 30); GAME.closeQ(); for (let i = 0; i < 14; i++) GAME.step(1 / 30); GAME.draw(); });
    await p.waitForTimeout(300); await p.screenshot({ path: `${out}/${n}-bonus.png` });
    await p.evaluate(() => { DRIVE('boat', 200, .6); for (let i = 0; i < 40; i++) GAME.step(1 / 30); GAME.draw(); });
    await p.screenshot({ path: `${out}/${n}-outro.png` }); await p.evaluate(() => { for (let i = 0; i < 45; i++) GAME.step(1 / 30); GAME.draw(); }); await p.screenshot({ path: `${out}/${n}-dawn.png` });
    await p.evaluate(() => { for (let i = 0; i < 200 && GAME.G.st !== 'end'; i++) GAME.step(1 / 30); }); await p.waitForTimeout(1500); await p.screenshot({ path: `${out}/${n}-end.png` });
    console.log(n, errs); await c.close(); }
  await b.close(); srv.close(); })();
