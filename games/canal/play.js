// ———— 狀態 ————
const S = { L: [], V: [], Tt: 0 };
const HARD = ['隧道要穿過山嶺', '工地蚊子多，工人生病', '山裡的隧道爆炸了', '關東大地震，經費不夠', '水不夠全部種稻子', '要把水送到每一塊田'];
let TIME = 150, BELL = 9, OUT = null, FIRST = true;
const PTR = {}, KEY = {};
function lane(seed) {
  return { y: 0, x: WW / 2, tx: WW / 2, vx: 0, path: [], items: [], genY: 0, rng: mulberry(seed), irr: 0, crop: [0, 0, 0], bumps: 0, stun: 0, boost: 0, rain: 0, parts: [], msg: '', msgT: 0, shake: 0, smokeT: 0, tips: {}, kb: 0, sp: 0 };
}
// ———— 地圖：一段一段往下長 ————
const CH = 160;
function gen(l) {
  const R = l.rng, y0 = l.genY, far = y0 / 12000, placed = l.items.filter(o => o.y + (o.h || o.r * 2) > y0 - 160);
  const free = (x, y, w, h) => placed.every(o => { const ox = o.k === 'field' ? o.x : o.x - o.r, oy = o.k === 'field' ? o.y : o.y - o.r, ow = o.k === 'field' ? o.w : o.r * 2, oh = o.k === 'field' ? o.h : o.r * 2; return x + w + 26 < ox || ox + ow + 26 < x || y + h + 26 < oy || oy + oh + 26 < y; });
  const add = o => { l.items.push(o); placed.push(o); };
  if (y0 > 420 && R() < Math.min(.72, .3 + far * .5)) {
    for (let k = 0; k < 12; k++) { const vil = R() < .3, r = vil ? 66 : 52 + R() * 28, x = r + 74 + R() * (WW - 2 * r - 148), y = y0 + r + R() * (CH - r); if (free(x - r, y - r, r * 2, r * 2)) { add(vil ? { k: 'vil', x, y, r, seed: R() * 9 } : { k: 'hill', x, y, r, seed: R() * 9, trees: 2 + Math.floor(R() * 3) }); break; } }
  }
  const nf = R() < .6 ? 2 : 1;
  for (let n = 0; n < nf; n++) for (let k = 0; k < 14; k++) {
    const w = 96 + R() * 48 - far * 12, h = 76 + R() * 34, x = 14 + R() * (WW - 28 - w), y = y0 + R() * (CH - 60);
    if (free(x, y, w, h)) { const cracks = []; for (let c = 0; c < 4; c++) { let cx = .15 + R() * .7, cy = .15 + R() * .7; const P = [[cx, cy]]; for (let s = 0; s < 3; s++) { cx += (R() - .5) * .35; cy += (R() - .5) * .35; P.push([clamp(cx, .08, .92), clamp(cy, .08, .92)]); } cracks.push(P); } add({ k: 'field', x, y, w, h, cracks, u: 0, done: 0, miss: 0, farmer: R() < .45, fx: .3 + R() * .4, fy: .3 + R() * .4 }); break; }
  }
  l.genY += CH;
}
const pathX = (l, y) => { const i = y / STEP; if (i <= 0) return l.path.length ? l.path[0] : l.x; const a = Math.floor(i); if (a >= l.path.length - 1) return l.x; return lerp(l.path[a], l.path[a + 1], i - a); };
const SCENE = {
  async boot() { },
  layout(w, h, vps) {
    S.V = vps.map(v => { const port = v.h > v.w * 1.1, s = Math.min(v.w / (WW + 20), v.h / 600) * (port ? 1 : .98), ox = (v.w - WW * s) / 2; return { ...v, s, ox, port, hy: v.h * (port ? .3 : v.h < 560 ? .5 : .32) }; });
    const q = clamp(DPR, 1, 2); if (!S.gt || S.gq !== q) { S.gq = q; S.gt = groundTile(q); }
    if (!S.title || S.tq !== q) { S.tq = q; S.title = cartoonTitle(q, '八田與一', '', ['#ffd04a', '#8fdc5a', '#ffd04a', '#8fdc5a'], ['#e8452f', '#2e9a3e', '#e8452f', '#2e9a3e']); S.title2 = cartoonTitle(q, '與嘉南大圳', '臺灣歷史故事', ['#7fd0ff', '#ffd04a', '#8fdc5a', '#7fd0ff', '#ffd04a'], ['#2f7fd0', '#e8452f', '#2e9a3e', '#2f7fd0', '#e8452f'], '#2b4a2f'); }
    S.pat = null;
  },
  reset(mode) {
    TIME = DAY[mode] || 150; if (TEST && QP.get('dur')) TIME = +QP.get('dur'); S.Tt = 0; S.L = [lane(7), lane(7)]; BELL = mode === 'duel' ? 8 : 9; OUT = null; S.pend = null; S.hard = 0;
    for (const k in PTR) delete PTR[k]; for (const k in KEY) delete KEY[k];
    if (mode === 'title') { const l = S.L[0]; l.demo = 1; }
  },
  idle(dt) { S.Tt += dt * (G.st === 'title' ? 1 : .5); if (OUT) return outro(dt); if (G.st === 'title' && S.L[0]) { const l = S.L[0]; autopilot(l); runLane(l, 0, Math.min(dt, .05)); } },
  update(dt) {
    if (OUT) return outro(dt);
    S.Tt += dt; TIME -= dt; const n = G.mode === 'duel' ? 2 : 1;
    if (S.pend) { S.pend.t -= dt; if (S.pend.t <= 0) { S.pend = null; hard(); } return; }
    BELL -= dt; if (BELL <= 0) { BELL = SPAN + (hash(S.Tt) - .5) * 2; S.pend = { t: 1.4, txt: HARD[S.hard++ % HARD.length] }; sfx.horn(); }
    for (let p = 0; p < n; p++) { steer(S.L[p], p); runLane(S.L[p], p, dt); }
    if (TIME <= 0) { TIME = 0; beginOutro(); }
  },
  render(g) {
    if (!S.V.length) return; const n = G.mode === 'duel' && G.st !== 'title' ? 2 : 1;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#cfe39a'; g.fillRect(0, 0, cv.width, cv.height);
    for (let p = 0; p < Math.min(n, S.V.length); p++) { const v = S.V[p]; g.save(); viewTo(g, v); g.beginPath(); g.rect(0, 0, v.w, v.h); g.clip(); drawView(g, p, v); g.restore(); }
    if (n === 2) { g.setTransform(DPR, 0, 0, DPR, 0, 0); g.fillStyle = '#2b4a2f'; const v = S.V[1]; if (PORT) g.fillRect(0, v.y + v.h - 2, VW, 4); else g.fillRect(v.x - 2, 0, 4, VH); }
  },
  tap(p, x, y, e) { const l = S.L[p]; if (!l) return; if (e && e.pointerId != null) PTR[e.pointerId] = p; aim(l, p, x); l.kb = 0; },
  key(e) { const k = e.key.toLowerCase(), duel = G.mode === 'duel';
    const map = duel ? { a: [0, -1], d: [0, 1], arrowleft: [1, -1], arrowright: [1, 1], j: [1, -1], l: [1, 1] } : { a: [0, -1], d: [0, 1], arrowleft: [0, -1], arrowright: [0, 1] };
    const m = map[k]; if (!m) return false; KEY[k] = m; S.L[m[0]].kb = 1; return true; },
  hud() { const l = S.L[0], m = Math.ceil(TIME); return { a: ['工期', `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`, TIME < 15], b: ['灌溉', l.irr + ' 塊田', l.irr / 110], c: ['水道', `${Math.round(Math.max(0, l.y))} 公里`, false] }; },
  score() { return S.L[0].irr; },
  result() { const l = S.L[0]; return { sc: l.irr, lab: '灌溉的田地', rows: [['水道長度', `${Math.round(l.y)} 公里`], ['水稻・甘蔗・雜糧', `${l.crop[0]}・${l.crop[1]}・${l.crop[2]} 塊`], ['撞到山或村子', `${l.bumps} 次`]] }; },
  duelRes() { return [S.L[0].irr, S.L[1].irr]; },
  hit(by) { const l = S.L[0]; l.rain = 4.5; say('風', `${esc(by)} 那裡吹來一陣颱風！挖得慢了。`, 3.2); sfx.wind(); },
  stop() { beginOutro(true); },
  icon() { if (S.icon) return S.icon; const [c, g] = canvas(120, 120); g.translate(60, 64); g.scale(1, 1); digger(g, 0, 0, 0); return S.icon = c.toDataURL(); },
  iconBig() { const [c, g] = canvas(360, 360); g.fillStyle = '#cfe39a'; g.fillRect(0, 0, 360, 360); g.strokeStyle = OL; g.lineWidth = 64; g.lineCap = 'round'; g.beginPath(); g.moveTo(180, -20); g.quadraticCurveTo(120, 120, 180, 200); g.stroke(); g.strokeStyle = '#4fb6f0'; g.lineWidth = 50; g.stroke(); g.strokeStyle = '#a8e4ff'; g.lineWidth = 10; g.stroke(); g.save(); g.translate(182, 218); g.rotate(-.15); g.scale(2.6, 2.6); digger(g, .2, 0, 0); g.restore(); return c.toDataURL('image/png'); }
};
function aim(l, p, x) { const v = S.V[p]; if (!v) return; l.tx = clamp((x - v.ox) / v.s, 30, WW - 30); }
function lx(e, p) { const v = VP[p]; return v.rot ? v.x + v.w - e.clientX : e.clientX - v.x; }
cv.addEventListener('pointermove', e => { const p = PTR[e.pointerId]; if (p == null || G.st !== 'play' || Q.cur || !S.L[p]) return; aim(S.L[p], p, lx(e, p)); });
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => { delete PTR[e.pointerId]; });
addEventListener('keyup', e => { delete KEY[e.key.toLowerCase()]; });
addEventListener('blur', () => { for (const k in KEY) delete KEY[k]; });
function steer(l, p) { if (!l.kb) return; let d = 0; for (const k in KEY) if (KEY[k][0] === p) d += KEY[k][1]; l.tx = d ? clamp(l.x + d * 160, 30, WW - 30) : l.x + l.vx * .05; }
// 標題畫面自己挖：找下一塊乾田
function autopilot(l) { const f = l.items.find(o => o.k === 'field' && !o.done && !o.miss && o.y + o.h > l.y + 20 && o.y < l.y + 260); if (f) l.tx = clamp(f.x + f.w / 2, 30, WW - 30); }
// ———— 一位玩家的工地 ————
function runLane(l, p, dt) {
  l.rain = Math.max(0, l.rain - dt); l.msgT = Math.max(0, l.msgT - dt); l.boost = Math.max(0, l.boost - dt); l.shake = Math.max(0, l.shake - dt * 3);
  while (l.genY < l.y + 1400) gen(l);
  // 左右
  const want = clamp((l.tx - l.x) * 7, -LAT, LAT); l.vx += (want - l.vx) * Math.min(1, dt * 9); l.x = clamp(l.x + l.vx * dt, 30, WW - 30);
  // 往前挖
  if (l.stun > 0) l.stun = Math.max(0, l.stun - dt);
  const sp = V0 * (l.stun > 0 ? .08 : 1) * (l.rain ? .6 : 1) * (l.boost ? 1.12 : 1) * (G.st === 'title' ? .8 : 1); l.sp = sp;
  const ny = l.y + sp * dt; while (l.path.length * STEP <= ny) l.path.push(l.x); l.y = ny;
  if (sp > 20) sfx.dig();
  // 撞到山或村子：被推到旁邊
  for (const o of l.items) { if (o.k === 'field' || Math.abs(o.y - l.y) > o.r + 30) continue; const R = o.r * (o.k === 'vil' ? .9 : .95) + 30, dy = l.y + 14 - o.y; if (Math.abs(dy) >= R) continue; const half = Math.sqrt(R * R - dy * dy), dx = l.x - o.x; if (Math.abs(dx) >= half) continue;
    let side = dx < 0 ? -1 : 1; if (o.x + side * (half + 1) < 30 || o.x + side * (half + 1) > WW - 30) side = -side; l.x = o.x + side * (half + 1); l.vx = 0; if (l.tx * side < l.x * side) l.tx = l.x;
    if (o.hit !== p + 1 && l.stun <= 0) { o.hit = p + 1; l.stun = .7; l.bumps++; l.shake = 1; sfx.bump(); if (!l.tips.bump && G.mode !== 'duel') { l.tips.bump = 1; flash(l, o.k === 'vil' ? '前面是村子，繞過去！' : '碰到山了，繞過去！'); } for (let i = 0; i < 6; i++) l.parts.push({ k: 'dust', x: l.x + (Math.random() - .5) * 30, y: l.y + 26, vx: (Math.random() - .5) * 90, vy: Math.random() * 40, t: 0, life: .7 }); } }
  // 送水到田
  const reach = l.boost ? REACH2 : REACH;
  for (const f of l.items) { if (f.k !== 'field' || f.done || f.miss) continue;
    if (l.y > f.y + f.h + 10) { f.miss = 1; continue; }
    if (l.y < f.y + 8) continue;
    const gap = Math.max(f.x - l.x, 0, l.x - (f.x + f.w)); if (gap > reach) continue;
    f.done = 1; f.side = l.x < f.x + f.w / 2 ? -1 : 1; f.by = clamp(l.y, f.y + 14, f.y + f.h - 14); f.bx = l.x; f.ex = f.side < 0 ? f.x : f.x + f.w; f.inside = gap === 0 && l.x > f.x && l.x < f.x + f.w;
    if (G.st === 'title') { f.crop = (l.irr++) % 3; continue; }
    f.crop = l.irr % 3; l.irr++; l.crop[f.crop]++; sfx.splash(l.irr);
    l.parts.push({ k: 'txt', x: f.x + f.w / 2, y: f.y + f.h / 2, t: 0, life: 1.1, s: `＋1 ${CROP[f.crop]}` });
    for (let i = 0; i < 7; i++) l.parts.push({ k: 'drop', x: f.bx + (f.ex - f.bx) * Math.random(), y: f.by, vx: (Math.random() - .5) * 80, vy: -60 - Math.random() * 60, g: 240, t: 0, life: .7 });
    if (G.mode !== 'duel') hudPulse(2);
    if (!l.tips.first && G.mode !== 'duel' && FIRST) { l.tips.first = 1; say('八', '水送到田裡了！三年輪作：輪流種水稻、甘蔗和雜糧。', 3); } }
  for (const f of l.items) if (f.done && f.u < 1) f.u = Math.min(1, f.u + dt * 1.1);
  // 舊的東西丟掉
  if (l.items.length > 60) l.items = l.items.filter(o => (o.y + (o.h || o.r) ) > l.y - 1400);
  // 煙、土
  l.smokeT -= dt; if (l.smokeT <= 0 && sp > 20) { l.smokeT = .22; l.parts.push({ k: 'smoke', x: l.x + 11, y: l.y - 6, vx: (Math.random() - .5) * 14, vy: -24, t: 0, life: 1.3 }); if (Math.random() < .7) l.parts.push({ k: 'dirt', x: l.x + (Math.random() < .5 ? -1 : 1) * 18, y: l.y + 40, vx: (Math.random() < .5 ? -1 : 1) * (60 + Math.random() * 60), vy: -20 - Math.random() * 40, g: 160, t: 0, life: .55 }); }
  for (const q of l.parts) { q.t += dt; q.x += (q.vx || 0) * dt; q.y += (q.vy || 0) * dt; q.vy = (q.vy || 0) + (q.g || 0) * dt; }
  l.parts = l.parts.filter(q => q.t < q.life);
  if (!l.tips.start && G.st === 'play' && G.mode !== 'duel' && FIRST) { l.tips.start = 1; say('八', '手指按住左右拉，挖土機就往那裡挖。水道靠近乾田，水就送過去！', 3.6); }
}
function flash(l, s) { l.msg = s; l.msgT = 1.8; }
// ———— 工程難關：答題 ————
function hard() {
  const duel = G.mode === 'duel', who = duel ? [0, 1] : [0];
  askFor(who, win => {
    FIRST = false;
    who.forEach(k => { const l = S.L[k]; if (win !== k) return; l.boost = 6; sfx.boost();
      const ms = l.items.filter(f => f.k === 'field' && f.miss && !f.done && f.y > l.y - 700).map(f => { const by = f.y + f.h / 2, bx = pathX(l, by); return [Math.max(f.x - bx, 0, bx - f.x - f.w), f, by, bx]; }).sort((a, b) => a[0] - b[0]).slice(0, 3);
      for (const [, f, by, bx] of ms) { f.done = 1; f.side = bx < f.x + f.w / 2 ? -1 : 1; f.by = by; f.bx = bx; f.ex = f.side < 0 ? f.x : f.x + f.w; f.inside = false; f.u = 0; f.crop = l.irr % 3; l.irr++; l.crop[f.crop]++; l.parts.push({ k: 'txt', x: f.x + f.w / 2, y: f.y + f.h / 2, t: 0, life: 1.4, s: `＋1 ${CROP[f.crop]}` }); }
      flash(l, ms.length ? `挖好支流，後面 ${ms.length} 塊田也有水了！` : '水量加倍！遠一點的田也送得到'); });
    if (!duel) { if (win === 0) pop('迎刃而解！'); else say('八', '沒關係，看一下正確答案，下次再加油！', 2.4); }
    else if (win >= 0) pop('搶答成功！', win);
  });
}
// ———— 工期結束 ————
function beginOutro(quick) {
  if (OUT) return; hideSay(); music(false); if (Q.cur) { Q.cur = null; $('ask').hidden = true; $('ask').innerHTML = ''; document.body.classList.remove('asking'); }
  OUT = { t: 0, quick: quick || G.mode !== 'solo' }; S.pend = null; sfx.cheer();
  say('八', OUT.quick ? '工期結束！' : '經過千辛萬苦，嘉南平原有水了！喝水要飲水思源。', OUT.quick ? 2 : 3.2);
}
function outro(dt) { OUT.t += dt; S.L.forEach(l => { for (const q of l.parts) q.t += dt; l.parts = l.parts.filter(q => q.t < q.life); for (const f of l.items) if (f.done && f.u < 1) f.u = Math.min(1, f.u + dt); }); if (OUT.t > (OUT.quick ? 2.2 : 3.4) && !OUT.done) { OUT.done = 1; finished(); } }
cv.addEventListener('pointerdown', () => { if (OUT && !OUT.quick && OUT.t > 1 && !OUT.done) { OUT.done = 1; finished(); } });
if (TEST) window.KF = { get S() { return S; }, get TIME() { return TIME; }, pathX, aim };
