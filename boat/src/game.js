// 草船借箭 — a playable shadow-puppet scene. Drag the straw boat under Cao Cao's volleys, turn it when one side is full,
// beat the drum (answer a question) to draw an arrow storm, and be gone before sunrise.
import { makeGL, makeFlat } from './gl.js';
import { canvas, piece, drawPiece, fill, cut, cutLine, ink, within, smooth, poly, meander, coin, cloud, plum, beadLine, DYE } from './carve.js';
import { clamp, lerp, seg, ss, eio, eo, ei, vnoise, hash, mulberry } from './lib.js';
import { buildChars, drawChar, REST, mul, T as tM, S as sM } from './puppet.js';
import { buildScenery, drawPole, FONT } from './scenery.js';
import { buildStage, plaque, carve } from './stage.js';
import { solidP, water, tiles, mist, xiang, crescent, sunrise, strawBoat, SHEAF, drumFace, stickPiece, NAILS, board, fence } from './props.js';
import { initAudio, sfx, music, musicTick, setMute, isMuted } from './audio.js';
import QS from './q1.json';
import { race, initRace, openRace, leave, askName, answered, finished, soloDone, saveDay } from './race.js';
import { net, myName } from './net.js';

const $ = id => document.getElementById(id), QP = new URLSearchParams(location.search), TEST = QP.has('test');
const cv = $('gl'), [trc, tr] = canvas(4, 4), [bgc, bg] = canvas(4, 4);
let GL, CH, SC, ST, VW = 0, VH = 0, K = 1, RES = 1, port = false;
const store = { get: (k, d) => { try { const v = localStorage.getItem('cc-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem('cc-' + k, JSON.stringify(v)); } catch (e) { } } };

// ———— world ————
const NIGHT = { solo: 150, race: 120, duel: 60 };                       // seconds of night in each mode
let DUR = 150, CHG = 78;
const WY = 860, TAU = Math.PI * 2;
const CAP = 38, PER = 66, FLEET = 20;      // arrows a side can hold, real arrows per drawn arrow, boats in the story, arrows to fill the drum
let BS = .74, cam = [0, 0, 1], C = [1, 0, 0, 1, 0, 0], BOATY = WY + 40, X0 = 0, X1 = 0, L = {}, BH = 80;   // boat scale, camera, camera matrix, range of the boat, layout of the camp, height of the stage board
const camM = ([cx, cy, z]) => [z, 0, 0, z, trc.width / 2 - cx * z, trc.height / 2 - cy * z];
const at = (M, x, y, s = 1, r = 0, fx = 1) => { const c = Math.cos(r) * s, n = Math.sin(r) * s; return [M[0] * c * fx, M[0] * n * fx, -M[0] * n, M[0] * c, M[0] * x + M[4], M[3] * y + M[5]]; };
const fl = (t, k) => 1 + .05 * (vnoise(t * 7 + k * 13) - .5) * 2 + .02 * Math.sin(t * 23 + k);

function resize() {
  VW = innerWidth; VH = innerHeight; port = VH > VW * 1.25; document.body.classList.toggle('port', port);
  const dpr = Math.min(devicePixelRatio || 1, 2);
  K = Math.min(dpr, Math.sqrt((RES * 1.7e6) / (VW * VH)));
  for (const c of [cv, trc]) { c.width = Math.round(VW * K); c.height = Math.round(VH * K); }
  cv.style.width = VW + 'px'; cv.style.height = VH + 'px'; GL.size();
  const z = port ? VW / 1180 : Math.min(VW / 2000, VH / 940), vw = VW / z, left = -480;
  BH = port ? clamp(VH * .17, 124, 170) : clamp(VH * .1, 42, 84); BS = port ? .66 : .76;
  const wl = VH - BH - (port ? clamp(VH * .15, 96, 170) : VH * .2);                       // where the boat floats on the page
  cam = [left + vw / 2, WY - (wl - VH / 2) / z, z * K]; C = camM(cam);
  if (port) {
    const cs = .92, fy = WY - (wl - (VH * .17 + 440 * cs * z)) / z;              // the camp stands on the far shore, above
    L = { y: fy, s: cs, fence: [left - 30, vw + 60], flag: left + 50, fh: 480, tall: true, h: 210, cao: left + 440, arch: [0, 1, 2, 3].map(i => left + 640 + i * 132) };
    X0 = left + 440 * BS + 10; X1 = left + vw - 440 * BS - 10;
  } else {
    L = { y: WY + 40, s: 1, fence: [left - 130, 900], flag: left + 60, fh: clamp((wl - 14) / z, 480, 730), cao: left + 236, tall: (wl - 14) / z > 690, arch: [0, 1, 2, 3].map(i => left + 368 + i * 104) };
    X0 = left + 730 + 400 * BS; X1 = left + vw - 440 * BS - 16;
  }
  const kb = [VW, BH, K].join(), kf = Math.round(L.fence[1]); if (kb !== resize.b) { resize.b = kb; BG = board(VW, BH, K); } if (kf !== resize.f) { resize.f = kf; SP.fence = fence(L.fence[1], 123); }
  const fx = u => X0 + (X1 - X0) * u; G.boat.x = G.boat.x == null ? fx(.5) : clamp(G.boat.x, X0, X1); G.boat.tx = clamp(G.boat.tx ?? G.boat.x, X0, X1);
  if (!port) L.h = clamp(L.y - 330 - (WY - wl / z) - 130, 150, 430);
  placeButtons(); if (G.ask) layoutAsk();
}

// ———— sprites baked once ————
const SP = {}; let BG = null;
const loopF = (n, w, h, ox, oy, k, f) => Array.from({ length: n }, (_, i) => solidP(sprite(w, h, ox, oy, M => f(M, i / n), k)));
function actor(ch, dir, s, n, pose, k = 1.25) {                            // n frames of a looping gesture, waist at the origin
  return loopF(n, 400 * s * 1.2, 680 * s, 200 * s * 1.2, 390 * s, k, (M, u) => { const o = pose(Math.sin(u * TAU), Math.cos(u * TAU)), p = { ...REST, ...o, s, dir }; p.dyn = Array.from({ length: (ch.chains || []).length }, (_, j) => .1 * Math.sin(u * TAU + j * .9)); drawChar(SPG, M, ch, p, {}); });
}
function bake() {
  const arrow = (col, stuck) => piece([-104, -14, 18, 14], g => {            // tip at the origin, pointing +x; a thread of light runs round it
    const sh = q => { q.moveTo(-96, 0); q.lineTo(stuck ? -14 : 0, 0); }, hd = q => poly(q, [[14, 0], [-6, -7], [-2, 0], [-6, 7]]), ft = q => poly(q, [[-101, 0], [-93, -7.5], [-70, -5.5], [-60, 0], [-70, 5.5], [-93, 7.5]]);
    g.strokeStyle = 'rgba(255,250,235,.8)'; g.lineWidth = 7; g.beginPath(); sh(g); g.stroke(); g.lineWidth = 4; g.beginPath(); ft(g); if (!stuck) hd(g); g.stroke();
    ink(g, 3.4, sh, '#4a2812'); if (!stuck) fill(g, DYE.ink, hd); g.fillStyle = '#fff'; g.beginPath(); ft(g); g.fill(); fill(g, col, ft); ink(g, 1.2, ft); ink(g, 1.2, q => { q.moveTo(-101, 0); q.lineTo(-60, 0); for (const x of [-91, -83, -75]) { q.moveTo(x, -6.6); q.lineTo(x + 6, 0); q.lineTo(x, 6.6); } });
  }, { ss: 2, tex: false });
  SP.arrow = arrow('#f3e6c6'); SP.arrowR = arrow('#c8281d'); SP.stuck = arrow('#f3e6c6', 1); SP.stuckR = arrow('#c8281d', 1);
  // archers: five steps of drawing the bow
  SP.arch = Array.from({ length: 5 }, (_, i) => solidP(sprite(300, 420, 130, 240, M => drawChar(SPG, M, CH.wei, { ...REST, s: .7, tF: [104, -34], hF: -1.5, hold: SC.bow, tilt: .1, tB: [lerp(70, 6, i / 4), -34], hB: -1.2, rot: -.05, head: -.06 }, {}), 1.15)));
  SP.cao = { calm: actor(CH.cao, 1, .86, 8, s => ({ tB: [-26, 70], bendB: -1, hB: .6, tF: [30, 30 + s * 5], hF: -.7, head: s * .03 })), shout: actor(CH.cao, 1, .86, 8, s => ({ tB: [-26, 70], bendB: -1, hB: .6, tF: [112, -40 + s * 16], hF: -.2, rot: .05, head: s * .05 })), think: actor(CH.cao, 1, .86, 8, s => ({ tB: [-20, 74], bendB: -1, hB: .5, tF: [24, -22], hF: -.9 + s * .12, head: .12 + s * .05 })) };
  SP.zhuge = { calm: actor(CH.zhuge, -1, .8, 14, s => ({ tF: [46, 12 + s * 5], hF: -.6, hold: 'fan', tilt: .18 + .24 * s, head: s * .03 })), up: actor(CH.zhuge, -1, .8, 8, s => ({ tF: [70, -96 + s * 8], hF: -.3, hold: 'fan', tilt: .3 + .24 * s, rot: .02 * s })) };
  SP.lu = { calm: actor(CH.lu, -1, .78, 8, s => ({ tB: [40, 52], tF: [34, 50 + s * 3], hB: -1, hF: -1.1, head: s * .05 })), fear: actor(CH.lu, -1, .78, 4, (s, c) => ({ tB: [44 + s * 3, -30], tF: [36 - s * 3, -34 + c * 2], hB: -1.4, hF: -1.4, head: .1 + s * .05, rot: -.05 })) };
  // water, back to front
  SP.w = [water('#86aaa2', 5, 3, 201, { r: 20, a: .7, h: 330 }), water('#4d8794', 7, 3, 202, { r: 25, curl: 3, cs: .8, h: 330 }), water('#2c6580', 9, 2, 203, { r: 31.25, curl: 2, cs: 1.15, h: 330 }), water('#1f4b69', 10, 2, 204, { r: 1000 / 28, curl: 2, cs: 1.35, h: 420, light: 'rgba(255,240,205,.72)' })];
  SP.wf = water('#b4c7b6', 5, 3, 205, { r: 1000 / 48, a: .5, h: 230, light: 'rgba(70,100,96,.75)' });
  SP.mist = [mist(1), mist(2)]; SP.cloud = [xiang(211, '#d9dccb'), xiang(212, '#e9d9b4', -1), xiang(213, '#c3cfc6')];
  SP.moon = crescent(); SP.sun = sunrise(); SP.flag = solidP(SC.flags.cao); SP.canopy = canopy(); SP.tents = [solidP(SC.tentA), solidP(SC.tentB), solidP(SC.tower)]; SP.reeds = SC.reeds.map(solidP);
  SP.boat = [strawBoat(0, SC), strawBoat(1, SC)];
  SP.over = [0, 1].map(() => { const [c, g] = canvas(910 * 1.25, 480 * 1.25); return { c, g }; });
  // a finished boat, small, bristling with arrows
  SP.mini = sprite(910, 480, 430, 400, M => { SPG.globalCompositeOperation = 'source-over'; SPG.setTransform(...M); drawPiece(SPG, SP.boat[1]); const r = mulberry(5); for (let i = 0; i < 16; i++) { SPG.setTransform(...at(M, SHEAF[i % 8] + (r() - .5) * 50, -100 - r() * 100, 1.7, .75 + (r() - .5) * .4)); drawPiece(SPG, i % 4 ? SP.stuck : SP.stuckR); } }, .5);
  // rod with soft edges
  { const [c, g] = canvas(16, 4), gr = g.createLinearGradient(0, 0, 16, 0); gr.addColorStop(0, 'rgba(42,26,16,0)'); gr.addColorStop(.5, 'rgba(42,26,16,.5)'); gr.addColorStop(1, 'rgba(42,26,16,0)'); g.fillStyle = gr; g.fillRect(0, 0, 16, 4); SP.rod = c; }
  SP.turn = solidP(turnPiece()); SP.drum = drumFace(); SP.stick = stickPiece(); SP.slip = [0, 1].map(k => slipPiece(k)); SP.sheet = sheetPiece(); SP.stamp = { ok: stampPiece('中', '#b3261b'), no: stampPiece('誤', '#4a3426') };
}
function canopy() {                                                          // 華蓋 over 曹操: pivot = foot of the pole, 430 tall
  return solidP(piece([-150, -470, 150, 10], g => {
    fill(g, DYE.brown, q => q.rect(-4, -400, 8, 400)); ink(g, 1.4, q => q.rect(-4, -400, 8, 400));
    for (const [w, y, h, col] of [[130, -330, 62, DYE.red], [92, -386, 44, DYE.gold]]) {
      const d = q => { q.moveTo(-w, y); q.quadraticCurveTo(-w * .7, y - h, 0, y - h); q.quadraticCurveTo(w * .7, y - h, w, y); q.lineTo(w, y + 22); for (let x = w; x > -w + 1; x -= w / 5) q.quadraticCurveTo(x - w / 10, y + 40, x - w / 5, y + 22); q.closePath(); };
      fill(g, col, d); within(g, d, () => { meander(g, -w, y + 14, w, 6, 1.6); cloud(g, -w * .42, y - h * .36, h * .26, 0, 2, 1); cloud(g, w * .42, y - h * .36, h * .26, 2, 2, -1); coin(g, 0, y - h * .5, 8); }); ink(g, 2, d);
      for (let x = -w + w / 10; x < w; x += w / 5) { const s = q => q.roundRect(x - 2.5, y + 32, 5, 24, 2); fill(g, DYE.yellow, s); ink(g, 1, s); }
    }
    const f = q => smooth(q, [[-9, -430], [0, -466], [9, -430], [0, -420]]); fill(g, DYE.gold, f); ink(g, 1.4, f);
  }, { ss: 1.3, seed: 350 }));
}
let SPG;
function sprite(w, h, ox, oy, draw, k = 1.5) { const [c, g] = canvas(w * k, h * k); SPG = g; g.lineJoin = g.lineCap = 'round'; g.globalCompositeOperation = 'multiply'; draw([k, 0, 0, k, ox * k, oy * k]); return { c, x0: -ox, y0: -oy, w, h }; }

function turnPiece() {                                                  // 掉頭: a round tally, a boat between two curling arrows
  return piece([-130, -130, 130, 130], g => {
    const d = q => q.arc(0, 0, 120, 0, 7); fill(g, DYE.teal, d);
    within(g, d, () => { for (let a = 0; a < 6.28; a += Math.PI / 12) coin(g, Math.cos(a) * 104, Math.sin(a) * 104, 8); cut(g, q => q.arc(0, 0, 86, 0, 7)); });
    ink(g, 3, d); ink(g, 2, q => q.arc(0, 0, 86, 0, 7));
    for (const s of [1, -1]) { g.save(); g.scale(s, s); ink(g, 11, q => q.arc(0, 0, 62, -2.75, -.62), DYE.red); fill(g, DYE.red, q => poly(q, [[63, -62], [72, -20], [32, -30]])); g.restore(); }
    const h = q => smooth(q, [[-40, -4], [0, 4], [44, -10], [30, 20], [-28, 20]]); fill(g, DYE.brown, h); ink(g, 2, h);
    for (let x = -22; x <= 22; x += 11) { const b = q => q.ellipse(x, -8, 5, 11, 0, 0, 7); fill(g, DYE.gold, b); ink(g, 1.4, b); }
  }, { ss: 2, seed: 301 });
}
// ———— answer slips (竹簡) and the question sheet ————
const SLW = 120, SLH = 900, SHW = 380;
function slipPiece(k) {
  return piece([-SLW / 2 - 6, -6, SLW / 2 + 6, SLH + 6], g => {
    const b = q => q.roundRect(-SLW / 2, 0, SLW, SLH, 10); fill(g, k ? '#e9c98d' : '#e3bf80', b);
    within(g, b, () => { const r = mulberry(40 + k); g.strokeStyle = 'rgba(120,70,20,.16)'; for (let i = 0; i < 26; i++) { const x = (r() - .5) * SLW; g.lineWidth = .8 + r() * 2; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 4, 300, x - 5, 600, x + 2, SLH); g.stroke(); } for (const y of [96, SLH - 70]) { fill(g, DYE.brown, q => q.rect(-SLW / 2, y, SLW, 7)); fill(g, DYE.brown, q => q.rect(-SLW / 2, y + 12, SLW, 7)); } });
    ink(g, 2.4, b); cut(g, q => q.arc(0, 30, 9, 0, 7)); ink(g, 1.8, q => q.arc(0, 30, 9, 0, 7));
  }, { ss: 1.2, seed: 310 + k });
}
function sheetPiece() {
  return piece([-SHW / 2 - 40, -44, SHW / 2 + 40, SLH + 44], g => {
    const s = q => q.rect(-SHW / 2, 0, SHW, SLH); fill(g, '#efd6a4', s);
    for (const y of [-26, SLH - 2]) { fill(g, DYE.brown, q => q.roundRect(-SHW / 2 - 30, y, SHW + 60, 28, 8)); ink(g, 2, q => q.roundRect(-SHW / 2 - 30, y, SHW + 60, 28, 8)); for (const x of [-1, 1]) fill(g, DYE.red, q => q.roundRect(x * (SHW / 2 + 22) - 12, y - 3, 24, 34, 5)); }
    within(g, s, () => { meander(g, -SHW / 2 + 10, 34, SHW / 2 - 10, 7, 1.8); meander(g, -SHW / 2 + 10, SLH - 14, SHW / 2 - 10, 7, 1.8); }); ink(g, 2.4, s);
  }, { ss: 1.2, seed: 320 });
}
function stampPiece(ch, col) { return piece([-60, -60, 60, 60], g => { fill(g, col, q => q.roundRect(-52, -52, 104, 104, 9)); carve(g, ch, 0, 4, 82, 700); ink(g, 2, q => q.roundRect(-52, -52, 104, 104, 9)); }, { ss: 2, seed: 330 }); }
// vertical text, columns right to left; brackets are turned, commas and full stops sit upper right
const ROT = '「」『』（）《》—…～';
function vtext(g, s, x, y, size, h, col = DYE.ink, center = false) {
  const lh = size * 1.12, per = Math.max(1, Math.floor(h / lh)), cols = wrap(s, per), cw = size * 1.34; let cx = x + (center ? (cols.length - 1) * cw / 2 : 0);
  g.save(); g.fillStyle = col; g.font = `700 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const M = g.getTransform();
  for (const c of cols) { [...c].forEach((ch, i) => { const cy = y + (i + .5) * lh; g.setTransform(M); if (ROT.includes(ch)) { g.translate(cx, cy); g.rotate(Math.PI / 2); g.fillText(ch, 0, 0); } else g.fillText(ch, cx, cy); }); cx -= cw; }
  g.restore(); return cols.length;
}
function wrap(s, per) { const out = []; let c = ''; for (const ch of s) { if (c.length >= per && !'，。、：？！」』）'.includes(ch)) { out.push(c); c = ''; } c += ch; } if (c) out.push(c); if (out.length > 1 && [...out.at(-1)].length === 1) { const a = [...out.at(-2)]; out[out.length - 1] = a.pop() + out.at(-1); out[out.length - 2] = a.join(''); } return out; }

// ———— state ————
const G = { st: 'title', t: 0, now: 0, time: DUR, boat: { x: null, tx: null, vx: 0, face: -1, turn: 0, side: 0, load: [[], []], out: 0, in: 0, tilt: 0 }, vol: [], arr: [], spl: [], bits: [], got: 0, shown: 0, done: 0, charge: 0, storm: 0, pause: 0, next: 1.4, ask: null, shake: 0, lampQ: 0, say: null, tips: {}, ok: 0, n: 0, wrong: [], dawn: 0, best: store.get('best', 0), vi: 0, fresh: [], streak: 0, mode: 'solo', duel: null, res: [], fogT: 0 };
function reset() {
  Object.assign(G, { time: DUR, vol: [], arr: [], spl: [], bits: [], got: 0, shown: 0, done: 0, charge: 0, storm: 0, pause: 0, next: 1.6, ask: null, shake: 0, say: null, tips: {}, ok: 0, n: 0, wrong: [], dawn: 0, vi: 0, fogT: 0, ans: {}, over: 0 }); if (G.mode === 'duel') G.duel = { ...G.duel, stock: 2, regen: 0, idle: 0, aim: null };
  G.boat = { x: (X0 + X1) / 2, tx: (X0 + X1) / 2, vx: 0, face: -1, turn: 0, side: 0, load: [[], []], out: 0, in: 0, tilt: 0 }; G.streak = 0; G.fresh = []; wipe();
}
const wipe = () => { for (const o of SP.over) { o.g.setTransform(1, 0, 0, 1, 0, 0); o.g.clearRect(0, 0, o.c.width, o.c.height); } };
// deck of questions: those never seen or missed last time come first
function nextQ() { const rec = store.get('q', {}), pool = QS.map((_, i) => i).filter(i => !G.asked?.includes(i)); if (!pool.length) { G.asked = []; return nextQ(); } pool.sort((a, b) => ((rec[a] ?? -1) - (rec[b] ?? -1)) || Math.random() - .5); const i = pool[0]; (G.asked ??= []).push(i); return i; }

// ———— volleys ————
function volleyAt(x, d, m, w, T, st) {
  const v = { t0: G.t + d, x, w, n: m, land: G.t + d + T, id: G.vi++, hit: 0, out: 0, st }; G.vol.push(v);
  for (let i = 0; i < m; i++) { const q = i + v.id * 3, far = q % 7 > 4, ax = (far ? L.cao - 260 * hash(q) : L.arch[q % L.arch.length]) + 60, ay = L.y - 330 * L.s - (far ? 40 : 0), ah = L.h + hash(i * 5 + v.id) * 80, aim = x + (hash(v.id * 31 + i) + hash(v.id * 17 + i * 3) - 1) * w,
      tx = aim + (aim - ax) / (WY + 50 - ay + Math.PI * ah) * 150 * BS;                // they strike the straw above the waterline, so aim a little past it
     
      G.arr.push({ v, t0: v.t0 + hash(v.id * 7 + i) * .32, T, sx: ax, sy: ay, tx, ty: WY + 40 + hash(i + v.id) * 30, h: ah, hy: hash(v.id + i * 11), red: i % 4 === 0 }); }
}
// 雙人對戰: 曹操 aims by hand
function fire(x) {
  const d = G.duel; if (G.mode !== 'duel' || G.st !== 'play' || G.ask || G.pause > 0 || G.storm > 0) return; if (d.stock < 1) return sfx.tap();
  d.stock--; d.idle = 0; volleyAt(clamp(x, X0 - 40, X1 + 40), 0, 13, port ? 104 : 122, 1.3, false); sfx.volley();
}
function caoTick(dt) {
  const d = G.duel; if (G.pause > 0 || G.storm > 0) { d.idle = 0; return; }
  if (keys.a) d.aim = clamp((d.aim ?? (X0 + X1) / 2) - 900 * dt, X0 - 40, X1 + 40); if (keys.d) d.aim = clamp((d.aim ?? (X0 + X1) / 2) + 900 * dt, X0 - 40, X1 + 40);
  if (d.stock < 3) { d.regen += dt / 1.05; if (d.regen >= 1) { d.regen = 0; d.stock++; } } else if (G.time > 2 && (d.idle += dt) > 2.4) { fire(lerp(X0, X1, Math.random())); if (!G.tips.i) { G.tips.i = 1; say('曹', '箭壺滿了，士兵自己射箭了！', 2.4); } }
}
function volley() {
  const st = G.storm > 0, p = 1 - G.time / DUR, b = G.boat, hard = p > .3;
  const w = (port ? 118 : 150) * (st ? 1.2 : 1), n = st ? 20 : Math.round(lerp(13, 18, p)), span = X1 - X0;
  const send = (x, d, m) => volleyAt(x, d, m, w, 1.5, st);
  const pick = () => { let x, k = 0; do { x = lerp(X0, X1, Math.random()); k++; } while (k < 8 && (Math.abs(x - b.x) > span * .62 || Math.abs(x - (G.lx ?? -1e9)) < span * .16)); return G.lx = x; };
  if (st) { send(clamp(b.x + (Math.random() - .5) * span * .34, X0, X1), 0, n); return .44; }
  const kind = hard ? G.vi % 5 : 0;
  if (kind === 3) { const d = Math.random() < .5 ? 1 : -1, x = clamp(b.x, X0 + span * .2, X1 - span * .2); for (let k = -1; k <= 1; k++) send(clamp(x + d * k * span * .24, X0, X1), (k + 1) * .42, Math.round(n * .62)); return 2.5; }   // a sweep to follow
  send(pick(), 0, n); return lerp(1.75, 1.3, p);
}

// ———— update ————
function update(dt) {
  G.now += dt; const b = G.boat, play = G.st === 'play' && !G.ask;
  if (G.st === 'play' && !G.ask) {
    G.t += dt; G.time -= dt; G.storm = Math.max(0, G.storm - dt); G.pause = Math.max(0, G.pause - dt);
    if (G.time <= 0) return finish();
    G.fogT = Math.max(0, G.fogT - dt); if (G.mode === 'duel') caoTick(dt);
    if (G.pause <= 0 && (G.mode !== 'duel' || G.storm > 0)) { G.next -= dt; if (G.next <= 0 && G.time > 1.6) { G.next = volley(); sfx.volley(); } }
    music(true, G.storm > 0 ? 1 : 0);
  }
  if (play || idle()) {
    // the boat follows the finger; it has weight
    if (keys.l) b.tx -= 1150 * dt; if (keys.r) b.tx += 1150 * dt; b.tx = clamp(b.tx, X0, X1);
    const vm = G.mode === 'duel' ? 1150 : 1500, v = clamp((b.tx - b.x) * 9, -vm, vm); b.vx += (v - b.vx) * Math.min(1, dt * 14); b.x += b.vx * dt;
  }
  if (play) {
    if (b.turn > 0) { b.turn = Math.max(0, b.turn - dt / .62); const u = eio(1 - b.turn), f0 = b.side ? -1 : 1; b.face = b.turn ? f0 * Math.cos(Math.PI * u) : -f0; }
    if (b.out > 0) { b.out += dt / .75; if (b.out >= 1) { b.out = 0; b.in = 1; b.load = [[], []]; b.side = 0; b.face = -1; G.fresh = []; wipe(); } }
    else if (b.in > 0) b.in = Math.max(0, b.in - dt / .6);
    const L = b.load[b.side].length; b.tilt += ((L / CAP) * .055 * (b.side ? 1 : -1) * -1 - b.tilt) * Math.min(1, dt * 5);
    // arrows
    for (const a of G.arr) {
      if (a.end || G.t < a.t0) continue; const u = (G.t - a.t0) / a.T; if (!a.up) { a.up = 1; sfx.twang(); }
      const x = lerp(a.sx, a.tx, u), y = lerp(a.sy, a.ty, u) - Math.sin(u * Math.PI) * a.h, hx = (x - b.x) / BS, top = BOATY - BS * lerp(206, 74, a.hy);
      a.x = x; a.y = y; a.a = Math.atan2(a.ty - a.sy - Math.cos(u * Math.PI) * Math.PI * a.h, a.tx - a.sx);
      if (u > .6 && y >= top && Math.abs(hx) < 356 && !b.out && b.in < .35) {
        a.end = 1;
        if (b.turn > 0 || L >= CAP || b.load[b.side].length >= CAP) { sfx.clack(); G.bits.push({ x, y, vx: 90 + Math.random() * 160, vy: -260 - Math.random() * 160, r: a.a, t: 0, arrow: 1 }); if (b.load[b.side].length >= CAP && !b.turn) G.fullHit = G.t; continue; }
        const h = { x: hx * Math.sign(b.face || 1), y: (y - BOATY) / BS, a: a.a, red: a.red, t: G.t, side: b.side, f: Math.sign(b.face || 1) }; b.load[b.side].push(h); G.fresh.push(h); a.v.hit++; G.got++; sfx.thunk(); if (!G.storm) G.charge = Math.min(CHG, G.charge + 1);
        for (let k = 0; k < 2; k++) G.bits.push({ x, y, vx: (Math.random() - .5) * 220, vy: -60 - Math.random() * 180, r: Math.random() * 6, t: 0 });
        if (b.load[b.side].length === CAP) { if (b.load[1 - b.side].length >= CAP) { b.out = .001; G.done++; sfx.full(); pop('滿載！'); hudPulse('boats'); } else { sfx.creak(); G.fullHit = G.t; } }
      } else if (u >= 1) { a.end = 1; sfx.splash(); G.spl.push({ x: a.tx, y: a.ty, t: 0 }); }
    }
    G.arr = G.arr.filter(a => !a.end); 
    for (const v of G.vol) if (!v.out && G.t > v.land + .34) { v.out = 1; if (!v.st && v.hit >= v.n * .8) { G.streak++; G.charge = Math.min(CHG, G.charge + 5); if (G.now - (G.popAt ?? -9) > 1) cheer(G.mode === 'duel' ? 1 : G.streak); } else if (!v.st) G.streak = 0; }
    G.vol = G.vol.filter(v => !v.out);
    // an arrow quivers for a moment, then becomes part of the boat
    G.fresh = G.fresh.filter(h => { if (G.t - h.t < .24) return true; const o = SP.over[h.side], M = [1.25, 0, 0, 1.25, 430 * 1.25, 400 * 1.25]; o.g.setTransform(...at(M, h.x, h.y, 1.16, h.f < 0 ? Math.PI - h.a : h.a)); drawPiece(o.g, h.red ? SP.stuckR : SP.stuck); return false; });
    tips();
  }
  for (const s of G.spl) s.t += dt; G.spl = G.spl.filter(s => s.t < .5);
  for (const p of G.bits) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; p.r += dt * 6; } G.bits = G.bits.filter(p => p.t < .8);
  G.shake = Math.max(0, G.shake - dt * 2.2); G.lampQ += ((G.ask ? 1 : 0) - G.lampQ) * Math.min(1, dt * 7);
  if (G.st === 'dawn' || G.st === 'end') { G.dawn += dt; if (G.st === 'dawn' && G.dawn > (G.mode === 'race' ? 3.6 : 4.4)) { G.st = 'end'; G.mode === 'race' ? finished() : G.mode === 'duel' ? duelEnd() : showEnd(); } }
  G.shown += (G.got * PER - G.shown) * Math.min(1, dt * 9); hud();
  if (G.ask) { const A = G.ask; A.t += dt; if (A.limit && A.done == null && A.t > A.limit) settle(-1); if (A.done != null && A.t - A.done > (A.win >= 0 ? 1.25 : 3.6)) closeAsk(); } musicTick();
}
// 諸葛亮 tells you what to do the first time it matters
function cheer(n) { const e = $('cheer'); e.textContent = n > 1 ? `全接住！連續${'一二三四五六七八九十'[n - 1] || n}次` : '全接住！'; const x = (G.boat.x * C[0] + C[4]) / K; e.style.left = clamp(x, 130, VW - 130) + 'px'; e.style.top = ((BOATY - 640 * BS) * C[3] + C[5]) / K + 'px'; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); sfx.good(.35); }
function tips() {
  if (G.mode === 'duel') { if (!G.tips.t && G.time < 11) { G.tips.t = 1; say('諸', '天快亮了，最後十秒！', 2.4); } if (G.boat.load[G.boat.side].length >= CAP * .85 && G.boat.load[1 - G.boat.side].length < CAP) $('turn').classList.add('hint'); return; }
  if (!G.tips.g && G.got * PER >= 1e5) { G.tips.g = 1; pop('十萬枝！'); sfx.cheer(); say('諸', '十萬枝到手了！天亮以前，再多借一點！', 4); }
  const T = G.tips, b = G.boat, L = b.load[b.side].length;
  if (!T.a && G.t > .3) { T.a = 1; say('諸', '拖著船左右移動，去接曹軍射來的箭！', 5); }
  else if (!T.b && L >= CAP * .8 && !b.load[1 - b.side].length) { T.b = 1; say('諸', '這一邊快插滿了，按「掉頭」換另一邊！', 5); $('turn').classList.add('hint'); }
  else if (!T.c && G.charge >= CHG) { T.c = 1; say('諸', '鼓準備好了，擂鼓吶喊，引他們放更多箭！', 5); }
  else if (G.fullHit && G.t - G.fullHit < .1 && G.t - (T.f || -9) > 6 && T.b) { T.f = G.t; say('諸', '這邊滿了，快掉過頭來！', 2.4); $('turn').classList.add('hint'); }
  else if (G.mode === 'race' && !T.r && G.t > 9) { T.r = 1; say('諸', '答對題目，大霧會飄去找排在前面的人！', 4); }
  else if (!T.d && G.time < 26) { T.d = 1; say('諸', '天快亮了，霧要散了，把握時間！', 3.4); }
}

// ———— actions ————
function turn() { const b = G.boat; if (G.st !== 'play' || G.ask || b.turn || b.out || b.in > .3) return; b.turn = 1; b.side = 1 - b.side; sfx.creak(); $('turn').classList.remove('hint'); }
function drum() {
  if (G.st !== 'play' || G.ask || G.boat.out) return; if (G.charge < CHG) { sfx.drum(.35); return; }
  G.charge = 0; G.shake = .5; for (let i = 0; i < 4; i++) sfx.drum(.6 + i * .1, i * .11); hideSay(); ask(nextQ());
}
function ask(i) {
  const o = QS[i][1].map((t, k) => ({ t, ok: k === 0 })).sort(() => Math.random() - .5), duel = G.mode === 'duel';
  G.ask = { i, q: QS[i][0], o, t: 0, done: null, win: -1, limit: duel ? 20 : G.mode === 'race' ? 30 : 0, panels: (duel ? ['c', 'z'] : ['z']).map(who => ({ who, pick: -1, at: 0 })) };
  layoutAsk(); document.body.classList.add('asking'); for (let k = 0; k < 5; k++) setTimeout(() => sfx.slip(k), 180 + k * 70); music(false);
}
// each reader gets a sheet and four slips; in a duel there are two sets, the far one turned to face the other player
function layoutAsk() {
  const A = G.ask, el = $('ans'), duel = A.panels.length > 1; let h = '';
  A.panels.forEach((P, i) => {
    const R = !duel ? [0, 0, VW, VH] : port ? [0, i ? VH / 2 : 0, VW, VH / 2] : [i ? VW / 2 : 0, 0, VW / 2, VH], [rx, ry, w, hh] = R, tall = hh > w * 1.25, flip = duel && port && !i;
    const pad = tall ? 10 : duel ? 14 : 24, top = hh * (duel && port ? .085 : tall ? .07 : .075) + 8, bot = hh * (tall ? .05 : .075), H = hh - top - bot, maxW = Math.min(w - pad * 2, tall ? 620 : 980), len = Math.max(...A.o.map(o => o.t.length));
    const inO = H * (1 - 240 / SLH), fo = Math.min(tall ? 31 : 38, Math.max(H < 300 ? 14 : 17, inO / (Math.ceil(len) * 1.12 + .2))); let sw = Math.min(maxW * .155, 108); sw = Math.max(sw, fo * 1.7);
    const gap = Math.min(16, sw * .16), qw = Math.min(maxW - (sw + gap) * 4 - gap, 300), x1 = (w + qw + gap + (sw + gap) * 4 - gap) / 2;
    P.M = flip ? [-K, 0, 0, -K, (rx + w) * K, (ry + hh) * K] : [K, 0, 0, K, rx * K, ry * K]; P.flip = flip; P.tall = tall;
    P.box = { top, H, w, hh, sheet: { x: x1 - qw / 2, w: qw }, sw, fo, slips: A.o.map((_, k) => x1 - qw - gap * 1.5 - sw / 2 - k * (sw + gap)) };
    A.o.forEach((o, k) => { const x = P.box.slips[k] - sw / 2 - gap / 2, bw = sw + gap; h += `<button data-p="${i}" data-k="${k}" aria-label="${'一二三四'[k]}、${o.t}" style="left:${flip ? rx + w - x - bw : rx + x}px;top:${flip ? ry + hh - top - H : ry + top}px;width:${bw}px;height:${H}px"></button>`; });
  });
  el.innerHTML = h + `<p class="sr">${A.q}</p>`; el.hidden = false; el.querySelectorAll('button').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); answer(+b.dataset.k, +b.dataset.p); })); el.querySelectorAll('button').forEach(b => b.onclick = e => { if (e.detail === 0) answer(+b.dataset.k, +b.dataset.p); });
}
function answer(k, p = 0) {
  const A = G.ask; if (!A) return; if (A.done != null) { if (A.t - A.done > (A.win >= 0 ? .7 : 1.6)) closeAsk(); return; } if (A.t < .55 || !A.o[k]) return;
  const P = A.panels[p]; if (P.pick >= 0) return; P.pick = k; P.at = A.t; sfx.tap(); if (A.o[k].ok) return settle(p); if (A.panels.every(q => q.pick >= 0)) return settle(-1); sfx.bad();
}
function settle(win) {
  const A = G.ask; A.done = A.t; A.win = win; const ok = win >= 0; ok ? sfx.good() : sfx.bad();
  if (G.mode === 'duel') { if (!ok) G.wrong.push(A.i); return; }
  const rec = store.get('q', {}); rec[A.i] = ok ? 1 : 0; store.set('q', rec); G.n++; if (ok) G.ok++; else G.wrong.push(A.i); G.ans[A.i] = ok ? 1 : 0; if (G.mode === 'race') answered(A.i, ok);
}
function closeAsk() {
  const A = G.ask; if (!A) return; const w = A.win; G.ask = null; $('ans').hidden = true; document.body.classList.remove('asking');
  if (G.over) return finish();
  if (G.mode === 'duel') {
    if (w === 1) { G.storm = 5; G.next = .1; G.shake = 1; pop('箭雨！'); sfx.gong(.7); say('諸', '搶答成功，引來一陣箭雨！', 2.6); }
    else if (w === 0) { G.pause = 5; G.vol = []; G.arr = []; pop('識破！'); say('曹', '計謀被我看穿了，五秒內都不放箭！', 3); }
    else say('諸', '沒有人答對，繼續！', 2); return;
  }
  if (w >= 0) { G.storm = 6.6; G.next = .1; G.shake = 1; pop('箭雨！'); sfx.gong(.7); if (!G.tips.s) { G.tips.s = 1; say('曹', '有埋伏！別出兵，快放箭！', 3); } }
  else { G.pause = 2.6; G.vol = []; G.arr = []; say('曹', '鼓聲怪怪的……先停一停，別放箭！', 2.6); }
}
function finish() {
  G.ask = null; $('ans').hidden = true; document.body.classList.remove('asking');
  if (G.mode === 'duel') { G.res[G.duel.round - 1] = G.got; if (G.duel.round === 1) { sfx.gong(); music(false); document.body.classList.remove('playing'); G.st = 'card'; hideSay(); return duelCard(2); } }
  G.st = 'dawn'; G.dawn = 0; G.ask = null; $('ans').hidden = true; hideSay(); music(false); sfx.gong(); setTimeout(() => { sfx.cheer(); say('眾', '謝謝曹丞相送箭！', 3); }, 1500); document.body.classList.remove('playing'); const tot = G.got * PER; G.rec = false; if (G.mode === 'duel') return; if (G.mode === 'race' ? false : tot > G.best) { G.best = tot; store.set('best', tot); G.rec = true; } else G.rec = false; }

// ———— drawing ————
const over = () => { tr.globalCompositeOperation = 'source-over'; }, mult = () => { tr.globalCompositeOperation = 'multiply'; };
const put = (p, x, y, s = 1, r = 0, fx = 1, a = 1) => { tr.globalAlpha = a; tr.setTransform(...at(C, x, y, s, r, fx)); drawPiece(tr, p); tr.globalAlpha = 1; };
const VC = () => [K, 0, 0, K, 0, 0];                                     // viewport space (css px)
const putV = (p, x, y, s = 1, r = 0, a = 1, fx = 1) => { tr.globalAlpha = a; tr.setTransform(...at(VC(), x, y, s, r, fx)); drawPiece(tr, p); tr.globalAlpha = 1; };
function rodV(x, y, lean = -.06, w = 9, a = 1, len = VH * 1.2) { tr.globalAlpha = a; tr.setTransform(K, 0, K * lean, K, x * K, y * K); tr.drawImage(SP.rod, -w / 2, 0, w, len); tr.globalAlpha = 1; }
const frame = (F, t, fps) => F[Math.floor(t * fps) % F.length];
// a white rim of light left round a dark label or medallion
function halo(x, y, r, a = 1) { const g = tr.createRadialGradient(x * K, y * K, r * .5 * K, x * K, y * K, r * K); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(.55, `rgba(255,255,255,${a * .55})`); g.addColorStop(1, 'rgba(255,255,255,0)'); tr.setTransform(1, 0, 0, 1, 0, 0); tr.fillStyle = g; tr.fillRect((x - r) * K, (y - r) * K, r * 2 * K, r * 2 * K); }
function wave(M, p, t) {                                                   // the banner ripples: thin upright slices ride a travelling wave
  const n = 44, sw = p.w / n, cw = p.c.width / n; tr.setTransform(...M);
  for (let i = 0; i < n; i++) { const x = p.x0 + i * sw, u = clamp(x / 170, 0, 1.2); tr.drawImage(p.c, i * cw, 0, Math.min(cw + 2, p.c.width - i * cw), p.c.height, x, p.y0 + Math.sin(t * 4.4 - u * 4.2) * 9 * u, sw * Math.min(cw + 2, p.c.width - i * cw) / cw, p.h); }
}
function fogBand(k, x0, vw, y, h, sp, a, t) { if (a < .01) return; const w = 2600, off = ((t * sp) % w + w) % w; tr.setTransform(...C); tr.globalAlpha = a; for (let x = Math.floor((x0 - off) / w) * w + off; x < x0 + vw; x += w) tr.drawImage(SP.mist[k], x, y, w + 2, h); tr.globalAlpha = 1; }
function drawTheBoat(t) {
  const b = G.boat, storm = G.storm > 0; let x = b.x;
  if (b.out > 0) x += ei(b.out) * 1900; if (b.in > 0) x += ei(b.in) * 1700; if (G.st === 'dawn' || G.st === 'end') x += ei(clamp((G.dawn - 1.7) / 3.6)) * 2300;
  const y = BOATY + Math.sin(t * 1.7) * 4 + Math.abs(b.tilt) * 90, r = b.tilt + clamp(b.vx / 1500, -1, 1) * .03 + Math.sin(t * 1.3) * .006;
  const f = Math.abs(b.face) < .05 ? .05 * Math.sign(b.face || 1) : b.face, side = b.face <= 0 ? 0 : 1, R0 = [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0], M0 = mul(at(C, x, y, 1), R0), M = mul(M0, [BS * f, 0, 0, BS, 0, 0]);
  const crew = (F, fps, lx, dy, ph) => { tr.setTransform(...mul(M0, [BS, 0, 0, BS, lx * f * BS, (-250 + dy) * BS])); drawPiece(tr, frame(F, t + ph, fps)); };
  over(); crew(storm || G.dawn > 1 ? SP.zhuge.up : SP.zhuge.calm, storm ? 14 : 9, 150, Math.sin(t * 1.4) * 3, 0); crew(storm || b.turn ? SP.lu.fear : SP.lu.calm, storm ? 16 : 7, -110, Math.sin(t * 1.2 + 2) * 3, .3);
  tr.setTransform(...M); drawPiece(tr, SP.boat[side]); const o = SP.over[side]; tr.drawImage(o.c, -430, -400, 910, 480);
  for (const h of G.fresh) if (h.side === side) { const u = (G.t - h.t) / .24; tr.setTransform(...at(M, h.x, h.y, 1.16, (h.f < 0 ? Math.PI - h.a : h.a) + Math.sin(u * 22) * .13 * (1 - u))); drawPiece(tr, h.red ? SP.stuckR : SP.stuck); }
}
function drawArrow(a, u, al) { const x = lerp(a.sx, a.tx, u), y = lerp(a.sy, a.ty, u) - Math.sin(u * Math.PI) * a.h, r = Math.atan2(a.ty - a.sy - Math.cos(u * Math.PI) * Math.PI * a.h, a.tx - a.sx); put(a.red ? SP.arrowR : SP.arrow, x, y, port ? 1.2 : 1.12, r, 1, al); }
// where a volley will come down: a ring of light on the water that closes as the arrows fall
function mark(v) {
  const u = clamp((G.t - v.t0) / (v.land - v.t0)); if (u <= 0 || G.t > v.land + .2) return; const w = v.w * 1.02, k = lerp(1.7, 1, eo(u)), a = clamp(u * 3) * (G.t > v.land ? 1 - (G.t - v.land) / .2 : 1);
  tr.setTransform(...at(C, v.x, WY + 88, 1)); tr.strokeStyle = '#fff'; tr.lineCap = 'round';
  tr.globalAlpha = .34 * a; tr.fillStyle = '#fff'; tr.beginPath(); tr.ellipse(0, 0, w, w * .17, 0, 0, 7); tr.fill();
  tr.globalAlpha = .95 * a; tr.lineWidth = 5; tr.beginPath(); tr.ellipse(0, 0, w, w * .17, 0, 0, 7); tr.stroke();
  tr.globalAlpha = .7 * a; tr.lineWidth = 3.5; tr.setLineDash([26, 20]); tr.lineDashOffset = -G.t * 60; tr.beginPath(); tr.ellipse(0, 0, w * k * 1.12, w * k * .2, 0, 0, 7); tr.stroke(); tr.setLineDash([]); tr.globalAlpha = 1;
}
const idle = () => G.st === 'title' || G.st === 'card';
// 曹操's side of a duel: arrows left in the racks on the fence, and the ring he is aiming
function quiver(t) {
  const d = G.duel, a = 1 - G.lampQ, u = BT.quiv.r, off = G.storm > 0 || G.pause > 0, c = port ? -1 : 1; if (a < .02) return; halo(BT.quiv.x, BT.quiv.y, u * 1.7, .95 * a);
  for (let i = 0; i < 3; i++) { const on = i < d.stock && !off, al = (on ? 1 : i === d.stock && !off ? .22 + .4 * d.regen : .2) * a; for (let k = 0; k < 3; k++) putV(k === 1 ? SP.arrowR : SP.arrow, BT.quiv.x + c * ((i - 1) * u * .92 + (k - 1) * u * .17), BT.quiv.y - c * (u * .56 - Math.abs(k - 1) * u * .1), u / 88, -c * Math.PI / 2 + (k - 1) * .16, al); }
}
function aimRing(x, t) {
  const w = (port ? 104 : 122) * 1.05; tr.setTransform(...at(C, x, WY + 88, 1)); tr.lineCap = 'round'; tr.strokeStyle = '#b3261b'; tr.lineWidth = 6; tr.setLineDash([22, 16]); tr.lineDashOffset = t * 70; tr.beginPath(); tr.ellipse(0, 0, w, w * .19, 0, 0, 7); tr.stroke(); tr.setLineDash([]);
  tr.lineWidth = 4; tr.beginPath(); for (const s of [-1, 1]) { tr.moveTo(s * w * .3, 0); tr.lineTo(s * w * .7, 0); } tr.moveTo(0, -w * .13); tr.lineTo(0, w * .13); tr.stroke();
}
function render() {
  const t = G.now, W = trc.width, H = trc.height; if (!W) return;
  const dawn = G.st === 'dawn' || G.st === 'end', night = dawn ? 1 - ss(clamp((G.dawn - .3) / 2.8)) : idle() ? .9 : 1 - .3 * ss(clamp((22 - G.time) / 22)), day = 1 - night;
  C = camM([cam[0] + Math.sin(t * 41) * 7 * G.shake, cam[1] + Math.cos(t * 37) * 6 * G.shake, cam[2]]);
  const x0 = -C[4] / C[0], vw = W / C[0], x1 = x0 + vw, zc = C[0] / K, V = (x, y) => [(x * K - C[4]) / C[0], (y * K - C[5]) / C[3]];
  // the cloth, washed with ink-blue for the night and with rose gold at sunrise
  tr.setTransform(1, 0, 0, 1, 0, 0); tr.globalAlpha = 1; over(); tr.fillStyle = '#fff'; tr.fillRect(0, 0, W, H);
  const hz = (WY - (port ? 0 : 60)) * C[3] + C[5], wash = (c0, c1, a) => { if (a < .01) return; const g = tr.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, c0); g.addColorStop(1, c1); tr.globalAlpha = a; tr.fillStyle = g; tr.fillRect(0, 0, W, H); tr.globalAlpha = 1; };
  wash('#58809a', '#dfe3d2', night); wash('#f0b98a', '#fff0cf', day);
  // the moon crosses while time runs; the sun comes up at the end
  const mu = 1 - G.time / DUR, top = port ? 96 : 60, ms = port ? .25 : clamp(VH / 1900, .2, .42), mx = lerp(VW * .3, VW * (port ? .78 : .9), mu), my = (port ? 130 : VH * .235) - Math.sin(mu * Math.PI) * VH * .03;
  if (night > .03 && !(G.st === 'title' && !$('title').hidden)) { halo(mx, my, 190 * ms * 2.1, .5 * night); mult(); rodV(mx, my + 90 * ms, -.04, 5, .3 * night); over(); putV(SP.moon, mx, my - day * 160, ms, .02 * Math.sin(t), Math.min(1, night * 1.6)); }
  if (dawn) { const u = eo(clamp((G.dawn - .4) / 2.6)), sx = VW * (port ? .5 : .74), sy = lerp((WY * C[3] + C[5]) / K + 60, port ? 78 : VH * .3, u); halo(sx, sy, 330 * ms * 2, .8 * day); mult(); rodV(sx, sy + 60, -.04, 7, .5); over(); putV(SP.sun, sx, sy, ms * 1.5, t * .05); }
  const drift = (i, x, y, s, sp, a) => { const w = VW + 700 * s, X = ((x * VW + t * sp) % w + w) % w - 330 * s; putV(SP.cloud[i], X, y, s, 0, a); };
  { const cs = port ? .3 : clamp(VH / 1700, .24, .5), a = .62 * (.35 + .65 * night), cy = port ? 128 : VH * .2; drift(0, .62, cy + 30 * cs, cs * .95, 5, a); drift(2, .12, cy + 120 * cs, cs * .75, 3.4, a * .8); if (!port) drift(1, .9, cy + 190 * cs, cs * .7, 4.2, a * .8); }
  // ———— Cao's water camp ————
  const cy = L.y, cs = L.s;
  if (port) { tiles(tr, C, SP.wf, cy - 8, x0, x1, (t * 8) % 1000); }
  else { put(SP.tents[2], L.arch[3] - 40, cy - 60, .92, 0, 1, .42); put(SP.tents[0], L.cao + 60, cy - 60, 1, 0, 1, .4); }
  if (port) { put(SP.tents[2], L.arch[3] + 100, cy - 90, .8, 0, 1, .42); put(SP.tents[0], L.arch[2], cy - 90, .9, 0, 1, .4); }
  { const M = mul(at(C, L.flag, cy, cs), tM(0, -L.fh)); mult(); drawPole(tr, M, L.fh); over(); wave(M, SP.flag, t); }
  if (L.tall) put(SP.canopy, L.cao - 34 * cs, cy - 8, cs * 1.02, Math.sin(t * .9) * .012);
  const mood = G.st !== 'play' ? (dawn ? 'think' : 'calm') : G.pause > 0 ? 'think' : G.storm > 0 ? 'shout' : 'calm'; put(frame(SP.cao[mood], t, mood === 'shout' ? 12 : 7), L.cao, cy - 262 * cs + (vnoise(t * 1.6) - .5) * 3, cs);
  const ready = G.mode === 'duel' && G.st === 'play' && !(G.storm > 0) ? (G.duel.aim != null ? 1 : .25) : G.st === 'play' && !G.ask && G.pause <= 0 ? clamp(1 - G.next / .55) : idle() ? .5 + .5 * Math.sin(t * .8) : 0, rel = G.vol.some(v => G.t - v.t0 > -.02 && G.t - v.t0 < .3);
  L.arch.forEach((x, i) => put(SP.arch[Math.round(clamp((rel ? 0 : ready) + (hash(i) - .5) * .3) * 4)], x, cy - 246 * cs + (vnoise(t * 2 + i * 5) - .5) * 3 - (i % 2) * 10, cs));
  put(SP.fence, L.fence[0], cy + 18, 1);
  if (port) { tr.save(); tiles(tr, C, SP.wf, cy + 2, x0, x1, (-t * 10) % 1000); tr.restore(); fogBand(0, x0, vw, cy + 20, 420, 16, 1, t); fogBand(1, x0, vw, cy - 130, 260, -12, .6 * night, t); }
  else fogBand(0, x0, vw, WY - 190, 250, 18, .75 * night, t);
  // ———— the river ————
  if (port) { const a = cy + 190, b = WY - 10, n = Math.ceil((b - a) / 205), ry = i => lerp(a, b, i / n); for (let i = 0; i < n; i++) { tr.globalAlpha = .55 + .4 * i / n; tiles(tr, C, SP.wf, ry(i), x0, x1, ((i % 2 ? 1 : -1) * t * 9 + i * 370) % 1000); tr.globalAlpha = 1; } fogBand(1, x0, vw, lerp(a, b, .3), 460, 14, .8 * night, t); }
  // the boats already filled wait on the far water
  { const n = Math.min(G.done, 24), gp = port ? 128 : 116, sm = port ? .15 : .135, per = port ? 8 : 8; for (let i = n - 1; i >= 0; i--) { const row = Math.floor(i / per), x = x1 - 84 - (i % per) * gp - (row % 2) * gp * .5; put(SP.mini, x + (dawn ? ei(clamp((G.dawn - 2) / 3.6)) * 1500 : 0), (port ? WY - 210 - row * 62 : WY + 4 - row * 30) + Math.sin(t * 1.4 + i) * 2, sm * (1 - row * .1), 0, 1, 1); } }
  put(SP.reeds[0], x1 - 70, WY + 40, .8, Math.sin(t * .8) * .02, -1); put(SP.reeds[1], x1 - 210, WY + 40, .55, Math.sin(t * .8 + 1) * .02); if (port) put(SP.reeds[1], x0 + 60, WY + 40, .7, Math.sin(t * .7) * .02);
  tiles(tr, C, SP.w[0], WY + 4 + Math.sin(t * .9) * 3, x0, x1, (t * 12) % 1000);
  drawTheBoat(t);
  const step = port ? [62, 150, 262] : [58, 138, 240];
  tiles(tr, C, SP.w[1], WY + step[0] + Math.sin(t * 1.1 + 1) * 4, x0, x1, -(t * 22) % 1000);
  if (G.st === 'play') { for (const v of G.vol) mark(v); if (G.mode === 'duel' && G.duel.aim != null && !G.ask) aimRing(G.duel.aim, t); }
  tiles(tr, C, SP.w[2], WY + step[1] + Math.sin(t * 1 + 2) * 5, x0, x1, (t * 30) % 1000);
  tiles(tr, C, SP.w[3], WY + step[2] + Math.sin(t * .9 + 3) * 6, x0, x1, -(t * 40) % 1000);
  // ———— arrows in the air, chaff, splashes ————
  if (G.st === 'play') for (const a of G.arr) { if (G.t < a.t0) continue; const u = (G.t - a.t0) / a.T; for (let k = 2; k >= 0; k--) { const uu = u - k * .02; if (uu > 0) drawArrow(a, uu, k ? .16 / k : 1); } }
  for (const p of G.bits) { if (p.arrow) put(SP.arrow, p.x, p.y, 1.1, p.r, 1, 1 - p.t / .8); else { tr.globalAlpha = 1 - p.t / .8; tr.setTransform(...at(C, p.x, p.y, 1, p.r)); tr.strokeStyle = DYE.gold; tr.lineWidth = 3.4; tr.beginPath(); tr.moveTo(-10, 0); tr.lineTo(10, 0); tr.stroke(); tr.globalAlpha = 1; } }
  tr.strokeStyle = '#fff'; for (const s of G.spl) { const u = s.t / .5; tr.globalAlpha = .85 * (1 - u); tr.setTransform(...at(C, s.x, s.y + 30, 1)); tr.lineWidth = 3.4; for (const k of [-1, 0, 1]) { tr.beginPath(); tr.moveTo(k * 10, 0); tr.quadraticCurveTo(k * (18 + 26 * u), -40 * Math.sin(u * 3.1) - 10, k * (22 + 40 * u), 4); tr.stroke(); } tr.beginPath(); tr.ellipse(0, 6, 12 + 38 * u, 3 + 7 * u, 0, 0, 7); tr.stroke(); } tr.globalAlpha = 1;
  fogBand(1, x0, vw, WY - 60, 240, -26, (G.storm > 0 ? .2 : .42) * night, t);
  if (G.fogT > 0) { const f = clamp(G.fogT / .8) * clamp((5 - G.fogT) / .6), y0 = WY - (port ? 620 : 520); for (let k = 0; k < 4; k++) fogBand(k % 2, x0, vw, y0 + k * 150, 460, [30, -42, 55, -24][k], f, t); tr.setTransform(...C); const g = tr.createLinearGradient(0, y0, 0, WY + 200); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.4, `rgba(255,255,255,${.62 * f})`); g.addColorStop(1, `rgba(255,255,255,${.5 * f})`); tr.fillStyle = g; tr.fillRect(x0, y0, vw, WY + 400 - y0); }
  // ———— the stage board ————
  tr.setTransform(K, 0, 0, K, 0, (VH - BH) * K); tr.drawImage(BG.c, 0, -12, BG.w, BG.h + 12);
  if (G.st === 'play') { controls(t); if (G.mode === 'duel') quiver(t); }
  if (G.lampQ > .02) drawAsk(t);
  if (G.st === 'title' && !$('title').hidden) drawTitle(t);
  // ———— lamps ————
  const q = G.lampQ, LP = [], add = (x, y, I, c) => { if (I > .005) LP.push([...V(x, y), I, c]); };
  const nI = .74 * (1 - .5 * q); add(VW * .26, VH * (port ? .26 : .3), nI * fl(t, 0), .35); add(VW * .78, VH * (port ? .52 : .42), nI * .8 * fl(t, 1), .3);
  { const bx = (G.boat.x * C[0] + C[4]) / K; if (!dawn) add(bx, (BOATY - 150) * zc + C[5] / K, .3 * (1 - q) * fl(t, 6), .25); }
  if (G.storm > 0) add(VW * .12, VH * .4, .2 * Math.min(1, G.storm) * fl(t * 2, 5), 1);
  if (day > .01) { add(VW * .25, VH * .25, day * .35, .1); add(VW * .75, VH * (port ? .22 : .3), day * .55, .7); }
  if (G.st === 'play') { const c = G.charge / CHG; add(BT.drum.x, BT.drum.y, (c >= 1 ? .4 + .14 * Math.sin(t * 9) : .1 + .14 * c) * (1 - q), c >= 1 ? 1.6 : .8); add(BT.turn.x, BT.turn.y, .2 * (1 - q), .7); if (G.mode === 'duel') add(BT.quiv.x, BT.quiv.y, .24 * (1 - q), .7); }
  if (q > .02) { add(VW * .5, VH * .35, .75 * q, .25); add(VW * .5, VH * .75, .6 * q, .15); }
  if (G.st === 'title') add(VW * .5, VH * (port ? .47 : .3), .12, .6);
  const sigK = Math.max(VW, VH * .75) / zc / 2000;
  GL.render(trc, { sigB: 760 * sigK, sigC: 150 * sigK, amb: .34, vign: .55, sat: 1.14, contrast: .18, bloom: lerp(.24, .14, q), rect: [-1e5, -1e5, 1e5, 1e5], cam: [(W / 2 - C[4]) / C[0], (H / 2 - C[5]) / C[3], C[0]], lamps: LP, time: t, expo: lerp(lerp(1.0, .92, day), .84, q), lcol: [1, lerp(.8, .82, day), lerp(.54, .56, day)], cloth: .9 });
}
// ———— foreground controls: a war drum whose nails light up, and the 掉頭 tally ————
const BT = { quiv: { x: 0, y: 0, r: 40 }, drum: { x: 0, y: 0, r: 60 }, turn: { x: 0, y: 0, r: 50 } };
function placeButtons() {
  const u = Math.min(VW, VH), r = port ? Math.min(76, u * .15) : clamp(u * .115, 50, 84), y = port ? Math.min(VH - BH / 2 - 6, VH - r - 22) : VH - r - 20;
  BT.drum = { x: VW - r - (port ? 26 : 30), y, r }; BT.turn = { x: r * .9 + (port ? 26 : 30), y: y + r * .1, r: r * .9 }; if (G.mode === 'duel' && !port) BT.turn.x = BT.drum.x - r * 2.15;
  BT.quiv = port ? { x: VW / 2, y: r * .8 + 30, r: r * .8 } : { x: r * 1.75 + 20, y: VH - r - 26, r: r * .92 }; { const q = $('quiv'), b = BT.quiv; q.style.cssText = `left:${b.x}px;top:${b.y + (port ? -1 : 1) * b.r * .98}px`; }
  for (const k of ['drum', 'turn']) { const e = $(k), b = BT[k]; e.style.cssText = `left:${b.x - b.r - 8}px;top:${b.y - b.r - 8}px;width:${b.r * 2 + 16}px;height:${b.r * 2 + 16}px`; }
  document.documentElement.style.setProperty('--say', (port ? BH + 14 : Math.max(6, BH / 2 - 27)) + 'px'); document.documentElement.style.setProperty('--sayw', (port ? VW - 20 : G.mode === 'duel' ? BT.turn.x * 2 - VW - r * 2 : BT.drum.x - BT.turn.x - r * 2 - 40) + 'px');
}
function controls(t) {
  const c = G.charge / CHG, rdy = c >= 1, d = BT.drum, u = BT.turn, a = 1 - G.lampQ, b = G.boat, need = b.load[b.side].length >= CAP * .8 && b.load[1 - b.side].length < CAP; if (a < .02) return;
  halo(d.x, d.y, d.r * 1.36, .9 * a); halo(u.x, u.y, u.r * 1.34, .9 * a);
  const hit = rdy ? Math.max(0, Math.sin(t * 9)) : 0, s = d.r / 112 * (1 + .035 * hit); putV(SP.drum, d.x, d.y, s, 0, a);
  tr.setTransform(K, 0, 0, K, d.x * K, d.y * K); const on = Math.round(c * NAILS); for (let i = 0; i < on; i++) { const an = -Math.PI / 2 + i / NAILS * TAU, x = Math.cos(an) * 96 * s, y = Math.sin(an) * 96 * s; tr.globalAlpha = a; tr.fillStyle = '#ffe9a8'; tr.beginPath(); tr.arc(x, y, 6.4 * s, 0, 7); tr.fill(); } tr.globalAlpha = 1;
  for (const k of [-1, 1]) { const h = rdy ? Math.max(0, Math.sin(t * 9 + (k > 0 ? 0 : Math.PI))) : 0; putV(SP.stick, d.x + k * d.r * .74, d.y + d.r * (.86 - (rdy ? .22 : 0)), s * .92, k * (-.62 + h * .34), a); }
  putV(SP.turn, u.x, u.y, u.r / 122 * (need ? 1 + .05 * Math.sin(t * 10) : 1), b.turn ? Math.PI * eio(1 - b.turn) : need ? Math.sin(t * 5) * .14 : 0, a);
}
// ———— the question: a sheet and four bamboo slips let down on rods ————
function drawAsk(t) {
  const q = G.lampQ, A = G.ask || G.lastAsk; if (G.ask) G.lastAsk = G.ask; over(); tr.globalAlpha = .95 * q; tr.setTransform(1, 0, 0, 1, 0, 0); tr.fillStyle = '#fff'; tr.fillRect(0, 0, trc.width, trc.height); tr.globalAlpha = 1; if (!A) return;
  A.panels.forEach((P, pi) => {
    const B = P.box, M = P.M, X = (a, b, c, d, e, f) => mul(M, [a, b, c, d, e, f]), sc = B.H / SLH, out = G.ask ? 0 : 1 - q, dr = i => { const u = clamp((A.t - .06 - i * .07) / .5), e = 1 - Math.pow(1 - u, 3); return -(1 - e) * (B.H + B.top + 60) + Math.sin(u * 9) * (1 - u) * 14 - ei(out) * (B.H + B.top + 80); };
    if (A.panels.length > 1) { tr.save(); tr.setTransform(...M); tr.beginPath(); tr.rect(0, 0, B.w, B.hh); tr.clip(); }
    const y = B.top + dr(0), sx = B.sheet.w / (SHW + 24), inner = B.H * (1 - 110 / SLH); tr.setTransform(...X(sx, 0, 0, sc, B.sheet.x, y)); drawPiece(tr, SP.sheet); if (!P.flip) { tr.globalAlpha = .5; tr.setTransform(...X(1, 0, 0, 1, B.sheet.x, y - VH)); tr.drawImage(SP.rod, -3.5, 0, 7, VH - 26 * sc); tr.globalAlpha = 1; }
    let fs = P.tall ? 30 : 38; const need = f => wrap(A.q, Math.floor(inner / (f * 1.12))).length * f * 1.34; while (fs > 14 && need(fs) > B.sheet.w - 26) fs--; tr.setTransform(...X(1, 0, 0, 1, 0, y)); vtext(tr, A.q, B.sheet.x, B.H * (56 / SLH), fs, inner, DYE.ink, true);
    if (A.limit) { const u = clamp(1 - (A.done ?? A.t) / A.limit), w = B.sheet.w - 16; tr.setTransform(...X(1, 0, 0, 1, B.sheet.x - w / 2, y + B.H + 26 * sc + 7)); tr.fillStyle = 'rgba(107,58,28,.3)'; tr.fillRect(0, 0, w, 5); tr.fillStyle = u < .3 ? DYE.red : DYE.brown; tr.fillRect(0, 0, w * u, 5); }
    const done = A.done != null; A.o.forEach((o, k) => {
      const y = B.top + dr(k + 1), x = B.slips[k], pk = P.pick === k, shown = done && (pk || o.ok) || pk && !o.ok, at0 = pk && !o.ok ? P.at : A.done, u = shown ? clamp((A.t - at0) / .22) : 0, dim = done && !pk && !o.ok, dy = pk ? -10 * eo(clamp((A.t - P.at) / .22)) : 0;
      tr.globalAlpha = dim ? .38 : 1; tr.setTransform(...X(B.sw / (SLW + 4), 0, 0, sc, x, y + dy)); drawPiece(tr, SP.slip[k % 2]);
      tr.setTransform(...X(1, 0, 0, 1, 0, y + dy)); tr.fillStyle = '#a3241a'; tr.font = `700 ${B.fo * .78}px ${FONT}`; tr.textAlign = 'center'; tr.textBaseline = 'middle'; tr.fillText('一二三四'[k], x, B.H * (72 / SLH)); vtext(tr, o.t, x, B.H * (142 / SLH), B.fo, B.H * (1 - 230 / SLH), DYE.ink, true); tr.globalAlpha = 1;
      if (shown) { const low = B.H < 440, s = (low ? Math.min(B.sw, 60) : B.sw) / 118 * (1 + (1 - eo(u)) * 1.4), c = Math.cos(-.08) * s, n = Math.sin(-.08) * s; tr.globalAlpha = clamp(u * 1.6); tr.setTransform(...X(c, n, -n, c, x, y + dy + B.H * (low ? .965 : .81))); drawPiece(tr, o.ok ? SP.stamp.ok : SP.stamp.no); tr.globalAlpha = 1; }
    });
    if (A.panels.length > 1) { tr.restore(); over(); }
  });
}
function drawTitle(t) { const ta = ((L.y - 50) * C[3] + C[5]) / K, tb = ((BOATY - 480 * BS) * C[3] + C[5]) / K, mid = port && (tb - ta) / 430 > Math.min(.62, VW / 1230) * .8, s = port ? Math.min(.62, VW / 1230, mid ? (tb - ta) / 430 : 9) : Math.min(.6, VW / 1900, VH / (VH < 500 ? 1250 : 1050)), x = VW / 2, y = port ? (mid ? (ta + tb) / 2 : Math.max(200 * s + 20, VH * .2)) : VH * (VH < 500 ? .215 : .245), sw = Math.sin(t * .9) * .01; mult(); rodV(x - 380 * s, y - VH * 1.2, 0, 7, .5); rodV(x + 380 * s, y - VH * 1.2, 0, 7, .5); over(); putV(SP.title, x, y, s, sw); }

// ———— HUD (lacquer boards, same as the film's subtitles) ————
let lastHud = '';
function hud() {
  const s = Math.round(G.shown / 10) * 10, tm = Math.max(0, Math.ceil(G.time)), duel = G.mode === 'duel', k = [s, tm, G.done, G.charge >= CHG, G.mode, G.duel && G.duel.round, race.rank, race.of].join(); if (k === lastHud) return; lastHud = k;
  $('cnt').textContent = s.toLocaleString('en-US'); $('left').textContent = `${Math.floor(tm / 60)}:${String(tm % 60).padStart(2, '0')}`; $('l2').textContent = duel ? `${G.duel.round === 1 ? '紅' : '藍'}隊借到的箭` : '借到的箭'; $('l3').textContent = duel ? '回合' : G.mode === 'race' ? '名次' : '滿載';
  $('boats').textContent = duel ? G.duel.round + '／2' : G.mode === 'race' ? (race.rank ? `第 ${race.rank} 名` : '－') : G.done < FLEET ? G.done + '／' + FLEET : G.done + ' 條';
  const goal = duel ? (G.duel.round === 2 ? Math.max(1, G.res[0] * PER) : 6e4) : 1e5; $('bar').style.transform = `scaleX(${clamp(G.shown / goal)})`; $('drum').classList.toggle('hint', G.charge >= CHG); $('left').parentElement.classList.toggle('low', tm <= (duel ? 10 : 20) && G.st === 'play');
}
function hudPulse(id) { const e = $(id).parentElement; e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); }
let sayT = 0; function say(who, text, d = 3) { const e = $('say'); e.innerHTML = `<i>${who}</i><span>${text}</span>`; e.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(hideSay, d * 1000); }
function hideSay() { clearTimeout(sayT); $('say').classList.remove('on'); }
function pop(text) { G.popAt = G.now; $('cheer').classList.remove('on'); const e = $('pop'); e.textContent = text; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
const RANK = [[1e5, '神機妙算', '計謀高明，能準確預料。十萬枝箭都借到了！'], [7e4, '胸有成竹', '早就有把握了，再多借一點就滿十萬枝！'], [4e4, '從容不迫', '不慌不忙。多擂幾次鼓，箭會來得更快！'], [0, '摸不著頭腦', '還弄不清楚怎麼回事？記得一邊滿了要掉頭喔！']];
function review() { const w = [...new Set(G.wrong)]; return w.length ? `<div class="rev"><h2>再看一次</h2>${w.map(i => `<p>${QS[i][0].replace('（　）', `（<b>${QS[i][1][0]}</b>）`)}<br><b>${QS[i][1][0]}</b></p>`).join('')}</div>` : ''; }
function duelEnd() {
  const [a, b] = G.res.map(v => v * PER), t = a === b ? '平手！' : (a > b ? '紅隊' : '藍隊') + '贏了！', n = v => v.toLocaleString('en-US');
  $('end').innerHTML = `<div class="scroll"><p class="lab">雙人對戰</p><p class="rank${b > a ? ' bl' : ''}">${t}</p><p class="why">當諸葛亮的時候，誰借到比較多箭，誰就贏。</p><dl><div><dt class="red">紅隊</dt><dd>${n(a)} 枝${a > b ? '　<em>勝</em>' : ''}</dd></div><div><dt class="blu">藍隊</dt><dd>${n(b)} 枝${b > a ? '　<em>勝</em>' : ''}</dd></div></dl>${review()}<div class="two"><button class="go" id="again">再比一次</button><button class="lite" id="home">回選單</button></div></div>`;
  $('end').hidden = false; document.body.classList.add('ended'); $('again').onclick = () => { $('end').hidden = true; document.body.classList.remove('ended'); openDuel(); }; $('home').onclick = menu; hideSay();
}
// ———— 雙人對戰: a card for each player, facing each player ————
function openDuel() { initAudio(); G.mode = 'duel'; G.duel = { round: 1 }; G.res = []; G.wrong = []; reset(); G.st = 'card'; $('title').hidden = true; duelCard(1); }
function duelCard(round) {
  const key = matchMedia('(hover:hover) and (pointer:fine)').matches, z = round === 1 ? '紅' : '藍', c = round === 1 ? '藍' : '紅', e = $('duel'), ok = {}, was = [...G.wrong]; G.duel = { round };
  const half = (who, team, name, txt, keys) => `<section class="half ${who}"><div class="scroll">${round === 2 ? `<p class="swap">交換位子！${who === 'z' ? `要贏過紅隊的 ${(G.res[0] * PER).toLocaleString('en-US')} 枝` : ''}</p>` : ''}<p class="rank ${team === '紅' ? '' : 'bl'}">${team}隊：${name}</p><p class="why">${txt}</p>${key ? `<p class="tip">${keys}</p>` : ''}<button class="go" data-r="${who}">準備好了</button></div></section>`;
  e.innerHTML = half('c', c, '曹操', '按住你這邊的營寨，左右移動來瞄準，<b>放手就射箭</b>。射到草船接不到的地方，別讓他借到箭！', '鍵盤：A、D 瞄準，W 射箭') + half('z', z, '諸葛亮', '<b>拖著船</b>去接箭。一邊插滿了按「掉頭」，鼓亮了就「擂鼓」，兩個人一起搶答！', '鍵盤：← → 開船，↑ 掉頭，空白鍵擂鼓'); e.hidden = false;
  e.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { ok[b.dataset.r] = 1; b.disabled = true; b.textContent = '等對方……'; sfx.tap(); if (ok.c && ok.z) { e.hidden = true; count(() => { start('duel'); G.wrong = was; }); } });
}
function count(then) { initAudio(); $('title').hidden = true; $('end').hidden = true; document.body.classList.remove('ended'); if (G.st !== 'card') { reset(); G.st = 'card'; } ['三', '二', '一'].forEach((c, i) => setTimeout(() => { pop(c); sfx.drum(.8); }, i * 750)); setTimeout(then, 2250); }
function menu() { leaveAll(); $('title').hidden = false; }
function leaveAll() { G.st = 'title'; G.mode = 'solo'; G.duel = null; G.ask = null; reset(); music(false); hideSay(); for (const k of ['end', 'duel', 'ans', 'race']) $(k).hidden = true; document.body.classList.remove('ended', 'playing', 'asking', 'duel'); resize(); }
function showEnd() {
  const tot = G.got * PER, r = RANK.find(x => tot >= x[0]), w = [...new Set(G.wrong)];
  $('end').innerHTML = `<div class="scroll"><p class="lab">借到的箭</p><p class="num"><b id="fin">0</b> 枝</p><p class="rank">${r[1]}</p><p class="why">${r[2]}</p>
    <dl><div><dt>滿載的船</dt><dd>${G.done} 條</dd></div><div><dt>擂鼓答對</dt><dd>${G.ok}／${G.n} 題</dd></div><div><dt>最佳紀錄</dt><dd>${G.best.toLocaleString('en-US')} 枝${G.rec ? '　<em>新紀錄</em>' : ''}</dd></div></dl>
    ${w.length ? review() : G.n ? '<p class="all">題目全部答對！</p>' : ''}${net.on && !net.teacher && !myName() ? '<button class="lite" id="sign">留下名字給老師看</button>' : ''}
    <div class="two"><button class="go" id="again">再借一次</button><button class="lite" id="home">回選單</button></div></div>`; $('end').hidden = false; document.body.classList.add('ended');
  $('again').onclick = () => start('solo'); $('home').onclick = menu; if ($('sign')) $('sign').onclick = () => askName('留下名字', () => { saveDay(); $('sign').remove(); }); soloDone(G);
  const t0 = performance.now(); (function f() { const u = clamp((performance.now() - t0) / 1100), e = $('fin'); if (!e) return; e.textContent = Math.round(tot * eo(u)).toLocaleString('en-US'); if (u < 1) requestAnimationFrame(f); })(); hideSay();
}
function start(mode = 'solo') {
  initAudio(); G.mode = mode; DUR = TEST && QP.get('dur') ? +QP.get('dur') : NIGHT[mode]; CHG = mode === 'duel' ? 52 : 78; $('end').hidden = true; document.body.classList.remove('ended'); document.body.classList.toggle('duel', mode === 'duel'); G.boat.x = G.boat.tx = null; resize(); reset(); G.st = 'play'; $('title').hidden = true; document.body.classList.add('playing');
  sfx.gong(.8); for (let i = 0; i < 3; i++) sfx.drum(.7, .3 + i * .2); lastHud = ''; hud(); if (mode === 'duel') pop('開船！');
}

// ———— input ————
const keys = {}, hold = new Map();
const wx = e => (e.clientX * K - C[4]) / C[0], aimAt = e => port ? clamp(wx(e), X0 - 40, X1 + 40) : lerp(X0 - 40, X1 + 40, clamp((e.clientX - VW * .05) / (VW * .3)));
const inCamp = e => port ? e.clientY < VH * .46 : e.clientX < ((L.fence[0] + L.fence[1]) * C[0] + C[4]) / K;
cv.addEventListener('pointerdown', e => {
  if (G.st !== 'play' || G.ask) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) { }
  if (G.mode === 'duel' && inCamp(e)) { for (const h of hold.values()) if (h.c) return; hold.set(e.pointerId, { c: 1 }); G.duel.aim = aimAt(e); return; }
  for (const h of hold.values()) if (!h.c) return; const x = wx(e), off = Math.abs(x - G.boat.x) < 420 * BS ? G.boat.x - x : 0; hold.set(e.pointerId, { off }); G.boat.tx = x + off;
});
cv.addEventListener('pointermove', e => { const h = hold.get(e.pointerId); if (!h) return; if (h.c) { if (G.duel) G.duel.aim = aimAt(e); } else G.boat.tx = wx(e) + h.off; });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { const h = hold.get(e.pointerId); if (!h) return; hold.delete(e.pointerId); if (h.c && G.duel) { const x = G.duel.aim; G.duel.aim = null; if (n === 'pointerup' && x != null) fire(x); } });
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (G.mode === 'duel' && G.st === 'play' && !G.ask) { const k = e.key.toLowerCase(); if (k === 'a') keys.a = 1; if (k === 'd') keys.d = 1; if (k === 'w' && !e.repeat) { fire(G.duel.aim ?? (X0 + X1) / 2); } }
  if (e.key === 'ArrowLeft') keys.l = 1; else if (e.key === 'ArrowRight') keys.r = 1; else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { turn(); e.preventDefault(); } else if (e.key === ' ' && G.st === 'play' && !G.ask) { drum(); e.preventDefault(); } else if (G.ask && '1234'.includes(e.key)) answer(+e.key - 1); });
addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (k === 'a') keys.a = 0; if (k === 'd') keys.d = 0; });
addEventListener('keyup', e => { if (e.key === 'ArrowLeft') keys.l = 0; if (e.key === 'ArrowRight') keys.r = 0; });
$('drum').addEventListener('pointerdown', e => { e.preventDefault(); drum(); }); $('turn').addEventListener('pointerdown', e => { e.preventDefault(); turn(); });
$('drum').addEventListener('click', e => { if (e.detail === 0) drum(); }); $('turn').addEventListener('click', e => { if (e.detail === 0) turn(); });
$('go').onclick = () => start('solo'); $('m-duel').onclick = openDuel; $('m-race').onclick = () => { initAudio(); $('title').hidden = true; G.st = 'card'; openRace(); }; $('mute').onclick = () => { initAudio(); setMute(!isMuted()); $('mute').classList.toggle('off', isMuted()); $('mute').setAttribute('aria-label', isMuted() ? '開聲音' : '關聲音'); };
document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('contextmenu', e => e.preventDefault());

// ———— boot ————
let last = 0, slow = 0, frames = 0;
function loop(n) { requestAnimationFrame(loop); if (document.hidden) { last = n; return; } const dt = Math.min(.05, (n - last) / 1000 || .016); 
  if (last && !TEST) { frames++; if (n - last > 27) slow++; if (frames === 90) { if (slow > 38 && RES > .4) { RES *= .7; resize(); } frames = slow = 0; } } last = n; update(dt); render(); }
(async () => {
  try { await Promise.all([document.fonts.load('700 48px Kai', '草船借箭'), document.fonts.load('700 48px WenKai', '0123'), document.fonts.ready]); } catch (e) { }
  const can = !QP.has('flat') && (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } })(); GL = can ? makeGL(cv) : makeFlat(cv); CH = buildChars(); SC = buildScenery(); ST = buildStage(); SP.title = solidP(ST.title); bake(); resize(); addEventListener('resize', resize); G.time = DUR; hud();
  let boatURL = ''; initRace({ idle: () => G.st === 'title', rank: () => { lastHud = ''; }, fog: by => { if (G.st !== 'play') return; G.fogT = 5; say('霧', `${by} 放來一陣大霧！`.replace(/[&<>]/g, ''), 3.4); sfx.gong(.5); }, stop: () => { if (G.st === 'play') { G.over = 1; finish(); } }, abort: () => { if (G.st !== 'card') leaveAll(); $('title').hidden = true; G.st = 'card'; }, menu, review, count, go: () => start('race'), score: () => G, boat: () => boatURL ||= (() => { const [c, g] = canvas(200, 106); g.imageSmoothingQuality = 'high'; g.drawImage(SP.mini.c, 0, 0, 200, 106); return c.toDataURL(); })() });
  document.body.classList.add('ready'); if ($('bestv')) { if (G.best) $('bestv').textContent = `最佳紀錄 ${G.best.toLocaleString('en-US')} 枝`; }
  window.GAME = { G, QS, update, render, start, drum, turn, answer, resize, CAP, fire, race, net, get CHARGE() { return CHG; }, get X() { return [X0, X1]; } }; if (!TEST) requestAnimationFrame(loop); else { render(); } window.READY = true;
})().catch(e => { console.error(e); $('load').innerHTML = '這台裝置打不開這個遊戲。<br>請把系統或瀏覽器更新後再試一次。'; });
