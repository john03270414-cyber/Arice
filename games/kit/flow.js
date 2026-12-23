// ———— 遊戲流程：選單、自己玩、雙人對戰、全班比賽、結算 ————

const G = { st: 'title', mode: 'solo', t: 0, ok: 0, n: 0, wrong: [], ans: {}, asked: [], res: [], best: store.get('best', 0), rec: false };
let VW = 0, VH = 0, DPR = 1, RES = 1, PORT = false, VP = [];
function resize() {
  VW = innerWidth; VH = innerHeight; PORT = VH > VW; DPR = Math.min(2, devicePixelRatio || 1) * RES;
  cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR); cv.style.width = VW + 'px'; cv.style.height = VH + 'px';
  document.body.classList.toggle('port', PORT);
  VP = G.mode !== 'duel' ? [{ x: 0, y: 0, w: VW, h: VH, rot: 0 }] : PORT ? [{ x: 0, y: VH / 2, w: VW, h: VH / 2, rot: 0 }, { x: 0, y: 0, w: VW, h: VH / 2, rot: 180 }] : [{ x: 0, y: 0, w: VW / 2, h: VH, rot: 0 }, { x: VW / 2, y: 0, w: VW / 2, h: VH, rot: 0 }];
  SCENE.layout(VW, VH, VP);
  if (Q.cur) fitQ();
}
// 把畫筆移到某一位玩家的畫面（雙人對戰時遠的那位轉 180 度）
function viewTo(g, v) { g.setTransform(DPR, 0, 0, DPR, 0, 0); if (v.rot) { g.translate(v.x + v.w, v.y + v.h); g.rotate(Math.PI); } else g.translate(v.x, v.y); }
function localPt(e) { for (let p = 0; p < VP.length; p++) { const v = VP[p]; if (e.clientX >= v.x && e.clientX < v.x + v.w && e.clientY >= v.y && e.clientY < v.y + v.h) return v.rot ? [p, v.x + v.w - e.clientX, v.y + v.h - e.clientY] : [p, e.clientX - v.x, e.clientY - v.y]; } return [0, e.clientX, e.clientY]; }
// ———— 題目 ————
function askFor(players, cb) {
  const duel = G.mode === 'duel', names = CFG.duel ? CFG.duel.teams : [];
  const panels = players.map(p => ({ who: p, rect: [VP[p].x, VP[p].y, VP[p].w, VP[p].h], rot: VP[p].rot, label: duel ? names[p] : '', tone: duel ? ['red', 'blu'][p] : '' }));
  const i = nextQ(); music(false); hideSay();
  askQ(i, panels, {
    limit: duel ? 20 : G.mode === 'race' ? 30 : 0,
    onSettle: win => { const ok = win >= 0; if (duel) { if (!ok) G.wrong.push(i); return; } const rec = store.get('q', {}); rec[i] = ok ? 1 : 0; store.set('q', rec); G.n++; if (ok) G.ok++; else G.wrong.push(i); G.ans[i] = ok ? 1 : 0; if (G.mode === 'race') raceAnswered(i, ok); },
    onClose: win => { if (G.st === 'play') music(true); cb(win, i); }
  });
}
// ———— 字幕、大字 ————
let sayT = 0;
function say(who, text, d = 3) { const e = $('say'); e.innerHTML = `<i>${who}</i><span>${text}</span>`; e.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(hideSay, d * 1000); }
function hideSay() { clearTimeout(sayT); $('say').classList.remove('on'); }
function pop(text, p = -1) { const e = $('pop'); e.textContent = text; e.style.cssText = ''; if (p >= 0 && VP[p]) { const v = VP[p]; e.style.left = v.x + 'px'; e.style.width = v.w + 'px'; e.style.right = 'auto'; e.style.top = (v.y + v.h * .3) + 'px'; if (v.rot) e.style.setProperty('--rot', '180deg'); } e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
// ———— HUD（自己玩、全班比賽） ————
let lastHud = '';
function hud() {
  if (G.mode === 'duel') return; const h = SCENE.hud(); const key = JSON.stringify(h); if (key === lastHud) return; lastHud = key;
  $('h1l').textContent = h.a[0]; $('h1v').textContent = h.a[1]; $('h1').classList.toggle('low', !!h.a[2]);
  $('h2l').textContent = h.b[0]; $('h2v').textContent = h.b[1]; $('h2b').style.transform = `scaleX(${clamp(h.b[2] || 0)})`;
  $('h3l').textContent = h.c[0]; $('h3v').textContent = h.c[1]; $('h3').classList.toggle('low', !!h.c[2]);
}
function hudPulse(n) { const e = $('h' + n); e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); }
// ———— 流程 ————
function count(then) { initAudio(); $('title').hidden = true; $('end').hidden = true; document.body.classList.remove('ended'); if (G.st !== 'card') { G.st = 'card'; } ['三', '二', '一'].forEach((c, i) => setTimeout(() => { pop(c); SFX.drum(.8); }, i * 750)); setTimeout(then, 2250); }
function start(mode = 'solo') {
  initAudio(); G.mode = mode; $('end').hidden = true; $('duel').hidden = true; document.body.classList.remove('ended'); document.body.classList.toggle('duel', mode === 'duel');
  Object.assign(G, { ok: 0, n: 0, wrong: mode === 'duel' ? G.wrong : [], ans: {}, t: 0 }); resize(); SCENE.reset(mode); G.st = 'play'; $('title').hidden = true; document.body.classList.add('playing'); lastHud = ''; hud(); music(true);
}
// scene 的時間到了、演完結尾之後呼叫
function finished() {
  hideSay(); music(false); document.body.classList.remove('playing', 'asking'); if (Q.cur) { Q.cur = null; $('ask').hidden = true; }
  if (G.mode === 'duel') { G.st = 'end'; return duelEnd(); }
  if (G.mode === 'race') { G.st = 'end'; raceFinished(); return; }
  const r = SCENE.result(); G.rec = r.sc > G.best; if (G.rec) { G.best = r.sc; store.set('best', r.sc); } G.st = 'end'; showEnd(r);
}
function review() { const w = [...new Set(G.wrong)]; return w.length ? `<div class="rev"><h2>再看一次</h2>${w.map(i => `<p>${esc(QS[i][0]).replace('（　）', `（<b>${esc(QS[i][1][0])}</b>）`)}<br><b>${esc(QS[i][1][0])}</b></p>`).join('')}</div>` : ''; }
function showEnd(r) {
  const rk = CFG.rank.find(x => r.sc >= x[0]), w = [...new Set(G.wrong)];
  $('end').innerHTML = `<div class="scroll"><p class="lab">${r.lab}</p><p class="num"><b id="fin">0</b> ${CFG.unit}</p><p class="rank">${rk[1]}</p><p class="why">${rk[2]}</p>
    <dl>${r.rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}<div><dt>答對</dt><dd>${G.ok}／${G.n} 題</dd></div><div><dt>最佳紀錄</dt><dd>${fmt(G.best * (CFG.per || 1))} ${CFG.unit}${G.rec ? '　<em>新紀錄</em>' : ''}</dd></div></dl>
    ${w.length ? review() : G.n ? '<p class="all">題目全部答對！</p>' : ''}${net.on && !net.teacher && !myName() ? '<button class="lite" id="sign">留下名字給老師看</button>' : ''}
    <div class="two"><button class="go" id="again">${CFG.again}</button><button class="lite" id="home">回選單</button></div></div>`;
  $('end').hidden = false; document.body.classList.add('ended');
  $('again').onclick = () => start('solo'); $('home').onclick = menu; if ($('sign')) $('sign').onclick = () => askName('留下名字', () => { saveDay(); $('sign').remove(); });
  soloDone({ sc: r.sc, ok: G.ok, n: G.n, ans: G.ans });
  const t0 = performance.now(), tot = r.sc * (CFG.per || 1); (function f() { const u = clamp((performance.now() - t0) / 1100), e = $('fin'); if (!e) return; e.textContent = fmt(tot * eo(u)); if (u < 1) requestAnimationFrame(f); })();
}
function duelEnd() {
  const [a, b] = SCENE.duelRes(), D = CFG.duel, t = a === b ? '平手！' : (a > b ? D.teams[0] : D.teams[1]).replace(/：.*/, '') + '贏了！';
  $('end').innerHTML = `<div class="scroll"><p class="lab">雙人對戰</p><p class="rank${b > a ? ' bl' : ''}">${t}</p><p class="why">${D.rule}</p><dl><div><dt class="red">${D.teams[0]}</dt><dd>${fmt(a * (CFG.per || 1))} ${CFG.unit}${a > b ? '　<em>勝</em>' : ''}</dd></div><div><dt class="blu">${D.teams[1]}</dt><dd>${fmt(b * (CFG.per || 1))} ${CFG.unit}${b > a ? '　<em>勝</em>' : ''}</dd></div></dl>${review()}<div class="two"><button class="go" id="again">再比一次</button><button class="lite" id="home">回選單</button></div></div>`;
  $('end').hidden = false; document.body.classList.add('ended'); $('again').onclick = () => { $('end').hidden = true; document.body.classList.remove('ended'); openDuel(); }; $('home').onclick = menu;
}
function openDuel() {
  initAudio(); G.mode = 'duel'; G.wrong = []; G.asked = []; resize(); SCENE.reset('duel'); G.st = 'card'; $('title').hidden = true; document.body.classList.add('duel');
  const D = CFG.duel, e = $('duel'), ok = {}, key = matchMedia('(hover:hover) and (pointer:fine)').matches;
  e.innerHTML = VP.map((v, p) => `<section class="half" style="left:${v.x}px;top:${v.y}px;width:${v.w}px;height:${v.h}px;${v.rot ? 'transform:rotate(180deg)' : ''}"><div class="scroll"><p class="rank ${p ? 'bl' : ''}">${D.teams[p]}</p><p class="why">${D.how[p]}</p>${key && D.keys ? `<p class="tip">${D.keys[p]}</p>` : ''}<button class="go" data-r="${p}">準備好了</button></div></section>`).join('');
  e.hidden = false;
  e.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { ok[b.dataset.r] = 1; b.disabled = true; b.textContent = '等對方……'; SFX.tap(); if (ok[0] && ok[1]) { e.hidden = true; count(() => start('duel')); } });
}
function menu() { leaveAll(); $('title').hidden = false; }
function leaveAll() { G.st = 'title'; G.mode = 'solo'; if (Q.cur) { Q.cur = null; $('ask').hidden = true; $('ask').innerHTML = ''; } music(false); hideSay(); for (const k of ['end', 'duel', 'race', 'host']) $(k).hidden = true; document.body.classList.remove('ended', 'playing', 'asking', 'duel'); resize(); SCENE.reset('title'); }
// ———— 輸入 ————
cv.addEventListener('pointerdown', e => { if (G.st !== 'play' || Q.cur) return; e.preventDefault(); const [p, x, y] = localPt(e); SCENE.tap(p, x, y, e); });
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || G.st !== 'play' || Q.cur) return; if (SCENE.key(e)) e.preventDefault(); });
$('go').onclick = () => { initAudio(); start('solo'); }; $('m-duel').onclick = openDuel;
$('m-race').onclick = () => { initAudio(); $('title').hidden = true; G.st = 'card'; openRace(); };
const muteBtn = $('mute'), showMute = () => { muteBtn.classList.toggle('off', muted); muteBtn.setAttribute('aria-label', muted ? '開聲音' : '關聲音'); }; showMute();
muteBtn.onclick = () => { initAudio(); setMute(!muted); showMute(); };
document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('dblclick', e => e.preventDefault());
// ———— 開機 ————
let lastF = 0, slowF = 0, nF = 0;
function loop(n) {
  requestAnimationFrame(loop); if (document.hidden) { lastF = n; return; } const dt = Math.min(.05, (n - lastF) / 1000 || .016);
  if (lastF && !TEST) { nF++; if (n - lastF > 27) slowF++; if (nF === 90) { if (slowF > 38 && RES > .45) { RES *= .75; resize(); } nF = slowF = 0; } }
  lastF = n; step(dt); draw();
}
function step(dt) { G.t += dt; tickQ(); musicTick(); if (G.st === 'play' && !Q.cur) SCENE.update(dt); else SCENE.idle(dt); if (G.st === 'play') hud(); }
function draw() { cx.setTransform(1, 0, 0, 1, 0, 0); SCENE.render(cx); }
(async () => {
  try { await Promise.all([document.fonts.load('400 48px Kai', CFG.title), document.fonts.ready]); } catch (e) { }
  await SCENE.boot(); resize(); addEventListener('resize', resize); SCENE.reset('title');
  initRace({ idle: () => G.st === 'title', hold: () => { G.st = 'card'; }, rank: () => { lastHud = ''; }, hit: by => { if (G.st === 'play') SCENE.hit(by); }, stop: () => { if (G.st === 'play') SCENE.stop(); }, abort: () => { if (G.st !== 'card') leaveAll(); $('title').hidden = true; G.st = 'card'; }, menu, review, count, go: () => start('race'), score: () => ({ sc: SCENE.score(), ok: G.ok, n: G.n }), icon: () => SCENE.icon() });
  document.body.classList.add('ready'); if (G.best) $('bestv').textContent = `最佳紀錄 ${fmt(G.best * (CFG.per || 1))} ${CFG.unit}`;
  window.GAME = { G, Q, QS, SCENE, start, openDuel, askFor, pickQ, closeQ, step, draw, race, net, menu, get VP() { return VP; } };
  if (!TEST || QP.has('live')) requestAnimationFrame(loop); else draw(); window.READY = true;
})().catch(e => { console.error(e); $('load').innerHTML = '這台裝置打不開這個遊戲。<br>請把系統或瀏覽器更新後再試一次。'; });
