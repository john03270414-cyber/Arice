// ———— 狀態 ————
const S = { L: [], sky: [], lay: null, spr: {}, Tt: 0, stage: 0 };
function lane(seed) { return { d: 0, D: D0, v: 1, th: 0, ph: 0, air: 0, jv: 0, y: 0, trip: 0, dash: 0, perf: 0, ob: [], riv: [], nextOb: 900, rng: mulberry(seed), drink: 0, bonus: 0, gotSun: 0, reach: 0, dust: 0, parts: [], cheer: '', cheerT: 0, jumps: 0, clean: 0, hits: 0, tipJ: 0 }; }
let TIME = 150, riverT = 8, ACT = null, OUT = null, FIRST = true;
const thirstWord = th => th < .25 ? '不渴' : th < .5 ? '有點渴' : th < .75 ? '很渴' : '好渴！';
const SCENE = {
  async boot() { S.title = null; },
  layout(w, h, vps) {
    // 每個畫面：比例 s（每單位幾 CSS 像素）、夸父的位置
    S.V = vps.map(v => { const s = Math.min(v.h / 900, v.w / (v.h > v.w ? 780 : 640)); return { ...v, s, fx: v.w * (v.w < 700 ? .74 : .7), gy: v.h * (v.h > v.w ? .7 : .76), tfx: v.w * (v.h > v.w ? .7 : .56) }; });
    const q = clamp(Math.max(...S.V.map(v => v.s)) * DPR, .5, 1.6), key = q.toFixed(2);
    if (S.q !== key) { S.q = key; bakeAll(q); }
  },
  reset(mode) {
    TIME = DAY[mode] || 150; if (TEST && QP.get('dur')) TIME = +QP.get('dur'); S.Tt = 0; S.L = [lane(7), lane(7)]; riverT = mode === 'duel' ? 5 : 6; ACT = null; OUT = null; S.hitBy = ''; S.end = 0; S.pend = null;
    if (mode === 'title') S.L[0].v = .55;
  },
  idle(dt) { S.Tt += dt * .25; if (G.st === 'title' || G.st === 'card') { const l = S.L[0]; l.d += dt * 120; l.ph = (l.ph + dt * .45) % 1; } if (OUT) outro(dt); },
  update(dt) {
    if (OUT) return outro(dt);
    S.Tt += dt; TIME -= dt; const n = G.mode === 'duel' ? 2 : 1;
    riverT -= dt; if (riverT <= 0) { riverT = SPAN + (hash(S.Tt * 7.7) - .5) * 2.4; for (let p = 0; p < n; p++) spawnRiver(S.L[p]); }
    if (S.pend) { S.pend.t -= dt; if (S.pend.t <= 0) { const w = S.pend.who; S.pend = null; drinkAsk(w); return; } }
    for (let p = 0; p < n; p++) runLane(S.L[p], p, dt);
    if (TIME <= 0) { TIME = 0; beginOutro(); }
  },
  render(g) {
    if (!S.V) return; const n = G.mode === 'duel' && G.st !== 'title' ? 2 : 1;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#c4ecff'; g.fillRect(0, 0, cv.width, cv.height);
    for (let p = 0; p < Math.min(n, S.V.length); p++) { const v = S.V[p]; g.save(); viewTo(g, v); g.beginPath(); g.rect(0, 0, v.w, v.h); g.clip(); drawView(g, p, v); g.restore(); }
    if (n === 2) { g.setTransform(DPR, 0, 0, DPR, 0, 0); g.fillStyle = '#1f3a5f'; const v = S.V[1]; if (PORT) g.fillRect(0, v.y + v.h - 2, VW, 4); else g.fillRect(v.x - 2, 0, 4, VH); }
  },
  tap(p) { jump(S.L[p], p); },
  key(e) { if (e.repeat) return false; if (e.key === ' ' || e.key === 'ArrowUp') { jump(S.L[0], 0); return true; } if (G.mode === 'duel' && (e.key === 'w' || e.key === 'W')) { jump(S.L[1], 1); return true; } return false; },
  hud() { const l = S.L[0], m = Math.ceil(TIME); return { a: ['離日落', `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`, TIME < 15], b: ['跑了', fmt(dist(l)) + ' 里', dist(l) / 1000], c: ['口渴', thirstWord(l.th), l.th > .6] }; },
  score() { return dist(S.L[0]); },
  result() { const l = S.L[0]; return { sc: dist(l), lab: '太陽下山前，你跑了', rows: [['追上太陽', `${l.gotSun} 次`], ['跨過山丘大石', `${l.clean}／${l.jumps + l.hits} 個`]] }; },
  duelRes() { return [dist(S.L[0]), dist(S.L[1])]; },
  hit(by) { const l = S.L[0]; l.dust = 4.5; say('沙', `${esc(by)} 吹來一陣風沙！`, 3.2); sfx.wind(); },
  stop() { beginOutro(true); },
  iconBig() { const [c, g] = canvas(360, 360); const bg = g.createLinearGradient(0, 0, 0, 360); bg.addColorStop(0, '#6cc4ff'); bg.addColorStop(1, '#ffe9b8'); g.fillStyle = bg; g.fillRect(0, 0, 360, 360); sunFace(g, 90, 90, 56, 'tease', 0); g.translate(250, 840); kuafu(g, .2, { run: .6 }, 0, 1.9); return c.toDataURL('image/png'); },
  icon() { if (S.icon) return S.icon; const [c, g] = canvas(150, 130); g.translate(84, 122); kuafu(g, .2, { run: 1 }, 0, .32); return S.icon = c.toDataURL(); }
};
// ———— 一位玩家的一條跑道 ————
function jump(l, p) {
  if (G.st !== 'play' || OUT || l.air > 0 || l.drink > 0 || l.reach > 0) return;
  l.air = 1e-3; l.y = 0; sfx.leap(); l.tipJ = 1; l.v = Math.max(l.v, 1.1);
  const ob = l.ob.find(o => !o.res && core(o)[1] > l.d); if (ob && core(ob)[0] - l.d < 600) ob.tapAt = (core(ob)[0] + core(ob)[1]) / 2 - l.d;
}
// 撞得到的只有山丘中間那一段，跨步的時機才寬鬆
const core = o => { const w = S.spr[o.k][o.v].w, k = o.k === 'hill' ? .27 : .2; return [o.x + w * k, o.x + w * (1 - k)]; };
const dist = l => Math.round(l.d / LI + l.bonus);
function spawnRiver(l) {
  let x = l.d + Math.max(700, V * Math.max(.8, l.v) * 2.4);
  for (let k = 0; k < 8; k++) { const near = l.ob.find(o => o.x + S.spr[o.k][o.v].w > x - 330 && o.x < x + 330); if (!near) break; if (near.x - l.d > 1250) near.res = 'skip'; else x = near.x + S.spr[near.k][near.v].w + 340; }
  l.riv.push({ x, w: 300, done: 0, dry: 0 });
}
const JT = .78, JH = 175;
function runLane(l, p, dt) {
  const duel = G.mode === 'duel';
  // 跳躍
  if (l.air > 0) { l.air += dt / JT; l.y = Math.sin(Math.PI * Math.min(1, l.air)) * JH; if (l.air >= 1) { l.air = 0; l.y = 0; sfx.thud(); puff(l, 6); } }
  // 速度
  l.th = clamp(l.th + dt * (.011 + .022 * clamp(1 - l.D / 4000)));
  l.dash = Math.max(0, l.dash - dt); l.perf = Math.max(0, l.perf - dt); l.trip = Math.max(0, l.trip - dt); l.dust = Math.max(0, l.dust - dt); l.cheerT = Math.max(0, l.cheerT - dt);
  let m = (1 - .42 * l.th) * (l.dash > 0 ? 1.5 : 1) * (l.perf > 0 ? 1.15 : 1) * (l.trip > 0 ? .35 : 1) * (l.dust > 0 ? .72 : 1);
  if (l.air > 0) m = Math.max(m, 1.1);
  if (l.drink) m = 0;
  if (l.reach > 0) { l.reach -= dt; m = .1; if (l.reach <= 0) { l.D = 2300; l.reach = 0; } }
  l.v = l.drink ? lerp(l.v, 0, 1 - Math.exp(-dt * 10)) : lerp(l.v, m, 1 - Math.exp(-dt * (l.air > 0 ? 9 : 4)));
  const dx = V * l.v * dt; l.d += dx; l.ph = (l.ph + dx / 520) % 1;
  if (Math.floor((l.ph + .02) * 2) !== Math.floor((l.ph + .02 - dx / 520) * 2) && l.air === 0) { sfx.step(.6 + l.v * .4); if (l.v > .9) puff(l, 2); }
  // 太陽
  if (l.reach <= 0) { l.D = clamp(l.D + (V * SUNV - V * l.v) * dt, -1, DMAX); if (l.D <= 0) catchSun(l, p); }
  // 障礙
  while (l.nextOb < l.d + 1400) { const big = l.rng() < .62; l.ob.push({ x: l.nextOb, k: big ? 'hill' : 'rock', v: Math.floor(l.rng() * (big ? 3 : 2)), res: 0 }); l.nextOb += 620 + l.rng() * 650 + (l.rng() < .25 ? 500 : 0); }
  for (const o of l.ob) {
    if (o.res) continue; const [a, b] = core(o), sp = S.spr[o.k][o.v];
    if (l.riv.some(r => !r.done && Math.abs(r.x - (a + b) / 2) < 360) && a - l.d > 900) { o.res = 'skip'; continue; }   // 河邊不放障礙
    if (l.air === 0 && a - l.d < 26 && b - l.d > -26) { o.res = 'hit'; l.hits++; l.trip = .85; sfx.trip(); splat(l, (a + b) / 2, -sp.h * .5, 14); if (G.mode !== 'duel' && !l.tipJ && FIRST) say('夸', '看到山丘，點一下畫面，一步跨過去！', 3.4); }
    else if (b - l.d < -26) { o.res = 'ok'; l.clean++; l.jumps++; if (o.tapAt != null && Math.abs(o.tapAt - 165) < 95) { l.perf = 1; cheer(l, '一步跨過！'); } }
  }
  l.ob = l.ob.filter(o => o.x - l.d > -900);
  // 河：到了就趴下喝水，出題
  for (const r of l.riv) {
    if (r.done) { if (r.done === 1 && r.x - l.d < -r.w * .6) r.done = 2; continue; }
    if (r.x - l.d < 30 && l.air === 0) { r.done = 1; arrive(r, p); break; }
  }
  l.riv = l.riv.filter(r => r.x - l.d > -1600);
  // 粒子
  for (const q of l.parts) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.g || 0) * dt; }
  l.parts = l.parts.filter(q => q.t < q.life);
}
function cheer(l, s) { l.cheer = s; l.cheerT = 1.1; }
function puff(l, n) { for (let i = 0; i < n; i++) l.parts.push({ k: 'dust', x: l.d + (Math.random() - .5) * 40, y: -4, vx: 60 + Math.random() * 80, vy: -20 - Math.random() * 40, t: 0, life: .8 + Math.random() * .5, r: 10 + Math.random() * 14 }); }
function splat(l, x, y, n) { for (let i = 0; i < n; i++) { const a = -Math.random() * Math.PI, v = 120 + Math.random() * 240; l.parts.push({ k: 'ink', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 600, t: 0, life: .7 + Math.random() * .4, r: 3 + Math.random() * 6 }); } }
function spray(l, x, n) { for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 1.6, v = 150 + Math.random() * 260; l.parts.push({ k: 'water', x: x + (Math.random() - .5) * 80, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 700, t: 0, life: .9, r: 3 + Math.random() * 4 }); } }
function catchSun(l, p) {
  l.gotSun++; l.reach = 1.6; l.D = 0; sfx.flare(); l.bonus += 60; pop('追上太陽了！', G.mode === 'duel' ? p : -1);
  if (G.mode !== 'duel') { say('夸', l.gotSun === 1 ? '追上了！可是太陽好熱……它又往西邊跑了！' : '又追上了！再加把勁！', 3); hudPulse(2); }
}
function arrive(r, p) {
  const duel = G.mode === 'duel'; spray(S.L[p], r.x, 16); sfx.splash();
  const who = duel ? [0, 1] : [0];
  who.forEach(k => { const l = S.L[k]; l.drink = 1; l.riv.forEach(x => { if (!x.done) x.done = 1; }); });
  if (FIRST && !duel) { say('夸', '好渴！到河邊了，答對題目就能喝飽水！', 2.6); }
  S.pend = { who, t: duel ? .35 : .9 };
}
function drinkAsk(who) {
  const duel = G.mode === 'duel';
    askFor(who, win => {
      FIRST = false; who.forEach(k => { const l = S.L[k]; l.drink = 0; const ok = win === k; l.riv.forEach(x => { if (x.done === 1 && Math.abs(x.x - l.d) < 600) x.dry = ok ? 1 : .5; });
        if (ok) { l.th = 0; l.dash = 3.5; sfx.gulp(); cheer(l, '一口氣喝乾！'); spray(l, l.d, 10); } else if (!duel || win < 0) { l.th *= .55; } });
      if (!duel) { if (win === 0) { pop('喝飽了！'); say('夸', '喝飽了，力氣都回來了！', 2.2); } else say('夸', '只喝到一點點……下一條河再試試！', 2.6); }
      else if (win >= 0) pop('喝飽了！', win);
    });
}
// ———— 結尾：太陽落進禺谷 → 喝乾黃河、渭水 → 倒下 → 手杖長成桃林 ————
function beginOutro(quick) {
  if (OUT) return; hideSay(); music(false); if (Q.cur) { Q.cur = null; $('ask').hidden = true; $('ask').innerHTML = ''; document.body.classList.remove('asking'); }
  S.L.forEach(l => { l.drink = 0; l.air = 0; l.y = 0; });
  OUT = { t: 0, quick: quick || G.mode === 'race', trees: clamp(G.mode === 'duel' ? 0 : G.ok, 1, 12) }; SFX.gong(.8);
  if (G.mode === 'duel') OUT.quick = 1;
  if (!OUT.quick) { setTimeout(() => say('夸', '太陽落到禺谷了……好熱、好渴！', 2.6), 400); } else say('日', '太陽下山了！', 2);
}
function outro(dt) {
  OUT.t += dt; const T = OUT.t;
  if (OUT.quick) { if (T > 2.4 && !OUT.done) { OUT.done = 1; finished(); } return; }
  if (T > 3 && !OUT.s1) { OUT.s1 = 1; say('夸', '黃河、渭水都喝乾了，還是好渴……', 2.8); sfx.gulp(); }
  if (T > 6 && !OUT.s2) { OUT.s2 = 1; say('夸', '大澤還在千里之外……把手杖往前一拋！', 2.8); sfx.leap(); }
  if (T > 8.2 && !OUT.s3) { OUT.s3 = 1; sfx.thud(); }
  if (T > 9) { const k = Math.floor((T - 9) / .25); if (k < OUT.trees && k >= (OUT.g || 0)) { OUT.g = k + 1; sfx.grow(k); } }
  if (T > 9.2 && !OUT.s4) { OUT.s4 = 1; say('眾', `手杖長成了鄧林，結了 ${OUT.trees} 棵桃樹的大桃子！`, 3.4); }
  if (T > 13.2 && !OUT.done) { OUT.done = 1; finished(); }
}
cv.addEventListener('pointerdown', () => { if (OUT && !OUT.quick && OUT.t > 1.2 && !OUT.done) { OUT.done = 1; finished(); } });
