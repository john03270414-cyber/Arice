/* 教室畫面：老師、學生、老師的手寫板共用同一套版面，差別只在按鈕和權限 */
(function () {
  'use strict';
  var LV = window.LV, $ = LV.$, el = LV.el, esc = LV.esc, I = LV.icon;
  var TOOLS = [['sel', 'sel', '選取'], ['pen', 'pen', '筆'], ['hl', 'hl', '螢光筆'], ['er', 'er', '橡皮擦'], ['shape', 'shape', '圖形'], ['text', 'text', '打字'], ['laser', 'laser', '雷射筆']];
  var SHP = [['ln', 'ln', '直線'], ['ar', 'ar', '箭頭'], ['rc', 'rc', '方形'], ['el', 'el', '圓形']], CN = ['黑', '紅', '藍', '綠', '橘', '紫'], HN = ['黃', '粉紅', '藍', '綠', '橘', '紫'];
  var SEG = { '看到這句': '看到這句，想到', '解題步驟': '解題步驟', '答': '答案', '易錯': '易錯' };

  /* o: {role:'t'|'s'|'pad', lesson, sess, cfg, media:{v,a}, rec:bool, board?, onExit(reason)} */
  LV.Room = function (o) {
    var T = o.role === 't', PAD = o.role === 'pad', ST = o.role === 's', TEACH = T || PAD, R = { o: o }, dead = false, offs = [], timers = [];
    var stage = 'board', chat = [], muted = {}, chatOn = true, drawer = '', unread = 0, up = '', names = {}, hands = [], lockMic = false, myPen = false, t0 = o.t0 || Date.now(), tiles = {}, qused = {};
    var tname = (o.cfg && o.cfg.tname) || '老師';
    document.documentElement.classList.add('inroom');
    var root = el('<div class="room ' + (T ? 'is-t' : PAD ? 'is-pad' : 'is-s') + '">'
      + '<header class="rtop"><div class="ttl"><b></b><span class="livechip"><i></i><em class="clk">0:00</em></span><span class="net" hidden></span></div><div class="ink" role="toolbar" aria-label="顏色和粗細"></div><div class="rt-r"></div></header>'
      + '<div class="rbody"><nav class="rail" aria-label="白板工具"></nav><main class="stg"><div class="bwrap"></div><div class="vbig" hidden><video playsinline autoplay muted></video><img alt="" hidden><p></p></div><div class="fcard" hidden></div><div class="selbar" hidden></div><div class="hint" hidden></div></main><div class="qbar" hidden></div><section class="tiles" aria-label="視訊"></section><aside class="drawer" hidden></aside></div>'
      + '<footer class="rbot"></footer></div>');
    document.body.appendChild(root);
    $('.ttl b', root).textContent = o.lesson.title || '數學課';
    var bw = $('.bwrap', root), vbig = $('.vbig', root), vv = $('video', vbig), rail = $('.rail', root), ink = $('.ink', root), tilesEl = $('.tiles', root), dr = $('.drawer', root), bot = $('.rbot', root), qbar = $('.qbar', root), fcard = $('.fcard', root), selbar = $('.selbar', root), hintEl = $('.hint', root);
    function every(ms, f) { var t = setInterval(f, ms); timers.push(t); return t; }

    /* ================= 白板 ================= */
    var B = R.board = LV.Board(bw, {
      edit: TEACH, by: ST ? LV.me.sid : 't', nameOf: function (id) { return names[id] || (id === 't' ? '' : '同學'); },
      onOps: function (ops) { out(ops); }, onLaser: function (x, y) { if (T) { hub.castLaser({ x: x, y: y, by: 't' }); if (rec) rec.ops([{ o: 'l', x: x, y: y }]); } else if (peer) peer.sendLaser({ x: x, y: y }); },
      onSel: showSel, onSelMove: placeSel, onPages: pagesUi, onHist: function (u, r) { hs = [u, r]; histUi(); }, onText: textBox,
      onPen: function () { if (TEACH) LV.toast('偵測到觸控筆：之後手掌碰到不會畫線'); }
    });
    var hs; function histUi() { LV.$$('[data-undo]', root).forEach(function (b) { b.disabled = !hs || !hs[0]; }); LV.$$('[data-redo]', root).forEach(function (b) { b.disabled = !hs || !hs[1]; }); }
    function out(ops) { if (T) commit(ops, ''); else if (peer) peer.send({ t: 'ops', o: ops }); }

    /* ================= 老師端核心 ================= */
    var hub = null, rec = null, saver = null, relay = null, peer = null, relayOff = null, att = {};
    function commit(ops, from) { seq++; if (rec) rec.ops(ops); saver.mark(ops); if (ops.some(function (x) { return /^pg/.test(x.o); })) { clearTimeout(soon); soon = setTimeout(function () { if (!dead) saver.save(); }, 2000); } var m = { t: 'ops', o: ops }; hub.cast(m, from); relay.push(m); }
    function cast(m, ex) { hub.cast(m, ex); relay.push(m); }
    function initMsg(p, light) { var m = { t: 'init', title: o.lesson.title, t0: t0, now: Date.now(), stage: stage, chat: chat.slice(-60), chatOn: chatOn, up: up, upName: up && hub.peers[up] ? hub.peers[up].name : '', lock: lockMic, pen: !!p.pen, muted: !!muted[p.sid], wall: hub.useWall, tname: tname }; if (!light) m.board = B.doc.dump(); return m; }
    function sidOf(id) { var p = hub.peers[id]; return p ? p.sid : id; }

    if (T) {
      saver = LV.Saver(o.lesson.id, B.doc); relay = LV.Relay(o.sess, saver);
      B.load(o.board); if (o.board && o.board.parts) saver.setParts(o.board.parts); saver.all(); saver.save();
      hub = R.hub = LV.Hub({ sess: o.sess, cfg: o.cfg, deny: function (m) { return kicked[m.sid]; } }); var kicked = {};
      hub.local.face = o.media.v || null; hub.local.mic = o.media.a || null; hub.useWall = !!(o.cfg && o.cfg.wall);
      if (o.rec) { rec = LV.Recorder(o.lesson.id, t0, o.recMeta); rec.ops([{ o: 'init', d: B.doc.dump(), st: 'board' }]); if (o.media.a) rec.audio(o.media.a); rec.onParts = relay.parts; }
      hub.on('join', function (p) { if (p.role === 's') { names[p.sid] = p.name; var a = att[p.sid] = att[p.sid] || { name: p.name, first: Date.now(), secs: 0, hand: 0, up: 0 }; void a; LV.toast(p.name + ' 進教室了'); } else LV.toast(p.role === 'pad' ? '手寫板連上了' : '拍板鏡頭連上了', 'ok'); drawTiles(); relayState(); });
      hub.on('leave', function (p) { if (dead) return; if (p.role === 's') LV.toast(p.name + ' 離開了'); if (up === p.id) setUp(''); dropHand(p.id); drawTiles(); relayState(); if (p.role === 'cam' && stage === 'cam' && !hub.stageTrack()) setStage('board'); else stageVideo(); });
      hub.on('change', function (p) { paintTile(p.id); if (p.role === 'pad') { padUi(); if (p.ok && padSh) { padSh.close(); padSh = null; } } relayState(); if (p.role === 'cam') { hub.route(); stageVideo(); } });
      hub.on('media', function (p) { bindTile(p); if (p.role === 'cam') { hub.route(); stageVideo(); } });
      hub.on('open', function (p) { hub.send(p, initMsg(p)); if (p.role === 'cam') { hub.route(); setTimeout(stageVideo, 300); if (stage !== 'cam') LV.toast('按下面的「實物」就會切到這支鏡頭', '', 5000); } if (up === p.id) hub.route(); });
      hub.on('msg', fromPeer);
      hub.on('laser', function (p, m) { if (p.role !== 'pad' && !p.pen) return; var by = p.role === 'pad' ? 't' : p.sid; B.laserAt(by, m.x, m.y); hub.castLaser({ x: m.x, y: m.y, by: by }, p.id); if (rec) rec.ops([{ o: 'l', x: m.x, y: m.y, by: by }]); });
      hub.start();
      offs.push(LV.col('up').where('sess', '==', o.sess).onSnapshot(function (q) { q.docChanges().forEach(function (c) { if (c.type === 'removed') return; var d = c.doc.data(), p = hub.peers[c.doc.id]; if (!p || !d.m) return; d.m.forEach(function (m) { if (m.i > (p.upi || 0)) { p.upi = m.i; try { fromPeer(p, JSON.parse(m.j)); } catch (e) {} } }); }); }, function (e) { console.warn('up', e); }));
      every(12000, function () { saver.save(); }); every(8000, keepLater); every(25000, function () { if (rec) rec.flush(); });
      every(5000, function () { hub.list('s').forEach(function (p) { if ((p.ok || p.relay) && att[p.sid]) { att[p.sid].secs += 5; att[p.sid].last = Date.now(); } }); });
      every(30000, function () { if (saver.err) LV.toast('白板存檔失敗，正在重試。請確認網路。', 'bad', 5000); });
      every(8000, function () { if (stage === 'cam') shoot(); });
      offs.push(LV.ref('room/main').onSnapshot(function (s) { var d = LV.T(s); if (d && d.sess !== o.sess && !dead) { finish('dup'); } }));
      window.addEventListener('beforeunload', guard); document.addEventListener('visibilitychange', flushHide); window.addEventListener('pagehide', flushHide);
      if (hub.useWall) startWall();
      every(160, levels);
    }
    function guard(e) { if (dead) return; e.preventDefault(); e.returnValue = ''; }
    function flushHide(e) { if (T && !dead && (document.hidden || (e && e.type === 'pagehide'))) { keep(); saver.save(); if (rec) rec.flush(); } }
    /* 這台裝置自己也留一份：關掉分頁或當機時，網路上那份可能還沒存完 */
    var kept = 0; function keepLater() { if (kept === seq) return; if (window.requestIdleCallback) requestIdleCallback(function () { if (!dead) keep(); }, { timeout: 4000 }); else keep(); }
    function keep() { if (kept === seq) return; kept = seq; LV.ls('bk', JSON.stringify({ l: o.lesson.id, at: Date.now(), d: B.doc.dump() })); }
    var seq = 0, soon = 0;
    var hadRelay = {}, dry = null;
    function relayState() { var l = hub.list('s').filter(function (p) { return p.relay && !p.ok; }); relay.set(l.length > 0); if (!rec && relay.on && !dry) { dry = LV.Recorder(o.lesson.id, t0, null, true); dry.onParts = relay.parts; } if (dry) { var dt = relay.on && o.media.a ? o.media.a : null; if (dry._t !== dt) { dry._t = dt; dry.audio(dt); } } hub.list('s').forEach(function (p) { if (p.ok) delete hadRelay[p.id]; }); l.forEach(function (p) { if (hadRelay[p.id]) return; hadRelay[p.id] = 1; relay.push(Object.assign(initMsg(p, true), { to: p.id })); relay.sync().then(function () { relay.push({ t: 'resync', to: p.id }); }); }); }
    function fromPeer(p, m) {
      if (p.role === 'pad') {
        if (m.t === 'ops') { B.apply(m.o); commit(m.o, p.id); } else if (m.t === 'stage') setStage(m.v); return;
      }
      if (m.t === 'st') { var was = p.st.hand; p.st = { cam: !!m.cam, mic: !!m.mic, hand: m.hand ? was || Date.now() : 0, away: !!m.away }; if (p.st.hand && !was) { hands.push(p.id); if (att[p.sid]) att[p.sid].hand++; LV.toast('✋ ' + p.name + ' 舉手', 'ok'); ding(); } if (!p.st.hand && was) dropHand(p.id); paintTile(p.id); if (drawer === 'ppl') drawDrawer(); if (up === p.id) hub.route(); }
      else if (m.t === 'chat') { if (!chatOn || muted[p.sid]) return; var tx = String(m.x || '').slice(0, 100).trim(), n = Date.now(); if (!tx || n - (p.lastChat || 0) < 700) return; p.lastChat = n; addChat({ id: LV.rid(6), by: p.sid, n: p.name, x: tx, at: n }, true); }
      else if (m.t === 'ops') { if (!p.pen) return; var pg = B.doc.cur, pre = p.sid + '.', ok = (m.o || []).filter(function (x) { if (x.p !== pg) return false; if (x.o === 's') { x.by = p.sid; return String(x.id).indexOf(pre) === 0; } if (x.o === 'a' || x.o === 'e') return String(x.id).indexOf(pre) === 0; if (x.o === 'x') return x.ids.every(function (i) { return i.indexOf(pre) === 0; }); if (x.o === 'i') { x.it.by = p.sid; return x.it.id.indexOf(pre) === 0 && /^(p|h|ln|ar|rc|el)$/.test(x.it.k); } return false; }); if (!ok.length) return; B.apply(ok); commit(ok, p.id); }
    }
    function dropHand(id) { hands = hands.filter(function (x) { return x !== id; }); }
    function ding() { try { var c = LV.Audio.ctx(), g = c.createGain(), t = c.currentTime; g.connect(c.destination); [880, 1175].forEach(function (f, i) { var s = c.createOscillator(); s.frequency.value = f; s.connect(g); s.start(t + i * .09); s.stop(t + .26); }); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.09, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .26); } catch (e) {} }
    function shoot() { if (!rec && !relay.on) return; if (!vv.videoWidth) return; var c = document.createElement('canvas'), k = Math.min(1, 1100 / vv.videoWidth); c.width = Math.round(vv.videoWidth * k); c.height = Math.round(vv.videoHeight * k); c.getContext('2d').drawImage(vv, 0, 0, c.width, c.height); LV.toJpeg(c, .62).then(function (b) { if (rec) rec.shot(b); }).catch(function () {}); }

    /* ================= 學生端／手寫板核心 ================= */
    var me = { cam: !!(o.media && o.media.v), mic: !!(o.media && o.media.a && o.media.a.enabled), hand: false }, upSeq = 0, upBox = [], clockOff = 0, hello = false;
    function tell(m) { if (T) return; if (peer.send(m)) return; if (peer.state === 'relay') { upBox.push({ i: ++upSeq + Math.floor(t0 / 1e3) * 1000 % 1e12, j: JSON.stringify(m) }); upBox = upBox.slice(-6); LV.put('up/' + peer.o.id, { sess: peer.o.sess, m: upBox }).catch(function () {}); } }
    function sendSt() { if (ST) tell({ t: 'st', cam: me.cam, mic: me.mic, hand: me.hand, away: document.hidden }); }
    if (!T) {
      peer = R.peer = LV.Peer({ id: ST ? LV.me.sid + '_' + LV.rid(4) : 't_' + LV.rid(6), sess: o.sess, role: ST ? 's' : 'pad', cfg: o.cfg });
      if (ST) { peer.tracks[0] = o.media.v || null; peer.tracks[1] = o.media.a || null; }
      peer.on('state', function (s) {
        net(s); botUi(); if (s === 'on') { if (relayOff) { relayOff(); relayOff = null; } sendSt(); }
        if (s === 'relay' && !relayOff) { relayOff = LV.RelayIn(o.lesson.id, peer.o.sess, function (m) { if (m.t === 'board') { B.load(m.d); return; } if (m.to && m.to !== peer.o.id) return; fromHub(m); }); setTimeout(sendSt, 1500); }
      });
      peer.on('track', function (i, t) { rx[i] = t; bindRx(); });
      peer.on('msg', fromHub); peer.on('laser', function (m) { B.laserAt(m.by || 't', m.x, m.y); });
      peer.on('no', function () { finish('kicked'); });
      document.addEventListener('visibilitychange', sendSt);
      net('wait'); peer.start();
    }
    var rx = {};
    function fromHub(m) {
      if (m.t === 'ops') { if (myPen && ST) { var mine = LV.me.sid + '.'; m.o = m.o.filter(function (x) { return !(x.id && String(x.id).indexOf(mine) === 0 && (x.o === 's' || x.o === 'a' || x.o === 'e')); }); } B.apply(m.o); }
      else if (m.t === 'init') { hello = true; clockOff = Date.now() - m.now; t0 = m.t0 + clockOff; o.lesson.title = m.title; $('.ttl b', root).textContent = m.title || '數學課'; tname = m.tname || tname; if (m.board) { var z = B.view; B.load(m.board); void z; } chat = m.chat || []; chatOn = m.chatOn; lockMic = m.lock; up = m.up; names[up] = m.upName; muted.me = m.muted; setPen(m.pen); setStage(m.stage, true); wallOn = m.wall; if (up === peer.o.id) meUp(true); drawDrawer(); drawTiles(); botUi(); }
      else if (m.t === 'chat') addChat(m.c); else if (m.t === 'unchat') { chat = chat.filter(function (c) { return c.id !== m.id; }); drawDrawer(); }
      else if (m.t === 'chaton') { chatOn = m.v; drawDrawer(); } else if (m.t === 'stage') setStage(m.v, true);
      else if (m.t === 'up') { var was = up === peer.o.id; up = m.id; names[up] = m.name; if (up === peer.o.id) meUp(true); else if (was) { meUp(false); LV.toast('老師請你回座位囉，謝謝你'); } drawTiles(); botUi(); }
      else if (m.t === 'mute') { if (me.mic) { setMic(false); LV.toast('老師幫大家關掉麥克風了'); } }
      else if (m.t === 'lock') { lockMic = m.v; if (m.v && me.mic && up !== peer.o.id) { setMic(false); LV.toast('老師先關掉麥克風，要說話請舉手'); } botUi(); }
      else if (m.t === 'camoff') { if (me.cam) { setCam(false); LV.toast('老師幫你關掉鏡頭了'); } } else if (m.t === 'pen') setPen(m.v, true); else if (m.t === 'handdown') { me.hand = false; sendSt(); botUi(); drawTiles(); }
      else if (m.t === 'muted') { muted.me = m.v; drawDrawer(); LV.toast(m.v ? '老師先請你暫停留言' : '你可以留言了'); } else if (m.t === 'wall') { wallOn = m.v; drawTiles(); }
      else if (m.t === 'bye') finish(m.why || 'kicked'); else if (m.t === 'end') finish('end');
    }
    var wallOn = false;
    function meUp(v) { if (!v) return; hint('老師請你上台！打開麥克風說說看', me.mic ? null : ['開麥克風', function () { setMic(true); }], 9000); }
    function setPen(v, say) { if (!ST) return; var ch = myPen !== v; myPen = v; B.setEdit(v); if (v) B.setTool('pen'); root.classList.toggle('canpen', v); railUi(); inkUi(); layout(); if (say && ch) LV.toast(v ? '你可以在白板上寫字了' : '寫字功能關掉了', 'ok'); }
    function net(s) { var n = $('.net', root); n.hidden = s === 'on'; n.className = 'net ' + s; n.innerHTML = s === 'relay' ? I('nowifi', 16) + '備援模式' : s === 'wait' ? '<i class="spin"></i>' + (hello ? '重新連線中…' : '連線中…') : ''; if (s === 'relay') LV.toast('這個網路連不到視訊，先用備援模式：看得到白板、聽得到老師，也可以留言。', '', 7000); }

    /* ================= 版面 ================= */
    var mode = '', sharp = false;
    function layout() {
      if (dead) return; var W = root.clientWidth, Hh = root.clientHeight, top = $('.rtop', root).offsetHeight, bo = bot.offsetHeight, tall = W < 900 && Hh > W * 1.05, body = $('.rbody', root); root.classList.toggle('tall', tall); root.classList.toggle('short', Hh < 480);
      top = $('.rtop', root).offsetHeight; bo = bot.offsetHeight; var showRail = TEACH || myPen; rail.hidden = !showRail; var rw = showRail && !tall ? rail.offsetWidth || 56 : 0, rh = showRail && tall ? 52 : 0, dockable = W >= 900, dw = drawer && dockable ? 320 : 0, H = Hh - top - bo - rh, A = W - rw - dw, qh = qbar.hidden ? 0 : 46, n = tileCount(), M;
      if (tall) { var bh = Math.min(A * 9 / 16, H * .7); M = { d: 'col', b: [A, bh], t: [A, Math.min(118, Math.max(84, H - bh - qh - (drawer ? 170 : 0)))] }; }
      else {
        var sw = n ? (Hh < 480 ? 132 : W < 1100 ? 170 : 210) : 0, sh = n ? (Hh < 480 ? 0 : 118) : 0;
        var r = Math.min(A - sw, (H - qh) * 16 / 9), b = sh || !n ? Math.min(A, (H - sh - qh) * 16 / 9) : 0; M = b > r + 6 ? { d: 'col', b: [b, b * 9 / 16], t: [A, H - qh - b * 9 / 16] } : { d: 'row', b: [r, r * 9 / 16], t: [A - r, H] };
        if (M.d === 'col') M.t[1] = Math.min(M.t[1], 190); if (M.d === 'row') M.t[0] = Math.min(M.t[0], 300);
      }
      body.style.height = (Hh - top - bo) + 'px'; body.dataset.d = M.d; var s = root.style; s.setProperty('--bw', Math.floor(M.b[0]) + 'px'); s.setProperty('--bh', Math.floor(M.b[1]) + 'px'); s.setProperty('--tw', Math.floor(M.t[0]) + 'px'); s.setProperty('--th', Math.floor(M.t[1]) + 'px'); s.setProperty('--top', top + 'px'); s.setProperty('--bot', bo + 'px'); s.setProperty('--rw', rw + 'px'); s.setProperty('--rh', rh + 'px'); root.classList.toggle('dock', !!dw); root.classList.toggle('over', !!drawer && !dw && !tall);
      if (mode !== M.d + (tall ? 't' : '')) mode = M.d + (tall ? 't' : ''); fitTiles(); B.fit(); placeSel();
    }
    function tileCount() { return T ? hub ? hub.list('s').length + 1 : 1 : PAD ? 0 : 2; }
    window.addEventListener('resize', layout); if (window.visualViewport) visualViewport.addEventListener('resize', layout);

    /* ================= 視訊格子 ================= */
    function mkTile(id, name, cls) { var t = el('<div class="tile ' + (cls || '') + '" data-id="' + esc(id) + '"><video playsinline autoplay muted></video><div class="av"></div><div class="nm"><span></span></div><div class="fl"></div><p class="wt" hidden></p></div>'); $('.nm span', t).textContent = name; $('.av', t).textContent = (name || '?').slice(-1); t.v = $('video', t); if (T && cls !== 'self') { t.tabIndex = 0; t.setAttribute('role', 'button'); t.setAttribute('aria-label', name + '，按下去有更多功能'); t.addEventListener('click', function () { menu(id); }); t.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); menu(id); } }); } return t; }
    function setV(v, track) { if (v._t === track) return; v._t = track || null; v.srcObject = track ? new MediaStream([track]) : null; if (track) { var p = v.play(); if (p) p.catch(function () {}); } }
    function drawTiles() {
      if (T) {
        var ids = { me: 1 }; if (!tiles.me) { tiles.me = mkTile('me', '我', 'self'); tilesEl.appendChild(tiles.me); }
        hub.list('s').forEach(function (p) { ids[p.id] = 1; if (!tiles[p.id]) { tiles[p.id] = mkTile(p.id, p.name); tiles[p.id].a = LV.Audio.el(); tiles[p.id].appendChild(tiles[p.id].a); tilesEl.appendChild(tiles[p.id]); bindTile(p); } paintTile(p.id); });
        Object.keys(tiles).forEach(function (k) { if (!ids[k]) { setV(tiles[k].v, null); if (tiles[k].a) LV.Audio.free(tiles[k].a); tiles[k].remove(); delete tiles[k]; } });
        setV(tiles.me.v, hub.local.face && me.cam ? hub.local.face : null); padUi(); tiles.me.classList.toggle('novid', !me.cam); $('.fl', tiles.me).innerHTML = me.mic ? '' : I('micoff', 16);
        var e = $('.empty', tilesEl), n = hub.list('s').length; if (!n && !e) tilesEl.appendChild(el('<p class="empty">學生進來會出現在這裡</p>')); if (n && e) e.remove(); $$n(n);
      } else if (ST) {
        if (!tiles.t) { tiles.t = mkTile('t', tname, 'teach'); tiles.m = mkTile('m', '同學', 'mate'); tiles.me = mkTile('me', '我', 'self'); tilesEl.appendChild(tiles.t); tilesEl.appendChild(tiles.m); tilesEl.appendChild(tiles.me); }
        $('.nm span', tiles.t).textContent = tname; var showMate = (up && up !== peer.o.id) || wallOn; tiles.m.hidden = !showMate; $('.nm span', tiles.m).textContent = up && up !== peer.o.id ? (names[up] || '同學') + ' 上台中' : '同學們'; tiles.m.classList.toggle('up', !!up && up !== peer.o.id);
        tiles.me.classList.toggle('novid', !me.cam); setV(tiles.me.v, me.cam ? o.media.v : null); tiles.me.classList.toggle('up', up === peer.o.id); $('.fl', tiles.me).innerHTML = (me.mic ? '' : I('micoff', 16)) + (me.hand ? '<b class="hd">✋</b>' : ''); bindRx();
      }
      camSay(); layout();
    }
    /* 自己的格子沒有影像時，一定要寫出原因，不能只有空白 */
    var blank = 0;
    function camSay() {
      var t = tiles.me, w = t && $('.wt', t); if (!w) return; var no = me.cam && !opening.v && !t.v.videoWidth; blank = no ? blank || Date.now() : 0;
      var s = opening.v ? '開鏡頭中…' : no && Date.now() - blank > 1500 ? '鏡頭沒有畫面' : ''; if (w.textContent !== s) w.textContent = s; w.hidden = !s;
    }
    function padUi() { var b = $('[data-a=pad]', topR); if (!b) return; var on = hub.list('pad').some(function (p) { return p.ok; }); b.classList.toggle('on', on); b.setAttribute('aria-label', on ? '平板已連上' : '用平板當手寫板'); $('span', b).textContent = on ? '平板已連上' : '平板寫字'; }
    function $$n(n) { LV.$$('[data-ppl]', root).forEach(function (b) { b.textContent = n; }); }
    function bindTile(p) { var t = tiles[p.id]; if (!t || !p.rx) return; setV(t.v, p.rx.v); if (t.a && t.a._t !== p.rx.a) { t.a._t = p.rx.a; t.a.srcObject = p.rx.a ? new MediaStream([p.rx.a]) : null; playA(t.a); } }
    function playA(a) { var q = a.play(); if (q) q.catch(function (e) { if (e && e.name === 'NotAllowedError') hint('點一下打開聲音', ['開聲音', function () { LV.$$('audio', root).forEach(function (x) { x.play().catch(function () {}); }); LV.Audio.ctx(); }]); }); }
    function paintTile(id) { var p = hub && hub.peers[id], t = tiles[id]; if (!p || !t) return; t.classList.toggle('novid', !p.st.cam || !p.ok); t.classList.toggle('off', !p.ok && !p.relay); t.classList.toggle('up', up === id); var h = hands.indexOf(id); $('.fl', t).innerHTML = (h >= 0 ? '<b class="hd">✋' + (hands.length > 1 ? h + 1 : '') + '</b>' : '') + (p.pen ? I('pen', 16) : '') + (p.st.mic && !p.lock ? '' : I('micoff', 16)) + (p.relay && !p.ok ? I('nowifi', 16) : ''); $('.nm span', t).textContent = p.name + (!p.ok && !p.relay ? '（連線中）' : p.st.away ? '（不在畫面）' : ''); }
    function levels() { if (!hub || document.hidden) return; hub.list('s').forEach(function (p) { var t = tiles[p.id]; if (t) t.classList.toggle('talk', p.ok && p.st.mic && !p.lock && hub.level(p) > .06); }); }
    function fitTiles() { var list = Object.keys(tiles).map(function (k) { return tiles[k]; }).filter(function (t) { return !t.hidden; }), n = list.length; if (!n) return; var w = tilesEl.clientWidth - 12, h = tilesEl.clientHeight - 12, best = 0, g = 6; for (var c = 1; c <= n; c++) { var r = Math.ceil(n / c), tw = Math.min((w - g * (c - 1)) / c, ((h - g * (r - 1)) / r) * 4 / 3); if (tw > best) best = tw; } var min = tall() ? 92 : 104; tilesEl.style.setProperty('--tile', Math.floor(Math.max(min, Math.min(best, 280))) + 'px'); }
    function tall() { return root.classList.contains('tall'); }
    var aud = {};
    function bindRx() { if (!ST) { if (PAD) stageVideo(); return; } if (tiles.t) { setV(tiles.t.v, rx[0]); setV(tiles.m.v, rx[3]); } [1, 4].forEach(function (i) { if (!rx[i]) return; var a = aud[i] || (aud[i] = root.appendChild(LV.Audio.el())); if (a._t !== rx[i]) { a._t = rx[i]; a.srcObject = new MediaStream([rx[i]]); playA(a); } }); [[0, 't'], [3, 'm']].forEach(function (z) { var tr = rx[z[0]], t = tiles[z[1]]; if (!tr || !t) return; var f = function () { t.classList.toggle('novid', tr.muted); }; tr.onmute = tr.onunmute = f; f(); }); stageVideo(); }
    /* 全班小格子：老師端合成一個畫面，再送給每個學生 */
    var wall = null;
    function startWall() { if (wall) return; var c = document.createElement('canvas'); c.width = 480; c.height = 360; var x = c.getContext('2d'); x.fillStyle = '#10201a'; x.fillRect(0, 0, 480, 360); if (!c.captureStream) { hub.useWall = false; LV.toast('這台裝置不支援同學互看，請用電腦或新一點的平板上課。', 'bad', 5000); return; } var s = c.captureStream(10), t = setInterval(function () { var l = hub.list('s').filter(function (p) { return p.ok; }), n = Math.max(1, l.length), k = Math.ceil(Math.sqrt(n)), rws = Math.ceil(n / k), w = 480 / k, h = 360 / rws; x.fillStyle = '#10201a'; x.fillRect(0, 0, 480, 360); l.forEach(function (p, i) { var v = tiles[p.id] && tiles[p.id].v, X = i % k * w, Y = Math.floor(i / k) * h; if (v && p.st.cam && v.videoWidth) { var z = Math.max(w / v.videoWidth, h / v.videoHeight), sw = w / z, sh2 = h / z; x.drawImage(v, (v.videoWidth - sw) / 2, (v.videoHeight - sh2) / 2, sw, sh2, X + 1, Y + 1, w - 2, h - 2); } x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(X + 1, Y + h - 25, w - 2, 24); x.fillStyle = '#fff'; x.font = '16px system-ui'; x.textAlign = 'center'; x.fillText(p.name, X + w / 2, Y + h - 7); }); }, 110); wall = { t: t, tr: s.getVideoTracks()[0] }; hub.local.wall = wall.tr; hub.route(); }
    function stopWall() { if (!wall) return; clearInterval(wall.t); wall.tr.stop(); wall = null; hub.local.wall = null; hub.route(); }
    function setWall(v) { hub.useWall = v; if (v) startWall(); else stopWall(); cast({ t: 'wall', v: hub.useWall }); hub.route(); }

    /* ================= 舞台：白板／實物／大臉 ================= */
    function setStage(v, quiet) {
      if (v === stage && !quiet) return; if (PAD && !quiet) { peer.send({ t: 'stage', v: v }); }
      stage = v; root.dataset.stage = v; if (T) { hub.showStage = v === 'cam'; hub.bigFace = v === 'face'; hub.route(); cast({ t: 'stage', v: v }); if (rec) rec.ops([{ o: 'st', v: v }]); if (v === 'cam') setTimeout(shoot, 900); var fv = o.media.v; if (!quiet && (v === 'face') !== sharp) { sharp = v === 'face'; if (fv && fv.readyState === 'live' && !camLv && fv.applyConstraints) { camW.rest(4000); fv.applyConstraints(camWant()).catch(function (e) { LV.log('換清晰度失敗 ' + (e && e.name)); }); } } } stageVideo(); botUi();
    }
    function stageVideo() {
      vbig.hidden = stage === 'board'; if (stage === 'board') { setV(vv, null); return; } var tr = T ? (stage === 'cam' ? hub.stageTrack() : me.cam ? hub.local.face : null) : stage === 'cam' ? rx[2] : rx[0]; setV(vv, tr); vbig.classList.toggle('mir', T && stage === 'face'); $('p', vbig).textContent = tr && !(peer && peer.state === 'relay') ? '' : stage === 'cam' ? (T ? '還沒有接上鏡頭' : '老師正在拍實物，等一下會切回白板') : '老師的鏡頭沒有開';
    }
    function camSheet() {
      LV.sheet({ title: '要拍哪裡？', html: '<div class="opts"><button type="button" class="opt" data-a="phone">' + I('phone', 26) + '<b>用手機拍</b><span>拍真的白板、課本或手寫，最清楚</span></button><button type="button" class="opt" data-a="this">' + I('photo', 26) + '<b>這台的另一個鏡頭</b><span>例如平板的後鏡頭、外接鏡頭</span></button>' + (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia ? '<button type="button" class="opt" data-a="screen">' + I('screen', 26) + '<b>分享電腦畫面</b><span>選一個視窗或分頁給學生看</span></button>' : '') + '</div><div class="devs"></div>', on: function (b, close) {
        b.addEventListener('click', function (e) {
          var t = e.target.closest('[data-a],[data-dev]'); if (!t) return; var a = t.dataset.a;
          if (a === 'phone') { close(); LV.auxSheet('cam'); }
          else if (a === 'screen') navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 15 } }).then(function (s) { useStage(s.getVideoTracks()[0]); close(); }).catch(function (x) { if (x && x.name !== 'NotAllowedError') LV.toast('這台不能分享畫面。', 'bad'); });
          else if (a === 'this') navigator.mediaDevices.enumerateDevices().then(function (d) { var cur = hub.local.face && hub.local.face.getSettings ? hub.local.face.getSettings().deviceId : '', l = d.filter(function (x) { return x.kind === 'videoinput' && x.deviceId !== cur; }); $('.devs', b).innerHTML = l.length ? '<p class="lab">選一個鏡頭</p>' + l.map(function (x, i) { return '<button type="button" class="b wide" data-dev="' + esc(x.deviceId) + '">' + esc(x.label || '鏡頭 ' + (i + 1)) + '</button>'; }).join('') : '<p class="lab">這台沒有其他鏡頭，請改用手機拍。</p>'; });
          else if (t.dataset.dev) LV.media({ video: { deviceId: { exact: t.dataset.dev }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 15 } } }).then(function (s) { useStage(s.getVideoTracks()[0]); close(); }).catch(function (x) { LV.toast(x.say || LV.why(x), 'bad'); });
        });
      } });
    }
    function useStage(tr) { if (hub.local.stage) hub.local.stage.stop(); hub.local.stage = tr; try { tr.contentHint = 'detail'; } catch (e) {} tr.onended = function () { if (hub.local.stage === tr) { hub.local.stage = null; hub.route(); if (stage === 'cam') setStage('board'); } }; hub.route(); if (stage === 'cam') stageVideo(); else setStage('cam'); }
    function snapPage(btn) { if (!vv.videoWidth) return; LV.busy(btn, '', function () { var c = document.createElement('canvas'); c.width = vv.videoWidth; c.height = vv.videoHeight; c.getContext('2d').drawImage(vv, 0, 0); return LV.saveCanvas(c, '上課拍的板書', o.lesson.id).then(function (f) { extra.push(f.id); B.addPages([LV.newPage({ f: f.id, n: 0 })]); setStage('board'); LV.toast('變成白板第 ' + (B.doc.idx() + 1) + ' 頁了，可以直接在上面寫', 'ok'); }); }); }
    var extra = [];

    /* ================= 麥克風、鏡頭 ================= */
    var opening = { v: null, a: null };
    function after() { sendSt(); botUi(); drawTiles(); }
    function putA(a) { o.media.a = a; if (T) { hub.set('mic', a); if (rec) rec.audio(a); if (dry && relay.on) { dry._t = a; dry.audio(a); } } else peer.setTrack(1, a); }
    function putV(t) { o.media.v = t; if (T) hub.set('face', t); else peer.setTrack(0, t); }
    /* auto：看門狗自己重開，失敗先不跳訊息，等它再試 */
    function setMic(v, auto) {
      if (v && ST && lockMic && up !== peer.o.id) { LV.toast('老師先關掉麥克風了，要說話請舉手'); return Promise.resolve(); } if (opening.a) return opening.a.then(function () { if (me.mic !== v) return setMic(v); }); var a = o.media.a;
      if (v && (auto || !a || a.readyState === 'ended')) { if (a) a.stop(); return opening.a = LV.media({ audio: LV.MIC }).then(function (s) { var t = s.getAudioTracks()[0]; if (dead) { t.stop(); return; } putA(t); me.mic = true; }).catch(function (e) { if (!auto) { me.mic = false; LV.toast(e.say || LV.why(e), 'bad', 5000); } }).then(function () { opening.a = null; micW.rest(4000); if (!dead) after(); }); }
      if (a) a.enabled = v; me.mic = v && !!a; after(); return Promise.resolve();
    }
    var camLv = 0; function camWant() { return LV.camOf(T, o.face, camLv, T && stage === 'face'); }
    /* 每次開關都有號碼：前一次還沒回來就再按，舊的那次作廢，不會互相蓋掉 */
    var camNo = 0;
    function setCam(v, auto) {
      var no = ++camNo, t = o.media.v; opening.v = null; if (t) t.stop();
      if (!v) { putV(null); me.cam = false; after(); stageVideo(); return Promise.resolve(); }
      var run = LV.wait(t ? 250 : 0).then(function () { return T && (o.face || 'user') === 'user' ? LV.camSaved() : ''; }).then(function (id) { if (no !== camNo || dead) return null; return LV.media({ video: LV.camUse(camWant(), id) }, auto ? 8000 : 15000, true); }).then(function (s) { if (!s) return; var n = s.getVideoTracks()[0]; if (dead || no !== camNo) { n.stop(); return; } putV(n); me.cam = true; if (auto) { LV.log('鏡頭重新打開了'); LV.toast('鏡頭剛剛斷了一下，已經自動接回來', 'ok'); } else camW.reset(); }).catch(function (e) { if (auto || dead || no !== camNo) return; me.cam = false; putV(null); if (T && e.name === 'NoReply') hint(e.say, ['選鏡頭', camPick]); else LV.toast(e.say || LV.why(e), 'bad', 5000); }).then(function () { if (no !== camNo) return; opening.v = null; camW.rest(3000); if (!dead) { after(); stageVideo(); } }); opening.v = run; after(); return run;
    }
    var camW = LV.Watch('鏡頭', { want: function () { return me.cam; }, busy: function () { return !!opening.v; }, track: function () { return o.media.v; }, video: function () { return tiles.me && tiles.me.v; }, fix: function (n) { if (n > 1) camLv = 1; setCam(true, true); }, give: function () { setCam(false); hint('鏡頭一直斷掉，先幫你關起來，聲音和白板照常。請關掉其他正在用鏡頭的程式再開。', ['再開鏡頭', function () { setCam(true); }]); } });
    function camPick() {
      LV.sheet({ title: '用哪一支鏡頭？', dark: true, html: '<div class="mlist"></div><p class="lab" data-e></p>', on: function (b, close) {
        LV.cams().then(function (l) {
          var cur = o.media.v && o.media.v.readyState === 'live' ? o.media.v.getSettings().deviceId : '', has = l.some(function (d) { return d.label; }); if (!has) l = l.slice(0, 1);
          $('.mlist', b).innerHTML = l.map(function (d, i) { var on = d.deviceId && d.deviceId === cur; return '<button data-i="' + i + '"' + (on ? ' class="on"' : '') + '>' + I('cam') + '<b>' + esc(d.label || '這台的鏡頭') + '</b>' + (on ? '<span>現在用的</span>' : '') + '</button>'; }).join('');
          $('[data-e]', b).textContent = !l.length ? '這台找不到鏡頭。' : !has ? '允許使用鏡頭之後，才看得到每一支的名稱。' : l.length < 2 ? '這台只有一支鏡頭，按一下會重新打開。' : '選過之後會記住，下次自動用這支。';
          $('.mlist', b).addEventListener('click', function (e) { var q = e.target.closest('[data-i]'); if (!q) return; if (has) LV.camSave(l[+q.dataset.i]); camLv = 0; o.face = 'user'; close(); setCam(true); });
        });
      } });
    }
    var micW = LV.Watch('麥克風', { want: function () { return me.mic; }, busy: function () { return !!opening.a; }, track: function () { return o.media.a; }, fix: function () { setMic(true, true); }, give: function () { setMic(false); hint('麥克風一直斷掉，先幫你關起來。', ['再開麥克風', function () { setMic(true); }]); } });
    if (!PAD) every(1200, function () { camW.tick(); micW.tick(); camSay(); });

    /* ================= 請上台、學生選單 ================= */
    function setUp(id) { var p = hub.peers[id]; if (up && up !== id && hub.peers[up] && hub.peers[up].pen) givePen(hub.peers[up], false); up = p ? id : ''; hub.up = up; hub.route(); cast({ t: 'up', id: up, name: p ? p.name : '' }); if (p) { if (att[p.sid]) att[p.sid].up++; if (p.st.hand) { dropHand(id); hub.send(p, { t: 'handdown' }); } } Object.keys(tiles).forEach(paintTile); if (drawer === 'ppl') drawDrawer(); }
    function givePen(p, v) { p.pen = v; hub.send(p, { t: 'pen', v: v }); paintTile(p.id); }
    function menu(id) {
      var p = hub.peers[id]; if (!p) return; var on = up === id;
      LV.sheet({ title: p.name, dark: true, html: '<div class="mlist"><button data-a="up">' + I('stage') + '<b>' + (on ? '請下台' : '請上台') + '</b><span>' + (on ? '' : '全班看得到他、聽得到他') + '</span></button><button data-a="pen">' + I('pen') + '<b>' + (p.pen ? '收回寫字' : '讓他在白板上寫') + '</b><span>只能畫這一頁、只能擦自己的</span></button><button data-a="mic"' + (p.st.mic || p.lock ? '' : ' disabled') + '>' + I(p.lock ? 'mic' : 'micoff') + '<b>' + (p.lock ? '讓他可以說話' : '關他的麥克風') + '</b></button><button data-a="cam"' + (p.st.cam ? '' : ' disabled') + '>' + I('camoff') + '<b>關他的鏡頭</b></button><button data-a="chat">' + I('chat') + '<b>' + (muted[p.sid] ? '讓他可以留言' : '暫停他留言') + '</b></button><button data-a="kick" class="bad">' + I('kick') + '<b>請他離開教室</b></button></div>' + (p.rtt ? '<p class="lab">連線延遲 ' + p.rtt + ' 毫秒' + (p.rtt > 400 ? '，有點慢' : '') + '</p>' : ''), on: function (b, close) {
        b.addEventListener('click', function (e) { var t = e.target.closest('[data-a]'); if (!t || t.disabled) return; var a = t.dataset.a; close();
          if (a === 'up') setUp(on ? '' : id); else if (a === 'pen') givePen(p, !p.pen); else if (a === 'mic') { var v = !p.lock; hub.setLock(p, v); if (v) hub.send(p, { t: 'mute' }); paintTile(id); } else if (a === 'cam') hub.send(p, { t: 'camoff' }); else if (a === 'chat') { muted[p.sid] = !muted[p.sid]; hub.send(p, { t: 'muted', v: !!muted[p.sid] }); if (p.relay) relay.push({ t: 'muted', v: !!muted[p.sid], to: id }); }
          else if (a === 'kick') LV.ask('請 ' + p.name + ' 離開？', '他這堂課就不能再進來了。', '請他離開', true).then(function (y) { if (y) { kicked[p.sid] = 1; relay.push({ t: 'bye', why: 'kicked', to: id }); hub.kick(id, 'kicked'); } }); });
      } });
    }

    /* ================= 聊天、名單、講義、教具抽屜 ================= */
    function addChat(c, send) { chat.push(c); if (chat.length > 300) chat.shift(); if (send) cast({ t: 'chat', c: c }); if (drawer === 'chat') { drawDrawer(true); } else { unread++; botUi(); if (!T || c.by !== 't') peek(c); } }
    function peek(c) { var p = $('.peek', root); if (p) p.remove(); p = el('<button type="button" class="peek"><b></b><span></span></button>'); $('b', p).textContent = c.n; $('span', p).textContent = c.x; p.addEventListener('click', function () { p.remove(); setDrawer('chat'); }); root.appendChild(p); setTimeout(function () { p.remove(); }, 4200); }
    function setDrawer(d) { drawer = drawer === d ? '' : d; if (drawer === 'chat') unread = 0; dr.hidden = !drawer; dr.dataset.k = drawer; drawDrawer(); layout(); botUi(); }
    R.setDrawer = setDrawer;
    var DT = { chat: '聊天', ppl: '同學', files: '講義', kit: '教具' };
    function drawDrawer(keep) {
      if (!drawer) return; var old = $('.dl', dr), stick = !old || old.scrollHeight - old.scrollTop - old.clientHeight < 60, inp = $('.csend input', dr), typed = inp ? inp.value : '', foc = inp && document.activeElement === inp;
      if (keep && $('.dl', dr) && drawer === 'chat') { $('.dl', dr).innerHTML = chatHtml(); if (stick) $('.dl', dr).scrollTop = 1e9; return; }
      var h = '<header><h2>' + DT[drawer] + '</h2>' + (drawer === 'chat' && T ? '<button type="button" class="b sm" data-a="chaton">' + (chatOn ? '關閉留言' : '開放留言') + '</button>' : '') + '<button type="button" class="ib" data-a="close" aria-label="關閉">' + I('x') + '</button></header>';
      if (drawer === 'chat') { var can = T || (chatOn && !muted.me); h += '<div class="dl">' + chatHtml() + '</div>' + (can ? (T ? '' : '<div class="quick"><button type="button" data-q="我懂了 👍">我懂了 👍</button><button type="button" data-q="再講一次 🙏">再講一次 🙏</button><button type="button" data-q="太快了 🐢">太快了 🐢</button></div>') + '<form class="csend"><input maxlength="100" placeholder="' + (T ? '跟全班說…' : '跟大家說…') + '" aria-label="留言" enterkeyhint="send"><button class="b pri" aria-label="送出">' + I('send') + '</button></form>' : '<p class="closed">' + (chatOn ? '老師先請你暫停留言' : '老師把留言關掉了') + '</p>'); }
      else if (drawer === 'ppl') { var l = hub.list('s'); h += '<div class="pbar"><button type="button" class="b sm" data-a="muteall">' + I('micoff', 18) + '全部靜音</button><label class="sw"><input type="checkbox" data-a="lock"' + (lockMic ? ' checked' : '') + '><i></i>麥克風鎖起來</label><label class="sw"><input type="checkbox" data-a="wall"' + (hub.useWall ? ' checked' : '') + '><i></i>同學互相看得到</label></div><div class="dl">' + (l.length ? l.slice().sort(function (a, b) { var x = hands.indexOf(a.id), y = hands.indexOf(b.id); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); }).map(function (p) { return '<div class="prow"><button type="button" class="pn" data-m="' + esc(p.id) + '">' + (p.st.hand ? '✋ ' : '') + esc(p.name) + '<small>' + (p.ok ? (p.st.away ? '不在畫面' : '') : p.relay ? '備援模式' : '連線中') + '</small></button><button type="button" class="b sm' + (up === p.id ? ' on' : '') + '" data-up="' + esc(p.id) + '">' + (up === p.id ? '請下台' : '請上台') + '</button></div>'; }).join('') : '<p class="closed">還沒有學生進來。</p>') + '</div>'; }
      else if (drawer === 'files') { h += '<div class="dl" data-files><p class="closed"><i class="spin"></i>讀取中…</p></div>'; }
      else if (drawer === 'kit') h += '<div class="dl kit">' + LV.WORDER.map(function (k) { var w = LV.W[k]; return '<button type="button" data-w="' + k + '"><canvas width="240" height="130"></canvas><b>' + w.name + '</b><span>' + w.sub + '</span></button>'; }).join('') + '</div>';
      dr.innerHTML = h; if (drawer === 'chat') { $('.dl', dr).scrollTop = 1e9; var ni = $('.csend input', dr); if (ni) { ni.value = typed; if (foc) ni.focus(); } }
      if (drawer === 'files') filesUi($('[data-files]', dr)); if (drawer === 'kit') LV.$$('[data-w]', dr).forEach(function (b) { LV.widgetThumb($('canvas', b), b.dataset.w); });
    }
    function chatHtml() { if (!chat.length) return '<p class="closed">還沒有人留言。</p>'; return chat.map(function (c) { var mine = T ? c.by === 't' : c.by === LV.me.sid; return '<div class="msg' + (mine ? ' mine' : '') + (c.by === 't' ? ' tch' : '') + '"><b>' + esc(c.by === 't' ? tname : c.n) + '</b><p>' + esc(c.x) + '</p>' + (T ? '<button type="button" class="del" data-del="' + c.id + '" aria-label="刪除這則留言">' + I('x', 14) + '</button>' : '') + '</div>'; }).join(''); }
    dr.addEventListener('submit', function (e) { e.preventDefault(); var i = $('input', e.target), x = i.value.trim(); if (!x) return; i.value = ''; say(x); });
    var lastSay = 0;
    function say(x) { var n = Date.now(); if (!T && n - lastSay < 1200) { LV.toast('慢一點，等一下再送'); return; } lastSay = n; if (T) addChat({ id: LV.rid(6), by: 't', n: tname, x: x.slice(0, 200), at: n }, true); else tell({ t: 'chat', x: x }); }
    dr.addEventListener('change', function (e) { var a = e.target.dataset.a; if (a === 'lock') { lockMic = e.target.checked; cast({ t: 'lock', v: lockMic }); } else if (a === 'wall') setWall(e.target.checked); });
    dr.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return; var d = t.dataset;
      if (d.a === 'close') setDrawer(drawer); else if (d.a === 'chaton') { chatOn = !chatOn; cast({ t: 'chaton', v: chatOn }); drawDrawer(); } else if (d.q) say(d.q); else if (d.del) { chat = chat.filter(function (c) { return c.id !== d.del; }); cast({ t: 'unchat', id: d.del }); drawDrawer(true); }
      else if (d.a === 'muteall') { cast({ t: 'mute' }); LV.toast('全班麥克風都關了'); } else if (d.up) setUp(up === d.up ? '' : d.up); else if (d.m) menu(d.m); else if (d.w) addWidget(d.w);
    });

    /* ---------- 講義抽屜 ---------- */
    var fsel = null, ffil = { u: '', p: '' };
    function filesUi(box) {
      var ids = (o.lesson.files || []).map(function (f) { return f.id; });
      if (fsel) return fileOne(box, fsel);
      LV.col('file').get().then(function (q) {
        if (!box.isConnected) return; var l = q.docs.map(function (d) { var x = LV.T(d); if (x) x.id = d.id; return x; }).filter(function (x) { return x && x.kind !== 'shot'; }).sort(function (a, b) { return (ids.indexOf(b.id) >= 0) - (ids.indexOf(a.id) >= 0) || b.at - a.at; });
        box.innerHTML = '<button type="button" class="b wide" data-upl>' + I('up', 18) + '上傳新的講義</button>' + (l.length ? l.map(function (f) { return '<button type="button" class="frow" data-f="' + f.id + '">' + I(f.kind === 'cards' ? 'book' : 'file') + '<b>' + esc(f.name) + '</b><span>' + (f.kind === 'cards' ? f.n + ' 題' : f.n + ' 頁') + (ids.indexOf(f.id) >= 0 ? '・這堂課' : '') + '</span></button>'; }).join('') : '<p class="closed">還沒有講義。可以上傳 PDF 或照片。</p>');
        LV.$$('[data-f]', box).forEach(function (b) { b.addEventListener('click', function () { fsel = b.dataset.f; ffil = { u: '', p: '' }; fileOne(box, fsel); }); }); $('[data-upl]', box).addEventListener('click', function () { LV.uploadFlow(o.lesson.id, function (f) { addToLesson(f); fsel = f.id; if (drawer === 'files') drawDrawer(); }); });
      }).catch(function (e) { box.innerHTML = '<p class="closed">' + LV.why(e) + '</p>'; });
    }
    function addToLesson(f) { o.lesson.files = (o.lesson.files || []).filter(function (x) { return x.id !== f.id; }).concat([{ id: f.id, name: f.name, n: f.n, kind: f.kind, share: false }]); LV.put('lesson/' + o.lesson.id, { files: o.lesson.files }, true).catch(function () {}); }
    function fileOne(box, id) {
      LV.fileMeta(id).then(function (f) {
        if (!box.isConnected) return; var h = '<button type="button" class="back2" data-back>' + I('left', 18) + '<span>' + esc(f.name) + '</span></button>';
        if (f.cards) {
          var us = [], ps = []; f.cards.forEach(function (c) { var u = c.l.split('-')[0]; if (/^\d+$/.test(u) && us.indexOf(u) < 0) us.push(u); (c.p || []).forEach(function (p) { if (ps.indexOf(p) < 0) ps.push(p); }); }); if (!ffil.u && us.length > 1) ffil.u = us[0];
          h += '<div class="chips">' + us.map(function (u) { return '<button type="button" data-u="' + u + '" class="' + (ffil.u === u ? 'on' : '') + '">第 ' + u + ' 單元</button>'; }).join('') + '</div>' + (ps.length > 1 ? '<div class="chips">' + [''].concat(ps).map(function (p) { return '<button type="button" data-p="' + p + '" class="' + (ffil.p === p ? 'on' : '') + '">' + (p || '全部') + '</button>'; }).join('') + '</div>' : '');
          h += f.cards.map(function (c, i) { if (ffil.u && c.l.split('-')[0] !== ffil.u) return ''; if (ffil.p && (c.p || []).indexOf(ffil.p) < 0) return ''; var used = B.doc.pages.some(function (p) { return p.q && p.q.f === id && p.q.n === i; }); return '<button type="button" class="crow' + (used ? ' used' : '') + '" data-c="' + i + '"><b>' + esc(c.l) + '</b><span>' + esc(c.t) + '</span>' + (used ? I('check', 18) : '') + '</button>'; }).join('');
        } else { h += '<div class="pgrid">'; for (var i = 0; i < f.n; i++) h += '<button type="button" data-g="' + i + '" aria-label="第 ' + (i + 1) + ' 頁"><canvas width="10" height="10"></canvas><span>' + (i + 1) + '</span></button>'; h += '</div>' + (f.n > 1 ? '<button type="button" class="b wide" data-all>' + I('plus', 18) + '全部放進白板</button>' : ''); }
        box.innerHTML = h; box.scrollTop = 0;
        box.onclick = function (e) {
          var t = e.target.closest('button'); if (!t || t.dataset.upl != null || t.dataset.f) return; var d = t.dataset;
          if (d.back != null) { fsel = null; box.onclick = null; drawDrawer(); } else if (d.u) { ffil.u = d.u; fileOne(box, id); } else if (d.p != null) { ffil.p = d.p; fileOne(box, id); }
          else if (d.c) { var k = +d.c, ex = B.doc.pages.filter(function (p) { return p.q && p.q.f === id && p.q.n === k; })[0]; if (stage !== 'board') setStage('board'); if (ex) B.go(ex.id); else { var pg = LV.cardPage(f, k), cur = B.doc.now(); if (!cur.it.length && !(cur.bg && cur.bg.f) && !cur.q) { B.act([{ o: 'pg+', page: pg, at: B.doc.idx() }, { o: 'go', id: pg.id }, { o: 'pg-', id: cur.id }]); } else B.addPages([pg]); t.classList.add('used'); } if (!root.classList.contains('dock')) setDrawer('files'); }
          else if (d.all != null) { var a = []; for (var i = 0; i < f.n; i++) a.push(LV.fullPage(f, i)); B.addPages(a); LV.toast('放好了，共 ' + f.n + ' 頁', 'ok'); } else if (d.g) pageSheet(f, +d.g);
        };
        if (!f.cards) { var q = LV.$$('[data-g]', box), io = window.IntersectionObserver ? new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { io.unobserve(x.target); thumb(x.target); } }); }, { root: box, rootMargin: '200px' }) : null; q.forEach(function (b) { if (io) io.observe(b); else thumb(b); }); }
        function thumb(b) { LV.loadPic(id, +b.dataset.g).then(function (im) { var c = $('canvas', b), k = 260 / im.naturalWidth; c.width = 260; c.height = Math.round(im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); }).catch(function () {}); }
      }).catch(function (e) { box.innerHTML = '<p class="closed">' + (e && e.code === 'gone' ? '這份講義已經刪掉了。' : LV.why(e)) + '</p>'; fsel = null; });
    }
    /* 整頁：可以整頁放，也可以框一塊放大 */
    function pageSheet(f, n) {
      LV.sheet({ title: f.name + '　第 ' + (n + 1) + ' 頁', wide: true, dark: true, html: '<p class="lab">在圖上拖出一個框，就只放那一塊（字會比較大）。</p><div class="crop"><canvas></canvas><i hidden></i></div><div class="acts"><button type="button" class="b" data-full>整頁放上白板</button><button type="button" class="b pri" data-part disabled>放大框起來的部分</button></div>', on: function (b, close) {
        var box = $('.crop', b), c = $('canvas', box), m = $('i', box), r = null, s = null, im = null; LV.loadPic(f.id, n).then(function (x) { im = x; var k = Math.min(1, 1400 / Math.max(x.naturalWidth, x.naturalHeight)); c.width = x.naturalWidth * k; c.height = x.naturalHeight * k; c.getContext('2d').drawImage(x, 0, 0, c.width, c.height); });
        function at(e) { var q = c.getBoundingClientRect(); return [LV.clamp((e.clientX - q.left) / q.width, 0, 1), LV.clamp((e.clientY - q.top) / q.height, 0, 1)]; }
        c.addEventListener('pointerdown', function (e) { e.preventDefault(); c.setPointerCapture(e.pointerId); s = at(e); r = null; }); c.addEventListener('pointermove', function (e) { if (!s) return; var q = at(e); r = [Math.min(s[0], q[0]), Math.min(s[1], q[1]), Math.max(s[0], q[0]), Math.max(s[1], q[1])]; m.hidden = false; m.style.cssText = 'left:' + r[0] * 100 + '%;top:' + r[1] * 100 + '%;width:' + (r[2] - r[0]) * 100 + '%;height:' + (r[3] - r[1]) * 100 + '%'; }); c.addEventListener('pointerup', function () { s = null; var ok = r && r[2] - r[0] > .03 && r[3] - r[1] > .015; $('[data-part]', b).disabled = !ok; if (!ok) m.hidden = true; });
        $('[data-full]', b).addEventListener('click', function () { close(); done(LV.fullPage(f, n)); }); $('[data-part]', b).addEventListener('click', function () { var a = (r[2] - r[0]) * im.naturalWidth / ((r[3] - r[1]) * im.naturalHeight), w = 3000, h = w / a; if (h > 1300) { h = 1300; w = h * a; } var p = LV.newPage(); p.it.push({ id: 't.' + LV.rid(7), k: 'i', f: f.id, n: n, c: r.map(function (v) { return +v.toFixed(4); }), x: 90, y: 60, w: Math.round(w), h: Math.round(h), by: 't' }); close(); done(p); });
        function done(p) { if (stage !== 'board') setStage('board'); B.addPages([p]); if (!root.classList.contains('dock') && drawer) setDrawer(drawer); }
      } });
    }

    /* ---------- 教具 ---------- */
    function addWidget(k) { var w = LV.W[k], W1 = Math.min(1900, w.w), H1 = W1 * w.h / w.w, s = B.spot(W1, H1, 70), v = Object.assign({}, w.def), id; if (stage !== 'board') setStage('board'); B.setTool('sel'); id = B.insert({ k: 'w', wt: k, x: s.x, y: s.y, w: s.w, h: s.h, v: v }); railUi(); inkUi(); if (drawer === 'kit' && (root.clientWidth < 1360 || !root.classList.contains('dock'))) setDrawer('kit'); B.setSel([id]); }
    var cardFor = '';
    function showSel(it) { if (!it || it.k !== 'w' || !TEACH) { fcard.hidden = true; cardFor = ''; } else { cardFor = it.id; cardUi(it); if (drawer && root.clientWidth < 1360 && root.classList.contains('dock')) setDrawer(drawer); } selUi(); placeSel(); }
    function cardUi(it) {
      var w = LV.W[it.wt], c = w.ctl(it.v); fcard.hidden = false; fcard.innerHTML = '<header><b>' + w.name + '</b></header>' + c.map(function (q, i) {
        if (q.t === 'num') return '<div class="ct"><span>' + q.l + '</span><div class="num"><button type="button" data-i="' + i + '" data-d="-1" aria-label="減少"' + (it.v[q.k] <= q.min ? ' disabled' : '') + '>−</button><b>' + it.v[q.k] + '</b><button type="button" data-i="' + i + '" data-d="1" aria-label="增加"' + (it.v[q.k] >= q.max ? ' disabled' : '') + '>＋</button></div></div>';
        if (q.t === 'rng') return '<label class="ct rg"><span>' + q.l + '</span><input type="range" data-i="' + i + '" min="' + q.min + '" max="' + q.max + '" step="' + q.step + '" value="' + (q.get ? q.get(it.v) : it.v[q.k]) + '"></label>';
        if (q.t === 'seg') return '<div class="ct col"><span>' + q.l + '</span><div class="seg">' + q.o.map(function (z) { return '<button type="button" data-i="' + i + '" data-v="' + z[0] + '" class="' + (it.v[q.k] === z[0] ? 'on' : '') + '">' + z[1] + '</button>'; }).join('') + '</div></div>';
        if (q.t === 'pick') return '<label class="ct"><span>' + q.l + '</span><select data-i="' + i + '">' + q.o.map(function (z) { return '<option value="' + z[0] + '"' + (it.v[q.k] === z[0] ? ' selected' : '') + '>' + z[1] + '</option>'; }).join('') + '</select></label>';
        return '<button type="button" class="b go" data-i="' + i + '">' + I('play', 16) + q.l + '</button>';
      }).join('');
    }
    function setW(k, val, ms, also) { var it = B.doc.find(B.doc.now(), cardFor); if (!it) return; var w = LV.W[it.wt], v = Object.assign({}, it.v), ch = {}; v[k] = val; if (also) Object.assign(v, also(v)); if (w.fix) w.fix(v, k); Object.keys(v).forEach(function (x) { if (v[x] !== it.v[x]) ch[x] = v[x]; }); if (Object.keys(ch).length) B.tune(it.id, ch, ms || 0); }
    fcard.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t || t.dataset.i == null) return; var it = B.doc.find(B.doc.now(), cardFor); if (!it) return; var w = LV.W[it.wt], q = w.ctl(it.v)[+t.dataset.i]; if (!q) return;
      if (q.t === 'num') setW(q.k, LV.clamp(it.v[q.k] + (q.step || 1) * (+t.dataset.d), q.min, q.max), q.ms, q.also); else if (q.t === 'seg') setW(q.k, +t.dataset.v);
      else if (q.t === 'go') { if (q.from) B.tune(it.id, q.from(it.v), 0); var id = it.id, tg = q.set(it.v), ms = typeof q.ms === 'function' ? q.ms(it.v) : q.ms; if (q.from) setTimeout(function () { B.tune(id, tg, ms); }, 60); else B.tune(id, tg, ms); }
      var ix = LV.$$('button', fcard).indexOf(t); cardUi(B.doc.find(B.doc.now(), cardFor) || it); var nb = LV.$$('button', fcard)[ix]; if (nb && !nb.disabled) nb.focus({ preventScroll: true });
    });
    var rgT = 0; fcard.addEventListener('input', function (e) { var t = e.target; if (t.type !== 'range') return; var n = Date.now(); if (n - rgT < 40) { clearTimeout(t._l); t._l = setTimeout(function () { rg(t); }, 50); return; } rgT = n; rg(t); });
    function rg(t) { var it = B.doc.find(B.doc.now(), cardFor); if (!it) return; var q = LV.W[it.wt].ctl(it.v)[+t.dataset.i]; if (q) setW(q.k, +t.value); }
    fcard.addEventListener('change', function (e) { var t = e.target, it = B.doc.find(B.doc.now(), cardFor); if (!it) return; if (t.tagName === 'SELECT') { var q = LV.W[it.wt].ctl(it.v)[+t.dataset.i]; setW(q.k, +t.value); } else rg(t); cardUi(B.doc.find(B.doc.now(), cardFor)); });
    function selUi() { var n = B.sel.length; selbar.hidden = !n || !B.edit; if (!n) return; var it = n === 1 ? B.doc.find(B.doc.now(), B.sel[0]) : null; selbar.innerHTML = (it && it.k === 'cv' ? '<button type="button" data-a="del">' + I('book', 18) + '掀開</button>' : '<button type="button" data-a="dup" aria-label="複製">' + I('copy', 18) + '複製</button><button type="button" data-a="del" aria-label="刪除">' + I('trash', 18) + '刪除</button>'); }
    selbar.addEventListener('click', function (e) { var t = e.target.closest('[data-a]'); if (!t) return; if (t.dataset.a === 'del') B.delSel(); else B.dupSel(); });
    function placeSel() {
      var r = B.selRect && B.sel.length ? B.selRect() : null; if (!r) { selbar.hidden = true; return; } var a = B.toPx(r[0], r[1]), b = B.toPx(r[2], r[3]), W = bw.clientWidth, H = bw.clientHeight, sw = selbar.offsetWidth || 150; selbar.style.left = LV.clamp((a[0] + b[0]) / 2 - sw / 2, 4, Math.max(4, W - sw - 4)) + 'px'; selbar.style.top = (a[1] > 54 ? a[1] - 50 : Math.min(H - 44, b[1] + 12)) + 'px';
      var body = $('.rbody', root), sg = $('.stg', root);
      if (!fcard.hidden && tall()) { if (fcard.parentNode !== body) body.appendChild(fcard); var ty = sg.offsetTop + sg.offsetHeight + (qbar.hidden ? 0 : 46) + 6; fcard.style.left = ''; fcard.style.top = ty + 'px'; fcard.style.maxHeight = Math.max(120, body.clientHeight - ty - 8) + 'px'; return; }
      if (fcard.parentNode !== sg) { sg.appendChild(fcard); }
      if (!fcard.hidden) { var cw = fcard.offsetWidth, st = $('.stg', root).clientHeight; fcard.style.maxHeight = (st - 16) + 'px'; var ch = fcard.offsetHeight, x = W - b[0] >= cw + 12 ? b[0] + 14 : a[0] >= cw + 12 ? a[0] - cw - 14 : W - cw - 8; fcard.style.left = x + 'px'; fcard.style.top = LV.clamp(a[1], 8, Math.max(8, st - ch - 8)) + 'px'; }
    }

    /* ---------- 打字 ---------- */
    function textBox(x, y, old) {
      var s = old ? old.s : [72, 100, 150][B.size], p = B.toPx(old ? old.x : x, old ? old.y : y), box = el('<div class="tbox"><textarea rows="1" maxlength="400" aria-label="打字" placeholder="打字…分數打 3/4"></textarea><div><button type="button" class="b sm" data-n>取消</button><button type="button" class="b sm pri" data-y>放上去</button></div></div>'), t = $('textarea', box), px = Math.max(16, s * B.scale()); bw.appendChild(box);
      box.style.left = LV.clamp(p[0], 4, Math.max(4, bw.clientWidth - 250)) + 'px'; box.style.top = LV.clamp(p[1], 4, Math.max(4, bw.clientHeight - px * 2 - 50)) + 'px'; t.style.fontSize = px + 'px'; t.style.color = LV.inkOf(old ? old.c : B.color, B.doc.now().bg.th === 'g' && !B.doc.now().bg.f); if (B.doc.now().bg.th === 'g' && !B.doc.now().bg.f) box.classList.add('g'); t.value = old ? old.tx : '';
      function grow() { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; } t.addEventListener('input', grow); var done = false; function fin(ok) { if (done) return; done = true; var v = t.value.replace(/\s+$/, ''); box.remove(); if (!ok) return; LV.needFont(v); if (old) { if (v !== old.tx) { if (v) B.patch(old.id, { tx: v }); else { B.setSel([old.id]); B.delSel(); } } } else if (v.trim()) B.insert({ k: 't', c: B.color, s: s, x: Math.round(x), y: Math.round(y - s * .6), tx: v }); }
      $('[data-y]', box).addEventListener('click', function () { fin(true); }); $('[data-n]', box).addEventListener('click', function () { fin(false); }); t.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.isComposing) return; if (e.key === 'Escape') fin(false); if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) fin(true); }); setTimeout(function () { t.focus(); grow(); }, 30); box.addEventListener('pointerdown', function (e) { e.stopPropagation(); }); cur = fin;
    }
    var cur = null;

    /* ---------- 一題一頁：把藏起來的詳解一段一段放出來 ---------- */
    function qUi() {
      var pg = B.doc.now(), q = pg.q, show = TEACH && !!q && stage === 'board', was = qbar.hidden; qbar.hidden = !show; if (show) qbar.innerHTML = '<b>' + esc(q.l) + '</b>' + (q.s || []).map(function (z, i) { var on = shown(pg, q, z); return '<button type="button" data-s="' + i + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + !!on + '">' + esc(SEG[z.s] || z.s) + '</button>'; }).join('') + '<button type="button" class="nx" data-nx>下一題' + I('right', 18) + '</button>'; if (was === show) layout();
    }
    function shown(pg, q, z) { return pg.it.filter(function (it) { return it.k === 'i' && it.f === q.f && it.n === q.n && it.c && Math.abs(it.c[1] - z.c[1]) < .001; })[0]; }
    qbar.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return; var pg = B.doc.now(), q = pg.q; if (!q) return;
      if (t.dataset.nx != null) { t.disabled = true; LV.fileMeta(q.f).then(function (f) { var k = q.n + 1; while (k < f.cards.length && ffil.p && (f.cards[k].p || []).indexOf(ffil.p) < 0) k++; if (k >= f.cards.length) { LV.toast('這份講義最後一題了'); return; } var ex = B.doc.pages.filter(function (p) { return p.q && p.q.f === q.f && p.q.n === k; })[0]; if (ex) B.go(ex.id); else B.addPages([LV.cardPage(f, k)]); }).catch(function (x) { LV.toast(LV.why(x), 'bad'); }).then(function () { t.disabled = false; }); return; }
      var z = q.s[+t.dataset.s], on = shown(pg, q, z); if (on) { B.act([{ o: 'x', p: pg.id, ids: [on.id] }], [{ o: 'r', p: pg.id, items: [LV.stripItem(on)] }]); }
      else { var full = 3000 * Math.min(1, Math.max(.8, q.k)) * .82, w = full * (z.c[2] - z.c[0]), h = full / q.a * (z.c[3] - z.c[1]), s = B.spot(w, h, q.b + 30); B.insert({ k: 'i', f: q.f, n: q.n, c: z.c, x: s.x, y: s.y, w: s.w, h: s.h }); } qUi();
    });

    /* ================= 工具列 ================= */
    function railUi() {
      var h = ''; if (TEACH) { h = TOOLS.map(function (t) { return '<button type="button" data-t="' + t[0] + '" class="' + (B.tool === t[0] ? 'on' : '') + '" aria-pressed="' + (B.tool === t[0]) + '" title="' + t[2] + '" aria-label="' + t[2] + '">' + I(t[1]) + '</button>'; }).join('') + '<hr>' + [['kit', 'kit', '教具'], ['pic', 'img', '放圖片'], ['cov', 'layers', '遮板']].map(function (t) { return '<button type="button" data-x="' + t[0] + '" title="' + t[2] + '" aria-label="' + t[2] + '">' + I(t[1]) + '</button>'; }).join('') + '<hr><button type="button" data-undo disabled title="復原" aria-label="復原">' + I('undo') + '</button><button type="button" data-redo disabled title="重做" aria-label="重做">' + I('redo') + '</button><button type="button" data-x="clr" title="清空這一頁" aria-label="清空這一頁">' + I('trash') + '</button>'; }
      else if (myPen) h = [TOOLS[1], TOOLS[3], TOOLS[6]].map(function (t) { return '<button type="button" data-t="' + t[0] + '" class="' + (B.tool === t[0] ? 'on' : '') + '" aria-label="' + t[2] + '">' + I(t[1]) + '</button>'; }).join('') + '<hr><button type="button" data-undo disabled aria-label="復原">' + I('undo') + '</button>';
      rail.innerHTML = h; histUi();
    }
    rail.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return; if (cur) { cur(true); cur = null; }
      if (t.dataset.t) { B.setTool(t.dataset.t); railUi2(); inkUi(); } else if (t.dataset.undo != null) B.undo(); else if (t.dataset.redo != null) B.redo();
      else if (t.dataset.x === 'kit') setDrawer('kit'); else if (t.dataset.x === 'clr') { if (!B.clear()) LV.toast('這一頁本來就是空的'); else LV.toast('清空了，按「復原」可以找回來'); }
      else if (t.dataset.x === 'cov') { var id = B.insert({ k: 'cv', x: 900, y: 700, w: 1400, h: 420 }); B.setTool('sel'); railUi2(); inkUi(); B.setSel([id]); LV.toast('拖到要蓋的地方，右下角的圓點可以改大小', '', 4500); }
      else if (t.dataset.x === 'pic') { var f = el('<input type="file" accept="image/*" hidden>'); document.body.appendChild(f); f.addEventListener('change', function () { var x = f.files[0]; f.remove(); if (!x) return; LV.toast('圖片放上去中…'); LV.scanFile(x).then(function (sc) { sc.kind = 'img'; return LV.importScan(sc, 'pages', o.lesson.id); }).then(function (m) { return LV.loadPic(m.id, 0).then(function (im) { var a = im.naturalWidth / im.naturalHeight, w = 1300, h = w / a; if (h > 1100) { h = 1100; w = h * a; } var s = B.spot(w, h, 60), id = B.insert({ k: 'i', f: m.id, n: 0, x: s.x, y: s.y, w: s.w, h: s.h }); LV.put('file/' + m.id, { kind: 'shot' }, true); extra.push(m.id); B.setTool('sel'); railUi2(); inkUi(); B.setSel([id]); }); }).catch(function (x) { LV.toast(x.say || LV.why(x), 'bad', 5000); }); }); f.click(); }
    });
    function railUi2() { LV.$$('[data-t]', rail).forEach(function (b) { var on = b.dataset.t === B.tool; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }
    function inkUi() {
      var t = B.tool, g = B.doc.now().bg.th === 'g' && !B.doc.now().bg.f ? 1 : 0, h = ''; ink.dataset.t = t; if (!B.edit) { ink.innerHTML = ''; return; }
      if (t === 'shape') h += SHP.map(function (s) { return '<button type="button" class="sh' + (B.shape === s[0] ? ' on' : '') + '" data-sh="' + s[0] + '" aria-label="' + s[2] + '">' + I(s[1], 20) + '</button>'; }).join('') + '<i></i>';
      if (/^(pen|shape|text|hl)$/.test(t)) h += (t === 'hl' ? LV.HLC : LV.INK).map(function (c, i) { var on = (t === 'hl' ? B.hcolor : B.color) === i; return '<button type="button" class="co' + (on ? ' on' : '') + '" data-co="' + i + '" style="--c:' + c[g] + '" aria-label="' + (t === 'hl' ? HN : CN)[i] + '色" aria-pressed="' + on + '"></button>'; }).join('') + '<i></i>';
      if (/^(pen|shape|text|hl|er)$/.test(t)) h += [0, 1, 2].map(function (i) { return '<button type="button" class="sz' + (B.size === i ? ' on' : '') + '" data-sz="' + i + '" aria-label="' + ['細', '中', '粗'][i] + '"><s style="width:' + [6, 11, 18][i] + 'px;height:' + [6, 11, 18][i] + 'px"></s></button>'; }).join(''); ink.innerHTML = h;
    }
    ink.addEventListener('click', function (e) { var t = e.target.closest('button'); if (!t) return; var d = t.dataset; if (d.sh) B.shape = d.sh; else if (d.co) { if (B.tool === 'hl') B.hcolor = +d.co; else B.color = +d.co; } else if (d.sz) B.size = +d.sz; inkUi(); });
    function key(e) {
      if (dead || $('.back') || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) return; var k = e.key.toLowerCase(), c = e.metaKey || e.ctrlKey; if (!B.edit) return;
      if (c && k === 'z') { e.preventDefault(); if (e.shiftKey) B.redo(); else B.undo(); return; } if (c || e.altKey) return; if ((k === 'delete' || k === 'backspace') && B.sel.length) { e.preventDefault(); B.delSel(); return; }
      if (!TEACH) return; if (k === 'arrowright' || k === 'pagedown') { e.preventDefault(); step(1); } else if (k === 'arrowleft' || k === 'pageup') { e.preventDefault(); step(-1); } else { var m = { v: 'sel', p: 'pen', h: 'hl', e: 'er', s: 'shape', t: 'text', l: 'laser' }[k]; if (m) { e.preventDefault(); B.setTool(m); railUi2(); inkUi(); } else if (/^[1-6]$/.test(k)) { if (B.tool === 'hl') B.hcolor = +k - 1; else B.color = +k - 1; inkUi(); } }
    }
    document.addEventListener('keydown', key);
    function step(d) { var i = B.doc.idx() + d; if (i < 0) return; if (i >= B.doc.pages.length) { LV.toast('最後一頁了，按 ＋ 可以加新的一頁'); return; } B.go(B.doc.pages[i].id); }

    /* ================= 下面那一排 ================= */
    function pagesUi() { var n = $('[data-pn]', bot); if (n) n.textContent = (B.doc.idx() + 1) + ' / ' + B.doc.pages.length; qUi(); inkUi(); }
    function btn(a, ic, tx, cls, extra2) { return '<button type="button" data-a="' + a + '" class="' + (cls || '') + '" ' + (extra2 || '') + '>' + I(ic) + '<span>' + tx + '</span></button>'; }
    function botUi() {
      var h = '', bad = unread && drawer !== 'chat' ? '<u>' + (unread > 9 ? '9+' : unread) + '</u>' : '';
      if (T) h = '<div class="g">' + btn('mic', me.mic ? 'mic' : 'micoff', me.mic ? '麥克風' : '已靜音', me.mic ? '' : 'offx', 'aria-pressed="' + me.mic + '"') + btn('cam', me.cam || opening.v ? 'cam' : 'camoff', opening.v ? '開啟中' : me.cam ? '鏡頭' : '鏡頭關', me.cam || opening.v ? '' : 'offx', 'aria-pressed="' + me.cam + '"') + '</div>'; 
      if (TEACH) h += '<div class="g pg"><button type="button" data-a="prev" aria-label="上一頁">' + I('left') + '</button><button type="button" data-a="pages" class="pn" aria-label="全部頁面"><b data-pn></b><span>頁面</span></button><button type="button" data-a="next" aria-label="下一頁">' + I('right') + '</button><button type="button" data-a="addp" aria-label="加一頁">' + I('plus') + '<span>加頁</span></button></div><div class="g st" role="group" aria-label="給學生看什麼">' + btn('s-board', 'board', '白板', stage === 'board' ? 'on' : '') + btn('s-cam', 'photo', '實物', stage === 'cam' ? 'on' : '') + (T ? btn('s-face', 'face', '大臉', stage === 'face' ? 'on' : '') : '') + '</div>';
      if (T && stage === 'cam') h += '<div class="g">' + btn('snap', 'photo', '拍成一頁', 'hot') + btn('camsel', 'flip', '換鏡頭') + '</div>';
      if (TEACH) h += '<div class="g rgt">' + btn('files', 'file', '講義', drawer === 'files' ? 'on' : '') + (T ? '<button type="button" data-a="ppl" class="' + (drawer === 'ppl' ? 'on' : '') + '">' + I('users') + '<span>同學 <b data-ppl>' + hub.list('s').length + '</b></span></button><button type="button" data-a="chat" class="' + (drawer === 'chat' ? 'on' : '') + '">' + I('chat') + bad + '<span>聊天</span></button>' : '') + '</div>';
      var rl = ST && peer && peer.state === 'relay'; if (ST) h = (rl ? '' : btn('mic', me.mic ? 'mic' : 'micoff', me.mic ? '麥克風開著' : lockMic && up !== peer.o.id ? '老師鎖住了' : '開麥克風', me.mic ? 'live' : '', 'aria-pressed="' + me.mic + '"') + btn('cam', me.cam || opening.v ? 'cam' : 'camoff', opening.v ? '開啟中' : me.cam ? '鏡頭開著' : '開鏡頭', me.cam ? 'live' : '', 'aria-pressed="' + me.cam + '"')) + btn('hand', 'hand', me.hand ? '放下手' : '舉手', me.hand ? 'hot' : '', 'aria-pressed="' + me.hand + '"') + '<button type="button" data-a="chat" class="' + (drawer === 'chat' ? 'on' : '') + '">' + I('chat') + bad + '<span>聊天</span></button>';
      bot.innerHTML = h; var n = $('[data-pn]', bot); if (n) n.textContent = (B.doc.idx() + 1) + ' / ' + B.doc.pages.length;
    }
    bot.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return; var a = t.dataset.a; if (cur) { cur(true); cur = null; }
      if (a === 'mic') setMic(!me.mic); else if (a === 'cam') setCam(opening.v ? false : !me.cam); else if (a === 'hand') { me.hand = !me.hand; sendSt(); botUi(); drawTiles(); if (me.hand) LV.toast('舉手了，等老師叫你', 'ok'); } else if (a === 'chat' || a === 'ppl' || a === 'files') setDrawer(a);
      else if (a === 'prev') step(-1); else if (a === 'next') step(1); else if (a === 'addp') addPage(); else if (a === 'pages') pagesSheet(); else if (a === 's-board') setStage('board'); else if (a === 's-face') setStage('face'); else if (a === 's-cam') { if (PAD) setStage('cam'); else if (hub.stageTrack()) setStage('cam'); else camSheet(); } else if (a === 'camsel') camSheet(); else if (a === 'snap') snapPage(t);
    });
    function addPage() { var c = B.doc.now().bg; B.addPages([LV.newPage(c.f ? { k: 'plain', th: 'w' } : { k: c.k, th: c.th })]); if (stage !== 'board') setStage('board'); }
    var BGS = [['plain', 'w', '白板'], ['grid', 'w', '方格'], ['dot', 'w', '點點'], ['line', 'w', '橫線'], ['plain', 'g', '綠板'], ['grid', 'g', '綠板方格']];
    function pagesSheet() {
      LV.sheet({ title: '全部頁面', wide: true, dark: true, html: '<div class="pgs"></div><p class="lab">這一頁的底</p><div class="bgs">' + BGS.map(function (b, i) { return '<button type="button" data-bg="' + i + '"><canvas width="160" height="90"></canvas><span>' + b[2] + '</span></button>'; }).join('') + '</div>', on: function (b, close) {
        var box = $('.pgs', b); function draw() { box.innerHTML = B.doc.pages.map(function (p, i) { return '<div class="pgi' + (p.id === B.doc.cur ? ' on' : '') + '"><button type="button" data-go="' + p.id + '" aria-label="第 ' + (i + 1) + ' 頁"><canvas width="320" height="180"></canvas></button><span>' + (i + 1) + (p.q ? '　' + esc(p.q.l) : '') + '</span>' + (B.doc.pages.length > 1 ? '<button type="button" class="ib" data-rm="' + p.id + '" aria-label="刪掉第 ' + (i + 1) + ' 頁">' + I('trash', 16) + '</button>' : '') + '</div>'; }).join(''); LV.$$('[data-go] canvas', box).forEach(function (c, i) { var p = B.doc.pages[i], x = c.getContext('2d'); function go() { x.setTransform(1, 0, 0, 1, 0, 0); LV.drawPage(x, p, .1, go); } go(); }); }
        draw(); LV.$$('[data-bg]', b).forEach(function (x, i) { var z = LV.newPage({ k: BGS[i][0], th: BGS[i][1] }); LV.drawPage($('canvas', x).getContext('2d'), z, .17); });
        b.addEventListener('click', function (e) { var t = e.target.closest('button'); if (!t) return; if (t.dataset.go) { B.go(t.dataset.go); close(); } else if (t.dataset.rm) { B.delPage(t.dataset.rm); draw(); LV.toast('刪掉了，按「復原」可以找回來'); } else if (t.dataset.bg) { var g = BGS[+t.dataset.bg]; if (B.doc.now().bg.f) { LV.toast('這一頁是講義，不能換底'); return; } B.setBg({ k: g[0], th: g[1] }); close(); } });
      } });
    }

    /* ================= 其他 ================= */
    function hint(tx, act, ms) { hintEl.hidden = false; hintEl.innerHTML = '<span></span>' + (act ? '<button type="button" class="b sm pri"></button>' : '') + '<button type="button" class="ib" aria-label="關閉">' + I('x', 18) + '</button>'; $('span', hintEl).textContent = tx; var hide = function () { hintEl.hidden = true; }; if (act) { var b = $('.b', hintEl); b.textContent = act[0]; b.addEventListener('click', function () { hide(); act[1](); }); } $('.ib', hintEl).addEventListener('click', hide); if (ms) setTimeout(hide, ms); }
    var padSh = null, topR = $('.rt-r', root); topR.innerHTML = (T ? (o.rec ? '<span class="recd"><i></i>錄回放中</span>' : '') + '<button type="button" class="b padb" data-a="pad">' + I('tablet', 18) + '<span>平板寫字</span></button><button type="button" class="ib" data-a="more" aria-label="更多">' + I('more') + '</button><button type="button" class="b bad" data-a="end">下課</button>' : '<button type="button" class="b" data-a="leave">' + I('leave', 18) + '離開</button>');
    topR.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return; var a = t.dataset.a;
      if (a === 'leave') LV.ask('要離開教室嗎？', PAD ? '離開後可以再連一次。' : '離開後可以再進來。', '離開').then(function (y) { if (y) finish('leave'); });
      else if (a === 'end') { var n = hub.list('s').length; LV.ask('下課？', (n ? '教室裡還有 ' + n + ' 位學生。' : '') + '白板和回放會自動存好，學生可以在課表下面看。', '下課', true, '繼續上課').then(function (y) { if (y) finish('end'); }); }
      else if (a === 'pad') padSh = LV.auxSheet('pad');
      else if (a === 'more') LV.sheet({ title: '更多', dark: true, html: '<div class="mlist"><button data-a="pickcam">' + I('cam') + '<b>換鏡頭</b><span>這台有好幾支鏡頭，或鏡頭沒有畫面時</span></button><button data-a="phone">' + I('phone') + '<b>用手機當實物鏡頭</b><span>拍真的白板或課本</span></button><button data-a="finger">' + I('hand') + '<b>手指' + (B.finger ? '不要' : '可以') + '寫字</b><span>用觸控筆時，關掉比較不會誤畫</span></button><button data-a="full">' + I('full') + '<b>全螢幕</b></button><button data-a="rep">' + I('copy') + '<b>複製檢查資訊</b><span>卡住或鏡頭有問題時，貼給幫忙修的人</span></button></div>', on: function (b, close) { b.addEventListener('click', function (e) { var q = e.target.closest('[data-a]'); if (!q) return; close(); if (q.dataset.a === 'pickcam') camPick(); else if (q.dataset.a === 'phone') LV.auxSheet('cam'); else if (q.dataset.a === 'rep') LV.copyReport(); else if (q.dataset.a === 'finger') { B.finger = !B.finger; LV.ls('finger', B.finger ? '1' : '0'); LV.toast(B.finger ? '手指可以寫字了' : '手指不會畫線了，只有筆可以'); } else if (q.dataset.a === 'full') { var d = document; if (d.fullscreenElement) d.exitFullscreen(); else if (d.documentElement.requestFullscreen) d.documentElement.requestFullscreen().catch(function () {}); else LV.toast('這台裝置不支援，請把網頁加到主畫面。'); } }); } });
    });
    function back(e) { if (document.hidden || dead) return; if (e) { camW.rest(2500); micW.rest(2500); LV.Audio.ctx(); } LV.$$('video,audio', root).forEach(function (v) { if (v.srcObject && v.paused) v.play().catch(function () {}); }); } document.addEventListener('visibilitychange', back); if (!PAD) every(5000, back);
    var lag = { n: 0, max: 0, at: 0, log: 0 }; every(1000, function () { var n = Date.now(), d = n - lag.at - 1000; if (lag.at && d > 350 && d < 20000 && !document.hidden && !lag.hid) { lag.n++; lag.max = Math.max(lag.max, d); if (n - lag.log > 30000) { lag.log = n; LV.log('畫面卡住 ' + d + ' 毫秒'); } } lag.at = n; lag.hid = document.hidden; $('.clk', root).textContent = LV.dur(n - t0); });
    var lock = null; function wake() { if (navigator.wakeLock && !document.hidden) navigator.wakeLock.request('screen').then(function (l) { lock = l; }).catch(function () {}); } wake(); document.addEventListener('visibilitychange', wake);

    /* ================= 結束 ================= */
    function finish(why) {
      if (dead) return Promise.resolve(); dead = true; timers.forEach(clearInterval); offs.forEach(function (f) { f(); }); document.removeEventListener('keydown', key); document.removeEventListener('visibilitychange', wake); document.removeEventListener('visibilitychange', back); window.removeEventListener('resize', layout); window.removeEventListener('beforeunload', guard); document.removeEventListener('visibilitychange', flushHide); document.removeEventListener('visibilitychange', sendSt); window.removeEventListener('pagehide', flushHide); LV.$$('.back').forEach(function (b) { b.remove(); }); if (lock) lock.release().catch(function () {});
      ['v', 'a'].forEach(function (k) { if (o.media && o.media[k]) o.media[k].stop(); });
      var p = Promise.resolve(), res = { why: why }; clearTimeout(soon);
      if (T) {
        if (hub.local.stage) hub.local.stage.stop(); if (wall) { clearInterval(wall.t); wall = null; }
        if (why === 'end') {
          cast({ t: 'end' }); relay.flush(); var ids = hub.list().map(function (x) { return x.id; }), cover = el('<div class="saving"><i class="spin"></i><b>正在存白板和回放…</b><span>先不要關掉</span></div>'); document.body.appendChild(cover); saver.all();
          p = LV.wait(500).then(function () { return Promise.all([saver.save(), rec ? rec.finish() : null]); }).then(function (r) {
            var rp = r[1], used = {}; B.doc.pages.forEach(function (g) { LV.pagePics(g).forEach(function (z) { used[z[0]] = 1; }); }); var n = B.doc.pages.filter(function (g) { return g.it.length || g.bg.f; }).length, L = { st: 'done', endedAt: Date.now(), pages: n, shots: extra.filter(function (x) { return used[x]; }), cnt: Object.keys(att).length }; if (rp) L.rep = rp; if (!saver.err) LV.ls('bk', null); res.att = att; res.pages = n; res.rep = rp; res.ms = Date.now() - t0;
            return Promise.all([LV.put('lesson/' + o.lesson.id, L, true), LV.put('att/' + o.lesson.id, { j: JSON.stringify(att), chat: JSON.stringify(chat.slice(-300)), at: Date.now() }), LV.put('room/main', { on: false, lesson: o.lesson.id, sess: o.sess, at: Date.now() })]);
          }).then(function () { return relay.stop(); }).then(function () { return LV.drop(ids.reduce(function (a, x) { return a.concat(['in/' + x, 'ans/' + x, 'up/' + x]); }, [])).catch(function () {}); }).catch(function (e) { console.error(e); res.err = e; }).then(function () { hub.stop(); cover.remove(); });
        } else { saver.save(); if (rec) rec.finish(); relay.stop(); hub.stop(); }
        if (dry) dry.audio(null);
      } else { if (relayOff) relayOff(); peer.stop(); LV.ref('in/' + peer.o.id).delete().catch(function () {}); LV.ref('up/' + peer.o.id).delete().catch(function () {}); }
      return p.then(function () { LV.$$('audio', root).forEach(LV.Audio.free); B.destroy(); root.remove(); document.documentElement.classList.remove('inroom'); LV.Audio.session(false); if (o.onExit) o.onExit(res); });
    }
    R.stat = function () { return { q: B.quality(), lag: lag.n, max: lag.max, n: hub ? hub.list('s').length : 0 }; }; R.finish = finish; R.peerSess = function (s, cfg) { if (!T && !dead && peer.o.sess !== s) { hello = false; hadRelay = {}; if (relayOff) { relayOff(); relayOff = null; } peer.setSess(s, cfg); } };
    R.say = say; R.setStage = setStage; R.setMic = setMic; R.setCam = setCam; R.setUp = setUp; R.givePen = givePen; R.useStage = useStage; R.state = function () { return { stage: stage, chat: chat, me: me, up: up, hands: hands, drawer: drawer, pen: myPen, att: att, dead: dead }; }; R.addWidget = addWidget;
    if (ST && root.clientWidth < 900 && root.clientHeight > root.clientWidth * 1.05) { drawer = 'chat'; dr.hidden = false; dr.dataset.k = 'chat'; drawDrawer(); }
    railUi(); botUi(); if (!T) names.t = ''; drawTiles(); inkUi(); pagesUi(); layout(); setTimeout(layout, 60); setTimeout(layout, 400);
    return R;
  };
/* 老師平常 640×480 就很清楚（學生那邊是小格子），切到「大臉」才開 720p；救過一次還斷（lv=1）就用最省的 */
  LV.camOf = function (teacher, face, lv, big) { var z = !teacher ? [320, 240, 15] : lv ? [480, 360, 15] : big ? [1280, 720, 24] : [640, 480, 15]; return { width: { ideal: z[0] }, height: { ideal: z[1] }, frameRate: { ideal: z[2] }, facingMode: (teacher && face) || 'user' }; };
  LV.widgetThumb = function (c, k) { var w = LV.W[k], x = c.getContext('2d'), show = { fadd: { p: 2 }, fmul: { p: 3 }, area: { t: 1 }, net: { t: .55 }, fold: { t: .45 }, sym: { t: .3 }, solid: { n: 6, s: 2 }, mir: { p: 7 }, bar: { k1: 2 } }[k] || {}, s = Math.min(c.width / w.w, c.height / w.h) * .94; function go() { x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height); x.translate((c.width - w.w * s) / 2, (c.height - w.h * s) / 2); x.scale(s, s); w.draw(x, Object.assign({}, w.def, show), LV.wpal(0)); } go(); if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(go); };
})();
