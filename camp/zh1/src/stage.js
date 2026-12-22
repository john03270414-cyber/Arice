// Cut-letter plaques (dark hide with a red, fretted border; the characters are carved out so the lamp shines through them):
// the title, the day plaques, and the military order (軍令狀) written in vertical columns.
import { piece, fill, cut, ink, within, meander, coin, cloud, DYE } from './carve.js';
import { FONT } from './scenery.js';

function frame(g, w, h) {
  const outer = q => { const r = 26; q.moveTo(-w / 2 + r, -h / 2); q.lineTo(w / 2 - r, -h / 2); q.quadraticCurveTo(w / 2 + 14, -h / 2 - 14, w / 2, -h / 2 + r); q.lineTo(w / 2, h / 2 - r); q.quadraticCurveTo(w / 2 + 14, h / 2 + 14, w / 2 - r, h / 2); q.lineTo(-w / 2 + r, h / 2); q.quadraticCurveTo(-w / 2 - 14, h / 2 + 14, -w / 2, h / 2 - r); q.lineTo(-w / 2, -h / 2 + r); q.quadraticCurveTo(-w / 2 - 14, -h / 2 - 14, -w / 2 + r, -h / 2); q.closePath(); };
  fill(g, '#3a1a10', outer);
  const band = q => { outer(q); q.rect(-w / 2 + 26, -h / 2 + 26, w - 52, h - 52); };
  fill(g, DYE.red, band);
  within(g, band, () => { meander(g, -w / 2 + 30, -h / 2 + 20, w / 2 - 30, 5, 1.6); meander(g, -w / 2 + 30, h / 2 - 7, w / 2 - 30, 5, 1.6); for (let y = -h / 2 + 40; y < h / 2 - 30; y += 22) { coin(g, -w / 2 + 13, y, 6); coin(g, w / 2 - 13, y, 6); } });
  for (const [x, y] of [[-w / 2 + 13, -h / 2 + 13], [w / 2 - 13, -h / 2 + 13], [-w / 2 + 13, h / 2 - 13], [w / 2 - 13, h / 2 - 13]]) { fill(g, DYE.green, q => q.arc(x, y, 20, 0, 7)); cloud(g, x, y, 12, 0, 2, 1); ink(g, 2, q => q.arc(x, y, 20, 0, 7)); }
  ink(g, 2.5, outer); ink(g, 1.8, q => q.rect(-w / 2 + 26, -h / 2 + 26, w - 52, h - 52));
}
const carve = (g, text, x, y, size, wt = 700, ls = 0) => { g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${wt} ${size}px ${FONT}`; const c = [...text], n = c.length; c.forEach((ch, i) => g.fillText(ch, x + (i - (n - 1) / 2) * (size + ls), y)); g.restore(); };
function seal(g, x, y, s, a, b) {          // vermilion seal with two carved characters (stacked)
  fill(g, '#b3261b', q => q.rect(x, y, s, s)); carve(g, a, x + s / 2, y + s * .29, s * .42, 700); carve(g, b, x + s / 2, y + s * .71, s * .42, 700); ink(g, 2, q => q.rect(x, y, s, s));
}
function plaque(w, h, draw, seed) { return piece([-w / 2 - 30, -h / 2 - 30, w / 2 + 30, h / 2 + 30], g => { frame(g, w, h); draw(g); }, { ss: 2, seed }); }

let P = null;
export function buildStage() {
  if (P) return P;
  P = {
    title: plaque(1100, 400, g => { carve(g, '草船借箭', -40, -18, 196, 700, 24); carve(g, '三國故事', -40, 128, 56, 700, 30); seal(g, 400, -150, 100, '皮', '影'); }, 201)
  };
  return P;
}

export { plaque, carve, frame };
