const { serve, chrome } = require('./pw.cjs');
(async () => { const srv = await serve(), b = await chrome(); const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://localhost:8123/sun/?test'); await p.waitForFunction('window.READY');
  await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 1400; c.height = 900; c.style.cssText = 'position:fixed;left:0;top:0;z-index:99;background:#efe6d2'; document.body.appendChild(c); const g = c.getContext('2d');
    const P = [[0, { run: 1 }], [.125, { run: 1 }], [.25, { run: 1 }], [.375, { run: 1 }], [.5, { run: 1 }], [.625, { run: 1 }], [.75, { run: 1 }], [.875, { run: 1 }], [.2, { run: .25 }], [.2, { run: 1, air: 1 }], [.2, { run: 0, kneel: 1 }], [.2, { run: 0, reach: 1 }], [.3, { run: 1, trip: 1 }], [.2, { run: 0 }]];
    P.forEach(([ph, st], i) => { g.save(); g.translate(110 + (i % 7) * 190, 410 + Math.floor(i / 7) * 440); g.fillStyle = '#0002'; g.fillRect(-90, 0, 180, 2); KF.kuafu(g, ph, st, 1, .95, 3); g.restore(); }); });
  await p.screenshot({ path: '/tmp/shots/pose.png' }); await b.close(); srv.close(); })();
