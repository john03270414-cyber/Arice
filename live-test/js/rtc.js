/* 視訊語音連線
   老師這台是中心（Hub），每位學生各自跟老師連一條線（Peer）。連線用 Firestore 交換一次資料，之後全部直接傳，不佔資料庫額度。
   每條線固定 5 個位置，之後換鏡頭、請同學上台都只是「換軌道」，不用重新連：
     0 v0 學生鏡頭 ↔ 老師的臉   1 a0 學生麥克風 ↔ 老師麥克風
     2 v1 ← 實物鏡頭／分享畫面  3 v2 ← 上台的同學（或全班小格子）  4 a1 ← 其他同學的聲音
   身分檢查：學生寫的連線資料帶 _uid，老師端會去查 members/{_uid}，學生代號對得上才接。 */
(function () {
  'use strict';
  var LV = window.LV, OUT = [0, 1, 2, 3, 4];
  LV.ice = function (cfg) {
    var a = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }], t = cfg && cfg.turn;
    if (t && t.url && t.user && t.cred) { var u = String(t.url).split(/[\s,]+/).filter(Boolean).map(function (x) { return /^turns?:/.test(x) ? x : 'turn:' + x; }); a.push({ urls: u, username: t.user, credential: t.cred }); }
    return a;
  };
  function gather(pc) {
    return new Promise(function (res) {
      if (pc.iceGatheringState === 'complete') return res(); var t = setTimeout(done, 3000);
      function done() { clearTimeout(t); pc.removeEventListener('icegatheringstatechange', ck); pc.removeEventListener('icecandidate', ic); res(); }
      function ck() { if (pc.iceGatheringState === 'complete') done(); }
      function ic(e) { if (!e.candidate) done(); }
      pc.addEventListener('icegatheringstatechange', ck); pc.addEventListener('icecandidate', ic);
    });
  }
  /* 資料通道：太長的訊息自動切段、塞車時排隊 */
  function Wire(dc, on) {
    var q = [], parts = {}, W = { ok: function () { return dc.readyState === 'open'; } };
    dc.bufferedAmountLowThreshold = 131072; dc.onbufferedamountlow = pump;
    function pump() { while (q.length && dc.readyState === 'open' && dc.bufferedAmount < 524288) { try { dc.send(q[0]); } catch (e) { return; } q.shift(); } }
    W.send = function (o) { var s = JSON.stringify(o); if (s.length < 12000) q.push(s); else { var id = LV.rid(5), a = LV.cut(s, 12000); a.forEach(function (x, i) { q.push(JSON.stringify({ _f: id, i: i, n: a.length, s: x })); }); } pump(); };
    dc.addEventListener('open', pump);
    dc.onmessage = function (e) { var o; try { o = JSON.parse(e.data); } catch (x) { return; } if (o._f) { var p = parts[o._f] = parts[o._f] || []; p[o.i] = o.s; if (p.filter(function (x) { return x != null; }).length < o.n) return; delete parts[o._f]; try { o = JSON.parse(p.join('')); } catch (x) { return; } } on(o); };
    return W;
  }
  function limit(sender, kbps, down, fps) { var key = Math.round(kbps) + '/' + down + '/' + fps; if (sender._l === key) return; try { var p = sender.getParameters(); if (!p.encodings || !p.encodings.length) return; var e = p.encodings[0]; e.maxBitrate = kbps * 1000; if (down) e.scaleResolutionDownBy = Math.max(1, down); if (fps) e.maxFramerate = fps; sender._l = key; sender.setParameters(p).catch(function () { sender._l = ''; }); } catch (x) {} }
  LV.limit = limit;

  /* ================= 學生端（也給老師的第二台裝置用） =================
     o: {id, sess, role:'s'|'pad'|'cam', cfg}   事件：state(on|wait|lost|relay) msg(o) laser(o) track(slot, MediaStreamTrack) */
  LV.Peer = function (o) {
    var P = LV.bus(), pc = null, wire = null, lz = null, conn = '', offAns = null, dead = false, tries = 0, timer = 0, lastMsg = 0, tick = 0, tx = {}, state = '';
    P.tracks = { 0: null, 1: null }; P.relay = null; P.o = o;
    function set(s) { if (state !== s) { state = s; P.state = s; P.emit('state', s); } }
    function drop() { clearTimeout(timer); if (offAns) { offAns(); offAns = null; } if (pc) { var x = pc; pc = null; x.ontrack = x.onconnectionstatechange = x.ondatachannel = null; try { x.close(); } catch (e) {} } wire = lz = null; tx = {}; }
    function again(ms) { if (dead) return; drop(); if (state === 'on') set('wait'); timer = setTimeout(connect, ms); }
    function connect() {
      if (dead) return; drop(); var my = conn = LV.rid(8); if (state !== 'relay') set('wait');
      var p = pc = new RTCPeerConnection({ iceServers: LV.ice(o.cfg), bundlePolicy: 'max-bundle' });
      var tr = [p.addTransceiver('video', { direction: 'sendrecv' }), p.addTransceiver('audio', { direction: 'sendrecv' }), p.addTransceiver('video', { direction: 'recvonly' }), p.addTransceiver('video', { direction: 'recvonly' }), p.addTransceiver('audio', { direction: 'recvonly' })];
      tx[0] = tr[0].sender; tx[1] = tr[1].sender; [0, 1].forEach(function (i) { if (P.tracks[i]) tx[i].replaceTrack(P.tracks[i]).catch(function () {}); });
      var dc = p.createDataChannel('m', { ordered: true }), dl = p.createDataChannel('l', { ordered: false, maxRetransmits: 0 });
      var w = Wire(dc, function (m) { lastMsg = Date.now(); if (m.t === 'ping') { w.send({ t: 'pong', at: m.at }); return; } P.emit('msg', m); });
      lz = Wire(dl, function (m) { P.emit('laser', m); });
      dc.addEventListener('open', function () { if (pc !== p) return; clearTimeout(timer); wire = w; tries = 0; lastMsg = Date.now(); set('on'); limit(tx[0], o.role === 'cam' ? 1800 : 180, 1, o.role === 'cam' ? 15 : 12); });
      dc.addEventListener('close', function () { if (pc === p) again(600); });
      p.onconnectionstatechange = function () { if (pc !== p) return; var s = p.connectionState; if (s === 'failed') { tries++; again(400); } else if (s === 'disconnected') { clearTimeout(timer); timer = setTimeout(function () { if (pc === p && p.connectionState !== 'connected') again(100); }, 5000); } else if (s === 'connected' && wire) clearTimeout(timer); };
      timer = setTimeout(function () { if (pc === p && !wire) { tries++; if (tries >= 2 && state !== 'relay' && o.role === 's') { set('relay'); LV.put('in/' + o.id, { relay: true, at: Date.now() }, true).catch(function () {}); } again(state === 'relay' ? 25000 : 300); } }, 14000);
      p.createOffer().then(function (of) { return p.setLocalDescription(of); }).then(function () { return gather(p); }).then(function () {
        if (pc !== p || dead) return; 
        tr.forEach(function (t, i) { P.emit('track', i, t.receiver.track); });
        offAns = LV.ref('ans/' + o.id).onSnapshot(function (s) { var d = LV.T(s); if (!d || d.conn !== my || pc !== p || p.signalingState !== 'have-local-offer') return; if (d.no) { P.emit('no', d.no); return; } p.setRemoteDescription({ type: 'answer', sdp: d.sdp }).catch(function (e) { console.warn('answer', e); again(1500); }); }, function (e) { console.warn('ans', e); });
        return LV.put('in/' + o.id, { sess: o.sess, conn: my, sdp: p.localDescription.sdp, role: o.role, at: Date.now(), relay: state === 'relay' });
      }).catch(function (e) { console.warn('connect', e); P.emit('err', e); if (pc === p) { tries++; again(Math.min(8000, 1500 * tries)); } });
    }
    P.start = function () { connect(); tick = setInterval(function () { if (wire && Date.now() - lastMsg > 13000) again(100); }, 3000); };
    P.send = function (m) { if (wire && wire.ok()) { wire.send(m); return true; } return false; };
    P.sendLaser = function (m) { if (lz && lz.ok()) lz.send(m); };
    P.setTrack = function (i, t) { P.tracks[i] = t; if (tx[i]) return tx[i].replaceTrack(t).catch(function (e) { console.warn('replace', e); }); return Promise.resolve(); };
    P.setSess = function (s, cfg) { o.sess = s; if (cfg) o.cfg = cfg; tries = 0; if (state === 'relay') { state = ''; } connect(); };
    P.retry = function () { tries = 0; connect(); };
    P.pc = function () { return pc; };
    P.stop = function () { dead = true; clearInterval(tick); drop(); };
    return P;
  };

  /* ================= 老師端 =================
     事件：join(p) leave(p) change(p) msg(p, o) laser(p, o) dup()  p={id, sid, name, role, st, ...} */
  LV.Hub = function (o) {
    var H = LV.bus(), peers = H.peers = {}, off = null, dead = false, tick = 0, names = {};
    H.local = { face: null, mic: null, stage: null, wall: null }; H.up = ''; H.useWall = false; H.lockMic = false;
    H.list = function (role) { return Object.keys(peers).map(function (k) { return peers[k]; }).filter(function (p) { return !role || p.role === role; }); };
    function who(id, d) {
      if (!d._uid) return Promise.resolve(/^t_/.test(id) ? { sid: id, name: d.role === 'cam' ? '拍板鏡頭' : '手寫板', t: 1 } : null);
      var ok = function (m) { return m && (id === m.sid || id.indexOf(m.sid + '_') === 0) ? m : null; };
      if (names[d._uid]) return Promise.resolve(ok(names[d._uid]));
      return LV.fs.doc('members/' + d._uid).get().then(function (s) { var m = s.exists ? s.data() : null; if (!m || m.role === 'parent' || !m.sid) return null; return ok(names[d._uid] = { sid: m.sid, name: m.name || m.code || '同學' }); });
    }
    function closePc(p) { if (p.pc) { var x = p.pc; p.pc = null; x.ontrack = x.ondatachannel = x.onconnectionstatechange = null; try { x.close(); } catch (e) {} } p.wire = p.lz = null; unmix(p); }
    H.kick = function (id, why) { var p = peers[id]; if (!p) return; if (p.wire) p.wire.send({ t: 'bye', why: why || '' }); setTimeout(function () { gone(id); }, 400); };
    function gone(id) { var p = peers[id]; if (!p) return; closePc(p); delete peers[id]; if (H.up === id) H.up = ''; H.emit('leave', p); route(); }
    function accept(id, d) {
      who(id, d).then(function (m) {
        if (dead || !m) return; if (o.deny && o.deny(m)) { LV.put('ans/' + id, { conn: d.conn, sess: o.sess, no: 'kicked' }); return; }
        var p = peers[id], fresh = !p; if (p && p.conn === d.conn) { if (!!d.relay !== p.relay && !p.ok) { p.relay = !!d.relay; p.since = Date.now(); H.emit('change', p); } return; }
        if (!p) p = peers[id] = { id: id, sid: m.sid, name: m.name, role: d.role === 'pad' || d.role === 'cam' ? (m.t ? d.role : 's') : 's', st: { cam: false, mic: false, hand: 0 }, pen: false, first: Date.now(), rtt: 0 };
        closePc(p); p.conn = d.conn; p.relay = !!d.relay; p.ok = false; p.since = Date.now();
        if (fresh) H.emit('join', p); else H.emit('change', p);
        var pc = p.pc = new RTCPeerConnection({ iceServers: LV.ice(o.cfg), bundlePolicy: 'max-bundle' }); p.rx = {}; p.tx = {};
        pc.ondatachannel = function (e) {
          var dc = e.channel; if (dc.label === 'l') { p.lz = Wire(dc, function (x) { H.emit('laser', p, x); }); return; }
          var w = Wire(dc, function (x) { p.last = Date.now(); if (x.t === 'pong') { p.rtt = Date.now() - x.at; return; } H.emit('msg', p, x); });
          var open = function () { if (p.pc !== pc) return; p.wire = w; p.ok = true; p.relay = false; p.last = Date.now(); H.emit('open', p); H.emit('change', p); tune(); };
          if (dc.readyState === 'open') open(); else dc.addEventListener('open', open);
        };
        pc.onconnectionstatechange = function () { if (p.pc !== pc) return; if (pc.connectionState === 'failed' || pc.connectionState === 'closed') { p.ok = false; H.emit('change', p); } };
        pc.setRemoteDescription({ type: 'offer', sdp: d.sdp }).then(function () {
          var tr = pc.getTransceivers(); OUT.forEach(function (i) { if (!tr[i]) return; try { tr[i].direction = i < 2 ? 'sendrecv' : 'sendonly'; } catch (e) {} p.tx[i] = tr[i].sender; }); if (tr[0]) p.rx.v = tr[0].receiver.track; if (tr[1]) p.rx.a = tr[1].receiver.track;
          mix(p); route(p); return pc.createAnswer();
        }).then(function (a) { return pc.setLocalDescription(a); }).then(function () { return gather(pc); }).then(function () { if (p.pc !== pc || dead) return; H.emit('media', p); return LV.put('ans/' + id, { conn: d.conn, sess: o.sess, sdp: pc.localDescription.sdp, at: Date.now() }); }).catch(function (e) { console.warn('accept', id, e); if (p.pc === pc) closePc(p); });
      }).catch(function (e) { console.warn('who', e); });
    }

    /* ---------- 送什麼給誰 ---------- */
    function put(p, i, t) { var s = p.tx && p.tx[i]; if (!s || s._t === t) return; s._t = t; s.replaceTrack(t || null).catch(function (e) { console.warn('replaceTrack', i, e); }); }
    function stageOf() { if (H.local.stage) return H.local.stage; var c = H.list('cam').filter(function (p) { return p.ok && p.rx && p.rx.v; })[0]; return c ? c.rx.v : null; }
    H.stageTrack = stageOf;
    function route(only) {
      var up = peers[H.up], uv = up && up.rx ? up.rx.v : null;
      (only ? [only] : H.list()).forEach(function (p) {
        if (p.role === 'cam') { [0, 1, 2, 3, 4].forEach(function (i) { put(p, i, null); }); return; }
        if (p.role === 'pad') { put(p, 0, null); put(p, 1, null); put(p, 2, stageOf()); put(p, 3, null); put(p, 4, null); return; }
        put(p, 0, H.local.face); put(p, 1, H.local.mic); put(p, 2, H.showStage ? stageOf() : null);
        put(p, 3, uv && H.up !== p.id ? uv : H.useWall ? H.local.wall : null); put(p, 4, p.out ? p.out.stream.getAudioTracks()[0] : null);
      }); tune();
    }
    H.route = route;
    H.set = function (k, t) { H.local[k] = t; route(); };
    /* 依照人數分配上傳頻寬：人越多，臉越小；白板是向量，幾乎不佔頻寬 */
    function tune() {
      var s = H.list('s').filter(function (p) { return p.ok; }), n = Math.max(1, s.length), big = H.bigFace;
      s.forEach(function (p) { if (!p.tx) return; limit(p.tx[0], big ? Math.min(900, 7000 / n) : Math.min(320, 3200 / n), big ? 1 : n > 7 ? 3 : 2, big ? 24 : 15); limit(p.tx[2], Math.min(1500, 9000 / n), 1, 15); limit(p.tx[3], Math.min(320, 2600 / n), 1, 15); });
    }
    H.tune = tune;

    /* ---------- 同學的聲音：每個人聽到「除了自己以外」的同學 ---------- */
    function mix(p) {
      if (p.role !== 's' || !p.rx.a) return;
      try {
        var c = LV.Audio.ctx(); p.src = c.createMediaStreamSource(new MediaStream([p.rx.a])); p.gain = c.createGain(); p.gain.gain.value = p.lock ? 0 : 1; p.src.connect(p.gain); p.out = c.createMediaStreamDestination(); p.an = c.createAnalyser(); p.an.fftSize = 512; p.src.connect(p.an); p.buf = new Float32Array(512);
        H.list('s').forEach(function (q) { if (q === p) return; if (q.out) p.gain.connect(q.out); if (q.gain) q.gain.connect(p.out); });
      } catch (e) { console.warn('mix', e); }
    }
    function unmix(p) { ['src', 'gain', 'out', 'an'].forEach(function (k) { if (p[k]) { try { p[k].disconnect(); } catch (e) {} p[k] = null; } }); }
    H.level = function (p) { if (!p.an || !p.an.getFloatTimeDomainData) return 0; p.an.getFloatTimeDomainData(p.buf); var e = 0; for (var i = 0; i < 512; i++) e += p.buf[i] * p.buf[i]; return Math.min(1, Math.sqrt(e / 512) * 6); };
    H.setLock = function (p, v) { p.lock = v; if (p.gain) p.gain.gain.value = v ? 0 : 1; };

    H.send = function (p, m) { if (p.wire && p.wire.ok()) p.wire.send(m); };
    H.cast = function (m, except) { H.list().forEach(function (p) { if (p.id !== except && p.role !== 'cam') H.send(p, m); }); };
    H.castLaser = function (m, except) { H.list().forEach(function (p) { if (p.id !== except && p.lz && p.lz.ok()) p.lz.send(m); }); };
    H.start = function () {
      off = LV.col('in').where('sess', '==', o.sess).onSnapshot(function (q) { q.docChanges().forEach(function (c) { if (c.type === 'removed') { gone(c.doc.id); return; } var d = c.doc.data(); if (d.sdp) accept(c.doc.id, d); }); }, function (e) { console.warn('in', e); H.emit('err', e); });
      tick = setInterval(function () { var now = Date.now(); H.list().forEach(function (p) { if (p.wire) p.wire.send({ t: 'ping', at: now }); if (p.ok && now - p.last > 14000) { p.ok = false; p.lost = now; H.emit('change', p); } if (!p.ok && now - Math.max(p.last || 0, p.since) > (p.relay ? 100000 : 45000)) gone(p.id); }); }, 4000);
    };
    H.gone = gone;
    H.stop = function () { dead = true; clearInterval(tick); if (off) off(); Object.keys(peers).forEach(function (k) { closePc(peers[k]); delete peers[k]; }); };
    return H;
  };

  /* 開鏡頭麥克風；錯誤轉成看得懂的話 */
  /* 系統有時候不回應「開鏡頭」（不成功也不失敗）。一定要限時，不然按鈕會卡死；晚到的鏡頭要關掉，免得佔著。 */
  function gum(c, ms) {
    var p = navigator.mediaDevices.getUserMedia(c); if (!ms) return p;
    return new Promise(function (res, rej) {
      var late = false, t = setTimeout(function () { late = true; rej({ name: 'NoReply' }); }, ms);
      p.then(function (s) { clearTimeout(t); if (late) s.getTracks().forEach(function (x) { x.stop(); }); else res(s); }, function (e) { clearTimeout(t); rej(e); });
    });
  }
  /* 老師選過的鏡頭：記代號和名稱（Safari 的代號會換，用名稱再找一次） */
  LV.cams = function () { return navigator.mediaDevices && navigator.mediaDevices.enumerateDevices ? navigator.mediaDevices.enumerateDevices().then(function (d) { return d.filter(function (x) { return x.kind === 'videoinput'; }); }, function () { return []; }) : Promise.resolve([]); };
  LV.camSave = function (d) { LV.ls('cam', d ? JSON.stringify({ id: d.deviceId, n: d.label }) : null); };
  LV.camSaved = function () { var k = null; try { k = JSON.parse(LV.ls('cam') || 'null'); } catch (e) {} if (!k) return Promise.resolve(''); return LV.cams().then(function (l) { var f = l.filter(function (x) { return x.deviceId && x.deviceId === k.id; })[0] || l.filter(function (x) { return x.label && x.label === k.n; })[0]; return f ? f.deviceId : ''; }); };
  LV.camUse = function (v, id) { if (id) { delete v.facingMode; v.deviceId = { exact: id }; } return v; };
  /* any：指定的鏡頭開不了，就改開任何一支 */
  LV.media = function (c, ms, any) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject({ say: '這個瀏覽器不能開鏡頭和麥克風，請改用 Safari 或 Chrome。' });
    if (c.audio) LV.Audio.session(true);
    return gum(c, ms).catch(function (e) { if (e && /Overconstrained|NotFound/.test(e.name) && c.video && c.video !== true && (any || !c.video.deviceId)) return gum(Object.assign({}, c, { video: true }), ms); throw e; }).catch(function (e) {
      var n = e && e.name, w = c.video ? (c.audio ? '鏡頭和麥克風' : '鏡頭') : '麥克風'; LV.log('開' + w + '失敗：' + n);
      throw { name: n, say: n === 'NoReply' ? w + '沒有回應。請關掉其他正在用' + w + '的程式，再按一次。' : /NotAllowed|Security/.test(n) ? '還沒有允許使用' + w + '。請在網址列旁邊（或「設定 → Safari」）把' + w + '改成允許，再試一次。' : /NotFound|Overconstrained/.test(n) ? '這台裝置找不到' + w + '。' : /NotReadable|Abort/.test(n) ? w + '正在被別的程式使用，請先關掉別的視訊程式。' : w + '打不開，請重新整理再試一次。' };
    });
  };
  /* 看門狗：鏡頭或麥克風斷線、被系統暫停、畫面定住不動，就自動重開。兩分鐘內救 3 次還是不行就放棄，才不會一直閃。
     o: {want() 應該開著嗎, busy() 正在開嗎, track(), video() 正在顯示的 <video>（麥克風不用給）, fix(第幾次), give()}，每 1.2 秒叫一次 tick() */
  LV.Watch = function (name, o) {
    var W = {}, n = 0, first = 0, until = 0, mut = 0, sus = 0, got = false, arm = null, sig = '', cv = null;
    W.rest = function (ms) { until = Math.max(until, Date.now() + ms); mut = sus = 0; arm = null; };
    W.reset = function () { n = 0; W.rest(3000); };
    function bad(why) { var now = Date.now(); if (now - first > 120000) { first = now; n = 0; } n++; W.rest(1000 * n); LV.log(name + why + '（第 ' + n + ' 次）'); if (n > 3) { n = 0; o.give(); } else o.fix(n); }
    /* 縮成很小一張比對：真的鏡頭一定有雜訊，完全一樣就是定住了 */
    function peek(v) { if (!v.videoWidth) return '-'; try { cv = cv || document.createElement('canvas'); cv.width = 24; cv.height = 18; var x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(v, 0, 0, 24, 18); return Array.prototype.join.call(x.getImageData(0, 0, 24, 18).data); } catch (e) { return String(Math.random()); } }
    W.tick = function () {
      if (document.hidden || !o.want() || o.busy() || Date.now() < until) { mut = sus = 0; arm = null; return; } var t = o.track(), v = o.video && o.video();
      if (!t || t.readyState === 'ended') return bad('斷線'); if (t.muted) { if (++mut >= 4) bad('被系統暫停'); return; } mut = 0; if (!v || !v.srcObject) return;
      if (v.paused) { var p = v.play(); if (p) p.catch(function () {}); }
      if (v.requestVideoFrameCallback && (got || arm !== v)) { arm = v; got = false; sus = 0; sig = ''; v.requestVideoFrameCallback(function () { if (arm === v) got = true; }); return; }
      var s = peek(v); if (s !== sig) { sig = s; sus = 0; } else if (++sus >= 3) bad('畫面停住');
    };
    return W;
  };
  LV.MIC = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
})();
