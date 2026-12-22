// 全班比賽: the pupil's waiting room and result, and the teacher's big screen.
import { net, connect, signIn, live, put, mine, open, upd, practice, today, myName, setName } from './net.js';
import QS from './q1.json';
const $ = id => document.getElementById(id), PER = 66, N = v => (v * PER).toLocaleString('en-US');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const race = { sess: 0, view: '', ans: {}, fogs: 0, rank: 0, of: 0, done: false };
let API = null, last = 0, seenFog = 0, wait = 0;

export function initRace(api) {
  API = api; if (!net.on) return; $('m-race').hidden = false;
  connect(room, () => host()); setInterval(tick, 1000);
}
function room() {
  const r = live(); if (net.teacher) { $('m-race').textContent = '開全班比賽'; return host(); }
  $('m-race').classList.toggle('lit', !!r && r.st !== 'end');
  if (net.err && race.view) return panel(`<h1>連不上網路</h1><p class="why">請檢查網路，再重新整理一次。</p><button class="go" data-a="leave">回選單</button>`);
  if (window.CAMP.join && r && r.st !== 'end' && !race.view && !race.auto && API.idle()) { race.auto = 1; race.view = 'join'; document.getElementById('title').hidden = true; }      // came in through the room's QR code
  if (!race.view || race.view === 'login') return; if (race.view === 'play' && r && r.sess !== race.sess) { race.view = 'join'; API.abort(); } pupil();
  if (r && race.view === 'play') { const i = (r.top || []).findIndex(p => p.i === net.pid); race.rank = i + 1; race.of = (r.top || []).length; API.rank(race.rank, race.of);
    const f = (r.fog || {})[net.pid]; if (f && f.k > seenFog) { seenFog = f.k; API.fog(f.by); } if (r.st === 'end') API.stop(); }
}
export function openRace() { if (net.teacher) { const r = live(); tab = r && r.st !== 'end' ? '' : 'home'; race.view = 'host'; return host(); } race.view = 'join'; pupil(); }
const panel = h => { const e = $('race'); if (e._h === h && !e.hidden) return false; e._h = h; e.innerHTML = `<div class="scroll">${h}</div>`; e.hidden = false; return true; };
export function leave() { race.view = ''; race.sess = 0; $('race').hidden = true; $('race')._h = ''; $('host').hidden = true; API.menu(); }

// ———— pupil ————
function pupil() {
  const r = live(), v = race.view;
  if (v === 'join') {
    if (net.ready && (!r || r.st === 'end') && !race.rename && !myName()) return panel(`<h1>還沒有比賽</h1><p class="why">等老師按「開全班比賽」，這裡會自動出現。</p><button class="go" data-a="leave">先自己玩</button><p class="tip"><button class="lite" data-a="teacher">我是老師，我要開比賽</button></p>`);
    if (!myName() || race.rename) return askName('加入比賽', () => { race.rename = false; pupil(); });
    if (!net.ready) return panel(`<h1>連線中……</h1>`);
    if (!r || r.st === 'end') return panel(`<h1>還沒有比賽</h1><p class="why">等老師按「開全班比賽」，這裡會自動出現。</p><button class="go" data-a="leave">先自己玩</button><p class="tip"><button class="lite" data-a="teacher">我是老師，我要開比賽</button></p>`);
    if (race.sess !== r.sess) { race.sess = r.sess; race.ans = {}; race.fogs = 0; race.done = false; seenFog = 0; race.late = r.st === 'go'; mine().then(d => { if (d && d.sess === r.sess && d.ans && d.ans.z) { race.view = 'done'; race.done = true; race.mine = d.sc; pupil(); } else { put({ sess: r.sess }); if (r.st === 'go') begin(); } }); return panel(`<h1>${esc(myName())}</h1><p class="why">準備上船……</p>`); }
    if (r.st === 'lobby') return panel(`<p class="lab">船長</p><h1>${esc(myName())}</h1><p class="why">上船了！現在有 <b>${r.cnt || 1}</b> 條船，等老師喊出發。</p><p class="tip">答對題目，會放一陣大霧飄到排在你前面的人那裡！</p><div class="two"><button class="lite" data-a="rename">換名字</button><button class="lite" data-a="leave">先自己玩</button></div>`);
    if (r.st === 'go') begin();
  } else if (v === 'done') {
    if (!r || r.sess !== race.sess) { race.view = 'join'; race.sess = 0; return pupil(); }
    const top = r.top || [], i = top.findIndex(p => p.i === net.pid), end = r.st === 'end', left = top.filter(p => !p.z).length;
    panel(`<p class="lab">${end ? '比賽結束' : '你回航了'}</p><p class="num"><b>${N(race.mine)}</b> 枝</p>${i >= 0 ? `<p class="rank">${end ? '' : '目前'}第 ${i + 1} 名</p>` : ''}<p class="why">${end ? '' : left ? `還有 ${left} 條船在江上，等大家回來……` : '大家都回來了！'}</p>${list(top, 5, net.pid)}${API.review()}${end ? '<button class="go" data-a="leave">回選單</button>' : ''}`);
  }
}
const list = (top, n, me) => `<ol class="top">${top.slice(0, n).map((p, i) => `<li${p.i === me ? ' class="me"' : ''}><i>${i + 1}</i><span>${esc(p.n)}</span><b>${N(p.s)}</b></li>`).join('')}</ol>`;
function begin() { if (race.view === 'play' || wait) return; $('race').hidden = true; $('race')._h = ''; wait = 1; API.count(() => { wait = 0; race.view = 'play'; API.go(); }); }
export function askName(title, then) {
  const fresh = panel(`<h1>${title}</h1><p class="why">寫你的名字，老師才知道是誰。</p><input id="nm" maxlength="12" autocomplete="off" placeholder="例如：王小明"><button class="go" id="nmok">好了</button>${race.view ? '<button class="lite" data-a="leave">回選單</button>' : ''}`);
  if (!fresh) return;                                  // someone else joined while this pupil is still typing: leave the box alone
  const i = $('nm'); i.value = myName(); const go = () => { const v = i.value.trim().slice(0, 12); if (!v) return i.focus(); setName(v); $('race').hidden = true; $('race')._h = ''; then(); }; $('nmok').onclick = go; i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') go(); };
}
function login() {
  race.view = 'login'; panel(`<h1>老師登入</h1><p class="why">輸入你的 Arice 老師密碼。這台裝置登入一次就會記住。</p><input id="pw" type="password" autocomplete="current-password" placeholder="密碼"><p class="tip" id="pwm"></p><button class="go" id="pwok">登入</button><button class="lite" data-a="leave">回選單</button>`);
  const i = $('pw'), b = $('pwok'), go = async () => { if (!i.value) return i.focus(); b.disabled = true; $('pwm').textContent = '登入中……'; try { await signIn(i.value); $('race').hidden = true; $('race')._h = ''; openRace(); } catch (e) { b.disabled = false; const c = String(e && e.code || ''); $('pwm').textContent = /too-many/.test(c) ? '試太多次了，等幾分鐘再試。' : /network/.test(c) ? '連不上網路，再試一次。' : '密碼不對，再試一次。'; i.value = ''; i.focus(); } };
  b.onclick = go; i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') go(); }; i.focus();
}
const send = z => { const g = API.score(); last = Date.now(); race.sent = g.got; return put({ sess: race.sess, sc: Math.min(50000, g.got), ok: g.ok, n: g.n, ans: { ...race.ans, ...(race.fogs ? { f: race.fogs } : {}), ...(z ? { z: 1 } : {}) } }); };
export function answered(i, ok) { race.ans[i] = ok ? 1 : 0; if (race.view === 'play') { if (ok) race.fogs++; send(); } }
export function finished() { race.mine = API.score().got; race.view = 'done'; send(1).then(ok => { if (!ok) setTimeout(() => send(1), 2500); }); pupil(); }
// practice at any time: one record a day for each device, best score and every answer of the day
export function soloDone(g) {
  if (!net.on || net.teacher) return; const day = today(); let d = {}; try { d = JSON.parse(localStorage.getItem('cc-day') || '{}'); } catch (e) { } if (d.sess !== day) d = { sess: day, sc: 0, ok: 0, n: 0, ans: {} };
  d.sc = Math.min(50000, Math.max(d.sc, g.got)); d.ok += g.ok; d.n += g.n; Object.assign(d.ans, g.ans); d.ans.p = (d.ans.p || 0) + 1; try { localStorage.setItem('cc-day', JSON.stringify(d)); } catch (e) { } saveDay();
}
export function saveDay() { let d; try { d = JSON.parse(localStorage.getItem('cc-day') || 'null'); } catch (e) { } if (d && myName()) put(d, true); }
function tick() { if (race.view === 'play') { const g = API.score(); if (Date.now() - last > 5000 + Math.random() * 1500 && g.got !== race.sent) send(); } if (net.teacher) hostTick(); }

// ———— teacher's screen ————
const ranked = () => net.players.slice().sort((a, b) => b.sc - a.sc || a.at - b.at), fogSeen = {}; let sentTop = '', sentAt = 0, fogs = {}, tab = '';
function hostTick() {
  const r = live(); if (!r || r.st === 'end') return; const P = ranked(), top = P.map(p => ({ i: p.pid, n: p.name, s: p.sc, z: p.ans && p.ans.z ? 1 : 0 }));
  if (fogSeen.s !== r.sess) { Object.keys(fogSeen).forEach(k => delete fogSeen[k]); fogSeen.s = r.sess; fogs = { ...(r.fog || {}) }; P.forEach(p => { fogSeen[p.pid] = (p.ans && p.ans.f) || 0; }); }
  let blew = false; if (r.st === 'go') P.forEach((p, k) => { const f = (p.ans && p.ans.f) || 0; if (f > (fogSeen[p.pid] || 0)) { fogSeen[p.pid] = f; const alive = q => q && !(q.ans && q.ans.z); let to = null; for (let j = k - 1; j >= 0; j--) if (alive(P[j])) { to = P[j]; break; } if (!to) to = P.slice(k + 1).find(alive); if (to) { fogs[to.pid] = { k: ((fogs[to.pid] || {}).k || 0) + 1, by: p.name }; blew = true; } } });
  if (r.st === 'go' && P.length && P.every(p => p.ans && p.ans.z)) return finishRace();
  const key = JSON.stringify([top, fogs]); if (key !== sentTop && (blew || Date.now() - sentAt > 3500)) { sentTop = key; sentAt = Date.now(); upd({ top, fog: fogs, cnt: P.length }); }
}
function finishRace() { const top = ranked().map(p => ({ i: p.pid, n: p.name, s: p.sc, z: p.ans && p.ans.z ? 1 : 0 })); sentTop = ''; upd({ st: 'end', top, cnt: top.length }); }
function qr() { try { const q = window.qrcode(0, 'M'); q.addData(joinURL()); q.make(); return q.createSvgTag({ cellSize: 1, margin: 2, scalable: true }); } catch (e) { return ''; } }
const joinURL = () => location.origin + location.pathname.replace(/index\.html$/, '');
function host() {
  if (!net.teacher || race.view !== 'host') return; const el = $('host'), r = live(), P = ranked(); el.hidden = false; const set = h => { if (el._h !== h) { const y = (el.querySelector('.hb') || {}).scrollTop || 0; el._h = h; el.innerHTML = h; const b = el.querySelector('.hb'); if (b) b.scrollTop = y; } };
  const head = (t, b) => `<header><h1>${t}</h1><nav>${b}</nav></header>`, boat = `<img src="${API.boat()}" alt="">`;
  if (tab === 'day') return set(head('今天自己練習的成績', '<button class="lite" data-a="back">返回</button>') + `<div class="hb" id="day">${race.day || '<p class="why">讀取中……</p>'}</div>`);
  if (!r || tab === 'home') return set(head('全班比賽', '<button class="lite" data-a="day">今天的練習成績</button><button class="lite" data-a="leave">回選單</button>') + `<div class="hb intro"><p>每個人用自己的平板開船，天亮前比誰借到最多箭，一場大約 3 到 4 分鐘。</p><p>答題的時候時間會停，看題目比較慢的人不會吃虧。答對會放一陣大霧，飄到排在前面的人那裡。</p><button class="go" data-a="new">開新的一場</button></div>`);
  if (r.st === 'lobby') return set(head('掃 QR code 上船', `<button class="lite" data-a="home">返回</button><button class="go" data-a="start"${P.length ? '' : ' disabled'}>出發！</button>`) + `<div class="hb lobby"><div class="qr">${qr()}</div><div><p class="cnt"><b>${P.length}</b> 條船準備好了</p><ul class="tags">${net.players.slice().sort((a, b) => a.at - b.at).map(p => `<li>${esc(p.name)}</li>`).join('') || '<li class="none">等船長上船……</li>'}</ul></div></div>`);
  const end = r.st === 'end', max = Math.max(1e5 / PER, ...P.map(p => p.sc)), two = P.length > 9, out = P.filter(p => !(p.ans && p.ans.z)).length;
  const row = (p, i) => `<li${i < 3 ? ' class="t"' : ''}><i>${i + 1}</i><span class="nm">${esc(p.name)}</span><span class="lane"><em style="left:${Math.min(100, p.sc / max * 100).toFixed(1)}%">${boat}</em></span><b>${N(p.sc)}</b><small>${p.ok}／${p.n} 題${p.ans && p.ans.z ? '' : end ? '・沒玩完' : ''}</small></li>`;
  const miss = {}; P.forEach(p => Object.entries(p.ans || {}).forEach(([k, v]) => { if (!/^\d+$/.test(k) || !QS[k]) return; const m = miss[k] ||= { w: 0, n: 0, who: [] }; m.n++; if (!v) { m.w++; m.who.push(p.name); } }));
  const bad = Object.entries(miss).filter(([, m]) => m.w).sort((a, b) => b[1].w - a[1].w || b[1].w / b[1].n - a[1].w / a[1].n).slice(0, 5);
  set(head(end ? '比賽結果' : '百船爭先', end ? '<button class="lite" data-a="home">返回</button><button class="go" data-a="new">再比一場</button>' : `<span class="why">江上還有 ${out} 條船</span><button class="lite" data-a="stop">提早結束</button>`)
    + `<div class="hb"><ol class="lanes${two ? ' two' : ''}" style="--r:${Math.ceil(P.length / 2)}">${P.map(row).join('')}</ol>${end && bad.length ? `<section><h2>最多人答錯的題目</h2>${bad.map(([k, m]) => `<p><b>${m.w} 人</b>${esc(QS[k][0])}<br><u>${esc(QS[k][1][0])}</u>　<small>${m.who.map(esc).join('、')}</small></p>`).join('')}</section>` : ''}</div>`);
}
async function loadDay() { try { const P = (await practice(today())).sort((a, b) => b.sc - a.sc); race.day = P.length ? `<table><thead><tr><th>名字</th><th>最多借到</th><th>答對</th><th>玩幾次</th><th>答錯的題目</th></tr></thead><tbody>${P.map(p => `<tr><td>${esc(p.name)}</td><td>${N(p.sc)} 枝</td><td>${p.ok}／${p.n}</td><td>${(p.ans && p.ans.p) || 1}</td><td>${Object.entries(p.ans || {}).filter(([k, v]) => /^\d+$/.test(k) && !v && QS[k]).map(([k]) => esc(QS[k][0])).join('<br>') || '沒有'}</td></tr>`).join('')}</tbody></table>` : '<p class="why">今天還沒有人自己練習。</p>'; } catch (e) { race.day = '<p class="why">讀取失敗，請再試一次。</p>'; } host(); }
document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a;
  if (k === 'leave') { tab = ''; leave(); } else if (k === 'teacher') login(); else if (k === 'rename') { race.rename = true; pupil(); } else if (k === 'new') { tab = ''; sentTop = ''; open(); } else if (k === 'start') upd({ st: 'go', go: Date.now() }); else if (k === 'stop') finishRace(); else if (k === 'home') { tab = 'home'; host(); } else if (k === 'day') { tab = 'day'; race.day = ''; host(); loadDay(); } else if (k === 'back') { tab = 'home'; host(); } });
