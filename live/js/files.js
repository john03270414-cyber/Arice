/* 講義：把圖片／PDF 變成一頁一頁的圖存起來；讀圖；把板書做成 PDF 下載 */
(function () {
  'use strict';
  var LV = window.LV, urls = {}, pdfP = null, ROOT = document.currentScript.src.replace(/js\/[^/]*$/, '');
  /* ---------- 讀圖 ---------- */
  LV.picBlob = function (f, n) { return LV.ref('pg/' + f + '_' + n).get().then(function (s) { var d = LV.T(s); if (!d || !d.b) throw { code: 'gone' }; return new Blob([LV.u8(d.b)], { type: 'image/jpeg' }); }); };
  LV.toImg = function (blob) { return new Promise(function (res, rej) { var u = URL.createObjectURL(blob), im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { URL.revokeObjectURL(u); rej({ say: '圖片打不開' }); }; im.src = u; }); };
  LV.loadPic = function (f, n) { var k = f + '_' + n; if (!urls[k]) { urls[k] = LV.picBlob(f, n).then(LV.toImg); urls[k].catch(function () { delete urls[k]; }); } return urls[k]; };

  function toJpeg(cv, q) { return new Promise(function (res, rej) { cv.toBlob(function (b) { if (b) res(b); else rej({ say: '圖片轉換失敗，請再試一次。' }); }, 'image/jpeg', q); }); }
  LV.toJpeg = toJpeg;
  /* 一份文件最多 1 MB：太大就降畫質，再不行就縮小 */
  function fitJpeg(cv, q) { return toJpeg(cv, q).then(function (b) { if (b.size < 880000) return b; if (q > .6) return fitJpeg(cv, q - .1); var c = document.createElement('canvas'); c.width = Math.round(cv.width * .8); c.height = Math.round(cv.height * .8); c.getContext('2d').drawImage(cv, 0, 0, c.width, c.height); return fitJpeg(c, .8); }); }
  function savePage(fid, n, cv) { return fitJpeg(cv, .86).then(function (b) { return new Response(b).arrayBuffer().then(function (a) { return LV.put('pg/' + fid + '_' + n, { b: LV.blob(new Uint8Array(a)), w: cv.width, h: cv.height }).then(function () { return LV.toImg(b).then(function (im) { urls[fid + '_' + n] = Promise.resolve(im); LV.primePic(fid, n, im); return b.size; }); }); }); }); }
  LV.saveCanvas = function (cv, name, lesson) { var fid = 'f' + LV.rid(9); return savePage(fid, 0, cv).then(function (sz) { return LV.put('file/' + fid, { name: name, n: 1, at: Date.now(), lesson: lesson || '', size: sz, w: cv.width, h: cv.height, kind: 'shot' }).then(function () { return { id: fid, name: name, n: 1, w: cv.width, h: cv.height }; }); }); };

  function drawable(file) {
    if (window.createImageBitmap) return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () { return LV.toImg(file); }).catch(bad); return LV.toImg(file).catch(bad);
    function bad() { throw { say: /hei[cf]/i.test(file.type + file.name) ? '這台裝置讀不了 HEIC 照片。請用 iPad 上傳，或先轉成 JPG。' : '「' + file.name + '」不是圖片或 PDF，讀不進來。' }; }
  }
  function lib() {
    return pdfP = pdfP || new Promise(function (res, rej) { var s = document.createElement('script'); s.src = ROOT + 'vendor/pdf.min.js'; s.onload = function () { pdfjsLib.GlobalWorkerOptions.workerSrc = ROOT + 'vendor/pdf.worker.min.js'; res(pdfjsLib); }; s.onerror = function () { pdfP = null; rej({ code: 'network' }); }; document.head.appendChild(s); });
  }
  /* ---------- 一題一頁：認出有外框的題目，再找出「看到這句／解題步驟／答／易錯」的位置 ---------- */
  var SEC = [['看到這句', '看到這句'], ['解題步驟', '解題步驟'], ['答', '答'], ['易錯', '易錯']];
  LV.SEC = SEC;
  function findCards(cv, lines) {
    var W = cv.width, H = cv.height, d = cv.getContext('2d').getImageData(0, 0, W, H).data, x, y, best = null;
    function L(x, y) { var i = (y * W + x) * 4; return (d[i] * 3 + d[i + 1] * 6 + d[i + 2]) / 10; }
    /* 左邊框：最長的直線 */
    for (x = Math.round(W * .015); x < W * .16; x++) { var runs = [], s = -1, sum = 0; for (y = 0; y <= H; y++) { var k = y < H && L(x, y) < 120; if (k && s < 0) s = y; if (!k && s >= 0) { if (y - s > H * .07) { runs.push([s, y]); sum += y - s; } s = -1; } } if (runs.length && (!best || sum > best.sum)) best = { x: x, sum: sum, runs: runs }; }
    if (!best) return [];
    var out = []; best.runs.forEach(function (r) {
      function edge(y0, dir) { for (var i = 0; i < H * .03; i++) { var yy = y0 + dir * i; if (yy < 0 || yy >= H) return -1; var n = 0, t = 0; for (var q = Math.round(W * .25); q < W * .75; q += 3) { t++; if (L(q, yy) < 140) n++; } if (n > t * .85) return yy; } return -1; }
      var top = edge(r[0], -1), bot = edge(r[1] - 1, 1); if (top < 0 || bot < 0) return; var right = W - 1, m = Math.round((r[0] + r[1]) / 2); while (right > W * .5 && L(right, m) > 190) right--;
      var x0 = best.x + 6, x1 = right - 6, y0 = top + 5, y1 = bot - 5, blank = function (yy) { for (var q = x0; q < x1; q += 1) if (L(q, yy) < 236) return false; return true; };
      function up(yy) { yy = Math.round(yy); for (var i = 0; i < H * .02; i++) if (blank(yy - i)) return yy - i; return yy; }
      var inn = lines.filter(function (l) { return l.y > top && l.y < bot && l.x < right; }), lab = inn.filter(function (l) { return /^\d+\s*[-–]\s*\d+/.test(l.s); })[0], cuts = [];
      SEC.forEach(function (z) { var l = inn.filter(function (q) { return z[0] === '答' ? /^答\s*[：:]/.test(q.s) : q.s.indexOf(z[0]) === 0; }).pop(); if (l) cuts.push([z[1], up(l.y - l.h * 1.05)]); }); cuts.sort(function (a, b) { return a[1] - b[1]; });
      /* 每一段右邊的空白切掉，放到白板上才能放大 */
      function ext(a, b) { var q = x1; for (; q > x0 + 40; q -= 2) { var hit = false; for (var yy = a; yy < b; yy += 2) if (L(q, yy) < 200) { hit = true; break; } if (hit) break; } return Math.min(x1, q + 14); }
      function low(a, b) { while (b > a + 10 && blank(b - 1)) b--; return Math.min(y1, b + 6); }
      var cw = x1 - x0, chh = y1 - y0, qe = cuts.length ? cuts[0][1] : y1, segs = cuts.map(function (c, i) { var e = i + 1 < cuts.length ? cuts[i + 1][1] : y1, b = low(c[1], e); return { s: c[0], c: [0, +((c[1] - y0) / chh).toFixed(4), +((ext(c[1], b) - x0) / cw).toFixed(4), +((b - y0) / chh).toFixed(4)] }; });
      var qb = low(y0, qe), ql = inn.filter(function (l) { return l.y < qe && l !== lab && !/^(康軒|南一|翰林)\s*p/.test(l.s) && !/^\d+\s*[-–]\s*\d+/.test(l.s) && !/^題型/.test(l.s); }), qps = [], hs = {}, bh = 0; ql.forEach(function (l) { l.p.forEach(function (q) { qps.push(q); var k = Math.round(q.h); hs[k] = (hs[k] || 0) + q.s.length; }); }); Object.keys(hs).forEach(function (k) { if (hs[k] > 1 && +k > bh) bh = +k; });
      /* 摘要文字：小字（分數、編號、圖上的標示）不要，才看得懂 */
      var big = qps.filter(function (q) { return q.h > bh * .86; }), small = qps.filter(function (q) { return q.h <= bh * .86 && /\d/.test(q.s); }), txt = big.map(function (q) { return q.s; }).join('').replace(/[①-⑨]/g, '').replace(/\s+/g, ' ').trim(); if (small.length && txt.length < 9) txt = '分數計算'; if (!txt) txt = '看圖';
      var head = inn.filter(function (l) { return l.y < y0 + chh * .5 && l.y < qe; }).map(function (l) { return l.s; }).join(' '), pub = ['康軒', '南一', '翰林'].filter(function (p) { return new RegExp(p + '\\s*p').test(head); });
      out.push({ box: [x0, y0, cw, chh], lab: lab ? lab.s.match(/^\d+\s*[-–]\s*\d+/)[0].replace(/\s/g, '').replace('–', '-') : '', q: [0, 0, 1, +((qb - y0) / chh).toFixed(4)], segs: segs, tx: txt.slice(0, 60), pub: pub });
    });
    return out;
  }
  function linesOf(tc, vp) {
    var a = []; tc.items.forEach(function (i) { if (!i.str || !i.str.trim()) return; var t = pdfjsLib.Util.transform(vp.transform, i.transform); a.push({ x: t[4], y: t[5], h: Math.hypot(t[2], t[3]), s: i.str }); });
    a.sort(function (p, q) { return p.y - q.y || p.x - q.x; }); var out = []; a.forEach(function (i) { var l = out[out.length - 1]; if (l && Math.abs(l.y - i.y) < Math.max(2, i.h * .22)) { l.p.push(i); l.h = Math.max(l.h, i.h); } else out.push({ y: i.y, h: i.h, p: [i] }); });
    out.forEach(function (l) { l.p.sort(function (p, q) { return p.x - q.x; }); l.x = l.p[0].x; l.s = l.p.map(function (q) { return q.s; }).join('').trim(); }); return out;
  }

  function openPdf(file) {
    return lib().then(function (L) { return new Response(file).arrayBuffer().then(function (buf) { return L.getDocument({ data: buf, isEvalSupported: false, cMapUrl: ROOT + 'vendor/cmaps/', cMapPacked: true, standardFontDataUrl: ROOT + 'vendor/fonts/' }).promise; }); }).catch(function (e) { throw e && e.name === 'PasswordException' ? { say: '這個 PDF 有設密碼，請先另存一份沒有密碼的。' } : e && (e.code || e.say) ? e : { say: '這個 PDF 打不開，請重新另存一次再試。' }; });
  }
  function render(pg, w) { var v = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: w / v.width }), c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height); return pg.render({ canvasContext: c.getContext('2d', { alpha: false, willReadFrequently: w < 1100 }), viewport: vp, background: '#ffffff' }).promise.then(function () { return { c: c, vp: vp }; }); }

  /* 先看一眼這份檔案：{kind:'img'|'pdf', pages, cards}；cards = 認得出來的題數 */
  LV.scanFile = function (file, on) {
    if (/\.(docx?|pptx?|xlsx?|pages|key)$/i.test(file.name)) return Promise.reject({ say: '「' + file.name + '」請先另存成 PDF 再上傳。' });
    var isPdf = /pdf/i.test(file.type) || /\.pdf$/i.test(file.name), name = file.name.replace(/\.[^.]+$/, '') || '講義'; if (!isPdf) return Promise.resolve({ kind: 'img', name: name, pages: 1, file: file, cards: [] });
    return openPdf(file).then(function (pdf) {
      var n = Math.min(pdf.numPages, 80), i = 1, cards = []; if (pdf.numPages > 80) LV.toast('這份有 ' + pdf.numPages + ' 頁，先讀前 80 頁。', '', 5000);
      function next() { if (i > n) { var L = cards.filter(function (c) { return c.lab; }); if (L.length) cards = L; else if (cards.length < Math.max(2, n * .6)) cards = []; else cards.forEach(function (c, k) { c.lab = '第' + (k + 1) + '題'; }); return { kind: 'pdf', name: name, pages: n, pdf: pdf, cards: cards }; } if (on) on(i, n); return pdf.getPage(i).then(function (pg) { return render(pg, 900).then(function (r) { return pg.getTextContent().then(function (tc) { findCards(r.c, linesOf(tc, r.vp)).forEach(function (c) { c.pg = i; c.box = c.box.map(function (v) { return v / 900; }); cards.push(c); }); r.c.width = r.c.height = 1; pg.cleanup(); i++; return next(); }); }); }); }
      return next();
    });
  };
  /* 真的存進去。how='cards' 一題一頁；'pages' 整頁 */
  LV.importScan = function (sc, how, lesson, on) {
    var fid = 'f' + LV.rid(9), size = 0;
    function meta(d) { d = Object.assign({ name: sc.name, at: Date.now(), lesson: lesson || '', size: size }, d); return LV.put('file/' + fid, d).then(function () { return { id: fid, name: d.name, n: d.n, kind: d.kind }; }); }
    if (sc.kind === 'img') return drawable(sc.file).then(function (im) { if (on) on(1, 1); var w = im.width || im.naturalWidth, h = im.height || im.naturalHeight, k = Math.min(1, 2200 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); return savePage(fid, 0, c).then(function (s) { size = s; return meta({ n: 1, w: c.width, h: c.height, kind: 'img' }); }); });
    var i = 0, cur = null, curN = 0;
    if (how === 'cards') {
      var N = sc.cards.length, next = function () {
        if (i >= N) { if (cur) cur.c.width = cur.c.height = 1; return meta({ n: N, kind: 'cards', cj: JSON.stringify(sc.cards.map(function (c) { return { l: c.lab, q: c.q, s: c.segs, t: c.tx, p: c.pub, a: +(c.box[2] / c.box[3]).toFixed(4) }; })) }); }
        var k = sc.cards[i]; if (on) on(i + 1, N);
        return (curN === k.pg ? Promise.resolve(cur) : sc.pdf.getPage(k.pg).then(function (pg) { if (cur) cur.c.width = cur.c.height = 1; return render(pg, 2100).then(function (r) { cur = r; curN = k.pg; pg.cleanup(); return r; }); })).then(function (r) { var b = k.box.map(function (v) { return Math.round(v * r.c.width); }), c = document.createElement('canvas'); c.width = b[2]; c.height = b[3]; c.getContext('2d').drawImage(r.c, b[0], b[1], b[2], b[3], 0, 0, b[2], b[3]); return savePage(fid, i, c).then(function (s) { size += s; c.width = c.height = 1; }); }).then(function () { i++; return next(); });
      }; return next();
    }
    var W = 0, H = 0, step = function () { if (i >= sc.pages) return meta({ n: sc.pages, w: W, h: H, kind: 'pdf' }); if (on) on(i + 1, sc.pages); return sc.pdf.getPage(i + 1).then(function (pg) { var v = pg.getViewport({ scale: 1 }); return render(pg, v.width > v.height ? 2200 : 1600).then(function (r) { if (!i) { W = r.c.width; H = r.c.height; } return savePage(fid, i, r.c).then(function (s) { size += s; r.c.width = r.c.height = 1; pg.cleanup(); i++; return step(); }); }); }); };
    return step();
  };
  /* 讀一份講義的說明；cards 會解開每題資料 */
  var metas = {};
  LV.fileMeta = function (id) { if (!metas[id]) { metas[id] = LV.ref('file/' + id).get().then(function (s) { var d = LV.T(s); if (!d) throw { code: 'gone' }; d.id = id; d.cards = d.cj ? JSON.parse(d.cj) : null; return d; }); metas[id].catch(function () { delete metas[id]; }); } return metas[id]; };
  /* 把一題變成一頁白板 */
  LV.cardPage = function (f, k) { var c = f.cards[k], aw = c.q[2] - c.q[0], ah = c.q[3] - c.q[1], r = c.a * aw / ah, w = 3000, h = w / r; if (h > 1180) { h = 1180; w = h * r; } var p = LV.newPage(); p.it.push({ id: 't.' + LV.rid(7), k: 'i', f: f.id, n: k, c: c.q, x: 90, y: 50, w: Math.round(w), h: Math.round(h), by: 't' }); p.q = { f: f.id, n: k, l: c.l, a: c.a, s: c.s, k: +(w / 3000).toFixed(3), b: Math.round(50 + h) }; return p; };
  LV.fullPage = function (f, k) { return LV.newPage({ f: f.id, n: k }); };
  LV.dropFile = function (f) { var a = ['file/' + f.id]; for (var i = 0; i < f.n; i++) a.push('pg/' + f.id + '_' + i); return LV.drop(a); };

  /* ---------- 做 PDF：每頁一張 JPEG ---------- */
  LV.makePdf = function (pages) {
    var enc = new TextEncoder(), parts = [], len = 0, xref = [];
    function add(x) { var u = typeof x === 'string' ? enc.encode(x) : x; parts.push(u); len += u.length; }
    function obj(n, body) { xref[n] = len; add(n + ' 0 obj\n'); body(); add('\nendobj\n'); }
    add('%PDF-1.4\n'); add(new Uint8Array([37, 226, 227, 207, 211, 10])); var N = pages.length;
    obj(1, function () { add('<</Type/Catalog/Pages 2 0 R>>'); }); obj(2, function () { add('<</Type/Pages/Count ' + N + '/Kids[' + pages.map(function (p, i) { return (3 + i * 3) + ' 0 R'; }).join(' ') + ']>>'); });
    pages.forEach(function (p, i) {
      var k = 842 / Math.max(p.w, p.h), w = (p.w * k).toFixed(2), h = (p.h * k).toFixed(2), n = 3 + i * 3, cs = 'q ' + w + ' 0 0 ' + h + ' 0 0 cm /I Do Q';
      obj(n, function () { add('<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + w + ' ' + h + ']/Resources<</XObject<</I ' + (n + 2) + ' 0 R>>>>/Contents ' + (n + 1) + ' 0 R>>'); });
      obj(n + 1, function () { add('<</Length ' + cs.length + '>>stream\n' + cs + '\nendstream'); });
      obj(n + 2, function () { add('<</Type/XObject/Subtype/Image/Width ' + p.w + '/Height ' + p.h + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + p.b.length + '>>stream\n'); add(p.b); add('\nendstream'); });
    });
    var st = len, n = xref.length; add('xref\n0 ' + n + '\n0000000000 65535 f \n'); for (var i = 1; i < n; i++) add(('0000000000' + xref[i]).slice(-10) + ' 00000 n \n'); add('trailer<</Size ' + n + '/Root 1 0 R>>\nstartxref\n' + st + '\n%%EOF');
    return new Blob(parts, { type: 'application/pdf' });
  };
  LV.save = function (blob, name) {
    var alone = navigator.standalone === true;
    if (alone && navigator.canShare && window.File) { var f = new File([blob], name, { type: blob.type }); if (navigator.canShare({ files: [f] })) return navigator.share({ files: [f] }).catch(function (e) { if (e && e.name === 'AbortError') return; link(); }); }
    link(); function link() { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 20000); }
    return Promise.resolve();
  };
  LV.cleanName = function (s) { return String(s || '').replace(/[^\u4e00-\u9fff\u3400-\u4dbf\w \-]/g, '').replace(/\s+/g, ' ').trim() || '直播教室'; };
  function bytes(b) { return new Response(b).arrayBuffer().then(function (a) { return new Uint8Array(a); }); }
  /* 原本的講義 → PDF */
  LV.pdfOfFile = function (f, on) { var out = [], i = 0; function next() { if (i >= f.n) return LV.makePdf(out); if (on) on(i + 1, f.n); return LV.picBlob(f.id, i).then(function (b) { return Promise.all([bytes(b), LV.toImg(b)]); }).then(function (r) { out.push({ b: r[0], w: r[1].naturalWidth, h: r[1].naturalHeight }); i++; return next(); }); } return next(); };
  /* 白板每一頁（含老師寫的字）→ PDF；空白頁不放 */
  LV.pdfOfBoard = function (doc, on) {
    var pg = doc.pages.filter(function (p) { return p.it.length || (p.bg && p.bg.f); }), out = [], i = 0; if (!pg.length) return Promise.reject({ say: '這堂課的白板是空的。' });
    function next() { if (i >= pg.length) return LV.makePdf(out); if (on) on(i + 1, pg.length); var p = pg[i]; p.it.forEach(function (x) { if (x.k === 't') LV.needFont(x.tx); }); return Promise.all(LV.pagePics(p).map(function (k) { return LV.whenPic(k[0], k[1]); })).then(function () { return document.fonts && document.fonts.ready; }).then(function () { var c = document.createElement('canvas'); c.width = 1920; c.height = 1080; LV.drawPage(c.getContext('2d'), p, .6); return toJpeg(c, .86); }).then(bytes).then(function (b) { out.push({ b: b, w: 1920, h: 1080 }); i++; return next(); }); }
    return next();
  };
})();
