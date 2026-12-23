// node sim.cjs sun —— 不同程度的電腦玩家各玩幾場，看分數分布、有沒有卡住或出錯
const { serve, chrome } = require('./pw.cjs');
const SK = { weak: { err: 220, bias: 60, miss: .35, p: .45 }, mid: { err: 100, bias: 0, miss: .1, p: .7 }, strong: { err: 40, bias: 0, miss: 0, p: .95 } };
(async () => {
  const dir = process.argv[2] || 'sun', runs = +(process.argv[3] || 3), srv = await serve(), b = await chrome();
  for (const [name, sk] of Object.entries(SK)) {
    const res = [];
    for (let r = 0; r < runs; r++) {
      const p = await b.newPage({ viewport: { width: 1024, height: 768 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
      await p.goto(`http://localhost:8123/${dir}/?test`); await p.waitForFunction('window.READY');
      const out = await p.evaluate(sk => { localStorage.clear(); GAME.start('solo'); let wait = 0, steps = 0; const BOT = window.BOT || ((sk) => {
          const l = KF.S.L[0]; const ob = l.ob.find(o => !o.res && KF.core(o)[1] > l.d);
          if (ob && l.air === 0 && !l.drink) { const c = (KF.core(ob)[0] + KF.core(ob)[1]) / 2 - l.d; if (ob.plan == null) ob.plan = Math.random() < sk.miss ? -9999 : 165 + (Math.random() * 2 - 1) * sk.err + sk.bias; if (c <= ob.plan) { ob.plan = -9999; GAME.SCENE.tap(0); } } });
        while (GAME.G.st !== 'end' && steps < 30 * 600) { steps++;
          if (GAME.Q.cur) { const A = GAME.Q.cur; if (wait-- > 0) { GAME.step(1 / 30); continue; } if (A.done) { GAME.closeQ(); wait = 0; } else { A.t0 -= 1000; const k = Math.random() < sk.p ? A.o.findIndex(o => o.ok) : A.o.findIndex(o => !o.ok); GAME.pickQ(k, 0); wait = 25; } continue; }
          BOT(sk); GAME.step(1 / 30); }
        const l = KF.S.L[0]; return { st: GAME.G.st, sc: GAME.SCENE.score(), ok: GAME.G.ok, n: GAME.G.n, sun: l.gotSun, clean: l.clean, hits: l.hits, steps, end: !!document.querySelector('#end:not([hidden])') }; }, sk);
      res.push(out); if (errs.length) console.log('ERRORS', errs); await p.close();
    }
    console.log(name.padEnd(6), res.map(r => `${r.sc}里 答${r.ok}/${r.n} 日${r.sun} 跨${r.clean}/撞${r.hits} ${r.end ? '' : 'NOEND ' + r.st}`).join(' | '));
  }
  await b.close(); srv.close();
})();
