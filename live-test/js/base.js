/* 直播教室共用工具：畫面小零件、時間格式、Firestore 讀寫 */
(function () {
  'use strict';
  var LV = window.LV = window.LV || {};

  /* ---------- 畫面 ---------- */
  LV.$ = function (s, r) { return (r || document).querySelector(s); };
  LV.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  LV.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  LV.el = function (html) { var t = document.createElement('template'); t.innerHTML = html.trim(); return document.adoptNode(t.content.firstChild); };
  LV.rid = function (n) { var a = new Uint8Array(n || 8), s = ''; crypto.getRandomValues(a); for (var i = 0; i < a.length; i++) s += '0123456789abcdefghijklmnopqrstuvwxyz'[a[i] % 36]; return s; };
  LV.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  LV.wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  LV.ls = function (k, v) { try { if (v === undefined) return localStorage.getItem('lv.' + k); if (v === null) localStorage.removeItem('lv.' + k); else localStorage.setItem('lv.' + k, v); } catch (e) { return null; } };

  var toastBox = null;
  LV.toast = function (msg, kind, ms) {
    if (!toastBox) { toastBox = LV.el('<div id="toasts" role="status" aria-live="polite"></div>'); }
    if (!toastBox.isConnected) document.body.appendChild(toastBox);
    var same = Array.prototype.filter.call(toastBox.children, function (c) { return c.textContent === msg; })[0];
    if (same) same.remove();
    var t = LV.el('<div class="toast ' + (kind || '') + '"></div>'); t.textContent = msg; toastBox.appendChild(t);
    while (toastBox.children.length > 3) toastBox.firstChild.remove();
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 260); }, ms || 3200);
  };

  /* 對話框：LV.sheet({title, html, on(el, close), wide}) → {el, close} */
  LV.sheet = function (o) {
    var back = LV.el('<div class="back"><div class="sheet' + (o.wide ? ' wide' : '') + (o.dark ? ' dark' : '') + '" role="dialog" aria-modal="true"><header><h2></h2><button type="button" class="ib" data-x aria-label="關閉">' + LV.icon('x') + '</button></header><div class="bd"></div></div></div>');
    LV.$('h2', back).textContent = o.title || '';
    LV.$('.sheet', back).setAttribute('aria-label', o.title || '');
    var bd = LV.$('.bd', back); bd.innerHTML = o.html || '';
    var prev = document.activeElement, open = true;
    function close(v) { if (!open) return; open = false; document.removeEventListener('keydown', key, true); back.classList.add('out'); setTimeout(function () { back.remove(); }, 180); if (o.onclose) o.onclose(v); try { if (prev && prev.isConnected) prev.focus({ preventScroll: true }); } catch (e) {} }
    function key(e) {
      if (back !== LV.$$('.back').pop()) return;
      if (e.key === 'Escape' && !o.sticky) { e.stopPropagation(); close(); }
      if (e.key === 'Tab') { var f = LV.$$('button,input,select,textarea,a[href]', back).filter(function (x) { return !x.disabled && x.offsetParent !== null; }); if (!f.length) return; var i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
    }
    if (o.sticky) LV.$('[data-x]', back).remove();
    back.addEventListener('pointerdown', function (e) { if (e.target === back && !o.sticky) close(); });
    var xb = LV.$('[data-x]', back); if (xb) xb.addEventListener('click', function () { close(); });
    document.addEventListener('keydown', key, true);
    document.body.appendChild(back);
    if (o.on) o.on(bd, close);
    var fi = LV.$('[autofocus]', bd) || LV.$('input:not([type=checkbox]):not([type=file]),textarea', bd);
    if (fi && matchMedia('(hover:hover)').matches) fi.focus(); else if (xb) xb.focus({ preventScroll: true });
    return { el: bd, close: close, get open() { return open; } };
  };
  /* 確認框：回傳 Promise<boolean> */
  LV.ask = function (title, text, yes, danger, no) {
    return new Promise(function (res) {
      LV.sheet({
        title: title, html: '<p class="ask"></p><div class="acts"><button type="button" class="b" data-n></button><button type="button" class="b ' + (danger ? 'bad' : 'pri') + '" data-y></button></div>',
        onclose: function (v) { res(!!v); },
        on: function (el, close) { LV.$('.ask', el).textContent = text; LV.$('[data-n]', el).textContent = no || '取消'; var y = LV.$('[data-y]', el); y.textContent = yes || '好'; y.addEventListener('click', function () { close(true); }); LV.$('[data-n]', el).addEventListener('click', function () { close(false); }); }
      });
    });
  };
  /* 按鈕忙碌狀態：避免連按兩次 */
  LV.busy = function (btn, label, fn) {
    if (btn.disabled) return Promise.resolve();
    var old = btn.innerHTML; btn.disabled = true; if (label) btn.textContent = label;
    return Promise.resolve().then(fn).catch(function (e) { console.error(e); LV.toast(LV.why(e), 'bad', 5000); }).then(function (v) { if (btn.isConnected) { btn.disabled = false; btn.innerHTML = old; } return v; });
  };
  LV.why = function (e) {
    var c = String(e && (e.code || e.name || e.message) || '');
    if (/permission-denied/.test(c)) return '沒有權限，請重新登入再試一次。';
    if (/resource-exhausted/.test(c)) return '今天的資料庫免費額度用完了，下午 4 點左右會重新計算。';
    if (/unavailable|network|deadline/i.test(c)) return '連不上網路，請檢查 Wi-Fi 再試一次。';
    return (e && e.say) || '沒有成功，請再試一次。';
  };

  /* ---------- 時間 ---------- */
  var WD = '日一二三四五六', CN = '〇一二三四五六七八九';
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  LV.hm = function (t) { var d = new Date(t); return p2(d.getHours()) + ':' + p2(d.getMinutes()); };
  LV.md = function (t) { var d = new Date(t); return (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日'; };
  LV.wd = function (t) { return '星期' + WD[new Date(t).getDay()]; };
  LV.dayKey = function (t) { var d = new Date(t); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  LV.cnum = function (n) { if (n < 10) return CN[n]; var a = Math.floor(n / 10), b = n % 10; return (a > 1 ? CN[a] : '') + '十' + (b ? CN[b] : ''); };
  LV.cnDate = function (t) { var d = new Date(t); return LV.cnum(d.getMonth() + 1) + '月' + LV.cnum(d.getDate()) + '日'; };
  LV.rel = function (t) { var a = new Date(); a.setHours(0, 0, 0, 0); var b = new Date(t); b.setHours(0, 0, 0, 0); var n = Math.round((b - a) / 864e5); return n === 0 ? '今天' : n === 1 ? '明天' : n === 2 ? '後天' : n === -1 ? '昨天' : ''; };
  LV.dur = function (ms) { var s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + p2(m) : m) + ':' + p2(s % 60); };
  LV.localInput = function (t) { var d = new Date(t); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
  LV.p2 = p2;
  LV.kb = function (n) { return n > 1048576 ? (n / 1048576).toFixed(n > 10485760 ? 0 : 1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; };

  /* ---------- Firestore ----------
     直接用原始的 Firestore（不走 shim 的 DB），因為要存二進位（Blob），也要看得到 _uid。
     老師寫的資料沒有 _uid；學生寫的一定有。讀「應該是老師寫的」資料時，用 LV.T() 擋掉學生自己塞的。 */
  LV.fs = null; LV.me = { role: 'none' };
  LV.ref = function (p) { return LV.fs.doc('live_' + p); };
  LV.col = function (c) { return LV.fs.collection('live_' + c); };
  LV.T = function (s) { if (!s.exists) return null; var d = s.data(); return d._uid ? null : d; };
  LV.isT = function () { return LV.me.role === 'teacher'; };
  LV.put = function (p, d, merge) { if (!LV.isT()) d = Object.assign({}, d, { _uid: LV.me.uid }); else if (merge) d = Object.assign({}, d, { _uid: firebase.firestore.FieldValue.delete() }); /* 萬一學生先塞了同名資料，老師一存就蓋掉 */ return LV.ref(p).set(d, merge ? { merge: true } : undefined); };
  LV.blob = function (u8) { return firebase.firestore.Blob.fromUint8Array(u8); };
  LV.u8 = function (b) { return b && b.toUint8Array ? b.toUint8Array() : b; };
  /* 一次刪很多份（每批最多 400） */
  LV.drop = function (paths) {
    var i = 0; function next() { if (i >= paths.length) return Promise.resolve(); var b = LV.fs.batch(); paths.slice(i, i + 400).forEach(function (p) { b.delete(LV.ref(p)); }); i += 400; return b.commit().then(next); }
    return next();
  };
  /* 長字串切成幾份存（一份文件最多 1 MB） */
  LV.cut = function (s, n) { var a = []; for (var i = 0; i < s.length; i += n) a.push(s.slice(i, i + n)); return a.length ? a : ['']; };

  /* 檢查紀錄：鏡頭斷線、畫面卡住都記在這台裝置；老師按「複製檢查資訊」就能傳給幫忙修的人（沒有學生姓名、沒有內容） */
  var dg = []; try { dg = JSON.parse(LV.ls('dg') || '[]') || []; } catch (e) { dg = []; }
  LV.log = function (s) { var d = new Date(); dg.push((d.getMonth() + 1) + '/' + d.getDate() + ' ' + LV.hm(d) + ':' + p2(d.getSeconds()) + ' ' + s); dg = dg.slice(-60); LV.ls('dg', JSON.stringify(dg)); };
  LV.report = function () {
    var n = navigator, r = LV.room, a = ['【直播教室檢查資訊】', n.userAgent, '畫面 ' + innerWidth + '×' + innerHeight + ' @' + devicePixelRatio + '　核心 ' + (n.hardwareConcurrency || '?') + '　記憶體 ' + (n.deviceMemory || '?')];
    try { if (r) { var m = r.o.media || {}, v = m.v && m.v.getSettings(), s = r.stat(); a.push('鏡頭 ' + (v ? v.width + '×' + v.height + ' ' + Math.round(v.frameRate || 0) + '格 ' + m.v.readyState + (m.v.muted ? ' 暫停' : '') : '關') + '　麥克風 ' + (m.a ? m.a.readyState + (m.a.muted ? ' 暫停' : '') : '關') + '　聲音 ' + LV.Audio.ctx().state, '白板清晰度 ' + s.q + '　卡住 ' + s.lag + ' 次，最久 ' + s.max + ' 毫秒　學生 ' + s.n); } } catch (e) { a.push('（讀不到教室狀態）'); }
    return a.concat(dg.slice(-40)).join('\n');
  };
  LV.copyReport = function () {
    var t = LV.report(), ok = function () { LV.toast('複製好了，貼到訊息裡就可以', 'ok'); };
    function old() { var x = LV.el('<textarea readonly style="position:fixed;top:0;left:0;opacity:0"></textarea>'); x.value = t; document.body.appendChild(x); x.select(); x.setSelectionRange(0, t.length); var y = false; try { y = document.execCommand('copy'); } catch (e) {} x.remove(); if (y) ok(); else LV.toast('這個瀏覽器不能複製，請改用截圖。', 'bad'); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, old); else old();
  };

  /* 事件 */
  LV.bus = function () { var h = {}; return { on: function (k, f) { (h[k] = h[k] || []).push(f); return function () { h[k] = h[k].filter(function (x) { return x !== f; }); }; }, emit: function (k, a, b) { (h[k] || []).slice().forEach(function (f) { try { f(a, b); } catch (e) { console.error(e); } }); } }; };
})();
