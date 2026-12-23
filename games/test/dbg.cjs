const { serve, chrome } = require('./pw.cjs');
(async () => { const srv = await serve(), b = await chrome(); const p = await b.newPage({ viewport: { width: 1000, height: 700 } });
  p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => console.log('CON', m.type(), m.text()));
  await p.goto('http://localhost:8123/' + (process.argv[2] || 'sun') + '/?test'); await p.waitForTimeout(4000);
  console.log(await p.evaluate(() => [window.READY, document.getElementById('load').innerText, document.fonts.status]));
  await b.close(); srv.close(); })();
