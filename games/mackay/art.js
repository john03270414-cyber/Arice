// ———— 馬偕在淡水：卡通動畫風。馬偕在淡水廟前看診：牙痛就拔牙，忽冷忽熱就給金雞納霜 ————
MUS = { notes: [293.7, 329.6, 370, 440, 493.9, 587.3, 659.3, 740], mel: [3, -1, 2, 3, 5, -1, 4, 3, 2, -1, 0, -1, 1, 2, -1, -1, 3, -1, 5, 6, 7, -1, 6, 5, 4, -1, 3, 2, 3, -1, -1, -1], step: .2, fast: .15, voice: 'pluck', beat: 4, extra(st, t, h) { if (st % 2 === 1) osc(h ? 880 : 740, t, .03, .025, 'sine', 700); } };
const SK = '#f2c49b', SK2 = '#dba27a', SKM = '#f6d3b5';
const DAY = { solo: 150, race: 120, duel: 90 }, SPAN = 13;
const sfx = {
  step() { if (!AC || !gate('st', 120)) return; const t = NOW(); osc(140, t, .05, .08, 'triangle', 90); },
  pick() { if (!AC) return; const t = NOW(); osc(660, t, .06, .15, 'square', 880); osc(990, t + .05, .05, .08, 'triangle', 990); },
  grip() { if (!AC) return; const t = NOW(); osc(220, t, .12, .12, 'sawtooth', 160); hiss(t, .1, .06, 2600, 2); },
  pop() { if (!AC) return; const t = NOW(); osc(420, t, .18, .3, 'sine', 1400); hiss(t, .06, .12, 3000, 1); [1318.5, 1568, 2093].forEach((f, i) => osc(f, t + .12 + i * .06, .2, .06, 'triangle', f)); },
  clink() { if (!AC) return; const t = NOW() + .45; osc(2400, t, .25, .08, 'sine', 2350); osc(3100, t, .15, .04, 'sine', 3000); },
  miss() { if (!AC) return; const t = NOW(); osc(300, t, .25, .16, 'triangle', 150); },
  powder() { if (!AC) return; const t = NOW(); hiss(t, .35, .12, 5000, 1, 'highpass', 3000, .05); osc(880, t + .3, .2, .08, 'sine', 1320); },
  happy() { if (!AC) return; const t = NOW(); [523.3, 659.3, 784].forEach((f, i) => osc(f, t + i * .07, .22, .12, 'triangle', f)); },
  grumble() { if (!AC) return; const t = NOW(); osc(160, t, .4, .2, 'sawtooth', 110); },
  wrong() { if (!AC) return; const t = NOW(); osc(240, t, .12, .18, 'square', 200); osc(200, t + .14, .16, .18, 'square', 160); },
  bell() { if (!AC) return; const t = NOW(); for (let i = 0; i < 2; i++) [1, 2.76, 5.4].forEach((k, j) => osc(620 * k, t + i * .35, 1.2 - j * .3, .14 / (1 + j), 'sine', 620 * k)); },
  rain() { if (!AC) return; const t = NOW(); hiss(t, 3.5, .1, 3000, .5, 'highpass', 2000, .4); }
};
// ———— Q 版人物：正面、大頭、腳底在 (0,0) ————
// o: {kind, mood, t, walk, sit, look, arm:[左手角度,右手角度], item, shiver}
const KIND = {
  mackay: { h: 236, cloth: '#2b3144', cloth2: '#1b1f2c', pants: '#2b2f3d', skin: SKM },
  farmer: { h: 192, cloth: '#4a7fc0', cloth2: '#36629a', pants: '#3a3a48', skin: SK },
  granny: { h: 184, cloth: '#8a5aa8', cloth2: '#6d4389', pants: '#3e3450', skin: '#f0c7a4' },
  kid: { h: 156, cloth: '#e8523f', cloth2: '#c03f2f', pants: '#3a5a8a', skin: SK },
  lady: { h: 188, cloth: '#f08fb0', cloth2: '#d26a90', pants: '#5a3a4a', skin: '#f6cfab' },
  boy: { h: 150, cloth: '#5fae4e', cloth2: '#3f8a36', pants: '#6b5030', skin: '#eab489' }
};
function person(g, o) {
  const K = KIND[o.kind], t = o.t || 0, H = K.h, mood = o.mood || 'ok', w = o.walk;
  const bob = w != null ? Math.abs(Math.sin(w * TAU)) * -6 : Math.sin(t * 2.4 + (o.seed || 0)) * 1.5;
  const sh = o.shiver ? Math.sin(t * 60) * 2.2 : 0, sit = o.sit ? 26 : 0;
  g.save(); g.translate(sh, 0); g.lineCap = g.lineJoin = 'round';
  const hr = o.kind === 'kid' || o.kind === 'boy' ? 50 : 52, hy = -H + hr + bob + sit, by0 = hy + hr * .78, by1 = by0 + (o.kind === 'mackay' ? 84 : 54);
  // 腿
  const legY = by1 - 6, lg = (side, ph) => { const sw = w != null ? Math.sin((w + ph) * TAU) * 9 : 0, kx = side * 13; if (o.sit) { limbC(g, [[kx, legY], [kx + side * 4, legY + 22], [kx + side * 3, -6]], 20, 17, K.pants, 3.5); outlined(g, q => q.ellipse(kx + side * 4, -5, 13, 8, 0, 0, TAU), '#4a3428', 3.5); return; } limbC(g, [[kx, legY], [kx + sw * .4, (legY - 6) / 2], [kx + sw, -6 + (sw > 0 ? -sw * .3 : 0)]], 20, 17, K.pants, 3.5); outlined(g, q => q.ellipse(kx + sw + side * 3, -5 + (sw > 0 ? -sw * .3 : 0), 13, 8, 0, 0, TAU), o.kind === 'mackay' ? '#1a1a22' : '#4a3428', 3.5); };
  lg(-1, 0); lg(1, .5);
  // 身體（衣服）
  const bw0 = o.kind === 'mackay' ? 30 : 26, bw1 = o.kind === 'mackay' ? 40 : 34;
  const torso = q => { q.moveTo(-bw0, by0); q.quadraticCurveTo(-bw1 - 4, (by0 + by1) / 2, -bw1, by1); q.lineTo(bw1, by1); q.quadraticCurveTo(bw1 + 4, (by0 + by1) / 2, bw0, by0); q.quadraticCurveTo(0, by0 - 8, -bw0, by0); q.closePath(); };
  outlined(g, torso, K.cloth, 4);
  g.save(); g.beginPath(); torso(g); g.clip(); g.fillStyle = K.cloth2; g.fillRect(bw0 * .35, by0 - 10, bw1 * 2, by1 - by0 + 20);
  if (o.kind === 'mackay') { g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(-12, by0 - 4); g.lineTo(12, by0 - 4); g.lineTo(0, by0 + 34); g.closePath(); g.fill(); g.fillStyle = '#1b1f2c'; g.beginPath(); g.moveTo(-5, by0 + 2); g.lineTo(5, by0 + 2); g.lineTo(3, by0 + 30); g.lineTo(0, by0 + 34); g.lineTo(-3, by0 + 30); g.closePath(); g.fill(); g.strokeStyle = '#4a5270'; g.lineWidth = 2; g.beginPath(); g.moveTo(-6, by0 + 40); g.lineTo(-4, by1); g.stroke(); [50, 64].forEach(y => { g.fillStyle = '#c9a54a'; g.beginPath(); g.arc(-9, by0 + y, 2.6, 0, TAU); g.fill(); }); }
  else { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 4; g.beginPath(); g.moveTo(-bw0 * .2, by0 - 2); g.quadraticCurveTo(bw0 * .55, by0 + 14, bw0 * .7, by1); g.stroke(); g.fillStyle = '#ffe9a8'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(bw0 * .32 + k * 3, by0 + 14 + k * 11, 2.4, 0, TAU); g.fill(); } }
  g.restore();
  // 手
  const arm = (side, a) => { const sx = side * (bw0 + 2), sy = by0 + 8, ang = a != null ? a : (w != null ? Math.sin((w + (side > 0 ? .5 : 0)) * TAU) * .3 : .12 + Math.sin(t * 2 + side) * .04) * side; const ex = sx + Math.sin(ang) * 24 * side + side * 4, ey = sy + Math.cos(ang) * 26, hx = ex + Math.sin(ang * 1.2) * 22 * side + side * 2, hy2 = ey + Math.cos(ang * 1.2) * 22; limbC(g, [[sx, sy], [ex, ey], [hx, hy2]], 17, 14, K.cloth, 3.5); outlined(g, q => q.arc(hx, hy2 + 2, 9, 0, TAU), K.skin, 3.5); return [hx, hy2]; };
  const A = o.arm || [];
  const hl = arm(-1, A[0]), hrr = arm(1, A[1]);
  if (o.item === 'pliers') pliers(g, hrr[0], hrr[1], o.itemRot || 0);
  if (o.item === 'powder') packet(g, hrr[0] + 6, hrr[1] - 8, .9);
  // 頭
  head(g, o, K, 0, hy, hr, mood, t);
  g.restore();
  return { head: [0, hy], hr, hand: hrr, handL: hl };
}
function head(g, o, K, x, y, r, mood, t) {
  const k = o.kind, faceCol = mood === 'cold' ? '#c9def0' : mood === 'hot' ? '#ffb39a' : K.skin;
  // 頭髮在後面的部分
  if (k === 'granny') { outlined(g, q => q.arc(x, y - r * .95, r * .38, 0, TAU), '#c9ccd6', 4); }
  if (k === 'lady') { outlined(g, q => q.arc(x, y - r * .9, r * .36, 0, TAU), '#2b2226', 4); outlined(g, q => q.arc(x + r * .32, y - r * 1.05, 9, 0, TAU), '#ff5a6e', 3); }
  if (k === 'farmer') { limbC(g, [[x + r * .5, y + r * .2], [x + r * .75, y + r * .9], [x + r * .62, y + r * 1.5]], 12, 7, '#2b2226', 3); }
  // 腫起來的臉頰
  if (mood === 'pain') outlined(g, q => q.arc(x + r * .62, y + r * .28, r * .42, 0, TAU), '#ffab8c', 4);
  outlined(g, q => q.ellipse(x, y, r, r * .95, 0, 0, TAU), faceCol, 4.5);
  if (mood === 'pain') { g.fillStyle = '#ffab8c'; g.beginPath(); g.arc(x + r * .62, y + r * .28, r * .42 - 4, 0, TAU); g.fill(); }
  // 頭髮
  const hair = k === 'granny' ? '#c9ccd6' : '#2b2226';
  if (k === 'mackay') { outlined(g, q => { q.moveTo(x - r * .98, y - r * .05); q.quadraticCurveTo(x - r * 1.05, y - r * 1.05, x, y - r * 1.02); q.quadraticCurveTo(x + r * 1.05, y - r * 1.05, x + r * .98, y - r * .05); q.quadraticCurveTo(x + r * .8, y - r * .55, x + r * .15, y - r * .6); q.quadraticCurveTo(x - r * .5, y - r * .45, x - r * .98, y - r * .05); q.closePath(); }, '#1f1a1c', 4); }
  else if (k === 'farmer') { g.fillStyle = '#e8b892'; g.beginPath(); g.ellipse(x, y - r * .55, r * .82, r * .4, 0, Math.PI, TAU); g.fill(); outlined(g, q => { q.moveTo(x - r * .95, y - r * .1); q.quadraticCurveTo(x - r, y - r * .5, x - r * .7, y - r * .55); q.lineTo(x + r * .7, y - r * .55); q.quadraticCurveTo(x + r, y - r * .5, x + r * .95, y - r * .1); q.quadraticCurveTo(x + r * .8, y - r * .35, x + r * .6, y - r * .38); q.lineTo(x - r * .6, y - r * .38); q.quadraticCurveTo(x - r * .8, y - r * .35, x - r * .95, y - r * .1); q.closePath(); }, hair, 3.5); }
  else if (k === 'kid' || k === 'boy') { outlined(g, q => { q.moveTo(x - r * .97, y); q.quadraticCurveTo(x - r * .9, y - r * 1.05, x, y - r * .98); q.quadraticCurveTo(x + r * .9, y - r * 1.05, x + r * .97, y); q.quadraticCurveTo(x + r * .6, y - r * .5, x + r * .2, y - r * .52); q.lineTo(x, y - r * .3); q.lineTo(x - r * .2, y - r * .52); q.quadraticCurveTo(x - r * .6, y - r * .5, x - r * .97, y); q.closePath(); }, hair, 4); if (k === 'kid') outlined(g, q => { q.moveTo(x, y - r * .95); q.quadraticCurveTo(x + 6, y - r * 1.4, x + 18, y - r * 1.3); q.quadraticCurveTo(x + 8, y - r * 1.2, x + 4, y - r * .95); q.closePath(); }, hair, 3); }
  else { outlined(g, q => { q.moveTo(x - r * .98, y + r * .1); q.quadraticCurveTo(x - r * 1.02, y - r * 1.05, x, y - r); q.quadraticCurveTo(x + r * 1.02, y - r * 1.05, x + r * .98, y + r * .1); q.quadraticCurveTo(x + r * .85, y - r * .45, x, y - r * .5); q.quadraticCurveTo(x - r * .85, y - r * .45, x - r * .98, y + r * .1); q.closePath(); }, hair, 4); }
  // 五官
  const lk = (o.look || 0) * 3.5, ey = y + r * .02;
  const eye = (ex) => {
    if (mood === 'happy') { g.strokeStyle = OL; g.lineWidth = 4; g.beginPath(); g.arc(ex, ey + 4, 8, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); return; }
    if (mood === 'pain' || mood === 'angry') { g.strokeStyle = OL; g.lineWidth = 4; g.beginPath(); g.moveTo(ex - 8, ey - (ex < x ? 4 : -2)); g.lineTo(ex + 8, ey + (ex < x ? -2 : -4) * -1); g.stroke(); if (mood === 'pain') { g.fillStyle = '#8fd3ff'; g.beginPath(); g.ellipse(ex + (ex < x ? -2 : 2), ey + 12 + (t * 20 % 10), 3, 5, 0, 0, TAU); g.fill(); } return; }
    outlined(g, q => q.ellipse(ex, ey, 7.5, 9.5, 0, 0, TAU), '#ffffff', 2.5); g.fillStyle = OL; g.beginPath(); g.arc(ex + lk, ey + 1.5, 4.6, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + lk - 1.6, ey - 1, 1.6, 0, TAU); g.fill();
  };
  eye(x - r * .36); eye(x + r * .36);
  if (k === 'granny') { g.strokeStyle = 'rgba(80,50,40,.45)'; g.lineWidth = 2; g.beginPath(); g.arc(x - r * .36, ey + 13, 6, .3, 2.8); g.arc(x + r * .36, ey + 13, 6, .3, 2.8); g.stroke(); }
  g.strokeStyle = hair === '#c9ccd6' ? '#8f93a3' : '#2b2226'; g.lineWidth = 4.5; g.beginPath();
  const br = mood === 'angry' ? 1 : mood === 'pain' || mood === 'cold' ? -1 : 0; g.moveTo(x - r * .52, ey - 16 - br * 3); g.lineTo(x - r * .2, ey - 16 + br * 3); g.moveTo(x + r * .2, ey - 16 + br * 3); g.lineTo(x + r * .52, ey - 16 - br * 3); g.stroke();
  g.fillStyle = 'rgba(255,120,110,.4)'; g.beginPath(); g.ellipse(x - r * .55, ey + 16, 9, 5, 0, 0, TAU); g.ellipse(x + r * .55, ey + 16, 9, 5, 0, 0, TAU); g.fill();
  g.fillStyle = SK2; g.beginPath(); g.ellipse(x, ey + 11, 4, 3, 0, 0, TAU); g.fill();
  // 鬍子（馬偕的大黑鬍子）
  if (k === 'mackay') { outlined(g, q => { q.moveTo(x - r * .9, y + r * .05); q.quadraticCurveTo(x - r * .95, y + r * 1.15, x - r * .2, y + r * 1.45); q.quadraticCurveTo(x, y + r * 1.62, x + r * .2, y + r * 1.45); q.quadraticCurveTo(x + r * .95, y + r * 1.15, x + r * .9, y + r * .05); q.quadraticCurveTo(x + r * .6, y + r * .55, x, y + r * .48); q.quadraticCurveTo(x - r * .6, y + r * .55, x - r * .9, y + r * .05); q.closePath(); }, '#1f1a1c', 4); g.strokeStyle = '#3c3236'; g.lineWidth = 2; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(x + i * 9, y + r * .7); g.quadraticCurveTo(x + i * 11, y + r * 1.05, x + i * 7, y + r * 1.3); g.stroke(); } }
  // 嘴
  const my = ey + (k === 'mackay' ? 24 : 26); g.strokeStyle = OL; g.lineWidth = 3.5;
  if (k === 'mackay') { outlined(g, q => { q.moveTo(x - 16, my - 4); q.quadraticCurveTo(x - 8, my - 10, x, my - 5); q.quadraticCurveTo(x + 8, my - 10, x + 16, my - 4); q.quadraticCurveTo(x, my + 2, x - 16, my - 4); }, '#1f1a1c', 2); if (mood === 'happy' || mood === 'talk') outlined(g, q => { q.moveTo(x - 9, my + 1); q.quadraticCurveTo(x, my + (mood === 'talk' ? 10 + Math.sin(t * 20) * 3 : 10), x + 9, my + 1); q.closePath(); }, '#c94a4a', 2.5); }
  else if (mood === 'happy') outlined(g, q => { q.moveTo(x - 13, my - 2); q.quadraticCurveTo(x, my + 16, x + 13, my - 2); q.closePath(); }, '#c94a4a', 3);
  else if (mood === 'pain') { g.beginPath(); g.moveTo(x - 12, my + 2); for (let i = 1; i <= 6; i++) g.lineTo(x - 12 + i * 4, my + 2 + (i % 2 ? -4 : 0)); g.stroke(); }
  else if (mood === 'cold') { outlined(g, q => q.rect(x - 11, my - 4, 22, 10), '#ffffff', 2.5); g.beginPath(); for (let i = 0; i < 5; i++) { g.moveTo(x - 11 + i * 5.5, my - 4); g.lineTo(x - 11 + i * 5.5, my + 6); } g.stroke(); }
  else if (mood === 'hot') { outlined(g, q => q.ellipse(x, my + 2, 8, 9, 0, 0, TAU), '#c94a4a', 3); outlined(g, q => q.ellipse(x, my + 9, 6, 5, 0, 0, TAU), '#ff8a9a', 2); }
  else if (mood === 'angry') { g.beginPath(); g.arc(x, my + 10, 10, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); }
  else { g.beginPath(); g.arc(x, my - 2, 9, .15 * Math.PI, .85 * Math.PI); g.stroke(); }
  // 牙痛的包頭布：從下巴繞到頭頂打結
  if (mood === 'pain' || o.bandage) { g.save(); g.lineWidth = 11; g.strokeStyle = OL; g.beginPath(); g.ellipse(x, y + r * .1, r * .98, r * 1.02, 0, Math.PI * .1, Math.PI * .9, false); g.stroke(); g.lineWidth = 6; g.strokeStyle = '#ffffff'; g.stroke(); g.restore();
    outlined(g, q => { q.moveTo(x - 4, y - r * .95); q.quadraticCurveTo(x - 24, y - r * 1.5, x - 10, y - r * 1.5); q.quadraticCurveTo(x - 2, y - r * 1.4, x, y - r * 1.02); q.quadraticCurveTo(x + 2, y - r * 1.4, x + 10, y - r * 1.5); q.quadraticCurveTo(x + 24, y - r * 1.5, x + 4, y - r * .95); q.closePath(); }, '#ffffff', 3); }
  // 發冷：冰屑；發熱：冒煙、流汗
  if (mood === 'cold') { for (let i = 0; i < 3; i++) { const a = -2.2 + i * .9; star(g, x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.2, 7, t * 2 + i, '#dff4ff'); } }
  if (mood === 'hot') { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 4; for (let i = 0; i < 3; i++) { const sx = x - 20 + i * 20, u = (t * 1.2 + i * .33) % 1; g.globalAlpha = 1 - u; g.beginPath(); g.moveTo(sx, y - r - 4 - u * 30); g.bezierCurveTo(sx - 8, y - r - 12 - u * 30, sx + 8, y - r - 20 - u * 30, sx, y - r - 28 - u * 30); g.stroke(); } g.globalAlpha = 1; outlined(g, q => { const sx = x + r * .9, sy = y - r * .3; q.moveTo(sx, sy - 8); q.quadraticCurveTo(sx + 6, sy + 2, sx, sy + 5); q.quadraticCurveTo(sx - 6, sy + 2, sx, sy - 8); }, '#8fd3ff', 2, '#2b6a99'); }
  // 斗笠
  if (k === 'farmer' && o.hat !== false) outlined(g, q => { q.moveTo(x - r * 1.3, y - r * .45); q.quadraticCurveTo(x, y - r * 1.75, x + r * 1.3, y - r * .45); q.quadraticCurveTo(x, y - r * .62, x - r * 1.3, y - r * .45); q.closePath(); }, '#e2c27a', 3.5);
}
function pliers(g, x, y, rot) { g.save(); g.translate(x, y); g.rotate(rot); outlined(g, q => { q.moveTo(-4, 0); q.lineTo(-7, 38); q.lineTo(-1, 38); q.lineTo(0, 4); q.closePath(); }, '#c6ccd8', 2.5); outlined(g, q => { q.moveTo(4, 0); q.lineTo(7, 38); q.lineTo(1, 38); q.lineTo(0, 4); q.closePath(); }, '#c6ccd8', 2.5); outlined(g, q => { q.moveTo(-5, 0); q.lineTo(-3, -22); q.lineTo(3, -22); q.lineTo(5, 0); q.closePath(); }, '#9aa3b5', 2.5); outlined(g, q => q.arc(0, 2, 4, 0, TAU), '#7a8296', 2); g.restore(); }
function packet(g, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); outlined(g, q => { q.moveTo(-16, -12); q.lineTo(16, -14); q.lineTo(18, 14); q.lineTo(-18, 16); q.closePath(); }, '#ffffff', 3); g.fillStyle = '#d8402e'; g.fillRect(-8, -8, 16, 18); g.fillStyle = '#fff'; g.font = `10px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('藥', 0, 1); g.restore(); }
function toothShape(g, x, y, s, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); outlined(g, q => { q.moveTo(-12, -10); q.quadraticCurveTo(-14, -18, -6, -18); q.quadraticCurveTo(0, -14, 6, -18); q.quadraticCurveTo(14, -18, 12, -10); q.quadraticCurveTo(10, 2, 8, 12); q.quadraticCurveTo(5, 16, 3, 8); q.lineTo(0, 2); q.lineTo(-3, 8); q.quadraticCurveTo(-5, 16, -8, 12); q.quadraticCurveTo(-10, 2, -12, -10); q.closePath(); }, '#ffffff', 2.5); g.fillStyle = '#e6eef8'; g.beginPath(); g.ellipse(4, -8, 4, 3, 0, 0, TAU); g.fill(); g.restore(); }
// 學堂的鐘
function bellIcon(g, x, y, s, sw) { g.save(); g.translate(x, y); g.rotate(sw); g.scale(s, s); outlined(g, q => { q.moveTo(-26, 18); q.quadraticCurveTo(-24, -26, 0, -28); q.quadraticCurveTo(24, -26, 26, 18); q.closePath(); }, '#ffc93a', 4); outlined(g, q => q.rect(-30, 16, 60, 9), '#e0a21b', 4); outlined(g, q => q.arc(0, 30, 7, 0, TAU), '#b07818', 3); outlined(g, q => q.arc(0, -32, 6, 0, TAU), '#e0a21b', 3); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(-10, -8, 5, 12, .2, 0, TAU); g.fill(); g.restore(); }
// ———— 背景：天空、觀音山、淡水河、廟、榕樹 ————
function bakeBG(w, h, s, gy, q) {
  const [c, g] = canvas(w * q, h * q); g.scale(q, q);
  const sk = g.createLinearGradient(0, 0, 0, gy); sk.addColorStop(0, '#6cc4ff'); sk.addColorStop(1, '#d6f1ff'); g.fillStyle = sk; g.fillRect(0, 0, w, h);
  const ry = gy - 190 * s;                                  // 對岸
  // 觀音山：躺著的觀音
  const mtn = x => { const u = x / w; return ry - (70 + 60 * Math.exp(-Math.pow((u - .62) / .07, 2)) + 90 * Math.exp(-Math.pow((u - .78) / .1, 2)) + 46 * Math.exp(-Math.pow((u - .46) / .1, 2)) + 20 * Math.sin(u * 14)) * s; };
  outlined(g, q => { q.moveTo(-10, ry + 10); for (let x = -10; x <= w + 10; x += 8) q.lineTo(x, mtn(x)); q.lineTo(w + 10, ry + 10); q.closePath(); }, '#6fae92', 3 * s, '#3f6f5a');
  g.save(); g.beginPath(); for (let x = -10; x <= w + 10; x += 8) x === -10 ? g.moveTo(x, mtn(x)) : g.lineTo(x, mtn(x)); g.lineTo(w + 10, ry + 10); g.lineTo(-10, ry + 10); g.closePath(); g.clip(); g.fillStyle = '#5a9a7e'; for (let x = 0; x < w; x += 7) { const sl = mtn(x + 7) - mtn(x); if (sl > .3) g.fillRect(x, mtn(x) + 6 * s, 7.5, h); } g.restore();
  for (let i = 0; i < 18; i++) { const x = (i / 18 + hash(i) * .04) * w, y = mtn(x) + (14 + hash(i + 3) * 30) * s; roundTree(g, x, y, s * .55, { leaf: '#4f9a6f', leaf2: '#6fbe8c', tol: '#2f5d47', treeLw: 2 }); }
  g.fillStyle = '#e9e1c6'; g.fillRect(0, ry, w, 10 * s);
  // 河
  const rv = g.createLinearGradient(0, ry + 8 * s, 0, gy - 60 * s); rv.addColorStop(0, '#5ec8ff'); rv.addColorStop(1, '#3a9ee6'); g.fillStyle = rv; g.fillRect(0, ry + 8 * s, w, gy - 60 * s - ry);
  // 這一岸：石板廣場
  const sq = g.createLinearGradient(0, gy - 66 * s, 0, h); sq.addColorStop(0, '#e8d3a8'); sq.addColorStop(1, '#d4b884'); g.fillStyle = sq; g.fillRect(0, gy - 66 * s, w, h);
  g.strokeStyle = OL; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(0, gy - 66 * s); g.lineTo(w, gy - 66 * s); g.stroke();
  g.strokeStyle = 'rgba(140,105,60,.35)'; g.lineWidth = 2; for (let r = 0; r < 8; r++) { const y = gy - 40 * s + r * r * 9 * s; if (y > h) break; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = (r % 2) * 40 * s; x < w; x += 80 * s * (1 + r * .25)) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + (r * 2 + 6) * 9 * s * .5); g.stroke(); } }
  // 廟（左後方）：紅牆、燕尾脊
  const tx = w * .2, tw = 330 * s, ty = gy - 66 * s;
  outlined(g, qq => qq.rect(tx - tw / 2, ty - 150 * s, tw, 150 * s), '#d8513a', 3.5 * s);
  g.fillStyle = '#b8402c'; g.fillRect(tx - tw / 2 + 4, ty - 150 * s + 4, tw * .14, 150 * s - 8); g.fillRect(tx + tw / 2 - tw * .14 - 4, ty - 150 * s + 4, tw * .14, 150 * s - 8);
  outlined(g, qq => qq.rect(tx - 48 * s, ty - 112 * s, 96 * s, 112 * s), '#7a2a1c', 3 * s); g.fillStyle = '#ffd25a'; g.beginPath(); g.arc(tx - 14 * s, ty - 54 * s, 4 * s, 0, TAU); g.arc(tx + 14 * s, ty - 54 * s, 4 * s, 0, TAU); g.fill(); g.strokeStyle = '#4a170e'; g.lineWidth = 2 * s; g.beginPath(); g.moveTo(tx, ty - 112 * s); g.lineTo(tx, ty); g.stroke();
  for (const d of [-1, 1]) { outlined(g, qq => qq.rect(tx + d * 92 * s - 9 * s, ty - 140 * s, 18 * s, 140 * s), '#c0392b', 3 * s); outlined(g, qq => qq.rect(tx + d * 92 * s - 14 * s, ty - 10 * s, 28 * s, 10 * s), '#8a8a8a', 2.5 * s); }
  // 屋頂：兩端翹起來
  outlined(g, qq => { const y0 = ty - 150 * s; qq.moveTo(tx - tw / 2 - 40 * s, y0 + 6 * s); qq.quadraticCurveTo(tx, y0 - 26 * s, tx + tw / 2 + 40 * s, y0 + 6 * s); qq.lineTo(tx + tw / 2 + 20 * s, y0 - 22 * s); qq.quadraticCurveTo(tx, y0 - 50 * s, tx - tw / 2 - 20 * s, y0 - 22 * s); qq.closePath(); }, '#3f8f6a', 3.5 * s);
  outlined(g, qq => { const y0 = ty - 172 * s; qq.moveTo(tx - tw / 2 - 26 * s, y0); qq.quadraticCurveTo(tx, y0 - 22 * s, tx + tw / 2 + 26 * s, y0); qq.quadraticCurveTo(tx + tw / 2 + 56 * s, y0 - 26 * s, tx + tw / 2 + 64 * s, y0 - 52 * s); qq.quadraticCurveTo(tx + tw / 2 + 40 * s, y0 - 30 * s, tx + tw / 2 + 20 * s, y0 - 18 * s); qq.quadraticCurveTo(tx, y0 - 38 * s, tx - tw / 2 - 20 * s, y0 - 18 * s); qq.quadraticCurveTo(tx - tw / 2 - 40 * s, y0 - 30 * s, tx - tw / 2 - 64 * s, y0 - 52 * s); qq.quadraticCurveTo(tx - tw / 2 - 56 * s, y0 - 26 * s, tx - tw / 2 - 26 * s, y0); qq.closePath(); }, '#e8a838', 3.5 * s);
  outlined(g, qq => qq.roundRect(tx - 60 * s, ty - 146 * s, 120 * s, 26 * s, 4 * s), '#1f3a5f', 2.5 * s); g.strokeStyle = '#ffd25a'; g.lineWidth = 2 * s; g.strokeRect(tx - 54 * s, ty - 141 * s, 108 * s, 16 * s);
  // 燈籠
  for (const d of [-1, 1]) { const lx = tx + d * 58 * s, ly = ty - 108 * s; g.strokeStyle = OL; g.lineWidth = 2; g.beginPath(); g.moveTo(lx, ly - 18 * s); g.lineTo(lx, ly - 10 * s); g.stroke(); outlined(g, qq => qq.ellipse(lx, ly + 4 * s, 13 * s, 16 * s, 0, 0, TAU), '#ff5a3c', 2.5 * s); g.fillStyle = '#ffd25a'; g.fillRect(lx - 7 * s, ly - 13 * s, 14 * s, 4 * s); g.fillRect(lx - 7 * s, ly + 18 * s, 14 * s, 4 * s); }
  // 榕樹（右邊）
  const bx = w * .9, by = gy - 66 * s; limbC(g, [[bx, by + 4 * s], [bx + 6 * s, by - 100 * s], [bx - 10 * s, by - 190 * s]], 46 * s, 30 * s, '#8a5a34', 3.5 * s);
  for (let i = 0; i < 7; i++) { const a = -Math.PI + i * .5, rr = 110 * s; blob(g, bx + Math.cos(a) * rr * .9, by - 210 * s + Math.sin(a) * rr * .45, 70 * s, 52 * s, 5, i * 3, i % 2 ? '#4fa04a' : '#5fb456', 3.5 * s, '#2f5d2a'); }
  g.strokeStyle = '#7a4f2c'; g.lineWidth = 2.5 * s; for (let i = 0; i < 6; i++) { const x = bx - 90 * s + i * 34 * s; g.beginPath(); g.moveTo(x, by - 170 * s); g.quadraticCurveTo(x + 4 * s, by - 100 * s, x - 2 * s, by - 60 * s - hash(i) * 40 * s); g.stroke(); }
  return c;
}
// 中式帆船
function junk(g, x, y, s, t) { g.save(); g.translate(x, y + Math.sin(t * 2) * 2 * s); g.scale(s, s); outlined(g, q => { q.moveTo(-60, 0); q.quadraticCurveTo(-70, -16, -76, -20); q.lineTo(76, -24); q.quadraticCurveTo(70, -10, 56, 6); q.closePath(); }, '#8a5a34', 3); g.strokeStyle = OL; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -20); g.lineTo(0, -120); g.stroke(); outlined(g, q => { q.moveTo(4, -116); q.quadraticCurveTo(46, -110, 52, -30); q.lineTo(4, -30); q.closePath(); }, '#e8573f', 3); g.strokeStyle = 'rgba(120,30,20,.5)'; g.lineWidth = 2; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(4, -116 + i * 17); g.lineTo(46 + (i < 3 ? -6 : 0), -112 + i * 17); g.stroke(); } g.restore(); }
