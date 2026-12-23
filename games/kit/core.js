// ———— 寒假國語遊戲共用核心：數學、存檔、畫布、聲音（全部合成，沒有音檔） ————
const cv = document.getElementById('cv'), cx = cv.getContext('2d');
const $ = id => document.getElementById(id), QP = new URLSearchParams(location.search), TEST = QP.has('test');
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, u) => a + (b - a) * u, seg = (t, a, b) => clamp((t - a) / (b - a)), ss = u => u * u * (3 - 2 * u);
const eo = u => 1 - Math.pow(1 - u, 3), eio = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, TAU = Math.PI * 2;
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const vnoise = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i) * (1 - u) + hash(i + 1) * u; };
const fbm = (x, o = 4) => { let s = 0, a = .5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * vnoise(x * f + i * 17.3); n += a; a *= .5; f *= 2.03; } return s / n; };
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CN = '〇一二三四五六七八九十';
const fmt = v => Math.round(v).toLocaleString('en-US');
const store = { get: (k, d) => { try { const v = localStorage.getItem(CFG.key + '-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(CFG.key + '-' + k, JSON.stringify(v)); } catch (e) { } } };
function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); const g = c.getContext('2d'); return [c, g]; }
if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r = 0) { r = Math.min(Array.isArray(r) ? r[0] : r, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
const FONT = 'Kai,KaiN,"BiauKaiTC","DFKai-SB",serif';

// ———— 聲音 ————
let AC = null, AOUT, NOISE, muted = !!store.get('mute', false), bgT = 0, bgOn = false, bgHeat = 0, bgStep = 0;
function initAudio() {
  if (AC) { if (AC.state !== 'running') AC.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; AC = new C(); AOUT = AC.createGain(); AOUT.gain.value = muted ? 0 : .8;
  const c = AC.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 5; AOUT.connect(c); c.connect(AC.destination);
  NOISE = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; AC.resume();
}
const setMute = m => { muted = m; store.set('mute', m); if (AC) AOUT.gain.setTargetAtTime(m ? 0 : .8, AC.currentTime, .03); };
const NOW = () => AC.currentTime, sfxLast = {};
const gate = (k, ms) => { const n = performance.now(); if (n - (sfxLast[k] || 0) < ms) return false; sfxLast[k] = n; return true; };
function env(v, t, a, d, p = AOUT) { const g = AC.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0004, t + a + d); g.connect(p); return g; }
function osc(f, t, d, v, type = 'sine', f1 = f, a = .004) { const o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1 !== f) o.frequency.exponentialRampToValueAtTime(f1, t + d * .6); o.connect(env(v, t, a, d)); o.start(t); o.stop(t + a + d + .05); }
function hiss(t, d, v, fc, q = 1, type = 'bandpass', f1 = fc, a = .003) { const s = AC.createBufferSource(); s.buffer = NOISE; const f = AC.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(fc, t); if (f1 !== fc) f.frequency.exponentialRampToValueAtTime(f1, t + d); s.connect(f); f.connect(env(v, t, a, d)); s.start(t, Math.random() * 1.4); s.stop(t + a + d + .05); }
function pluck(f, t, v, len = .75) { const o = AC.createOscillator(), o2 = AC.createOscillator(), l = AC.createBiquadFilter(); o.type = 'sawtooth'; o2.type = 'triangle'; o.frequency.value = f; o2.frequency.value = f * 2.002; l.type = 'lowpass'; l.Q.value = 2; l.frequency.setValueAtTime(f * 7, t); l.frequency.exponentialRampToValueAtTime(f * 1.4, t + .35); const g = env(v, t, .003, len); o.connect(l); o2.connect(l); l.connect(g); o.start(t); o2.start(t); o.stop(t + len + .1); o2.stop(t + len + .1); }
function flute(f, t, d, v) { const o = AC.createOscillator(), g = env(v, t, .06, d), vib = AC.createOscillator(), vg = AC.createGain(); o.type = 'sine'; o.frequency.value = f; vib.frequency.value = 5.2; vg.gain.value = f * .006; vib.connect(vg); vg.connect(o.frequency); o.connect(g); o.start(t); vib.start(t); o.stop(t + d + .2); vib.stop(t + d + .2); hiss(t, d * .6, v * .25, f * 2, 3, 'bandpass', f * 2, .05); }
const SFX = {
  tap() { if (!AC) return; const t = NOW(); osc(780, t, .05, .2, 'triangle', 420); hiss(t, .03, .12, 2600, 1.2); },
  card(i = 0) { if (!AC) return; const t = NOW() + i * .06; hiss(t, .1, .1, 1900 + i * 160, 1.6); osc(560 + i * 50, t + .07, .05, .1, 'triangle', 380); },
  good(v = 1) { if (!AC) return; const t = NOW(); (v < 1 ? [587.3, 784] : [392, 523.3, 587.3, 784]).forEach((f, i) => pluck(f, t + i * .075, .32 * v)); },
  bad() { if (!AC) return; const t = NOW(); pluck(220, t, .32); pluck(207.7, t + .16, .3); },
  gong(v = 1) { if (!AC) return; const t = NOW(); [1, 1.48, 2.09, 2.56, 3.4].forEach((k, i) => osc(148 * k, t, 2.6 - i * .35, .24 * v / (1 + i * .7), 'sine', 146 * k, .006)); hiss(t, .5, .1 * v, 2600, .6); },
  drum(v = 1, at = 0) { if (!AC) return; const t = NOW() + at; osc(128, t, .42, .9 * v, 'sine', 46); osc(210, t, .12, .25 * v, 'triangle', 90); hiss(t, .09, .3 * v, 900, .8); },
  wood(v = 1, at = 0) { if (!AC) return; const t = NOW() + at; osc(1100, t, .06, .25 * v, 'sine', 900); osc(1650, t, .04, .1 * v, 'sine', 1400); },
  chime(v = 1) { if (!AC) return; const t = NOW(); [1046.5, 1318.5, 1568, 2093].forEach((f, i) => osc(f, t + i * .05, .9, .09 * v, 'sine', f)); },
  fanfare() { if (!AC) return; const t = NOW(); [523.3, 659.3, 784, 1046.5].forEach((f, i) => pluck(f, t + i * .06, .26)); }
};
// 背景音樂：五聲音階的撥弦或笛子，scene 給旋律（-1 是休止）
let MUS = { notes: [146.8, 174.6, 196, 220, 261.6, 293.7, 349.2, 392], mel: [4, -1, 3, 2, -1, 4, 5, -1], step: .27, fast: .16, voice: 'pluck', beat: 8 };
function music(on, heat = 0) { bgOn = on; bgHeat = heat; if (on && AC && bgT < AC.currentTime) bgT = AC.currentTime + .05; }
function musicTick() {
  if (!AC || !bgOn || muted) return;
  while (bgT < AC.currentTime + .2) {
    const d = bgHeat ? MUS.fast : MUS.step, n = MUS.mel[bgStep % MUS.mel.length];
    if (n >= 0) { const f = MUS.notes[n] * (bgHeat && MUS.voice === 'pluck' ? 2 : 1); MUS.voice === 'flute' ? flute(f * 2, bgT, d * 1.6, bgHeat ? .07 : .055) : pluck(f, bgT, bgHeat ? .12 : .1); }
    if (bgStep % MUS.beat === 0 || (bgHeat && bgStep % 2 === 0)) osc(92, bgT, .3, bgHeat ? .34 : .16, 'sine', 44);
    if (MUS.extra) MUS.extra(bgStep, bgT, bgHeat);
    bgStep++; bgT += d;
  }
}
