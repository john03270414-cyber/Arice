// 各課的電腦玩家：sk 是程度（.1 弱 ～ .95 強）；在頁面裡執行
window.BOTS = {
  mackay(sk, p = 0) {
    const l = KF.S.L[p]; if (l.pull) { if (l.pull.plan == null) l.pull.plan = .5 + (Math.random() * 2 - 1) * (.5 - .4 * sk); const P = l.pull; if (Math.abs(P.u - P.plan) < .04) { P.plan = null; KF.pullTap(l, p); } return; }
    const c = l.seat; if (c && c.st === 'sit' && c.sx === 0 && !l.act) { c.wait = (c.wait || 0) + 1; if (c.wait > (1 - sk) * 40 + 6) { c.wait = 0; const right = Math.random() < .55 + .45 * sk; KF.tool(l, p, (c.ill === 'tooth') === right ? 'pliers' : 'powder'); } }
  },
  boat(sk, p = 0) {
    const l = KF.S.L[p]; l.botT = (l.botT || 0) - 1; const cur = l.load[l.side].length;
    if (cur >= KF.CAP - 1 && l.load[1 - l.side].length < KF.CAP && !l.turn && Math.random() < .04 + sk * .3) KF.turn(l);
    if (l.charge >= KF.CHG && Math.random() < .01 + sk * .1) KF.drum(p);
    if (l.botT > 0) return; l.botT = Math.round(2 + (1 - sk) * 16);
    const a = l.arr.filter(a => !a.fall && l.t >= a.t0 - .3).sort((a, b) => a.t0 + a.T - b.t0 - b.T).slice(0, 8); if (!a.length) return;
    const x = a.reduce((s, q) => s + q.tx, 0) / a.length; l.tx = Math.min(KF.X1, Math.max(KF.X0, x + (Math.random() * 2 - 1) * (1 - sk) * 260));
  },
  canal(sk, p = 0) {
    const l = KF.S.L[p]; l.botT = (l.botT || 0) - 1; if (l.botT > 0) return; l.botT = Math.round(3 + (1 - sk) * 18); l.kb = 0;
    const fs = l.items.filter(o => o.k === 'field' && !o.done && !o.miss && o.y + o.h > l.y + 12 && o.y < l.y + 300).sort((a, b) => a.y - b.y);
    if (!fs.length) return; const ok = fs.filter(f => Math.abs(f.x + f.w / 2 - l.x) - f.w / 2 < (f.y + f.h - l.y) / 112 * 300 * sk + 20); const f = Math.random() < sk ? (ok[0] || fs[0]) : fs[Math.floor(Math.random() * fs.length)];
    l.tx = Math.min(530, Math.max(30, f.x + f.w / 2 + (Math.random() * 2 - 1) * (1 - sk) * 140));
  },
  sun(sk, p = 0) {
    const l = KF.S.L[p]; const ob = l.ob.find(o => !o.res && KF.core(o)[1] > l.d);
    if (ob && l.air === 0 && !l.drink) { const c = (KF.core(ob)[0] + KF.core(ob)[1]) / 2 - l.d; if (ob['plan' + p] == null) ob['plan' + p] = Math.random() < (1 - sk) * .4 ? -9999 : 165 + (Math.random() * 2 - 1) * (240 - 210 * sk); if (c <= ob['plan' + p]) { ob['plan' + p] = -9999; GAME.SCENE.tap(p); } }
  }
};
// 跑 sec 秒：題目出現就依程度作答
window.DRIVE = (lesson, sec, sk) => {
  const G = GAME.G; let w = 0;
  for (let i = 0; i < sec * 30 && G.st === 'play'; i++) {
    const A = GAME.Q.cur;
    if (A) { if (w++ < 8) { GAME.step(1 / 30); continue; } w = 0; if (A.done) GAME.closeQ(); else { A.t0 -= 1000; A.panels.forEach((P, n) => { if (P.pick < 0) GAME.pickQ(A.o.findIndex(o => o.ok === (Math.random() < sk)), n); }); } continue; }
    BOTS[lesson](sk, 0); if (G.mode === 'duel') BOTS[lesson](sk * .7, 1); GAME.step(1 / 30);
  }
  return { st: G.st, sc: GAME.SCENE.score(), ok: G.ok, n: G.n, view: GAME.race.view, rank: GAME.race.rank, of: GAME.race.of };
};
