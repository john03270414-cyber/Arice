// ———— 畫一個畫面 ————
function btnRects(v) { const s = v.s, r = 58 * s, y = v.by, gap = 150 * s; return [{ k: 'pliers', x: v.w / 2 - gap, y, r, t: '拔牙' }, { k: 'powder', x: v.w / 2 + gap, y, r, t: '金雞納霜' }]; }
function btnAt(v, x, y) { for (const b of btnRects(v)) if (Math.hypot(x - b.x, y - b.y) < b.r * 1.35) return b.k; return null; }
function drawView(g, p, v) {
  const l = S.L[p] || S.L[0], s = v.s, title = G.st === 'title' || (G.st === 'card' && G.mode !== 'race'), t = S.Tt;
  g.drawImage(S.bg[p] || S.bg[0], 0, 0, v.w, v.h);
  // 雲、船、水光
  const ry = v.gy - 190 * s, rb = v.gy - 60 * s;
  for (let i = 0; i < 4; i++) { const W = v.w + 400 * s, x = ((hash(i) * W + t * (8 + i * 3) * s) % W) - 200 * s; cloud(g, x, (40 + hash(i + 5) * 90) * s, (130 + hash(i + 2) * 90) * s, i + 1); }
  g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2.5 * s; g.lineCap = 'round'; for (let i = 0; i < 14; i++) { const x = ((hash(i) * v.w + t * 18 * s * (i % 2 ? 1 : -1)) % v.w + v.w) % v.w, y = lerp(ry + 20 * s, rb - 10 * s, hash(i + 7)); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26 * s, y); g.stroke(); }
  for (let i = 0; i < 2; i++) { const W = v.w + 500 * s, x = ((hash(i + 11) * W + t * (14 + i * 6) * s) % W) - 250 * s; junk(g, x, lerp(ry + 40 * s, rb - 12 * s, i ? .75 : .3), s * (i ? .75 : .55), t + i); }
  // 小桌子和牙齒罐
  const mx = v.mx, gy = v.gy, tx = mx - 100 * s;
  outlined(g, q => q.rect(tx - 36 * s, gy - 86 * s, 72 * s, 12 * s), '#a8743f', 3 * s); g.fillStyle = '#7a5230'; g.fillRect(tx - 30 * s, gy - 74 * s, 7 * s, 74 * s); g.fillRect(tx + 23 * s, gy - 74 * s, 7 * s, 74 * s);
  const jx = tx, jy = gy - 88 * s; outlined(g, q => q.roundRect(jx - 22 * s, jy - 58 * s, 44 * s, 58 * s, 8 * s), 'rgba(220,240,255,.75)', 3 * s);
  const fill = Math.min(1, l.teeth / 30); g.save(); g.beginPath(); g.roundRect(jx - 19 * s, jy - 55 * s, 38 * s, 52 * s, 6 * s); g.clip(); for (let i = 0; i < Math.min(30, l.teeth); i++) toothShape(g, jx - 12 * s + (i % 4) * 8 * s, jy - 8 * s - Math.floor(i / 4) * 7 * s, .42 * s, i); g.restore();
  outlined(g, q => q.rect(jx - 25 * s, jy - 64 * s, 50 * s, 9 * s), '#c9a54a', 2.5 * s);
  if (l.teeth) { g.font = `${20 * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 5 * s; g.strokeStyle = '#fff'; g.strokeText(`${l.teeth} 顆`, jx, jy - 80 * s); g.fillStyle = OL; g.fillText(`${l.teeth} 顆`, jx, jy - 80 * s); }
  // 看診椅（小凳子）
  const px = v.px; outlined(g, q => q.roundRect(px - 30 * s, gy - 34 * s, 60 * s, 12 * s, 4 * s), '#b67a42', 3 * s); g.fillStyle = '#7a5230'; g.fillRect(px - 26 * s, gy - 24 * s, 7 * s, 24 * s); g.fillRect(px + 19 * s, gy - 24 * s, 7 * s, 24 * s);
  // 排隊的人（從後面畫到前面）
  const qx = i => v.qx + i * v.qd;
  for (let i = l.q.length - 1; i >= 0; i--) { const c = l.q[i], x = qx(c.x); if (x > v.w + 120 * s) continue; drawPatient(g, c, x, gy, s, t, c.st === 'walk' ? (c.t * 1.6) % 1 : null, false); if (c.st === 'wait' && !title) patBar(g, x, gy - (KIND[c.kind].h + 26) * s, s, c.pat); }
  // 坐著的病人
  const c = l.seat;
  if (c) { let x = lerp(px, qx(0), c.sx), walk = c.sx > 0 ? (c.t * 1.6) % 1 : null; if (c.st === 'leave' || c.st === 'angry') { x = px + c.lx * 120 * s; walk = (c.t * 1.6) % 1; }
    const yank = l.act === 'yank' ? Math.sin(Math.PI * (1 - l.actT / .45)) : 0, wrong = l.act === 'wrong';
    drawPatient(g, c, x + (wrong ? Math.sin(t * 40) * 3 * s : 0) - yank * 14 * s, gy, s, t, walk, c.sx === 0 && c.st === 'sit');
    if (c.st === 'sit' && c.sx === 0 && !title) { const top = gy - (KIND[c.kind].h - 26) * s; patBar(g, x, top - 30 * s, s, c.pat); bubble(g, x + 92 * s, top - 34 * s, s, c, t); } }
  // 馬偕
  const act = l.act, P = l.pull;
  const arm = act === 'give' ? [null, 1.45] : act === 'yank' ? [null, 1.5 - (1 - l.actT / .45) * .9] : P ? [null, 1.5] : act === 'wrong' ? [.9, .9] : [null, null];
  const mood = act === 'wrong' ? 'pain' : c && c.st === 'cured' ? 'happy' : P ? 'ok' : 'ok';
  g.save(); g.translate(mx + (act === 'yank' ? -(1 - l.actT / .45) * 18 * s : 0), gy); g.scale(s, s); g.rotate(act === 'yank' ? -(1 - l.actT / .45) * .12 : 0);
  person(g, { kind: 'mackay', mood: OUT ? 'happy' : mood === 'pain' ? 'ok' : mood, t, look: 1, arm, item: act === 'give' ? 'powder' : (P || act === 'yank') ? 'pliers' : null, itemRot: -1.5 });
  g.restore();
  // 拔牙的指針
  if (P && !title) meter(g, px, gy - 300 * s, s, P.u);
  // 粒子
  for (const q of l.parts) { const u = q.t / q.life;
    if (q.k === 'tooth') { const x = lerp(px + 10 * s, jx, u), y = lerp(gy - 150 * s, jy - 30 * s, u) - Math.sin(Math.PI * u) * 150 * s; toothShape(g, x, y, s * (1.2 - u * .4), u * 9); }
    else if (q.k === 'spark') { g.globalAlpha = 1 - u; star(g, px + q.x * s, gy + q.y * s, 9 * s, q.t * 5, '#ffe04a'); g.globalAlpha = 1; }
    else if (q.k === 'help') { g.globalAlpha = Math.min(1, (1 - u) * 3); g.font = `${30 * s}px ${FONT}`; g.textAlign = 'center'; g.lineWidth = 7 * s; g.strokeStyle = '#fff'; const txt = q.n ? `＋${q.n} 人` : '信任＋'; const y = gy - 280 * s - u * 60 * s; g.strokeText(txt, v.qx + 40 * s, y); g.fillStyle = '#2f9a3e'; g.fillText(txt, v.qx + 40 * s, y); g.globalAlpha = 1; } }
  // 鐘
  if (S.pend && !title) { bellIcon(g, v.w / 2, v.h * .2, s * 1.4, Math.sin(t * 18) * .4); g.font = `${34 * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8 * s; g.strokeStyle = '#fff'; g.strokeText('噹噹！上課了', v.w / 2, v.h * .2 + 70 * s); g.fillStyle = '#d8402e'; g.fillText('噹噹！上課了', v.w / 2, v.h * .2 + 70 * s); }
  // 提示字
  if (l.msgT > 0 && !title) { g.globalAlpha = Math.min(1, l.msgT * 3); g.font = `${26 * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7 * s; g.strokeStyle = '#fff'; const y = gy - 360 * s; g.strokeText(l.msg, v.w * .5, y); g.fillStyle = '#d8402e'; g.fillText(l.msg, v.w * .5, y); g.globalAlpha = 1; }
  // 工具按鈕
  if (!title) for (const b of btnRects(v)) toolBtn(g, b, s, t, l);
  // 雨
  if (l.rain > 0) { const k = Math.min(1, l.rain, (4.5 - l.rain) * 3); g.fillStyle = `rgba(60,90,130,${.28 * k})`; g.fillRect(0, 0, v.w, v.h); g.strokeStyle = `rgba(220,235,255,${.8 * k})`; g.lineWidth = 2 * s; for (let i = 0; i < 70; i++) { const x = ((hash(i) * v.w + t * 120 * s) % v.w), y = ((hash(i + 3) * v.h + t * 900 * s * (1 + hash(i))) % v.h); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6 * s, y + 18 * s); g.stroke(); } }
  // 傍晚
  if (OUT) { g.fillStyle = `rgba(255,140,60,${Math.min(.3, OUT.t * .15)})`; g.fillRect(0, 0, v.w, v.h); }
  // 標題
  if (title && S.title && G.st === 'title') { const T = S.title, k = Math.min(v.w * .9 / T.W, v.h * (v.port ? .24 : .3) / T.H, 1.2), bounce = Math.sin(t * 3) * 4; g.drawImage(T.c, v.w / 2 - T.W * k / 2, v.h * (v.port ? .06 : .02) + bounce, T.W * k, T.H * k); }
  if (G.mode === 'duel' && G.st !== 'title') { const m = Math.max(0, Math.ceil(TIME)); duelBoard3(g, p, v, [['看診時間', `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`], ['治好', l.cured + ' 人'], ['大家對你', trustWord(l.trust)]], l.trust < .2); }
}
function drawPatient(g, c, x, gy, s, t, walk, seated) {
  const cold = c.ill === 'fever' && ((t + c.seed) % 2.4 < 1.2), mood = c.st === 'cured' || c.st === 'leave' ? 'happy' : c.st === 'angry' ? 'angry' : c.ill === 'tooth' ? 'pain' : cold ? 'cold' : 'hot';
  g.save(); g.translate(x, gy); g.scale(s, s); if (c.st === 'leave' || c.st === 'angry') g.scale(-1, 1);
  person(g, { kind: c.kind, mood, t: t + c.seed, walk, sit: seated, look: -1, shiver: mood === 'cold', seed: c.seed, hat: c.kind === 'farmer' ? !seated : undefined, bandage: c.ill === 'tooth' && c.st !== 'cured' && c.st !== 'leave' });
  if (c.st === 'cured') { g.font = `26px ${FONT}`; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#fff'; g.strokeText('多謝！', 0, -KIND[c.kind].h - 26); g.fillStyle = '#d8402e'; g.fillText('多謝！', 0, -KIND[c.kind].h - 26); for (let i = 0; i < 2; i++) heart(g, -34 + i * 68, -KIND[c.kind].h + 10 - ((t * 40 + i * 20) % 30), 9); }
  g.restore();
}
function heart(g, x, y, r) { outlined(g, q => { q.moveTo(x, y + r); q.bezierCurveTo(x - r * 1.6, y - r * .2, x - r * .8, y - r * 1.4, x, y - r * .5); q.bezierCurveTo(x + r * .8, y - r * 1.4, x + r * 1.6, y - r * .2, x, y + r); q.closePath(); }, '#ff5a7a', 2); }
function patBar(g, x, y, s, u) { const w = 70 * s, h = 10 * s; g.fillStyle = 'rgba(31,58,95,.75)'; g.beginPath(); g.roundRect(x - w / 2 - 3 * s, y - 3 * s, w + 6 * s, h + 6 * s, 6 * s); g.fill(); g.fillStyle = u > .5 ? '#7ee07a' : u > .25 ? '#ffd25a' : '#ff6b5a'; g.beginPath(); g.roundRect(x - w / 2, y, w * clamp(u), h, 4 * s); g.fill(); }
// 病人頭上的對話框：畫出哪裡不舒服
function bubble(g, x, y, s, c, t) {
  outlined(g, q => { q.roundRect(x - 52 * s, y - 40 * s, 104 * s, 70 * s, 18 * s); q.moveTo(x - 34 * s, y + 26 * s); q.lineTo(x - 54 * s, y + 46 * s); q.lineTo(x - 18 * s, y + 28 * s); }, '#ffffff', 3 * s);
  g.fillStyle = '#ffffff'; g.fillRect(x - 36 * s, y + 20 * s, 24 * s, 10 * s);
  if (c.ill === 'tooth') { toothShape(g, x - 8 * s, y - 4 * s, 1.5 * s, Math.sin(t * 10) * .15); g.strokeStyle = '#ff5a3c'; g.lineWidth = 3 * s; for (let i = 0; i < 3; i++) { const a = -.6 + i * .6; g.beginPath(); g.moveTo(x + 18 * s + Math.cos(a) * 8 * s, y - 6 * s + Math.sin(a) * 14 * s); g.lineTo(x + 18 * s + Math.cos(a) * 20 * s, y - 6 * s + Math.sin(a) * 22 * s); g.stroke(); } }
  else { star(g, x - 22 * s, y - 6 * s, 15 * s, t, '#bfe6ff'); g.fillStyle = '#ff7a3c'; g.beginPath(); g.moveTo(x + 22 * s, y - 28 * s); g.bezierCurveTo(x + 40 * s, y - 6 * s, x + 36 * s, y + 12 * s, x + 22 * s, y + 14 * s); g.bezierCurveTo(x + 8 * s, y + 12 * s, x + 4 * s, y - 6 * s, x + 22 * s, y - 28 * s); g.fill(); g.strokeStyle = OL; g.lineWidth = 2.5 * s; g.stroke(); }
}
function meter(g, x, y, s, u) {
  const w = 240 * s, h = 30 * s, x0 = x - w / 2;
  outlined(g, q => q.roundRect(x0 - 6 * s, y - 6 * s, w + 12 * s, h + 12 * s, 12 * s), '#ffffff', 3 * s);
  const gr = g.createLinearGradient(x0, 0, x0 + w, 0); gr.addColorStop(0, '#ff6b5a'); gr.addColorStop(.33, '#ffd25a'); gr.addColorStop(.5 - ZONE / 2, '#ffd25a'); gr.addColorStop(.5 - ZONE / 2 + .001, '#5fd35a'); gr.addColorStop(.5 + ZONE / 2 - .001, '#5fd35a'); gr.addColorStop(.5 + ZONE / 2, '#ffd25a'); gr.addColorStop(.67, '#ffd25a'); gr.addColorStop(1, '#ff6b5a');
  g.fillStyle = gr; g.beginPath(); g.roundRect(x0, y, w, h, 8 * s); g.fill();
  const nx = x0 + w * u; outlined(g, q => { q.moveTo(nx, y + h + 4 * s); q.lineTo(nx - 11 * s, y - 14 * s); q.lineTo(nx + 11 * s, y - 14 * s); q.closePath(); }, '#ffffff', 3 * s);
  g.font = `${24 * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 6 * s; g.strokeStyle = '#fff'; g.strokeText('綠色時點一下：拔！', x, y - 34 * s); g.fillStyle = '#2f7a2f'; g.fillText('綠色時點一下：拔！', x, y - 34 * s);
}
function toolBtn(g, b, s, t, l) {
  const need = ready(l) && l.seat && ((b.k === 'pliers') === (l.seat.ill === 'tooth')), hint = need && FIRST && G.mode !== 'duel' && !l.cured, k = hint ? 1 + .06 * Math.sin(t * 8) : 1, r = b.r * k;
  outlined(g, q => q.arc(b.x, b.y + 6 * s, r, 0, TAU), '#1f3a5f', 3 * s); outlined(g, q => q.arc(b.x, b.y, r, 0, TAU), b.k === 'pliers' ? '#ffffff' : '#fff4d6', 3.5 * s);
  if (b.k === 'pliers') { g.save(); g.translate(b.x, b.y); g.scale(s * 1.2, s * 1.2); pliers(g, 8, -14, .5); toothShape(g, -16, 6, .9, -.3); g.restore(); } else { packet(g, b.x - 4 * s, b.y - 8 * s, 1.3 * s); }
  g.font = `${22 * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const ty = b.y + r + 18 * s; g.lineWidth = 6 * s; g.strokeStyle = '#ffffff'; g.strokeText(b.t, b.x, ty); g.fillStyle = OL; g.fillText(b.t, b.x, ty);
  if (hint) { g.strokeStyle = '#ff6a2f'; g.lineWidth = 5 * s; g.beginPath(); g.arc(b.x, b.y, r + 10 * s + 4 * s * Math.sin(t * 8), 0, TAU); g.stroke(); }
}
