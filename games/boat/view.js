// ———— 畫一個畫面：上面是曹營的江岸，下面是江面和草船 ————
function btnRects(v) { const r = v.r, y = v.h - r - 16; return [{ k: 'turn', x: r + 16, y, r, t: '掉頭' }, { k: 'drum', x: v.w - r - 16, y, r, t: '擂鼓' }]; }
function btnAt(v, x, y) { for (const b of btnRects(v)) if (Math.hypot(x - b.x, y - b.y) < b.r * 1.25) return b.k; return null; }
function lbl(g, s, x, y, size, col, lw = 6) { g.font = `${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = lw; g.strokeStyle = '#fff'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); }
function drawView(g, p, v) {
  const l = S.L[p] || S.L[0], s = v.s, t = S.Tt, title = G.st === 'title' || (G.st === 'card' && G.mode !== 'race'), D = v.D;
  const dawn = OUT ? Math.min(1, OUT.t / 2.2) : clamp(1 - TIME / 26) * .35 * (title ? 0 : 1);
  const sh = l.shake ? Math.sin(t * 60) * 6 * l.shake * s : 0;
  const IMG = !!IM.camp, bandB = v.wy - D * s + 40 * s;
  // 標題畫面：生圖工具畫的草船
  if (title && G.st === 'title' && IM.title) { titleScreen(g, v, t); return; }
  // 天空（沒有圖的時候）
  const sy = v.wy - D * s;
  if (!IMG) { const gr = g.createLinearGradient(0, 0, 0, sy + 40 * s); gr.addColorStop(0, mixC('#1a2150', '#6a8fd0', dawn)); gr.addColorStop(1, mixC('#3d4f92', '#ffb27a', dawn)); g.fillStyle = gr; g.fillRect(0, 0, v.w, sy + 60 * s);
    g.globalAlpha = 1 - dawn; for (let i = 0; i < 40; i++) { const x = hash(i) * v.w, y = hash(i + 50) * (sy - 20); g.fillStyle = '#fff6d0'; const tw = .5 + .5 * Math.sin(t * 2 + i * 3); g.beginPath(); g.arc(x, y, (1 + hash(i + 9) * 1.6) * (.6 + tw * .4), 0, TAU); g.fill(); }
    const mx = v.w * .82, my = Math.max(60, sy * .3); g.fillStyle = '#fff2b8'; g.beginPath(); g.arc(mx, my, 34 * Math.max(.6, s), 0, TAU); g.fill(); g.fillStyle = mixC('#1a2150', '#6a8fd0', dawn); g.beginPath(); g.arc(mx + 14 * Math.max(.6, s), my - 8 * Math.max(.6, s), 30 * Math.max(.6, s), 0, TAU); g.fill(); g.globalAlpha = 1; }
  g.save(); g.translate(v.ox + sh, v.wy); g.scale(s, s);
  if (!IMG) {
    for (let i = -1; i < 7; i++) blob(g, i * 180 + 60, -D - 10, 150, 60, 3, i + 2, mixC('#2a3570', '#7a6a9a', dawn), 0);
    outlined(g, q => q.rect(-600, -D - 20, WW + 1200, 46), mixC('#3a4a3a', '#6a7a4a', dawn), 3);
    for (let i = 0; i < 6; i++) tent(g, 120 + i * 170 + (i % 2) * 30, -D - 30, .9, i % 2 ? '#e8e0c8' : '#d9cfb0');
    flag(g, 60, -D - 20, .9, t, '曹'); flag(g, 960, -D - 20, .8, t + 1, '曹');
    g.fillStyle = mixC('#6a4a2a', '#8a6a3a', dawn); g.strokeStyle = OL; g.lineWidth = 2.5; for (let x = -560; x < WW + 560; x += 26) { g.beginPath(); g.moveTo(x, -D + 26); g.lineTo(x, -D - 22); g.lineTo(x + 8, -D - 32); g.lineTo(x + 16, -D - 22); g.lineTo(x + 16, -D + 26); g.closePath(); g.fill(); g.stroke(); }
    caocao(g, 120, -D - 40, .9, t, l.t - Math.max(...l.draw) < .6 && !title);
    for (let i = 0; i < ARCH.length; i++) { const u = clamp(1 - (l.t - l.draw[i]) / .5); archer(g, ARCH[i], -D - 6, .9, title ? .3 + .3 * Math.sin(t * 2 + i) : u, i); }
  }
  // 江面
  const W0 = IMG ? ['#232f3b', '#5a6a7a'] : ['#1f3d6e', '#4f7fb0'], W1 = IMG ? ['#3a5063', '#7a96aa'] : ['#2f6f9f', '#6aa8d0'];
  const wg = g.createLinearGradient(0, -D + 24, 0, 200); wg.addColorStop(0, mixC(W0[0], W0[1], dawn)); wg.addColorStop(1, mixC(W1[0], W1[1], dawn)); g.fillStyle = wg; g.fillRect(-600, -D + 24, WW + 1200, D + 600);
  g.strokeStyle = IMG ? 'rgba(200,215,230,.22)' : 'rgba(180,220,255,.35)'; g.lineWidth = 3; g.lineCap = 'round'; for (let i = 0; i < 26; i++) { const y = -D + 50 + hash(i) * (D + 100), x = ((hash(i + 4) * 1400 + t * (20 + hash(i) * 30)) % 1400) - 200; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40, y); g.stroke(); }
  g.restore();
  // 曹營（生圖工具畫的），下緣淡進江面
  if (IMG) { const im = IM.camp, W = Math.max(v.w, bandB * im.width / im.height), H = W * im.height / im.width; g.drawImage(im, (v.w - W) / 2 + sh * .3, bandB - H, W, H);
    if (dawn > 0) { g.fillStyle = `rgba(255,170,100,${dawn * .35})`; g.fillRect(0, 0, v.w, bandB); }
    const fg = g.createLinearGradient(0, bandB - 70 * s, 0, bandB + 4); fg.addColorStop(0, 'rgba(35,47,59,0)'); fg.addColorStop(1, mixC('#232f3b', '#5a6a7a', dawn)); g.fillStyle = fg; g.fillRect(0, bandB - 70 * s, v.w, 70 * s + 4); }
  g.save(); g.translate(v.ox + sh, v.wy); g.scale(s, s);
  // 霧（遠的一層）
  fogLayer(g, t, -D * .55, .2 + (title ? .06 : 0), 1);
  // 飛在空中的箭
  const al = l.fog > 0 ? .25 : 1;
  for (const a of l.arr) { if (l.t < a.t0) continue; if (a.fall) { arrowShape(g, a.fx, a.fy, a.fa, 1, a.red, al); continue; } const u = Math.min(1, (l.t - a.t0) / a.T), [x, y, ang] = arrowAt(a, u, D); arrowShape(g, x, y, ang, .7 + u * .4, a.red, al); }
  // 草船
  drawBoat(g, l, t);
  // 水花、彈開的箭
  for (const sp of l.spl) { const u = sp.t / .5; g.strokeStyle = `rgba(255,255,255,${1 - u})`; g.lineWidth = 3; for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(sp.x + k * 8, -4); g.lineTo(sp.x + k * (14 + u * 20), -14 - u * 24 + Math.abs(k) * 8); g.stroke(); } }
  for (const b of l.bits) arrowShape(g, b.x, b.y, b.r, .9, false, 1 - b.t / .9);
  // 霧（近的一層）
  fogLayer(g, t, 70, .14, 2);
  g.restore();
  // 大霧（全班比賽被放霧）
  if (l.fog > 0) { const k = Math.min(1, l.fog, (5 - l.fog) * 3); g.fillStyle = `rgba(225,232,245,${.55 * k})`; g.fillRect(0, 0, v.w, v.h); g.save(); g.globalAlpha = k * .8; for (let i = 0; i < 6; i++) cloud(g, ((hash(i) * v.w + t * 30 * (i % 2 ? 1 : -1)) % (v.w + 300)) - 150, v.h * (.2 + hash(i + 3) * .6), 260 + hash(i) * 160, i + 30); g.restore(); }
  // 提示字（全接住）
  if (l.msgT > 0 && !title) { g.globalAlpha = Math.min(1, l.msgT * 3); const x = clamp(v.ox + l.bx * s, 130, v.w - 130); lbl(g, l.msg, x, v.wy - 250 * s - (1.3 - l.msgT) * 30, Math.max(22, 34 * s), '#e8452f', 7); g.globalAlpha = 1; }
  if (l.pause > 0 && !title) lbl(g, '曹營停止放箭……', v.w / 2, v.wy - D * s * .5, Math.max(20, 28 * s), '#2b4a6f', 6);
  if (l.storm > 0 && !title) lbl(g, `箭雨 ${Math.ceil(l.storm)}`, v.w / 2, v.wy - D * s * .5, Math.max(24, 40 * s), '#e8452f', 8);
  // 擂鼓答題的時候、答對引來箭雨、天亮
  if (IM.drum && S.drumQ && Q.cur) { g.globalAlpha = .9; cover(g, IM.drum, 0, 0, v.w, v.h); g.globalAlpha = 1; }
  if (IM.storm && l.flash > 0) { g.globalAlpha = Math.min(1, l.flash * 2) * .72; cover(g, IM.storm, 0, 0, v.w, v.h); g.globalAlpha = 1; }
  if (IM.dawn && OUT && G.mode === 'solo' && !OUT.quick) { g.globalAlpha = clamp((OUT.t - .5) / 1.2); cover(g, IM.dawn, 0, 0, v.w, v.h); g.globalAlpha = 1; }
  // 按鈕
  if (!title && !OUT) for (const b of btnRects(v)) button(g, b, l, t);
  // 標題
  if (title && G.st === 'title' && S.title) { const T = S.title, k = Math.min(v.w * .86 / T.W, v.h * (v.port ? .2 : .3) / T.H, 1.1), bounce = Math.sin(t * 3) * 4; g.drawImage(T.c, v.w / 2 - T.W * k / 2, v.h * (v.port ? .07 : .03) + bounce, T.W * k, T.H * k); }
  if (G.mode === 'duel' && G.st !== 'title') { const m = Math.max(0, Math.ceil(TIME)); duelBoard3(g, p, v, [['天亮前', `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`], ['借到', fmt(l.got * PER)], ['滿載', `${l.done} 條`]], TIME < 15); }
}
function mixC(a, b, u) { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), m = k => Math.round(lerp(A >> k & 255, B >> k & 255, u)); return `rgb(${m(16)},${m(8)},${m(0)})`; }
function fogLayer(g, t, y, a, k) { if (a <= 0) return; if (IM.camp) { for (let i = 0; i < 6; i++) { const W = 1900, x = ((hash(i + k * 10) * W + t * (16 + k * 9)) % W) - 450, yy = y + hash(i + k) * 70, r = 260 + hash(i + 7) * 160; g.save(); g.translate(x, yy); g.scale(1, .42); const fg = g.createRadialGradient(0, 0, 0, 0, 0, r); fg.addColorStop(0, `rgba(215,225,232,${a * 1.6})`); fg.addColorStop(1, 'rgba(215,225,232,0)'); g.fillStyle = fg; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.restore(); } return; } g.save(); g.globalAlpha = a; for (let i = 0; i < 7; i++) { const W = 1800, x = ((hash(i + k * 10) * W + t * (18 + k * 10)) % W) - 400; cloud(g, x, y + hash(i + k) * 60, 200 + hash(i + 7) * 130, i + k * 13); } g.restore(); }
function drawBoat(g, l, t) {
  const k = l.out ? eo(l.out) : 0, kin = l.in, x = l.bx + k * 900 - kin * 900, bob = Math.sin(t * 1.8) * 3;
  const tilt = (l.load[l.side].length - l.load[1 - l.side].length) / CAP * .03 * (l.face < 0 ? -1 : 1);
  g.save(); g.translate(x, bob); g.rotate(tilt);
  g.fillStyle = 'rgba(10,30,60,.35)'; g.beginPath(); g.ellipse(0, 30, BL + 30, 16, 0, 0, TAU); g.fill();
  const f = l.face, front = Math.sign(f || 1) === (l.side ? -1 : 1) ? l.side : 1 - l.side, back = 1 - front;
  g.save(); g.scale(f || .001, 1);
  for (const h of l.load[back]) stuckArrow(g, -h.x, h.y - 18, Math.PI - h.a, h.red, .75);
  straw(g, t, false);
  for (const h of l.load[front]) stuckArrow(g, h.x, h.y, h.a, h.red, 1);
  g.restore();
  cabin(g, t, l.storm > 0 || (l.arr.length > 0 && !OUT));
  hull(g);
  g.restore();
}
function button(g, b, l, t) {
  const on = b.k === 'drum' ? l.charge >= CHG : l.load[l.side].length >= CAP * .85 && l.load[1 - l.side].length < CAP, pulse = on ? 1 + Math.sin(t * 8) * .05 : 1, r = b.r * pulse;
  g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.arc(b.x, b.y + 5, r, 0, TAU); g.fill();
  outlined(g, q => q.arc(b.x, b.y, r, 0, TAU), on ? '#fff3a0' : '#fffaf0', 3.5);
  if (b.k === 'drum') { const u = l.charge / CHG; g.strokeStyle = on ? '#e8452f' : '#f0a060'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.arc(b.x, b.y, r - 6, -Math.PI / 2, -Math.PI / 2 + u * TAU); g.stroke(); drumIcon(g, b.x, b.y + r * .1, r * .42, on ? Math.abs(Math.sin(t * 9)) : 0); }
  else { turnIcon(g, b.x, b.y - r * .1, r * .8); const w = r * .5; for (let sd = 0; sd < 2; sd++) { const u = l.load[sd].length / CAP, yy = b.y + r * .5 + sd * 7, xx = b.x - w / 2; g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(xx, yy, w, 4); g.fillStyle = sd === l.side ? '#e8452f' : '#8a8f9e'; g.fillRect(xx, yy, w * u, 4); } }
  lbl(g, b.t, b.x, b.y - r - 12, Math.max(16, r * .42), on ? '#e8452f' : '#2b2a3a', 5);
}
function titleScreen(g, v, t) {
  const z = 1 + Math.sin(t * .15) * .02; g.save(); g.translate(v.w / 2, v.h / 2); g.scale(z, z); g.translate(-v.w / 2, -v.h / 2); cover(g, IM.title, 0, 0, v.w, v.h, .6); g.restore();
  const gr = g.createLinearGradient(0, 0, 0, v.h * .45); gr.addColorStop(0, 'rgba(10,16,32,.65)'); gr.addColorStop(1, 'rgba(10,16,32,0)'); g.fillStyle = gr; g.fillRect(0, 0, v.w, v.h * .45);
  fogLayer(g, t, v.h * .7, .18, 3);
  if (IM.zhuge && IM.cao) { const h = v.port ? v.h * .34 : v.h * .62, b = v.h + 6; g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 18; cutout(g, IM.zhuge, v.port ? v.w * .17 : v.w * .13, b + Math.sin(t * 1.3) * 3, h); cutout(g, IM.cao, v.port ? v.w * .83 : v.w * .87, b + Math.sin(t * 1.1 + 1) * 3, h); g.restore(); }
  const T = S.title, k = Math.min(v.w * .8 / T.W, v.h * (v.port ? .2 : .28) / T.H, 1.1), bounce = Math.sin(t * 3) * 4; g.drawImage(T.c, v.w / 2 - T.W * k / 2, v.h * (v.port ? .07 : .03) + bounce, T.W * k, T.H * k);
}
