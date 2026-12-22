// Pieces made for the game: opaque ("pressed against the cloth") sprites, water, mist, clouds, straw sheaves, the drum and the stage board.
import { canvas, piece, drawPiece, fill, cut, cutLine, ink, within, smooth, poly, meander, coin, cloud, beadLine, lattice, DYE } from './carve.js';
import { clamp, mulberry } from './lib.js';
const TAU = Math.PI * 2;

// Silhouette with its carved holes filled: lamp light shows through the holes, not whatever is behind the puppet.
export function solid(c) {
  const k = 3, w = Math.ceil(c.width / k) + 2, h = Math.ceil(c.height / k) + 2, [s, g] = canvas(w, h); g.imageSmoothingQuality = 'high'; g.drawImage(c, 1, 1, w - 2, h - 2);
  const id = g.getImageData(0, 0, w, h), d = id.data, out = new Uint8Array(w * h), st = [0];
  while (st.length) { const i = st.pop(); if (out[i] || d[i * 4 + 3] > 70) continue; out[i] = 1; const x = i % w; if (x > 0) st.push(i - 1); if (x < w - 1) st.push(i + 1); if (i >= w) st.push(i - w); if (i < w * h - w) st.push(i + w); }
  for (let i = 0; i < w * h; i++) { const x = i % w, y = i / w | 0, near = out[i] || (x && out[i - 1]) || (x < w - 1 && out[i + 1]) || (y && out[i - w]) || (y < h - 1 && out[i + w]); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255; d[i * 4 + 3] = near ? 0 : 255; }
  g.putImageData(id, 0, 0);
  const [o, q] = canvas(c.width, c.height); q.drawImage(s, 1, 1, w - 2, h - 2, 0, 0, c.width, c.height);
  // the hide itself, whitened first so half-transparent edges stay clean
  q.drawImage(c, 0, 0); return o;
}
export const solidP = p => ({ ...p, c: solid(p.c) });

// ———— water: opaque layers, each paler or deeper than the last; the tile is 1000 wide and repeats ————
const wav = (a, n, ph = 0) => x => a * Math.sin(x / 1000 * TAU * n + ph);
export function water(col, amp, n, seed, o = {}) {
  const f1 = wav(amp, n), f2 = wav(amp * .45, n * 2 + 1, 1.3), top = x => f1(x) + f2(x), H = o.h || 260;
  const body = q => { q.moveTo(0, top(0)); for (let x = 10; x <= 1000; x += 10) q.lineTo(x, top(x)); q.lineTo(1000, H); q.lineTo(0, H); q.closePath(); };
  return piece([0, -40, 1000, H], g => {
    g.fillStyle = '#fff'; g.beginPath(); body(g); g.fill(); fill(g, col, body);
    within(g, body, () => {
      g.lineCap = 'round'; const light = o.light || 'rgba(255,248,226,.8)';
      const R = o.r || 24;                                                   // three nested arcs per scale: 青海波
      for (let r = 0, y = amp + 22; y < H + R; r++, y += R * .56) for (let x = -R * 2 + (r % 2) * R; x <= 1000 + R; x += R * 2) { g.strokeStyle = light; for (const [k, w] of [[.92, 1.9], [.6, 1.2], [.28, 1]]) { g.globalAlpha = clamp(1.05 - y / (H * 1.5), .3, 1) * (o.a ?? .8); g.lineWidth = w; g.beginPath(); g.arc(x, y + R * .55, R * k, Math.PI * 1.17, Math.PI * 1.83); g.stroke(); } }
      g.globalAlpha = 1;
    });
    // curling crests
    if (o.curl) for (let i = 0; i < o.curl; i++) { const x = (i + .5) * 1000 / o.curl, y = top(x) + 2, s = o.cs || 1; g.save(); g.translate(x, y); g.scale(s, s); const c = q => { q.moveTo(-46, 12); q.quadraticCurveTo(-18, -4, -4, -20); q.bezierCurveTo(8, -36, 34, -32, 34, -13); q.bezierCurveTo(34, 1, 14, 3, 13, -9); q.bezierCurveTo(4, 2, 18, 13, 50, 14); q.closePath(); }; fill(g, col, c); g.strokeStyle = o.light || 'rgba(255,248,226,.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-26, 9); g.quadraticCurveTo(-4, 0, 6, -14); g.bezierCurveTo(12, -24, 26, -22, 26, -13); g.stroke(); ink(g, 1.8, q => { q.moveTo(-46, 12); q.quadraticCurveTo(-18, -4, -4, -20); q.bezierCurveTo(8, -36, 34, -32, 34, -13); q.bezierCurveTo(34, 1, 14, 3, 13, -9); }); g.restore(); }
    ink(g, 2, q => { q.moveTo(0, top(0)); for (let x = 10; x <= 1000; x += 10) q.lineTo(x, top(x)); });
  }, { ss: 1.3, seed });
}
export function tiles(g, C, p, y, x0, x1, off) { for (let x = Math.floor((x0 - off) / 1000) * 1000 + off; x < x1; x += 1000) { g.setTransform(C[0], 0, 0, C[3], Math.round(C[0] * x + C[4]), C[3] * y + C[5]); g.drawImage(p.c, p.x0, p.y0, p.w + 1.5 / C[0], p.h); } }

// ———— mist: soft light lying on the water; tileable strip, white with alpha ————
export function mist(seed) {
  const W = 512, H = 96, [c, g] = canvas(W, H), id = g.createImageData(W, H), d = id.data;
  const h = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7 + seed * 17.3) * 43758.5453; return n - Math.floor(n); };
  const vn = (x, y, p) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), m = k => ((k % p) + p) % p; return (h(m(i), j) * (1 - a) + h(m(i + 1), j) * a) * (1 - b) + (h(m(i), j + 1) * (1 - a) + h(m(i + 1), j + 1) * a) * b; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const f = vn(x / 128, y / 40, 4) * .5 + vn(x / 64, y / 22, 8) * .3 + vn(x / 32, y / 11, 16) * .2, e = Math.sin(Math.PI * (y + .5) / H), i = (y * W + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = 255 * clamp((f - .3) * 2.3) * e * e; }
  g.putImageData(id, 0, 0); return c;
}

// ———— auspicious cloud (祥雲): lobes on a drawn-out tail, a scroll in every lobe ————
export function xiang(seed, col, flip = 1) {
  const L = [[-104, -6, 34], [-58, -34, 46], [6, -52, 60], [74, -28, 46], [120, 0, 30]];
  const p = piece([-260, -124, 330, 60], g => {
    g.scale(flip, 1);
    const tail = q => { q.moveTo(-250, 26); q.quadraticCurveTo(-170, 2, -120, 4); q.lineTo(130, 4); q.quadraticCurveTo(230, 0, 318, 40); q.quadraticCurveTo(210, 24, 150, 36); q.quadraticCurveTo(60, 50, -30, 34); q.quadraticCurveTo(-140, 22, -250, 26); q.closePath(); };
    g.strokeStyle = 'rgba(60,40,26,.75)'; g.lineWidth = 3.4; for (const [x, y, r] of L) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); } g.beginPath(); tail(g); g.stroke();
    for (const [x, y, r] of L) fill(g, col, q => q.arc(x, y, r, 0, TAU)); fill(g, col, tail); fill(g, col, q => q.rect(-120, -14, 250, 34));
    L.forEach(([x, y, r], i) => cloud(g, x, y, r * .7, 2.2 + i * .5, 3, i > 2 ? -1 : 1));
    cutLine(g, 2.6, q => { q.moveTo(-190, 20); q.quadraticCurveTo(-40, 12, 30, 24); }); cutLine(g, 2.6, q => { q.moveTo(70, 20); q.quadraticCurveTo(170, 12, 250, 26); });
  }, { ss: 1.2, seed }); return p;
}

// ———— crescent ————
export function crescent() {
  const R = 110, r = 92, ox = 46, oy = -28, d = Math.hypot(ox, oy), ph = Math.atan2(oy, ox), a = (R * R - r * r + d * d) / (2 * d), t1 = Math.acos(a / R), t2 = Math.acos((a - d) / r);
  const cr = q => { q.arc(0, 0, R, ph + t1, ph + TAU - t1); q.arc(ox, oy, r, ph + TAU - t2, ph + t2, true); q.closePath(); };
  return solidP(piece([-130, -130, 130, 130], g => { fill(g, '#f3dfae', cr); within(g, cr, () => { cloud(g, -56, 38, 24, 1, 3, 1); cloud(g, -20, 80, 15, 2, 2.2, -1); for (let k = 2.2; k < 4.7; k += .32) coin(g, Math.cos(k) * 94, Math.sin(k) * 94, 5.5); }); ink(g, 2.4, cr); }, { ss: 2, seed: 62 }));
}

// ———— the rising sun: two rings of flames behind a carved disc ————
export function sunrise() {
  return solidP(piece([-176, -176, 176, 176], g => {
    const ray = (r0, r1, w, col, off) => { for (let k = 0; k < 12; k++) { g.save(); g.rotate((k + off) / 12 * TAU); const f = q => { q.moveTo(-w, -r0); q.bezierCurveTo(-w * .9, -r0 - (r1 - r0) * .5, w * .5, -r0 - (r1 - r0) * .55, w * .15, -r1); q.bezierCurveTo(w * 1.3, -r0 - (r1 - r0) * .6, w * .8, -r0 - (r1 - r0) * .3, w, -r0); q.closePath(); }; fill(g, col, f); ink(g, 1.8, f); g.restore(); } };
    ray(84, 142, 17, '#e9a93a', .5); ray(84, 168, 21, '#dd6a24', 0);
    const d = q => q.arc(0, 0, 98, 0, TAU); g.fillStyle = '#fff'; g.beginPath(); d(g); g.fill(); fill(g, '#cf3a20', d);
    within(g, d, () => { for (let k = 0; k < 20; k++) { const a = k / 20 * TAU; cut(g, q => q.arc(Math.cos(a) * 84, Math.sin(a) * 84, 4.6, 0, TAU)); } g.strokeStyle = 'rgba(255,236,190,.9)'; g.lineWidth = 2.4; g.beginPath(); g.arc(0, 0, 70, 0, TAU); g.stroke(); cloud(g, 0, 6, 46, 0, 4.4, 1); cloud(g, -36, -34, 17, 1, 3, -1); cloud(g, 40, -30, 17, 2, 3, 1); cloud(g, 2, 54, 13, 3, 2.6, -1); }); ink(g, 2.6, d);
  }, { ss: 1.6, seed: 61 }));
}

// ———— straw boat, one opaque sprite per side: blue cloth cabin behind, a wall of straw sheaves, the hull ————
export const SHEAF = []; for (let k = 0; k < 8; k++) SHEAF.push(-312 + k * 85);
export function strawBoat(side, SC) {
  const r = mulberry(400 + side);
  const p = piece([-430, -320, 480, 70], g => {
    drawPiece(g, SC.straw.cabin); g.globalCompositeOperation = 'source-over';
    // eave of the cloth cabin
    const ev = q => { q.moveTo(-318, -236); for (let x = -318; x < 316; x += 42) q.quadraticCurveTo(x + 21, -204, x + 42, -236); q.lineTo(312, -254); q.lineTo(-314, -254); q.closePath(); }; fill(g, DYE.red, ev); within(g, ev, () => { for (let x = -297; x < 316; x += 42) coin(g, x, -238, 7); }); ink(g, 1.8, ev);
    for (const [k, bx] of [...SHEAF.entries()].sort((a, b) => (a[0] % 2) - (b[0] % 2))) {
      const w = 44, y0 = -44, y1 = -214 - r() * 14, lean = (r() - .5) * 8, pts = [];
      for (let i = 0; i <= 12; i++) { const u = i / 12, x = bx - w * 1.06 + u * w * 2.12 + lean; pts.push([x, y1 - (i % 2 ? 20 + r() * 16 : 0) - Math.sin(u * 3.14) * 14]); }     // frayed heads
      const sh = q => { q.moveTo(bx - w, y0); q.quadraticCurveTo(bx - w * .96, -84, bx - w * .7, -104); q.quadraticCurveTo(bx - w * 1.02, -130, bx - w * .8, -168); q.quadraticCurveTo(bx - w * .98, -190, pts[0][0], pts[0][1]); for (const a of pts.slice(1)) q.lineTo(...a); q.quadraticCurveTo(bx + w * .98, -190, bx + w * .8, -168); q.quadraticCurveTo(bx + w * 1.02, -130, bx + w * .7, -104); q.quadraticCurveTo(bx + w * .96, -84, bx + w, y0); q.closePath(); };
      g.fillStyle = '#fff'; g.beginPath(); sh(g); g.fill(); fill(g, side ? (k % 2 ? '#dfae4e' : '#d29a37') : (k % 2 ? '#e3b65c' : '#cf9a3c'), sh);
      within(g, sh, () => { for (let i = -6; i <= 6; i++) { const u = i / 6, j = r() * 3; g.strokeStyle = i % 3 ? 'rgba(96,54,16,.5)' : 'rgba(255,240,200,.75)'; g.lineWidth = i % 3 ? 1.5 : 2.2; g.beginPath(); g.moveTo(bx + u * w, y0); g.quadraticCurveTo(bx + u * w * .9 + j, -84, bx + u * w * .62, -104); g.quadraticCurveTo(bx + u * w * .98, -134, bx + u * w * .74, -168); g.lineTo(bx + u * w * 1.05 + lean, y1 - 40); g.stroke(); } });
      ink(g, 1.8, sh);
      for (const y of [-104, -168]) { const b = q => q.roundRect(bx - w * .82, y - 6, w * 1.64, 12, 4); fill(g, DYE.crim, b); g.strokeStyle = 'rgba(255,226,170,.8)'; g.lineWidth = 1.2; for (let x = bx - w * .7; x < bx + w * .75; x += 9) { g.beginPath(); g.moveTo(x, y + 5); g.lineTo(x + 5, y - 5); g.stroke(); } ink(g, 1.4, b); }
    }
    drawPiece(g, SC.straw.hull);
  }, { ss: 1.25, seed: 134 + side, tex: false });
  return solidP(p);
}

// ———— the war drum seen from the front; its nails light up as it charges ————
export const NAILS = 20;
export function drumFace() {
  return solidP(piece([-120, -120, 120, 120], g => {
    const d = q => q.arc(0, 0, 112, 0, TAU), f = q => q.arc(0, 0, 80, 0, TAU);
    fill(g, DYE.red, d); within(g, d, () => { g.strokeStyle = 'rgba(70,8,4,.5)'; g.lineWidth = 2; for (const r of [107, 85]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); } });
    for (let i = 0; i < NAILS; i++) { const a = -Math.PI / 2 + i / NAILS * TAU, x = Math.cos(a) * 96, y = Math.sin(a) * 96; fill(g, '#4a0d08', q => q.arc(x, y, 7, 0, TAU)); }
    g.fillStyle = '#fff'; g.beginPath(); f(g); g.fill(); fill(g, '#ecd2a0', f);
    for (let k = 0; k < 3; k++) { g.save(); g.rotate(k / 3 * TAU + .3); const t = q => { q.moveTo(0, -6); q.bezierCurveTo(-34, -10, -44, -46, -16, -62); q.bezierCurveTo(8, -72, 32, -58, 28, -36); q.bezierCurveTo(25, -20, 6, -20, 6, -34); q.bezierCurveTo(-2, -20, 10, -8, 0, -6); q.closePath(); }; fill(g, DYE.red, t); ink(g, 1.8, t); g.restore(); }
    ink(g, 2, q => q.arc(0, 0, 73, 0, TAU), 'rgba(120,60,20,.6)'); ink(g, 3, d); ink(g, 2.4, f);
  }, { ss: 2, seed: 340 }));
}
export function stickPiece() { return solidP(piece([-14, -128, 14, 24], g => { const s = q => q.roundRect(-4.5, -96, 9, 116, 4); fill(g, '#7a4522', s); ink(g, 1.4, s); fill(g, DYE.gold, q => q.rect(-5, -2, 10, 5)); const h = q => q.ellipse(0, -106, 11, 15, 0, 0, TAU); fill(g, DYE.red, h); within(g, h, () => cut(g, q => q.arc(0, -106, 4, 0, TAU))); ink(g, 1.6, h); }, { ss: 2, seed: 341 })); }

// ———— the stage board along the bottom edge: lacquered wood, a carved fret that lets the lamps through ————
export function board(w, h, k) {                    // css size, resolution; its top edge sits at y = 0
  const [c, g] = canvas(w * k, (h + 12) * k); g.setTransform(k, 0, 0, k, 0, 12 * k); const r = mulberry(9);
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5a2413'); gr.addColorStop(.18, '#3a150b'); gr.addColorStop(1, '#260d07'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.globalAlpha = .22; g.strokeStyle = '#000'; for (let i = 0; i < h * .7; i++) { const y = r() * h; g.lineWidth = .4 + r(); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + (r() - .5) * 8, w * .7, y + (r() - .5) * 8, w, y + (r() - .5) * 4); g.stroke(); } g.globalAlpha = 1;
  const s = clamp(h / 90, .62, 1.15);
  g.fillStyle = '#a02217'; g.fillRect(0, -5 * s, w, 11 * s); g.fillStyle = '#e0ac4c'; g.fillRect(0, 6 * s, w, 1.8 * s); g.fillRect(0, -6.5 * s, w, 1.8 * s);
  g.strokeStyle = '#ffeec2'; g.lineWidth = 2 * s; g.lineJoin = 'miter'; g.beginPath(); const u = 7 * s, y = 26 * s; for (let x = -u; x < w + u; x += u * 5) { g.moveTo(x, y); g.lineTo(x, y - u * 1.6); g.lineTo(x + u * 3.4, y - u * 1.6); g.lineTo(x + u * 3.4, y - u * .1); g.lineTo(x + u * 1.6, y - u * .1); g.lineTo(x + u * 1.6, y - u * .8); g.moveTo(x, y); g.lineTo(x + u * 5, y); } g.globalAlpha = .82; g.stroke(); g.globalAlpha = 1;
  g.fillStyle = '#c08f3f'; g.fillRect(0, 32 * s, w, 1.3 * s); return { c, w, h, s };
}

// Cao's fence, any length
export function fence(len, seed) {
  return solidP(piece([-10, -250, len + 10, 10], g => {
    const r = mulberry(seed);
    for (let x = 0; x < len; x += 30) { const h = 176 + r() * 34, st = q => poly(q, [[x, 0], [x + 25, 0], [x + 25, -h], [x + 12.5, -h - 28], [x, -h]]); fill(g, x % 60 ? '#7a4522' : DYE.brown, st); within(g, st, () => { g.strokeStyle = 'rgba(30,12,4,.45)'; g.lineWidth = 1.3; for (const d of [7, 13, 19]) { g.beginPath(); g.moveTo(x + d, 0); g.lineTo(x + d + (r() - .5) * 3, -h); g.stroke(); } }); ink(g, 1.6, st); }
    for (const y of [-50, -140]) { const b = q => q.rect(-6, y, len + 12, 17); fill(g, DYE.ink, b); within(g, b, () => beadLine(g, 0, y + 8.5, len, y + 8.5, 2.6, 15)); ink(g, 1.2, b); }
  }, { ss: 1.2, seed }));
}
