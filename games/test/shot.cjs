// node shot.cjs sun out-dir  —— 各種螢幕截圖：標題、遊戲中、題目、雙人、結尾
const { serve, chrome } = require('./pw.cjs'), fs = require('fs');
(async () => {
  const dir = process.argv[2] || 'sun', out = process.argv[3] || '/tmp/shots'; fs.mkdirSync(out, { recursive: true });
  const srv = await serve(), b = await chrome();
  const sizes = [['ipad-l', 1180, 820], ['ipad-p', 820, 1180], ['phone-p', 390, 844], ['phone-l', 844, 390]];
  for (const [n, w, h] of sizes) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(`http://localhost:8123/${dir}/?test`); await p.waitForFunction('window.READY', null, { timeout: 30000 }); await p.waitForTimeout(1400);
    const st = async k => { await p.evaluate(k => { for (let i = 0; i < k; i++) GAME.step(1 / 30); GAME.draw(); }, k); };
    await st(10); await p.screenshot({ path: `${out}/${n}-0title.png` });
    await p.evaluate(() => GAME.start('solo')); await st(150); await p.waitForTimeout(700); await p.screenshot({ path: `${out}/${n}-1play.png` });
    await p.evaluate(() => { for (let i = 0; i < 400 && !GAME.Q.cur; i++) GAME.step(1 / 30); GAME.draw(); }); await p.waitForTimeout(600); await p.screenshot({ path: `${out}/${n}-2ask.png` });
    await p.evaluate(() => { const b = document.querySelector('#ask button'); b && b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }); await p.waitForTimeout(900);
    await p.evaluate(() => { const A = GAME.Q.cur; if (A) A.t0 -= 2000; const bs = [...document.querySelectorAll('#ask button')]; bs[1] && bs[1].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/${n}-3ans.png` });
    await p.evaluate(() => { GAME.closeQ(); }); await st(60); await p.screenshot({ path: `${out}/${n}-4after.png` });
    console.log(n, errs.length ? errs : 'ok');
    await p.close();
  }
  await b.close(); srv.close();
})();
