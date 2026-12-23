// ———— 八田與一與嘉南大圳：卡通動畫風。從烏山頭水庫挖水道，把水送到嘉南平原的每一塊乾田 ————
MUS = { notes: [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3], mel: [2, 3, 4, -1, 4, 5, 4, 3, 2, -1, 1, 2, 3, -1, -1, -1, 4, 5, 6, -1, 7, 6, 5, 4, 3, -1, 2, 3, 1, -1, -1, -1], step: .19, fast: .14, voice: 'pluck', beat: 4, extra(st, t, h) { if (st % 4 === 2) osc(h ? 196 : 130.8, t, .08, .05, 'triangle', 120); } };
const DAY = { solo: 150, race: 120, duel: 90 }, SPAN = 12;
const WW = 560, STEP = 8, V0 = 112, LAT = 340, REACH = 56, REACH2 = 130;
const CROP = ['水稻', '甘蔗', '雜糧'];
const sfx = {
  dig() { if (!AC || G.st !== 'play' || !gate('dg', 260)) return; const t = NOW(); hiss(t, .09, .025, 600, 1.5, 'lowpass', 300, .02); osc(70 + Math.random() * 20, t, .08, .03, 'square', 55); },
  splash(k) { if (!AC || G.st !== 'play') return; const t = NOW(); hiss(t, .35, .09, 2200, 1, 'bandpass', 900, .2); [659.3, 784, 987.8].forEach((f, i) => osc(f * (1 + (k % 3) * .06), t + .08 + i * .06, .18, .07, 'triangle', f)); },
  bump() { if (!AC || G.st !== 'play') return; const t = NOW(); osc(110, t, .25, .22, 'sawtooth', 60); hiss(t, .2, .12, 900, 1); },
  boost() { if (!AC) return; const t = NOW(); [523.3, 659.3, 784, 1046.5].forEach((f, i) => osc(f, t + i * .07, .25, .1, 'triangle', f)); hiss(t + .1, .6, .05, 3000, 1, 'highpass', 2000, .3); },
  horn() { if (!AC) return; const t = NOW(); osc(392, t, .35, .12, 'square', 392); osc(523.3, t + .38, .45, .12, 'square', 523.3); },
  wind() { if (!AC) return; const t = NOW(); hiss(t, 3.8, .1, 700, .6, 'bandpass', 400, .5); },
  cheer() { if (!AC) return; const t = NOW(); [523.3, 659.3, 784, 1046.5, 784, 1046.5].forEach((f, i) => osc(f, t + i * .09, .25, .1, 'triangle', f)); }
};
// ———— 地面花紋（無縫，四邊都接得起來） ————
function groundTile(q) {
  const P = 240, [c, g] = canvas(P * q, P * q); g.scale(q, q); g.fillStyle = '#cfe39a'; g.fillRect(0, 0, P, P); const R = mulberry(41);
  for (let i = 0; i < 26; i++) { const x = R() * P, y = R() * P, r = 10 + R() * 26, col = R() < .5 ? 'rgba(160,200,110,.35)' : 'rgba(230,240,170,.35)'; for (const ox of [-P, 0, P]) for (const oy of [-P, 0, P]) { g.fillStyle = col; g.beginPath(); g.ellipse(x + ox, y + oy, r, r * .7, 0, 0, TAU); g.fill(); } }
  g.strokeStyle = 'rgba(95,150,70,.55)'; g.lineWidth = 2; g.lineCap = 'round';
  for (let i = 0; i < 34; i++) { const x = R() * P, y = R() * P; for (const ox of [-P, 0, P]) for (const oy of [-P, 0, P]) { g.beginPath(); g.moveTo(x + ox - 4, y + oy + 4); g.lineTo(x + ox - 6, y + oy - 3); g.moveTo(x + ox, y + oy + 4); g.lineTo(x + ox, y + oy - 5); g.moveTo(x + ox + 4, y + oy + 4); g.lineTo(x + ox + 6, y + oy - 3); g.stroke(); } }
  return { c, q, P };
}
// ———— 田 ————
function fieldPath(f) { return q => q.roundRect(f.x, f.y, f.w, f.h, 12); }
function drawField(g, f, t) {
  const u = f.u || 0, lw = 3;
  outlined(g, fieldPath(f), '#e7c98f', lw);
  g.save(); g.beginPath(); g.roundRect(f.x + 6, f.y + 6, f.w - 12, f.h - 12, 8); g.clip();
  g.fillStyle = f.miss ? '#c99a5c' : '#d6ab6b'; g.fillRect(f.x, f.y, f.w, f.h);
  // 乾裂的紋路
  g.strokeStyle = f.miss ? 'rgba(90,55,25,.6)' : 'rgba(110,70,35,.45)'; g.lineWidth = f.miss ? 2.4 : 1.8; g.lineCap = g.lineJoin = 'round';
  for (const cr of f.cracks) { g.beginPath(); cr.forEach(([x, y], i) => i ? g.lineTo(f.x + x * f.w, f.y + y * f.h) : g.moveTo(f.x + x * f.w, f.y + y * f.h)); g.stroke(); }
  if (u > 0) {
    // 水從靠近水道那一邊流進來
    const k = eo(clamp(u * 1.6)), from = f.side < 0 ? f.x : f.x + f.w, w = f.w * k;
    g.fillStyle = '#86d4f2'; g.fillRect(f.side < 0 ? from : from - w, f.y, w, f.h);
    g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 4; i++) { const yy = f.y + f.h * (.2 + i * .2); g.fillRect(f.side < 0 ? from : from - w, yy + Math.sin(t * 3 + i) * 2, w, 2); }
    const gk = clamp((u - .45) / .55); if (gk > 0) crops(g, f, ss(gk), t);
  }
  g.restore();
  // 田埂
  g.strokeStyle = 'rgba(255,240,200,.7)'; g.lineWidth = 3; g.beginPath(); g.roundRect(f.x + 5, f.y + 5, f.w - 10, f.h - 10, 8); g.stroke();
}
function crops(g, f, k, t) {
  const type = f.crop, sp = type === 1 ? 20 : 17, nx = Math.max(2, Math.floor((f.w - 20) / sp)), ny = Math.max(2, Math.floor((f.h - 20) / sp)), x0 = f.x + (f.w - (nx - 1) * sp) / 2, y0 = f.y + (f.h - (ny - 1) * sp) / 2;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * sp, y = y0 + j * sp, sw = Math.sin(t * 2.2 + i * .7 + j * .4) * 1.5, z = k;
    if (type === 0) { g.strokeStyle = '#3f9a2e'; g.lineWidth = 2.4; g.lineCap = 'round'; for (const a of [-.5, 0, .5]) { g.beginPath(); g.moveTo(x, y + 3); g.lineTo(x + Math.sin(a) * 7 * z + sw, y + 3 - Math.cos(a) * 9 * z); g.stroke(); } g.strokeStyle = '#7fd35a'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y + 3); g.lineTo(x + sw * .6, y + 3 - 8 * z); g.stroke(); }
    else if (type === 1) { g.fillStyle = 'rgba(40,90,30,.3)'; g.beginPath(); g.ellipse(x + 2, y + 4, 7 * z, 4 * z, 0, 0, TAU); g.fill(); g.fillStyle = '#2f7d2a'; g.strokeStyle = OL; g.lineWidth = 1.5; for (let a = 0; a < 5; a++) { const an = a / 5 * TAU + .3; g.beginPath(); g.ellipse(x + Math.cos(an) * 5 * z + sw * .5, y + Math.sin(an) * 5 * z, 6 * z, 2.6 * z, an, 0, TAU); g.fill(); g.stroke(); } g.fillStyle = '#9be06a'; g.beginPath(); g.arc(x + sw * .5, y, 2.6 * z, 0, TAU); g.fill(); }
    else { g.fillStyle = '#e0a93a'; g.strokeStyle = '#9a6a1e'; g.lineWidth = 1.2; for (let a = 0; a < 3; a++) { g.beginPath(); g.ellipse(x - 4 + a * 4 + sw * .4, y - 2 + (a % 2) * 3, 3.2 * z, 4.6 * z, .3 * (a - 1), 0, TAU); g.fill(); g.stroke(); } g.fillStyle = '#ffe48a'; g.beginPath(); g.arc(x + sw * .4, y - 3, 1.6 * z, 0, TAU); g.fill(); }
  }
}
// ———— 山丘、村子、樹 ————
function treeTop(g, x, y, r, seed) { g.fillStyle = 'rgba(40,80,30,.28)'; g.beginPath(); g.ellipse(x + r * .25, y + r * .35, r, r * .8, 0, 0, TAU); g.fill(); blob(g, x, y, r, r, 5, seed, '#4f9e3c', 2.5); g.fillStyle = '#7cc65a'; g.beginPath(); g.ellipse(x - r * .25, y - r * .25, r * .45, r * .35, -.5, 0, TAU); g.fill(); }
function drawHill(g, h) {
  g.fillStyle = 'rgba(60,90,40,.25)'; g.beginPath(); g.ellipse(h.x + 10, h.y + 14, h.r * 1.05, h.r * .95, 0, 0, TAU); g.fill();
  blob(g, h.x, h.y, h.r, h.r * .92, 4, h.seed, '#5fae47', 3.5); blob(g, h.x - h.r * .12, h.y - h.r * .14, h.r * .68, h.r * .6, 3, h.seed + 2, '#7cc65a', 0); blob(g, h.x - h.r * .22, h.y - h.r * .26, h.r * .32, h.r * .26, 3, h.seed + 4, '#9bd877', 0);
  const R = mulberry(h.seed * 99 | 0); for (let i = 0; i < h.trees; i++) { const a = R() * TAU, d = R() * h.r * .55; treeTop(g, h.x + Math.cos(a) * d, h.y + Math.sin(a) * d * .9, 11 + R() * 6, h.seed + i); }
}
function roof(g, x, y, w, h, col, col2) { g.fillStyle = 'rgba(50,40,30,.28)'; g.fillRect(x + 5, y + 6, w, h); outlined(g, q => q.rect(x, y, w, h), col, 3); g.fillStyle = col2; g.fillRect(x, y + h / 2, w, h / 2); g.strokeStyle = OL; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2); g.stroke(); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 1.5; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(x + w * i / 5, y + 2); g.lineTo(x + w * i / 5, y + h - 2); g.stroke(); } }
function drawVillage(g, h) {
  g.fillStyle = 'rgba(120,90,50,.25)'; g.beginPath(); g.ellipse(h.x, h.y, h.r * 1.05, h.r * .8, 0, 0, TAU); g.fill();
  outlined(g, q => q.ellipse(h.x, h.y, h.r * .95, h.r * .72, 0, 0, TAU), '#e3c89a', 2.5);
  roof(g, h.x - 40, h.y - 30, 46, 30, '#d8573f', '#b5412e'); roof(g, h.x + 4, h.y - 6, 40, 28, '#c9663c', '#a64e2b'); roof(g, h.x - 34, h.y + 8, 30, 22, '#d8573f', '#b5412e');
  treeTop(g, h.x + 34, h.y - 26, 12, h.seed); treeTop(g, h.x - 52, h.y + 18, 10, h.seed + 1);
}
// ———— 烏山頭水庫（水道的起點） ————
function drawReservoir(g, t) {
  const cx = WW / 2;
  blob(g, cx - 260, -300, 170, 150, 4, 3, '#5fae47', 3.5); blob(g, cx + 270, -320, 180, 160, 4, 7, '#5fae47', 3.5); blob(g, cx - 330, -60, 120, 110, 3, 9, '#6cbb52', 3.5); blob(g, cx + 340, -70, 120, 100, 3, 11, '#6cbb52', 3.5);
  outlined(g, q => { q.moveTo(cx - 250, -46); q.bezierCurveTo(cx - 330, -200, cx - 200, -470, cx, -460); q.bezierCurveTo(cx + 200, -470, cx + 330, -200, cx + 250, -46); q.closePath(); }, '#4aa8e8', 4);
  g.save(); g.beginPath(); g.moveTo(cx - 250, -46); g.bezierCurveTo(cx - 330, -200, cx - 200, -470, cx, -460); g.bezierCurveTo(cx + 200, -470, cx + 330, -200, cx + 250, -46); g.closePath(); g.clip();
  g.fillStyle = '#6cc0f2'; g.beginPath(); g.ellipse(cx - 40, -280, 180, 110, -.2, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3; g.lineCap = 'round'; for (let i = 0; i < 16; i++) { const x = cx - 220 + hash(i) * 440, y = -420 + hash(i + 9) * 340 + Math.sin(t + i) * 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 18, y); g.stroke(); }
  g.restore();
  [[-300, -380], [-240, -200], [290, -400], [230, -180], [-360, -120], [380, -140]].forEach(([dx, dy], i) => treeTop(g, cx + dx, dy, 16, i + 20));
  // 堤防
  outlined(g, q => { q.moveTo(cx - 270, -60); q.quadraticCurveTo(cx, -20, cx + 270, -60); q.lineTo(cx + 270, -34); q.quadraticCurveTo(cx, 6, cx - 270, -34); q.closePath(); }, '#b8b0a2', 3.5);
  g.strokeStyle = 'rgba(80,70,60,.35)'; g.lineWidth = 2; for (let i = -5; i <= 5; i++) { const x = cx + i * 46; g.beginPath(); g.moveTo(x, -46 + Math.abs(i) * 1.6 - 12); g.lineTo(x, -24 + Math.abs(i) * 1.6 - 10); g.stroke(); }
  // 招牌
  sign(g, cx + 150, -110, 1, '烏山頭水庫');
}
function sign(g, x, y, k, text) {
  g.save(); g.translate(x, y); g.scale(k, k); g.font = `26px ${FONT}`; const w = g.measureText(text).width + 34;
  g.fillStyle = '#7a5230'; g.fillRect(-w / 2 + 14, 10, 7, 34); g.fillRect(w / 2 - 21, 10, 7, 34);
  outlined(g, q => q.roundRect(-w / 2, -24, w, 44, 8), '#f4d99a', 3.5); g.fillStyle = '#3b2416'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, -1); g.restore();
}
// ———— 挖土機（從上面往下看，車頭朝 +y） ————
function digger(g, t, dig, boost) {
  const sh = Math.sin(t * 30) * .8;
  g.fillStyle = 'rgba(40,40,30,.3)'; g.beginPath(); g.ellipse(6, 8, 34, 40, 0, 0, TAU); g.fill();
  for (const sx of [-1, 1]) { outlined(g, q => q.roundRect(sx * 25 - 8, -30, 16, 54, 7), '#3d3d48', 3); g.strokeStyle = '#6d6d7c'; g.lineWidth = 2; for (let i = 0; i < 7; i++) { const yy = -28 + ((i * 8 + t * 60 * dig) % 52); g.beginPath(); g.moveTo(sx * 25 - 6, yy); g.lineTo(sx * 25 + 6, yy); g.stroke(); } }
  // 手臂和鏟斗（一伸一縮在挖）
  const ext = 26 + Math.sin(t * 9) * 6 * dig;
  limbC(g, [[0, 6], [0, 6 + ext * .55], [0, 6 + ext]], 13, 10, '#ff8a2a', 3);
  outlined(g, q => { q.moveTo(-15, 4 + ext); q.lineTo(15, 4 + ext); q.quadraticCurveTo(16, 22 + ext, 0, 24 + ext); q.quadraticCurveTo(-16, 22 + ext, -15, 4 + ext); q.closePath(); }, '#8d8f99', 3);
  g.fillStyle = '#5a5c66'; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 6 - 2.5, 22 + ext); g.lineTo(i * 6 + 2.5, 22 + ext); g.lineTo(i * 6, 28 + ext); g.closePath(); g.fill(); }
  // 車身
  g.save(); g.translate(sh * .4, 0);
  outlined(g, q => q.roundRect(-20, -24, 40, 40, 9), boost ? '#ffe04a' : '#ffc93c', 3.5);
  g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.roundRect(-16, -21, 14, 34, 6); g.fill();
  outlined(g, q => q.roundRect(-14, -22, 28, 18, 5), '#e2a52a', 3);
  g.fillStyle = '#7fd0ff'; g.beginPath(); g.roundRect(-10, -19, 20, 9, 3); g.fill(); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(-7, -18, 5, 6);
  outlined(g, q => q.arc(11, 6, 6, 0, TAU), '#4a4a55', 3); g.fillStyle = '#2a2a30'; g.beginPath(); g.arc(11, 6, 3, 0, TAU); g.fill();
  g.restore();
}
// ———— 八田與一（正面 Q 版，標題和結尾用） ————
function hatta(g, t, mood, wave) {
  const bob = Math.sin(t * 2.4) * 1.5; g.lineCap = g.lineJoin = 'round';
  // 腿
  for (const s of [-1, 1]) { limbC(g, [[s * 13, -74], [s * 14, -40], [s * 14, -8]], 21, 18, '#7a6a4c', 3.5); outlined(g, q => q.ellipse(s * 17, -6, 14, 8, 0, 0, TAU), '#3a2a20', 3.5); }
  // 身體
  const torso = q => { q.moveTo(-30, -150 + bob); q.quadraticCurveTo(-42, -110, -38, -70); q.lineTo(38, -70); q.quadraticCurveTo(42, -110, 30, -150 + bob); q.quadraticCurveTo(0, -158 + bob, -30, -150 + bob); q.closePath(); };
  outlined(g, torso, '#c9a86a', 4); g.save(); g.beginPath(); torso(g); g.clip(); g.fillStyle = '#b08f54'; g.fillRect(10, -170, 40, 110); g.fillStyle = '#f4f0e4'; g.beginPath(); g.moveTo(-10, -152 + bob); g.lineTo(10, -152 + bob); g.lineTo(0, -128 + bob); g.closePath(); g.fill();
  g.fillStyle = '#6a4a2a'; g.fillRect(-40, -84, 80, 8); g.strokeStyle = 'rgba(80,60,30,.6)'; g.lineWidth = 2; g.strokeRect(-26, -122, 16, 14); g.restore();
  // 手：左手拿設計圖，右手揮手
  limbC(g, [[-30, -140 + bob], [-44, -112], [-30, -94]], 17, 14, '#c9a86a', 3.5); outlined(g, q => q.arc(-28, -92, 9, 0, TAU), '#f2c49b', 3.5);
  g.save(); g.translate(-30, -96); g.rotate(-.5); outlined(g, q => q.roundRect(-8, -34, 16, 56, 6), '#e8f2ff', 3); g.strokeStyle = '#3f7fc0'; g.lineWidth = 2; g.beginPath(); g.moveTo(-3, -28); g.lineTo(-3, 16); g.moveTo(3, -28); g.lineTo(3, 16); g.stroke(); g.restore();
  const wa = wave ? -2.3 + Math.sin(t * 9) * .35 : .25;
  const ex = 30 + Math.sin(wa) * 26 + 4, ey = -138 + bob + Math.cos(wa) * 26, hx = ex + Math.sin(wa * 1.1) * 22, hy = ey + Math.cos(wa * 1.1) * 22;
  limbC(g, [[30, -140 + bob], [ex, ey], [hx, hy]], 17, 14, '#c9a86a', 3.5); outlined(g, q => q.arc(hx, hy, 9, 0, TAU), '#f2c49b', 3.5);
  // 頭
  const y = -196 + bob, r = 50;
  outlined(g, q => q.ellipse(0, y, r, r * .95, 0, 0, TAU), '#f2c49b', 4.5);
  outlined(g, q => { q.moveTo(-r * .98, y - r * .05); q.quadraticCurveTo(-r * 1.02, y - r * .95, 0, y - r * .98); q.quadraticCurveTo(r * 1.02, y - r * .95, r * .98, y - r * .05); q.quadraticCurveTo(r * .7, y - r * .5, 0, y - r * .5); q.quadraticCurveTo(-r * .7, y - r * .5, -r * .98, y - r * .05); q.closePath(); }, '#2b2226', 4);
  // 工作帽
  outlined(g, q => { q.moveTo(-r * .95, y - r * .45); q.quadraticCurveTo(-r * .9, y - r * 1.25, 0, y - r * 1.22); q.quadraticCurveTo(r * .9, y - r * 1.25, r * .95, y - r * .45); q.closePath(); }, '#d9c08a', 4);
  outlined(g, q => q.ellipse(0, y - r * .46, r * 1.08, r * .2, 0, 0, TAU), '#c4a56a', 4); g.fillStyle = '#8a6a3a'; g.fillRect(-r * .9, y - r * .66, r * 1.8, 7);
  // 臉
  g.fillStyle = '#2b2226';
  if (mood === 'happy') { g.lineWidth = 4; g.strokeStyle = '#2b2226'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 18, y + 4, 8, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } }
  else for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 18, y + 2, 6.5, 8.5, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(s * 18 + 2, y - 1, 2.6, 0, TAU); g.fill(); g.fillStyle = '#2b2226'; }
  g.fillStyle = 'rgba(255,120,110,.45)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 30, y + 18, 9, 5.5, 0, 0, TAU); g.fill(); }
  g.fillStyle = '#d98a6a'; g.beginPath(); g.arc(0, y + 12, 3.5, 0, TAU); g.fill();
  outlined(g, q => { q.moveTo(-12, y + 24); q.quadraticCurveTo(0, y + 38, 12, y + 24); q.closePath(); }, '#c0504a', 2.5);
}
// 田裡的農夫（從上面看：斗笠）
function farmerTop(g, x, y, t, wave) {
  const j = wave ? Math.abs(Math.sin(t * 8)) * -4 : 0; g.fillStyle = 'rgba(40,40,30,.25)'; g.beginPath(); g.ellipse(x + 3, y + 4, 10, 8, 0, 0, TAU); g.fill();
  if (wave) { g.strokeStyle = '#f2c49b'; g.lineWidth = 3.5; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 6, y + j); g.lineTo(x + s * 13, y - 8 + j + Math.sin(t * 10 + s) * 3); g.stroke(); } }
  outlined(g, q => q.arc(x, y + j, 10, 0, TAU), '#f0d58a', 2.5); g.strokeStyle = 'rgba(150,110,40,.6)'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y + j, 6, 0, TAU); g.stroke(); g.fillStyle = '#b08a3a'; g.beginPath(); g.arc(x, y + j, 2, 0, TAU); g.fill();
}
// 工程難關的看板
function hardSign(g, x, y, k, t, text) {
  g.save(); g.translate(x, y); g.scale(k, k); g.rotate(Math.sin(t * 6) * .04);
  g.fillStyle = '#7a5230'; g.fillRect(-60, 30, 10, 60); g.fillRect(50, 30, 10, 60);
  outlined(g, q => q.roundRect(-130, -50, 260, 92, 12), '#ffd34a', 4);
  g.save(); g.beginPath(); g.roundRect(-126, -46, 252, 84, 10); g.clip(); g.fillStyle = '#3b2416'; for (let i = -8; i < 8; i++) { g.beginPath(); g.moveTo(i * 36, -50); g.lineTo(i * 36 + 18, -50); g.lineTo(i * 36 - 2, -36); g.lineTo(i * 36 - 20, -36); g.closePath(); g.fill(); g.beginPath(); g.moveTo(i * 36, 42); g.lineTo(i * 36 + 18, 42); g.lineTo(i * 36 + 38, 28); g.lineTo(i * 36 + 20, 28); g.closePath(); g.fill(); } g.restore();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#c0301e'; g.font = `38px ${FONT}`; g.fillText('工程難關', 0, -10);
  g.font = `20px ${FONT}`; g.fillStyle = '#3b2416'; g.fillText(text, 0, 18); g.restore();
}
