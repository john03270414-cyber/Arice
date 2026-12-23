const { serve, chrome } = require('./pw.cjs');
(async () => { const srv = await serve(), b = await chrome(); const p = await b.newPage({ viewport: { width: 1180, height: 820 } }); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://localhost:8123/' + (process.argv[2] || 'sun') + '/?test&dur=4'); await p.waitForFunction('window.READY'); await p.waitForTimeout(1300);
  await p.evaluate(() => { GAME.start('solo'); GAME.G.ok = 7; for (let i = 0; i < 30 * 4.2; i++) GAME.step(1 / 30); });
  let t = 0; for (const T of [1, 4, 7.4, 8.6, 12]) { await p.evaluate(n => { for (let i = 0; i < n; i++) GAME.step(1 / 30); GAME.draw(); }, Math.round((T - t) * 30)); t = T; await p.waitForTimeout(150); await p.screenshot({ path: `/tmp/shots/outro-${T}.png` }); }
  await b.close(); srv.close(); })();
