// ———— 狀態 ————
const S = { L: [], V: [], Tt: 0 };
const LOOKS = ['farmer', 'granny', 'kid', 'lady', 'boy'];
function lane(seed) { return { q: [], seat: null, trust: .35, cured: 0, teeth: 0, fever: 0, angry: 0, wrong: 0, spawnT: .3, rng: mulberry(seed), pull: null, act: null, actT: 0, msg: '', msgT: 0, parts: [], rain: 0, jar: 0, streak: [], tips: {} }; }
let TIME = 150, BELL = 9, OUT = null, FIRST = true;
const trustWord = t => t < .3 ? '半信半疑' : t < .55 ? '慢慢相信' : t < .8 ? '很相信你' : '刮目相看';
const SCENE = {
  async boot() { },
  layout(w, h, vps) {
    S.V = vps.map(v => { const port = v.h > v.w * 1.1, s = port ? Math.min(v.h / 1150, v.w / 640) : Math.min(v.h / 820, v.w / 1100), gy = v.h * (port ? .66 : .73); const mx = v.w * (port ? .2 : .2); return { ...v, s, gy, port, mx, px: mx + 150 * s, qx: mx + 270 * s, qd: 105 * s, by: Math.min(v.h - 90 * s, gy + 118 * s) }; });
    const q = clamp(DPR, 1, 2); S.bg = S.V.map(v => bakeBG(v.w, v.h, v.s, v.gy, q));
    if (!S.title || S.tq !== q) { S.tq = q; S.title = cartoonTitle(q, '馬偕在淡水', '臺灣歷史故事', ['#ffb03a', '#ffb03a', '#7fd0ff', '#ffb03a', '#7fd0ff'], ['#e8452f', '#e8452f', '#2f7fd0', '#e8452f', '#2f7fd0']); }
  },
  reset(mode) {
    TIME = DAY[mode] || 150; if (TEST && QP.get('dur')) TIME = +QP.get('dur'); S.Tt = 0; S.L = [lane(5), lane(5)]; BELL = mode === 'duel' ? 9 : 11; OUT = null; S.pend = null;
    if (mode === 'title') { const l = S.L[0]; l.seat = mk(l, 'farmer', 'tooth'); l.seat.st = 'sit'; l.seat.x = 0; l.seat.sx = 0; l.q.push(Object.assign(mk(l, 'granny', 'fever'), { st: 'wait', x: 0 })); }
  },
  idle(dt) { S.Tt += dt * (G.st === 'title' ? 1 : .5); if (OUT) outro(dt); },
  update(dt) {
    if (OUT) return outro(dt);
    S.Tt += dt; TIME -= dt; const n = G.mode === 'duel' ? 2 : 1;
    if (S.pend) { S.pend.t -= dt; if (S.pend.t <= 0) { S.pend = null; school(); return; } }
    BELL -= dt; if (BELL <= 0 && !S.pend) { BELL = SPAN + (hash(S.Tt) - .5) * 2; S.pend = { t: 1.3 }; SFX.drum(.4); sfx.bell(); }
    for (let p = 0; p < n; p++) runLane(S.L[p], p, dt);
    if (TIME <= 0) { TIME = 0; beginOutro(); }
  },
  render(g) {
    if (!S.V.length) return; const n = G.mode === 'duel' && G.st !== 'title' ? 2 : 1;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#d6f1ff'; g.fillRect(0, 0, cv.width, cv.height);
    for (let p = 0; p < Math.min(n, S.V.length); p++) { const v = S.V[p]; g.save(); viewTo(g, v); g.beginPath(); g.rect(0, 0, v.w, v.h); g.clip(); drawView(g, p, v); g.restore(); }
    if (n === 2) { g.setTransform(DPR, 0, 0, DPR, 0, 0); g.fillStyle = '#1f3a5f'; const v = S.V[1]; if (PORT) g.fillRect(0, v.y + v.h - 2, VW, 4); else g.fillRect(v.x - 2, 0, 4, VH); }
  },
  tap(p, x, y) { const v = S.V[p], l = S.L[p], b = btnAt(v, x, y); if (b) return tool(l, p, b); if (l.pull) tool(l, p, 'pliers'); },
  key(e) { if (e.repeat) return false; const k = e.key.toLowerCase(), duel = G.mode === 'duel';
    if (k === 'a' || k === ' ') { tool(S.L[0], 0, 'pliers'); return true; } if (k === 's') { tool(S.L[0], 0, 'powder'); return true; }
    if (duel && k === 'k') { tool(S.L[1], 1, 'pliers'); return true; } if (duel && k === 'l') { tool(S.L[1], 1, 'powder'); return true; } return false; },
  hud() { const l = S.L[0], m = Math.ceil(TIME); return { a: ['看診時間', `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`, TIME < 15], b: ['治好', l.cured + ' 人', l.cured / 40], c: ['大家對你', trustWord(l.trust), l.trust < .2] }; },
  score() { return S.L[0].cured; },
  result() { const l = S.L[0]; return { sc: l.cured, lab: '今天治好的病人', rows: [['拔了牙齒', `${l.teeth} 顆`], ['送出金雞納霜', `${l.fever} 包`], ['等太久走掉', `${l.angry} 人`]] }; },
  duelRes() { return [S.L[0].cured, S.L[1].cured]; },
  hit(by) { const l = S.L[0]; l.rain = 4.5; say('雨', `${esc(by)} 那裡飄來一陣大雨！病人來得慢了。`, 3.2); sfx.rain(); },
  stop() { beginOutro(true); },
  icon() { if (S.icon) return S.icon; const [c, g] = canvas(120, 120); g.translate(60, 116); g.scale(.46, .46); person(g, { kind: 'mackay', mood: 'happy', t: 0, item: 'pliers', arm: [null, -.6] }); return S.icon = c.toDataURL(); },
  iconBig() { const [c, g] = canvas(360, 360); const bg = g.createLinearGradient(0, 0, 0, 360); bg.addColorStop(0, '#6cc4ff'); bg.addColorStop(1, '#d6f1ff'); g.fillStyle = bg; g.fillRect(0, 0, 360, 360); g.translate(180, 420); g.scale(1.5, 1.5); person(g, { kind: 'mackay', mood: 'happy', t: 0 }); return c.toDataURL('image/png'); }
};
function mk(l, kind, ill) { const R = l.rng; kind = kind || LOOKS[Math.floor(R() * LOOKS.length)]; if (!ill) { const last = l.streak.slice(-2); ill = last.length === 2 && last[0] === last[1] ? (last[0] === 'tooth' ? 'fever' : 'tooth') : R() < .5 ? 'tooth' : 'fever'; } l.streak.push(ill); return { kind, ill, x: 1, st: 'walk', pat: 1, t: 0, seed: R() * 9, hot: R() < .5 }; }
// ———— 一位醫生的看診區 ————
function runLane(l, p, dt) {
  l.rain = Math.max(0, l.rain - dt); l.msgT = Math.max(0, l.msgT - dt);
  // 病人來排隊
  l.spawnT -= dt; if (l.spawnT <= 0 && !l.rain) { l.spawnT = lerp(3.6, 1.5, l.trust) * (.85 + l.rng() * .3); if (l.q.length < 5) { const c = mk(l); c.x = 6; l.q.push(c); } }
  // 排隊的人往前走
  l.q.forEach((c, i) => { c.t += dt; const tx = i; if (c.x > tx + .01) { c.x = Math.max(tx, c.x - dt * 2.6); c.st = 'walk'; } else { c.x = tx; c.st = 'wait'; c.pat -= dt * .042 * (l.rain ? .5 : 1); } });
  // 坐上看診椅
  if (!l.seat && l.q.length && l.q[0].st === 'wait') { const c = l.q.shift(); c.st = 'sit'; c.x = 0; c.sx = 1; l.seat = c; if (!l.tips[c.ill] && G.mode !== 'duel' && FIRST) { l.tips[c.ill] = 1; say('馬', c.ill === 'tooth' ? '這位牙痛，按「拔牙」！' : '忽冷忽熱，是瘧疾！按「金雞納霜」。', 3); } }
  const c = l.seat;
  if (c) { c.t += dt; if (c.sx > 0) { c.sx = Math.max(0, c.sx - dt * 2.8); }
    if (c.st === 'sit' && c.sx === 0 && !l.act) c.pat -= dt * .035 * (l.rain ? .5 : 1);
    if (c.st === 'cured') { c.ct -= dt; if (c.ct <= 0) { c.st = 'leave'; } }
    if (c.st === 'leave' || c.st === 'angry') { c.lx = (c.lx || 0) + dt * 3; if (c.lx > 7) l.seat = null; }
    if (c.st === 'sit' && c.pat <= 0) { leaveAngry(l, c); l.pull = null; } }
  l.q.forEach(w => { if (w.st === 'wait' && w.pat <= 0) { w.st = 'gone'; l.angry++; l.trust = Math.max(0, l.trust - .07); flash(l, '等太久，走掉了……'); sfx.grumble(); } });
  l.q = l.q.filter(w => w.st !== 'gone');
  // 拔牙的指針
  if (l.pull) { const P = l.pull; P.u += P.dir * P.spd * dt; if (P.u > 1) { P.u = 2 - P.u; P.dir = -1; } if (P.u < 0) { P.u = -P.u; P.dir = 1; } }
  // 馬偕的動作
  if (l.act) { l.actT -= dt; if (l.actT <= 0) { const a = l.act; l.act = null; if (a === 'give' || a === 'yank') cure(l, l.seat); } }
  for (const q of l.parts) { q.t += dt; if (q.k !== 'jar') { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.g || 0) * dt; } }
  l.parts = l.parts.filter(q => q.t < q.life);
}
function flash(l, s) { l.msg = s; l.msgT = 1.6; }
function leaveAngry(l, c) { c.st = 'angry'; c.lx = 0; l.angry++; l.trust = Math.max(0, l.trust - .07); flash(l, '等太久，走掉了……'); sfx.grumble(); }
const ready = l => l.seat && l.seat.st === 'sit' && l.seat.sx === 0 && !l.act;
function tool(l, p, k) {
  if (G.st !== 'play' || OUT || S.pend) return;
  if (l.pull) { if (k === 'pliers') pullTap(l, p); return; }
  if (!ready(l)) { SFX.tap(); return; }
  const c = l.seat; sfx.pick();
  if (k === 'powder' && c.ill === 'fever') { l.act = 'give'; l.actT = .8; sfx.powder(); return; }
  if (k === 'pliers' && c.ill === 'tooth') { l.pull = { u: 0, dir: 1, spd: .95 + l.rng() * .25 + Math.min(.5, l.teeth * .02), tries: 0 }; sfx.grip(); return; }
  l.act = 'wrong'; l.actT = .7; l.wrong++; sfx.wrong(); flash(l, c.ill === 'tooth' ? '我是牙痛啦！' : '我一下冷一下熱啦！');
}
const ZONE = .34;
function pullTap(l, p) {
  const P = l.pull; if (!P || l.act) return; P.tries++;
  if (Math.abs(P.u - .5) < ZONE / 2) { l.pull = null; l.act = 'yank'; l.actT = .45; sfx.pop(); return; }
  sfx.miss(); flash(l, '拔不動！等指針到綠色再點'); P.spd = Math.max(.75, P.spd * .9);
}
function cure(l, c) {
  if (!c) return; c.st = 'cured'; c.ct = .9; l.cured++; l.trust = Math.min(1, l.trust + .045); sfx.happy();
  if (c.ill === 'tooth') { l.teeth++; l.parts.push({ k: 'tooth', x: 0, y: 0, vx: 0, vy: 0, t: 0, life: .9 }); sfx.clink(); } else l.fever++;
  for (let i = 0; i < 6; i++) l.parts.push({ k: 'spark', x: (Math.random() - .5) * 60, y: -150 - Math.random() * 40, vx: (Math.random() - .5) * 120, vy: -80 - Math.random() * 80, g: 200, t: 0, life: .8 });
  if (G.mode !== 'duel') hudPulse(2);
}
// ———— 學堂上課：答題 ————
function school() {
  const duel = G.mode === 'duel', who = duel ? [0, 1] : [0];
  if (FIRST && !duel) say('馬', '噹噹！牛津學堂上課了，答對題目大家會更相信你！', 2.6);
  askFor(who, win => {
    FIRST = false;
    who.forEach(k => { const l = S.L[k]; if (win !== k) return;
      l.trust = Math.min(1, l.trust + .15); l.q.forEach(w => w.pat = 1); if (l.seat) l.seat.pat = 1;
      let n = 0; for (const w of l.q.slice(0, 2)) { w.st = 'gone'; l.cured++; n++; if (w.ill === 'tooth') l.teeth++; else l.fever++; } l.q = l.q.filter(w => w.st !== 'gone');
      l.parts.push({ k: 'help', x: 0, y: 0, t: 0, life: 1.6, n }); flash(l, n ? `學生來幫忙，又治好 ${n} 位！` : '大家更相信你了！'); });
    if (!duel) { if (win === 0) pop('刮目相看！'); else say('馬', '沒關係，看一下正確答案，下次再加油！', 2.4); }
    else if (win >= 0) pop('搶答成功！', win);
  });
}
// ———— 一天結束 ————
function beginOutro(quick) {
  if (OUT) return; hideSay(); music(false); if (Q.cur) { Q.cur = null; $('ask').hidden = true; $('ask').innerHTML = ''; document.body.classList.remove('asking'); }
  S.L.forEach(l => { l.pull = null; l.act = null; }); OUT = { t: 0, quick: quick || G.mode !== 'solo' }; SFX.gong(.7);
  say('馬', OUT.quick ? '今天的看診結束了！' : '寧願燒盡，不願鏽壞！今天辛苦了，明天繼續！', OUT.quick ? 2 : 3);
}
function outro(dt) { OUT.t += dt; if (OUT.t > (OUT.quick ? 2.2 : 3.2) && !OUT.done) { OUT.done = 1; finished(); } }
cv.addEventListener('pointerdown', () => { if (OUT && !OUT.quick && OUT.t > 1 && !OUT.done) { OUT.done = 1; finished(); } });
if (TEST) window.KF = { get S() { return S; }, person, get TIME() { return TIME; }, ZONE, tool, pullTap };
