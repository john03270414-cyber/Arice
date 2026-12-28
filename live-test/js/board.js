/* 白板引擎：所有動作都是「一個小指令（op）」，老師、學生、手寫板、回放都吃同一種指令，畫面才會一樣。
   座標固定 3200×1800，跟螢幕大小無關。
   op：s 開始一筆／a 接著畫／e 畫完／i 放東西／x 刪／r 放回來／u 改屬性（ms=動畫）／clr 清空這頁
       pg+ 加頁／pg- 刪頁／go 換頁／bg 換底／l 雷射筆 */
(function () {
  'use strict';
  var LV = window.LV, W = 3200, H = 1800, TAU = Math.PI * 2;
  var FONT = '"LXGW WenKai TC","BiauKai","DFKai-SB","Kaiti TC",serif';
  /* 每個顏色有兩種：白板用、綠板用（粉筆） */
  var INK = [['#23262b', '#f4f1e6'], ['#d4342b', '#ff9d8c'], ['#1d62c4', '#9fd0f2'], ['#1f8a4c', '#a8e0a0'], ['#e07a00', '#ffcf6b'], ['#8038b5', '#d9b8f5']];
  var HLC = [['#ffd400', '#ffe04a'], ['#ff7eb0', '#ff9fc4'], ['#5ed0ff', '#8adcff'], ['#8fe36a', '#a9ee8c'], ['#ffb03a', '#ffc264'], ['#c79bff', '#d6b6ff']];
  var PAPER = { w: '#ffffff', g: '#1f4a3b' };
  LV.INK = INK; LV.HLC = HLC; LV.PAPER = PAPER; LV.BW = W; LV.BH = H; LV.BFONT = FONT;

  function th(pg) { return pg && pg.bg && pg.bg.th === 'g' && !pg.bg.f ? 1 : 0; }
  LV.inkOf = function (c, t, hl) { var p = (hl ? HLC : INK)[c] || INK[0]; return p[t ? 1 : 0]; };

  /* ---------- 幾何 ---------- */
  function segD2(px, py, ax, ay, bx, by) { var dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? LV.clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0, x = ax + t * dx - px, y = ay + t * dy - py; return x * x + y * y; }
  function bbox(it) {
    var x = it.dx || 0, y = it.dy || 0;
    if (it.k === 'p' || it.k === 'h') { if (!it._b) { var a = 1e9, b = 1e9, c = -1e9, d = -1e9, q = it.pts; for (var i = 0; i < q.length; i += 3) { if (q[i] < a) a = q[i]; if (q[i] > c) c = q[i]; if (q[i + 1] < b) b = q[i + 1]; if (q[i + 1] > d) d = q[i + 1]; } var m = it.w / 2 + 2; it._b = [a - m, b - m, c + m, d + m]; } return [it._b[0] + x, it._b[1] + y, it._b[2] + x, it._b[3] + y]; }
    if (it.k === 'ln' || it.k === 'ar' || it.k === 'rc' || it.k === 'el') { var w = it.w / 2 + 2; return [Math.min(it.x1, it.x2) - w + x, Math.min(it.y1, it.y2) - w + y, Math.max(it.x1, it.x2) + w + x, Math.max(it.y1, it.y2) + w + y]; }
    if (it.k === 't') { var s = textSize(it); return [it.x, it.y, it.x + s.w, it.y + s.h]; }
    return [it.x, it.y, it.x + it.w, it.y + it.h];
  }
  LV.bbox = bbox;
  function hit(it, px, py, r) {
    var b = bbox(it); if (px < b[0] - r || px > b[2] + r || py < b[1] - r || py > b[3] + r) return false;
    var x = px - (it.dx || 0), y = py - (it.dy || 0), R, i;
    if (it.k === 'p' || it.k === 'h') { var q = it.pts; R = r + it.w / 2; R *= R; if (q.length === 3) return segD2(x, y, q[0], q[1], q[0], q[1]) <= R; for (i = 0; i + 5 < q.length; i += 3) if (segD2(x, y, q[i], q[i + 1], q[i + 3], q[i + 4]) <= R) return true; return false; }
    if (it.k === 'ln' || it.k === 'ar') { R = r + it.w / 2; return segD2(x, y, it.x1, it.y1, it.x2, it.y2) <= R * R; }
    if (it.k === 'rc') { R = r + it.w / 2; R *= R; return segD2(x, y, it.x1, it.y1, it.x2, it.y1) <= R || segD2(x, y, it.x2, it.y1, it.x2, it.y2) <= R || segD2(x, y, it.x2, it.y2, it.x1, it.y2) <= R || segD2(x, y, it.x1, it.y2, it.x1, it.y1) <= R; }
    if (it.k === 'el') { var cx = (it.x1 + it.x2) / 2, cy = (it.y1 + it.y2) / 2, rx = Math.max(1, Math.abs(it.x2 - it.x1) / 2), ry = Math.max(1, Math.abs(it.y2 - it.y1) / 2), d = Math.hypot((x - cx) / rx, (y - cy) / ry); return Math.abs(d - 1) * Math.min(rx, ry) <= r + it.w / 2; }
    return true;
  }

  /* ---------- 文字（3/4 會排成直式分數，1又3/4 是帶分數） ---------- */
  var mctx = document.createElement('canvas').getContext('2d');
  function layoutText(it) {
    var s = it.s, lines = String(it.tx || '').split('\n'), out = [], y = 0, wmax = 0;
    lines.forEach(function (ln) {
      var parts = [], re = /(?:(\d+)又)?(\d+)\/(\d+)/g, last = 0, m, x = 0, frac = false;
      while ((m = re.exec(ln))) { if (m.index > last) parts.push({ t: ln.slice(last, m.index) }); if (m[1]) parts.push({ t: m[1] }); parts.push({ n: m[2], d: m[3] }); frac = true; last = m.index + m[0].length; }
      if (last < ln.length) parts.push({ t: ln.slice(last) });
      var lh = frac ? s * 1.95 : s * 1.35, base = frac ? y + s * 1.32 : y + s * 1.02;
      parts.forEach(function (p) {
        p.x = x;
        if (p.t != null) { mctx.font = s + 'px ' + FONT; p.w = mctx.measureText(p.t).width; }
        else { mctx.font = s * .82 + 'px ' + FONT; p.nw = mctx.measureText(p.n).width; p.dw = mctx.measureText(p.d).width; p.w = Math.max(p.nw, p.dw) + s * .34; }
        x += p.w; p.y = base;
      });
      out = out.concat(parts); wmax = Math.max(wmax, x); y += lh;
    });
    return { p: out, w: Math.max(wmax, s * .5), h: y };
  }
  var seen = {}, fontCb = [];
  LV.onFont = function (f) { fontCb.push(f); return function () { fontCb = fontCb.filter(function (x) { return x !== f; }); }; };
  function needFont(tx) {
    if (!document.fonts || !document.fonts.load) return; var nw = ''; String(tx).split('').forEach(function (c) { if (!seen[c] && c > ' ') { seen[c] = 1; nw += c; } }); if (!nw) return;
    document.fonts.load('80px "LXGW WenKai TC"', nw).then(function (a) { if (a.length) fontCb.forEach(function (f) { f(); }); }).catch(function () { nw.split('').forEach(function (c) { delete seen[c]; }); });
  }
  LV.needFont = needFont;
  function textSize(it) { needFont(it.tx); if (!it._l || it._ls !== it.s + '|' + it.tx) { it._l = layoutText(it); it._ls = it.s + '|' + it.tx; } return it._l; }
  LV.drawText = function (c, it, col) {
    var l = textSize(it), s = it.s; c.fillStyle = col; c.strokeStyle = col; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    l.p.forEach(function (p) {
      if (p.t != null) { c.font = s + 'px ' + FONT; c.fillText(p.t, it.x + p.x, it.y + p.y); return; }
      var mid = it.y + p.y - s * .36, cx = it.x + p.x + p.w / 2; c.font = s * .82 + 'px ' + FONT;
      c.fillText(p.n, cx - p.nw / 2, mid - s * .16); c.fillText(p.d, cx - p.dw / 2, mid + s * .84);
      c.lineWidth = Math.max(3, s * .055); c.lineCap = 'round'; c.beginPath(); c.moveTo(cx - p.w / 2 + s * .08, mid); c.lineTo(cx + p.w / 2 - s * .08, mid); c.stroke();
    });
  };

  /* ---------- 畫一筆 ---------- */
  function drawPen(c, it, t) {
    var q = it.pts, n = q.length / 3, ox = it.dx || 0, oy = it.dy || 0, i; if (!n) return;
    if (it.k === 'h') {
      c.save(); c.globalAlpha = t ? .34 : .42; if (!t) c.globalCompositeOperation = 'multiply'; c.strokeStyle = LV.inkOf(it.c, t, true); c.lineWidth = it.w; c.lineCap = n > 1 ? 'butt' : 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(q[0] + ox, q[1] + oy);
      if (n === 1) c.lineTo(q[0] + ox + .1, q[1] + oy);
      for (i = 1; i < n - 1; i++) c.quadraticCurveTo(q[i * 3] + ox, q[i * 3 + 1] + oy, (q[i * 3] + q[i * 3 + 3]) / 2 + ox, (q[i * 3 + 1] + q[i * 3 + 4]) / 2 + oy);
      if (n > 1) c.lineTo(q[n * 3 - 3] + ox, q[n * 3 - 2] + oy); c.stroke(); c.restore(); return;
    }
    c.strokeStyle = c.fillStyle = LV.inkOf(it.c, t); c.lineCap = 'round'; c.lineJoin = 'round';
    var wd = function (p) { return it.w * (.42 + 1.16 * p / 100); };
    if (n === 1) { c.beginPath(); c.arc(q[0] + ox, q[1] + oy, wd(q[2]) / 2, 0, TAU); c.fill(); return; }
    /* 每段用兩點中間當端點，粗細跟著筆壓慢慢變；粗細差不多的連成同一條再畫，寫很滿的頁面才不會卡 */
    var px = q[0], py = q[1], pw = wd(q[2]), lw = 0, stp = Math.max(.35, it.w * .045);
    for (i = 1; i < n; i++) {
      var x = q[i * 3], y = q[i * 3 + 1], w = pw + (wd(q[i * 3 + 2]) - pw) * .45, last = i === n - 1;
      var mx = last ? x : (x + q[i * 3 + 3]) / 2, my = last ? y : (y + q[i * 3 + 4]) / 2, z = Math.round((w + pw) / 2 / stp) * stp;
      if (z !== lw) { if (lw) c.stroke(); lw = z; c.lineWidth = z; c.beginPath(); c.moveTo(px + ox, py + oy); }
      c.quadraticCurveTo(x + ox, y + oy, mx + ox, my + oy); px = mx; py = my; pw = w;
    }
    c.stroke();
  }
  function drawShape(c, it, t) {
    var x = it.dx || 0, y = it.dy || 0, a = it.x1 + x, b = it.y1 + y, d = it.x2 + x, e = it.y2 + y;
    c.strokeStyle = LV.inkOf(it.c, t); c.lineWidth = it.w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
    if (it.k === 'ln') { c.moveTo(a, b); c.lineTo(d, e); }
    else if (it.k === 'ar') { var g = Math.atan2(e - b, d - a), h = Math.max(34, it.w * 4.2); c.moveTo(a, b); c.lineTo(d, e); c.moveTo(d - h * Math.cos(g - .5), e - h * Math.sin(g - .5)); c.lineTo(d, e); c.lineTo(d - h * Math.cos(g + .5), e - h * Math.sin(g + .5)); }
    else if (it.k === 'rc') c.rect(Math.min(a, d), Math.min(b, e), Math.abs(d - a), Math.abs(e - b));
    else c.ellipse((a + d) / 2, (b + e) / 2, Math.abs(d - a) / 2, Math.abs(e - b) / 2, 0, 0, TAU);
    c.stroke();
  }
  function isBack(it) { return it.k === 'i' || it.k === 'w' || it.k === 'cv'; }

  /* ---------- 圖片（講義頁、照片）：由外面給的 loader 去抓 ---------- */
  var pics = {};
  LV.loadPic = null; /* (f, n) → Promise<HTMLImageElement|ImageBitmap> */
  function pic(f, n, cb) {
    var k = f + '_' + n, p = pics[k];
    if (!p) { p = pics[k] = { im: null, w: [], bad: false }; if (LV.loadPic) LV.loadPic(f, n).then(function (im) { p.im = im; p.w.splice(0).forEach(function (x) { x(); }); }).catch(function () { p.bad = true; p.w.splice(0).forEach(function (x) { x(); }); setTimeout(function () { if (pics[k] === p) delete pics[k]; }, 5000); }); }
    if (!p.im && !p.bad && cb && p.w.indexOf(cb) < 0) p.w.push(cb);
    return p;
  }
  LV.pic = pic;
  LV.primePic = function (f, n, im) { pics[f + '_' + n] = { im: im, w: [], bad: false }; };
  LV.whenPic = function (f, n) { return new Promise(function (res) { var p = pic(f, n); if (p.im || p.bad) return res(p.im); p.w.push(function () { res(p.im); }); }); };

  /* 底：白板／綠板＋格線，或講義頁 */
  LV.drawPaper = function (c, pg, cb) {
    var b = pg.bg || {}, t = th(pg), i;
    c.fillStyle = PAPER[t ? 'g' : 'w']; c.fillRect(0, 0, W, H);
    if (b.f) {
      var p = pic(b.f, b.n || 0, cb);
      if (p.im) { var iw = p.im.naturalWidth || p.im.width, ih = p.im.naturalHeight || p.im.height, s = Math.min(W / iw, H / ih); c.imageSmoothingQuality = 'high'; c.drawImage(p.im, (W - iw * s) / 2, (H - ih * s) / 2, iw * s, ih * s); }
      else { c.fillStyle = '#8d938f'; c.font = '64px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.bad ? '這一頁載不進來，等一下會再試' : '講義載入中…', W / 2, H / 2); }
      return;
    }
    var g = 100; c.lineWidth = 2.5; c.strokeStyle = t ? 'rgba(255,255,255,.13)' : 'rgba(40,90,130,.17)'; c.fillStyle = t ? 'rgba(255,255,255,.28)' : 'rgba(40,90,130,.34)'; c.beginPath();
    if (b.k === 'grid') { for (i = g; i < W; i += g) { c.moveTo(i, 0); c.lineTo(i, H); } for (i = g; i < H; i += g) { c.moveTo(0, i); c.lineTo(W, i); } c.stroke(); }
    else if (b.k === 'line') { for (i = 200; i < H; i += 150) { c.moveTo(0, i); c.lineTo(W, i); } c.stroke(); }
    else if (b.k === 'dot') { for (var x = g; x < W; x += g) for (i = g; i < H; i += g) { c.moveTo(x + 4, i); c.arc(x, i, 4, 0, TAU); } c.fill(); }
  };
  function drawBack(c, it, t, cb) {
    if (it.k === 'i') { var p = pic(it.f, it.n || 0, cb); if (p.im) { c.imageSmoothingQuality = 'high'; if (it.c) { var iw = p.im.naturalWidth || p.im.width, ih = p.im.naturalHeight || p.im.height; c.drawImage(p.im, it.c[0] * iw, it.c[1] * ih, (it.c[2] - it.c[0]) * iw, (it.c[3] - it.c[1]) * ih, it.x, it.y, it.w, it.h); } else c.drawImage(p.im, it.x, it.y, it.w, it.h); } else { c.strokeStyle = 'rgba(128,128,128,.5)'; c.lineWidth = 3; c.strokeRect(it.x, it.y, it.w, it.h); } return; }
    if (it.k === 'cv') { c.save(); c.beginPath(); c.rect(it.x, it.y, it.w, it.h); c.clip(); c.fillStyle = t ? '#2f6350' : '#e3ebe6'; c.fillRect(it.x, it.y, it.w, it.h); c.strokeStyle = t ? 'rgba(255,255,255,.10)' : 'rgba(31,74,59,.10)'; c.lineWidth = 16; c.beginPath(); for (var a = -it.h; a < it.w; a += 56) { c.moveTo(it.x + a, it.y + it.h); c.lineTo(it.x + a + it.h, it.y); } c.stroke(); var z = Math.min(110, it.h * .5, it.w * .4); c.font = z + 'px ' + FONT; c.fillStyle = t ? 'rgba(255,255,255,.75)' : '#1f4a3b'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('？', it.x + it.w / 2, it.y + it.h / 2); c.restore(); return; }
    var w = LV.W && LV.W[it.wt]; if (!w) return;
    c.save(); c.translate(it.x, it.y); var s = it.w / w.w; c.scale(s, s); w.draw(c, it._v || it.v, LV.wpal(t)); c.restore();
  }
  function drawInk(c, it, t) { if (it.k === 'p' || it.k === 'h') drawPen(c, it, t); else if (it.k === 't') LV.drawText(c, it, LV.inkOf(it.c, t)); else drawShape(c, it, t); }

  /* 把一頁畫成圖（下載板書、縮圖用） */
  LV.drawPage = function (c, pg, scale, cb) {
    c.save(); c.scale(scale, scale); LV.drawPaper(c, pg, cb); var t = th(pg);
    pg.it.forEach(function (it) { if (isBack(it)) drawBack(c, it, t, cb); });
    /* 螢光筆在白板上用「相乘」，要直接畫在底圖上才會對 */
    pg.it.forEach(function (it) { if (!isBack(it)) drawInk(c, it, t); });
    c.restore();
  };
  LV.pagePics = function (pg) { var a = []; if (pg.bg && pg.bg.f) a.push([pg.bg.f, pg.bg.n || 0]); pg.it.forEach(function (it) { if (it.k === 'i') a.push([it.f, it.n || 0]); }); return a; };

  /* ---------- 文件：純資料，沒有畫面。老師端、學生端、回放都用它 ---------- */
  LV.newPage = function (bg) { return { id: LV.rid(6), bg: bg || { k: 'plain', th: 'w' }, it: [] }; };
  function strip(it) { var o = {}; Object.keys(it).forEach(function (k) { if (k[0] !== '_') o[k] = k === 'v' ? Object.assign({}, it.v) : k === 'pts' ? it.pts.slice() : it[k]; }); return o; }
  LV.stripItem = strip;
  function copyPg(p) { var o = { id: p.id, bg: Object.assign({}, p.bg), it: (p.it || []).map(strip) }; if (p.q) o.q = JSON.parse(JSON.stringify(p.q)); return o; }
  LV.copyPage = copyPg;
  LV.Doc = function (data) {
    var D = { pages: [], cur: '' };
    D.load = function (d) { D.pages = (d && d.pages || []).map(copyPg); if (!D.pages.length) D.pages.push({ id: 'p1', bg: { k: 'plain', th: 'w' }, it: [] }); D.cur = d && D.page(d.cur) ? d.cur : D.pages[0].id; };
    D.page = function (id) { for (var i = 0; i < D.pages.length; i++) if (D.pages[i].id === id) return D.pages[i]; return null; };
    D.now = function () { return D.page(D.cur) || D.pages[0]; };
    D.idx = function (id) { for (var i = 0; i < D.pages.length; i++) if (D.pages[i].id === (id || D.cur)) return i; return 0; };
    D.find = function (pg, id) { for (var i = pg.it.length - 1; i >= 0; i--) if (pg.it[i].id === id) return pg.it[i]; return null; };
    D.dump = function () { return { pages: D.pages.map(copyPg), cur: D.cur }; };
    /* 回傳需要重畫的範圍：'ink' 只多了一筆、'inkall' 筆跡全部、'back' 底層、'page' 換頁、'' 不用 */
    D.apply = function (o) {
      var pg = o.p ? D.page(o.p) : D.now(), it, i;
      switch (o.o) {
        case 's': if (!pg || D.find(pg, o.id)) return ''; pg.it.push({ id: o.id, k: o.k, c: o.c, w: o.w, pts: o.pts.slice(), by: o.by, _live: 1 }); return 'live';
        case 'a': it = pg && D.find(pg, o.id); if (!it) return ''; for (i = 0; i < o.pts.length; i++) it.pts.push(o.pts[i]); it._b = null; return 'live';
        case 'e': it = pg && D.find(pg, o.id); if (!it) return ''; delete it._live; return 'ink';
        case 'i': if (!pg || D.find(pg, o.it.id)) return ''; it = strip(o.it); pg.it.push(it); return isBack(it) ? 'back' : 'ink';
        case 'r': if (!pg) return ''; o.items.forEach(function (x, j) { if (D.find(pg, x.id)) return; x = strip(x); var at = o.at ? o.at[j] : pg.it.length; pg.it.splice(Math.min(at, pg.it.length), 0, x); }); return 'all';
        case 'x': if (!pg) return ''; pg.it = pg.it.filter(function (x) { return o.ids.indexOf(x.id) < 0; }); return 'all';
        case 'u': it = pg && D.find(pg, o.id); if (!it) return ''; if (o.d.v) { if (o.ms) { it._a = { f: Object.assign({}, it._v || it.v), t0: 0, ms: o.ms }; } it.v = Object.assign({}, it.v, o.d.v); if (!o.ms) { it._a = null; it._v = null; } } Object.keys(o.d).forEach(function (k) { if (k !== 'v') it[k] = o.d[k]; }); it._b = null; return isBack(it) ? 'back' : 'inkall';
        case 'clr': if (!pg) return ''; pg.it = []; return 'all';
        case 'bg': if (!pg) return ''; pg.bg = Object.assign({}, o.bg); return 'all';
        case 'pg+': if (D.page(o.page.id)) return ''; D.pages.splice(o.at == null ? D.pages.length : LV.clamp(o.at, 0, D.pages.length), 0, copyPg(o.page)); return 'pages';
        case 'pg-': i = D.idx(o.id); if (D.pages.length < 2 || !D.page(o.id)) return ''; D.pages.splice(i, 1); if (D.cur === o.id) { D.cur = D.pages[Math.min(i, D.pages.length - 1)].id; return 'page'; } return 'pages';
        case 'go': if (!D.page(o.id) || D.cur === o.id) return ''; D.cur = o.id; return 'page';
      }
      return '';
    };
    D.load(data); return D;
  };

  /* ---------- 畫面 ----------
     opt: { edit:bool, by:'t'|sid, onOps(ops), onLaser(x,y), onSel(item|null), onPages(), fingers:bool } */
  LV.Board = function (host, opt) {
    opt = opt || {};
    var B = { doc: LV.Doc(), tool: opt.edit ? 'pen' : 'none', color: 0, size: 1, hcolor: 0, shape: 'ln', edit: !!opt.edit, by: opt.by || 't', finger: LV.ls('finger') !== '0', sel: [], view: { z: 1, x: 0, y: 0 } };
    var root = LV.el('<div class="bdhost"><canvas class="c0"></canvas><canvas class="c1"></canvas><canvas class="c2"></canvas><div class="tags"></div></div>');
    host.appendChild(root);
    var cv = LV.$$('canvas', root), cx = cv.map(function (c) { return c.getContext('2d'); }), tags = LV.$('.tags', root);
    var cw = 0, ch = 0, dpr = 1, fit = 1, ox = 0, oy = 0, need = { b: 1, i: 1, o: 1 }, raf = 0, dead = false;
    var lasers = {}, live = null, marquee = null, preview = null, drag = null, penSeen = false, undo = [], redo = [], buf = null, bufT = 0, qual = 1, slow = 0, slowN = 0, kt = 0, lower = false;
    B.el = root;
    function S() { return fit * B.view.z; }
    function setT(c) { var s = S() * dpr; c.setTransform(s, 0, 0, s, (ox + B.view.x) * dpr, (oy + B.view.y) * dpr); }
    function resize() {
      var r = root.getBoundingClientRect(); if (!r.width || !r.height) return; var d = Math.min(2, window.devicePixelRatio || 1); d = Math.max(Math.min(1, d), Math.min(d, Math.sqrt((matchMedia('(pointer:coarse)').matches ? 2.6e6 : 4.2e6) / (r.width * r.height))) * qual); d = Math.round(d * 100) / 100;
      if (Math.abs(r.width - cw) < .5 && Math.abs(r.height - ch) < .5 && d === dpr) return;
      cw = r.width; ch = r.height; dpr = d; cv.forEach(function (c) { c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); });
      fit = Math.min(cw / W, ch / H); ox = (cw - W * fit) / 2; oy = (ch - H * fit) / 2; clampView(); all();
    }
    function clampView() { var v = B.view, w = W * S(), h = H * S(), fw = W * fit, fh = H * fit; v.x = LV.clamp(v.x, Math.min(0, fw - w), 0); v.y = LV.clamp(v.y, Math.min(0, fh - h), 0); if (v.z <= 1.001) { v.z = 1; v.x = v.y = 0; } }
    function all() { need.b = need.i = need.o = 1; kick(); }
    function kick() { if (!raf && !dead) { kt = performance.now(); raf = requestAnimationFrame(frame); } }
    /* 這台跟不上就自動把白板解析度降一點（寫字順比較重要），等這一筆寫完再換，才不會閃 */
    function pace() { var l = performance.now() - kt; if (!(live || drag) || l > 1000) return; slow = slow * .92 + l * .08; if (++slowN > 40 && slow > 45 && dpr > 1 && qual > .5) { lower = true; slowN = 0; } }
    B.quality = function () { return dpr; };
    function backLater() { need.b = 1; kick(); }
    function clip(c) { c.beginPath(); c.rect(0, 0, W, H); c.clip(); }
    function frame(ts) {
      raf = 0; if (dead) return; pace(); if (lower && !live && !drag) { lower = false; qual *= .75; slow = 0; LV.log('白板自動降低清晰度 ' + qual); resize(); } if (!cw) { resize(); if (!cw) return; }
      var pg = B.doc.now(), t = th(pg), again = false, c;
      pg.it.forEach(function (it) { if (it.k === 'w' && it._a) { need.b = 1; if (!it._a.t0) it._a.t0 = ts; var k = LV.clamp((ts - it._a.t0) / it._a.ms, 0, 1), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, lin = it._a.ms > 1500 ? k : e, v = {}; Object.keys(it.v).forEach(function (q) { var f = it._a.f[q], g = it.v[q]; v[q] = typeof f === 'number' && typeof g === 'number' ? f + (g - f) * lin : g; }); if (k >= 1) { it._a = null; it._v = null; } else { it._v = v; again = true; } } });
      if (need.b) { need.b = 0; c = cx[0]; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv[0].width, cv[0].height); c.save(); setT(c); clip(c); LV.drawPaper(c, pg, backLater); pg.it.forEach(function (it) { if (isBack(it)) drawBack(c, it, t, backLater); }); c.restore(); }
      if (need.i) { need.i = 0; c = cx[1]; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv[1].width, cv[1].height); c.save(); setT(c); clip(c); pg.it.forEach(function (it) { if (!isBack(it) && !it._live) drawInk(c, it, t); }); c.restore(); }
      if (need.o) {
        need.o = 0; c = cx[2]; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv[2].width, cv[2].height); c.save(); setT(c); clip(c);
        var names = '';
        pg.it.forEach(function (it) { if (it._live) { drawInk(c, it, t); if (it.by && it.by !== 't' && it.by !== B.by && opt.nameOf) { var n = it.pts.length; names += tagHtml(opt.nameOf(it.by), it.pts[n - 3], it.pts[n - 2]); } } });
        if (preview) { if (preview.k === 'er') { c.strokeStyle = t ? 'rgba(255,255,255,.7)' : 'rgba(0,0,0,.45)'; c.lineWidth = 2 / S(); c.beginPath(); c.arc(preview.x, preview.y, preview.r, 0, TAU); c.stroke(); } else drawShape(c, preview, t); }
        if (B.edit && B.sel.length) selBox(c, pg, t);
        if (marquee) { c.setLineDash([14, 10]); c.lineWidth = 2.5 / S() * 1.2; c.strokeStyle = t ? '#ffe08a' : '#1d62c4'; c.strokeRect(Math.min(marquee.x1, marquee.x2), Math.min(marquee.y1, marquee.y2), Math.abs(marquee.x2 - marquee.x1), Math.abs(marquee.y2 - marquee.y1)); c.setLineDash([]); }
        Object.keys(lasers).forEach(function (k) { var L = lasers[k]; L.p = L.p.filter(function (q) { return ts - q.t < 700 || !q.t; }); L.p.forEach(function (q) { if (!q.t) q.t = ts; }); if (!L.p.length) { delete lasers[k]; return; } again = true; need.o = 1; c.lineCap = 'round'; for (var i = 1; i < L.p.length; i++) { var a = 1 - (ts - L.p[i].t) / 700; c.strokeStyle = 'rgba(255,45,45,' + (a * .75).toFixed(3) + ')'; c.lineWidth = 26 * a + 3; c.beginPath(); c.moveTo(L.p[i - 1].x, L.p[i - 1].y); c.lineTo(L.p[i].x, L.p[i].y); c.stroke(); } var q = L.p[L.p.length - 1], al = 1 - (ts - q.t) / 700, g = c.createRadialGradient(q.x, q.y, 2, q.x, q.y, 46); g.addColorStop(0, 'rgba(255,255,255,' + al + ')'); g.addColorStop(.28, 'rgba(255,40,40,' + al + ')'); g.addColorStop(1, 'rgba(255,40,40,0)'); c.fillStyle = g; c.beginPath(); c.arc(q.x, q.y, 46, 0, TAU); c.fill(); });
        c.restore(); if (tags.innerHTML !== names) tags.innerHTML = names;
      }
      if (again) kick();
    }
    function tagHtml(n, x, y) { var p = B.toPx(x, y); return '<span style="left:' + Math.round(p[0]) + 'px;top:' + Math.round(p[1]) + 'px">' + LV.esc(n) + '</span>'; }
    function selRect(pg) { var r = null; B.sel.forEach(function (id) { var it = B.doc.find(pg, id); if (!it) return; var b = bbox(it); r = r ? [Math.min(r[0], b[0]), Math.min(r[1], b[1]), Math.max(r[2], b[2]), Math.max(r[3], b[3])] : b.slice(); }); return r; }
    B.selRect = function () { return selRect(B.doc.now()); };
    function canSize(pg) { if (B.sel.length !== 1) return null; var it = B.doc.find(pg, B.sel[0]); return it && (isBack(it) || it.k === 't') ? it : null; }
    function selBox(c, pg, t) {
      var r = selRect(pg); if (!r) return; var m = 14, k = 1 / S(), col = t ? '#ffe08a' : '#1d62c4'; c.strokeStyle = col; c.lineWidth = 2 * k; c.setLineDash([8 * k, 6 * k]); c.strokeRect(r[0] - m, r[1] - m, r[2] - r[0] + 2 * m, r[3] - r[1] + 2 * m); c.setLineDash([]);
      if (canSize(pg)) { c.fillStyle = '#fff'; c.lineWidth = 2.5 * k; c.beginPath(); c.arc(r[2] + m, r[3] + m, 9 * k, 0, TAU); c.fill(); c.stroke(); }
    }
    B.toPx = function (x, y) { return [ox + B.view.x + x * S(), oy + B.view.y + y * S()]; };
    function xy(e) { var r = root.getBoundingClientRect(); return [LV.clamp((e.clientX - r.left - ox - B.view.x) / S(), 0, W), LV.clamp((e.clientY - r.top - oy - B.view.y) / S(), 0, H)]; }
    B.scale = S;

    /* 套用指令＋重畫；local=自己做的，要送出去 */
    function run(ops, local) {
      var pagesChanged = false;
      ops.forEach(function (o) {
        if (o.o === 'l') { laserAt(o.by || 't', o.x, o.y); return; }
        var r = B.doc.apply(o), here = !o.p || o.p === B.doc.cur;
        if (r === 'page') { B.setSel([]); if (!opt.keepView) { B.view = { z: 1, x: 0, y: 0 }; } all(); pagesChanged = true; }
        else if (r === 'pages') pagesChanged = true;
        else if (!r) return;
        else if (!here) return;
        else if (r === 'live') { need.o = 1; kick(); }
        else if (r === 'ink') { var it = B.doc.find(B.doc.now(), o.o === 'e' ? o.id : o.it.id); if (it && !need.i && cw) { var c = cx[1]; c.save(); setT(c); clip(c); drawInk(c, it, th(B.doc.now())); c.restore(); } else need.i = 1; need.o = 1; kick(); }
        else if (r === 'inkall') { need.i = need.o = 1; kick(); }
        else if (r === 'back') { need.b = need.o = 1; kick(); }
        else { if (B.sel.length) B.setSel(B.sel.filter(function (id) { return B.doc.find(B.doc.now(), id); })); all(); }
      });
      if (local && opt.onOps) opt.onOps(ops);
      if (pagesChanged && opt.onPages) opt.onPages();
    }
    B.apply = function (ops) { run(ops, false); };
    B.act = function (ops, inv) { flush(); run(ops, true); if (inv) { undo.push({ u: inv, r: ops }); if (undo.length > 200) undo.shift(); redo = []; hist(); } };
    function hist() { if (opt.onHist) opt.onHist(undo.length, redo.length); }
    B.undo = function () { var h = undo.pop(); if (!h) return; run(h.u, true); redo.push(h); hist(); };
    B.redo = function () { var h = redo.pop(); if (!h) return; run(h.r, true); undo.push(h); hist(); };
    B.load = function (d) { finish(true); B.doc.load(d); B.sel = []; undo = []; redo = []; hist(); all(); if (opt.onPages) opt.onPages(); if (opt.onSel) opt.onSel(null); };
    B.redraw = all;
    B.setSel = function (ids) { var a = B.sel.join(); B.sel = ids; need.o = 1; kick(); if (opt.onSel && (a !== ids.join() || !ids.length)) opt.onSel(ids.length === 1 ? B.doc.find(B.doc.now(), ids[0]) : null); };
    B.setTool = function (t) { finish(true); B.tool = t; if (t !== 'sel') B.setSel([]); root.dataset.tool = t; preview = null; need.o = 1; kick(); };
    B.setEdit = function (v) { finish(true); B.edit = v; if (!v) { B.tool = 'none'; B.sel = []; } root.dataset.tool = B.tool; need.o = 1; kick(); };
    function laserAt(by, x, y) { var L = lasers[by] = lasers[by] || { p: [] }; L.p.push({ x: x, y: y, t: 0 }); if (L.p.length > 60) L.p.shift(); need.o = 1; kick(); }
    B.laserAt = laserAt;

    /* 送出畫到一半的點：每 40 毫秒一包 */
    function flush() { clearTimeout(bufT); bufT = 0; if (buf && buf.pts.length) { var o = buf; buf = { o: 'a', p: o.p, id: o.id, pts: [] }; run2(o); } }
    function run2(o) { if (opt.onOps) opt.onOps([o]); }
    function sizes(k) { return k === 'h' ? [44, 64, 96][B.size] : [7, 11, 20][B.size]; }
    B.width = sizes;

    /* ---------- 手勢 ---------- */
    var ptr = {}, pinch = null, lastTap = 0;
    function touches() { return Object.keys(ptr).filter(function (k) { return ptr[k].type === 'touch'; }); }
    function finish(cancel) {
      flush(); buf = null;
      if (live) {
        var pg = B.doc.page(live.p), it = pg && B.doc.find(pg, live.id);
        if (it) { if (cancel === 'drop') run([{ o: 'x', p: live.p, ids: [live.id] }], true); else { run([{ o: 'e', p: live.p, id: live.id }], true); undo.push({ u: [{ o: 'x', p: live.p, ids: [live.id] }], r: [{ o: 'i', p: live.p, it: strip(it) }] }); redo = []; hist(); } }
        live = null;
      }
      if (cancel) { drag = null; marquee = null; if (preview) { preview = null; } need.o = 1; kick(); }
    }
    function eraseAt(x, y) {
      var pg = B.doc.now(), r = [26, 44, 80][B.size], ids = [];
      preview = { k: 'er', x: x, y: y, r: r };
      pg.it.forEach(function (it) { if (isBack(it) || (B.by !== 't' && it.by !== B.by)) return; if (hit(it, x, y, r)) { ids.push(it.id); drag.items.push(strip(it)); } });
      if (ids.length) run([{ o: 'x', p: pg.id, ids: ids }], true);
      need.o = 1; kick();
    }
    function down(e) {
      if (e.button > 0) return;
      ptr[e.pointerId] = { type: e.pointerType, x: e.clientX, y: e.clientY, t: e.timeStamp };
      if (e.pointerType === 'pen' && !penSeen) { penSeen = true; if (opt.onPen) opt.onPen(); }
      var tc = touches();
      if (e.pointerType === 'touch' && tc.length === 2) {
        finish(live ? 'drop' : true); drag = null; preview = null; var a = ptr[tc[0]], b = ptr[tc[1]];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, v: Object.assign({}, B.view) }; e.preventDefault(); return;
      }
      if (pinch) return;
      try { root.setPointerCapture(e.pointerId); } catch (x) {}
      var draws = B.edit && B.tool !== 'none' && (e.pointerType !== 'touch' || (B.finger && !penSeen) || (B.finger && B.tool === 'sel') || B.tool === 'sel' || B.tool === 'text');
      if (!draws) {
        if (e.pointerType === 'touch' && e.timeStamp - lastTap < 300 && B.view.z > 1) { B.view = { z: 1, x: 0, y: 0 }; all(); lastTap = 0; return; } lastTap = e.timeStamp;
        if (B.view.z > 1) drag = { m: 'pan', id: e.pointerId, x: e.clientX, y: e.clientY, v: Object.assign({}, B.view) }; return;
      }
      e.preventDefault(); if (document.activeElement && document.activeElement !== document.body && document.activeElement.blur) document.activeElement.blur();
      var q = xy(e), pg = B.doc.now(), T = B.tool;
      if (T === 'pen' || T === 'hl') {
        finish(); var k = T === 'pen' ? 'p' : 'h', id = B.by + '.' + LV.rid(7), pr = press(e), o = { o: 's', p: pg.id, id: id, k: k, c: k === 'h' ? B.hcolor : B.color, w: sizes(k), pts: [Math.round(q[0]), Math.round(q[1]), pr], by: B.by };
        live = { id: id, p: pg.id, pid: e.pointerId, lx: q[0], ly: q[1] }; run([o], true); buf = { o: 'a', p: pg.id, id: id, pts: [] };
      } else if (T === 'er') { drag = { m: 'er', id: e.pointerId, items: [], p: pg.id }; eraseAt(q[0], q[1]); }
      else if (T === 'laser') { drag = { m: 'laser', id: e.pointerId, t: 0 }; laser(q, e.timeStamp); }
      else if (T === 'shape') { drag = { m: 'shape', id: e.pointerId }; preview = { k: B.shape, c: B.color, w: sizes('p'), x1: Math.round(q[0]), y1: Math.round(q[1]), x2: Math.round(q[0]), y2: Math.round(q[1]) }; }
      else if (T === 'text') { drag = { m: 'text', id: e.pointerId, q: q }; }
      else if (T === 'sel') selDown(e, q, pg);
    }
    function press(e) { return e.pointerType === 'pen' ? Math.round(LV.clamp(e.pressure || .3, .05, 1) * 100) : 50; }
    function selDown(e, q, pg) {
      var r = selRect(pg), k = 1 / S(), m = 14, it = canSize(pg);
      if (r && it && Math.hypot(q[0] - r[2] - m, q[1] - r[3] - m) < 26 * k) { drag = { m: 'size', id: e.pointerId, it: it.id, p: pg.id, free: it.k === 'cv', o: it.k === 't' ? { s: it.s } : { w: it.w, h: it.h }, x: it.x, y: it.y, bw: r[2] - r[0], t: 0 }; return; }
      var top = null, i; for (i = pg.it.length - 1; i >= 0 && !top; i--) if (!isBack(pg.it[i]) && hit(pg.it[i], q[0], q[1], 14 * k)) top = pg.it[i]; for (i = pg.it.length - 1; i >= 0 && !top; i--) if (isBack(pg.it[i]) && hit(pg.it[i], q[0], q[1], 0)) top = pg.it[i];
      var inSel = r && q[0] > r[0] - m && q[0] < r[2] + m && q[1] > r[1] - m && q[1] < r[3] + m && B.sel.length > 1;
      if (inSel || (top && B.sel.indexOf(top.id) >= 0)) { startMove(e, q, pg); return; }
      if (top) { B.setSel([top.id]); startMove(e, q, pg); return; }
      B.setSel([]); drag = { m: 'mq', id: e.pointerId }; marquee = { x1: q[0], y1: q[1], x2: q[0], y2: q[1] }; need.o = 1; kick();
    }
    function startMove(e, q, pg) { drag = { m: 'move', id: e.pointerId, p: pg.id, x: q[0], y: q[1], t: 0, o: B.sel.map(function (id) { var it = B.doc.find(pg, id); return isBack(it) || it.k === 't' ? { id: id, x: it.x, y: it.y } : { id: id, dx: it.dx || 0, dy: it.dy || 0 }; }) }; }
    function moveOps(dx, dy) { return drag.o.map(function (o) { return { o: 'u', p: drag.p, id: o.id, d: o.x != null ? { x: Math.round(o.x + dx), y: Math.round(o.y + dy) } : { dx: Math.round(o.dx + dx), dy: Math.round(o.dy + dy) } }; }); }
    function laser(q, ts) { laserAt(B.by, q[0], q[1]); if (ts - (drag.t || 0) > 30) { drag.t = ts; if (opt.onLaser) opt.onLaser(Math.round(q[0]), Math.round(q[1])); } }
    function move(e) {
      var p = ptr[e.pointerId]; if (p) { p.x = e.clientX; p.y = e.clientY; }
      if (pinch) { var tc = touches(); if (tc.length < 2) return; var a = ptr[tc[0]], b = ptr[tc[1]], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, r = root.getBoundingClientRect(), z = LV.clamp(pinch.v.z * d / Math.max(20, pinch.d), 1, 5), px = (pinch.cx - r.left - ox - pinch.v.x) / pinch.v.z, py = (pinch.cy - r.top - oy - pinch.v.y) / pinch.v.z; B.view = { z: z, x: mx - r.left - ox - px * z, y: my - r.top - oy - py * z }; clampView(); all(); e.preventDefault(); return; }
      if (live && live.pid === e.pointerId) {
        e.preventDefault(); var ev = e.getCoalescedEvents ? e.getCoalescedEvents() : []; if (!ev.length) ev = [e];
        var pg = B.doc.page(live.p), it = pg && B.doc.find(pg, live.id); if (!it) { live = null; return; }
        ev.forEach(function (x) { var q = xy(x), g = Math.hypot(q[0] - live.lx, q[1] - live.ly); if (g < 4) return; live.lx = q[0]; live.ly = q[1]; var P = [Math.round(q[0]), Math.round(q[1]), press(x)]; it.pts.push(P[0], P[1], P[2]); it._b = null; if (buf) buf.pts.push(P[0], P[1], P[2]); });
        if (!bufT) bufT = setTimeout(flush, 40); need.o = 1; kick(); return;
      }
      if (!drag || drag.id !== e.pointerId) { if (B.tool === 'er' && B.edit && e.pointerType !== 'touch') { var h = xy(e); preview = { k: 'er', x: h[0], y: h[1], r: [26, 44, 80][B.size] }; need.o = 1; kick(); } return; }
      e.preventDefault(); var q = xy(e), now = e.timeStamp;
      if (drag.m === 'pan') { B.view.x = drag.v.x + e.clientX - drag.x; B.view.y = drag.v.y + e.clientY - drag.y; clampView(); all(); }
      else if (drag.m === 'er') { (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(function (x) { var z = xy(x); eraseAt(z[0], z[1]); }); }
      else if (drag.m === 'laser') laser(q, now);
      else if (drag.m === 'shape') { var x2 = q[0], y2 = q[1]; if (e.shiftKey || snap(preview, x2, y2)) { var s = snap(preview, x2, y2, e.shiftKey); if (s) { x2 = s[0]; y2 = s[1]; } } preview.x2 = Math.round(x2); preview.y2 = Math.round(y2); need.o = 1; kick(); }
      else if (drag.m === 'mq') { marquee.x2 = q[0]; marquee.y2 = q[1]; need.o = 1; kick(); }
      else if (drag.m === 'move') { drag.dx = q[0] - drag.x; drag.dy = q[1] - drag.y; if (!drag.go && Math.hypot(drag.dx, drag.dy) * S() < 4) return; drag.go = 1; if (now - drag.t > 33) { drag.t = now; run(moveOps(drag.dx, drag.dy), true); if (opt.onSelMove) opt.onSelMove(); } }
      else if (drag.m === 'size') { var f = LV.clamp((q[0] - 14 - drag.x) / drag.bw, .15, 8); drag.f = f; if (drag.free) drag.wh = [Math.max(60, q[0] - 14 - drag.x), Math.max(60, q[1] - 14 - drag.y)]; if (now - drag.t > 33) { drag.t = now; run([sizeOp(f)], true); if (opt.onSelMove) opt.onSelMove(); } }
    }
    /* 直線接近水平／垂直時自動吸附，圓形和方形接近正的時候也吸附 */
    function snap(p, x, y, force) { var dx = x - p.x1, dy = y - p.y1, L = Math.hypot(dx, dy); if (L < 60) return null; if (p.k === 'ln' || p.k === 'ar') { if (Math.abs(dy) < L * .035) return [x, p.y1]; if (Math.abs(dx) < L * .035) return [p.x1, y]; return null; } if (force || Math.abs(Math.abs(dx) - Math.abs(dy)) < L * .05) { var m = (Math.abs(dx) + Math.abs(dy)) / 2; return [p.x1 + Math.sign(dx) * m, p.y1 + Math.sign(dy) * m]; } return null; }
    function sizeOp(f) { if (drag.wh && f !== 1) return { o: 'u', p: drag.p, id: drag.it, d: { w: Math.round(drag.wh[0]), h: Math.round(drag.wh[1]) } }; return { o: 'u', p: drag.p, id: drag.it, d: drag.o.s ? { s: Math.round(LV.clamp(drag.o.s * f, 40, 500)) } : { w: Math.round(drag.o.w * f), h: Math.round(drag.o.h * f) } }; }
    function up(e) {
      delete ptr[e.pointerId]; if (pinch) { if (touches().length < 2) { pinch = touches().length ? pinch : null; if (B.view.z < 1.06) { B.view = { z: 1, x: 0, y: 0 }; all(); } } return; }
      if (live && live.pid === e.pointerId) { finish(e.type === 'pointercancel' && e.pointerType === 'touch' ? 'drop' : false); return; }
      if (!drag || drag.id !== e.pointerId) return; var d = drag;
      if (d.m === 'er') { preview = null; if (d.items.length) { undo.push({ u: [{ o: 'r', p: d.p, items: d.items }], r: [{ o: 'x', p: d.p, ids: d.items.map(function (x) { return x.id; }) }] }); redo = []; hist(); } }
      else if (d.m === 'shape') { var s = preview; preview = null; if (Math.hypot(s.x2 - s.x1, s.y2 - s.y1) > 12 && e.type !== 'pointercancel') { s.id = B.by + '.' + LV.rid(7); s.by = B.by; var P = B.doc.cur; drag = null; B.act([{ o: 'i', p: P, it: s }], [{ o: 'x', p: P, ids: [s.id] }]); } }
      else if (d.m === 'text') { drag = null; if (e.type !== 'pointercancel' && opt.onText) { var pg = B.doc.now(), old = null; for (var i = pg.it.length - 1; i >= 0 && !old; i--) if (pg.it[i].k === 't' && hit(pg.it[i], d.q[0], d.q[1], 8)) old = pg.it[i]; opt.onText(d.q[0], d.q[1], old); } }
      else if (d.m === 'mq') { var m = marquee, x1 = Math.min(m.x1, m.x2), y1 = Math.min(m.y1, m.y2), x2 = Math.max(m.x1, m.x2), y2 = Math.max(m.y1, m.y2); marquee = null; if (x2 - x1 > 12 || y2 - y1 > 12) B.setSel(B.doc.now().it.filter(function (it) { var b = bbox(it); return b[0] >= x1 && b[2] <= x2 && b[1] >= y1 && b[3] <= y2; }).map(function (it) { return it.id; })); }
      else if (d.m === 'move' && d.go) { var ops = moveOps(d.dx, d.dy); run(ops, true); undo.push({ u: moveOps(0, 0), r: ops }); redo = []; hist(); if (opt.onSelMove) opt.onSelMove(); }
      else if (d.m === 'size' && d.f) { var z = sizeOp(d.f); run([z], true); undo.push({ u: [sizeOp(1)], r: [z] }); redo = []; hist(); if (opt.onSelMove) opt.onSelMove(); }
      drag = null; need.o = 1; kick();
    }
    root.addEventListener('pointerdown', down); root.addEventListener('pointermove', move); root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
    root.addEventListener('pointerleave', function (e) { if (preview && preview.k === 'er' && !drag) { preview = null; need.o = 1; kick(); } });
    root.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    root.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });
    root.addEventListener('wheel', function (e) { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); var r = root.getBoundingClientRect(), z = LV.clamp(B.view.z * Math.exp(-e.deltaY * .01), 1, 5), px = (e.clientX - r.left - ox - B.view.x) / B.view.z, py = (e.clientY - r.top - oy - B.view.y) / B.view.z; B.view = { z: z, x: e.clientX - r.left - ox - px * z, y: e.clientY - r.top - oy - py * z }; clampView(); all(); }, { passive: false });
    B.fit = resize;
    B.zoomReset = function () { B.view = { z: 1, x: 0, y: 0 }; all(); };

    /* 刪掉選到的東西、複製 */
    B.delSel = function () { var pg = B.doc.now(), items = [], at = []; pg.it.forEach(function (it, i) { if (B.sel.indexOf(it.id) >= 0) { items.push(strip(it)); at.push(i); } }); if (!items.length) return; B.act([{ o: 'x', p: pg.id, ids: items.map(function (x) { return x.id; }) }], [{ o: 'r', p: pg.id, items: items, at: at }]); B.setSel([]); };
    B.dupSel = function () { var pg = B.doc.now(), items = pg.it.filter(function (it) { return B.sel.indexOf(it.id) >= 0; }).map(function (it) { var o = strip(it); o.id = B.by + '.' + LV.rid(7); if (o.x != null) { o.x += 70; o.y += 70; } else { o.dx = (o.dx || 0) + 70; o.dy = (o.dy || 0) + 70; } return o; }); if (!items.length) return; var ids = items.map(function (x) { return x.id; }); B.act([{ o: 'r', p: pg.id, items: items }], [{ o: 'x', p: pg.id, ids: ids }]); B.setSel(ids); };
    B.insert = function (it) { var P = B.doc.cur; it.id = B.by + '.' + LV.rid(7); it.by = B.by; B.act([{ o: 'i', p: P, it: it }], [{ o: 'x', p: P, ids: [it.id] }]); return it.id; };
    /* 找一塊沒有東西的空位放 w×h：先左後右、由上往下；放不下就縮小 */
    B.spot = function (w, h, top) { var bs = B.doc.now().it.map(function (it) { var b = bbox(it); return [b[0] - 24, b[1] - 24, b[2] + 24, b[3] + 24]; }), k = 1; for (var t = 0; t < 7; t++, k *= .86) { var W1 = w * k, H1 = h * k; for (var x = 90; x + W1 <= W - 40; x += 230) for (var y = top || 60; y + H1 <= H - 30; y += 30) if (!bs.some(function (b) { return x < b[2] && x + W1 > b[0] && y < b[3] && y + H1 > b[1]; })) return { x: Math.round(x), y: Math.round(y), w: Math.round(W1), h: Math.round(H1) }; } return { x: Math.round((W - w * k) / 2), y: Math.round(H - h * k - 40), w: Math.round(w * k), h: Math.round(h * k) }; };
    B.clear = function () { var pg = B.doc.now(); if (!pg.it.length) return false; var items = pg.it.map(strip); B.act([{ o: 'clr', p: pg.id }], [{ o: 'r', p: pg.id, items: items }]); return true; };
    B.setBg = function (bg) { var pg = B.doc.now(), old = Object.assign({}, pg.bg); B.act([{ o: 'bg', p: pg.id, bg: bg }], [{ o: 'bg', p: pg.id, bg: old }]); };
    B.go = function (id) { B.act([{ o: 'go', id: id }]); };
    B.addPages = function (list, at) { var i = at == null ? B.doc.idx() + 1 : at; B.act(list.map(function (p, j) { return { o: 'pg+', page: p, at: i + j }; }).concat([{ o: 'go', id: list[0].id }])); };
    B.delPage = function (id) { var pg = B.doc.page(id || B.doc.cur); if (!pg || B.doc.pages.length < 2) return; var i = B.doc.idx(pg.id), copy = copyPg(pg); B.act([{ o: 'pg-', id: pg.id }], [{ o: 'pg+', page: copy, at: i }, { o: 'go', id: pg.id }]); };
    /* 改教具數值；ms>0 有動畫。拖滑桿時 undo 只記第一次 */
    var tune = null;
    B.tune = function (id, v, ms) { var pg = B.doc.now(), it = B.doc.find(pg, id); if (!it) return; var old = {}; Object.keys(v).forEach(function (k) { old[k] = it.v[k]; }); var op = { o: 'u', p: pg.id, id: id, d: { v: v } }; if (ms) op.ms = ms; run([op], true); var now = Date.now(); if (tune && tune.id === id && now - tune.t < 900 && !ms && undo[undo.length - 1] === tune.h) { Object.keys(old).forEach(function (k) { if (!(k in tune.h.u[0].d.v)) tune.h.u[0].d.v[k] = old[k]; }); Object.assign(tune.h.r[0].d.v, v); tune.t = now; } else { var h = { u: [{ o: 'u', p: pg.id, id: id, d: { v: old } }], r: [{ o: 'u', p: pg.id, id: id, d: { v: Object.assign({}, v) } }] }; undo.push(h); redo = []; hist(); tune = { id: id, t: now, h: h }; } };
    B.patch = function (id, d) { var pg = B.doc.now(), it = B.doc.find(pg, id); if (!it) return; var old = {}; Object.keys(d).forEach(function (k) { old[k] = it[k]; }); B.act([{ o: 'u', p: pg.id, id: id, d: d }], [{ o: 'u', p: pg.id, id: id, d: old }]); };
    B.destroy = function () { dead = true; cancelAnimationFrame(raf); offFont(); if (ro) ro.disconnect(); window.removeEventListener('resize', resize); root.remove(); };
    var ro = window.ResizeObserver ? new ResizeObserver(function () { resize(); }) : null; if (ro) ro.observe(root); window.addEventListener('resize', resize);
var offFont = LV.onFont(function () { B.doc.pages.forEach(function (p) { p.it.forEach(function (it) { it._l = null; }); }); all(); }); needFont('0123456789+-×÷=.%分數的底高長寬上下面積公分度是對稱軸個層圓心角');
    root.dataset.tool = B.tool; resize(); all(); return B;
  };
})();
