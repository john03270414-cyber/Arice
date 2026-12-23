// ———— 題目卡：一張紙、四個選項；雙人對戰時兩張，遠的那張轉向對面 ————
// QS[i] = [題目, [正確答案, 錯的, 錯的, 錯的]]；選項每次打亂
const Q = { cur: null };
function nextQ() {
  const rec = store.get('q', {}), pool = QS.map((_, i) => i).filter(i => !(G.asked || []).includes(i));
  if (!pool.length) { G.asked = []; return nextQ(); }
  pool.sort((a, b) => ((rec[a] ?? -1) - (rec[b] ?? -1)) || Math.random() - .5); const i = pool[0]; (G.asked = G.asked || []).push(i); return i;
}
// panels: [{who:'a', rect:[x,y,w,h], rot:0|180, label:''}]
function askQ(i, panels, opt = {}) {
  const o = QS[i][1].map((t, k) => ({ t, ok: k === 0 })); for (let k = o.length - 1; k > 0; k--) { const j = Math.random() * (k + 1) | 0;[o[k], o[j]] = [o[j], o[k]]; }
  const A = Q.cur = { i, o, t0: performance.now(), done: 0, win: -1, limit: opt.limit || 0, panels: panels.map(p => ({ ...p, pick: -1 })), onSettle: opt.onSettle, onClose: opt.onClose, closing: 0 };
  const el = $('ask'); let h = '';
  A.panels.forEach((P, n) => {
    const [x, y, w, hh] = P.rect, narrow = w < 640, tall = hh > w * 1.15;
    h += `<div class="qp${narrow ? ' nar' : ''}${tall ? ' tall' : ''}" style="left:${x}px;top:${y}px;width:${w}px;height:${hh}px;${P.rot ? 'transform:rotate(180deg)' : ''}"><div class="qcard">${P.label ? `<p class="qwho ${P.tone || ''}">${P.label}</p>` : ''}<p class="qq">${esc(QS[i][0]).replace('（　）', '<span class="blank">（　　）</span>')}</p><div class="qo">${o.map((x, k) => `<button data-p="${n}" data-k="${k}"><i>${CN[k + 1]}</i><span>${esc(x.t)}</span></button>`).join('')}</div>${A.limit ? '<div class="qt"><b></b></div>' : ''}<p class="qnext"></p></div></div>`;
  });
  el.innerHTML = h; el.hidden = false; document.body.classList.add('asking');
  el.querySelectorAll('button').forEach(b => { b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); pickQ(+b.dataset.k, +b.dataset.p); }); b.onclick = e => { if (e.detail === 0) pickQ(+b.dataset.k, +b.dataset.p); }; });
  el.onpointerdown = e => { if (A.done && performance.now() - A.done > (A.win >= 0 ? 600 : 1100)) closeQ(); };
  for (let k = 0; k < 5; k++) setTimeout(() => SFX.card(k), 120 + k * 60);
  requestAnimationFrame(() => el.querySelectorAll('.qcard').forEach(c => c.classList.add('in')));
  fitQ();
}
// 字太多時縮小，讓四個選項都放得下
function fitQ() { const el = $('ask'); el.querySelectorAll('.qcard').forEach(c => { let s = 1; c.style.setProperty('--qs', 1); for (let k = 0; k < 8 && c.scrollHeight > c.parentElement.clientHeight - 8; k++) { s *= .9; c.style.setProperty('--qs', s.toFixed(3)); } }); }
function pickQ(k, p = 0) {
  const A = Q.cur; if (!A) return; if (A.done) { if (performance.now() - A.done > (A.win >= 0 ? 600 : 1100)) closeQ(); return; }
  if (performance.now() - A.t0 < 450 || !A.o[k]) return; const P = A.panels[p]; if (P.pick >= 0) return; P.pick = k; SFX.tap();
  const b = $('ask').querySelector(`[data-p="${p}"][data-k="${k}"]`); if (b) b.classList.add(A.o[k].ok ? 'ok' : 'no');
  if (A.o[k].ok) return settleQ(p); if (A.panels.every(q => q.pick >= 0)) return settleQ(-1); SFX.bad();
  const card = b && b.closest('.qcard'); if (card) { card.classList.add('wait'); card.querySelector('.qnext').textContent = '答錯了，等對方……'; }
}
function settleQ(win) {
  const A = Q.cur; if (!A || A.done) return; A.done = performance.now(); A.win = win; const ok = win >= 0; ok ? SFX.good() : SFX.bad();
  const el = $('ask'); el.classList.add('done'); el.querySelectorAll('.qcard').forEach((c, n) => {
    c.querySelectorAll('button').forEach(b => { if (A.o[+b.dataset.k].ok) b.classList.add('right'); });
    const P = A.panels[n], mine = n === win; c.classList.add(ok ? (A.panels.length > 1 ? (mine ? 'won' : 'lost') : 'won') : 'lost');
    c.querySelector('.qnext').textContent = ok ? (A.panels.length > 1 ? (mine ? '搶答成功！' : `${A.panels[win].label.replace(/：.*/, '')}先答對了`) : '答對了！') : (P.pick < 0 && A.limit ? '時間到！' : '') + '正確答案亮起來了，看一下再繼續。';
  });
  if (A.onSettle) A.onSettle(win, A);
  setTimeout(() => { if (Q.cur === A) closeQ(); }, ok ? 1500 : 3600);
}
function closeQ() { const A = Q.cur; if (!A) return; Q.cur = null; const el = $('ask'); el.hidden = true; el.classList.remove('done'); el.innerHTML = ''; document.body.classList.remove('asking'); if (A.onClose) A.onClose(A.win, A); }
function tickQ() { const A = Q.cur; if (!A || A.done || !A.limit) return; const u = (performance.now() - A.t0) / 1000 / A.limit; $('ask').querySelectorAll('.qt b').forEach(b => b.style.transform = `scaleX(${Math.max(0, 1 - u)})`); if (u >= 1) settleQ(-1); }
addEventListener('keydown', e => { if (Q.cur && '1234'.includes(e.key)) pickQ(+e.key - 1, 0); else if (Q.cur && Q.cur.done && (e.key === ' ' || e.key === 'Enter')) closeQ(); });
