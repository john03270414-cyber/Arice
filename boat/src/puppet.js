// Jointed shadow puppets for 草船借箭: 諸葛亮, 周瑜, 魯肅, 曹操 and small soldiers.
// Local frame: origin at the waist, facing right, y down, units = screen px at camera 1×.
// A pose is drawn with M = Cam · T(x,y) · S(dir·s, s) · R(rot) · (local piece matrices), so mirroring and scale never touch the IK.
import { piece, drawPiece, fill, cut, cutLine, ink, within, smooth, poly, scales, scalesOpen, lattice, coin, cloud, beads, beadLine, plum, waves, meander, rivet, DYE } from './carve.js';

export const mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
export const T = (x, y) => [1, 0, 0, 1, x, y];
export const R = a => { const c = Math.cos(a), s = Math.sin(a); return [c, s, -s, c, 0, 0]; };
export const S = (kx, ky = kx) => [kx, 0, 0, ky, 0, 0];
export const ap = (M, x, y) => [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]];
const set = (g, M) => g.setTransform(M[0], M[1], M[2], M[3], M[4], M[5]);

export const J = { neck: [7, -122], shF: [16, -106], shB: [1, -110], rod: [5, -117], hipF: [10, 52], hipB: [-8, 50], elbow: [0, 62], wrist: [0, 54] };
export const LEGLEN = 274;              // waist → boot sole
const UA = 62, FA = 54, HANDR = 13;
const HK = 1.2;                         // head pieces drawn 1.2× (big shadow-puppet heads)

// ———————————————————————————— shared parts ————————————————————————————
// Profile face (facing right) in head units; the same carved profile, features vary per character
const FACE = [[-6, 6], [8, 6], [9, -6], [13, -12], [18, -15], [19.5, -19], [21, -21.5], [19.5, -23.2], [22.5, -24.5], [21.5, -28], [24, -29.5], [27.5, -32.5], [22, -42], [18.5, -52], [17.5, -60], [17, -65], [-2, -64], [-6, -56], [-5, -40], [-9, -26], [-10, -10]];
function openFace(g, o = {}) {           // 空臉: the face is cut away; only thin strips of hide carry the features
  ink(g, 2.3, q => poly(q, FACE.slice(1, 17), false));
  ink(g, 1.2, q => { q.moveTo(16.5, -15); q.quadraticCurveTo(6, -9, -6, -24); });                       // cheek line
  // eye (long almond, calm) + brow
  ink(g, 1.5, q => { q.moveTo(15.5, -44.2); q.quadraticCurveTo(8, -48.2, -1, -46); q.quadraticCurveTo(-4, -46.5, -6.5, -49.5); });
  ink(g, 1.05, q => { q.moveTo(15, -43.6); q.quadraticCurveTo(8, -41.8, 1.5, -44.6); });
  g.beginPath(); g.arc(9.5, -45, 1.9, 0, Math.PI * 2); g.fillStyle = DYE.ink; g.fill();
  const browUp = o.brow || 0;           // + = brows raised at the inner end (proud), − = knitted (stern)
  fill(g, DYE.ink, q => smooth(q, [[17.5, -51.4 - browUp], [10, -54.2], [0, -56.4], [-8, -59.8], [-7, -57.2], [1, -53.8], [10, -51.6], [17, -49.8 - browUp]]));
  ink(g, 1.1, q => { q.moveTo(23.8, -30.3); q.quadraticCurveTo(21, -31.5, 21.6, -28.4); });              // nostril
  ink(g, 1.2, q => { q.moveTo(20.5, -23.4); q.lineTo(15.5, -22.6); });                                    // mouth
  ink(g, 1.3, q => { q.moveTo(-3, -40); q.bezierCurveTo(-9, -41, -10, -30, -4.5, -30.5); });              // ear
  if (o.old) {                                                                                            // age lines (魯肅)
    ink(g, .9, q => { q.moveTo(14, -38); q.quadraticCurveTo(10, -35, 4, -37); });
    ink(g, .9, q => { q.moveTo(19, -27); q.quadraticCurveTo(14, -24, 13, -18); });
  }
}
function solidFace(g, col) {             // 實臉: the face is left as dyed hide, features carved as slits (曹操)
  const f = q => poly(q, FACE);
  fill(g, col, f);
  within(g, f, () => {
    cutLine(g, 1.6, q => { q.moveTo(16, -44); q.quadraticCurveTo(9, -49, -2, -46); });                   // narrow eye slit
    cut(g, q => { q.arc(10, -45.5, 1.8, 0, 7); });
    cutLine(g, 1.0, q => { q.moveTo(19, -27); q.quadraticCurveTo(13, -22, 13, -16); });                   // cheek fold
    cutLine(g, 1.0, q => { q.moveTo(15, -36); q.lineTo(5, -38); });
  });
  fill(g, DYE.ink, q => smooth(q, [[18, -49], [12, -55], [2, -58.5], [-8, -59], [-6, -56], [2, -54.5], [11, -51.5], [16.5, -47.5]]));   // sharp brow slanting up
  ink(g, 2.2, f);
  ink(g, 1.2, q => { q.moveTo(20.5, -23.4); q.lineTo(15.5, -22.2); });
  ink(g, 1.3, q => { q.moveTo(-3, -40); q.bezierCurveTo(-9, -41, -10, -30, -4.5, -30.5); });
}
function hairBack(g) {                   // black hair behind the face, carved with strands
  const hair = q => poly(q, [[-2, -64], [-18, -64], [-28, -58], [-31, -40], [-27, -18], [-17, 2], [-6, 7], [-10, -10], [-9, -26], [-4.5, -33], [-5, -40], [-6, -56]]);
  fill(g, DYE.ink, hair);
  within(g, hair, () => { for (let k = 0; k < 6; k++) cutLine(g, .7, q => { q.moveTo(-6 - k * 3, -60); q.quadraticCurveTo(-24 - k * 1.2, -40 + k * 2, -16 - k * 1.5, -2 + k); }); });
}

// Upper arm / forearm / hands — sleeve colours per character
function upperArm(col, deco, seed) {
  const sl = q => smooth(q, [[-13, -2], [13, -2], [12, 56], [-11, 56]]);
  return piece([-30, -30, 30, 76], g => {
    fill(g, col, sl); fill(g, col, q => q.arc(0, 62, 10, 0, Math.PI * 2));
    within(g, sl, () => deco(g, -15, 0, 15, 58));
    ink(g, 1.6, sl); ink(g, 1.5, q => q.arc(0, 62, 10, 0, Math.PI * 2));
    const gd = q => smooth(q, [[-20, -12], [-7, -24], [13, -22], [23, -7], [16, 11], [0, 17], [-18, 8]]);       // shoulder round
    fill(g, DYE.gold, gd); cloud(g, 1, -4, 8, 0, 1.5);
    within(g, gd, () => { const pts = []; for (let k = 0; k < 12; k++) { const a = .2 + k / 11 * 2.6; pts.push([Math.cos(a) * 16, -3 + Math.sin(a) * 14]); } beads(g, pts, 1.5); });
    ink(g, 1.6, gd);
  }, { seed });
}
function foreArm(col, cuff, deco, seed, sleeve = 0) {
  return piece([-22, -12, 22, 62 + sleeve], g => {
    fill(g, col, q => q.arc(0, 0, 9, 0, Math.PI * 2)); ink(g, 1.4, q => q.arc(0, 0, 9, 0, Math.PI * 2));
    const cf = q => smooth(q, [[-10, -2], [10, -2], [11, 36], [-9, 36]]);
    fill(g, col, cf); within(g, cf, () => deco(g, -12, 4, 12, 36)); ink(g, 1.5, cf);
    // cuff (scholars: a wide flaring "water sleeve" 水袖, hanging below the wrist)
    const br = sleeve ? q => smooth(q, [[-11, 30], [11, 30], [17, 50], [16, 60 + sleeve], [4, 64 + sleeve], [-14, 58 + sleeve], [-15, 44]]) : q => poly(q, [[-9, 31], [9, 31], [8, 56], [-8, 56]]);
    fill(g, cuff, br);
    within(g, br, () => { if (sleeve) { for (let y = 38; y < 60 + sleeve; y += 7) cutLine(g, 1.2, q => { q.moveTo(-12, y); q.quadraticCurveTo(0, y + 3, 13, y - 1); }); } else lattice(g, -10, 31, 10, 56, 7, 1.5); });
    ink(g, 1.4, br);
  }, { seed });
}
function hand(kind, seed) {
  const K = 1.15;
  return piece([-16, -6, 18, 30], g => {
    g.scale(K, K);
    const f = kind === 'grip'
      ? q => smooth(q, [[-7, -1], [7, -1], [11, 7], [11, 17], [5, 22], [-5, 21], [-9, 12]])
      : q => smooth(q, [[-7, -1], [7, -1], [12, 8], [13, 16], [8, 21], [-2, 22], [-8, 14]]);
    fill(g, DYE.skin, f);
    if (kind === 'grip') { cut(g, q => { q.ellipse(1.5, 12.5, 2.6, 3.4, 0, 0, Math.PI * 2); }); for (const y of [9, 13.5, 18]) cutLine(g, .8, q => { q.moveTo(5, y); q.lineTo(10, y + .5); }); }
    else { cutLine(g, .8, q => { q.moveTo(3, 7); q.quadraticCurveTo(9, 10, 8, 17); }); cutLine(g, .8, q => { q.moveTo(-2, 12); q.lineTo(4, 18); }); }
    ink(g, 1.5, f);
  }, { seed });
}
function leg(trouser, boot, seed, short = false) {
  return piece([-22, -12, 50, 226], g => {
    const tr = q => smooth(q, [[-13, -8], [13, -8], [15, 60], [15, 100], [13, 130], [-11, 132], [-14, 100], [-14, 60]]);
    fill(g, trouser, tr);
    within(g, tr, () => { lattice(g, -16, 40, 18, 132, 9, 1.6); });
    ink(g, 1.7, tr);
    const bt = q => smooth(q, [[-13, 118], [13, 116], [14, 150], [15, 178], [26, 186], [38, 190], [43, 184], [45, 192], [40, 200], [-15, 200], [-15, 160]]);
    fill(g, boot, bt);
    within(g, bt, () => { cloud(g, 0, 140, 7, .3, 1.6); cloud(g, -2, 166, 5.5, 2.4, 1.4, -1); cutLine(g, 1.3, q => { q.moveTo(-13, 124); q.lineTo(13, 122); }); cutLine(g, 1.1, q => { q.moveTo(8, 184); q.quadraticCurveTo(22, 180, 36, 190); }); });
    ink(g, 1.2, bt, '#000');
    const sole = q => poly(q, [[-17, 199], [44, 197], [43, 204], [41, 221], [-15, 223], [-17, 212]]);
    fill(g, DYE.white, sole);
    within(g, sole, () => { cutLine(g, 1.4, q => { q.moveTo(-15, 205); q.lineTo(42, 203); q.moveTo(-15, 217); q.lineTo(41, 215.5); }); for (let x = -11; x < 40; x += 6.5) cut(g, q => { q.ellipse(x, 210.5, 2.1, 3.2, 0, 0, 7); }); });
    ink(g, 1.7, sole);
  }, { seed });
}
// Long robe (下擺) from the waist to just above the boots: main dye + hem band with carved sea waves or coins
function robe(col, hemCol, deco, seed, o = {}) {
  const L = o.len || 232;
  return piece([-70, -10, 80, L + 14], g => {
    const back = q => smooth(q, [[-30, -4], [4, -4], [2, 90], [-4, L - 10], [-58, L - 2], [-50, 120], [-40, 50]]);
    const front = q => smooth(q, [[0, -4], [30, -4], [42, 60], [58, 130], [66, L - 6], [10, L + 2], [4, 110]]);
    for (const f of [back, front]) {
      fill(g, col, f);
      within(g, f, () => {
        deco(g, -70, 0, 80, L - 40);
        g.fillStyle = hemCol; g.fillRect(-80, L - 44, 170, 60);                                     // hem band
        if (o.seaHem) { waves(g, -70, L - 36, 80, L + 4, 9, 2.4); }
        else { for (let x = -60; x < 80; x += 15) coin(g, x, L - 22, 5.2); }
        cutLine(g, 1.5, q => { q.moveTo(-80, L - 44); q.lineTo(90, L - 44); });
      });
      ink(g, 1.8, f);
    }
    if (o.belt) {                                                                                     // jade hoop belt (玉帶) sticking out in front
      const bl = q => smooth(q, [[-32, -8], [36, -8], [62, 4], [64, 14], [36, 10], [-30, 12]]);
      fill(g, DYE.gold, bl); within(g, bl, () => { for (let x = -24; x < 56; x += 11) cut(g, q => q.rect(x, -4, 6, 10)); }); ink(g, 1.6, bl);
    } else {
      const sash = q => poly(q, [[-30, -6], [32, -6], [31, 8], [-29, 8]]);
      fill(g, o.sash || DYE.gold, sash); within(g, sash, () => meander(g, -28, 4, 30, 4, 1.1)); ink(g, 1.4, sash);
      const tie = q => smooth(q, [[2, 6], [10, 6], [12, 60], [6, 74], [0, 60]]);
      fill(g, o.sash || DYE.gold, tie); within(g, tie, () => { coin(g, 6, 30, 4.4); plum(g, 6, 50, 2.6); }); ink(g, 1.3, tie);
    }
  }, { seed });
}
// Upper body: robe top with a crossed collar (交領); deco fills the body
function torso(col, collar, deco, seed, o = {}) {
  const body = q => smooth(q, [[-26, 6], [-30, -40], [-31, -80], [-26, -104], [-13, -120], [0, -126], [14, -124], [26, -114], [37, -96], [42, -72], [38, -46], [32, -18], [28, 6]]);
  return piece([-44, -138, 54, 12], g => {
    fill(g, col, body);
    within(g, body, () => {
      deco(g, -40, -120, 50, 6);
      const cl = q => poly(q, [[4, -126], [16, -124], [30, -60], [22, -56]]);
      g.fillStyle = collar; g.beginPath(); cl(g); g.fill(); cutLine(g, 1.2, cl);
      const cl2 = q => poly(q, [[-8, -122], [4, -126], [26, -58], [18, -56]]);
      g.beginPath(); cl2(g); g.fillStyle = collar; g.fill(); cutLine(g, 1, cl2);
    });
    if (o.armour) {                                                                                     // 周瑜: armour plates + cloud collar + round mirror
      within(g, body, () => scalesOpen(g, -38, -92, 48, -18, 6.2));
      ink(g, 2.3, q => { q.moveTo(-30, -52); q.quadraticCurveTo(6, -44, 42, -52); });
      const mir = q => { q.arc(18, -66, 13, 0, Math.PI * 2); };
      fill(g, DYE.yellow, mir); cut(g, q => { q.arc(18, -66, 10, 0, 7); q.arc(18, -66, 7, 0, 7, true); }, 'nonzero');
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; cut(g, q => { q.ellipse(18 + Math.cos(a) * 4.5, -66 + Math.sin(a) * 4.5, 2.2, 1, a, 0, 7); }); }
      ink(g, 1.5, mir);
      const cc = q => smooth(q, [[-27, -104], [-31, -94], [-21, -88], [-13, -95], [-3, -86], [7, -95], [17, -88], [27, -97], [37, -95], [34, -108], [20, -124], [2, -130], [-16, -126]]);
      fill(g, DYE.green, cc);
      within(g, cc, () => { ink(g, 5, cc, DYE.yellow); for (const [x, y, f] of [[-21, -98, 1], [-3, -97, -1], [17, -98, 1], [30, -104, -1]]) cloud(g, x, y, 5.2, 1.2, 1.4, f); lattice(g, -14, -126, 26, -108, 7, 1.6); });
      ink(g, 1.5, cc);
    }
    ink(g, 2.3, body);
  }, { seed });
}

// ———————————————————————————— heads ————————————————————————————
function headZhuge() {          // 諸葛亮: open face, black three-strand beard (chains), 綸巾 scholar cap with two long ribbons (chains)
  return piece([-56 * HK, -150 * HK, 40 * HK, 16 * HK], g => {
    g.scale(HK, HK);
    hairBack(g); openFace(g, { brow: 1.2 });
    const cap = q => smooth(q, [[18, -62], [20, -78], [14, -96], [2, -112], [-16, -114], [-30, -100], [-34, -80], [-30, -60]]);
    fill(g, DYE.teal, cap);
    within(g, cap, () => { lattice(g, -36, -116, 22, -70, 9, 1.7); cloud(g, -6, -96, 9, .4, 1.5); });
    ink(g, 1.8, cap);
    const band = q => poly(q, [[21, -60], [21, -69], [-31, -67], [-32, -58]]);
    fill(g, DYE.ink, band); within(g, band, () => beadLine(g, -28, -63, 18, -64, 1.3, 4.6)); ink(g, 1.4, band);
    // trigram plaque on the front of the cap (☰: three bars carved)
    const pl = q => poly(q, [[6, -72], [18, -72], [18, -88], [6, -88]]);
    fill(g, DYE.gold, pl); for (const y of [-84, -80, -76]) cutLine(g, 1.4, q => { q.moveTo(8, y); q.lineTo(16, y); }); ink(g, 1.2, pl);
  }, { seed: 21 });
}
function headZhou() {           // 周瑜: open face, young; a gold crown (紫金冠) with red pompoms; the long pheasant plumes are chains
  return piece([-56 * HK, -150 * HK, 40 * HK, 16 * HK], g => {
    g.scale(HK, HK);
    hairBack(g); openFace(g, { brow: 2.4 });
    const crown = q => smooth(q, [[17, -62], [16, -80], [8, -94], [-6, -100], [-22, -96], [-30, -82], [-30, -62]]);
    fill(g, DYE.gold, crown);
    within(g, crown, () => { cloud(g, -12, -84, 9, 0, 1.6); cloud(g, 6, -80, 6, 2, 1.3, -1); beadLine(g, -26, -70, 14, -70, 1.3, 4.6); });
    ink(g, 1.8, crown);
    const band = q => poly(q, [[20, -60], [20, -69], [-31, -67], [-32, -58]]);
    fill(g, DYE.red, band); within(g, band, () => meander(g, -29, -61, 18, 3.4, 1)); ink(g, 1.5, band);
    for (const [x, y, r] of [[-4, -104, 8], [10, -96, 6], [-20, -100, 6]]) {                      // pompoms (絨球)
      const pom = q => q.arc(x, y, r, 0, 7); fill(g, DYE.red, pom);
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; cutLine(g, .9, q => { q.moveTo(x + Math.cos(a) * r * .3, y + Math.sin(a) * r * .3); q.lineTo(x + Math.cos(a) * r * .85, y + Math.sin(a) * r * .85); }); }
      ink(g, 1.3, pom);
    }
    // side tassel (耳毛子): a hanging red/yellow tassel at the temple
    const ts = q => smooth(q, [[-26, -62], [-22, -62], [-20, -30], [-24, -18], [-29, -30]]);
    fill(g, DYE.red, ts); for (let k = 0; k < 3; k++) cutLine(g, .8, q => { q.moveTo(-25 + k * 2, -50); q.lineTo(-25 + k * 2.2, -22); }); ink(g, 1.1, ts);
  }, { seed: 22 });
}
function headLu() {             // 魯肅: open face with age lines; soft square scholar hat (員外巾) with a back flap
  return piece([-56 * HK, -150 * HK, 40 * HK, 16 * HK], g => {
    g.scale(HK, HK);
    hairBack(g); openFace(g, { brow: -1.2, old: true });
    const hat = q => smooth(q, [[18, -62], [19, -84], [10, -100], [-10, -104], [-28, -98], [-34, -80], [-31, -60]]);
    fill(g, DYE.brown, hat);
    within(g, hat, () => { for (const [x, y] of [[-14, -84], [2, -88], [-26, -76]]) coin(g, x, y, 6); beadLine(g, -28, -96, 12, -98, 1.2, 5); });
    ink(g, 1.8, hat);
    const flap = q => smooth(q, [[-28, -86], [-44, -80], [-48, -56], [-38, -50], [-32, -66]]);
    fill(g, DYE.brown, flap); cloud(g, -40, -66, 5, 1, 1.3, -1); ink(g, 1.5, flap);
    const band = q => poly(q, [[21, -60], [21, -68], [-31, -66], [-32, -58]]);
    fill(g, DYE.gold, band); within(g, band, () => meander(g, -29, -61, 18, 3.3, 1)); ink(g, 1.4, band);
  }, { seed: 23 });
}
function headCao() {            // 曹操: solid pale face (白臉 tradition), official's hat (相貂) — its two wings are separate pieces on the head
  return piece([-56 * HK, -150 * HK, 40 * HK, 16 * HK], g => {
    g.scale(HK, HK);
    hairBack(g); solidFace(g, '#e8cf9e');
    const hat = q => smooth(q, [[18, -62], [18, -80], [10, -96], [-6, -104], [-22, -100], [-30, -86], [-31, -60]]);
    fill(g, DYE.ink, hat);
    within(g, hat, () => { cloud(g, -8, -84, 10, .3, 1.8); cloud(g, 8, -78, 6, 2, 1.4, -1); beadLine(g, -26, -96, 10, -100, 1.3, 5); });
    ink(g, 1.6, hat, '#000');
    const band = q => poly(q, [[21, -60], [21, -69], [-31, -67], [-32, -58]]);
    fill(g, DYE.gold, band); within(g, band, () => { for (let x = -26; x < 18; x += 8) coin(g, x, -63.5, 3); }); ink(g, 1.4, band);
    const knob = q => q.arc(-8, -108, 6, 0, 7); fill(g, DYE.red, knob); ink(g, 1.2, knob);
  }, { seed: 24 });
}
function caoWing() {            // the 相貂 hat's wing: a short stem and a broad carved flap behind the head
  return piece([-6, -18, 56, 18], g => {
    ink(g, 3, q => { q.moveTo(0, 0); q.lineTo(14, 0); }, DYE.ink);
    const w = q => q.ellipse(32, 0, 19, 14, 0, 0, 7);
    fill(g, DYE.ink, w); within(g, w, () => { cloud(g, 31, 0, 8, 0, 1.6); }); ink(g, 1.6, w, DYE.gold);
  }, { seed: 25 });
}
function headSoldier(col, cap) {   // small soldier: open face, felt cap with a red tassel
  return piece([-50 * HK, -130 * HK, 36 * HK, 14 * HK], g => {
    g.scale(HK, HK);
    hairBack(g); openFace(g, {});
    const c = q => smooth(q, [[18, -62], [14, -82], [0, -92], [-20, -90], [-31, -74], [-31, -60]]);
    fill(g, cap, c); within(g, c, () => { scales(g, -34, -92, 20, -64, 5, 1.1); }); ink(g, 1.7, c);
    const tas = q => smooth(q, [[-4, -92], [4, -92], [8, -112], [0, -118], [-8, -110]]);
    fill(g, col, tas); for (let k = 0; k < 4; k++) cutLine(g, .8, q => { q.moveTo(-3 + k * 2, -96); q.lineTo(-4 + k * 2.6, -114); }); ink(g, 1.1, tas);
  }, { seed: 26 });
}

// Props
function fanPiece() {           // 羽扇 feather fan: radiating feathers carved with barbs, dark handle; pivot = grip
  return piece([-20, -112, 70, 30], g => {
    ink(g, 4.2, q => { q.moveTo(0, 18); q.lineTo(14, -22); }, DYE.brown);
    const fan = q => smooth(q, [[12, -20], [-6, -50], [-8, -80], [6, -104], [30, -108], [52, -94], [60, -68], [50, -40], [26, -22]]);
    fill(g, DYE.hide, fan);
    within(g, fan, () => {
      for (let k = 0; k < 9; k++) { const a = -2.6 + k * .22; cutLine(g, 2.6, q => { q.moveTo(16 + Math.cos(a) * 18, -24 + Math.sin(a) * 18); q.lineTo(16 + Math.cos(a) * 86, -24 + Math.sin(a) * 86); }); }
      for (let k = 0; k < 9; k++) { const a = -2.49 + k * .22; for (let r = 30; r < 86; r += 7) cutLine(g, 1, q => { q.moveTo(16 + Math.cos(a) * r, -24 + Math.sin(a) * r); q.lineTo(16 + Math.cos(a + .06) * (r + 5), -24 + Math.sin(a + .06) * (r + 5)); }); }
    });
    ink(g, 1.8, fan);
    const cap = q => smooth(q, [[6, -12], [22, -14], [24, -30], [10, -30]]); fill(g, DYE.red, cap); ink(g, 1.2, cap);
  }, { seed: 31 });
}
function cupPiece() {           // small wine cup (爵-like), dark so it reads
  return piece([-14, -20, 16, 6], g => {
    const c = q => smooth(q, [[-11, -16], [12, -16], [8, -6], [3, -4], [2, 2], [7, 4], [-6, 4], [-2, 2], [-3, -4], [-8, -6]]);
    fill(g, DYE.brown, c); cutLine(g, 1, q => { q.moveTo(-8, -12); q.lineTo(9, -12); }); ink(g, 1.3, c);
  }, { seed: 32 });
}
function swordPiece() {         // 周瑜's sword in its scabbard, worn at the hip
  return piece([-20, -12, 150, 14], g => {
    const sc = q => poly(q, [[0, -5], [126, -4], [136, 0], [126, 4], [0, 5]]);
    fill(g, DYE.ink, sc); within(g, sc, () => { for (let x = 16; x < 120; x += 20) cloud(g, x, 0, 3.6, x, 1, 1); }); ink(g, 1.2, sc);
    const hilt = q => poly(q, [[-18, -3], [0, -4], [0, 4], [-18, 3]]); fill(g, DYE.gold, hilt); ink(g, 1.1, hilt);
    fill(g, DYE.red, q => q.rect(-2, -9, 5, 18)); ink(g, 1, q => q.rect(-2, -9, 5, 18));
  }, { seed: 33 });
}

// ———————————————————————————— decorations ————————————————————————————
const latticeDeco = (s, w) => (g, x0, y0, x1, y1) => lattice(g, x0, y0, x1, y1, s, w);
const scaleDeco = r => (g, x0, y0, x1, y1) => scalesOpen(g, x0, y0, x1, y1, r);
const coinDeco = (g, x0, y0, x1, y1) => { for (let y = y0 + 14, r = 0; y < y1; y += 22, r++) for (let x = x0 + (r % 2) * 11; x < x1; x += 22) coin(g, x, y, 6.4); };
const cloudDeco = (g, x0, y0, x1, y1) => { for (let y = y0 + 16, r = 0; y < y1; y += 30, r++) for (let x = x0 + (r % 2) * 15; x < x1; x += 30) cloud(g, x, y, 8.5, x * .1 + y, 2.1, r % 2 ? 1 : -1); };
const trigramDeco = (g, x0, y0, x1, y1) => {          // 八卦衣: trigram bars among small cloud scrolls (mostly solid, so the legs don't show through)
  for (let y = y0 + 75, r = 0; y < y1; y += 70, r++) for (let x = x0 + 45 + (r % 2) * 25; x < x1; x += 50) cloud(g, x, y, 6, x + y, 1.3, r % 2 ? 1 : -1);
  const bars = [[1, 1, 1], [0, 1, 0], [1, 0, 1], [0, 0, 1]];
  let k = 0;
  for (let y = y0 + 40; y < y1 - 20; y += 70) for (let x = x0 + 20; x < x1 - 10; x += 50) {
    const b = bars[k++ % bars.length];
    b.forEach((solid, i) => { const yy = y + i * 6; if (solid) cutLine(g, 2.4, q => { q.moveTo(x - 9, yy); q.lineTo(x + 9, yy); }); else cutLine(g, 2.4, q => { q.moveTo(x - 9, yy); q.lineTo(x - 2, yy); q.moveTo(x + 2, yy); q.lineTo(x + 9, yy); }); });
  }
};

// ———————————————————————————— characters ————————————————————————————
// chains: pendulum strips drawn in head space (plume / ribbon / beard). at = head-local anchor (×HK), a0 = rest angle, k = curvature per segment
export const CHARS = {};
export function buildChars() {
  if (CHARS.zhuge) return CHARS;
  CHARS.zhuge = {
    name: '諸葛亮', head: headZhuge(),
    torso: torso(DYE.green, DYE.white, trigramDeco, 41), robe: robe(DYE.green, DYE.teal, trigramDeco, 42, { seaHem: true, sash: DYE.yellow }),
    ua: upperArm(DYE.green, latticeDeco(9, 1.6), 43), fa: foreArm(DYE.green, DYE.white, latticeDeco(8, 1.4), 44, 14),
    hand: hand('open', 45), grip: hand('grip', 46), leg: leg(DYE.teal, DYE.ink, 47), robeLong: true,
    chains: [
      { at: [-30, -86], a0: 2.0, n: 9, seg: 13, k: .05, w0: 4.2, kind: 'ribbon', col: DYE.teal, back: true },
      { at: [-26, -80], a0: 1.85, n: 8, seg: 13, k: .07, w0: 3.6, kind: 'ribbon', col: DYE.teal, back: true },
      { at: [14, -14], a0: 1.62, n: 7, seg: 9.5, k: -.02, w0: 3.4, kind: 'beard', col: DYE.ink },
      { at: [18, -20], a0: 1.5, n: 5, seg: 8.5, k: -.03, w0: 2.4, kind: 'beard', col: DYE.ink },
      { at: [8, -16], a0: 1.66, n: 5, seg: 8.5, k: -.01, w0: 2.4, kind: 'beard', col: DYE.ink }
    ],
    props: { fan: fanPiece(), cup: cupPiece() }
  };
  CHARS.lu = {
    name: '魯肅', head: headLu(),
    torso: torso(DYE.yellow, DYE.jade, coinDeco, 61), robe: robe(DYE.yellow, DYE.jade, coinDeco, 62, { sash: DYE.brown }),
    ua: upperArm(DYE.yellow, coinDeco, 63), fa: foreArm(DYE.yellow, DYE.white, latticeDeco(8, 1.4), 64, 12),
    hand: hand('open', 65), grip: hand('grip', 66), leg: leg(DYE.brown, DYE.ink, 67), robeLong: true,
    chains: [
      { at: [14, -14], a0: 1.58, n: 9, seg: 10, k: -.015, w0: 5.2, kind: 'beard', col: '#7d6a55' },
      { at: [19, -21], a0: 1.45, n: 6, seg: 9, k: -.03, w0: 3.2, kind: 'beard', col: '#7d6a55' },
      { at: [6, -18], a0: 1.7, n: 6, seg: 9, k: -.01, w0: 3.2, kind: 'beard', col: '#7d6a55' }
    ],
    props: { cup: cupPiece() }
  };
  CHARS.cao = {
    name: '曹操', head: headCao(), wing: caoWing(),
    torso: torso(DYE.teal, DYE.gold, cloudDeco, 71), robe: robe(DYE.teal, DYE.blue, cloudDeco, 72, { seaHem: true, belt: true }),
    ua: upperArm(DYE.teal, cloudDeco, 73), fa: foreArm(DYE.teal, DYE.white, latticeDeco(8, 1.4), 74, 12),
    hand: hand('open', 75), grip: hand('grip', 76), leg: leg(DYE.ink, DYE.ink, 77), robeLong: true,
    chains: [
      { at: [14, -14], a0: 1.6, n: 9, seg: 10, k: -.02, w0: 6, kind: 'beard', col: DYE.ink },
      { at: [19, -21], a0: 1.45, n: 6, seg: 9, k: -.03, w0: 3.6, kind: 'beard', col: DYE.ink },
      { at: [6, -18], a0: 1.72, n: 6, seg: 9, k: -.01, w0: 3.6, kind: 'beard', col: DYE.ink }
    ],
    props: {}
  };
  const soldier = (cap, tunic, seed) => ({
    name: '兵', head: headSoldier(DYE.red, cap),
    torso: torso(tunic, DYE.hide, scaleDeco(6), seed), robe: robe(tunic, DYE.brown, scaleDeco(6), seed + 1, { len: 120, sash: DYE.brown }),
    ua: upperArm(tunic, latticeDeco(8, 1.5), seed + 2), fa: foreArm(tunic, DYE.hide, latticeDeco(7, 1.3), seed + 3),
    hand: hand('open', seed + 4), grip: hand('grip', seed + 5), leg: leg(DYE.brown, DYE.ink, seed + 6), chains: [], props: {}
  });
  CHARS.wu = soldier(DYE.brown, DYE.hide2, 80);           // 東吳 soldier (raw hide + brown)
  CHARS.wei = soldier(DYE.ink, DYE.teal, 90);             // 曹軍 soldier (indigo, black cap)
  return CHARS;
}

// ———————————————————————————— solve + draw ————————————————————————————
function ik(s, p, bend) {        // two-bone IK in local coordinates: shoulder s → palm p; returns [upper, fore] rotations (0 = hanging)
  const L1 = UA, L2 = FA + HANDR; let dx = p[0] - s[0], dy = p[1] - s[1], d = Math.hypot(dx, dy);
  d = Math.max(Math.abs(L1 - L2) + 1, Math.min(L1 + L2 - .3, d));
  const phi = Math.atan2(dy, dx), al = Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
  const a1 = phi + bend * al, e = [s[0] + Math.cos(a1) * L1, s[1] + Math.sin(a1) * L1];
  const a2 = Math.atan2(p[1] - e[1], p[0] - e[0]);
  return [a1 - Math.PI / 2, a2 - Math.PI / 2];
}
// pose: {x,y,s,dir, rot, head, waist, legF, legB, tB:[dx,dy], tF (palm targets from each shoulder), bendB, bendF, hB, hF,
//        hold / holdB: 'fan' | 'cup' | a piece, tilt / tiltB (lean of the held prop from upright), sword, dyn:[chain deflections]}
export const REST = { x: 0, y: 0, s: 1, dir: 1, rot: 0, head: 0, waist: 0, legF: -.05, legB: .07, tB: [30, 108], tF: [-14, 112], bendB: 1, bendF: 1, hB: -.15, hF: -.15 };
export function drawChar(g, Cam, ch, pose, opt = {}) {
  const p = { ...REST, ...pose };
  const W = mul(Cam, mul(T(p.x, p.y), mul(S(p.dir * p.s, p.s), R(p.rot))));
  const k = Math.hypot(W[0], W[1]);                       // screen px per local unit
  const local = (M, x, y) => ap(M, x, y);
  const [aB1, aB2] = ik(J.shB, [J.shB[0] + p.tB[0], J.shB[1] + p.tB[1]], p.bendB);
  const [aF1, aF2] = ik(J.shF, [J.shF[0] + p.tF[0], J.shF[1] + p.tF[1]], p.bendF);
  const Mrobe = mul(W, R(p.waist));
  const MlegB = mul(Mrobe, mul(T(...J.hipB), R(p.legB))), MlegF = mul(Mrobe, mul(T(...J.hipF), R(p.legF)));
  const Mhead = mul(W, mul(T(...J.neck), R(p.head)));
  const arm = (sh, a1, a2, hA) => { const Mu = mul(W, mul(T(...J[sh]), R(a1))), Mf = mul(Mu, mul(T(...J.elbow), R(a2 - a1))), Mh = mul(Mf, mul(T(...J.wrist), R(hA || 0))); return [Mu, Mf, Mh]; };
  const [MuB, MfB, MhB] = arm('shB', aB1, aB2, p.hB), [MuF, MfF, MhF] = arm('shF', aF1, aF2, p.hF);
  const dp = (M, pc) => { set(g, M); drawPiece(g, pc); };
  g.save(); g.globalCompositeOperation = 'multiply';
  if (opt.alpha != null) g.globalAlpha = opt.alpha;
  const dyn = p.dyn || [];
  const chains = (ch.chains || []).map((c, i) => ({ c, i }));
  const drawChain = ({ c, i }) => chain(g, Mhead, c, dyn[i] || 0, k);
  chains.filter(o => o.c.back).forEach(drawChain);
  if (ch.wing) { dp(mul(Mhead, mul(S(HK), mul(T(-30, -84), R(Math.PI + .08)))), ch.wing); }
  // a held prop keeps its own "up" pointing up (plus tilt) whatever the arm does: undo the body, forearm and hand rotations
  const upB = (p.tiltB ?? 0) - p.rot - aB2 - p.hB, upF = (p.tilt ?? 0) - p.rot - aF2 - p.hF;
  const held = (M, what, up) => { const pc = typeof what === 'string' ? ch.props[what] : what; if (pc) dp(mul(M, mul(T(1.7, 14), R(up))), pc); };
  dp(MuB, ch.ua); dp(MfB, ch.fa);
  if (p.holdB) held(MhB, p.holdB, upB);
  dp(MhB, p.holdB ? ch.grip : ch.hand);
  if (ch.robeLong) for (const M of [MlegB, MlegF]) { g.save(); set(g, M); g.beginPath(); g.rect(-40, 172, 110, 70); g.clip(); drawPiece(g, ch.leg); g.restore(); }   // a long robe hides the legs: only the boots show
  else { dp(MlegB, ch.leg); dp(MlegF, ch.leg); }
  if (ch.props.sword && p.sword !== false) dp(mul(Mrobe, mul(T(-20, 14), R(2.7))), ch.props.sword);
  dp(Mrobe, ch.robe); dp(W, ch.torso);
  dp(Mhead, ch.head);
  chains.filter(o => !o.c.back).forEach(drawChain);
  dp(MuF, ch.ua); dp(MfF, ch.fa);
  if (p.hold) held(MhF, p.hold, upF);
  dp(MhF, p.hold ? ch.grip : ch.hand);
  g.restore();
  // rivets
  set(g, [1, 0, 0, 1, 0, 0]);
  if (opt.rivets !== false) {
    const rv = [ap(W, ...J.neck), ap(W, ...J.shB), ap(W, ...J.shF), ap(W, 0, 0), ap(Mrobe, ...J.hipB), ap(Mrobe, ...J.hipF), ap(MuB, ...J.elbow), ap(MfB, ...J.wrist), ap(MuF, ...J.elbow), ap(MfF, ...J.wrist)];
    g.save(); if (opt.alpha != null) g.globalAlpha = opt.alpha;
    for (const q of rv) rivet(g, q[0], q[1], 3.2 * k);
    g.restore();
  }
  const rods = [ap(W, ...J.rod), ap(MhB, 0, 8), ap(MhF, 0, 8)];
  return { rods, k, Mhead, MhF, MhB, W };
}
// One pendulum strip in head space. kind: plume (barred hide strip), ribbon (dyed ribbon with carved dots), beard (tapered dark strands)
function chain(g, Mhead, c, dyn, k) {
  const base = ap(Mhead, c.at[0] * HK, c.at[1] * HK);
  // the chain is laid out in head space; mapping each step through the head matrix handles rotation and mirroring
  const pts = [base]; let a = c.a0, x = base[0], y = base[1];
  for (let i = 0; i < c.n; i++) {
    a += c.k + dyn * (c.kind === 'beard' ? .5 : 1) * (1 + i * .12) / c.n * 1.6;
    const dx = Math.cos(a), dy = Math.sin(a);
    const v = [Mhead[0] * dx + Mhead[2] * dy, Mhead[1] * dx + Mhead[3] * dy], vl = Math.hypot(v[0], v[1]) || 1;
    x += v[0] / vl * c.seg * k; y += v[1] / vl * c.seg * k; pts.push([x, y]);
  }
  set(g, [1, 0, 0, 1, 0, 0]);
  const L = [], Rr = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)];
    const dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1;
    const taper = c.kind === 'beard' ? (1 - i / pts.length * .85) : (1 - i / pts.length * .62);
    const w = c.w0 * k * taper;
    L.push([p[0] - dy / l * w, p[1] + dx / l * w]); Rr.push([p[0] + dy / l * w, p[1] - dx / l * w]);
  }
  const outline = () => { g.beginPath(); g.moveTo(L[0][0], L[0][1]); for (const p of L) g.lineTo(p[0], p[1]); for (let i = Rr.length - 1; i >= 0; i--) g.lineTo(Rr[i][0], Rr[i][1]); g.closePath(); };
  if (c.kind === 'plume') {
    outline(); g.fillStyle = DYE.hide; g.fill();
    for (let i = 1; i < pts.length - 1; i++) {
      const p0 = L[i], p1 = Rr[i], q0 = L[i + 1], q1 = Rr[i + 1];
      g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.lineTo((p1[0] + q1[0]) / 2, (p1[1] + q1[1]) / 2); g.lineTo((p0[0] + q0[0]) / 2, (p0[1] + q0[1]) / 2); g.closePath();
      g.fillStyle = i % 2 ? '#5a2a14' : DYE.gold; g.fill();
    }
    outline(); g.strokeStyle = DYE.ink; g.lineWidth = 1.2 * k; g.stroke();
  } else if (c.kind === 'ribbon') {
    outline(); g.fillStyle = c.col; g.fill();
    outline(); g.strokeStyle = DYE.ink; g.lineWidth = 1.1 * k; g.stroke();
    g.fillStyle = DYE.gold; for (let i = 2; i < pts.length - 1; i += 2) { g.beginPath(); g.arc(pts[i][0], pts[i][1], 1.6 * k, 0, 7); g.fill(); }
  } else {                                    // beard: dark strands
    outline(); g.fillStyle = c.col; g.fill();
    g.strokeStyle = c.col; g.lineWidth = .8 * k;
    for (const off of [-.5, .5]) { g.beginPath(); for (let i = 0; i < pts.length; i++) { const pL = L[i], pR = Rr[i], x = (pL[0] + pR[0]) / 2 + (pL[0] - pR[0]) * off * .9, y = (pL[1] + pR[1]) / 2 + (pL[1] - pR[1]) * off * .9; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
  }
}
// Control rods: soft, translucent, held off the cloth (viewport coordinates)
export function drawRods(g, pts, ends, blur = 2.5, alpha = .6) {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.filter = `blur(${blur}px)`; g.globalAlpha = alpha;
  pts.forEach((p, i) => {
    const e = ends[i]; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(e[0], e[1]); g.strokeStyle = '#2a1a10'; g.lineWidth = i === 0 ? 4.2 : 2.8; g.stroke();
    g.beginPath(); g.arc(p[0], p[1], i === 0 ? 4 : 3, 0, Math.PI * 2); g.fillStyle = '#2a1a10'; g.fill();
  });
  g.restore();
}
// rod butts: straight down and slightly back from each anchor
export function rodEnds(rods, k, dir = 1) { return rods.map((q, j) => [q[0] - (110 - j * 30) * k * dir, q[1] + 760 * k]); }
