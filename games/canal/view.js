// ———— 畫一個畫面（從上往下看嘉南平原，挖土機往下挖） ————
function canalLine(g, pts, wBank, wWater, t, u = 1) {
  const path = () => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); };
  g.lineCap = g.lineJoin = 'round';
  path(); g.strokeStyle = OL; g.lineWidth = wBank + 5; g.stroke();
  path(); g.strokeStyle = '#b08a55'; g.lineWidth = wBank; g.stroke();
  path(); g.strokeStyle = '#4fb6f0'; g.lineWidth = wWater; g.stroke();
  g.save(); g.translate(-wWater * .18, 0); path(); g.strokeStyle = '#a8e4ff'; g.lineWidth = wWater * .25; g.stroke(); g.restore();
  path(); g.setLineDash([wWater * .5, wWater * 1.4]); g.lineDashOffset = -t * 70; g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = wWater * .16; g.stroke(); g.setLineDash([]);
}
function txt(g, s, x, y, size, col, lw = 7) { g.font = `${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = lw; g.strokeStyle = '#fff'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); }
function drawView(g, p, v) {
  const l = S.L[p] || S.L[0], s = v.s, t = S.Tt, title = G.st === 'title' || (G.st === 'card' && G.mode !== 'race');
  const shx = l.shake ? Math.sin(t * 70) * 5 * l.shake * s : 0, camY = l.y, ox = v.ox + shx, oy = v.hy - camY * s;
  const y0 = camY - v.hy / s - 40, y1 = camY + (v.h - v.hy) / s + 40;
  // 地面
  const T = S.gt; if (!T.pat || T.pat.g !== g) { T.pat = g.createPattern(T.c, 'repeat'); T.pat.g = g; } const k = s / T.q; T.pat.setTransform(new DOMMatrix([k, 0, 0, k, ox, oy])); g.fillStyle = T.pat; g.fillRect(0, 0, v.w, v.h);
  g.save(); g.translate(ox, oy); g.scale(s, s);
  // 平原兩邊：樹林
  g.fillStyle = 'rgba(70,120,50,.18)'; g.fillRect(-2000, y0, 2000 - 4, y1 - y0); g.fillRect(WW + 4, y0, 2000, y1 - y0);
  for (let i = Math.floor(y0 / 46); i <= y1 / 46; i++) for (const side of [-1, 1]) { const x = side < 0 ? -18 - hash(i) * 14 : WW + 18 + hash(i + 3) * 14; treeTop(g, x, i * 46 + hash(i + 7) * 20, 16 + hash(i + 5) * 6, i * 3 + side); if (hash(i + 11) < .6) treeTop(g, x + side * 42, i * 46 + 23, 15, i * 5 + side); }
  if (y0 < 40) drawReservoir(g, t);
  // 田和支流
  const vis = o => (o.k === 'field' ? o.y + o.h : o.y + o.r) > y0 && (o.k === 'field' ? o.y : o.y - o.r) < y1;
  for (const f of l.items) if (f.k === 'field' && vis(f) && f.done && !f.inside) { const u = eo(clamp(f.u * 2.2)); canalLine(g, [[f.bx, f.by], [lerp(f.bx, f.ex + f.side * 6, u), f.by]], 15, 9, t); }
  for (const f of l.items) if (f.k === 'field' && vis(f)) drawField(g, f, t);
  // 主水道
  const pts = [[WW / 2, -46], [WW / 2, -10]]; const i0 = Math.max(0, Math.floor(y0 / STEP)); for (let i = i0; i < l.path.length; i += 2) pts.push([l.path[i], i * STEP]); pts.push([l.x, l.y + 4]);
  if (i0 > 0) pts.splice(0, 2);
  canalLine(g, pts, 30, 20, t);
  // 山、村子
  for (const o of l.items) if (o.k !== 'field' && vis(o)) (o.k === 'hill' ? drawHill : drawVillage)(g, o);
  // 田裡的農夫
  for (const f of l.items) if (f.k === 'field' && f.farmer && f.u > .8 && vis(f)) farmerTop(g, f.x + f.w * f.fx, f.y + f.h * f.fy, t + f.x, !!OUT || f.u < 1);
  // 挖土機
  g.save(); g.translate(l.x, l.y); g.rotate(-Math.atan2(l.vx, Math.max(60, l.sp || V0)) * .9); g.scale(1.25, 1.25); digger(g, t, l.stun > 0 || OUT ? .2 : 1, l.boost); g.restore();
  // 送水範圍
  if (!title && !OUT) { const reach = l.boost ? REACH2 : REACH, a = l.boost ? .75 + Math.sin(t * 10) * .2 : .45; g.strokeStyle = `rgba(40,140,220,${a})`; g.lineWidth = l.boost ? 5 : 3.5; g.setLineDash([8, 8]); g.lineDashOffset = -t * 30; g.beginPath(); g.moveTo(l.x - reach, l.y + 4); g.lineTo(l.x - 44, l.y + 4); g.moveTo(l.x + 44, l.y + 4); g.lineTo(l.x + reach, l.y + 4); g.stroke(); g.setLineDash([]);
    for (const sd of [-1, 1]) { const x = l.x + sd * reach, y = l.y + 4; g.fillStyle = `rgba(79,182,240,${Math.min(1, a + .3)})`; g.strokeStyle = OL; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - 9); g.quadraticCurveTo(x + 7, y, x, y + 6); g.quadraticCurveTo(x - 7, y, x, y - 9); g.fill(); g.stroke(); } }
  if (l.boost && !OUT) for (let i = 0; i < 5; i++) { const a = t * 3 + i * TAU / 5; star(g, l.x + Math.cos(a) * 46, l.y + 10 + Math.sin(a) * 40, 7, t * 4 + i, '#fff27a'); }
  // 粒子
  for (const q of l.parts) { const u = Math.min(1, q.t / q.life);
    if (q.k === 'smoke') { g.fillStyle = `rgba(110,110,120,${.45 * (1 - u)})`; g.beginPath(); g.arc(q.x, q.y, 6 + u * 14, 0, TAU); g.fill(); }
    else if (q.k === 'dirt' || q.k === 'dust') { g.fillStyle = q.k === 'dirt' ? '#8a5a2a' : `rgba(160,120,70,${1 - u})`; g.beginPath(); g.arc(q.x, q.y, q.k === 'dirt' ? 4 * (1 - Math.min(1, u) * .5) : 8 + u * 10, 0, TAU); g.fill(); }
    else if (q.k === 'drop') { g.globalAlpha = 1 - u; g.fillStyle = '#6cc8f6'; g.beginPath(); g.arc(q.x, q.y, 4, 0, TAU); g.fill(); g.globalAlpha = 1; }
    else if (q.k === 'txt') { g.globalAlpha = Math.min(1, (1 - u) * 3); txt(g, q.s, q.x, q.y - u * 40, 24, '#2e8a2e', 6); g.globalAlpha = 1; } }
  g.restore();
  // 工程難關看板
  if (S.pend && !title) hardSign(g, v.w / 2, v.h * (v.port ? .6 : .62), Math.min(1.3, v.w / 360) * (G.mode === 'duel' ? .9 : 1), t, S.pend.txt);
  // 提示字
  if (l.msgT > 0 && !title) { g.globalAlpha = Math.min(1, l.msgT * 3); txt(g, l.msg, v.w / 2, v.hy + 110 * s, Math.max(20, 26 * s), '#d8402e', 7); g.globalAlpha = 1; }
  // 颱風
  if (l.rain > 0) { const k2 = Math.min(1, l.rain, (4.5 - l.rain) * 3); g.fillStyle = `rgba(60,90,130,${.28 * k2})`; g.fillRect(0, 0, v.w, v.h); g.strokeStyle = `rgba(220,235,255,${.8 * k2})`; g.lineWidth = 2; for (let i = 0; i < 70; i++) { const x = (hash(i) * v.w + t * 300) % v.w, y = (hash(i + 3) * v.h + t * 700 * (1 + hash(i))) % v.h; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 14, y + 16); g.stroke(); } }
  // 傍晚
  if (OUT) { g.fillStyle = `rgba(255,170,70,${Math.min(.25, OUT.t * .12)})`; g.fillRect(0, 0, v.w, v.h);
    if (!OUT.quick && G.mode === 'solo') { const k3 = eo(clamp(OUT.t / .8)), hs = Math.min(v.w / 520, v.h / 700) * k3; g.save(); g.translate(v.w * .5, v.h * .92); g.scale(hs, hs); hatta(g, t, 'happy', true); g.restore(); } }
  // 標題
  if (title && G.st === 'title' && S.title) { const A = S.title, B = S.title2, kk = Math.min(v.w * .92 / (B.W * .84), v.h * (v.port ? .3 : .4) / (A.H * .8 + B.H * .84 - 30), .9), bounce = Math.sin(t * 3) * 4, ty = v.h * (v.port ? .05 : .02);
    const h1 = A.H * .8; g.drawImage(A.c, 0, 0, A.c.width, A.c.height * .8, v.w / 2 - A.W * kk / 2, ty + bounce, A.W * kk, h1 * kk); g.drawImage(B.c, v.w / 2 - B.W * kk * .42, ty + (h1 - 30) * kk + bounce * .6, B.W * kk * .84, B.H * kk * .84);
    if (!v.port && v.w > 900) { const hs = v.h / 900; g.save(); g.translate(v.w * .12, v.h * .98); g.scale(hs, hs); hatta(g, t, 'happy', true); g.restore(); } }
  if (G.mode === 'duel' && G.st !== 'title') { const m = Math.max(0, Math.ceil(TIME)); duelBoard3(g, p, v, [['工期', `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`], ['灌溉', `${l.irr} 塊`], ['水道', `${Math.round(l.y)} 公里`]], TIME < 15); }
}
