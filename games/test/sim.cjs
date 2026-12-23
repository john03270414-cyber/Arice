// node sim.cjs sun 3 —— 弱、中、強三種電腦玩家各玩幾場，看分數分布、有沒有卡住或出錯
const { serve, chrome } = require('./pw.cjs');
(async () => {
  const L = process.argv[2] || 'sun', runs = +(process.argv[3] || 3), DIR = { sun: 'sun', mackay: 'mackay', canal: 'canal', vote: 'vote', boat: 'boat' }[L], srv = await serve(), b = await chrome();
  for (const [name, sk] of [['weak', .15], ['mid', .55], ['strong', .95]]) {
    const res = [];
    for (let r = 0; r < runs; r++) {
      const c = await b.newContext({ viewport: { width: 1024, height: 768 } }); await c.addInitScript({ path: __dirname + '/bots.js' }); const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
      await p.goto(`http://localhost:8123/${DIR}/?test`); await p.waitForFunction('window.READY');
      const out = await p.evaluate(([L, sk]) => { localStorage.clear(); GAME.start('solo'); DRIVE(L, 400, sk); for (let i = 0; i < 900 && GAME.G.st !== 'end'; i++) GAME.step(1 / 30); const r = GAME.SCENE.result(); return { sc: r.sc, rows: r.rows.map(x => x[0] + x[1]).join(' '), ok: GAME.G.ok, n: GAME.G.n, end: !!document.querySelector('#end:not([hidden])'), st: GAME.G.st }; }, [L, sk]);
      res.push(out); if (errs.length) console.log('ERRORS', errs); await c.close();
    }
    console.log(name.padEnd(6), res.map(r => `${r.sc} 答${r.ok}/${r.n} ${r.rows} ${r.end ? '' : 'NOEND ' + r.st}`).join(' | '));
  }
  await b.close(); srv.close();
})();
