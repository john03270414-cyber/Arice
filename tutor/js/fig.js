/* AI 老師的圖解：AI 只說「要畫什麼」（一小段 JSON），圖由這裡畫，所以比例一定對、直式和短除法的數字一定算對。
   TF.draw(spec) 回傳 HTML；格式不對就回傳 ''（畫面直接略過，不會壞掉）。
   種類：fbar 分數條、seg 線段圖、line 數線、shape 圖形面積、box 長方體、calc 直式、ladder 短除法、
         steps 步驟、table 比較表、flow 流程／循環、word 拆字、sent 拆句子、time 時間線 */
(function () {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var num = function (v, lo, hi) { v = typeof v === 'string' ? parseFloat(v) : v; return typeof v === 'number' && isFinite(v) && v >= (lo == null ? -1e9 : lo) && v <= (hi == null ? 1e9 : hi) ? v : null; };
  var arr = function (a, lo, hi) { return Array.isArray(a) && a.length >= lo && a.length <= hi ? a : null; };
  var cut = function (s, n) { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  var f1 = function (n) { return +n.toFixed(2); };
  /* 估文字寬度：中文算一個字寬，英數算 0.56 */
  var tw = function (s, fs) { var w = 0; s = String(s); for (var i = 0; i < s.length; i++) w += s.charCodeAt(i) > 255 ? 1 : .57; return w * fs; };
  var tx = function (x, y, s, o) { o = o || {}; return '<text x="' + f1(x) + '" y="' + f1(y) + '" font-size="' + (o.fs || 20) + '" text-anchor="' + (o.a || 'middle') + '" fill="' + (o.c || 'var(--fi)') + '"' + (o.b ? ' font-weight="700"' : '') + (o.halo ? ' paint-order="stroke" stroke="var(--fp)" stroke-width="6" stroke-linejoin="round"' : '') + '>' + esc(s) + '</text>'; };
  /* 直的分數 */
  var frac = function (x, y, n, d, o) { o = o || {}; var fs = o.fs || 22, w = Math.max(tw(n, fs), tw(d, fs)) + 8, c = o.c || 'var(--fi)'; return tx(x, y - fs * .35, n, { fs: fs, c: c, b: o.b }) + '<path d="M' + f1(x - w / 2) + ' ' + y + 'h' + f1(w) + '" stroke="' + c + '" stroke-width="2.5" stroke-linecap="round"/>' + tx(x, y + fs * .98, d, { fs: fs, c: c, b: o.b }); };
  var svg = function (w, h, inner, label, max) { return '<svg viewBox="0 0 ' + f1(w) + ' ' + f1(h) + '" role="img" aria-label="' + esc(label) + '" style="max-width:' + (max || w) + 'px">' + inner + '</svg>'; };
  /* 手機上圖畫窄一點，字才不會縮太小 */
  var WD = function (w) { return typeof innerWidth === 'number' && innerWidth < 561 ? 360 : w; };
  var P = ['var(--fa)', 'var(--fb)', 'var(--fc)', 'var(--fd)'];
  var S = ['var(--fas)', 'var(--fbs)', 'var(--fcs)', 'var(--fds)'];

  var D = {
    fbar: function (o) {
      var L = arr(o.items, 1, 4); if (!L) return '';
      var W = WD(560), x0 = W < 400 ? 58 : 74, bw = W - x0 - 14, y = 8, s = '';
      for (var k = 0; k < L.length; k++) {
        var n = num(L[k].n, 0, 60), d = num(L[k].d, 1, 24); if (n == null || d == null || n % 1 || d % 1 || n / d > 4) return '';
        var bars = Math.max(1, Math.ceil(n / d)), y1 = y;
        for (var b = 0; b < bars; b++) {
          for (var i = 0; i < d; i++) { var on = b * d + i < n, cw = bw / d; s += '<rect x="' + f1(x0 + i * cw) + '" y="' + y + '" width="' + f1(cw) + '" height="46" fill="' + (on ? P[k % 4] : 'var(--fp)') + '" stroke="var(--fi)" stroke-width="2"/>'; }
          s += '<rect x="' + x0 + '" y="' + y + '" width="' + bw + '" height="46" rx="3" fill="none" stroke="var(--fi)" stroke-width="3"/>'; y += 54;
        }
        s += frac(34, (y1 + y - 8) / 2, n, d, { fs: 24, b: 1 });
        if (L[k].label) { s += tx(x0, y + 14, cut(L[k].label, 24), { a: 'start', fs: 18, c: 'var(--fm)' }); y += 24; }
        y += 14;
      }
      return svg(W, y - 6, s, '分數條');
    },
    seg: function (o) {
      var R = arr(o.rows, 1, 4); if (!R) return '';
      var lab = Math.max.apply(0, R.map(function (r) { return tw(cut(r.label || '', 8), 20); })), x0 = lab ? lab + 18 : 6, max = 0, ok = 1;
      R.forEach(function (r) { var p = arr(r.parts, 1, 12), t = 0; if (!p) { ok = 0; return; } p.forEach(function (q) { var w = num(q.w == null ? 1 : q.w, .05, 1e5); if (w == null) ok = 0; else t += w; }); max = Math.max(max, t); });
      if (!ok || !max) return '';
      var W = WD(580), bw = W - x0 - 10, y = 10, s = '';
      R.forEach(function (r) {
        var x = x0, t = 0; if (r.total != null && r.total !== '') y += 38; var y0 = y;
        r.parts.forEach(function (q, i) {
          var w = num(q.w == null ? 1 : q.w) / max * bw, v = cut(q.v == null ? '' : q.v, 14), unk = /[?？]/.test(v), fs = Math.min(20, Math.max(13, w / Math.max(1, tw(v, 1)) * .9)); t += w;
          s += '<rect x="' + f1(x) + '" y="' + y + '" width="' + f1(w) + '" height="44" rx="4" fill="' + (unk || !v.trim() ? 'var(--fp)' : q.hi ? P[0] : S[i % 2 ? 1 : 0]) + '" stroke="var(--fi)" stroke-width="2.5"' + (unk ? ' stroke-dasharray="7 5"' : '') + '/>';
          if (v && tw(v, fs) <= w + 4) s += tx(x + w / 2, y + 22 + fs * .36, v, { fs: f1(fs), b: 1, c: q.hi && !unk ? '#fff' : 'var(--fi)' }); else if (v) s += tx(x + w / 2, y + 64, v, { fs: 15 });
          x += w;
        });
        if (r.label) s += tx(x0 - 12, y + 29, cut(r.label, 8), { a: 'end', fs: 20, b: 1 });
        if (r.total != null && r.total !== '') s += '<path d="M' + f1(x0) + ' ' + (y0 - 6) + 'q0-9 9-9H' + f1(x0 + t - 9) + 'q9 0 9 9" fill="none" stroke="var(--fm)" stroke-width="2.5"/>' + tx(x0 + t / 2, y0 - 23, cut(r.total, 18), { fs: 18, b: 1 });
        y += 74;
      });
      return svg(W, y - 8, s, '線段圖');
    },
    line: function (o) {
      var a = num(o.min), b = num(o.max), st = num(o.step, 1e-6); if (a == null || b == null || st == null || b <= a || (b - a) / st > 24.01) return '';
      var W = WD(580), x0 = 26, w = W - 60, X = function (v) { return x0 + (v - a) / (b - a) * w; }, J = Array.isArray(o.jumps) ? o.jumps.slice(0, 8) : [], M = Array.isArray(o.marks) ? o.marks.slice(0, 8) : [], y = J.length ? 96 : M.length ? 62 : 26, s = '', n = Math.round((b - a) / st), dec = (String(st).split('.')[1] || '').length;
      s += '<path d="M8 ' + y + 'H' + (W - 10) + 'm-11-7 11 7-11 7" fill="none" stroke="var(--fi)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
      var every = Math.max(1, Math.ceil(n * (tw(String(b), 17) + 10) / w));
      for (var i = 0; i <= n; i++) { var v = a + i * st; s += '<path d="M' + f1(X(v)) + ' ' + (y - 8) + 'v16" stroke="var(--fi)" stroke-width="2.5"/>'; if (i % every === 0) s += tx(X(v), y + 32, String(+v.toFixed(dec)), { fs: 17 }); }
      for (i = 0; i < J.length; i++) { var p = num(J[i].from, a, b), q = num(J[i].to, a, b); if (p == null || q == null) return ''; var m = (X(p) + X(q)) / 2, hh = Math.min(62, 26 + Math.abs(X(q) - X(p)) * .28); s += '<path d="M' + f1(X(p)) + ' ' + (y - 10) + 'Q' + f1(m) + ' ' + f1(y - 10 - hh * 1.5) + ' ' + f1(X(q)) + ' ' + (y - 10) + '" fill="none" stroke="' + P[i % 4] + '" stroke-width="4" stroke-linecap="round"/><circle cx="' + f1(X(q)) + '" cy="' + (y - 10) + '" r="5" fill="' + P[i % 4] + '"/>' + tx(m, y - 16 - hh * .75, cut(J[i].label || '', 10), { fs: 17, b: 1, halo: 1 }); }
      for (i = 0; i < M.length; i++) { var c = num(M[i].at, a, b); if (c == null) return ''; s += '<circle cx="' + f1(X(c)) + '" cy="' + y + '" r="8.5" fill="' + P[i % 4] + '" stroke="var(--fp)" stroke-width="3"/>'; if (M[i].label) s += tx(X(c), J.length ? y + 54 : y - 22, cut(M[i].label, 10), { fs: 18, b: 1, halo: 1 }); }
      return svg(W, y + (J.length && M.length ? 64 : 42), s, '數線');
    },
    shape: function (o) {
      var k = o.kind, u = cut(o.unit || '', 6), b = num(o.base, .01, 1e6), h = num(o.height, .01, 1e6), t = num(o.top, .01, 1e6), W = 460, s = '';
      var L = function (v) { return v + (u ? ' ' + u : ''); };
      if (k === 'circle') { var r = num(o.r, .01, 1e6); if (r == null) return ''; return svg(260, 230, '<circle cx="120" cy="115" r="98" fill="var(--fas)" stroke="var(--fi)" stroke-width="3"/><path d="M120 115h98" stroke="var(--fa)" stroke-width="5"/><circle cx="120" cy="115" r="5" fill="var(--fi)"/>' + tx(169, 104, L(r), { fs: 20, b: 1, halo: 1 }), '圓形'); }
      if (b == null || h == null || (k === 'trap' && t == null)) return '';
      var big = Math.max(b, t || 0), k1 = Math.min(270 / big, 180 / h), bw = Math.max(70, b * k1), hh = Math.max(56, h * k1), sl = Math.min(64, bw * .3), tw1 = k === 'trap' ? Math.max(34, t * k1) : 0, x0 = 60, y0 = 34, yb = y0 + hh, pts, hx, foot;
      if (k === 'rect') { pts = [[x0, y0], [x0 + bw, y0], [x0 + bw, yb], [x0, yb]]; }
      else if (k === 'para') { pts = [[x0 + sl, y0], [x0 + sl + bw, y0], [x0 + bw, yb], [x0, yb]]; hx = x0 + sl; }
      else if (k === 'tri') { pts = [[x0 + bw * .36, y0], [x0 + bw, yb], [x0, yb]]; hx = x0 + bw * .36; }
      else if (k === 'trap') { var off = (bw - tw1) * .4, sh = off < 0 ? -off : 0; x0 += sh; pts = [[x0 + off, y0], [x0 + off + tw1, y0], [x0 + bw, yb], [x0, yb]]; hx = off >= 0 ? x0 + off : x0; }
      else return '';
      if (k === 'para' && o.cut) s += '<path d="M' + (x0 + bw) + ' ' + yb + 'h' + sl + 'V' + y0 + 'Z" fill="var(--fbs)" stroke="var(--fi)" stroke-width="2.5" stroke-dasharray="7 5"/>';
      s += '<polygon points="' + pts.map(function (p) { return f1(p[0]) + ',' + f1(p[1]); }).join(' ') + '" fill="var(--fas)" stroke="var(--fi)" stroke-width="3" stroke-linejoin="round"/>';
      if (k === 'para' && o.cut) s += '<path d="M' + x0 + ' ' + yb + 'h' + sl + 'V' + y0 + 'Z" fill="var(--fb)" opacity=".55"/>';
      if (hx != null) s += '<path d="M' + f1(hx) + ' ' + y0 + 'V' + f1(yb) + '" stroke="var(--fd)" stroke-width="4" stroke-dasharray="8 6"/><path d="M' + f1(hx) + ' ' + f1(yb - 15) + 'h15v15" fill="none" stroke="var(--fd)" stroke-width="3"/>' + tx(hx + 10, (y0 + yb) / 2 + 6, '高 ' + L(h), { a: 'start', fs: 19, b: 1, c: 'var(--fdt)', halo: 1 });
      else s += tx(x0 + bw + 12, (y0 + yb) / 2 + 6, L(h), { a: 'start', fs: 19, b: 1 });
      s += '<path d="M' + f1(x0) + ' ' + f1(yb + 12) + 'h' + f1(bw) + '" stroke="var(--fa)" stroke-width="5" stroke-linecap="round"/>' + tx(x0 + bw / 2, yb + 38, (k === 'rect' ? '' : k === 'trap' ? '下底 ' : '底 ') + L(b), { fs: 19, b: 1 });
      if (k === 'trap') s += tx((pts[0][0] + pts[1][0]) / 2, y0 - 12, '上底 ' + L(t), { fs: 19, b: 1 });
      return svg(Math.max(x0 + bw + sl + 70, 330), yb + 50, s, '圖形');
    },
    box: function (o) {
      var l = num(o.l, .01, 1e5), w = num(o.w, .01, 1e5), h = num(o.h, .01, 1e5), u = cut(o.unit || '', 6); if (l == null || w == null || h == null) return '';
      var m = Math.max(l, w * .7, h), k = 200 / m, L = Math.max(60, l * k), H = Math.max(46, h * k), q = Math.max(30, w * k * .42), x = 20, y = 14 + q;
      var s = '<path d="M' + f1(x) + ' ' + f1(y) + 'l' + f1(q) + '-' + f1(q) + 'h' + f1(L) + 'l-' + f1(q) + ' ' + f1(q) + 'Z" fill="var(--fbs)"/><path d="M' + f1(x + L) + ' ' + f1(y) + 'l' + f1(q) + '-' + f1(q) + 'v' + f1(H) + 'l-' + f1(q) + ' ' + f1(q) + 'Z" fill="var(--fa)" opacity=".75"/><rect x="' + x + '" y="' + f1(y) + '" width="' + f1(L) + '" height="' + f1(H) + '" fill="var(--fas)"/>'
        + '<path d="M' + f1(x) + ' ' + f1(y) + 'l' + f1(q) + '-' + f1(q) + 'h' + f1(L) + 'v' + f1(H) + 'l-' + f1(q) + ' ' + f1(q) + 'H' + x + 'ZM' + x + ' ' + f1(y) + 'h' + f1(L) + 'v' + f1(H) + 'M' + f1(x + L) + ' ' + f1(y) + 'l' + f1(q) + '-' + f1(q) + '" fill="none" stroke="var(--fi)" stroke-width="3" stroke-linejoin="round"/>'
        + '<path d="M' + x + ' ' + f1(y + H) + 'l' + f1(q) + '-' + f1(q) + 'v-' + f1(H) + 'm0 ' + f1(H) + 'h' + f1(L) + '" fill="none" stroke="var(--fi)" stroke-width="2" stroke-dasharray="6 6" opacity=".6"/>'
        + tx(x + L / 2, y + H + 28, '長 ' + l + ' ' + u, { fs: 19, b: 1 }) + tx(x + L + q + 10, y - q + H / 2 + 6, '高 ' + h + ' ' + u, { a: 'start', fs: 19, b: 1 }) + tx(x + L + q / 2 + 12, y + H - q / 2 + 22, '寬 ' + w + ' ' + u, { a: 'start', fs: 19, b: 1 });
      return svg(x + L + q + 130, y + H + 40, s, '長方體');
    },
    /* 直式：答案、進位後的每一列都由這裡算，不用 AI 給 */
    calc: function (o) {
      var A = String(o.a == null ? '' : o.a).trim(), B = String(o.b == null ? '' : o.b).trim(), op = { '+': '+', '-': '−', '−': '−', '×': '×', '*': '×', 'x': '×', 'X': '×' }[o.op]; if (!op || !/^\d{1,7}(\.\d{1,4})?$/.test(A) || !/^\d{1,7}(\.\d{1,4})?$/.test(B)) return '';
      var da = (A.split('.')[1] || '').length, db = (B.split('.')[1] || '').length, rows = [], cw = 30, i;
      var big = function (s, d) { var p = s.split('.'); return BigInt(p[0] + ((p[1] || '') + '0000').slice(0, d)); };
      var put = function (v, d) { var s = v.toString(); if (!d) return s; s = s.padStart(d + 1, '0'); return s.slice(0, -d) + '.' + s.slice(-d); };
      if (op === '×') {
        var a = BigInt(A.replace('.', '')), b = BigInt(B.replace('.', '')), bs = b.toString();
        rows.push({ t: A, r: 1 }, { t: B, r: 1, op: op, line: 1 });
        if (bs.replace(/0/g, '').length > 1) { var nz = 0; for (i = 0; i < bs.length; i++) { var g = +bs[bs.length - 1 - i]; if (g) { nz++; rows.push({ t: (a * BigInt(g)).toString(), sh: i, r: 1, dim: 1 }); } } rows[rows.length - 1].line = 1; }
        rows.push({ t: put(a * b, da + db), r: 1, hi: 1 });
      } else {
        var d = Math.max(da, db), x = big(A, d), y = big(B, d); if (op === '−' && y > x) return '';
        var pad = function (s) { var q = s.split('.'); return d ? q[0] + '.' + ((q[1] || '') + '0000').slice(0, d) : s; };
        rows.push({ t: pad(A) }, { t: pad(B), op: op, line: 1 }, { t: put(op === '+' ? x + y : x - y, d), hi: 1 });
      }
      var len = function (r) { return r.t.replace('.', '').length + (r.sh || 0); }, n = Math.max.apply(0, rows.map(len)) + 1, W = n * cw + 40, yy = 34, s = '';
      rows.forEach(function (r) { var ds = r.t.replace('.', ''), dot = r.t.indexOf('.') < 0 ? 0 : r.t.length - 1 - r.t.indexOf('.'), xr = W - 20 - (r.sh || 0) * cw;
        for (var j = 0; j < ds.length; j++) s += tx(xr - (ds.length - 1 - j) * cw - cw / 2, yy, ds[j], { fs: 30, b: r.hi, c: r.hi ? 'var(--fat)' : r.dim ? 'var(--fm)' : 'var(--fi)' });
        if (dot) s += '<circle cx="' + (xr - dot * cw) + '" cy="' + (yy - 1) + '" r="3.6" fill="' + (r.hi ? 'var(--fat)' : 'var(--fi)') + '"/>';
        if (r.op) s += tx(20 + 8, yy, r.op, { fs: 30 }); if (r.line) { s += '<path d="M12 ' + (yy + 12) + 'H' + (W - 12) + '" stroke="var(--fi)" stroke-width="3" stroke-linecap="round"/>'; yy += 10; } yy += 38; });
      return svg(W, yy - 24, s, '直式 ' + A + op + B, W);
    },
    /* 短除法：最大公因數、最小公倍數也由這裡算 */
    ladder: function (o) {
      var N = arr(o.nums, 2, 2); if (!N) return ''; var a = num(N[0], 2, 9999), b = num(N[1], 2, 9999); if (a == null || b == null || a % 1 || b % 1) return '';
      var L = [], p = 2, x = a, y = b; while (p <= Math.min(x, y)) { if (x % p === 0 && y % p === 0) { L.push([p, x, y]); x /= p; y /= p; } else p++; }
      if (!L.length || L.length > 7) return ''; var s = '', yy = 34, g = L.reduce(function (m, r) { return m * r[0]; }, 1);
      L.forEach(function (r) { s += tx(40, yy, r[0], { fs: 28, b: 1, c: 'var(--fat)' }) + '<path d="M66 ' + (yy - 26) + 'q10 20 0 38H236" fill="none" stroke="var(--fi)" stroke-width="3" stroke-linecap="round"/>' + tx(120, yy, r[1], { fs: 28 }) + tx(200, yy, r[2], { fs: 28 }); yy += 46; });
      s += tx(120, yy, x, { fs: 28, b: 1, c: 'var(--fbt)' }) + tx(200, yy, y, { fs: 28, b: 1, c: 'var(--fbt)' });
      var F = L.map(function (r) { return r[0]; }).join('×');
      return svg(260, yy + 14, s, '短除法', 280) + '<p class="fcap"><b>最大公因數</b>：左邊乘起來，' + (L.length > 1 ? F + '＝' : '') + g + '<br><b>最小公倍數</b>：左邊和下面全部乘起來，' + F + '×' + x + '×' + y + '＝' + g * x * y + '</p>';
    },
    steps: function (o) { var L = arr(o.items, 2, 6); if (!L) return ''; return '<ol class="fsteps">' + L.map(function (x) { return typeof x === 'string' ? '<li><div>' + rich(cut(x, 60)) + '</div></li>' : '<li><div><b>' + rich(cut(x.h || '', 20)) + '</b>' + (x.b ? '<span>' + rich(cut(x.b, 80)) + '</span>' : '') + '</div></li>'; }).join('') + '</ol>'; },
    table: function (o) { var H = arr(o.head, 2, 4), R = arr(o.rows, 1, 8); if (!H || !R || !R.every(function (r) { return Array.isArray(r) && r.length === H.length; })) return ''; return '<div class="ftb"><table><thead><tr>' + H.map(function (h) { return '<th>' + rich(cut(h, 16)) + '</th>'; }).join('') + '</tr></thead><tbody>' + R.map(function (r) { return '<tr>' + r.map(function (c, i) { return (i ? '<td>' : '<th scope="row">') + rich(cut(c, 50)) + (i ? '</td>' : '</th>'); }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'; },
    flow: function (o) {
      var L = arr(o.items, 2, 6); if (!L) return ''; L = L.map(function (x) { return cut(typeof x === 'string' ? x : x.h || x.t || '', 22); });
      if (!o.loop) return '<div class="fflow">' + L.map(function (x) { return '<span>' + rich(x) + '</span>'; }).join('<i aria-hidden="true"></i>') + '</div>';
      var n = L.length, R = 128, cx = 270, cy = 172, s = '<defs><marker id="fah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0l10 5-10 5Z" fill="var(--fm)"/></marker></defs>', bw = 148;
      var pt = function (a) { return [cx + Math.cos(a) * R * 1.35, cy + Math.sin(a) * R]; };
      for (var i = 0; i < n; i++) { var a = -Math.PI / 2 + i * 2 * Math.PI / n, st = 2 * Math.PI / n, A = pt(a + st * .34), B = pt(a + st * .66); s += '<path d="M' + f1(A[0]) + ' ' + f1(A[1]) + 'A' + R * 1.35 + ' ' + R + ' 0 0 1 ' + f1(B[0]) + ' ' + f1(B[1]) + '" fill="none" stroke="var(--fm)" stroke-width="4" marker-end="url(#fah)"/>'; }
      for (i = 0; i < n; i++) { var q = pt(-Math.PI / 2 + i * 2 * Math.PI / n), t = L[i], two = tw(t, 18) > bw - 14, m = Math.ceil(t.length / 2); s += '<rect x="' + f1(q[0] - bw / 2) + '" y="' + f1(q[1] - 28) + '" width="' + bw + '" height="56" rx="12" fill="' + S[i % 4] + '" stroke="var(--fi)" stroke-width="2.5"/>' + (two ? tx(q[0], q[1] - 3, t.slice(0, m), { fs: 17, b: 1 }) + tx(q[0], q[1] + 18, t.slice(m), { fs: 17, b: 1 }) : tx(q[0], q[1] + 7, t, { fs: 18, b: 1 })); }
      return svg(540, 344, s, '循環圖：' + L.join('、'));
    },
    word: function (o) { var p = arr(o.parts, 1, 4); if (!p || !o.whole) return ''; return '<div class="fword"><div class="fz"><b>' + esc(cut(o.whole, 2)) + '</b>' + (o.zh ? '<small>' + esc(cut(o.zh, 10)) + '</small>' : '') + '</div><i aria-hidden="true">＝</i>' + p.map(function (x) { return '<div class="fp1"><b>' + esc(cut(typeof x === 'string' ? x : x.w, 2)) + '</b>' + (x && x.m ? '<small>' + esc(cut(x.m, 10)) + '</small>' : '') + '</div>'; }).join('<i aria-hidden="true">＋</i>') + '</div>' + (o.hint ? '<p class="fcap">' + rich(cut(o.hint, 60)) + '</p>' : ''); },
    sent: function (o) { var p = arr(o.parts, 1, 10); if (!p) return ''; var K = {}, n = 0; return '<div class="fsent">' + p.map(function (x) { var t = cut(x.tag || '', 10), w = cut(x.w, 40); if (!w) return ''; if (t && K[t] == null) K[t] = n++ % 4; return '<span class="' + (t ? 'k' + K[t] : '') + '"><b>' + esc(w) + '</b>' + (t ? '<small>' + esc(t) + '</small>' : '') + '</span>'; }).join('') + '</div>' + (o.zh ? '<p class="fcap">' + rich(cut(o.zh, 60)) + '</p>' : ''); },
    time: function (o) { var L = arr(o.items, 2, 7); if (!L) return ''; return '<ol class="ftime">' + L.map(function (x) { return '<li><b>' + esc(cut(x.y, 14)) + '</b><span>' + rich(cut(x.e, 50)) + '</span></li>'; }).join('') + '</ol>'; }
  };
  D.fbar.nm = 1;

  /* 文字：**粗體**、分數 3/4、3又1/4 變直的 */
  function rich(s) {
    return esc(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*\*/g, '')
      .replace(/(^|[^\d\/.])(?:(\d{1,4})又)?(\d{1,4})\/(\d{1,4})(?![\d\/]|\s*[月日])/g, function (m, p, w, a, b) { return p + (w ? '<span class="mw">' + w + '</span>' : '') + '<span class="mf" role="math" aria-label="' + (w ? w + '又' : '') + b + '分之' + a + '"><i>' + a + '</i><i>' + b + '</i></span>'; });
  }
  function draw(o) { try { if (!o || typeof o !== 'object' || !Object.prototype.hasOwnProperty.call(D, o.t)) return ''; var h = D[o.t](o); return h ? '<figure class="fig f-' + o.t + '">' + (o.title ? '<figcaption>' + rich(cut(o.title, 40)) + '</figcaption>' : '') + h + '</figure>' : ''; } catch (e) { return ''; } }

  /* 老師說的話 → 畫面。圖寫在 ```圖 … ``` 裡；還沒傳完的圖先顯示「正在畫圖」。 */
  function reply(txt, done) {
    var out = '', re = /```[^\n`{[]*\n?([\s\S]*?)(```|$)/g, i = 0, m; txt = String(txt || '');
    while ((m = re.exec(txt))) {
      out += text(txt.slice(i, m.index)); i = re.lastIndex;
      if (m[2]) { var o = null; try { o = JSON.parse(m[1].trim()); } catch (e) { } (Array.isArray(o) ? o : [o]).forEach(function (x) { out += draw(x); }); } else { if (!done) out += '<div class="fwait"><i></i>正在畫圖</div>'; break; }
      if (m.index === re.lastIndex) re.lastIndex++;
    }
    if (i < txt.length) out += text(txt.slice(i).replace(/`{1,2}$/, ''));
    return out;
  }
  function text(t) {
    var o = '', li = null, close = function () { if (li) { o += '</' + li + '>'; li = null; } };
    t.split('\n').forEach(function (l) {
      l = l.trim(); if (!l || /^[-—*_]{3,}$/.test(l)) { close(); return; } var m;
      if ((m = /^#{1,6}\s*(.+)/.exec(l))) { close(); o += '<h4>' + rich(m[1]) + '</h4>'; }
      else if ((m = /^(?:[-*•・])\s+(.+)/.exec(l))) { if (li !== 'ul') { close(); o += '<ul>'; li = 'ul'; } o += '<li>' + rich(m[1]) + '</li>'; }
      else if ((m = /^(\d{1,2})[.、)]\s*(\D.*|\d+[^.\d].*)/.exec(l))) { if (li !== 'ol') { close(); o += '<ol start="' + m[1] + '">'; li = 'ol'; } o += '<li>' + rich(m[2]) + '</li>'; }
      else { close(); o += '<p>' + rich(l) + '</p>'; }
    }); close(); return o;
  }

  /* 幫 AI 老師驗算：把「算式＝數字」抓出來用分數精確地重算，不對就回報。看不懂的（有餘數、有文字、約等於）不管。 */
  function calcOf(e) {
    var i = 0, gcd = function (a, b) { a = a < 0n ? -a : a; while (b) { var t = a % b; a = b; b = t; } return a || 1n; }, mk = function (n, d) { if (!d) throw 0; if (d < 0n) { n = -n; d = -d; } var g = gcd(n, d); return [n / g, d / g]; };
    var K = e.match(/\d+又\d+\/\d+|\d+(?:\.\d+)?|[-+×÷*\/()]/g); if (!K || K.join('') !== e) throw 0;
    var at = function () { var k = K[i++], m; if (k === '(') { var v = ad(); if (K[i++] !== ')') throw 0; return v; } if ((m = /^(\d+)又(\d+)\/(\d+)$/.exec(k))) return mk(BigInt(m[1]) * BigInt(m[3]) + BigInt(m[2]), BigInt(m[3])); if (!/^\d/.test(k || '')) throw 0; var p = k.split('.'); return mk(BigInt(p[0] + (p[1] || '')), 10n ** BigInt((p[1] || '').length)); };
    /* 分數線比乘除先算：10÷1/2 是 10÷(1/2) */
    var fr = function () { var a = at(); while (K[i] === '/') { i++; var b = at(); a = mk(a[0] * b[1], a[1] * b[0]); } return a; };
    var mu = function () { var a = fr(); while (K[i] === '×' || K[i] === '*' || K[i] === '÷') { var o = K[i++], b = fr(); a = o === '÷' ? mk(a[0] * b[1], a[1] * b[0]) : mk(a[0] * b[0], a[1] * b[1]); } return a; };
    var ad = function () { var a = mu(); while (K[i] === '+' || K[i] === '-') { var o = K[i++], b = mu(); a = mk(o === '+' ? a[0] * b[1] + b[0] * a[1] : a[0] * b[1] - b[0] * a[1], a[1] * b[1]); } return a; };
    var v = ad(); if (i !== K.length) throw 0; return v;
  }
  function check(txt) {
    var bad = []; String(txt || '').replace(/```[\s\S]*?(```|$)/g, '\n').replace(/\*\*/g, '').split(/[\n，。；、！？,;：:「」]/).forEach(function (l) {
      l = l.replace(/[＋]/g, '+').replace(/[－−–]/g, '-').replace(/[＝]/g, '=').replace(/[（]/g, '(').replace(/[）]/g, ')').replace(/[✕✖xX＊]/g, '×').replace(/[／]/g, '/').replace(/\s+/g, '');
      if (l.indexOf('=') < 0 || /[…⋯≈餘约約%]/.test(l)) return;
      var p = l.split('='); for (var i = 0; i + 1 < p.length; i++) {
        var a = (/[\d又.+\-×÷*\/()]+$/.exec(p[i]) || [''])[0], b = (/^[\d又.+\-×÷*\/()]+/.exec(p[i + 1]) || [''])[0]; if (i > 0 && a !== p[i] && a.length < p[i].length && /\d$/.test(p[i].slice(0, p[i].length - a.length))) continue;
        /* 左右有單位或中文夾在中間就只看乾淨的那段；兩邊都要算得出來，而且至少一邊要有運算 */
        if (!a || !b || !/[+\-×÷*\/]/.test(a + b) || (a !== p[i] && /^[+\-×÷*\/)]/.test(a)) || (b !== p[i + 1] && /[+\-×÷*\/(]$/.test(b))) continue;
        if (a !== p[i] && /[a-zA-Z□○△?？平方立公分尺里克斤升元個塊張人度]$/.test(p[i].slice(0, p[i].length - a.length)) && !/^\(?\d/.test(a)) continue;
        try { var x = calcOf(a), y = calcOf(b); if (x[0] !== y[0] || x[1] !== y[1]) bad.push(a + '＝' + b); } catch (e) { }
      }
    }); return bad;
  }
  var api = { draw: draw, reply: reply, rich: rich, check: check, esc: esc, kinds: Object.keys(D) };
  if (typeof window !== 'undefined') window.TF = api; if (typeof module !== 'undefined' && module.exports) module.exports = api; else if (typeof globalThis !== 'undefined') globalThis.TF = api;
})();
