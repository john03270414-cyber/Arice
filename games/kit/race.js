// ———— 全班比賽：學生的等候畫面和結果，老師的大螢幕 ————
const race = { sess: 0, view: '', ans: {}, hits: 0, rank: 0, of: 0, done: false };
let RAPI = null, rLast = 0, seenHit = 0, rWait = 0, hostTab = '';
const R = CFG.race, NS = v => fmt(v * (CFG.per || 1));
function initRace(api) { RAPI = api; if (!net.on) return; $('m-race').hidden = false; connect(onRoomSnap, () => host()); setInterval(raceTick, 1000); }
function onRoomSnap() {
  const r = live(); if (net.teacher) { $('m-race').textContent = '開全班比賽'; return host(); }
  $('m-race').classList.toggle('lit', !!r && r.st !== 'end');
  if (net.err && race.view) return panel(`<h1>連不上網路</h1><p class="why">請檢查網路，再重新整理一次。</p><button class="go" data-a="leave">回選單</button>`);
  if (CAMP.join && r && r.st !== 'end' && !race.view && !race.auto && RAPI.idle()) { race.auto = 1; race.view = 'join'; $('title').hidden = true; RAPI.hold(); }   // 掃比賽的 QR code 進來
  if (!race.view || race.view === 'login') return;
  if (race.view === 'play' && r && r.sess !== race.sess) { race.view = 'join'; RAPI.abort(); }
  pupil();
  if (r && race.view === 'play') {
    const i = (r.top || []).findIndex(p => p.i === net.pid); race.rank = i + 1; race.of = (r.top || []).length; RAPI.rank(race.rank, race.of);
    const f = (r.hit || {})[net.pid]; if (f && f.k > seenHit) { seenHit = f.k; RAPI.hit(f.by); } if (r.st === 'end') RAPI.stop();
  }
}
function openRace() { if (net.teacher) { const r = live(); hostTab = r && r.st !== 'end' ? '' : 'home'; race.view = 'host'; return host(); } race.view = 'join'; pupil(); }
const panel = h => { const e = $('race'); if (e._h === h && !e.hidden) return false; e._h = h; e.innerHTML = `<div class="scroll">${h}</div>`; e.hidden = false; return true; };
function leaveRace() { race.view = ''; race.sess = 0; $('race').hidden = true; $('race')._h = ''; $('host').hidden = true; RAPI.menu(); }
const NOROOM = `<h1>還沒有比賽</h1><p class="why">等老師按「開全班比賽」，這裡會自動出現。</p><button class="go" data-a="leave">先自己玩</button><p class="tip"><button class="lite" data-a="teacher">我是老師，我要開比賽</button></p>`;
function pupil() {
  const r = live(), v = race.view;
  if (v === 'join') {
    if (net.ready && (!r || r.st === 'end') && !race.rename && !myName()) return panel(NOROOM);
    if (!myName() || race.rename) return askName('加入比賽', () => { race.rename = false; pupil(); });
    if (!net.ready) return panel(net.err ? `<h1>連不上網路</h1><p class="why">請檢查網路，再重新整理一次。</p><button class="go" data-a="leave">回選單</button>` : `<h1>連線中……</h1>`);
    if (!r || r.st === 'end') return panel(NOROOM);
    if (race.sess !== r.sess) { race.sess = r.sess; race.ans = {}; race.hits = 0; race.done = false; seenHit = 0; mineP().then(d => { if (d && d.sess === r.sess && d.ans && d.ans.z) { race.view = 'done'; race.done = true; race.mine = d.sc; pupil(); } else { putP({ sess: r.sess }); if (r.st === 'go') begin(); } }); return panel(`<h1>${esc(myName())}</h1><p class="why">${R.ready}</p>`); }
    if (r.st === 'lobby') return panel(`<p class="lab">${R.role}</p><h1>${esc(myName())}</h1><p class="why">${R.lobby.replace('#', `<b>${r.cnt || 1}</b>`)}</p><p class="tip">${R.tip}</p><div class="two"><button class="lite" data-a="rename">換名字</button><button class="lite" data-a="leave">先自己玩</button></div>`);
    if (r.st === 'go') begin();
  } else if (v === 'done') {
    if (!r || r.sess !== race.sess) { race.view = 'join'; race.sess = 0; return pupil(); }
    const top = r.top || [], i = top.findIndex(p => p.i === net.pid), end = r.st === 'end', left = top.filter(p => !p.z).length;
    panel(`<p class="lab">${end ? '比賽結束' : R.doneLab}</p><p class="num"><b>${NS(race.mine)}</b> ${CFG.unit}</p>${i >= 0 ? `<p class="rank">${end ? '' : '目前'}第 ${i + 1} 名</p>` : ''}<p class="why">${end ? '' : left ? R.waiting.replace('#', left) : '大家都完成了！'}</p>${rList(top, 5, net.pid)}${RAPI.review()}${end ? '<button class="go" data-a="leave">回選單</button>' : ''}`);
  }
}
const rList = (top, n, me) => `<ol class="top">${top.slice(0, n).map((p, i) => `<li${p.i === me ? ' class="me"' : ''}><i>${i + 1}</i><span>${esc(p.n)}</span><b>${NS(p.s)}</b></li>`).join('')}</ol>`;
function begin() { if (race.view === 'play' || rWait) return; $('race').hidden = true; $('race')._h = ''; rWait = 1; RAPI.count(() => { rWait = 0; race.view = 'play'; RAPI.go(); }); }
function askName(title, then) {
  const fresh = panel(`<h1>${title}</h1><p class="why">寫你的名字，老師才知道是誰。</p><input id="nm" maxlength="12" autocomplete="off" placeholder="例如：王小明"><button class="go" id="nmok">好了</button>${race.view ? '<button class="lite" data-a="leave">回選單</button>' : ''}`);
  if (!fresh) return;                                  // 有人加入時，別把正在打的名字清掉
  const i = $('nm'); i.value = myName(); const go = () => { const v = i.value.trim().slice(0, 12); if (!v) return i.focus(); setName(v); $('race').hidden = true; $('race')._h = ''; then(); }; $('nmok').onclick = go; i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') go(); };
}
function login() {
  race.view = 'login'; panel(`<h1>老師登入</h1><p class="why">輸入你的 Arice 老師密碼。這台裝置登入一次就會記住。</p><input id="pw" type="password" autocomplete="current-password" placeholder="密碼"><p class="tip" id="pwm"></p><button class="go" id="pwok">登入</button><button class="lite" data-a="leave">回選單</button>`);
  const i = $('pw'), b = $('pwok'), go = async () => { if (!i.value) return i.focus(); b.disabled = true; $('pwm').textContent = '登入中……'; try { await signIn(i.value); $('race').hidden = true; $('race')._h = ''; openRace(); } catch (e) { b.disabled = false; const c = String(e && e.code || ''); $('pwm').textContent = /too-many/.test(c) ? '試太多次了，等幾分鐘再試。' : /network/.test(c) ? '連不上網路，再試一次。' : '密碼不對，再試一次。'; i.value = ''; i.focus(); } };
  b.onclick = go; i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') go(); }; i.focus();
}
const sendP = z => { const g = RAPI.score(); rLast = Date.now(); race.sent = g.sc; return putP({ sess: race.sess, sc: Math.min(50000, Math.max(0, Math.round(g.sc))), ok: g.ok, n: g.n, ans: { ...race.ans, ...(race.hits ? { f: race.hits } : {}), ...(z ? { z: 1 } : {}) } }); };
function raceAnswered(i, ok) { race.ans[i] = ok ? 1 : 0; if (race.view === 'play') { if (ok) race.hits++; sendP(); } }
function raceFinished() { race.mine = Math.round(RAPI.score().sc); race.view = 'done'; sendP(1).then(ok => { if (!ok) setTimeout(() => sendP(1), 2500); }); pupil(); }
// 自己玩的成績：每台裝置一天一筆，留最高分和當天每一題
function soloDone(g) {
  if (!net.on || net.teacher) return; const day = today(); let d = store.get('day', {}); if (d.sess !== day) d = { sess: day, sc: 0, ok: 0, n: 0, ans: {} };
  d.sc = Math.min(50000, Math.max(d.sc, Math.round(g.sc))); d.ok += g.ok; d.n = Math.min(3000, d.n + g.n); d.ok = Math.min(d.ok, d.n); Object.assign(d.ans, g.ans); d.ans.p = (d.ans.p || 0) + 1; store.set('day', d); saveDay();
}
function saveDay() { const d = store.get('day', null); if (d && myName() && d.sess === today()) putP(d, true); }
function raceTick() { if (race.view === 'play') { const g = RAPI.score(); if (Date.now() - rLast > 5000 + Math.random() * 1500 && Math.round(g.sc) !== race.sent) sendP(); } if (net.teacher) hostTick(); }
// ———— 老師的大螢幕 ————
const ranked = () => net.players.slice().sort((a, b) => b.sc - a.sc || a.at - b.at), hitSeen = {}; let sentTop = '', sentAt = 0, hits = {};
function hostTick() {
  const r = live(); if (!r || r.st === 'end') return; const P = ranked(), top = P.map(p => ({ i: p.pid, n: p.name, s: p.sc, z: p.ans && p.ans.z ? 1 : 0 }));
  if (hitSeen.s !== r.sess) { Object.keys(hitSeen).forEach(k => delete hitSeen[k]); hitSeen.s = r.sess; hits = { ...(r.hit || {}) }; P.forEach(p => { hitSeen[p.pid] = (p.ans && p.ans.f) || 0; }); }
  let blew = false; if (r.st === 'go') P.forEach((p, k) => { const f = (p.ans && p.ans.f) || 0; if (f > (hitSeen[p.pid] || 0)) { hitSeen[p.pid] = f; const alive = q => q && !(q.ans && q.ans.z); let to = null; for (let j = k - 1; j >= 0; j--) if (alive(P[j])) { to = P[j]; break; } if (!to) to = P.slice(k + 1).find(alive); if (to) { hits[to.pid] = { k: ((hits[to.pid] || {}).k || 0) + 1, by: p.name }; blew = true; } } });
  if (r.st === 'go' && P.length && P.every(p => p.ans && p.ans.z)) return finishRoom();
  const key = JSON.stringify([top, hits]); if (key !== sentTop && (blew || Date.now() - sentAt > 3500)) { sentTop = key; sentAt = Date.now(); updRoom({ top, hit: hits, cnt: P.length }); }
}
function finishRoom() { const top = ranked().map(p => ({ i: p.pid, n: p.name, s: p.sc, z: p.ans && p.ans.z ? 1 : 0 })); sentTop = ''; updRoom({ st: 'end', top, cnt: top.length }); }
function qrSVG() { try { const q = window.qrcode(0, 'M'); q.addData(joinURL()); q.make(); return q.createSvgTag({ cellSize: 1, margin: 2, scalable: true }); } catch (e) { return ''; } }
const joinURL = () => location.origin + location.pathname.replace(/index\.html$/, '');
function host() {
  if (!net.teacher || race.view !== 'host') return; const el = $('host'), r = live(), P = ranked(); el.hidden = false;
  const set = h => { if (el._h !== h) { const y = (el.querySelector('.hb') || {}).scrollTop || 0; el._h = h; el.innerHTML = h; const b = el.querySelector('.hb'); if (b) b.scrollTop = y; } };
  const head = (t, b) => `<header><h1>${t}</h1><nav>${b}</nav></header>`, icon = `<img src="${RAPI.icon()}" alt="">`;
  if (hostTab === 'day') return set(head('今天自己練習的成績', '<button class="lite" data-a="back">返回</button>') + `<div class="hb" id="day">${race.day || '<p class="why">讀取中……</p>'}</div>`);
  if (!r || hostTab === 'home') return set(head('全班比賽', '<button class="lite" data-a="day">今天的練習成績</button><button class="lite" data-a="leave">回選單</button>') + `<div class="hb intro">${R.intro.map(p => `<p>${p}</p>`).join('')}<button class="go" data-a="new">開新的一場</button></div>`);
  if (r.st === 'lobby') return set(head(R.scan, `<button class="lite" data-a="home">返回</button><button class="go" data-a="start"${P.length ? '' : ' disabled'}>出發！</button>`) + `<div class="hb lobby"><div class="qr">${qrSVG()}</div><div><p class="cnt"><b>${P.length}</b> ${R.count}</p><ul class="tags">${net.players.slice().sort((a, b) => a.at - b.at).map(p => `<li>${esc(p.name)}</li>`).join('') || `<li class="none">${R.empty}</li>`}</ul></div></div>`);
  const end = r.st === 'end', max = Math.max(R.full, ...P.map(p => p.sc)), two = P.length > 9, out = P.filter(p => !(p.ans && p.ans.z)).length;
  const row = (p, i) => `<li${i < 3 ? ' class="t"' : ''}><i>${i + 1}</i><span class="nm">${esc(p.name)}</span><span class="lane"><em style="left:${Math.min(100, p.sc / max * 100).toFixed(1)}%">${icon}</em></span><b>${NS(p.sc)}</b><small>${p.ok}／${p.n} 題${p.ans && p.ans.z ? '' : end ? '・沒玩完' : ''}</small></li>`;
  const miss = {}; P.forEach(p => Object.entries(p.ans || {}).forEach(([k, v]) => { if (!/^\d+$/.test(k) || !QS[k]) return; const m = miss[k] = miss[k] || { w: 0, n: 0, who: [] }; m.n++; if (!v) { m.w++; m.who.push(p.name); } }));
  const bad = Object.entries(miss).filter(([, m]) => m.w).sort((a, b) => b[1].w - a[1].w || b[1].w / b[1].n - a[1].w / a[1].n).slice(0, 5);
  set(head(end ? '比賽結果' : R.goTitle, end ? '<button class="lite" data-a="home">返回</button><button class="go" data-a="new">再比一場</button>' : `<span class="why">${R.left.replace('#', out)}</span><button class="lite" data-a="stop">提早結束</button>`)
    + `<div class="hb"><ol class="lanes${two ? ' two' : ''}" style="--r:${Math.ceil(P.length / 2)}">${P.map(row).join('')}</ol>${end && bad.length ? `<section><h2>最多人答錯的題目</h2>${bad.map(([k, m]) => `<p><b>${m.w} 人</b>${esc(QS[k][0])}<br><u>${esc(QS[k][1][0])}</u>　<small>${m.who.map(esc).join('、')}</small></p>`).join('')}</section>` : ''}</div>`);
}
async function loadDay() { try { const P = (await practice(today())).sort((a, b) => b.sc - a.sc); race.day = P.length ? `<table><thead><tr><th>名字</th><th>${R.best}</th><th>答對</th><th>玩幾次</th><th>答錯的題目</th></tr></thead><tbody>${P.map(p => `<tr><td>${esc(p.name)}</td><td>${NS(p.sc)} ${CFG.unit}</td><td>${p.ok}／${p.n}</td><td>${(p.ans && p.ans.p) || 1}</td><td>${Object.entries(p.ans || {}).filter(([k, v]) => /^\d+$/.test(k) && !v && QS[k]).map(([k]) => esc(QS[k][0])).join('<br>') || '沒有'}</td></tr>`).join('')}</tbody></table>` : '<p class="why">今天還沒有人自己練習。</p>'; } catch (e) { race.day = '<p class="why">讀取失敗，請再試一次。</p>'; } host(); }
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a;
  if (k === 'leave') { hostTab = ''; leaveRace(); } else if (k === 'teacher') login(); else if (k === 'rename') { race.rename = true; pupil(); } else if (k === 'new') { hostTab = ''; sentTop = ''; openRoom(); } else if (k === 'start') updRoom({ st: 'go', go: Date.now() }); else if (k === 'stop') finishRoom(); else if (k === 'home') { hostTab = 'home'; host(); } else if (k === 'day') { hostTab = 'day'; race.day = ''; host(); loadDay(); } else if (k === 'back') { hostTab = 'home'; host(); }
});
