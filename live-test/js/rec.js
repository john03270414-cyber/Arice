/* 存檔：白板自動存檔、上課錄製（指令＋老師聲音）、備援模式、回放 */
(function () {
  'use strict';
  var LV = window.LV, CUT = 300000;

  /* ---------- 白板自動存檔：只存有改的那幾頁 ---------- */
  LV.Saver = function (lesson, doc) {
    var dirty = {}, order = false, busy = null, more = false, parts = {}, S = { q: 0, err: null };
    S.all = function () { doc.pages.forEach(function (p) { dirty[p.id] = 1; }); order = true; };
    S.mark = function (ops) { ops.forEach(function (o) { if (o.o === 'l') return; if (o.o === 'pg+') { dirty[o.page.id] = 1; order = true; } else if (o.o === 'pg-' || o.o === 'go') order = true; else dirty[o.p || doc.cur] = 1; }); };
    S.setParts = function (m) { parts = Object.assign({}, m); };
    S.save = function () {
      if (busy) { more = true; return busy.then(function () { return more ? S.save() : null; }); } more = false;
      var ids = Object.keys(dirty).filter(function (id) { return doc.page(id); }); if (!ids.length && !order) return Promise.resolve();
      /* 這裡一次拿好資料（同一瞬間），再慢慢寫 */
      var w = ids.map(function (id) { var p = doc.page(id); return [id, LV.cut(JSON.stringify(LV.copyPage(p)), CUT)]; }), q = S.q, old = {};
      dirty = {}; order = false; w.forEach(function (x) { old[x[0]] = parts[x[0]] || 0; parts[x[0]] = x[1].length; }); var alive = {}; doc.pages.forEach(function (p) { alive[p.id] = parts[p.id] || 1; }); var meta = { ids: doc.pages.map(function (p) { return p.id; }), cur: doc.cur, parts: alive, q: q, at: Date.now() };
      var chain = Promise.resolve(); w.forEach(function (x) { x[1].forEach(function (s, i) { chain = chain.then(function () { return LV.put('board/' + lesson + '_' + x[0] + '_' + i, { j: s }); }); }); });
      busy = chain.then(function () { return LV.put('board/' + lesson, meta, true); }).then(function () { S.err = null; }).catch(function (e) { S.err = e; ids.forEach(function (id) { dirty[id] = 1; }); order = true; console.warn('save', e); }).then(function () { busy = null; });
      return busy;
    };
    return S;
  };
  LV.loadBoard = function (lesson) {
    return LV.ref('board/' + lesson).get().then(function (s) {
      var m = LV.T(s); if (!m || !m.ids) return null;
      return Promise.all(m.ids.map(function (id) { var n = (m.parts && m.parts[id]) || 1, a = []; for (var i = 0; i < n; i++) a.push(LV.ref('board/' + lesson + '_' + id + '_' + i).get()); return Promise.all(a).then(function (r) { try { return JSON.parse(r.map(function (x) { var d = LV.T(x); return d ? d.j : ''; }).join('')); } catch (e) { return { id: id, bg: { k: 'plain', th: 'w' }, it: [] }; } }); })).then(function (pages) { return { pages: pages, cur: m.cur, q: m.q || 0, parts: m.parts || {}, at: m.at }; });
    });
  };
  LV.boardPaths = function (lesson) { return LV.ref('board/' + lesson).get().then(function (s) { var m = LV.T(s), a = ['board/' + lesson]; if (m && m.ids) m.ids.forEach(function (id) { for (var i = 0; i < ((m.parts && m.parts[id]) || 1); i++) a.push('board/' + lesson + '_' + id + '_' + i); }); return a; }); };

  /* ---------- 錄製 ---------- */
  LV.Recorder = function (lesson, t0, meta, dry) { /* dry：不存檔，只把聲音給備援模式 */
    var R = { ne: 0, na: 0, ns: 0, bytes: 0, dur: 0, onParts: null }, ev = [], evN = 0, aud = [], shot = [], untap = null, enc = null, seg = [], segT = 0, segN = 0, last = 0; Object.keys(meta || {}).forEach(function (k) { if (k in R) R[k] = meta[k]; });
    function now() { return Math.max(0, Date.now() - t0); }
    R.now = now;
    R.ops = function (ops) { var t = now(), s = 0; ops.forEach(function (o) { s += o.pts ? o.pts.length * 4 + 60 : o.o === 'l' ? 40 : JSON.stringify(o).length; }); ev.push([t, ops.map(copy)]); evN += s; if (evN > 180000) R.flush(); };
    function copy(o) { return o.pts ? Object.assign({}, o, { pts: o.pts.slice() }) : JSON.parse(JSON.stringify(o)); }
    R.flush = function () {
      if (!ev.length && !aud.length && !shot.length) return Promise.resolve(); var j = JSON.stringify({ ev: ev, aud: aud, shot: shot }), b = LV.fs.batch(); ev = []; evN = 0; aud = []; shot = []; R.dur = now(); R.bytes += j.length;
      var cuts = LV.cut(j, CUT); cuts.forEach(function (s, i) { b.set(LV.ref('rec/' + lesson + '_e' + R.ne), { j: s, more: i < cuts.length - 1 }); R.ne++; });
      b.set(LV.ref('rec/' + lesson), { ne: R.ne, na: R.na, ns: R.ns, bytes: R.bytes, dur: R.dur, at: Date.now() }); return b.commit().catch(function (e) { console.warn('rec', e); R.err = e; });
    };
    function endSeg() { if (!seg.length) return; var u = LV.Audio.join(seg), d = segN * LV.Audio.BL / LV.Audio.RATE * 1000, i = R.na++, loud = seg.some(function (x) { return x.length > 1; }); seg = []; if (!loud) { R.na--; return; } R.bytes += u.length; LV.put('rec/' + lesson + '_a' + i, { b: LV.blob(u), t: Math.round(segT), d: Math.round(d) }).catch(function (e) { console.warn('aud', e); R.err = e; }); aud.push([i, Math.round(segT), Math.round(d)]); }
    R.audio = function (track) {
      if (untap) { untap(); untap = null; if (enc) { add(enc.end()); } endSeg(); enc = null; } if (!track) return; enc = LV.Audio.Encoder(); segT = -1; segN = 0;
      untap = LV.Audio.tap(track, function (f) { if (enc) add(enc.push(f)); });
    };
    function add(parts) {
      if (!parts.length) return; if (R.onParts) R.onParts(parts); if (dry) return; var A = LV.Audio;
      parts.forEach(function (p) { if (!seg.length) { segT = Math.max(last, now() - 3 * A.BL / A.RATE * 1000 - 60); segN = 0; } seg.push(p); segN++; });
      var ms = segN * A.BL / A.RATE * 1000; last = segT + ms; if ((ms > 40000 && enc && enc.quiet) || ms > 70000) endSeg();
    }
    R.shot = function (blob) { var i = R.ns++, t = now(); return new Response(blob).arrayBuffer().then(function (a) { R.bytes += a.byteLength; shot.push([i, t]); return LV.put('rec/' + lesson + '_s' + i, { b: LV.blob(new Uint8Array(a)), t: t }); }).catch(function (e) { console.warn('shot', e); }); };
    R.finish = function () { R.audio(null); return R.flush().then(function () { return { ne: R.ne, na: R.na, ns: R.ns, bytes: R.bytes, dur: R.dur }; }); };
    return R;
  };
  LV.recPaths = function (lesson, r) { var a = ['rec/' + lesson], i; r = r || {}; for (i = 0; i < (r.ne || 0); i++) a.push('rec/' + lesson + '_e' + i); for (i = 0; i < (r.na || 0); i++) a.push('rec/' + lesson + '_a' + i); for (i = 0; i < (r.ns || 0); i++) a.push('rec/' + lesson + '_s' + i); return a; };

  /* ---------- 備援模式（視訊連不上的學生）：每 1.5 秒把白板、聊天和老師的聲音包成一份 ---------- */
  LV.Relay = function (sess, saver) {
    var Y = { on: false }, buf = [], aud = [], t = 0, q = 0, sent = [];
    function nq() { q = Math.max(q + 1, Date.now()); return q; }
    Y.push = function (m) { if (Y.on) buf.push(m); }; Y.parts = function (p) { if (Y.on) aud = aud.concat(p); };
    Y.flush = function () {
      if (!buf.length && !aud.some(function (x) { return x.length > 1; })) { aud = []; return q; } var n = nq(), d = { sess: sess, q: n, j: JSON.stringify(buf) }; if (aud.length) d.a = LV.blob(LV.Audio.join(aud)); buf = []; aud = [];
      if (d.j.length > CUT) { LV.cut(d.j, CUT).forEach(function (s, i, a) { var m = i ? nq() : n; LV.put('rly/' + sess + '_' + m, { sess: sess, q: m, j: s, more: i < a.length - 1 }); sent.push([Date.now(), 'rly/' + sess + '_' + m]); }); } else { LV.put('rly/' + sess + '_' + n, d).catch(function (e) { console.warn('rly', e); }); sent.push([Date.now(), 'rly/' + sess + '_' + n]); }
      var old = sent.filter(function (x) { return Date.now() - x[0] > 60000; }); if (old.length > 20) { sent = sent.filter(function (x) { return old.indexOf(x) < 0; }); LV.drop(old.map(function (x) { return x[1]; })).catch(function () {}); } return q;
    };
    /* 有新的備援學生：先把目前白板存好，記下「存到第幾包」，學生從那之後接著播 */
    Y.sync = function () { Y.flush(); saver.q = q || nq(); saver.all(); return saver.save(); };
    Y.set = function (v) { if (v === Y.on) return; Y.on = v; clearInterval(t); if (v) t = setInterval(Y.flush, 1500); else { buf = []; aud = []; } };
    Y.stop = function () { clearInterval(t); Y.on = false; return LV.drop(sent.map(function (x) { return x[1]; })).catch(function () {}); };
    return Y;
  };
  /* 學生端收備援 */
  LV.RelayIn = function (lesson, sess, on) {
    var off = null, dead = false, box = LV.Audio.Queue(), part = '', log = [], got = false;
    function load() { return LV.loadBoard(lesson).then(function (b) { if (dead || !b) return; on({ t: 'board', d: b }); got = true; log.forEach(function (x) { if (x[0] > b.q) x[1].forEach(function (m) { if (m.t === 'ops') on(m); }); }); }).catch(function (e) { console.warn('relay', e); }); }
    off = LV.col('rly').where('q', '>', Date.now() - 4000).orderBy('q').onSnapshot(function (s) { s.docChanges().forEach(function (c) {
      if (c.type !== 'added') return; var d = LV.T(c.doc); if (!d || d.sess !== sess) return; part += d.j;
      if (!d.more) { var a = []; try { a = JSON.parse(part); } catch (e) {} part = ''; log.push([d.q, a]); if (log.length > 80) log.shift(); a.forEach(function (m) { if (m.t === 'resync') { load(); return; } if (m.t === 'ops' && !got) return; on(m); }); }
      if (d.a && Date.now() - d.q < 9000) box.play(LV.u8(d.a));
    }); }, function (e) { console.warn('rly in', e); });
    load();
    return function () { dead = true; if (off) off(); };
  };

  /* ---------- 回放 ---------- */
  LV.loadRec = function (lesson, on) {
    return LV.ref('rec/' + lesson).get().then(function (s) {
      var m = LV.T(s); if (!m || !m.ne) return null; var out = { ev: [], aud: [], shot: [], meta: m }, done = 0, a = []; for (var i = 0; i < m.ne; i++) a.push(LV.ref('rec/' + lesson + '_e' + i).get().then(function (x) { if (on) on(++done, m.ne); return LV.T(x); }));
      return Promise.all(a).then(function (ds) { var p = ''; ds.forEach(function (d) { if (!d) { p = ''; return; } p += d.j; if (d.more) return; try { var o = JSON.parse(p); out.ev = out.ev.concat(o.ev); out.aud = out.aud.concat(o.aud || []); out.shot = out.shot.concat(o.shot || []); } catch (e) { console.warn('rec part', e); } p = ''; }); out.ev.sort(function (x, y) { return x[0] - y[0]; }); out.aud.sort(function (x, y) { return x[1] - y[1]; }); out.shot.sort(function (x, y) { return x[1] - y[1]; }); return out; });
    });
  };
  /* 播放器核心：board 用 LV.Board；ui={onTime(vt,dur), onStage(mode, shotIndex), onState(playing)} */
  LV.Player = function (lesson, rec, board, ui) {
    var P = { rate: 1, playing: false }, t = 0, ei = 0, au = P.audio = new Audio(), seg = -1, segs = rec.aud, raf = 0, lastTs = 0, cache = {}, stage = 'board', want = 0; au.preload = 'auto'; try { au.preservesPitch = au.webkitPreservesPitch = true; } catch (e) {}
    /* 沒聲音也沒動作的空檔（例如老師重新整理）剪掉 */
    var iv = segs.map(function (a) { return [a[1], a[1] + a[2]]; }).concat(rec.ev.map(function (e) { return [Math.max(0, e[0] - 400), e[0] + 1500]; })).sort(function (a, b) { return a[0] - b[0]; }), sp = []; iv.forEach(function (x) { var l = sp[sp.length - 1]; if (l && x[0] <= l[1] + 2500) l[1] = Math.max(l[1], x[1]); else sp.push(x.slice()); }); if (!sp.length) sp = [[0, 1000]];
    var acc = 0; sp.forEach(function (x) { x[2] = acc; acc += x[1] - x[0]; }); P.dur = acc;
    function toV(r) { for (var i = sp.length - 1; i >= 0; i--) if (r >= sp[i][0]) return sp[i][2] + Math.min(r, sp[i][1]) - sp[i][0]; return 0; }
    function toR(v) { for (var i = sp.length - 1; i >= 0; i--) if (v >= sp[i][2]) return sp[i][0] + Math.min(v - sp[i][2], sp[i][1] - sp[i][0]); return sp[0][0]; }
    P.marks = []; (function () { var cur = null; rec.ev.forEach(function (e) { e[1].forEach(function (o) { if (o.o === 'go' && o.id !== cur) { cur = o.id; P.marks.push(toV(e[0])); } }); }); })();
    function segAt(r) { for (var i = 0; i < segs.length; i++) if (r >= segs[i][1] - 5 && r < segs[i][1] + segs[i][2] - 30) return i; return -1; }
    function wav(i) { if (!segs[i]) return Promise.reject(); if (!cache[i]) { cache[i] = LV.ref('rec/' + lesson + '_a' + segs[i][0]).get().then(function (s) { var d = LV.T(s); if (!d) throw { code: 'gone' }; return URL.createObjectURL(LV.Audio.wav(LV.Audio.decode(LV.u8(d.b)))); }); cache[i].catch(function () {}); Object.keys(cache).forEach(function (k) { if (Math.abs(k - i) > 2) { cache[k].then(function (u) { URL.revokeObjectURL(u); }).catch(function () {}); delete cache[k]; } }); } return cache[i]; }
    function setStage(s) { stage = s; }
    function shotNow() { var k = -1; for (var i = 0; i < rec.shot.length && rec.shot[i][1] <= t + 50; i++) k = rec.shot[i][0]; return k; }
    function applyTo(r, quiet) {
      while (ei < rec.ev.length && rec.ev[ei][0] <= r) { rec.ev[ei][1].forEach(function (o) { if (o.o === 'init') { board.load(o.d); if (o.st) setStage(o.st); } else if (o.o === 'st') setStage(o.v); else if (quiet) { if (o.o !== 'l') board.doc.apply(o); } else board.apply([o]); }); ei++; }
      if (quiet) { board.doc.pages.forEach(function (p) { p.it.forEach(function (it) { it._a = null; it._v = null; }); }); board.redraw(); }
      ui.onStage(stage, stage === 'cam' ? shotNow() : -1);
    }
    function sound() {
      var i = segAt(t), my = ++want; if (i < 0 || !P.playing) { seg = -1; au.pause(); return; }
      if (seg === i && !au.paused) return; seg = -2;
      wav(i).then(function (u) { if (my !== want || !P.playing) return; var off = function () { return Math.max(0, (t - segs[i][1]) / 1000); }; if (au.src !== u) au.src = u; au.playbackRate = P.rate; try { au.currentTime = off(); } catch (e) {} return au.play().then(function () { if (my !== want) return; if (Math.abs(au.currentTime - off()) > .4) au.currentTime = off(); au.playbackRate = P.rate; seg = i; wav(i + 1).catch(function () {}); }); }).catch(function (e) { if (my === want) { seg = -1; if (e && e.name === 'NotAllowedError') P.pause(); } });
    }
    au.addEventListener('ended', function () { if (seg >= 0) { t = Math.max(t, segs[seg][1] + segs[seg][2]); seg = -1; if (P.playing) sound(); } });
    function loop(ts) {
      raf = 0; if (!P.playing) return; var dt = Math.min(250, ts - (lastTs || ts)); lastTs = ts;
      if (seg >= 0 && !au.paused) t = segs[seg][1] + au.currentTime * 1000; else if (seg !== -2) { t += dt * P.rate; if (segAt(t) >= 0) sound(); }
      for (var i = 0; i < sp.length; i++) if (t > sp[i][1] && sp[i + 1] && t < sp[i + 1][0]) { t = sp[i + 1][0]; sound(); }
      applyTo(t, false); ui.onTime(toV(t), P.dur); if (toV(t) >= P.dur - 20) { P.pause(); return; } raf = requestAnimationFrame(loop);
    }
    P.play = function () { if (P.playing) return; if (toV(t) >= P.dur - 60) P.seek(0); P.playing = true; lastTs = 0; ui.onState(true); sound(); raf = requestAnimationFrame(loop); };
    P.pause = function () { P.playing = false; want++; seg = -1; au.pause(); cancelAnimationFrame(raf); ui.onState(false); };
    P.seek = function (v) { v = LV.clamp(v, 0, P.dur); var r = toR(v), was = t; t = r; if (r < was || !ei) { ei = 0; stage = 'board'; board.load(null); } applyTo(r, true); ui.onTime(v, P.dur); if (P.playing) { seg = -1; au.pause(); sound(); } };
    P.speed = function (r) { P.rate = r; au.playbackRate = r; };
    P.time = function () { return toV(t); };
    P.shot = function (i) { return LV.ref('rec/' + lesson + '_s' + i).get().then(function (s) { var d = LV.T(s); return URL.createObjectURL(new Blob([LV.u8(d.b)], { type: 'image/jpeg' })); }); };
    P.stop = function () { P.pause(); au.removeAttribute('src'); Object.keys(cache).forEach(function (k) { cache[k].then(function (u) { URL.revokeObjectURL(u); }).catch(function () {}); }); };
    return P;
  };
})();
