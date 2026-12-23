const { serve, chrome } = require('./pw.cjs');
(async () => { const srv = await serve(), b = await chrome();
  for (const [n, w, h] of [['L', 1180, 820], ['P', 820, 1180], ['pp', 390, 844]]) { const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://localhost:8123/mackay/?test'); await p.waitForFunction('window.READY'); await p.waitForTimeout(1300);
  await p.screenshot({ path: `/tmp/mk/${n}-t.png` });
  await p.evaluate(() => { GAME.start('solo'); for (let i = 0; i < 90; i++) GAME.step(1 / 30); const l = KF.S.L[0]; KF.tool(l, 0, l.seat && l.seat.ill === 'tooth' ? 'pliers' : 'powder'); for (let i = 0; i < 10; i++) GAME.step(1 / 30); GAME.draw(); });
  await p.waitForTimeout(300); await p.screenshot({ path: `/tmp/mk/${n}-pull.png` });
  await p.evaluate(() => { for (let i = 0; i < 200; i++) { const l = KF.S.L[0]; if (l.pull && Math.abs(l.pull.u - .5) < .1) KF.pullTap(l, 0); else if (!l.pull && l.seat && l.seat.st === 'sit' && l.seat.sx === 0 && !l.act) KF.tool(l, 0, l.seat.ill === 'tooth' ? 'pliers' : 'powder'); GAME.step(1 / 30); if (GAME.Q.cur) break; } GAME.draw(); });
  await p.waitForTimeout(300); await p.screenshot({ path: `/tmp/mk/${n}-busy.png` }); await p.close(); }
  await b.close(); srv.close(); })();
