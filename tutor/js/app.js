/* AI 老師：學生畫面。畫面狀態都在 S；每次改完狀態就 paint()。
   - 伺服器網址和開關在 Firestore tut_cfg/main {api, open}（老師寫的，沒有 _uid）。
   - 還沒接伺服器時，老師看到的是示範（demo.js 事先寫好的回答），學生看到「還沒開放」。
   - ?embed=1：從學習島的答題畫面打開（iframe），題目放在 sessionStorage 的 ar-ask。 */
(function () {
  'use strict';
  var A = window.ARICE, T = TA.T, esc = TF.esc, $ = function (s, r) { return (r || document).querySelector(s); }, app = $('#app');
  var EMBED = /[?&]embed=1/.test(location.search), ls = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  var S = { v: 'home', who: T[ls('tut-who')] ? ls('tut-who') : 'liu', how: ls('tut-how') || 'both', text: '', img: '', cfg: {}, me: null, left: null, perDay: 10, off: [], follow: 8, list: [], th: null, mood: '', say: '', sheet: '', err: '' };
  if (['both', 'talk', 'pic'].indexOf(S.how) < 0) S.how = 'both';
  var ic = function (d, f) { return '<svg class="ic" viewBox="0 0 24 24" fill="' + (f || 'none') + '" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var IC = {
    back: ic('<path d="M15 5l-7 7 7 7"/>'), cam: ic('<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13.500" r="4"/>'), pic: ic('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.500" cy="9.500" r="1.800"/><path d="M4 18l5.500-5.500 4 4 2.500-2.500 4 4"/>'),
    send: ic('<path d="M4 12h15M13 6l6 6-6 6"/>'), x: ic('<path d="M6 6l12 12M18 6 6 18"/>'), ok: ic('<path d="M5 12.500l5 5L19.500 7"/>'), re: ic('<path d="M4 11a8 8 0 0 1 14-4l2 2M20 4v5h-5M20 13a8 8 0 0 1-14 4l-2-2M4 20v-5h5"/>'), pen: ic('<path d="M4 20l1-4L16 5l3 3L8 19l-4 1ZM14 7l3 3"/>'), vol: ic('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500ZM15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>'), stop: ic('<rect x="6" y="6" width="12" height="12" rx="2"/>'),
    swap: ic('<circle cx="8" cy="8" r="3.500"/><path d="M2.500 20c0-4 2.500-6 5.500-6s5.500 2 5.500 6M15 5h6m-2.500-2.500L21 5l-2.500 2.500M21 12h-6m2.500-2.500L15 12l2.500 2.500"/>'), book: ic('<path d="M12 6c-2-1.500-5-2-8-1.500V18c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V4.500C17 4 14 4.500 12 6ZM12 6v13.500"/>')
  };
  S.IC = IC;
  /* 老師在旁邊說的話 */
  var L = {
    liu: { think: '我先在心裡畫張圖……', talk: '一步一步看，不急。', done: '這樣有清楚一點嗎？', happy: '太好了！你自己也畫一次圖，會記得更牢。', quiz: '換你了，慢慢算。' },
    li: { think: '讓我想個好笑的比方……', talk: '聽好囉！', done: '懂了沒？不懂我再換一個！', happy: '哈哈！我就知道你行！', quiz: '換你出招！' },
    vin: { think: '嗯，有意思，讓我觀察一下……', talk: '我們來試試看！', done: '跟你猜的一樣嗎？', happy: '成功了！把這個發現寫進你的筆記本吧。', quiz: '輪到你做實驗！' },
    xu: { think: '等等，我看一下地圖……', talk: '出發！跟著我走。', done: '有跟上嗎？可以再走一次。', happy: '到達終點！這條路你認得了。', quiz: '這一段換你帶路！' },
    sha: { think: '安靜，演員正在準備……', talk: '布幕拉開！', done: '這一幕看懂了嗎？', happy: '太精彩了！掌聲給你！', quiz: '換你上場！' }
  };
  var SUBJ = { 國語: 1, 數學: 1, 英文: 1, 自然: 1, 社會: 1 };

  /* ---------- 連線 ---------- */
  var API = S.API = {
    demo: function () { return !S.cfg.api; },
    tok: function () { return A.auth().currentUser.getIdToken(); },
    get: function (p) { return API.tok().then(function (t) { return fetch(S.cfg.api + p, { headers: { Authorization: 'Bearer ' + t }, cache: 'no-store' }); }).then(API.js); },
    post: function (p, b) { return API.tok().then(function (t) { return fetch(S.cfg.api + p, { method: 'POST', headers: { Authorization: 'Bearer ' + t, 'content-type': 'application/json' }, body: JSON.stringify(b) }); }).then(API.js); },
    js: function (r) { return r.json().catch(function () { return { err: 'oops', msg: '伺服器沒有回應，請再試一次。' }; }).then(function (d) { if (!r.ok) throw d; return d; }); },
    ask: function (b, on) {
      var got = false;
      return API.tok().then(function (t) { return fetch(S.cfg.api + '/ask', { method: 'POST', headers: { Authorization: 'Bearer ' + t, 'content-type': 'application/json' }, body: JSON.stringify(b) }); }).then(function (r) {
        if (!/event-stream/.test(r.headers.get('content-type') || '')) return API.js(r);
        var rd = r.body.getReader(), dc = new TextDecoder(), buf = '';
        var step = function () { return rd.read().then(function (x) { if (x.done) { if (!got) throw { msg: '說到一半斷線了，請再按一次。' }; return; } buf += dc.decode(x.value, { stream: true }); var i; while ((i = buf.indexOf('\n\n')) >= 0) { var l = buf.slice(0, i); buf = buf.slice(i + 2); if (l.slice(0, 5) !== 'data:') continue; var o = JSON.parse(l.slice(5)); if (o.left != null) S.left = o.left; if (o.err) throw o; if (o.end) got = true; on(o); } return step(); }); };
        return step();
      });
    }
  };
  /* 示範：把寫好的回答一點一點放出來 */
  function fake(b, on) {
    var D = TD[b.who], d = null, x = S.th && S.th.demo; if (x == null) D.forEach(function (q, i) { if (q.q === b.text) x = i; }); if (x != null) { d = D[x]; S.th.demo = x; }
    var t = !d ? '這裡是**示範**，我還沒接上 AI，所以只能回答事先寫好的題目。\n\n回到上一頁，點「示範題目」就能看到我怎麼講解。接上之後，任何題目都可以問我。' : b.act === 'again' ? d.g : b.act === 'quiz' ? d.z : b.id && b.text ? '示範先到這裡！接上 AI 之後，我會看你寫的答案，告訴你哪裡對、哪裡要再想想。' : d.a;
    return new Promise(function (ok) { on({ id: 'demo' }); var th = S.th, Q = [], i = 0;
      /* 先切好：文字一次 4 個字，整張圖算一塊 */
      t.split(/(```[\s\S]*?```)/).forEach(function (p) { if (p.slice(0, 3) === '```') Q.push(p.slice(0, 5), p.slice(5)); else for (var k = 0; k < p.length; k += 4) Q.push(p.slice(k, k + 4)); });
      setTimeout(function go() { if (S.th !== th || S.v !== 'chat') return ok(); var c = Q[i++]; on({ x: c }); if (i < Q.length) setTimeout(go, c.slice(0, 3) === '```' ? 420 : 34); else { on({ end: 1, subj: d ? d.s : '' }); ok(); } }, 1500); });
  }

  /* ---------- 共用畫面 ---------- */
  function theme(id) { var t = T[id], r = document.documentElement.style; ['c', 'd', 'l', 'm'].forEach(function (k) { r.setProperty('--' + k, t[k]); }); var m = $('meta[name=theme-color]'); if (m) m.content = t.c; }
  function stage(id, say, extra) {
    var t = T[id];
    return '<section class="stage" data-who="' + id + '"><div class="sc">' + TA.scene(id) + '</div><div class="pp">' + TA.bust(id) + '</div><p class="say" aria-live="polite">' + esc(say) + '</p>' + (extra || '') + '</section>';
  }
  function head(o) {
    var tch = S.me && S.me.role === 'teacher';
    return '<header class="hd">' + (o.home ? '<button type="button" class="hb" data-a="exit">' + IC.back + (EMBED ? '回去練習' : '首頁') + '</button>' : '<button type="button" class="hb" data-a="home">' + IC.back + '問別題</button>')
      + '<h1>' + esc(o.t) + '</h1><span class="gr"></span>' + (API.demo() && tch ? '<span class="tag">示範模式</span>' : '')
      + (S.left != null && !tch && S.v !== 'closed' ? '<span class="lf"><i>今天</i>還能問 <b>' + S.left + '</b> 題</span>' : '')
      + (o.home && !API.demo() && S.v !== 'closed' ? '<button type="button" class="hb pl" data-a="list">' + IC.book + '<span><u>我</u>問過的</span></button>' : '') + (o.home && tch && !EMBED ? '<button type="button" class="hb pl" data-a="admin">老師後台</button>' : '') + '</header>';
  }
  function picks(act) { return TA.ORDER.filter(function (i) { return S.off.indexOf(i) < 0; }).map(function (i) { var t = T[i]; return '<button type="button" class="pk' + (i === S.who ? ' on' : '') + '" data-a="' + act + '" data-i="' + i + '" aria-pressed="' + (i === S.who) + '" style="--pc:' + t.c + ';--pm:' + t.m + '"><span class="ph">' + TA.head(i) + '</span><b>' + t.n + '</b></button>'; }).join(''); }

  /* ---------- 首頁：選老師＋丟題目 ---------- */
  function vHome() {
    var t = T[S.who], can = !!(S.text.trim() || S.img), none = S.left === 0 && S.me.role !== 'teacher';
    var ph = S.img ? '<div class="shot"><img src="' + S.img + '" alt="你要問的題目"><button type="button" data-a="noimg" aria-label="拿掉這張照片">' + IC.x + '</button></div>'
      : '<div class="up"><label class="big">' + IC.cam + '<b>拍題目</b><input type="file" accept="image/*" capture="environment" data-f></label><label>' + IC.pic + '<b>選照片</b><input type="file" accept="image/*" data-f></label></div>';
    var demo = API.demo() ? '<div class="sm"><h3>示範題目</h3>' + TD[S.who].map(function (q, i) { return '<button type="button" data-a="sample" data-i="' + i + '"><i>' + q.s + '</i>' + esc(q.q) + '</button>'; }).join('') + '</div>' : '';
    return head({ home: 1, t: 'AI 老師' }) + '<main class="home">' + stage(S.who, t.hi, '<div class="np"><h2>' + t.full + '</h2><p>' + t.era + '，最拿手' + t.good + '</p><p class="tg">' + t.tag + '</p></div><nav class="pks" aria-label="選一位老師">' + picks('who') + '</nav>')
      + '<section class="desk"><h2>哪一題不會？</h2>' + ph
      + '<textarea id="q" rows="3" maxlength="800" placeholder="' + (S.img ? '想補充什麼？例如：我只有第 3 題不會' : '也可以把題目打在這裡') + '" aria-label="題目或問題">' + esc(S.text) + '</textarea>'
      + '<div class="how" role="group" aria-label="想怎麼聽"><span>想怎麼聽</span>' + [['both', '白話＋圖解'], ['talk', '白話文'], ['pic', '多畫圖']].map(function (h) { return '<button type="button" data-a="how" data-i="' + h[0] + '" aria-pressed="' + (S.how === h[0]) + '">' + h[1] + '</button>'; }).join('') + '</div>'
      + (S.err ? '<p class="err" role="alert">' + esc(S.err) + '</p>' : '')
      + '<button type="button" class="ask" data-a="ask"' + (can && !none ? '' : ' disabled') + '>' + (none ? '今天的題數問完了，明天再來' : '請' + t.n + '老師教我') + '</button>' + demo
      + '<p class="nt">這是 AI 扮演的老師，有時候會講錯，記得再對一次課本。不要寫上自己的名字、電話和住址。' + '</p></section></main>';
  }

  /* ---------- 問答 ---------- */
  function vChat() {
    var th = S.th, m = th.ms, last = m[m.length - 1], fin = !th.busy && last && last.r === 'a', stop = th.n > S.follow;
    var h = '<div class="qc">' + (th.img ? '<img src="' + th.img + '" alt="你問的題目">' : '') + (m[0].t ? '<p>' + TF.rich(m[0].t) + '</p>' : '') + '</div>';
    m.slice(1).forEach(function (x, i) {
      if (x.r === 'u') h += '<div class="u">' + esc(x.act === 'again' ? (x.sw ? '請' + T[x.sw].n + '老師再講一次' : '我還是不懂，換個方法講') : x.act === 'quiz' ? '考我一題' : x.t) + '</div>';
      else h += '<article class="a' + (x.live ? ' live' : '') + '" data-k="' + (i + 1) + '" style="--ac:' + T[x.who || S.who].c + '"><header><span class="ph" style="--pm:' + T[x.who || S.who].m + '">' + TA.head(x.who || S.who) + '</span><b>' + T[x.who || S.who].full + '</b>' + (x.live || !voice() ? '' : '<button type="button" data-a="say" data-k="' + (i + 1) + '">' + (S.saying === i + 1 ? IC.stop + '停' : IC.vol + '唸給我聽') + '</button>') + '</header><div class="bd">' + body(x) + '</div></article>';
    });
    var bar = '';
    if (S.err) bar = '<div class="rb"><p class="err" role="alert">' + esc(S.err) + '</p><button type="button" class="go" data-a="retry">' + IC.re + '再試一次</button></div>';
    else if (fin && stop) bar = '<div class="rb"><p>這一題已經問了很多次，拿去問補習班的老師，會更快懂喔！</p><button type="button" class="go" data-a="home">問別題</button></div>';
    else if (fin) bar = '<div class="rb">' + (th.ok ? '' : '<button type="button" class="go" data-a="got">' + IC.ok + '我懂了！</button>') + '<button type="button" data-a="again">' + IC.re + '還是不懂，換個講法</button><button type="button" data-a="quiz">' + IC.pen + '考我一題</button><button type="button" data-a="swap">' + IC.swap + '換老師講</button>' + (th.ok ? '<button type="button" class="go" data-a="home">問下一題</button>' : '') + '</div><form class="fu"><input id="f" maxlength="400" autocomplete="off" enterkeyhint="send" placeholder="哪裡不懂？打字問我" aria-label="繼續問"><button aria-label="送出">' + IC.send + '</button></form>';
    return head({ t: th.subj ? th.subj + '題' : '這一題' }) + '<main class="chat">' + stage(S.who, S.say) + '<section class="talk"><div class="sc2" id="sc"><div class="in">' + h + (low() ? bar.slice(0, cutAt(bar)) : '') + '</div></div><div class="bar">' + (low() ? bar.slice(cutAt(bar)) : bar) + '</div></section></main>';
  }
  /* 手機畫面矮：四個按鈕放在回答的最後面，下面只留打字的地方，才有空間看內容 */
  function low() { return innerHeight < 700 || innerWidth < 561; }
  function cutAt(b) { var i = b.indexOf('<form'); return i < 0 ? (S.err ? 0 : b.length) : i; }
  function body(x) {
    var h = TF.reply(x.t, !x.live); if (x.live && !x.t) return '<p class="wt"><i></i><i></i><i></i></p>';
    if (!x.live) { if (x.cut) h += '<p class="wn">話太長被切斷了。可以按「換個講法」，請老師講短一點。</p>'; else { var b = TF.check(x.t); if (b.length) h += '<div class="wn"><p>小心！這一行好像算錯了：<b>' + TF.rich(b[0]) + '</b></p><button type="button" data-a="fix" data-t="' + esc(b[0]) + '">請老師重算</button></div>'; } }
    return h;
  }
  function vList() {
    var L2 = S.list; return head({ t: '我問過的題目' }).replace('問別題', '回去') + '<main class="ls">' + (L2 === null ? '<div class="boot"><i class="spin"></i></div>' : L2.length ? '<ul>' + L2.map(function (x) { var t = T[x.who] || T.liu; return '<li><button type="button" data-a="open" data-i="' + esc(x.id) + '"><span class="ph" style="--pm:' + t.m + '">' + TA.head(T[x.who] ? x.who : 'liu') + '</span><span class="tt"><b>' + (x.q ? esc(x.q) : '（用照片問的題目）') + '</b><small>' + [x.subj, S.when(x.at), x.ok ? '已經懂了' : ''].filter(Boolean).join('・') + '</small></span>' + (x.pic ? IC.pic : '') + '</button></li>'; }).join('') + '</ul>' : '<div class="em"><p>還沒有問過題目。</p><button type="button" class="ask" data-a="home">去問第一題</button></div>') + '</main>';
  }
  S.when = function (t) { var d = new Date(t), n = new Date(), p = function (x) { return ('0' + x).slice(-2); }, hm = p(d.getHours()) + ':' + p(d.getMinutes()); return d.toDateString() === n.toDateString() ? '今天 ' + hm : (d.getMonth() + 1) + '/' + d.getDate() + ' ' + hm; };
  function vClosed() { return head({ home: 1, t: 'AI 老師' }) + '<main class="cl">' + stage('liu', S.err || '再等一下下，老師打開以後，就可以來問我了。') + '</main>'; }

  function paint(keep) {
    theme(S.who); var sc = $('#sc'), y = sc && keep ? sc.scrollTop : null, fv = $('#f') ? $('#f').value : '';
    app.className = 'v-' + S.v + (S.mood ? ' is-' + S.mood : '') + (EMBED ? ' emb' : '');
    app.innerHTML = S.v === 'home' ? vHome() : S.v === 'chat' ? vChat() : S.v === 'list' ? vList() : S.v === 'admin' ? window.TUTADMIN.view() : vClosed();
    if (S.sheet === 'swap') app.insertAdjacentHTML('beforeend', '<div class="sh" data-a="nosh"><div class="sb" role="dialog" aria-modal="true" aria-label="換一位老師"><h2>換誰來講？</h2><div class="pks">' + picks('swto') + '</div></div></div>');
    if (y != null && $('#sc')) $('#sc').scrollTop = y; if (keep && $('#f')) $('#f').value = fv;
  }
  S.paint = paint;
  function mood(m, say) { S.mood = m; S.say = say; app.className = 'v-' + S.v + (m ? ' is-' + m : '') + (EMBED ? ' emb' : ''); var p = $('.stage .say'); if (p) p.textContent = say; }
  function go(v) { hush(); S.v = v; S.err = ''; S.sheet = ''; S.mood = ''; paint(); window.scrollTo(0, 0); }

  /* 送出：new＝新的一題；其他是追問 */
  function ask(o) {
    var th = S.th, who = S.who, b = { who: who, how: S.how, text: o.text || '', act: o.act || '' };
    if (th && th.busy) return; hush();
    if (o.fresh) { th = S.th = { id: '', img: S.img, ms: [{ r: 'u', t: S.text.trim() }], n: 0, busy: true }; b.text = S.text.trim(); if (S.img) b.img = S.img; S.v = 'chat'; }
    else { b.id = th.id; if (!o.retry) th.ms.push({ r: 'u', t: b.text, act: b.act, sw: o.sw }); }
    if (!th.id) { delete b.id; if (o.retry) { b.text = th.ms[0].t; b.act = ''; if (th.img) b.img = th.img; } }
    th.req = o; th.busy = true; th.ok = false; S.err = ''; S.sheet = ''; var x = { r: 'a', t: '', who: who, live: true }; th.ms.push(x); mood('think', L[who].think); paint(); bottom();
    var due = 0, raf = function () { due = 0; if (S.th !== th || S.v !== 'chat') return; var a = app.querySelector('.a.live .bd'); if (!a) return; var sc = $('#sc'), near = sc.scrollHeight - sc.scrollTop - sc.clientHeight < 140; a.innerHTML = body(x); if (near && !th.hold) follow(); };
    var on = function (e) { if (S.th !== th) return; if (e.id) { th.id = e.id; } if (e.x) { if (!x.t) mood('talk', b.act === 'quiz' ? L[who].quiz : L[who].talk); x.t += e.x; if (!due) due = setTimeout(raf, 70); } if (e.end) { x.cut = e.cutoff; if (e.subj && SUBJ[e.subj]) th.subj = e.subj; } };
    (API.demo() ? fake(b, on) : API.ask(b, on)).then(function () { clearTimeout(due); x.live = false; th.busy = false; th.n++; if (o.fresh) { S.text = ''; S.img = ''; } if (S.th !== th || S.v !== 'chat') return; mood('', b.act === 'quiz' ? L[who].quiz : L[who].done); paint(true); })
      .catch(function (e) { clearTimeout(due); th.busy = false; th.ms.pop(); if (S.th !== th || S.v !== 'chat') return; S.err = (e && e.msg) || '連不上網路，請檢查 Wi-Fi 再試一次。';
        if (e && (e.err === 'limit' || e.err === 'closed') && o.fresh) { S.th = null; S.v = 'home'; if (e.err === 'limit') S.left = 0; }
        if (o.fresh && S.th) th.id = ''; mood('', '咦，剛剛斷掉了。'); paint(true); bottom(); });
  }
  function bottom() { var s = $('#sc'); if (s) s.scrollTop = s.scrollHeight; }
  /* 回答變長時：先跟著捲，捲到這一則的開頭到最上面就停，讓學生從頭看 */
  function follow() { var s = $('#sc'), a = app.querySelector('.a.live'); if (!s || !a) return; var top = a.offsetTop - 10; s.scrollTop = Math.min(s.scrollHeight - s.clientHeight, Math.max(s.scrollTop, top)); }

  /* ---------- 唸出來：只用臺灣口音，沒有就不出現按鈕 ---------- */
  var VC = null; function voices() { try { VC = (speechSynthesis.getVoices() || []).filter(function (v) { return /^(zh[-_]TW|cmn[-_]Hant[-_]TW)/i.test(v.lang); })[0] || null; } catch (e) { VC = null; } }
  function voice() { return !!VC; }
  try { voices(); speechSynthesis.onvoiceschanged = function () { var h = !!VC; voices(); if (!h && VC && S.v === 'chat' && S.th && !S.th.busy) paint(true); }; } catch (e) { }
  function hush() { S.saying = 0; try { speechSynthesis.cancel(); } catch (e) { } }
  function read(k) { var on = S.saying === k; hush(); if (on) return paint(true); var t = S.th.ms[k].t.replace(/```[\s\S]*?```/g, '。請看圖。').replace(/\*\*/g, '').replace(/(\d+)又(\d+)\/(\d+)/g, '$1又$3分之$2').replace(/(\d+)\/(\d+)/g, '$2分之$1').replace(/＋|\+/g, '加').replace(/×/g, '乘').replace(/÷/g, '除以').replace(/＝|=/g, '等於').replace(/－|−/g, '減'), P = t.split(/\n+/).filter(function (s) { return s.trim(); }); S.saying = k; P.forEach(function (s, i) { var u = new SpeechSynthesisUtterance(s); u.voice = VC; u.lang = VC.lang; u.rate = .95; if (i === P.length - 1) u.onend = function () { if (S.saying === k) { S.saying = 0; if (S.v === 'chat') paint(true); } }; speechSynthesis.speak(u); }); paint(true); }

  /* ---------- 操作 ---------- */
  function shot(f, el) { el.value = ''; if (!f) return; S.err = ''; TC.open(f).then(function (d) { if (d === 'again') { var i = app.querySelector('[data-f]'); if (i) i.click(); return; } if (d) { S.img = d; paint(); } }).catch(function () { S.err = '這張照片打不開，請重拍一張，或截圖後再選一次。'; paint(); }); }
  document.addEventListener('change', function (e) { if (e.target.matches('[data-f]')) shot(e.target.files[0], e.target); });
  document.addEventListener('input', function (e) { if (e.target.id === 'q') { S.text = e.target.value; var b = $('.ask'); if (b && !(S.left === 0 && S.me.role !== 'teacher')) b.disabled = !(S.text.trim() || S.img); } });
  document.addEventListener('submit', function (e) { if (!e.target.matches('.fu')) return; e.preventDefault(); var v = $('#f').value.trim(); if (v) { $('#f').blur(); ask({ text: v }); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && S.sheet) { S.sheet = ''; paint(true); } });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a]'); if (!b || !app.contains(b)) return; var a = b.dataset.a, i = b.dataset.i;
    if (a === 'nosh') { if (e.target === b) { S.sheet = ''; paint(true); } }
    else if (a === 'exit') { if (EMBED) parent.postMessage({ tut: 1, ev: 'quit' }, location.origin); else location.href = '../'; }
    else if (a === 'home') { S.th = null; go('home'); }
    else if (a === 'who') { if (i === S.who) return; S.who = i; ls('tut-who', i); paint(); var n = $('.pk.on'); if (n) n.focus({ preventScroll: true }); }
    else if (a === 'how') { S.how = i; ls('tut-how', i); app.querySelectorAll('.how button').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.i === i); }); }
    else if (a === 'noimg') { S.img = ''; paint(); }
    else if (a === 'sample') { S.text = TD[S.who][i].q; S.img = ''; ask({ fresh: 1 }); }
    else if (a === 'ask') ask({ fresh: 1 });
    else if (a === 'retry') ask(Object.assign({}, S.th.req, { fresh: 0, retry: 1 }));
    else if (a === 'got') { S.th.ok = true; if (!API.demo()) API.post('/ok', { id: S.th.id }).catch(function () { }); S.mood = 'happy'; S.say = L[S.who].happy; paint(true); }
    else if (a === 'again' || a === 'quiz') ask({ act: a });
    else if (a === 'fix') ask({ text: '你剛剛寫的「' + b.dataset.t + '」好像算錯了，請重新算一次，再講給我聽。' });
    else if (a === 'swap') { S.sheet = 'swap'; paint(true); var f = $('.sh .pk'); if (f) f.focus(); }
    else if (a === 'swto') { S.who = i; ls('tut-who', i); if (S.th.demo != null && S.th.demo > 0) S.th.demo = null; ask({ act: 'again', sw: i }); }
    else if (a === 'say') read(+b.dataset.k);
    else if (a === 'list') { S.list = null; go('list'); API.get('/me').then(function (d) { S.left = d.left; S.list = d.list; }).catch(function () { S.list = []; }).then(function () { if (S.v === 'list') paint(); }); }
    else if (a === 'open') { b.disabled = true; API.get('/thread?id=' + encodeURIComponent(i)).then(function (d) { if (T[d.t.who]) S.who = d.t.who; S.th = { id: d.t.id, img: d.img, subj: SUBJ[d.t.subj] ? d.t.subj : '', n: d.t.n, ok: !!d.t.ok, ms: d.ms.map(function (m) { return { r: m.r, t: m.t, act: m.act, who: d.t.who }; }) }; go('chat'); S.say = '要不要再複習一次？'; paint(); }).catch(function (x) { b.disabled = false; alert(x.msg || '打不開，請再試一次。'); }); }
    else if (window.TUTADMIN && TUTADMIN.act) TUTADMIN.act(a, b, e);
  });

  /* ---------- 開始 ---------- */
  S.load = function () {
    S.err = ''; return A.raw().doc('tut_cfg/main').get().then(function (s) { var d = s.exists ? s.data() : {}; S.cfg = d._uid ? {} : d; }).catch(function () { S.cfg = {}; }).then(function () {
      if (API.demo()) return; return API.get('/me').then(function (d) { S.left = d.left; S.perDay = d.perDay; S.off = d.off || []; S.follow = d.follow; S.list = d.list; if (S.off.indexOf(S.who) >= 0) S.who = TA.ORDER.filter(function (i) { return S.off.indexOf(i) < 0; })[0]; }).catch(function (e) { S.down = (e && e.msg) || '連不上 AI 老師，請檢查網路後重新整理。'; });
    });
  };
  window.TUT = S;
  A.boot().then(function (ok) {
    if (!ok) { app.innerHTML = '<div class="boot"><p>現在連不上，請檢查網路後重新整理。</p></div>'; return; }
    S.me = A.me;
    try { var p = JSON.parse(sessionStorage.getItem('ar-ask') || 'null'); sessionStorage.removeItem('ar-ask'); if (p && p.q) S.text = String(p.q).slice(0, 800); } catch (e) { }
    return S.load().then(function () { var t = S.me.role === 'teacher'; S.v = !t && (API.demo() || !S.cfg.open || S.down) ? 'closed' : 'home'; if (S.down) S.err = S.down; if (t && /[?&]admin=1/.test(location.search)) { S.v = 'admin'; TUTADMIN.start(); } paint(); });
  });
})();
