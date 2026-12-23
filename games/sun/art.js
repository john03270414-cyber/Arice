// ———— 夸父追日：卡通動畫風。夸父往西（畫面左邊）追太陽，點一下跨過山丘，到河邊答題喝水 ————
MUS = { notes: [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3], mel: [0, 2, 4, -1, 4, 5, 4, 2, 3, -1, 2, 0, 1, -1, -1, -1, 2, 4, 5, -1, 7, 5, 4, -1, 5, 4, 2, 1, 0, -1, -1, -1], step: .22, fast: .15, voice: 'pluck', beat: 4, extra(st, t, h) { if (st % 4 === 2) osc(h ? 330 : 262, t, .08, .05, 'triangle', h ? 330 : 262); } };
const OL = '#3b2416', SKIN = '#f0aa6e', SKIN2 = '#cf8352', HAIR = '#2e1f18', FUR = '#d9913f', FUR2 = '#8f5521', SASH = '#e8452f', STAFF = '#9a6430', SNK = '#ffd23f', SNK2 = '#e0a21b';
const V = 330, SUNV = .93, LI = 55, SPAN = 13;                 // 跑速（單位／秒）、太陽速度（倍）、一里幾單位、幾秒一條河
const DAY = { solo: 150, race: 120, duel: 90 }, DMAX = 4600, D0 = 2100, FIG = 330;
const sfx = {
  step(v = 1) { if (!AC || !gate('st', 90)) return; const t = NOW(); osc(95, t, .12, .26 * v, 'sine', 55); osc(180, t, .05, .06 * v, 'triangle', 120); },
  leap() { if (!AC) return; const t = NOW(); osc(300, t, .28, .16, 'triangle', 820); osc(450, t + .03, .22, .06, 'sine', 1200); },
  thud() { if (!AC) return; const t = NOW(); osc(110, t, .28, .45, 'sine', 45); hiss(t, .12, .12, 600, .7); },
  trip() { if (!AC) return; const t = NOW(); osc(520, t, .45, .14, 'square', 140); [1568, 1760, 2093].forEach((f, i) => osc(f, t + .25 + i * .09, .18, .06, 'sine', f)); },
  splash() { if (!AC || !gate('sp', 120)) return; const t = NOW(); hiss(t, .45, .18, 1600, 1, 'bandpass', 500, .02); osc(600, t, .1, .08, 'sine', 300); },
  gulp() { if (!AC) return; const t = NOW(); for (let i = 0; i < 5; i++) { osc(330 - i * 25, t + i * .13, .08, .25, 'sine', 160); } },
  flare() { if (!AC) return; const t = NOW(); [523.3, 659.3, 784, 1046.5, 1318.5].forEach((f, i) => { osc(f, t + i * .06, .6, .11, 'triangle', f); osc(f * 2, t + i * .06, .3, .04, 'sine', f * 2); }); },
  wind() { if (!AC) return; const t = NOW(); hiss(t, 2.2, .14, 500, .7, 'bandpass', 1400, .4); },
  grow(i) { if (!AC) return; const t = NOW() + i * .1; osc(523.3 * Math.pow(2, (i % 7) / 7), t, .25, .1, 'triangle', 523.3 * Math.pow(2, (i % 7) / 7)); },
  boing() { if (!AC) return; const t = NOW(); osc(180, t, .3, .2, 'sine', 420); }
};
// ———— 卡通畫具：粗外框、一層陰影 ————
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
function groundTile(P, q, seed) {
  const H = 360, [c, g] = canvas(P * q, H * q); g.scale(q, q); const R = mulberry(seed);
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#8ccf5a'); gr.addColorStop(.12, '#78bd4c'); gr.addColorStop(.13, '#d9b77e'); gr.addColorStop(1, '#c49a5e'); g.fillStyle = gr; g.fillRect(0, 0, P, H);
  // 草地的邊：一排小圓弧
  g.fillStyle = '#6aae40'; g.beginPath(); for (let x = 0; x <= P; x += 22) { g.moveTo(x + 11, 42); g.arc(x + 11, 42, 12, 0, Math.PI); } g.fill();
  // 小路、石頭、花、草
  g.fillStyle = '#e5c793'; g.beginPath(); g.ellipse(P / 2, 120, P * .55, 26, 0, 0, TAU); g.fill();
  for (let i = 0; i < P / 30; i++) { const x = R() * P, y = 70 + R() * (H - 90), r = 3 + R() * 9; wrapDraw(g, P, () => { g.fillStyle = '#b48a55'; g.beginPath(); g.ellipse(x, y, r * 1.4, r, 0, 0, TAU); g.fill(); g.fillStyle = '#e8cfa2'; g.beginPath(); g.ellipse(x - r * .3, y - r * .3, r * .6, r * .4, 0, 0, TAU); g.fill(); }); }
  for (let i = 0; i < P / 26; i++) { const x = R() * P, y = 4 + R() * 26, col = ['#ffffff', '#ffd94a', '#ff8fb1', '#a98bff'][Math.floor(R() * 4)]; wrapDraw(g, P, () => { if (R() < .6) { g.strokeStyle = '#4f9a36'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - 6, y + 8); g.lineTo(x - 9, y - 4); g.moveTo(x, y + 8); g.lineTo(x + 1, y - 7); g.moveTo(x + 6, y + 8); g.lineTo(x + 10, y - 3); g.stroke(); } else { g.fillStyle = col; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; g.beginPath(); g.arc(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 3.2, 0, TAU); g.fill(); } g.fillStyle = '#ffb52e'; g.beginPath(); g.arc(x, y, 2.6, 0, TAU); g.fill(); } }); }
  g.strokeStyle = 'rgba(70,120,40,.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 1.5); g.lineTo(P, 1.5); g.stroke();
  return { c, P, H, q };
}
// ———— 障礙：小山丘、大石頭 ————
function hillSprite(w, h, q, seed) {
  const [c, g] = canvas((w + 40) * q, (h + 40) * q); g.scale(q, q); g.translate(20, h + 16); const R = mulberry(seed);
  const top = x => -h * Math.pow(Math.sin(Math.PI * clamp(x / w)), .75);
  outlined(g, q => { q.moveTo(-6, 10); for (let x = 0; x <= w; x += 4) q.lineTo(x, top(x)); q.lineTo(w + 6, 10); q.closePath(); }, '#6cbf4b', 4);
  g.save(); g.beginPath(); g.moveTo(0, 10); for (let x = 0; x <= w; x += 4) g.lineTo(x, top(x)); g.lineTo(w, 10); g.closePath(); g.clip();
  g.fillStyle = '#4f9e38'; g.beginPath(); g.ellipse(w * .78, -h * .1, w * .5, h * .9, 0, 0, TAU); g.fill();
  g.fillStyle = '#9be07a'; g.beginPath(); g.ellipse(w * .32, -h * .78, w * .2, h * .12, -.2, 0, TAU); g.fill(); g.restore();
  for (let i = 0; i < 5; i++) { const x = w * (.2 + R() * .6), y = top(x) * (.3 + R() * .5); g.fillStyle = ['#fff', '#ffd94a', '#ff8fb1'][i % 3]; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); }
  return { c, w, h, ox: 20, oy: h + 16, q };
}
function rockSprite(w, h, q, seed) {
  const [c, g] = canvas((w + 40) * q, (h + 40) * q); g.scale(q, q); g.translate(20, h + 16);
  const pts = [[2, 8], [w * .06, -h * .5], [w * .3, -h * .96], [w * .62, -h], [w * .9, -h * .62], [w, -h * .1], [w - 2, 8]];
  const path = q => { q.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; q.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } q.lineTo(pts[6][0], pts[6][1]); q.closePath(); };
  outlined(g, path, '#a7a9b8', 4);
  g.save(); g.beginPath(); path(g); g.clip(); g.fillStyle = '#7f8295'; g.beginPath(); g.ellipse(w * .82, h * .05, w * .45, h * .8, 0, 0, TAU); g.fill(); g.fillStyle = '#d4d6e2'; g.beginPath(); g.ellipse(w * .36, -h * .74, w * .17, h * .12, -.3, 0, TAU); g.fill(); g.restore();
  g.strokeStyle = OL; g.lineWidth = 3; g.beginPath(); g.moveTo(w * .55, -h * .55); g.lineTo(w * .62, -h * .38); g.lineTo(w * .56, -h * .22); g.stroke();
  g.fillStyle = '#6cbf4b'; g.beginPath(); g.ellipse(w * .2, -h * .08, w * .12, 6, 0, 0, TAU); g.fill();
  return { c, w, h, ox: 20, oy: h + 16, q };
}
// ———— 夸父 ————
// 本地座標：腳底在 (0,0)，往左（-x）是前方；ph 是 0~1 的跑步相位
function limb(o, a, l) { return [o[0] - Math.sin(a) * l, o[1] + Math.cos(a) * l]; }
function snake(g, P, w) { const Q = smooth(P, 3); outlined(g, tubePath(Q, Q.map((_, i) => lerp(w, w * .55, i / (Q.length - 1)))), SNK, 2.5); const h = P[P.length - 1]; outlined(g, q => q.ellipse(h[0], h[1] + 2, w * .9, w * 1.05, 0, 0, TAU), SNK, 2.5); g.fillStyle = OL; g.beginPath(); g.arc(h[0] - w * .35, h[1] + 1, 1.6, 0, TAU); g.arc(h[0] + w * .35, h[1] + 1, 1.6, 0, TAU); g.fill(); }
// face: run（咬牙往前衝）、thirsty（吐舌頭流汗）、happy（喝飽了瞇眼笑）、ouch（撞到）、wow（追上太陽）、tired
function kuafu(g, ph, st, t, s = 1, seed = 3) {
  g.save(); g.scale(s, s); g.lineCap = g.lineJoin = 'round';
  const run = st.run || 0, air = st.air || 0, kn = st.kneel || 0, rc = st.reach || 0, tr = st.trip || 0, w = TAU * ph;
  const bob = run * (Math.abs(Math.cos(w)) * 14 - 7) * (1 - air) * (1 - kn);
  const hip = [0, -178 + bob + kn * 84 + tr * 12 + air * 8];
  const lean = .22 * run * (1 - kn) + .25 * tr - .14 * rc + 1.0 * kn + air * .12;
  const U = [-Math.sin(lean), -Math.cos(lean)], B = [Math.cos(lean), -Math.sin(lean)], T = (b, u) => [hip[0] + B[0] * b + U[0] * u, hip[1] + B[1] * b + U[1] * u];
  const leg = (p, back) => {
    const sw = Math.sin(TAU * p), th = lerp(.06, .85 * sw, run) * (1 - kn) * (1 - air) + air * (back ? -.55 : 1.1) * (1 - kn) + kn * (back ? .25 : 1.55) + tr * (back ? -.3 : .45);
    const bend = lerp(.08, .2 + 1.2 * Math.max(0, -Math.cos(TAU * p + .45)), run) * (1 - kn) * (1 - air) + air * (back ? 1.3 : .75) * (1 - kn) + kn * (back ? 2.2 : 1.3);
    const knee = limb(hip, th, 86), foot = limb(knee, th - bend, 88); return [hip, knee, foot, th - bend];
  };
  const L1 = leg(ph, 0), L2 = leg(ph + .5, 1);
  const sh1 = T(-6, 104), sh2 = T(20, 100);
  const arm = (p, sh, near) => {
    const sw = Math.sin(TAU * p), a = (lerp(.2, -1 * sw, run) * (1 - kn) + kn * 1.55 + air * (near ? -1.1 : 1.3)) * (1 - rc) + rc * (near ? 2.8 : 2.5);
    const b = (lerp(.4, .6 + .75 * Math.max(0, sw), run) * (1 - kn) + kn * .2 + air * .5) * (1 - rc) + rc * .1;
    const el = limb(sh, a + lean * .4, 64), hd = limb(el, a + lean * .4 + b, 58); return [sh, el, hd];
  };
  const A1 = arm(ph + .5, sh1, 1), A2 = arm(ph, sh2, 0);
  const SK2 = '#c98552', LW = 4.5;
  // 紅腰帶往後飄
  const sash = T(20, 8), R6 = []; for (let i = 0; i <= 8; i++) { const u = i / 8; R6.push([sash[0] + u * (64 + run * 44), sash[1] + u * (26 - run * 16) + Math.sin(t * 10 - u * 5) * 10 * u * (.4 + run)]); }
  const RS = smooth(R6, 3); outlined(g, tubePath(RS, RS.map((_, i) => lerp(16, 7, i / (RS.length - 1)))), SASH, 3.5);
  // 遠的腳、遠的手（顏色暗一點）
  limbC(g, L2.slice(0, 3), 44, 28, SK2, LW); outlined(g, q => { const f = L2[2], a = L2[3] - 1.5; const tp = limb(f, a, 30); q.ellipse((f[0] + tp[0]) / 2, (f[1] + tp[1]) / 2 + 2, 19, 11, Math.atan2(tp[1] - f[1], tp[0] - f[0]), 0, TAU); }, SK2, LW);
  limbC(g, A2, 26, 20, SK2, LW);
  // 手杖
  const hd2 = A2[2], sa = st.staffA != null ? st.staffA : -.3 + .18 * Math.sin(w) * run - air * .4;
  if (!st.noStaff) { const top = limb(hd2, Math.PI + sa, 150), bot = limb(hd2, sa, 160); limbC(g, [top, hd2, bot], 13, 11, STAFF, 3.5); outlined(g, q => q.arc(top[0], top[1], 12, 0, TAU), '#b97a3c', 3.5); }
  outlined(g, q => q.arc(hd2[0], hd2[1], 14, 0, TAU), SK2, LW);
  // 身體：大肚子、寬肩膀
  const body = q => { const a = T(-20, -4), b = T(26, -2), c = T(40, 60), d = T(34, 106), e = T(-8, 124), f = T(-40, 94), h = T(-46, 40); q.moveTo(a[0], a[1]); q.quadraticCurveTo(T(36, 10)[0], T(36, 10)[1], b[0], b[1]); q.quadraticCurveTo(T(50, 30)[0], T(50, 30)[1], c[0], c[1]); q.quadraticCurveTo(T(50, 96)[0], T(50, 96)[1], d[0], d[1]); q.quadraticCurveTo(T(14, 132)[0], T(14, 132)[1], e[0], e[1]); q.quadraticCurveTo(T(-40, 122)[0], T(-40, 122)[1], f[0], f[1]); q.quadraticCurveTo(T(-60, 66)[0], T(-60, 66)[1], h[0], h[1]); q.quadraticCurveTo(T(-44, 4)[0], T(-44, 4)[1], a[0], a[1]); q.closePath(); };
  outlined(g, body, SKIN, LW);
  g.save(); g.beginPath(); body(g); g.clip(); g.fillStyle = SKIN2; g.beginPath(); const sc = T(48, 60); g.ellipse(sc[0], sc[1], 24, 82, -lean, 0, TAU); g.fill(); g.fillStyle = '#ffc896'; const hl = T(-30, 80); g.beginPath(); g.ellipse(hl[0], hl[1], 10, 16, -lean, 0, TAU); g.fill(); g.restore();
  g.strokeStyle = OL; g.lineWidth = 3; g.beginPath(); const m1 = T(-34, 70), m2 = T(-14, 62), m3 = T(-6, 78); g.moveTo(m1[0], m1[1]); g.quadraticCurveTo(m2[0], m2[1], m3[0], m3[1]); g.stroke();
  // 獸皮裙：有斑點、下襬鋸齒
  const skirt = q => { const a = T(-26, 10), b = T(28, 12); q.moveTo(a[0], a[1]); const sw2 = run * 7 * Math.sin(w); const pts = [T(-34, -40 - sw2), T(-14, -28), T(-2, -46), T(12, -30), T(26, -48 + sw2), T(36, -24)]; pts.forEach(p => q.lineTo(p[0], p[1])); q.lineTo(b[0], b[1]); q.closePath(); };
  outlined(g, skirt, FUR, LW); g.fillStyle = FUR2; [[-18, -14], [4, -20], [20, -8], [-6, -2], [10, 2]].forEach(([b, u], i) => { const p = T(b, u); g.beginPath(); g.ellipse(p[0], p[1], 5 + (i % 2) * 2, 4, lean, 0, TAU); g.fill(); });
  outlined(g, q => { const a = T(-30, 8), b = T(32, 12), c = T(32, 22), d = T(-30, 18); q.moveTo(a[0], a[1]); q.lineTo(b[0], b[1]); q.lineTo(c[0], c[1]); q.lineTo(d[0], d[1]); q.closePath(); }, '#7a3b1c', 3.5);
  // 近的腳
  limbC(g, L1.slice(0, 3), 46, 30, SKIN, LW); outlined(g, q => { const f = L1[2], a = L1[3] - 1.5; const tp = limb(f, a, 32); q.ellipse((f[0] + tp[0]) / 2, (f[1] + tp[1]) / 2 + 2, 20, 12, Math.atan2(tp[1] - f[1], tp[0] - f[0]), 0, TAU); }, SKIN, LW);
  // 頭
  const hc = T(-14 + rc * 6, 150), tilt = lean * .55 - kn * .25 - rc * .4 + tr * .2, face = st.face || 'run';
  g.save(); g.translate(hc[0], hc[1]); g.rotate(-tilt);
  // 頭髮（在後面）
  const fl = run * 18 + air * 10; blob(g, 20 + fl * .5, -10, 44 + fl * .3, 40, 7, seed + Math.sin(t * 6) * .3, HAIR, LW);
  outlined(g, q => { q.moveTo(30, -30); q.quadraticCurveTo(70 + fl, -40 + Math.sin(t * 9) * 4, 86 + fl * 1.4, -16 + Math.sin(t * 8) * 6); q.quadraticCurveTo(62 + fl, -10, 66 + fl * 1.2, 12 + Math.sin(t * 7) * 6); q.quadraticCurveTo(44, 4, 30, 18); q.closePath(); }, HAIR, LW);
  // 臉
  outlined(g, q => { q.moveTo(8, -34); q.bezierCurveTo(-26, -40, -40, -14, -36, 6); q.bezierCurveTo(-34, 26, -14, 38, 6, 32); q.bezierCurveTo(24, 26, 28, -2, 22, -18); q.closePath(); }, SKIN, LW);
  g.fillStyle = HAIR; g.beginPath(); g.moveTo(14, -38); g.quadraticCurveTo(-20, -48, -34, -20); g.quadraticCurveTo(-18, -30, -6, -26); g.quadraticCurveTo(6, -36, 14, -38); g.fill();
  // 耳朵和黃蛇耳環
  outlined(g, q => q.ellipse(16, 2, 8, 11, 0, 0, TAU), SKIN, 3.5);
  for (let k = 0; k < 2; k++) { const P = []; for (let i = 0; i < 6; i++) { const u = i / 5; P.push([16 + k * 6 - 3 + Math.sin(u * 6 + t * 5 + k * 1.7) * 5 * u, 12 + u * 34]); } snake(g, P, 4.6); }
  // 鬍子
  blob(g, -10, 30, 24, 15, 6, seed + 2, HAIR, LW);
  // 五官
  const eyeX = -20, eyeY = -6;
  if (face === 'happy') { g.strokeStyle = OL; g.lineWidth = 4; g.beginPath(); g.arc(eyeX, eyeY + 2, 7, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  else if (face === 'ouch') { g.strokeStyle = OL; g.lineWidth = 3.5; g.beginPath(); g.moveTo(eyeX - 6, eyeY - 6); g.lineTo(eyeX + 6, eyeY + 6); g.moveTo(eyeX + 6, eyeY - 6); g.lineTo(eyeX - 6, eyeY + 6); g.stroke(); }
  else { const big = face === 'wow' ? 1.25 : 1; outlined(g, q => q.ellipse(eyeX, eyeY, 9 * big, 11 * big, 0, 0, TAU), '#fff', 2.5); g.fillStyle = OL; g.beginPath(); g.arc(eyeX - 3, eyeY + (face === 'tired' ? 4 : 1), 5 * big, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(eyeX - 5, eyeY - 2, 1.8, 0, TAU); g.fill(); if (face === 'tired') { g.fillStyle = SKIN; g.fillRect(eyeX - 11, eyeY - 12, 22, 10); g.strokeStyle = OL; g.lineWidth = 3; g.beginPath(); g.moveTo(eyeX - 10, eyeY - 2); g.lineTo(eyeX + 9, eyeY - 2); g.stroke(); } }
  g.strokeStyle = HAIR; g.lineWidth = 6; g.beginPath(); g.moveTo(eyeX - 12, eyeY - (face === 'run' ? 10 : 16)); g.lineTo(eyeX + 10, eyeY - (face === 'run' ? 16 : face === 'thirsty' || face === 'tired' ? 13 : 19)); g.stroke();
  outlined(g, q => q.ellipse(-36, 6, 9, 8, 0, 0, TAU), '#f6a27a', 3.5);
  g.fillStyle = '#ff8f8f'; g.globalAlpha = .45; g.beginPath(); g.ellipse(-12, 12, 8, 5, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
  if (face === 'thirsty' || face === 'tired') { outlined(g, q => { q.moveTo(-30, 20); q.quadraticCurveTo(-22, 28, -14, 20); q.closePath(); }, '#7a2a1c', 3); outlined(g, q => q.ellipse(-24, 28, 6, 8, .3, 0, TAU), '#ff7b8a', 2.5); }
  else if (face === 'happy') { outlined(g, q => { q.moveTo(-32, 18); q.quadraticCurveTo(-22, 32, -10, 18); q.closePath(); }, '#7a2a1c', 3); }
  else if (face === 'wow' || face === 'ouch') { outlined(g, q => q.ellipse(-24, 22, 6, 8, 0, 0, TAU), '#7a2a1c', 3); }
  else { outlined(g, q => { q.moveTo(-32, 18); q.lineTo(-12, 16); q.lineTo(-14, 24); q.lineTo(-30, 25); q.closePath(); }, '#fff', 3); g.strokeStyle = OL; g.lineWidth = 2; g.beginPath(); g.moveTo(-31, 21); g.lineTo(-13, 20); g.stroke(); }
  // 汗
  if (st.sweat) for (let k = 0; k < 2; k++) { const u = (t * 1.6 + k * .5) % 1, x = 10 + k * 16 + u * 20, y = -36 - Math.sin(u * Math.PI) * 18 + u * 30; g.globalAlpha = 1 - u; outlined(g, q => { q.moveTo(x, y - 9); q.quadraticCurveTo(x + 7, y + 2, x, y + 5); q.quadraticCurveTo(x - 7, y + 2, x, y - 9); }, '#8fd3ff', 2, '#2b6a99'); g.globalAlpha = 1; }
  g.restore();
  // 近的手：握著兩條黃蛇
  limbC(g, A1, 31, 23, SKIN, LW);
  const hd1 = A1[2]; for (let k = 0; k < 2; k++) { const P = []; for (let i = 0; i < 7; i++) { const u = i / 6; P.push([hd1[0] + (k ? -6 : 6) + Math.sin(u * 7 + t * 6 + k * 2) * 9 * u, hd1[1] + 8 + u * 44 + k * 5]); } snake(g, P, 4.8); }
  outlined(g, q => q.arc(hd1[0], hd1[1], 15, 0, TAU), SKIN, LW);
  g.restore();
}
// ———— 有表情的太陽 ————
function sunFace(g, x, y, r, mood, t) {
  // 光芒
  g.save(); g.translate(x, y); g.rotate(t * .25); g.fillStyle = 'rgba(255,200,60,.95)'; g.strokeStyle = '#e0791e'; g.lineWidth = r * .05;
  for (let i = 0; i < 12; i++) { g.save(); g.rotate(i / 12 * TAU); const l = r * (1.38 + .08 * Math.sin(t * 4 + i * 1.7)); g.beginPath(); g.moveTo(r * .88, -r * .16); g.quadraticCurveTo(l, 0, r * .88, r * .16); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  g.restore();
  const gr = g.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r); gr.addColorStop(0, '#fff38a'); gr.addColorStop(.6, '#ffc93a'); gr.addColorStop(1, '#ff9a1f');
  g.save(); g.lineWidth = r * .07; g.strokeStyle = '#e0791e'; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke(); g.restore();
  // 臉：看向夸父（右下方）
  const e = r * .16, ex = x + r * .14, ey = y - r * .1, look = r * .05, lw = r * .05;
  g.fillStyle = 'rgba(255,110,90,.45)'; g.beginPath(); g.ellipse(x - r * .38, y + r * .2, r * .17, r * .1, 0, 0, TAU); g.ellipse(x + r * .52, y + r * .2, r * .15, r * .1, 0, 0, TAU); g.fill();
  g.strokeStyle = '#7a3412'; g.fillStyle = '#7a3412'; g.lineWidth = lw; g.lineCap = 'round';
  const eye = (cx, wink) => { if (wink) { g.beginPath(); g.arc(cx, ey + e * .3, e * .7, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); return; } g.fillStyle = '#fff'; g.beginPath(); g.ellipse(cx, ey, e * .78, mood === 'shock' ? e * 1.1 : e * .95, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#7a3412'; g.beginPath(); g.arc(cx + look, ey + look * .8, e * (mood === 'shock' ? .32 : .45), 0, TAU); g.fill(); };
  if (mood === 'sleep') { g.beginPath(); g.arc(x - r * .22, ey, e * .6, .15 * Math.PI, .85 * Math.PI); g.stroke(); g.beginPath(); g.arc(x + r * .34, ey, e * .6, .15 * Math.PI, .85 * Math.PI); g.stroke(); }
  else { eye(x - r * .22, false); eye(x + r * .34, mood === 'tease'); }
  if (mood === 'worry') { g.beginPath(); g.moveTo(x - r * .4, ey - e * 1.5); g.lineTo(x - r * .1, ey - e * 1.1); g.moveTo(x + r * .5, ey - e * 1.5); g.lineTo(x + r * .2, ey - e * 1.1); g.stroke(); }
  g.beginPath();
  if (mood === 'tease') { g.arc(x + r * .06, y + r * .3, r * .26, .1 * Math.PI, .9 * Math.PI); g.stroke(); g.fillStyle = '#ff6b7a'; g.beginPath(); g.ellipse(x + r * .14, y + r * .58, r * .1, r * .12, -.2, 0, TAU); g.fill(); g.stroke(); }
  else if (mood === 'shock') { g.fillStyle = '#7a3412'; g.ellipse(x + r * .06, y + r * .4, r * .12, r * .16, 0, 0, TAU); g.fill(); }
  else if (mood === 'worry') { g.moveTo(x - r * .14, y + r * .46); g.quadraticCurveTo(x + r * .06, y + r * .32, x + r * .26, y + r * .46); g.stroke(); const dy = (t * 1.5 % 1) * r * .3; g.globalAlpha = 1 - (t * 1.5 % 1); g.fillStyle = '#8fd3ff'; g.beginPath(); g.ellipse(x + r * .75, y - r * .3 + dy, r * .06, r * .1, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
  else if (mood === 'sleep') { g.arc(x + r * .06, y + r * .38, r * .12, 0, Math.PI); g.stroke(); }
  else { g.arc(x + r * .06, y + r * .28, r * .26, .1 * Math.PI, .9 * Math.PI); g.stroke(); }
}
// ———— 桃樹 ————
function peachTree(g, x, y, s, u, seed) {
  if (u <= 0) return; const R = mulberry(seed), k = ss(clamp(u * 1.4)), h = 150 * s * k;
  limbC(g, [[x, y], [x + 6 * s, y - h * .5], [x - 2 * s, y - h]], 22 * s, 12 * s, '#9a6034', 3);
  const fl = clamp(u * 1.6 - .5); if (fl <= 0) return;
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * .6, r = 52 * s; blob(g, x + Math.cos(a) * r * .7, y - h + Math.sin(a) * r * .45, 38 * s * fl, 32 * s * fl, 5, seed + i, i % 2 ? '#ffb3c6' : '#ff9cb5', 3, '#b04a66'); }
  for (let i = 0; i < 6; i++) { const a = R() * TAU, r = R() * 46 * s, px = x + Math.cos(a) * r, py = y - h + Math.sin(a) * r * .5 + 6 * s; outlined(g, q => q.arc(px, py, 9 * s * fl, 0, TAU), '#ff7a5c', 2.5); g.fillStyle = '#ffe1c2'; g.beginPath(); g.arc(px - 3 * s, py - 3 * s, 3 * s * fl, 0, TAU); g.fill(); g.fillStyle = '#5fae4e'; g.beginPath(); g.ellipse(px + 4 * s, py - 9 * s * fl, 5 * s * fl, 2.6 * s * fl, -.6, 0, TAU); g.fill(); }
}
// ———— 標題 ————
function titleSprite(q) {
  const W = 760, H = 330, [c, g] = canvas(W * q, H * q); g.scale(q, q); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const chars = ['夸', '父', '追', '日'];
  chars.forEach((ch, i) => { const x = 110 + i * 180, y = 140 + Math.sin(i * 1.3) * 12, rot = (i % 2 ? .06 : -.05); g.save(); g.translate(x, y); g.rotate(rot); g.font = `170px ${FONT}`;
    g.lineWidth = 30; g.strokeStyle = '#ffffff'; g.strokeText(ch, 0, 0); g.lineWidth = 14; g.strokeStyle = OL; g.strokeText(ch, 0, 0);
    const gr = g.createLinearGradient(0, -80, 0, 80); gr.addColorStop(0, i === 3 ? '#ffd23f' : '#ffb03a'); gr.addColorStop(1, i === 3 ? '#ff7a1f' : '#e8452f'); g.fillStyle = gr; g.fillText(ch, 0, 0); g.restore(); });
  g.font = `44px ${FONT}`; g.lineWidth = 10; g.strokeStyle = '#ffffff'; g.strokeText('神話故事．改寫自《山海經》', W / 2, 284); g.fillStyle = '#2b4a6f'; g.fillText('神話故事．改寫自《山海經》', W / 2, 284);
  return c;
}
if (TEST) window.KF = { kuafu, get S() { return S; }, core: o => core(o), get TIME() { return TIME; }, get OUT() { return OUT; } };
