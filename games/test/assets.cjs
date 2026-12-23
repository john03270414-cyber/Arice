// node assets.cjs sun —— 產生 icon.png（主角大頭）和 og.jpg（標題畫面）
const { serve, chrome, ROOT } = require('./pw.cjs');
(async () => { const dir = process.argv[2] || 'sun', srv = await serve(), b = await chrome();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } }); await p.goto(`http://localhost:8123/${dir}/?test`); await p.waitForFunction('window.READY'); await p.waitForTimeout(1500);
  await p.evaluate(() => { document.getElementById('title').hidden = true; document.getElementById('mute').hidden = true; for (let i = 0; i < 20; i++) GAME.step(1 / 30); GAME.draw(); });
  await p.screenshot({ path: `${ROOT}/${dir}/og.jpg`, type: 'jpeg', quality: 86 });
  const png = await p.evaluate(() => GAME.SCENE.iconBig ? GAME.SCENE.iconBig() : null);
  if (png) require('fs').writeFileSync(`${ROOT}/${dir}/icon.png`, Buffer.from(png.split(',')[1], 'base64'));
  await b.close(); srv.close(); })();
