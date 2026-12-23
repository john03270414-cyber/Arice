// ———— 狀態 ————
const S = { L: [], V: [], Tt: 0 };
let TIME = 150, DUR = 150, CHG = 78, OUT = null, FIRST = true;
const X0 = 190, X1 = 810, ARCH = [250, 345, 440, 535, 630, 725, 820, 915];
const PTR = {}, KEY = {};
function lane(seed) { return { bx: 500, tx: 500, vx: 0, face: 1, turn: 0, side: 0, load: [[], []], out: 0, in: 0, got: 0, done: 0, charge: 0, storm: 0, pause: 0, next: 1.6, vol: [], arr: [], spl: [], bits: [], vi: 0, lx: null, streak: 0, fog: 0, shake: 0, tips: {}, rng: mulberry(seed), t: 0, draw: [0, 0, 0, 0, 0, 0, 0, 0], msg: '', msgT: 0, fullHit: -9, popT: -9 }; }
const SCENE = {
  async boot() { await Promise.race([loadImgs(), new Promise(r => setTimeout(r, 5000))]); },
  layout(w, h, vps) {
    S.V = vps.map(v => { const port = v.h > v.w * 1.1, s = port ? v.w / 1000 : Math.min(v.w / 1000, v.h / 800), r = Math.max(34, Math.min(62, 58 * s)), wy = v.h - Math.max(2 * r + 34, (port ? 190 : 150) * s), top = v.h * (IM.camp && !port ? .36 : .3), D = clamp((wy - top) / s, 260, 1000); return { ...v, s, port, r, wy, D, ox: (v.w - WW * s) / 2 }; });
    const q = clamp(DPR, 1, 2); if (!S.title || S.tq !== q) { S.tq = q; S.title = cartoonTitle(q, '草船借箭', '三國故事', ['#ffe07a', '#ffb03a', '#ffe07a', '#ffb03a'], ['#e8452f', '#c2302a', '#e8452f', '#c2302a'], '#ffe9c0'); }
  },
  reset(mode) {
    DUR = TIME = DAY[mode] || 150; if (TEST && QP.get('dur')) DUR = TIME = +QP.get('dur'); CHG = mode === 'duel' ? 52 : 78; S.Tt = 0; S.L = [lane(11), lane(11)]; OUT = null; S.drumQ = 0;
    for (const k in PTR) delete PTR[k]; for (const k in KEY) delete KEY[k];
  },
  idle(dt) { S.Tt += dt * .7; if (OUT) return outro(dt); if (G.st === 'title' && S.L[0]) { const l = S.L[0]; demo(l, dt); } },
  update(dt) {
    if (OUT) return outro(dt);
    S.Tt += dt; TIME -= dt; const n = G.mode === 'duel' ? 2 : 1;
    for (let p = 0; p < n; p++) runLane(S.L[p], p, dt);
    if (TIME <= 0) { TIME = 0; beginOutro(); }
  },
  render(g) {
    if (!S.V.length) return; const n = G.mode === 'duel' && G.st !== 'title' ? 2 : 1;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#1d2550'; g.fillRect(0, 0, cv.width, cv.height);
    for (let p = 0; p < Math.min(n, S.V.length); p++) { const v = S.V[p]; g.save(); viewTo(g, v); g.beginPath(); g.rect(0, 0, v.w, v.h); g.clip(); drawView(g, p, v); g.restore(); }
    if (n === 2) { g.setTransform(DPR, 0, 0, DPR, 0, 0); g.fillStyle = '#0e1430'; const v = S.V[1]; if (PORT) g.fillRect(0, v.y + v.h - 2, VW, 4); else g.fillRect(v.x - 2, 0, 4, VH); }
  },
  tap(p, x, y, e) { const v = S.V[p], l = S.L[p]; if (!v || !l) return; const b = btnAt(v, x, y); if (b) return b === 'turn' ? turn(l) : drum(p);
    const wx = (x - v.ox) / v.s, off = Math.abs(wx - l.bx) < BL + 40 ? l.bx - wx : 0; if (e && e.pointerId != null) PTR[e.pointerId] = { p, off }; l.tx = clamp(wx + off, X0, X1); },
  key(e) { const k = e.key.toLowerCase(), duel = G.mode === 'duel';
    const mv = duel ? { a: [0, -1], d: [0, 1], arrowleft: [1, -1], arrowright: [1, 1] } : { a: [0, -1], d: [0, 1], arrowleft: [0, -1], arrowright: [0, 1] };
    if (mv[k]) { KEY[k] = mv[k]; return true; } if (e.repeat) return false;
    const act = duel ? { w: [0, 't'], s: [0, 'd'], arrowup: [1, 't'], arrowdown: [1, 'd'] } : { w: [0, 't'], s: [0, 'd'], arrowup: [0, 't'], arrowdown: [0, 't'], ' ': [0, 'd'] };
    const m = act[k]; if (!m) return false; m[1] === 't' ? turn(S.L[m[0]]) : drum(m[0]); return true; },
  hud() { const l = S.L[0], m = Math.ceil(TIME); return { a: ['天亮前', `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`, TIME < 20], b: ['借到', fmt(l.got * PER) + ' 枝', l.got / 1516], c: ['滿載的船', `${l.done} 條`, false] }; },
  score() { return S.L[0].got; },
  result() { const l = S.L[0]; return { sc: l.got, lab: '借到的箭', rows: [['滿載的船', `${l.done} 條`], ['全接住的箭雨', `${l.allIn || 0} 次`]] }; },
  duelRes() { return [S.L[0].got, S.L[1].got]; },
  hit(by) { const l = S.L[0]; l.fog = 5; say('霧', `${esc(by)} 放來一陣大霧！`, 3.2); sfx.gong(.4); },
  stop() { beginOutro(true); },
  icon() { if (S.icon) return S.icon; const [c, g] = canvas(200, 120); g.translate(100, 100); g.scale(.4, .4); straw(g, 0, false); hull(g); return S.icon = c.toDataURL(); },
  iconBig() { const [c, g] = canvas(360, 360); const bg = g.createLinearGradient(0, 0, 0, 360); bg.addColorStop(0, '#26306a'); bg.addColorStop(1, '#3f5aa0'); g.fillStyle = bg; g.fillRect(0, 0, 360, 360); g.fillStyle = '#2f6f9f'; g.fillRect(0, 270, 360, 90); g.save(); g.translate(180, 280); g.scale(.82, .82); straw(g, 0, false); const R = mulberry(3); for (let i = 0; i < 16; i++) stuckArrow(g, -150 + R() * 300, -70 - R() * 70, 1.1 + R() * .9, i % 4 === 0, 1); cabin(g, 0, false); hull(g); g.restore(); return c.toDataURL('image/png'); }
};
cv.addEventListener('pointermove', e => { const h = PTR[e.pointerId]; if (!h || G.st !== 'play' || Q.cur) return; const v = S.V[h.p], l = S.L[h.p]; if (!v || !l) return; const V = VP[h.p], x = V.rot ? V.x + V.w - e.clientX : e.clientX - V.x; l.tx = clamp((x - v.ox) / v.s + h.off, X0, X1); });
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => { delete PTR[e.pointerId]; });
addEventListener('keyup', e => { delete KEY[e.key.toLowerCase()]; });
addEventListener('blur', () => { for (const k in KEY) delete KEY[k]; });
// ———— 曹營放箭 ————
function volleyAt(l, x, d, m, w, T, st) {
  const v = { t0: l.t + d, n: m, land: l.t + d + T, id: l.vi++, hit: 0, out: 0, st }; l.vol.push(v); const R = l.rng;
  for (let i = 0; i < m; i++) { const ai = Math.floor(R() * ARCH.length), aim = x + (R() + R() - 1) * w; l.draw[ai] = l.t + d;
    l.arr.push({ v, t0: v.t0 + R() * .32, T, sx: ARCH[ai] - 4, sy: -1, tx: clamp(aim, 20, 980), ty: -48 - R() * 86, h: .2 + R() * .14, red: i % 4 === 0 }); }
}
function volley(l) {
  const st = l.storm > 0, p = 1 - TIME / DUR, hard = p > .3, R = l.rng;
  const w = 150 * (st ? 1.2 : 1), n = st ? 20 : Math.round(lerp(13, 18, p)), span = X1 - X0;
  const send = (x, d, m) => volleyAt(l, x, d, m, w, 1.5, st);
  const pick = () => { let x, k = 0; do { x = lerp(X0, X1, R()); k++; } while (k < 8 && (Math.abs(x - l.bx) > span * .62 || Math.abs(x - (l.lx ?? -1e9)) < span * .16)); return l.lx = x; };
  if (st) { send(clamp(l.bx + (R() - .5) * span * .34, X0, X1), 0, n); return .44; }
  const kind = hard ? l.vi % 5 : 0;
  if (kind === 3) { const d = R() < .5 ? 1 : -1, x = clamp(l.bx, X0 + span * .2, X1 - span * .2); for (let k = -1; k <= 1; k++) send(clamp(x + d * k * span * .24, X0, X1), (k + 1) * .42, Math.round(n * .62)); return 2.5; }
  send(pick(), 0, n); return lerp(1.75, 1.3, p);
}
const arrowAt = (a, u, D) => { const x = lerp(a.sx, a.tx, u), y0 = -D + 30, y = lerp(y0, a.ty, u) - Math.sin(u * Math.PI) * a.h * D, dx = a.tx - a.sx, dy = a.ty - y0 - Math.cos(u * Math.PI) * Math.PI * a.h * D; return [x, y, Math.atan2(dy, dx)]; };
// ———— 一條船 ————
function runLane(l, p, dt, demoMode) {
  l.t += dt; l.storm = Math.max(0, l.storm - dt); l.pause = Math.max(0, l.pause - dt); l.fog = Math.max(0, l.fog - dt); l.flash = Math.max(0, (l.flash || 0) - dt); l.shake = Math.max(0, l.shake - dt * 2.2); l.msgT = Math.max(0, l.msgT - dt);
  const v = S.V[p] || S.V[0], D = v ? v.D : 400;
  if (l.pause <= 0 && !OUT) { l.next -= dt; if (l.next <= 0 && (demoMode || TIME > 1.6)) { l.next = demoMode ? 2.2 : volley(l); if (demoMode) volleyAt(l, lerp(X0, X1, l.rng()), 0, 10, 140, 1.5, false); sfx.volley(); } }
  // 船跟著手指走，有重量
  let d = 0; for (const k in KEY) if (KEY[k][0] === p) d += KEY[k][1]; if (d) l.tx = clamp(l.tx + d * 1150 * dt, X0, X1);
  const vm = G.mode === 'duel' ? 1150 : 1500, want = clamp((l.tx - l.bx) * 9, -vm, vm); l.vx += (want - l.vx) * Math.min(1, dt * 14); l.bx = clamp(l.bx + l.vx * dt, X0 - 20, X1 + 20);
  const fc = l.side ? -1 : 1; if (l.turn > 0) { l.turn = Math.max(0, l.turn - dt / .62); l.face = l.turn ? -fc * Math.cos(Math.PI * eio(1 - l.turn)) : fc; } else l.face = fc;
  if (l.out > 0) { l.out += dt / .75; if (l.out >= 1) { l.out = 0; l.in = 1; l.load = [[], []]; l.side = 0; l.face = 1; } }
  else if (l.in > 0) l.in = Math.max(0, l.in - dt / .6);
  const cur = l.load[l.side];
  for (const a of l.arr) {
    if (a.end || l.t < a.t0) continue; if (!a.up) { a.up = 1; sfx.twang(); }
    if (a.fall) { a.fx += a.fvx * dt; a.fy += a.fvy * dt; a.fvy += 1400 * dt; if (a.fy >= 0) { a.end = 1; l.spl.push({ x: a.fx, t: 0 }); sfx.splash(); } continue; }
    const u = (l.t - a.t0) / a.T; if (u < 1) continue;
    const [x, y, ang] = arrowAt(a, 1, D), hx = x - l.bx;
    if (Math.abs(hx) < BL - 12 && !l.out && l.in < .35) {
      a.end = 1;
      if (l.turn > 0 || cur.length >= CAP) { sfx.clack(); l.bits.push({ x, y, vx: (Math.random() - .5) * 260, vy: -300 - Math.random() * 160, r: ang, t: 0 }); if (cur.length >= CAP && !l.turn) l.fullHit = l.t; continue; }
      cur.push({ x: hx * l.face, y, a: l.face > 0 ? ang : Math.PI - ang, red: a.red, t: l.t }); a.v.hit++; l.got++; sfx.thunk(); if (!l.storm) l.charge = Math.min(CHG, l.charge + 1);
      if (cur.length === CAP) { if (l.load[1 - l.side].length >= CAP) { l.out = .001; l.done++; sfx.full(); if (!demoMode) { if (G.mode === 'duel') pop('滿載！', p); else { pop('滿載！'); hudPulse(2); } } } else { sfx.creak(); l.fullHit = l.t; } }
    } else { a.fall = 1; a.fx = x; a.fy = y; a.fvx = Math.cos(ang) * 260; a.fvy = Math.sin(ang) * 260 + 200; a.fa = ang; }
  }
  l.arr = l.arr.filter(a => !a.end);
  for (const vv of l.vol) if (!vv.out && l.t > vv.land + .34) { vv.out = 1; if (!vv.st && vv.hit >= vv.n * .8) { l.streak++; l.allIn = (l.allIn || 0) + 1; l.charge = Math.min(CHG, l.charge + 5); if (!demoMode) cheer(l, G.mode === 'duel' ? 1 : l.streak); } else if (!vv.st) l.streak = 0; }
  l.vol = l.vol.filter(vv => !vv.out);
  for (const s of l.spl) s.t += dt; l.spl = l.spl.filter(s => s.t < .5);
  for (const b of l.bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 1200 * dt; b.r += dt * 8; } l.bits = l.bits.filter(b => b.t < .9);
  if (!demoMode) tips(l, p);
}
function demo(l, dt) { const a = l.arr.find(a => !a.fall && l.t < a.t0 + a.T); if (a) l.tx = clamp(a.tx, X0, X1); if (l.load[l.side].length >= CAP - 2 && !l.turn) { l.turn = 1; l.side = 1 - l.side; } if (l.load[0].length >= CAP - 2 && l.load[1].length >= CAP - 2) l.load = [[], []]; runLane(l, 0, Math.min(dt, .05), true); }
function cheer(l, n) { if (l.t - l.popT < 1) return; l.popT = l.t; l.msg = n > 1 ? `全接住！連續${'一二三四五六七八九十'[n - 1] || n}次` : '全接住！'; l.msgT = 1.3; }
function tips(l, p) {
  if (G.mode === 'duel') { if (!l.tips.t && TIME < 11) { l.tips.t = 1; if (!p) say('諸', '天快亮了，最後十秒！', 2.4); } return; }
  const T = l.tips, L = l.load[l.side].length;
  if (!T.a && l.t > .3) { T.a = 1; say('諸', '拖著船左右移動，去接曹軍射來的箭！', 5); }
  else if (!T.b && L >= CAP * .8 && !l.load[1 - l.side].length) { T.b = 1; say('諸', '這一邊快插滿了，按「掉頭」換另一邊！', 5); }
  else if (!T.c && l.charge >= CHG) { T.c = 1; say('諸', '鼓準備好了，擂鼓吶喊，引他們放更多箭！', 5); }
  else if (l.fullHit === l.t && l.t - (T.f || -9) > 6 && T.b) { T.f = l.t; say('諸', '這邊滿了，快掉過頭來！', 2.4); }
  else if (G.mode === 'race' && !T.r && l.t > 9) { T.r = 1; say('諸', '答對題目，大霧會飄去找排在前面的人！', 4); }
  else if (!T.d && TIME < 26) { T.d = 1; say('諸', '天快亮了，霧要散了，把握時間！', 3.4); }
}
// ———— 動作 ————
function turn(l) { if (!l || G.st !== 'play' || Q.cur || OUT || l.turn || l.out || l.in > .3) return; l.turn = 1; l.side = 1 - l.side; sfx.creak(); }
function drum(p) {
  const l = S.L[p]; if (!l || G.st !== 'play' || Q.cur || OUT || l.out) return; if (l.charge < CHG) { SFX.drum(.35); return; }
  l.charge = 0; l.shake = .5; S.drumQ = 1; for (let i = 0; i < 4; i++) setTimeout(() => SFX.drum(.6 + i * .1), i * 110); hideSay();
  const duel = G.mode === 'duel', who = duel ? [0, 1] : [0];
  askFor(who, win => {
    FIRST = false; S.drumQ = 0; if (OUT) return;
    if (duel) { if (win >= 0) { const w = S.L[win]; w.flash = .8; w.storm = 5; w.next = .1; w.shake = 1; pop('箭雨！', win); sfx.gong(.7); } else say('諸', '沒有人答對，繼續！', 2); return; }
    if (win === 0) { l.flash = .8; l.storm = 6.6; l.next = .1; l.shake = 1; pop('箭雨！'); sfx.gong(.7); if (!l.tips.s) { l.tips.s = 1; say('曹', '有埋伏！別出兵，快放箭！', 3); } }
    else { l.pause = 2.6; l.vol = []; l.arr = []; say('曹', '鼓聲怪怪的……先停一停，別放箭！', 2.6); }
  });
}
// ———— 天亮 ————
function beginOutro(quick) {
  if (OUT) return; hideSay(); music(false); if (Q.cur) { Q.cur = null; $('ask').hidden = true; $('ask').innerHTML = ''; document.body.classList.remove('asking'); }
  OUT = { t: 0, quick: quick || G.mode !== 'solo' }; sfx.gong(); setTimeout(() => { if (OUT) { sfx.cheer(); say('眾', '謝謝曹丞相送箭！', 3); } }, OUT.quick ? 300 : 1200);
}
function outro(dt) { OUT.t += dt; S.Tt += dt; S.L.forEach(l => { l.t += dt; l.msgT = Math.max(0, l.msgT - dt); l.bx += dt * 140 * Math.min(1, OUT.t); for (const a of l.arr) a.end = 1; l.arr = []; }); if (OUT.t > (OUT.quick ? 2.6 : 4.2) && !OUT.done) { OUT.done = 1; finished(); } }
cv.addEventListener('pointerdown', () => { if (OUT && !OUT.quick && OUT.t > 1.4 && !OUT.done) { OUT.done = 1; finished(); } });
if (TEST) window.KF = { get S() { return S; }, get TIME() { return TIME; }, get CHG() { return CHG; }, CAP, turn, drum, X0, X1 };
