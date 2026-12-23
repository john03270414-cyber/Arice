function bakeAll(q) {
  const P = 2400;
  S.lay = [
    { f: .05, t: hillTile(P, 560, 300, ridge(P, 3, 210, [60, 30, 90, 20, 40, 15, 25]), '#a9b8e8', '#c9d4f2', '#d8e1fb', 3, q * .5, { snow: 140, shade: 'rgba(120,130,190,.25)' }), by: -250 },
    { f: .16, t: hillTile(P, 520, 260, ridge(P, 9, 170, [40, 70, 50, 30, 25, 18, 10]), '#6fb3a5', '#9fd0b6', '#a7e0cb', 9, q * .6, { trees: 22, treeS: .8, round: .2, treeLw: 0, pine: '#3e8e78', shade: 'rgba(40,110,100,.25)' }), by: -140 },
    { f: .42, t: hillTile(P, 440, 200, ridge(P, 21, 120, [30, 40, 25, 50, 20, 10, 12]), '#7cc95a', '#a6dc7e', '#b8ee8f', 21, q * .8, { trees: 16, treeS: 1.15, round: .7, line: 'rgba(60,120,40,.55)', lw: 3, shade: 'rgba(60,130,40,.22)' }), by: -40 }
  ];
  S.clouds = Array.from({ length: 7 }, (_, i) => ({ x: i * 520 + hash(i) * 200, y: 60 + hash(i + 4) * 170, w: 150 + hash(i + 9) * 140, f: .02 + hash(i + 2) * .03 }));
  S.ground = groundTile(1800, q, 5);
  S.spr.hill = [hillSprite(220, 120, q, 1), hillSprite(250, 105, q, 2), hillSprite(190, 130, q, 3)];
  S.spr.rock = [rockSprite(120, 90, q, 4), rockSprite(100, 76, q, 5)];
  S.title = titleSprite(q);
}
// 用 pattern 畫會重複的長條，接縫才不會有線
function tile(g, t, x, y, s, w) { if (!t.pat || t.pat.g !== g) { t.pat = g.createPattern(t.c, 'repeat-x'); t.pat.g = g; } const k = s / t.q; t.pat.setTransform(new DOMMatrix([k, 0, 0, k, x, y])); g.fillStyle = t.pat; g.fillRect(0, y, w, t.H * s); }
// 天色：早上藍天 → 下午金黃 → 傍晚橘紅
const SKY = [[0, '#6cc4ff', '#c4ecff'], [.55, '#79c8ff', '#ffe9b8'], [.8, '#ff9f6b', '#ffd78f'], [1, '#e8607a', '#ffb36b']];
function skyAt(u) { let i = 0; while (i < SKY.length - 2 && u > SKY[i + 1][0]) i++; const a = SKY[i], b = SKY[i + 1], k = clamp((u - a[0]) / (b[0] - a[0])); const mix = (c1, c2) => { const p = c => [1, 3, 5].map(j => parseInt(c.slice(j, j + 2), 16)); const A = p(c1), B = p(c2); return `rgb(${A.map((v, j) => Math.round(lerp(v, B[j], k))).join(',')})`; }; return [mix(a[1], b[1]), mix(a[2], b[2])]; }
// ———— 畫一個畫面 ————
function drawView(g, p, v) {
  const l = S.L[p] || S.L[0], s = v.s, title = G.st === 'title' || (G.st === 'card' && G.mode !== 'race');
  const day = title ? .1 : OUT ? 1 : clamp(1 - TIME / (DAY[G.mode] || 150)), heat = title ? 0 : clamp(1 - l.D / 3600);
  const [s1, s2] = skyAt(day), sk = g.createLinearGradient(0, 0, 0, v.gy); sk.addColorStop(0, s1); sk.addColorStop(1, s2); g.fillStyle = sk; g.fillRect(0, 0, v.w, v.h);
  const camD = l.d;
  // 雲
    for (const c of S.clouds || []) { const W = 3600 * s, x = ((c.x * s + camD * c.f * s + S.Tt * 6 * s) % W + W) % W - 300 * s; cloud(g, x, c.y * s * (v.h / v.w > 1 ? 1.4 : 1) + 10, c.w * s, c.x); }
  // 太陽：越接近越大；表情跟著變
  let sx, sy, sr, mood = 'tease';
  if (OUT && !OUT.quick) { const u = ss(seg(OUT.t, 0, 3)), u2 = seg(OUT.t, 3, 13); sx = lerp(v.fx - 260 * s, v.w * .16, u); sy = lerp(v.gy - 330 * s, v.gy - 300 * s, u) + u2 * 120 * s; sr = lerp(100, 110, u) * s; mood = OUT.t > 2.6 ? 'sleep' : 'worry'; }
  else if (title) { sx = v.w * (PORT ? .2 : .1); sy = v.h * (PORT ? .37 : .3); sr = (PORT ? 64 : 76) * s; mood = 'tease'; }
  else { const k = clamp(l.D / DMAX); sx = lerp(v.fx - 250 * s, v.w * .1 + 50 * s, Math.pow(k, .7)); sy = lerp(v.gy - 520 * s, v.gy - 470 * s, day) + day * 90 * s; sr = lerp(100, 54, Math.pow(k, .6)) * s * (1 + (l.reach > 0 ? .25 * Math.sin(Math.PI * clamp(1 - l.reach / 1.6)) : 0)); mood = l.reach > 0 ? 'shock' : l.D < 1300 ? 'worry' : 'tease'; }
  const glow = g.createRadialGradient(sx, sy, sr * .8, sx, sy, sr * (3 + heat * 2)); glow.addColorStop(0, `rgba(255,236,150,${.5 + heat * .3})`); glow.addColorStop(1, 'rgba(255,236,150,0)'); g.fillStyle = glow; g.fillRect(sx - sr * 5, sy - sr * 5, sr * 10, sr * 10);
  sunFace(g, sx, sy, sr, mood, S.Tt);
  // 遠山、中山、近山（視差）
  for (const L of S.lay) { const t = L.t, y = v.gy + (L.by - t.base) * s; tile(g, t, v.fx + camD * L.f * s, y, s, v.w); }
  // 傍晚的暖色
  if (day > .6) { g.fillStyle = `rgba(255,120,60,${(day - .6) * .3})`; g.fillRect(0, 0, v.w, v.gy); }
  // 地面
  tile(g, S.ground, v.fx + camD * s, v.gy - 6 * s, s, v.w); g.fillStyle = '#c49a5e'; g.fillRect(0, v.gy + 350 * s, v.w, v.h);
  const W2S = x => v.fx - (x - camD) * s;
  for (const r of l.riv) { const x0 = W2S(r.x + r.w / 2), x1 = W2S(r.x - r.w / 2); if (x1 < -80 || x0 > v.w + 80) continue; river(g, x0, x1, v.gy, s, r, S.Tt); }
  // 障礙
  for (const o of l.ob) { if (o.res === 'skip') continue; const sp = S.spr[o.k][o.v], x = W2S(o.x + sp.w); if (x > v.w + 40 || x + sp.w * s < -40) continue; g.drawImage(sp.c, x - sp.ox * s, v.gy - sp.oy * s, sp.c.width / sp.q * s, sp.c.height / sp.q * s);
    if (!o.res && G.mode !== 'duel' && FIRST && o.x - l.d < 700 && o.x - l.d > 120 && !l.tipJ) { const k = .5 + .5 * Math.sin(S.Tt * 8), cx2 = x + sp.w * s / 2, cy2 = v.gy - sp.h * s - 46 * s; g.fillStyle = '#ffffff'; g.strokeStyle = '#e8452f'; g.lineWidth = 4; g.beginPath(); g.arc(cx2, cy2, (28 + k * 5) * s, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#e8452f'; g.font = `${30 * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('跳', cx2, cy2 + 1); g.beginPath(); g.moveTo(cx2 - 10 * s, cy2 + (32 + k * 5) * s); g.lineTo(cx2 + 10 * s, cy2 + (32 + k * 5) * s); g.lineTo(cx2, cy2 + (46 + k * 5) * s); g.fill(); } }
  // 桃林（結尾）
  if (OUT && !OUT.quick) { const base = v.fx - 560 * s; for (let i = 0; i < OUT.trees; i++) { const k = [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5, -6][i]; peachTree(g, base + k * 62 * s, v.gy + (i % 2 ? 26 * s : 8 * s), s * (i % 2 ? 1 : .88), clamp((OUT.t - 9 - i * .25) / 1.2), i * 17 + 3); } }
  // 影子、夸父
  const fx = title ? v.tfx : v.fx, fy = v.gy - l.y * s;
  g.fillStyle = `rgba(40,70,20,${.25 - l.y / JH * .12})`; g.beginPath(); g.ellipse(fx, v.gy + 4 * s, (72 - l.y * .15) * s, 10 * s, 0, 0, TAU); g.fill();
  const face = l.trip > 0 ? 'ouch' : l.reach > 0 ? 'wow' : l.drink ? 'thirsty' : l.cheerT > 0 && l.cheer === '一口氣喝乾！' ? 'happy' : l.th > .6 ? 'thirsty' : 'run';
  let st = { run: title ? .2 : clamp(l.v, .3, 1.4), air: l.air > 0 ? Math.sin(Math.PI * l.air) : 0, kneel: l.drink ? 1 : 0, reach: l.reach > 0 ? Math.sin(Math.PI * clamp(1 - l.reach / 1.6)) : 0, trip: l.trip > 0 ? Math.sin(Math.PI * l.trip / .85) : 0, face: title ? 'run' : face, sweat: !title && (l.th > .5 || heat > .6) };
  g.save(); g.translate(fx, fy);
  if (OUT && !OUT.quick) { const T = OUT.t; st = { run: 0, kneel: T > 2.6 && T < 5.6 ? 1 : 0, reach: T < 2.6 ? ss(seg(T, .3, 1.4)) : 0, staffA: T > 6.5 ? -1.6 : null, noStaff: T > 7.2, face: T < 2.6 ? 'wow' : T < 5.6 ? 'thirsty' : 'tired', sweat: T < 7 };
    if (T > 7.6) { const u = ss(seg(T, 7.6, 8.4)); g.translate(40 * s * u, 0); g.rotate(-u * 1.45); }
    if (T > 6.9 && T < 9.2) { const u = seg(T, 6.9, 8.9), sx2 = lerp(-60, -560, u) * s, sy2 = (-200 - Math.sin(Math.PI * u) * 260) * s; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); viewTo(g, v); g.translate(fx + sx2, fy + sy2); g.rotate(-u * 9); limbC(g, [[-75 * s, 0], [0, 0], [75 * s, 0]], 13 * s, 11 * s, STAFF, 3.5 * s); g.restore(); }
  }
  kuafu(g, l.ph, st, S.Tt, s, 3 + p); g.restore();
  // 粒子
  for (const q of l.parts) { const x = W2S(q.x), y = v.gy + q.y * s, u = q.t / q.life;
    if (q.k === 'dust') { g.globalAlpha = .7 * (1 - u); g.fillStyle = '#fff6e0'; g.strokeStyle = '#d8c39a'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, q.r * s * (1 + u * .8), 0, TAU); g.fill(); g.stroke(); g.globalAlpha = 1; }
    else if (q.k === 'ink') { g.globalAlpha = 1 - u; star(g, x, y, q.r * s * 2.2, q.t * 6, '#ffe04a'); g.globalAlpha = 1; }
    else { g.globalAlpha = 1 - u; g.fillStyle = '#7fd0ff'; g.strokeStyle = '#2b7fc0'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, q.r * s * 1.2, 0, TAU); g.fill(); g.stroke(); g.globalAlpha = 1; } }
  // 熱氣
  if (heat > .4 && !title) { const k = (heat - .4) / .6 * .22, hg = g.createRadialGradient(sx, sy, 0, sx, sy, Math.max(v.w, v.h) * .9); hg.addColorStop(0, `rgba(255,170,60,${k})`); hg.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = hg; g.fillRect(0, 0, v.w, v.h); }
  // 風沙
  if (l.dust > 0) { const k = Math.min(1, l.dust, (4.5 - l.dust) * 3) * .45; g.fillStyle = `rgba(214,180,120,${k})`; g.fillRect(0, 0, v.w, v.h); g.fillStyle = `rgba(170,130,70,${k * 1.4})`; for (let i = 0; i < 40; i++) { const y = hash(i) * v.h, x = ((hash(i + 9) * v.w - S.Tt * 800 * (1 + hash(i + 3))) % v.w + v.w) % v.w; g.beginPath(); g.ellipse(x, y, 30 + hash(i) * 40, 3, 0, 0, TAU); g.fill(); } }
  // 誇獎字
  if (l.cheerT > 0) { const u = 1 - l.cheerT / 1.1, fs = Math.round(36 * Math.max(.8, s)); g.globalAlpha = Math.min(1, l.cheerT * 3); g.font = `${fs}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const tx = fx - 30 * s, ty = v.gy - (FIG + 70 + u * 40) * s; g.lineWidth = 8; g.strokeStyle = '#fff'; g.strokeText(l.cheer, tx, ty); g.fillStyle = '#e8452f'; g.fillText(l.cheer, tx, ty); g.globalAlpha = 1; }
  // 標題畫面
  if (title && S.title && G.st === 'title') { const k = Math.min(v.w * .9 / 760, v.h * (PORT ? .28 : .3) / 330, 1.2), tw = 760 * k, th = 330 * k, bounce = Math.sin(S.Tt * 8) * 4; g.drawImage(S.title, v.w / 2 - tw / 2, v.h * (PORT ? .07 : .03) + bounce, tw, th); }
  if (G.mode === 'duel' && G.st !== 'title') duelBoard(g, p, v, l);
}
function star(g, x, y, r, rot, col) { g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, rr = i % 2 ? r * .45 : r; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fillStyle = col; g.fill(); g.strokeStyle = OL; g.lineWidth = 2; g.stroke(); g.restore(); }
function river(g, x0, x1, gy, s, r, t) {
  const w = x1 - x0, k = 1 - (r.dry || 0) * .9, d = 52 * s;
  // 河岸往下挖
  const bank = q => { q.moveTo(x0 - 26 * s, gy - 6 * s); q.bezierCurveTo(x0, gy - 4 * s, x0 + 8 * s, gy + d, x0 + w * .22, gy + d); q.lineTo(x1 - w * .22, gy + d); q.bezierCurveTo(x1 - 8 * s, gy + d, x1, gy - 4 * s, x1 + 26 * s, gy - 6 * s); q.lineTo(x1 + 26 * s, gy + d + 30 * s); q.lineTo(x0 - 26 * s, gy + d + 30 * s); q.closePath(); };
  g.fillStyle = '#b98952'; g.beginPath(); bank(g); g.fill();
  // 水
  if (k > .1) { const top = gy + (1 - k) * d * .9 + 6 * s, wg = g.createLinearGradient(0, top, 0, gy + d); wg.addColorStop(0, '#5ec8ff'); wg.addColorStop(1, '#2c86d8');
    g.save(); g.beginPath(); bank(g); g.clip(); g.fillStyle = wg; g.fillRect(x0 - 30 * s, top, w + 60 * s, d + 40 * s);
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3 * s; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { const yy = top + (6 + (i % 3) * 12) * s, xx = x0 + w * (.18 + (i * .29 + t * .05) % .64), l = (18 + (i % 2) * 14) * s; g.beginPath(); g.moveTo(xx, yy); g.quadraticCurveTo(xx + l / 2, yy - 4 * s, xx + l, yy); g.stroke(); }
    for (let i = 0; i < 3; i++) { const ph = (t * 1.3 + i * .37) % 1; g.globalAlpha = Math.sin(Math.PI * ph); star(g, x0 + w * (.25 + i * .25), top + 6 * s, 6 * s, 0, '#ffffff'); g.globalAlpha = 1; }
    g.restore(); }
  else { g.strokeStyle = '#7a5533'; g.lineWidth = 2.5 * s; for (let i = 0; i < 6; i++) { const x = x0 + w * (.2 + i * .12); g.beginPath(); g.moveTo(x, gy + d - 2 * s); g.lineTo(x + 8 * s, gy + d - 12 * s); g.lineTo(x + 3 * s, gy + d - 22 * s); g.stroke(); } }
  // 草邊
  g.strokeStyle = OL; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(x0 - 26 * s, gy - 6 * s); g.bezierCurveTo(x0, gy - 4 * s, x0 + 8 * s, gy + d, x0 + w * .22, gy + d); g.moveTo(x1 - w * .22, gy + d); g.bezierCurveTo(x1 - 8 * s, gy + d, x1, gy - 4 * s, x1 + 26 * s, gy - 6 * s); g.stroke();
  for (const [x, dd] of [[x0 - 24 * s, 1], [x1 + 24 * s, -1]]) for (let i = 0; i < 3; i++) { g.fillStyle = '#4f9e38'; g.beginPath(); g.moveTo(x + dd * i * 7 * s, gy - 4 * s); g.lineTo(x + dd * (i * 7 + 3) * s, gy - (22 + i * 4) * s); g.lineTo(x + dd * (i * 7 + 6) * s, gy - 4 * s); g.fill(); }
}
function duelBoard(g, p, v, l) {
  const m = Math.max(0, Math.ceil(TIME)), s = clamp(v.w / 520, .7, 1.1), y = 12 * s;
  const items = [['離日落', `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`], ['跑了', fmt(dist(l)) + ' 里'], ['口渴', thirstWord(l.th)]];
  g.textAlign = 'center'; g.textBaseline = 'middle'; const bw = 104 * s, gap = 8 * s, x0 = v.w / 2 - (bw * 3 + gap * 2) / 2 + 30 * s;
  items.forEach(([a, b], i) => { const x = x0 + i * (bw + gap); g.fillStyle = 'rgba(31,58,95,.9)'; g.beginPath(); g.roundRect(x, y, bw, 56 * s, 10 * s); g.fill(); g.fillStyle = '#bcd3f0'; g.font = `${13 * s}px ${FONT}`; g.fillText(a, x + bw / 2, y + 15 * s); g.fillStyle = i === 2 && l.th > .6 ? '#ffa07a' : i === 1 ? '#ffd25a' : '#ffffff'; g.font = `${21 * s}px ${FONT}`; g.fillText(b, x + bw / 2, y + 38 * s); });
  g.fillStyle = p ? '#2f7fd0' : '#e8452f'; g.beginPath(); g.roundRect(x0 - 70 * s, y, 60 * s, 56 * s, 10 * s); g.fill(); g.fillStyle = '#fff'; g.font = `${20 * s}px ${FONT}`; g.fillText(p ? '藍隊' : '紅隊', x0 - 40 * s, y + 28 * s);
}
