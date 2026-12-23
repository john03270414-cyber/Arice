// ———— 草船借箭：卡通動畫風。大霧的夜裡，諸葛亮拖著草船到曹營前接箭 ————
MUS = { notes: [220, 246.9, 293.7, 329.6, 370, 440, 493.9, 587.3], mel: [5, -1, 4, 3, 2, -1, 3, -1, 4, 5, 7, -1, 6, 5, -1, -1, 3, -1, 2, 1, 0, -1, 1, -1, 2, 3, 2, -1, 1, -1, -1, -1], step: .22, fast: .15, voice: 'pluck', beat: 4, extra(st, t, h) { if (st % 4 === 0) osc(h ? 98 : 73.4, t, .25, .12, 'sine', 60); } };
const DAY = { solo: 150, race: 120, duel: 90 };
const WW = 1000, CAP = 38, PER = 66, BL = 190;   // 世界寬、一邊插得下的箭、一枝畫出來的箭代表幾枝、船身半長
// 生圖工具畫的圖（games/boat/img/，打包時內嵌）；讀不到就用程式畫的
const IM = {};
function loadImgs() { return Promise.all(Object.keys(IMGS).map(k => new Promise(r => { const i = new Image(); i.onload = () => { IM[k] = i; r(); }; i.onerror = () => r(); i.src = IMGS[k]; }))); }
function cover(g, img, x, y, w, h, ay = .5) { const k = Math.max(w / img.width, h / img.height), dw = img.width * k, dh = img.height * k; g.drawImage(img, x + (w - dw) / 2, y + (h - dh) * ay, dw, dh); }
function cutout(g, img, x, bottom, h) { const w = img.width * h / img.height; g.drawImage(img, x - w / 2, bottom - h, w, h); }
const sfx = {
  twang() { if (!AC || G.st !== 'play' || !gate('tw', 70)) return; const t = NOW(); osc(180 + Math.random() * 60, t, .12, .05, 'triangle', 90); },
  thunk() { if (!AC || !gate('th', 45)) return; const t = NOW(); osc(120 + Math.random() * 40, t, .08, .14, 'square', 70); hiss(t, .05, .08, 1800, 2); },
  clack() { if (!AC || !gate('cl', 60)) return; const t = NOW(); osc(900, t, .05, .06, 'square', 600); },
  splash() { if (!AC || !gate('sp', 90)) return; const t = NOW(); hiss(t, .25, .05, 1400, 1, 'bandpass', 700, .15); },
  creak() { if (!AC) return; const t = NOW(); osc(140, t, .45, .1, 'sawtooth', 210); hiss(t, .4, .04, 600, 1); },
  full() { if (!AC) return; const t = NOW(); [392, 523.3, 659.3, 784].forEach((f, i) => osc(f, t + i * .08, .3, .12, 'triangle', f)); },
  volley() { if (!AC || G.st !== 'play') return; const t = NOW(); hiss(t, .5, .06, 3000, 1, 'highpass', 1500, .3); },
  gong(v = .6) { if (!AC) return; const t = NOW(); [1, 1.48, 2.1].forEach((k, j) => osc(110 * k, t, 2.2 - j * .4, v * .14 / (1 + j), 'sine', 108 * k)); },
  cheer() { if (!AC) return; const t = NOW(); hiss(t, 1.4, .09, 1600, .7, 'bandpass', 900, .5); [523.3, 659.3, 784, 1046.5].forEach((f, i) => osc(f, t + i * .1, .3, .08, 'triangle', f)); }
};
// ———— Q 版人物頭（正面） ————
function face(g, x, y, r, mood, t, skin = '#f2c49b') {
  outlined(g, q => q.ellipse(x, y, r, r * .95, 0, 0, TAU), skin, 3.5);
  g.fillStyle = '#2b2226';
  if (mood === 'happy') { g.strokeStyle = '#2b2226'; g.lineWidth = r * .09; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * r * .36, y + r * .08, r * .15, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } }
  else if (mood === 'calm') { g.strokeStyle = '#2b2226'; g.lineWidth = r * .08; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * r * .5, y + r * .02); g.quadraticCurveTo(x + s * r * .36, y + r * .12, x + s * r * .22, y + r * .02); g.stroke(); } }
  else for (const s of [-1, 1]) { const big = mood === 'fear' ? 1.25 : 1; g.fillStyle = mood === 'fear' ? '#fff' : '#2b2226'; g.beginPath(); g.ellipse(x + s * r * .36, y, r * .13 * big, r * .17 * big, 0, 0, TAU); g.fill(); if (mood === 'fear') { g.strokeStyle = '#2b2226'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#2b2226'; g.beginPath(); g.arc(x + s * r * .36, y + Math.sin(t * 30) * 1.2, r * .06, 0, TAU); g.fill(); } else { g.fillStyle = '#fff'; g.beginPath(); g.arc(x + s * r * .36 + r * .04, y - r * .05, r * .05, 0, TAU); g.fill(); } }
  if (mood === 'angry') { g.strokeStyle = '#2b2226'; g.lineWidth = r * .1; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * r * .55, y - r * .3); g.lineTo(x + s * r * .2, y - r * .18); g.stroke(); } }
  g.fillStyle = 'rgba(255,120,110,.45)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * r * .6, y + r * .32, r * .17, r * .1, 0, 0, TAU); g.fill(); }
}
// 諸葛亮：綸巾、羽扇
function zhuge(g, x, y, k, t, mood) {
  g.save(); g.translate(x, y); g.scale(k, k); const r = 30, bob = Math.sin(t * 2) * 1.2;
  outlined(g, q => { q.moveTo(-34, 40); q.quadraticCurveTo(-36, 6, -16, 0); q.lineTo(16, 0); q.quadraticCurveTo(36, 6, 34, 40); q.closePath(); }, '#f4f0e4', 3);
  g.fillStyle = '#5b8fd0'; g.fillRect(-4, 2, 8, 38);
  face(g, 0, -r + bob, r, mood, t);
  // 綸巾
  outlined(g, q => { q.moveTo(-r * .95, -r * 1.15 + bob); q.quadraticCurveTo(-r, -r * 2.05 + bob, 0, -r * 2.05 + bob); q.quadraticCurveTo(r, -r * 2.05 + bob, r * .95, -r * 1.15 + bob); q.quadraticCurveTo(0, -r * 1.42 + bob, -r * .95, -r * 1.15 + bob); q.closePath(); }, '#2f4a7a', 3);
  g.strokeStyle = '#2f4a7a'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(r * .8, -r * 1.3 + bob); g.quadraticCurveTo(r * 1.4, -r * 1.1 + bob, r * 1.3, -r * .5 + bob + Math.sin(t * 3) * 3); g.stroke();
  g.fillStyle = '#2b2226'; g.beginPath(); g.moveTo(-6, -r * .45 + bob); g.quadraticCurveTo(0, -r * .1 + bob, 6, -r * .45 + bob); g.fill();
  // 羽扇
  const fa = Math.sin(t * 2.6) * .25; g.save(); g.translate(26, 14); g.rotate(-.6 + fa);
  g.strokeStyle = '#7a5230'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -16); g.stroke();
  outlined(g, q => { q.moveTo(0, -14); q.quadraticCurveTo(-20, -30, -12, -52); q.quadraticCurveTo(0, -60, 12, -52); q.quadraticCurveTo(20, -30, 0, -14); q.closePath(); }, '#ffffff', 2.5);
  g.strokeStyle = 'rgba(120,140,170,.6)'; g.lineWidth = 1.2; for (const a of [-.35, 0, .35]) { g.beginPath(); g.moveTo(0, -16); g.lineTo(Math.sin(a) * 18, -50); g.stroke(); }
  g.restore(); outlined(g, q => q.arc(26, 14, 7, 0, TAU), '#f2c49b', 2.5);
  g.restore();
}
// 魯肅：官帽，膽子小
function lusu(g, x, y, k, t, scared) {
  g.save(); g.translate(x + (scared ? Math.sin(t * 40) * 1.5 : 0), y); g.scale(k, k); const r = 28;
  outlined(g, q => { q.moveTo(-32, 40); q.quadraticCurveTo(-34, 6, -15, 0); q.lineTo(15, 0); q.quadraticCurveTo(34, 6, 32, 40); q.closePath(); }, '#b5562f', 3);
  face(g, 0, -r, r, scared ? 'fear' : 'ok', t);
  outlined(g, q => q.roundRect(-r * .8, -r * 2.15, r * 1.6, r * .9, 6), '#3a3440', 3); outlined(g, q => q.ellipse(0, -r * 1.25, r * 1.1, r * .2, 0, 0, TAU), '#3a3440', 3);
  if (scared) { g.fillStyle = '#7fd0ff'; g.strokeStyle = OL; g.lineWidth = 1.5; g.beginPath(); g.moveTo(r * .9, -r * 1.1); g.quadraticCurveTo(r * 1.1, -r * .7, r * .9, -r * .6); g.quadraticCurveTo(r * .7, -r * .7, r * .9, -r * 1.1); g.fill(); g.stroke(); }
  g.restore();
}
// 曹操：紅披風、長鬍子
function caocao(g, x, y, k, t, shout) {
  g.save(); g.translate(x, y); g.scale(k, k); const r = 34, bob = shout ? Math.sin(t * 14) * 2 : Math.sin(t * 2) * 1;
  outlined(g, q => { q.moveTo(-46, 66); q.quadraticCurveTo(-48, 10, -20, 0); q.lineTo(20, 0); q.quadraticCurveTo(48, 10, 46, 66); q.closePath(); }, '#c2302a', 3.5);
  outlined(g, q => { q.moveTo(-26, 66); q.quadraticCurveTo(-28, 14, -12, 4); q.lineTo(12, 4); q.quadraticCurveTo(28, 14, 26, 66); q.closePath(); }, '#2b2a3a', 3);
  g.fillStyle = '#e0b040'; g.fillRect(-26, 36, 52, 7);
  // 指著江面的手
  const a = shout ? -1.2 + Math.sin(t * 14) * .1 : -.3; limbC(g, [[22, 10], [22 + Math.cos(a) * 26, 10 + Math.sin(a) * 26 + 20], [22 + Math.cos(a) * 48, 10 + Math.sin(a) * 40 + 20]], 15, 12, '#c2302a', 3); outlined(g, q => q.arc(22 + Math.cos(a) * 48, 10 + Math.sin(a) * 40 + 20, 7, 0, TAU), '#f2c49b', 2.5);
  face(g, 0, -r + bob, r, shout ? 'angry' : 'ok', t);
  outlined(g, q => { q.moveTo(-r * .55, -r * .55 + bob); q.quadraticCurveTo(0, r * .9 + bob, r * .55, -r * .55 + bob); q.quadraticCurveTo(0, -r * .2 + bob, -r * .55, -r * .55 + bob); q.closePath(); }, '#2b2226', 2.5);
  if (shout) outlined(g, q => q.ellipse(0, -r * .3 + bob, 7, 9, 0, 0, TAU), '#a03030', 2);
  outlined(g, q => { q.moveTo(-r * .9, -r * 1.2 + bob); q.lineTo(-r * .7, -r * 2.1 + bob); q.lineTo(r * .7, -r * 2.1 + bob); q.lineTo(r * .9, -r * 1.2 + bob); q.closePath(); }, '#2b2a3a', 3); g.fillStyle = '#e0b040'; g.fillRect(-r * .7, -r * 1.55 + bob, r * 1.4, 6);
  g.restore();
}
// 弓箭手（小兵），u 是拉弓的程度
function archer(g, x, y, k, u, seed) {
  g.save(); g.translate(x, y); g.scale(k, k); const r = 20;
  outlined(g, q => q.roundRect(-16, 0, 32, 36, 8), '#4a5a7a', 3); g.fillStyle = '#c9a54a'; g.fillRect(-16, 14, 32, 5);
  face(g, 0, -r + 2, r, 'ok', seed);
  outlined(g, q => { q.moveTo(-r * 1.05, -r * .7 + 2); q.quadraticCurveTo(-r, -r * 2 + 2, 0, -r * 2.1 + 2); q.quadraticCurveTo(r, -r * 2 + 2, r * 1.05, -r * .7 + 2); q.closePath(); }, '#8a8f9e', 3);
  outlined(g, q => q.arc(0, -r * 2.15 + 2, 5, 0, TAU), '#c2302a', 2);
  // 弓朝上（射向江面）
  g.save(); g.translate(10, -4); g.rotate(-.9); g.strokeStyle = '#7a4a22'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 26, -1.2, 1.2); g.stroke(); g.strokeStyle = '#eee'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(Math.cos(-1.2) * 26, Math.sin(-1.2) * 26); g.lineTo(-u * 14, 0); g.lineTo(Math.cos(1.2) * 26, Math.sin(1.2) * 26); g.stroke(); g.restore();
  g.restore();
}
function arrowShape(g, x, y, a, k, red, al = 1) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); g.globalAlpha = al; g.lineCap = 'round';
  const P = PT(), ol = P ? '#1c140e' : OL;
  g.strokeStyle = ol; g.lineWidth = P ? 3.6 : 5; g.beginPath(); g.moveTo(-46, 0); g.lineTo(0, 0); g.stroke(); g.strokeStyle = P ? '#a07446' : '#c98a4a'; g.lineWidth = P ? 2 : 2.6; g.stroke();
  g.fillStyle = '#9aa0ad'; g.strokeStyle = ol; g.lineWidth = P ? 1.1 : 1.6; g.beginPath(); g.moveTo(9, 0); g.lineTo(-3, -5); g.lineTo(-3, 5); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = red ? (P ? '#b8402e' : '#e8452f') : (P ? '#e6dfcc' : '#ffffff'); g.beginPath(); g.moveTo(-48, 0); g.lineTo(-40, -6); g.lineTo(-30, -5); g.lineTo(-34, 0); g.lineTo(-30, 5); g.lineTo(-40, 6); g.closePath(); g.fill(); g.stroke();
  g.restore();
}
// 插在草把上的箭（只畫箭尾那一段）
function stuckArrow(g, x, y, a, red, al) {
  g.save(); g.translate(x, y); g.rotate(a); g.globalAlpha = al; g.lineCap = 'round';
  const P = PT(), ol = P ? '#1c140e' : OL;
  g.strokeStyle = ol; g.lineWidth = P ? 3.4 : 4.5; g.beginPath(); g.moveTo(-40, 0); g.lineTo(-8, 0); g.stroke(); g.strokeStyle = P ? '#a07446' : '#c98a4a'; g.lineWidth = P ? 1.9 : 2.4; g.stroke();
  g.fillStyle = red ? (P ? '#b8402e' : '#e8452f') : (P ? '#e6dfcc' : '#ffffff'); g.strokeStyle = ol; g.lineWidth = P ? 1 : 1.4; g.beginPath(); g.moveTo(-42, 0); g.lineTo(-35, -5); g.lineTo(-27, -4); g.lineTo(-30, 0); g.lineTo(-27, 4); g.lineTo(-35, 5); g.closePath(); g.fill(); g.stroke();
  g.restore();
}
// ———— 草船（從側面看，船心在 (0,0) 吃水線） ————
const PT = () => !!IM.camp;   // 有生圖工具的圖時，船改用比較寫實、沉穩的顏色
function hull(g) {
  const P = PT();
  outlined(g, q => { q.moveTo(-BL - 30, -46); q.quadraticCurveTo(-BL + 10, 30, -BL + 60, 34); q.lineTo(BL - 60, 34); q.quadraticCurveTo(BL - 10, 30, BL + 30, -46); q.quadraticCurveTo(BL - 20, -30, BL - 60, -28); q.lineTo(-BL + 60, -28); q.quadraticCurveTo(-BL + 20, -30, -BL - 30, -46); q.closePath(); }, P ? '#6e4e36' : '#a8683a', P ? 2.5 : 4, P ? '#1c140e' : OL);
  if (P) { const hg = g.createLinearGradient(0, -30, 0, 34); hg.addColorStop(0, 'rgba(255,220,170,.18)'); hg.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = hg; g.beginPath(); g.moveTo(-BL - 30, -46); g.quadraticCurveTo(-BL + 10, 30, -BL + 60, 34); g.lineTo(BL - 60, 34); g.quadraticCurveTo(BL - 10, 30, BL + 30, -46); g.quadraticCurveTo(BL - 20, -30, BL - 60, -28); g.lineTo(-BL + 60, -28); g.quadraticCurveTo(-BL + 20, -30, -BL - 30, -46); g.closePath(); g.fill(); }
  g.fillStyle = P ? '#4e3524' : '#8a5230'; g.beginPath(); g.moveTo(-BL + 40, 6); g.lineTo(BL - 40, 6); g.lineTo(BL - 50, 22); g.lineTo(-BL + 50, 22); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(60,30,10,.4)'; g.lineWidth = 2; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * 50, -26); g.lineTo(i * 50, 30); g.stroke(); }
}
function straw(g, t, far) {
  // 草把一束一束站在船上
  for (let i = 0; i < 9; i++) { const x = -BL + 34 + i * ((BL * 2 - 68) / 8), w = 36, h = 110 + (i % 2) * 8, top = -28 - h, sw = Math.sin(t * 1.6 + i) * 1.2;
    const P = PT(); outlined(g, q => { q.moveTo(x - w / 2, -24); q.quadraticCurveTo(x - w / 2 - 4, top + 30, x - 6 + sw, top); q.lineTo(x + 6 + sw, top); q.quadraticCurveTo(x + w / 2 + 4, top + 30, x + w / 2, -24); q.closePath(); }, P ? '#b8935a' : far ? '#c9a24a' : '#f0c75a', P ? 2 : 3, P ? '#2a1d10' : OL);
    if (P) { const sg = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); sg.addColorStop(0, 'rgba(255,235,180,.25)'); sg.addColorStop(.6, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(40,25,10,.35)'); g.fillStyle = sg; g.fillRect(x - w / 2 - 4, top, w + 8, -24 - top); }
    g.strokeStyle = far ? 'rgba(120,85,20,.5)' : 'rgba(150,105,25,.55)'; g.lineWidth = 1.6; for (let j = -1; j <= 1; j++) { g.beginPath(); g.moveTo(x + j * 8, -26); g.quadraticCurveTo(x + j * 10, top + 40, x + j * 3 + sw, top + 6); g.stroke(); }
    g.fillStyle = PT() ? '#5a3c24' : '#a8683a'; g.fillRect(x - w / 2 + 2, -28 - h * .45, w - 4, 6); }
}
function cabin(g, t, scared) {
  const P = PT(), ol = P ? '#1c140e' : OL;
  outlined(g, q => { q.moveTo(-70, -28); q.lineTo(-70, -112); q.quadraticCurveTo(0, -150, 70, -112); q.lineTo(70, -28); q.closePath(); }, P ? '#2f5257' : '#6b4a8a', P ? 2.5 : 4, ol);
  outlined(g, q => q.roundRect(-56, -104, 112, 64, 10), P ? '#1d2a2c' : '#2a2440', P ? 2 : 3, ol);
  g.save(); g.beginPath(); g.roundRect(-56, -104, 112, 64, 10); g.clip();
  if (P) { const lg = g.createRadialGradient(0, -80, 4, 0, -70, 80); lg.addColorStop(0, '#ffd58a'); lg.addColorStop(1, '#a9773e'); g.fillStyle = lg; } else g.fillStyle = '#ffd77a'; g.beginPath(); g.arc(0, -60, 70, 0, TAU); g.fill();
  if (IM.zhugeSit && IM.lusu) { g.save(); cutout(g, IM.zhugeSit, -26, -36 + Math.sin(t * 2) * .8, 64); cutout(g, IM.lusu, 28 + (scared ? Math.sin(t * 40) * 1.2 : 0), -36, 62); g.restore(); }
  else { zhuge(g, -22, -54, .52, t, 'calm'); lusu(g, 26, -52, .5, t, scared); }
  g.restore();
  outlined(g, q => { q.moveTo(-86, -112); q.quadraticCurveTo(0, -168, 86, -112); q.quadraticCurveTo(0, -140, -86, -112); q.closePath(); }, P ? '#2b2622' : '#3a2f5a', P ? 2.5 : 3, ol);
  if (P) { g.fillStyle = '#ffcf6a'; g.beginPath(); g.arc(-60, -100, 7, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,200,100,.25)'; g.beginPath(); g.arc(-60, -100, 18 + Math.sin(t * 7) * 2, 0, TAU); g.fill(); }
}
// 鼓
function drumIcon(g, x, y, r, hit) {
  g.save(); g.translate(x, y); outlined(g, q => q.ellipse(0, 6, r, r * .75, 0, 0, TAU), '#c2302a', 3); outlined(g, q => q.ellipse(0, -2 - hit * 3, r, r * .55, 0, 0, TAU), '#f4e2b8', 3);
  g.fillStyle = '#e0b040'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * r * .85, 8, 3, 0, TAU); g.fill(); }
  g.strokeStyle = '#7a4a22'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-r * .2, -r * .3 - hit * 10); g.lineTo(-r * .9, -r * 1.2 - hit * 6); g.moveTo(r * .2, -r * .3 - hit * 10); g.lineTo(r * .9, -r * 1.2 - hit * 6); g.stroke(); g.restore();
}
function turnIcon(g, x, y, r) {
  g.save(); g.translate(x, y); g.strokeStyle = '#2f7fd0'; g.lineWidth = r * .16; g.lineCap = 'round';
  for (const s of [-1, 1]) { g.beginPath(); g.arc(0, 0, r * .62, s > 0 ? -2.6 : .55, s > 0 ? -.55 : 2.6); g.stroke(); const a = s > 0 ? -.55 : 2.6, ax = Math.cos(a) * r * .62, ay = Math.sin(a) * r * .62; g.fillStyle = '#2f7fd0'; g.beginPath(); g.moveTo(ax + Math.cos(a + 1.57) * r * .26, ay + Math.sin(a + 1.57) * r * .26); g.lineTo(ax + Math.cos(a) * r * .22, ay + Math.sin(a) * r * .22); g.lineTo(ax - Math.cos(a) * r * .22, ay - Math.sin(a) * r * .22); g.closePath(); g.fill(); }
  g.restore();
}
// 營帳、旗子
function tent(g, x, y, k, col) { g.save(); g.translate(x, y); g.scale(k, k); outlined(g, q => { q.moveTo(-60, 0); q.lineTo(0, -74); q.lineTo(60, 0); q.closePath(); }, col, 3.5); g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.moveTo(0, -74); g.lineTo(60, 0); g.lineTo(18, 0); g.closePath(); g.fill(); outlined(g, q => { q.moveTo(-14, 0); q.lineTo(0, -34); q.lineTo(14, 0); q.closePath(); }, '#3a2f2a', 2.5); g.restore(); }
function flag(g, x, y, k, t, ch) {
  g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = '#5a3a22'; g.fillRect(-3, -150, 6, 150);
  outlined(g, q => { q.moveTo(3, -146); for (let i = 0; i <= 6; i++) q.lineTo(3 + i * 12, -146 + Math.sin(t * 4 + i * .8) * 5); for (let i = 6; i >= 0; i--) q.lineTo(3 + i * 12, -86 + Math.sin(t * 4 + i * .8) * 5); q.closePath(); }, '#c2302a', 3);
  g.fillStyle = '#ffe9a8'; g.font = `38px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 40, -114 + Math.sin(t * 4 + 3) * 4); g.restore();
}
