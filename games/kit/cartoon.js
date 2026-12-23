// ———— 卡通共用畫具（第 2～5 課）：粗外框、圓滑手腳、雲、會重複的山 ————
const OL = '#3b2416';
const P2 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
function outlined(g, path, fill, lw = 5, ol = OL) { g.beginPath(); path(g); g.lineJoin = g.lineCap = 'round'; if (lw) { g.lineWidth = lw * 2; g.strokeStyle = ol; g.stroke(); } g.fillStyle = fill; g.fill(); }
// 一條手腳（有粗細、兩頭圓），先描邊再上色
function tubePath(P, W) {
  const n = P.length, L = [], R = [], N = [];
  for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d; N.push([nx, ny]); L.push([P[i][0] + nx * W[i] / 2, P[i][1] + ny * W[i] / 2]); R.push([P[i][0] - nx * W[i] / 2, P[i][1] - ny * W[i] / 2]); }
  return g => { g.moveTo(L[0][0], L[0][1]); for (let i = 1; i < n; i++) g.lineTo(L[i][0], L[i][1]); const ae = Math.atan2(N[n - 1][1], N[n - 1][0]); g.arc(P[n - 1][0], P[n - 1][1], W[n - 1] / 2, ae, ae - Math.PI, true); for (let i = n - 1; i >= 0; i--) g.lineTo(R[i][0], R[i][1]); const as = Math.atan2(N[0][1], N[0][0]); g.arc(P[0][0], P[0][1], W[0] / 2, as + Math.PI, as, true); g.closePath(); };
}
// 折線變平滑（一段拆成幾個點），給 tubePath 用
function smooth(P, k = 4) { const out = []; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], c0 = i ? P2(P[i - 1], a, .5) : a, c1 = P2(a, b, .5); for (let j = 0; j < k; j++) { const u = j / k; out.push(i ? [lerp(lerp(c0[0], a[0], u), lerp(a[0], c1[0], u), u), lerp(lerp(c0[1], a[1], u), lerp(a[1], c1[1], u), u)] : P2(a, c1, u)); } } out.push(P[P.length - 1]); return out; }
function limbC(g, pts, w0, w1, fill, lw = 5, shade = null) { const P = smooth(pts, 5), W = P.map((_, i) => lerp(w0, w1, i / (P.length - 1)) * (1 + .12 * Math.sin(Math.PI * i / (P.length - 1)))); outlined(g, tubePath(P, W), fill, lw); if (shade) { g.save(); g.beginPath(); tubePath(P, W)(g); g.clip(); g.translate(W[0] * .3, W[0] * .12); g.globalAlpha = .9; g.beginPath(); tubePath(P.map(([x, y]) => [x + W[0] * .35, y]), W)(g); g.fillStyle = shade; g.fill(); g.globalAlpha = 1; g.restore(); } }
function blob(g, x, y, rx, ry, k, seed, fill, lw = 4, ol = OL, rot = 0) { outlined(g, q => { for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, r = 1 + .14 * Math.sin(a * k + seed) + .06 * Math.sin(a * (k + 3) + seed * 2); const px = x + Math.cos(a + rot) * rx * r, py = y + Math.sin(a + rot) * ry * r; i ? q.lineTo(px, py) : q.moveTo(px, py); } q.closePath(); }, fill, lw, ol); }
function cloud(g, x, y, w, seed) { const R = mulberry(seed), n = 4 + Math.floor(R() * 2), B = []; for (let i = 0; i < n; i++) { const u = i / (n - 1); B.push([x + (u - .5) * w * .72, y - Math.sin(Math.PI * u) * w * .13 - R() * w * .05, w * (.15 + Math.sin(Math.PI * u) * .1 + R() * .04)]); }
  const path = (dy, k) => { g.beginPath(); B.forEach(([bx, by, r]) => { g.moveTo(bx + r * k, by + dy); g.arc(bx, by + dy, r * k, 0, TAU); }); g.moveTo(x + w * .46, y + w * .06 + dy); g.ellipse(x, y + w * .06 + dy, w * .46, w * .09, 0, 0, TAU); };
  g.fillStyle = 'rgba(70,120,190,.18)'; path(w * .05, 1); g.fill(); g.fillStyle = '#ffffff'; path(0, 1); g.fill(); g.fillStyle = 'rgba(205,225,250,.8)'; g.save(); g.beginPath(); g.rect(x - w, y + w * .05, w * 2, w); g.clip(); path(0, 1); g.fill(); g.restore(); }
// ———— 山、地面（可以無縫接的長條） ————
// 週期 P 的稜線：幾個整數倍頻率的正弦加起來，頭尾自然接得起來
function ridge(P, seed, amp, peaks) { const R = mulberry(seed), H = []; for (let k = 0; k < 7; k++) H.push([peaks[k] || 0, R() * TAU]); const raw = x => { let y = 0; H.forEach(([a, ph], k) => { y += a * Math.sin(TAU * (k + 1) * x / P + ph); }); return y; };
  let lo = 1e9, hi = -1e9; for (let x = 0; x < P; x += 4) { const y = raw(x); lo = Math.min(lo, y); hi = Math.max(hi, y); } return x => lerp(-amp, amp * .3, (raw(x) - lo) / (hi - lo)); }
// 每一份都畫三次（-P、0、+P），切邊的東西才接得起來
const wrapDraw = (g, P, f) => { for (const o of [-P, 0, P]) { g.save(); g.translate(o, 0); f(); g.restore(); } };
function hillTile(P, H, base, f, c1, c2, rim, seed, q, opts = {}) {
  const [c, g] = canvas(P * q, H * q); g.scale(q, q); const R = mulberry(seed), top = x => base + f(x);
  const gr = g.createLinearGradient(0, base - 220, 0, H); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
  const shape = q => { q.moveTo(-20, H); for (let x = -20; x <= P + 20; x += 6) q.lineTo(x, top(x)); q.lineTo(P + 20, H); q.closePath(); };
  g.fillStyle = gr; g.beginPath(); shape(g); g.fill();
  // 山坡上的光：沿稜線的一條亮邊，背光那面加深
  g.save(); g.beginPath(); shape(g); g.clip();
  g.strokeStyle = rim; g.lineWidth = opts.rimW || 7; g.beginPath(); for (let x = -20; x <= P + 20; x += 6) { const y = top(x) + (opts.rimW || 7) * .6; x === -20 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
  if (opts.shade) { g.fillStyle = opts.shade; g.fill(); g.translate(-34, -10); g.fillStyle = gr; g.beginPath(); shape(g); g.fill(); g.translate(34, 10); g.strokeStyle = rim; g.lineWidth = opts.rimW || 7; g.beginPath(); for (let x = -20; x <= P + 20; x += 6) { const y = top(x) + (opts.rimW || 7) * .6; x === -20 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
  g.restore();
  if (opts.line) { g.strokeStyle = opts.line; g.lineWidth = opts.lw || 3; g.beginPath(); for (let x = -20; x <= P + 20; x += 6) { x === -20 ? g.moveTo(x, top(x)) : g.lineTo(x, top(x)); } g.stroke(); }
  if (opts.trees) { const n = opts.trees; for (let i = 0; i < n; i++) { const x = R() * P, y = top(x) + 6 + R() * 26, s = (opts.treeS || 1) * (.7 + R() * .5), round = R() < (opts.round || .5); wrapDraw(g, P, () => round ? roundTree(g, x, y, s, opts) : pineTree(g, x, y, s, opts)); } }
  if (opts.snow) { g.save(); g.beginPath(); shape(g); g.clip(); g.fillStyle = '#f7f9ff'; g.beginPath(); g.moveTo(-20, -10); for (let x = -20; x <= P + 20; x += 8) g.lineTo(x, base - opts.snow + 10 * Math.sin(x * .09) + 6 * Math.sin(x * .23)); g.lineTo(P + 20, -10); g.closePath(); g.fill(); g.restore(); }
  return { c, P, H, q, base };
}
function roundTree(g, x, y, s, o) { g.fillStyle = o.trunk || '#7a5233'; g.fillRect(x - 3 * s, y - 16 * s, 6 * s, 18 * s); blob(g, x, y - 30 * s, 18 * s, 17 * s, 5, x, o.leaf || '#5fae4e', o.treeLw == null ? 2.5 : o.treeLw, o.tol || '#2f5d2a'); g.fillStyle = o.leaf2 || '#86c96a'; g.beginPath(); g.ellipse(x - 6 * s, y - 37 * s, 7 * s, 5 * s, -.4, 0, TAU); g.fill(); }
function pineTree(g, x, y, s, o) { g.fillStyle = o.trunk || '#7a5233'; g.fillRect(x - 2.5 * s, y - 12 * s, 5 * s, 14 * s); outlined(g, q => { q.moveTo(x, y - 56 * s); q.lineTo(x + 15 * s, y - 26 * s); q.lineTo(x + 9 * s, y - 26 * s); q.lineTo(x + 19 * s, y - 8 * s); q.lineTo(x - 19 * s, y - 8 * s); q.lineTo(x - 9 * s, y - 26 * s); q.lineTo(x - 15 * s, y - 26 * s); q.closePath(); }, o.pine || '#3f8f5a', o.treeLw == null ? 2.5 : o.treeLw, o.tol || '#24502f'); }
function limb(o, a, l) { return [o[0] - Math.sin(a) * l, o[1] + Math.cos(a) * l]; }
// 用 pattern 畫會重複的長條，接縫才不會有線
function tile(g, t, x, y, s, w) { if (!t.pat || t.pat.g !== g) { t.pat = g.createPattern(t.c, 'repeat-x'); t.pat.g = g; } const k = s / t.q; t.pat.setTransform(new DOMMatrix([k, 0, 0, k, x, y])); g.fillStyle = t.pat; g.fillRect(0, y, w, t.H * s); }
function star(g, x, y, r, rot, col) { g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, rr = i % 2 ? r * .45 : r; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fillStyle = col; g.fill(); g.strokeStyle = OL; g.lineWidth = 2; g.stroke(); g.restore(); }
// 卡通標題字：每個字白邊＋深色外框＋漸層，微微歪斜
function cartoonTitle(q, chars, sub, top, bot, subCol = '#2b4a6f') {
  const n = chars.length, W = 70 + n * 175, H = 330, [c, g] = canvas(W * q, H * q); g.scale(q, q); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  [...chars].forEach((ch, i) => { const x = 122 + i * 175, y = 140 + Math.sin(i * 1.3) * 12, rot = (i % 2 ? .06 : -.05); g.save(); g.translate(x, y); g.rotate(rot); g.font = `168px ${FONT}`;
    g.lineWidth = 30; g.strokeStyle = '#ffffff'; g.strokeText(ch, 0, 0); g.lineWidth = 14; g.strokeStyle = OL; g.strokeText(ch, 0, 0);
    const gr = g.createLinearGradient(0, -80, 0, 80); gr.addColorStop(0, top[i % top.length]); gr.addColorStop(1, bot[i % bot.length]); g.fillStyle = gr; g.fillText(ch, 0, 0); g.restore(); });
  if (sub) { g.font = `44px ${FONT}`; g.lineWidth = 10; g.strokeStyle = '#ffffff'; g.strokeText(sub, W / 2, 284); g.fillStyle = subCol; g.fillText(sub, W / 2, 284); }
  return { c, W, H };
}
// 雙人對戰每一邊上方的小看板
function duelBoard3(g, p, v, items, warn) {
  const s = clamp(v.w / 520, .7, 1.1), y = 12 * s; g.textAlign = 'center'; g.textBaseline = 'middle'; const bw = 104 * s, gap = 8 * s, x0 = v.w / 2 - (bw * 3 + gap * 2) / 2 + 30 * s;
  items.forEach(([a, b], i) => { const x = x0 + i * (bw + gap); g.fillStyle = 'rgba(31,58,95,.9)'; g.beginPath(); g.roundRect(x, y, bw, 56 * s, 10 * s); g.fill(); g.fillStyle = '#bcd3f0'; g.font = `${13 * s}px ${FONT}`; g.fillText(a, x + bw / 2, y + 15 * s); g.fillStyle = i === 2 && warn ? '#ffa07a' : i === 1 ? '#ffd25a' : '#ffffff'; g.font = `${21 * s}px ${FONT}`; g.fillText(b, x + bw / 2, y + 38 * s); });
  g.fillStyle = p ? '#2f7fd0' : '#e8452f'; g.beginPath(); g.roundRect(x0 - 70 * s, y, 60 * s, 56 * s, 10 * s); g.fill(); g.fillStyle = '#fff'; g.font = `${20 * s}px ${FONT}`; g.fillText(p ? '藍隊' : '紅隊', x0 - 40 * s, y + 28 * s);
}
