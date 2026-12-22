// Scenery pieces for 草船借箭: river and ground tiles, reeds, camps, banners, boats, fog strips, sun, moon, tent interior, arrow pile, props.
// Units: px on the 1920×1080 cloth at camera 1×. Each piece's pivot is noted next to it.
import { piece, drawPiece, fill, cut, cutLine, ink, within, smooth, poly, scales, scalesOpen, lattice, coin, cloud, beadLine, plum, meander, flameTongue, DYE } from './carve.js';
import { mulberry } from './lib.js';

export const FONT = 'Kai, WenKai';
export const RW = 1000;                 // river / ground tiles repeat every 1000 units (every pattern period divides it)
const TAU = Math.PI * 2;
const wavy = (amp, n, ph = 0) => x => amp * Math.sin(x / RW * TAU * n + ph);
const edge = (f, x0, x1) => q => { q.moveTo(x0, f(x0)); for (let x = x0 + 10; x <= x1; x += 10) q.lineTo(x, f(x)); };

// ———— river tile: pivot top-left, crest around y=0 ————
function riverTile(col, seed, crest = true) {
  const top = x => wavy(6, 4)(x) + wavy(3, 8, 1)(x);
  const body = q => { edge(top, 0, RW)(q); q.lineTo(RW, 300); q.lineTo(0, 300); q.closePath(); };
  return piece([0, -20, RW, 300], g => {
    fill(g, col, body);
    within(g, body, () => {
      for (let r = 0, y = 30; y < 300; r++, y += 26) for (let x = -50 + (r % 2) * 25; x <= RW + 50; x += 50) cutLine(g, 2, q => q.arc(x, y + 14, 17, Math.PI * 1.15, Math.PI * 1.85));
      if (crest) for (let x = 125; x < RW; x += 250) cloud(g, x, 14, 10, 0, 2, 1);
    });
    ink(g, 2.2, edge(top, 0, RW));
  }, { ss: 1.6, seed });
}
// ———— ground tile: pivot top-left ————
function groundTile(seed) {
  const top = x => wavy(5, 2, .5)(x) + wavy(3, 5)(x);
  const body = q => { edge(top, 0, RW)(q); q.lineTo(RW, 300); q.lineTo(0, 300); q.closePath(); };
  return piece([0, -20, RW, 300], g => {
    fill(g, DYE.hide2, body);
    within(g, body, () => {
      meander(g, -20, 26, RW + 40, 10, 2.2);
      for (let x = 25; x < RW + 50; x += 50) coin(g, x, 58, 10);
      for (let k = 0; k < 6; k++) cutLine(g, 2.4, q => { for (let x = 0; x <= RW; x += 10) { const y = 92 + k * 30 + wavy(6, 3, k)(x); x ? q.lineTo(x, y) : q.moveTo(x, y); } });
    });
    ink(g, 2.2, edge(top, 0, RW));
  }, { ss: 1.6, seed });
}
// ———— reeds: pivot = root line (y=0), a clump about 300 wide ————
function reeds(seed) {
  const r = mulberry(seed);
  return piece([-170, -330, 170, 10], g => {
    for (let k = 0; k < 15; k++) {
      const x = (r() - .5) * 280, h = 170 + r() * 140, lean = (r() - .5) * 70, w = 4 + r() * 3;
      const leaf = q => { q.moveTo(x - w, 0); q.quadraticCurveTo(x + lean * .3 - w, -h * .6, x + lean, -h); q.quadraticCurveTo(x + lean * .3 + w, -h * .6, x + w, 0); q.closePath(); };
      fill(g, k % 3 ? DYE.green : DYE.jade, leaf); ink(g, 1.1, leaf);
      if (k % 4 === 0) {                                    // seed head: a feathery plume
        const hx = x + lean, hy = -h, pl = q => smooth(q, [[hx - 5, hy + 4], [hx - 9, hy - 30], [hx + 2, hy - 58], [hx + 8, hy - 30], [hx + 5, hy + 4]]);
        fill(g, DYE.hide2, pl); within(g, pl, () => { for (let y = hy - 50; y < hy; y += 7) cutLine(g, 1, q => { q.moveTo(hx - 8, y + 4); q.lineTo(hx, y); q.lineTo(hx + 8, y + 4); }); }); ink(g, 1, pl);
      }
    }
  }, { ss: 2, seed });
}

// ———— banner: pivot = top of the pole; the flag hangs from the pole to the right ————
function flag(ch, col, seed) {
  const W = 170, H = 230;
  return piece([-6, -6, W + 30, H + 30], g => {
    const body = q => { q.moveTo(0, 0); q.lineTo(W, 0); for (let k = 0; k < 6; k++) { const y = (k + .5) * H / 6; q.lineTo(W + 24, y); q.lineTo(W, (k + 1) * H / 6); } for (let k = 4; k >= 0; k--) { q.lineTo(k * W / 5 + W / 10, H + 24); q.lineTo(k * W / 5, H); } q.closePath(); };
    fill(g, col, body);
    within(g, body, () => {
      meander(g, 6, 16, W - 6, 6, 1.6);
      g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.font = `700 150px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, W / 2, H / 2 + 14); g.restore();
    });
    ink(g, 2, body);
  }, { ss: 2, seed });
}
// Waving flag: the piece is drawn in vertical slices; each slice is shifted by a travelling wave that grows away from the pole
export function drawFlag(g, M, pc, t, amp = 1, ph = 0) {
  const n = 12, sw = pc.w / n;
  for (let i = 0; i < n; i++) {
    const x = pc.x0 + i * sw, u = Math.max(0, x) / 170, dy = Math.sin(t * 5 - u * 4 + ph) * 9 * u * amp, sx = 1 - .04 * amp * Math.cos(t * 5 - u * 4 + ph) * u;
    g.setTransform(M[0] * sx, M[1] * sx, M[2], M[3], M[0] * 0 + M[2] * dy + M[4], M[1] * 0 + M[3] * dy + M[5]);
    g.drawImage(pc.c, i * pc.c.width / n, 0, pc.c.width / n + 1, pc.c.height, x, pc.y0, sw + .6, pc.h);
  }
}
export function drawPole(g, M, len, w = 7) {    // pole from (0,0) down to (0,len) in M space
  g.setTransform(...M); g.fillStyle = DYE.brown; g.fillRect(-w / 2, -8, w, len + 8);
  g.fillStyle = DYE.gold; g.beginPath(); g.moveTo(0, -34); g.lineTo(8, -8); g.lineTo(-8, -8); g.closePath(); g.fill();
  g.strokeStyle = DYE.ink; g.lineWidth = 1.5; g.stroke(); g.strokeRect(-w / 2, -8, w, len + 8);
}

// ———— tents and camps: pivot = bottom centre ————
function tent(col, seed, w = 300, h = 230) {
  return piece([-w / 2 - 20, -h - 60, w / 2 + 20, 6], g => {
    const roof = q => smooth(q, [[-w / 2, -h * .35], [-w * .2, -h * .8], [0, -h], [w * .2, -h * .8], [w / 2, -h * .35]], false);
    const body = q => { q.moveTo(-w / 2 - 10, 0); q.lineTo(-w / 2, -h * .35); q.quadraticCurveTo(-w * .25, -h * .7, 0, -h); q.quadraticCurveTo(w * .25, -h * .7, w / 2, -h * .35); q.lineTo(w / 2 + 10, 0); q.closePath(); };
    fill(g, col, body);
    within(g, body, () => {
      lattice(g, -w / 2, -h, w / 2, -h * .38, 14, 2.4);
      for (let x = -w / 2 + 20; x < w / 2; x += 34) coin(g, x, -h * .3, 8);
      cut(g, q => { q.moveTo(-26, 0); q.lineTo(0, -h * .52); q.lineTo(26, 0); q.closePath(); });      // door
    });
    ink(g, 2.2, body); ink(g, 1.4, roof);
    const fin = q => poly(q, [[-4, -h], [4, -h], [3, -h - 40], [-3, -h - 40]]); fill(g, DYE.ink, fin);
    fill(g, DYE.red, q => { q.moveTo(3, -h - 40); q.lineTo(34, -h - 32); q.lineTo(3, -h - 22); q.closePath(); });
  }, { ss: 2, seed });
}
function palisade(len, seed) {           // Cao's water camp fence: pivot bottom-left, stakes up to ~230 tall
  return piece([-10, -260, len + 10, 10], g => {
    const r = mulberry(seed);
    for (let x = 0; x < len; x += 26) {
      const h = 190 + r() * 40, st = q => poly(q, [[x, 0], [x + 20, 0], [x + 20, -h], [x + 10, -h - 26], [x, -h]]);
      fill(g, DYE.brown, st); cutLine(g, 1.2, q => { q.moveTo(x + 10, -10); q.lineTo(x + 10, -h + 10); }); ink(g, 1.4, st);
    }
    for (const y of [-60, -150]) { const b = q => poly(q, [[-6, y], [len + 6, y + 4], [len + 6, y + 18], [-6, y + 14]]); fill(g, DYE.ink, b); within(g, b, () => beadLine(g, 0, y + 9, len, y + 13, 2.2, 13)); ink(g, 1.2, b); }
  }, { ss: 1.6, seed });
}
function tower(seed) {                   // watchtower: pivot bottom centre, ~520 tall
  return piece([-130, -560, 130, 10], g => {
    for (const s of [-1, 1]) { const leg = q => poly(q, [[s * 90, 0], [s * 90 - s * 14, 0], [s * 50, -380], [s * 50 + s * 12, -380]]); fill(g, DYE.brown, leg); ink(g, 1.4, leg); }
    for (let k = 0; k < 4; k++) { const y = -60 - k * 85; ink(g, 7, q => { q.moveTo(-84 + k * 9, y); q.lineTo(84 - k * 9, y - 70); q.moveTo(84 - k * 9, y); q.lineTo(-84 + k * 9, y - 70); }, DYE.brown); }
    const deck = q => poly(q, [[-110, -380], [110, -380], [100, -460], [-100, -460]]); fill(g, DYE.ink, deck);
    within(g, deck, () => { lattice(g, -110, -460, 110, -385, 16, 2.4); meander(g, -100, -395, 100, 6, 1.6); }); ink(g, 1.8, deck);
    const roof = q => poly(q, [[-128, -460], [128, -460], [70, -520], [-70, -520]]); fill(g, DYE.red, roof);
    within(g, roof, () => { for (let x = -110; x < 120; x += 22) cutLine(g, 1.6, q => { q.moveTo(x, -462); q.lineTo(x * .6, -518); }); }); ink(g, 1.8, roof);
  }, { ss: 2, seed });
}

// ———— boats ————
// Straw boat (pivot = waterline centre, prow to the right), in three parts so it can be assembled on screen:
// hull, the blue cloth cabin (青布幔子) behind, and the row of straw bundles (草把子) along the side (two sides: 0 and 1).
export const BUNDLES = [];               // bundle centres (local), for the arrows
const BL = 380;
for (let k = 0; k < 9; k++) BUNDLES.push([-BL * .82 + k * BL * .205, -110]);
function strawCabin(seed) {
  const L = BL;
  return piece([-L - 10, -310, L + 10, -90], g => {
    const cab = q => smooth(q, [[-L * .78, -100], [-L * .8, -250], [-L * .3, -296], [L * .3, -296], [L * .78, -250], [L * .76, -100]]);
    fill(g, DYE.blue, cab);
    within(g, cab, () => { lattice(g, -L, -300, L, -100, 18, 2.6); for (let x = -L * .7; x < L * .7; x += 56) cutLine(g, 2, q => { q.moveTo(x, -280); q.lineTo(x + 6, -110); }); });
    ink(g, 2.2, cab);
  }, { ss: 2, seed });
}
function strawHull(seed) {
  const L = BL;
  return piece([-L - 40, -130, L + 90, 60], g => {
    const hull = q => smooth(q, [[-L - 20, -84], [-L * .6, -60], [0, -56], [L * .6, -64], [L + 60, -112], [L + 40, -40], [L * .7, 30], [0, 44], [-L * .7, 30], [-L - 10, -20]]);
    fill(g, DYE.brown, hull);
    within(g, hull, () => {
      for (let k = 0; k < 4; k++) cutLine(g, 2, q => { q.moveTo(-L - 20, -40 + k * 20); q.quadraticCurveTo(0, -16 + k * 20, L + 60, -70 + k * 16); });
      beadLine(g, -L, -66, L * .8, -70, 3, 18);
      const ex = L + 6, ey = -52; cut(g, q => q.ellipse(ex, ey, 16, 10, -.2, 0, TAU)); fill(g, DYE.ink, q => q.arc(ex + 2, ey, 5, 0, TAU));      // boat eye
    });
    ink(g, 2.4, hull);
  }, { ss: 2, seed });
}
function strawBundles(side, seed) {
  return piece([-BL - 10, -190, BL + 10, -50], g => {
    for (const [bx, by] of BUNDLES) {
      const sh = q => smooth(q, [[bx - 30, by + 52], [bx - 22, by + 6], [bx - 30, by - 44], [bx - 14, by - 70], [bx + 14, by - 70], [bx + 30, by - 44], [bx + 22, by + 6], [bx + 30, by + 52]]);
      fill(g, side ? DYE.yellow : DYE.gold, sh);
      within(g, sh, () => { for (let i = -4; i <= 4; i++) cutLine(g, 1.3, q => { q.moveTo(bx + i * 6, by + 50); q.quadraticCurveTo(bx + i * 2.4, by + 4, bx + i * 6.5, by - 66); }); });
      ink(g, 1.6, sh);
      fill(g, DYE.ink, q => poly(q, [[bx - 24, by - 2], [bx + 24, by - 2], [bx + 24, by + 9], [bx - 24, by + 9]]));
    }
  }, { ss: 2, seed });
}
// small boat for 諸葛亮 (pivot = waterline centre, prow right)
function smallBoat(seed) {
  const L = 210;
  return piece([-L - 30, -120, L + 70, 60], g => {
    const hull = q => smooth(q, [[-L - 10, -70], [-L * .5, -44], [L * .5, -46], [L + 50, -96], [L + 30, -20], [L * .6, 26], [-L * .6, 26], [-L, -10]]);
    fill(g, DYE.brown, hull);
    within(g, hull, () => { for (let k = 0; k < 3; k++) cutLine(g, 2, q => { q.moveTo(-L - 10, -30 + k * 20); q.quadraticCurveTo(0, -10 + k * 18, L + 50, -60 + k * 16); }); beadLine(g, -L * .8, -50, L * .8, -52, 2.6, 16); cloud(g, L * .9, -50, 12, 0, 2, 1); });
    ink(g, 2.2, hull);
  }, { ss: 2, seed });
}
// Oar: pivot at the oarlock
function oar() {
  return piece([-14, -20, 14, 220], g => { ink(g, 5, q => { q.moveTo(0, -16); q.lineTo(0, 150); }, DYE.brown); const bl = q => smooth(q, [[-10, 140], [10, 140], [13, 210], [0, 218], [-13, 210]]); fill(g, DYE.brown, bl); within(g, bl, () => cutLine(g, 1.4, q => { q.moveTo(0, 150); q.lineTo(0, 206); })); ink(g, 1.4, bl); }, { ss: 2, seed: 9 });
}

// ———— fog strip (霧): a long chain of cloud heads, pale and mostly carved away; pivot = centre ————
function fogStrip(len, seed) {
  const r = mulberry(seed);
  return piece([-len / 2 - 60, -140, len / 2 + 60, 140], g => {
    const heads = [];
    for (let x = -len / 2; x <= len / 2; x += 150 + r() * 60) heads.push([x, (r() - .5) * 70, 60 + r() * 40]);
    const body = q => { for (const [x, y, rr] of heads) { q.moveTo(x + rr, y); q.arc(x, y, rr, 0, TAU); } q.rect(-len / 2, -26, len, 52); };
    fill(g, '#efe4cf', body, 'nonzero');
    for (const [x, y, rr] of heads) { cloud(g, x, y, rr * .72, r() * 6, 4, r() > .5 ? 1 : -1); cloud(g, x + rr * .55, y + rr * .35, rr * .3, r() * 6, 2.4, -1); }
    for (let x = -len / 2; x < len / 2; x += 46) cutLine(g, 3.2, q => { q.moveTo(x, -12); q.quadraticCurveTo(x + 20, -20, x + 36, -8); });
    ink(g, 1.4, body, 'rgba(120,100,80,.7)');
  }, { ss: 1.2, seed });
}

// ———— sun and moon (pivot = centre) ————
function sunPiece() {
  return piece([-170, -170, 170, 170], g => {
    for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; g.save(); g.rotate(a); fill(g, DYE.orange, q => flameTongue(q, 150, 46, k % 2 ? 1 : -1)); g.restore(); }
    const disc = q => q.arc(0, 0, 96, 0, TAU);
    fill(g, DYE.red, disc);
    within(g, disc, () => { cloud(g, 0, 0, 44, 0, 4, 1); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; coin(g, Math.cos(a) * 74, Math.sin(a) * 74, 9); } });
    ink(g, 2.4, disc);
    for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; g.save(); g.rotate(a); ink(g, 1.4, q => flameTongue(q, 150, 46, k % 2 ? 1 : -1)); g.restore(); }
  }, { ss: 2, seed: 61 });
}
function moonPiece() {
  return piece([-130, -130, 130, 130], g => {
    const cr = q => { q.arc(0, 0, 110, 0, TAU); q.moveTo(46 + 96, -28); q.arc(46, -28, 96, 0, TAU, true); };
    fill(g, DYE.white, cr, 'nonzero');
    within(g, cr, () => { cloud(g, -52, 40, 26, 1, 3, 1); cloud(g, -14, 82, 16, 2, 2.2, -1); for (let a = 2.1; a < 4.9; a += .3) coin(g, Math.cos(a) * 92, Math.sin(a) * 92, 6); });
    ink(g, 2.2, cr);
  }, { ss: 2, seed: 62 });
}

// ———— tent interior (帳中): valance + side curtains + folding screen + desk + candle stand ————
function valance(len, seed) {            // pivot top-left, ~150 deep
  return piece([0, -10, len, 170], g => {
    const band = q => { q.moveTo(0, 0); q.lineTo(len, 0); q.lineTo(len, 70); for (let x = len; x > 0; x -= 80) { q.quadraticCurveTo(x - 40, 120, x - 80, 70); } q.closePath(); };
    fill(g, DYE.red, band);
    within(g, band, () => { meander(g, -20, 30, len + 40, 10, 2.2); for (let x = 40; x < len; x += 80) coin(g, x, 66, 12); });
    ink(g, 2.2, band);
    for (let x = 0; x <= len; x += 80) { const ts = q => smooth(q, [[x - 6, 70], [x + 6, 70], [x + 10, 150], [x, 160], [x - 10, 150]]); fill(g, DYE.yellow, ts); within(g, ts, () => { for (let i = -2; i <= 2; i++) cutLine(g, .9, q => { q.moveTo(x + i * 3, 96); q.lineTo(x + i * 3.6, 154); }); }); ink(g, 1.2, ts); fill(g, DYE.ink, q => q.arc(x, 76, 7, 0, TAU)); }
  }, { ss: 1.6, seed });
}
function curtain(seed) {                 // pivot top centre, gathered by a tie
  return piece([-130, -10, 130, 900], g => {
    const c = q => smooth(q, [[-110, 0], [110, 0], [60, 380], [26, 470], [70, 640], [110, 890], [-110, 890], [-70, 640], [-26, 470], [-60, 380]]);
    fill(g, DYE.teal, c);
    within(g, c, () => { for (let i = -4; i <= 4; i++) cutLine(g, 2.4, q => { q.moveTo(i * 24, 10); q.quadraticCurveTo(i * 6, 440, i * 26, 880); }); lattice(g, -120, 700, 120, 890, 16, 2.6); });
    ink(g, 2.2, c);
    const tie = q => smooth(q, [[-40, 448], [40, 448], [44, 492], [-44, 492]]); fill(g, DYE.gold, tie); within(g, tie, () => plum(g, 0, 470, 9)); ink(g, 1.5, tie);
  }, { ss: 1.4, seed });
}
function screenPiece(seed) {             // three-panel folding screen, pivot bottom centre, 900 × 520
  return piece([-470, -540, 470, 10], g => {
    for (let k = -1; k <= 1; k++) {
      const x0 = k * 300 - 145, x1 = x0 + 290, p = q => poly(q, [[x0, 0], [x1, 0], [x1, -500], [x0, -500]]);
      fill(g, DYE.ink, p);
      within(g, p, () => {
        cut(g, q => q.rect(x0 + 22, -470, 246, 300));
        meander(g, x0 + 20, -146, x1 - 20, 8, 2);
        for (let x = x0 + 40; x < x1 - 20; x += 52) coin(g, x, -90, 13);
      });
      const pane = q => q.rect(x0 + 22, -470, 246, 300);
      fill(g, DYE.hide, pane);
      within(g, pane, () => {                                 // carved landscape: two peaks and a moon over water
        const m = q => { q.moveTo(x0 + 22, -200); q.lineTo(x0 + 90, -360 + k * 20); q.lineTo(x0 + 150, -260); q.lineTo(x0 + 205, -400 - k * 16); q.lineTo(x0 + 268, -230); q.lineTo(x0 + 268, -170); q.lineTo(x0 + 22, -170); q.closePath(); };
        fill(g, DYE.jade, m); within(g, m, () => { for (let j = 1; j < 6; j++) cutLine(g, 2, q => { q.moveTo(x0 + 22, -200 + j * 6 - 40 * j * .2); q.lineTo(x0 + 268, -230 + j * 10); }); }); ink(g, 1.4, m);
        for (let j = 0; j < 3; j++) cutLine(g, 2, q => { q.moveTo(x0 + 40, -190 + j * 8); q.quadraticCurveTo(x0 + 145, -198 + j * 8, x0 + 250, -190 + j * 8); });
        cloud(g, x0 + 70 + (k + 1) * 50, -430, 16, k, 2.2, 1);
      });
      ink(g, 2, p); ink(g, 1.6, pane);
    }
  }, { ss: 1.4, seed });
}
function deskPiece(seed) {               // low desk (案), pivot = top centre of the desk surface; 420 wide, legs 170
  return piece([-230, -20, 230, 190], g => {
    const top = q => poly(q, [[-220, -8], [220, -8], [212, 22], [-212, 22]]); fill(g, DYE.red, top); within(g, top, () => meander(g, -210, 14, 210, 7, 1.8)); ink(g, 2, top);
    for (const s of [-1, 1]) { const lg = q => smooth(q, [[s * 190, 22], [s * 168, 22], [s * 160, 120], [s * 180, 170], [s * 206, 180], [s * 204, 160], [s * 186, 120]]); fill(g, DYE.ink, lg); cloud(g, s * 182, 150, 10, 0, 1.6, s); ink(g, 1.4, lg); }
    const apron = q => poly(q, [[-168, 22], [168, 22], [150, 56], [-150, 56]]); fill(g, DYE.ink, apron); within(g, apron, () => { for (let x = -130; x <= 130; x += 52) coin(g, x, 38, 10); }); ink(g, 1.4, apron);
    // brush stand + scroll on the desk
    const sc = q => poly(q, [[60, -8], [170, -8], [170, -26], [60, -26]]); fill(g, DYE.hide, sc); cutLine(g, 1.2, q => { q.moveTo(70, -17); q.lineTo(160, -17); }); ink(g, 1.4, sc);
    const bs = q => poly(q, [[-150, -8], [-110, -8], [-114, -52], [-146, -52]]); fill(g, DYE.ink, bs); ink(g, 1.2, bs);
    for (const dx of [-140, -130, -122]) ink(g, 2.4, q => { q.moveTo(-130 + (dx + 130) * .6, -52); q.lineTo(dx, -96); }, DYE.brown);
  }, { ss: 2, seed });
}
function candleStand(seed) {             // pivot = floor; the flame sits at (0,-312)
  return piece([-60, -330, 60, 10], g => {
    const st = q => poly(q, [[-6, 0], [6, 0], [5, -270], [-5, -270]]); fill(g, DYE.brown, st); ink(g, 1.2, st);
    const ft = q => smooth(q, [[-52, 4], [52, 4], [30, -14], [0, -24], [-30, -14]]); fill(g, DYE.ink, ft); ink(g, 1.2, ft);
    const dish = q => smooth(q, [[-34, -270], [34, -270], [24, -284], [-24, -284]]); fill(g, DYE.gold, dish); ink(g, 1.2, dish);
    const cdl = q => poly(q, [[-8, -282], [8, -282], [8, -300], [-8, -300]]); fill(g, DYE.white, cdl); ink(g, 1.1, cdl);
  }, { ss: 2, seed });
}
function flamePiece(v) {                 // little candle flame, pivot = wick
  return piece([-14, -42, 14, 4], g => { fill(g, DYE.orange, q => flameTongue(q, 38, 18, v ? 1 : -1)); fill(g, DYE.yellow, q => flameTongue(q, 22, 9, v ? 1 : -1)); }, { ss: 3, seed: 70 + v, tex: false });
}
// ———— props ————
function spear(seed, len = 520) {        // pivot = grip point, blade up (−y)
  return piece([-20, -len * .62 - 60, 20, len * .38 + 10], g => {
    ink(g, 5, q => { q.moveTo(0, len * .38); q.lineTo(0, -len * .62); }, DYE.brown);
    const bl = q => smooth(q, [[-8, -len * .62], [8, -len * .62], [10, -len * .62 - 26], [0, -len * .62 - 58], [-10, -len * .62 - 26]]); fill(g, DYE.white, bl); cutLine(g, 1.2, q => { q.moveTo(0, -len * .62 - 6); q.lineTo(0, -len * .62 - 46); }); ink(g, 1.6, bl);
    const ts = q => smooth(q, [[-5, -len * .62 + 2], [5, -len * .62 + 2], [16, -len * .62 + 40], [0, -len * .62 + 52], [-16, -len * .62 + 40]]); fill(g, DYE.red, ts); for (let i = -2; i <= 2; i++) cutLine(g, .9, q => { q.moveTo(i * 2, -len * .62 + 8); q.lineTo(i * 5, -len * .62 + 46); }); ink(g, 1.1, ts);
  }, { ss: 2, seed });
}
function bow(seed) {                      // pivot = grip; the bow curves forward (+x), string behind
  return piece([-20, -130, 50, 130], g => {
    const b = q => { q.moveTo(-4, -120); q.quadraticCurveTo(70, 0, -4, 120); q.lineTo(2, 118); q.quadraticCurveTo(58, 0, 2, -118); q.closePath(); };
    fill(g, DYE.brown, b); ink(g, 1.3, b);
    ink(g, 1, q => { q.moveTo(-2, -119); q.lineTo(-2, 119); }, '#5a4030');
    const gp = q => q.rect(14, -12, 14, 24); fill(g, DYE.red, gp); ink(g, 1, gp);
  }, { ss: 2, seed });
}
function drumPiece(seed) {               // big war drum on a stand, pivot = floor centre
  return piece([-160, -330, 160, 10], g => {
    for (const s of [-1, 1]) ink(g, 8, q => { q.moveTo(s * 120, 0); q.lineTo(-s * 70, -190); }, DYE.brown);
    const d = q => smooth(q, [[-120, -300], [120, -300], [138, -230], [120, -150], [-120, -150], [-138, -230]]);
    fill(g, DYE.red, d);
    within(g, d, () => { cloud(g, -40, -226, 30, 0, 3, 1); cloud(g, 44, -226, 30, 2, 3, -1); for (let x = -110; x <= 110; x += 22) { coin(g, x, -288, 6); coin(g, x, -162, 6); } });
    ink(g, 2.4, d);
  }, { ss: 2, seed });
}
function drumstick() { return piece([-10, -110, 10, 20], g => { ink(g, 5, q => { q.moveTo(0, 14); q.lineTo(0, -96); }, DYE.brown); fill(g, DYE.red, q => q.arc(0, -100, 9, 0, TAU)); ink(g, 1.2, q => q.arc(0, -100, 9, 0, TAU)); }, { ss: 2, seed: 80 }); }

// ———— the pile of arrows on the south bank (pivot = bottom centre, ~760 × 330) ————
function arrowPile(seed) {
  return piece([-420, -380, 420, 10], g => {
    const r = mulberry(seed);
    const rows = [[-330, 330, 0], [-260, 260, -62], [-190, 190, -124], [-120, 120, -186], [-50, 50, -248]];
    for (const [x0, x1, y] of rows) for (let x = x0; x <= x1; x += 70) bundle(g, x + (r() - .5) * 10, y - 30, (r() - .5) * .25, r);
  }, { ss: 2, seed });
}
function bundle(g, x, y, a, r) {           // one bundle of arrows lying sideways, tied twice
  g.save(); g.translate(x, y); g.rotate(a);
  for (let k = 0; k < 7; k++) {
    const dy = -18 + k * 6, sk = (r() - .5) * 4;
    ink(g, 1.8, q => { q.moveTo(-58, dy + sk); q.lineTo(58, dy - sk); }, DYE.brown);
    fill(g, DYE.ink, q => poly(q, [[58, dy - sk - 3], [70, dy - sk], [58, dy - sk + 3]]));
    fill(g, k % 2 ? DYE.red : DYE.white, q => poly(q, [[-58, dy + sk], [-46, dy + sk - 5], [-40, dy + sk], [-46, dy + sk + 5]]));
  }
  for (const bx of [-18, 22]) fill(g, DYE.ink, q => poly(q, [[bx - 4, -24], [bx + 4, -24], [bx + 4, 24], [bx - 4, 24]]));
  g.restore();
}

let S = null;
export function buildScenery() {
  if (S) return S;
  S = {
    river: [riverTile(DYE.blue, 101), riverTile(DYE.teal, 102)], ground: groundTile(103),
    reeds: [reeds(104), reeds(105)], flags: { cao: flag('曹', DYE.ink, 111) },
    tentA: tent(DYE.hide, 121), tentB: tent(DYE.hide2, 122, 240, 190), palisade: palisade(1100, 123), tower: tower(124),
    straw: { hull: strawHull(131), cabin: strawCabin(132), bundles: [strawBundles(0, 134), strawBundles(1, 135)] },
    fog: [fogStrip(2600, 141), fogStrip(2600, 142)], sun: sunPiece(), moon: moonPiece(),
    bow: bow(162), drum: drumPiece(163), stick: drumstick(), pile: arrowPile(171)
  };
  return S;
}
// River across [x0,x1] at height y, flowing by `off` (tiles repeat); tile k: 0 = deep blue (back), 1 = teal (front)
export function drawRiver(g, Cam, y, x0, x1, off = 0, k = 0) {
  const S = buildScenery(), tl = S.river[k];
  for (let x = Math.floor((x0 - off) / RW) * RW + off; x < x1; x += RW) { g.setTransform(Cam[0], 0, 0, Cam[3], Cam[0] * x + Cam[4], Cam[3] * y + Cam[5]); drawPiece(g, tl); }
}
export function drawGround(g, Cam, y, x0, x1) {
  const S = buildScenery();
  for (let x = Math.floor(x0 / RW) * RW; x < x1; x += RW) { g.setTransform(Cam[0], 0, 0, Cam[3], Cam[0] * x + Cam[4], Cam[3] * y + Cam[5]); drawPiece(g, S.ground); }
}
// Arrows stuck into the straw bundles: they come from the upper left, so each tail points up-left in world space whichever way the boat faces.
const STUCK = (() => { const r = mulberry(7), a = []; for (let i = 0; i < 240; i++) a.push([Math.floor(r() * 9), (r() - .5) * 40, (r() - .5) * 100, -2.55 + (r() - .5) * .35, 74 + r() * 28]); return a; })();
function drawStuck(g, M, n, seed) {
  const k = Math.hypot(M[0], M[1]);
  for (let i = 0; i < n; i++) {
    const [b, dx, dy, a, len] = STUCK[(seed * 53 + i) % STUCK.length], [bx, by] = BUNDLES[b];
    const lx = bx + dx, ly = by + dy * .6, X = M[0] * lx + M[2] * ly + M[4], Y = M[1] * lx + M[3] * ly + M[5];
    const ca = Math.cos(a), sa = Math.sin(a);
    g.setTransform(k * ca, k * sa, -k * sa, k * ca, X, Y);
    g.strokeStyle = '#3a2010'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(len, 0); g.stroke();
    g.fillStyle = i % 3 ? DYE.white : DYE.red; g.beginPath(); g.moveTo(len, 0); g.lineTo(len - 18, -8); g.lineTo(len - 26, 0); g.lineTo(len - 18, 8); g.closePath(); g.fill();
  }
}
// One straw boat. o: {s, face (+1 prow right … −1 prow left; passes through 0 when turning), cabin, bundles (0..1 pressed on), stuck:[side0, side1], seed, inside(M) draws people between cabin and bundles}
export function drawBoat(g, Cam, x, y, o = {}) {
  const P = buildScenery().straw, s = o.s ?? 1, f = o.face ?? 1;
  const M = [Cam[0] * s * f, 0, 0, Cam[3] * s, Cam[0] * x + Cam[4], Cam[3] * y + Cam[5]];
  const side = f <= 0 ? 0 : 1;          // side 0 faces Cao's camp on the way in (prow left); after the turn, side 1
  if ((o.cabin ?? 1) > 0) { g.save(); g.globalAlpha = o.cabin ?? 1; g.setTransform(...M); drawPiece(g, P.cabin); g.restore(); }
  if (o.inside) o.inside(M);
  const b = o.bundles ?? 1;
  if (b > 0) {
    const lift = 1 - b, Mb = lift > 0 ? [M[0] * (1 + lift * .6), 0, 0, M[3] * (1 + lift * .6), M[4], M[5] - lift * 120 * Cam[3]] : M;
    g.save(); g.globalAlpha = Math.min(1, b * 1.5); if (lift > 0) g.filter = `blur(${lift * 20 * Cam[0]}px)`; g.setTransform(...Mb); drawPiece(g, P.bundles[side]); g.restore();
  }
  g.setTransform(...M); drawPiece(g, P.hull);
  const n = (o.stuck || [0, 0])[side]; if (n > 0 && b >= 1) drawStuck(g, M, Math.min(60, Math.round(n)), (o.seed || 0) * 2 + side);
  return M;
}

export { bundle };
