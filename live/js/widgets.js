/* 圖形動畫教具：每個教具 = 尺寸＋預設值＋控制鈕＋畫法。
   v 裡的數字改變時，白板引擎會自動做動畫（u 指令的 ms），所以 draw 要能畫「中間值」。
   改完要跑 node --test test/live.test.mjs，會把教具裡的數學重新驗算一次。 */
(function () {
  'use strict';
  var LV = window.LV, TAU = Math.PI * 2, F = LV.BFONT;
  LV.wpal = function (t) {
    return t ? { ink: '#f4f1e6', dim: 'rgba(244,241,230,.62)', line: 'rgba(244,241,230,.9)', soft: 'rgba(244,241,230,.28)', base: 'rgba(255,255,255,.05)', a: '#7fc0ea', b: '#ffcf6b', c: '#ff9d8c', m: '#a8e0a0', on: '#14342a' }
      : { ink: '#23262b', dim: '#6b727a', line: '#33383e', soft: 'rgba(51,56,62,.26)', base: '#ffffff', a: '#5aa9e6', b: '#ffc53d', c: '#ff7a66', m: '#58b368', on: '#1b1d20' };
  };
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function num(x, d) { return String(+x.toFixed(d == null ? 2 : d)); }
  function R(v) { return Math.round(v); }
  function txt(c, s, x, y, z, col, al) { c.font = z + 'px ' + F; c.fillStyle = col; c.textAlign = al || 'left'; c.textBaseline = 'middle'; c.fillText(s, x, y); return c.measureText(s).width; }
  /* 直式分數，回傳寬度；x 是左邊、y 是分數線的高度 */
  function frac(c, n, d, x, y, z, col) { c.font = z + 'px ' + F; var a = c.measureText(String(n)).width, b = c.measureText(String(d)).width, w = Math.max(a, b) + z * .35; c.fillStyle = c.strokeStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), x + w / 2, y - z * .62); c.fillText(String(d), x + w / 2, y + z * .66); c.lineWidth = Math.max(4, z * .07); c.lineCap = 'round'; c.beginPath(); c.moveTo(x + z * .06, y); c.lineTo(x + w - z * .06, y); c.stroke(); return w; }
  /* 一串文字和分數：[ '=', [3,4], ...]，從 x 開始排 */
  function row(c, a, x, y, z, col) { a.forEach(function (p) { if (Array.isArray(p)) x += frac(c, p[0], p[1], x, y, z * .86, p[2] || col) + z * .22; else x += txt(c, String(p.t != null ? p.t : p), x, y, z, p.c || col) + z * .22; }); return x; }
  function poly(c, p) { c.beginPath(); p.forEach(function (q, i) { if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.closePath(); }
  function withA(c, a, f) { if (a <= .001) return; c.save(); c.globalAlpha *= Math.min(1, a); f(); c.restore(); }
  function part(p, a, b) { return LV.clamp((p - a) / (b - a), 0, 1); }

  var W = LV.W = {};

  /* 1 分數條：比大小、擴分 */
  W.bar = {
    name: '分數條', sub: '比大小、擴分、通分', w: 1660, h: 820, def: { n: 2, a1: 2, b1: 3, k1: 1, a2: 3, b2: 4, k2: 1 },
    fix: function (v) { v.a1 = Math.min(v.a1, v.b1); v.a2 = Math.min(v.a2, v.b2); return v; },
    ctl: function (v) {
      var o = [{ t: 'seg', k: 'n', l: '幾條', o: [[1, '1 條'], [2, '2 條']] }, { t: 'num', k: 'a1', l: '上：分子', min: 0, max: v.b1 }, { t: 'num', k: 'b1', l: '分母', min: 1, max: 12 }, { t: 'num', k: 'k1', l: '每份再切成', min: 1, max: 6, ms: 700 }];
      if (v.n > 1) o.push({ t: 'num', k: 'a2', l: '下：分子', min: 0, max: v.b2 }, { t: 'num', k: 'b2', l: '分母', min: 1, max: 12 }, { t: 'num', k: 'k2', l: '每份再切成', min: 1, max: 6, ms: 700 });
      if (v.n > 1) o.push({ t: 'go', l: '通分（切成一樣細）', set: function (x) { var L = x.b1 * x.b2 / gcd(x.b1, x.b2); return { k1: L / x.b1, k2: L / x.b2 }; }, ms: 1200 });
      o.push({ t: 'go', l: '還原', set: function () { return { k1: 1, k2: 1 }; }, ms: 600 }); return o;
    },
    draw: function (c, v, P) {
      var n = R(v.n), y0 = n > 1 ? 60 : 260, L = 1080, H = 210;
      for (var i = 1; i <= n; i++) {
        var a = v['a' + i], b = R(v['b' + i]), k = v['k' + i], y = y0 + (i - 1) * 410, K = Math.max(1, Math.ceil(k - .001)), j, col = i === 1 ? P.a : P.b;
        c.fillStyle = P.base; c.fillRect(20, y, L, H); c.fillStyle = col; c.fillRect(20, y, L * Math.min(a, b) / b, H);
        if (K > 1) withA(c, part(k, 1, Math.min(K, 2)), function () { c.strokeStyle = P.line; c.lineWidth = 3; c.setLineDash([14, 10]); c.beginPath(); for (j = 1; j < b * K; j++) if (j % K) { c.moveTo(20 + L * j / (b * K), y); c.lineTo(20 + L * j / (b * K), y + H); } c.stroke(); });
        c.strokeStyle = P.line; c.lineWidth = 6; c.lineJoin = 'round'; c.beginPath(); for (j = 1; j < b; j++) { c.moveTo(20 + L * j / b, y); c.lineTo(20 + L * j / b, y + H); } c.stroke(); c.strokeRect(20, y, L, H);
        var x = row(c, [[R(a), b]], L + 80, y + H / 2, 118, P.ink); if (K > 1) withA(c, part(k, 1, 2), function () { row(c, ['=', [R(a) * K, b * K]], x, y + H / 2, 118, P.ink); });
      }
      if (n > 1 && k1int(v)) { var p = v.a1 / v.b1, q = v.a2 / v.b2, s = Math.abs(p - q) < 1e-9 ? '一樣長' : p > q ? '上面比較大' : '下面比較大'; txt(c, s, 20, 372, 66, P.dim); }
      function k1int(z) { return Math.abs(z.k1 - R(z.k1)) < .01 && Math.abs(z.k2 - R(z.k2)) < .01; }
    }
  };

  /* 2 分數圓：真分數、假分數、帶分數 */
  W.pie = {
    name: '分數圓', sub: '真分數、假分數、帶分數', w: 1740, h: 620, def: { a: 5, b: 4 },
    fix: function (v) { v.a = Math.min(v.a, v.b * 3); return v; },
    ctl: function (v) { return [{ t: 'num', k: 'a', l: '分子', min: 0, max: v.b * 3, ms: 450 }, { t: 'num', k: 'b', l: '分母', min: 1, max: 12 }, { t: 'go', l: '從 0 開始塗', set: function (x) { return { a: x.a }; }, from: function () { return { a: 0 }; }, ms: function (x) { return 500 * x.a + 300; } }]; },
    draw: function (c, v, P) {
      var b = R(v.b), a = v.a, m = Math.max(1, Math.ceil(a / b - .0001)), r = 200, i, j;
      for (i = 0; i < m; i++) {
        var cx = 230 + i * 440, cy = 310, f = LV.clamp(a / b - i, 0, 1);
        c.fillStyle = P.base; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill();
        if (f > 0) { c.fillStyle = P.b; c.beginPath(); if (f < 1) c.moveTo(cx, cy); c.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + TAU * f); c.closePath(); c.fill(); }
        c.strokeStyle = P.line; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); if (b > 1) for (j = 0; j < b; j++) { var g = -Math.PI / 2 + TAU * j / b; c.moveTo(cx, cy); c.lineTo(cx + r * Math.cos(g), cy + r * Math.sin(g)); } c.stroke(); c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke();
      }
      var A = R(a), x = 230 + m * 440 - 170, s = [[A, b]], w = Math.floor(A / b), q = A % b; if (A >= b) s = s.concat(q ? ['=', { t: w }, [q, b]] : ['=', { t: w }]);
      row(c, s, x, 310, 112, P.ink);
    }
  };

  /* 3 分數乘分數：面積模型 */
  W.fmul = {
    name: '分數 × 分數', sub: '用面積看懂為什麼分子乘分子', w: 1640, h: 900, def: { a: 2, b: 3, c: 3, d: 4, p: 0 },
    fix: function (v, k) { v.a = Math.min(v.a, v.b); v.c = Math.min(v.c, v.d); if (k && k !== 'p') v.p = 0; return v; },
    ctl: function (v) { return [{ t: 'num', k: 'a', l: '第一個：分子', min: 1, max: v.b }, { t: 'num', k: 'b', l: '分母', min: 1, max: 9 }, { t: 'num', k: 'c', l: '第二個：分子', min: 1, max: v.d }, { t: 'num', k: 'd', l: '分母', min: 1, max: 9 }, { t: 'go', l: '① 塗第一個分數', set: function () { return { p: 1 }; }, ms: 1000 }, { t: 'go', l: '② 橫的再切', set: function () { return { p: 2 }; }, ms: 1000 }, { t: 'go', l: '③ 數重疊的格子', set: function () { return { p: 3 }; }, ms: 1000 }, { t: 'go', l: '重來', set: function () { return { p: 0 }; }, ms: 300 }]; },
    draw: function (c, v, P) {
      var a = R(v.a), b = R(v.b), e = R(v.c), d = R(v.d), p = v.p, S = 780, x0 = 40, y0 = 60, i, j, p1 = part(p, 0, 1), p2 = part(p, 1, 2), p3 = part(p, 2, 3);
      c.fillStyle = P.base; c.fillRect(x0, y0, S, S);
      withA(c, .85, function () { c.fillStyle = P.a; c.fillRect(x0, y0, S * a / b * p1, S); });
      withA(c, .62 * p2, function () { c.fillStyle = P.b; c.fillRect(x0, y0, S * p2, S * e / d); });
      withA(c, p3, function () { c.fillStyle = P.m; c.fillRect(x0, y0, S * a / b, S * e / d); });
      c.strokeStyle = P.line; c.lineWidth = 5; withA(c, p1, function () { c.beginPath(); for (i = 1; i < b; i++) { c.moveTo(x0 + S * i / b, y0); c.lineTo(x0 + S * i / b, y0 + S); } c.stroke(); });
      withA(c, p2, function () { c.beginPath(); for (j = 1; j < d; j++) { c.moveTo(x0, y0 + S * j / d); c.lineTo(x0 + S * p2, y0 + S * j / d); } c.stroke(); });
      if (p3 > 0) withA(c, p3, function () { var z = Math.min(70, S / Math.max(b, d) * .5), k = 0; for (j = 0; j < e; j++) for (i = 0; i < a; i++) txt(c, String(++k), x0 + S * (i + .5) / b, y0 + S * (j + .5) / d, z, P.on, 'center'); });
      c.lineWidth = 8; c.strokeRect(x0, y0, S, S);
      var X = x0 + S + 80, x = row(c, [[a, b], '×', [e, d]], X, 200, 118, P.ink);
      withA(c, p2, function () { txt(c, '全部切成 ' + b + '×' + d + '＝' + b * d + ' 格', X, 400, 60, P.dim); });
      withA(c, p3, function () { txt(c, '重疊的有 ' + a + '×' + e + '＝' + a * e + ' 格', X, 500, 60, P.dim); var g = gcd(a * e, b * d), s = ['=', [a * e, b * d]]; if (g > 1) s = s.concat(b * d / g === 1 ? ['=', { t: a * e / g }] : ['=', [a * e / g, b * d / g]]); row(c, s, X, 690, 118, P.ink); });
      return x;
    }
  };

  /* 4 百格圖：小數、百分率、小數乘法 */
  W.hun = {
    name: '百格圖', sub: '小數、百分率、小數 × 小數', w: 1700, h: 900, def: { m: 0, n: 36, a: 3, b: 4, p: 0 },
    fix: function (v, k) { if (k === 'a' || k === 'b' || k === 'm') v.p = 0; return v; },
    ctl: function (v) { return v.m ? [{ t: 'seg', k: 'm', l: '玩法', o: [[0, '塗格子'], [1, '小數乘法']] }, { t: 'num', k: 'a', l: '0.□（直的）', min: 1, max: 9 }, { t: 'num', k: 'b', l: '0.□（橫的）', min: 1, max: 9 }, { t: 'go', l: '① 塗第一個', set: function () { return { p: 1 }; }, ms: 800 }, { t: 'go', l: '② 塗第二個', set: function () { return { p: 2 }; }, ms: 800 }, { t: 'go', l: '③ 數重疊', set: function () { return { p: 3 }; }, ms: 800 }, { t: 'go', l: '重來', set: function () { return { p: 0 }; }, ms: 300 }] : [{ t: 'seg', k: 'm', l: '玩法', o: [[0, '塗格子'], [1, '小數乘法']] }, { t: 'rng', k: 'n', l: '塗幾格', min: 0, max: 100, step: 1 }]; },
    draw: function (c, v, P) {
      var S = 780, x0 = 40, y0 = 60, u = S / 10, i, X = x0 + S + 80; c.fillStyle = P.base; c.fillRect(x0, y0, S, S);
      if (!R(v.m)) { var n = v.n; for (i = 0; i < 100; i++) { var f = LV.clamp(n - i, 0, 1); if (f > 0) withA(c, f, function () { c.fillStyle = P.a; c.fillRect(x0 + (i % 10) * u, y0 + Math.floor(i / 10) * u, u, u); }); } }
      else { var p1 = part(v.p, 0, 1), p2 = part(v.p, 1, 2), p3 = part(v.p, 2, 3), a = R(v.a), b = R(v.b); withA(c, .85 * p1, function () { c.fillStyle = P.a; c.fillRect(x0, y0, u * a, S * p1); }); withA(c, .6 * p2, function () { c.fillStyle = P.b; c.fillRect(x0, y0, S * p2, u * b); }); withA(c, p3, function () { c.fillStyle = P.m; c.fillRect(x0, y0, u * a, u * b); }); }
      c.strokeStyle = P.soft; c.lineWidth = 3; c.beginPath(); for (i = 1; i < 10; i++) { c.moveTo(x0 + i * u, y0); c.lineTo(x0 + i * u, y0 + S); c.moveTo(x0, y0 + i * u); c.lineTo(x0 + S, y0 + i * u); } c.stroke(); c.strokeStyle = P.line; c.lineWidth = 7; c.strokeRect(x0, y0, S, S);
      if (!R(v.m)) { var N = R(v.n); txt(c, '100 格塗了 ' + N + ' 格', X, 170, 64, P.dim); row(c, [[N, 100]], X, 350, 118, P.ink); txt(c, '小數：' + num(N / 100), X, 550, 92, P.ink); txt(c, '百分率：' + N + '%', X, 690, 92, P.ink); }
      else { txt(c, num(a / 10, 1) + ' × ' + num(b / 10, 1), X, 200, 118, P.ink); withA(c, p3, function () { txt(c, '重疊 ' + a + '×' + b + '＝' + a * b + ' 格', X, 400, 64, P.dim); txt(c, '1 格是 0.01', X, 500, 64, P.dim); txt(c, '= ' + num(a * b / 100), X, 670, 118, P.ink); }); }
    }
  };

  /* 5 數線：分數倍、小數、整數 */
  W.line = {
    name: '數線', sub: '分數、小數，一步一步跳', w: 2300, h: 640, def: { to: 3, div: 4, s: 3, n: 3, p: 3 },
    fix: function (v) { v.s = Math.min(v.s, v.to * v.div); v.n = Math.min(v.n, Math.floor(v.to * v.div / v.s)); v.p = Math.min(v.p, v.n); return v; },
    ctl: function (v) { return [{ t: 'num', k: 'to', l: '畫到', min: 1, max: 6 }, { t: 'num', k: 'div', l: '每 1 分成', min: 1, max: 10 }, { t: 'num', k: 's', l: '一步幾小格', min: 1, max: v.to * v.div }, { t: 'num', k: 'n', l: '跳幾步', min: 1, max: Math.max(1, Math.floor(v.to * v.div / v.s)), also: function (x) { return { p: x.n }; } }, { t: 'go', l: '從 0 開始跳', set: function (x) { return { p: x.n }; }, from: function () { return { p: 0 }; }, ms: function (x) { return 700 * x.n; } }]; },
    draw: function (c, v, P) {
      var to = R(v.to), d = R(v.div), s = R(v.s), n = R(v.n), p = v.p, x0 = 90, L = 2060, y = 470, U = L / to, i, tot = to * d, dec = d === 10;
      c.strokeStyle = c.fillStyle = P.line; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + L + 80, y); c.moveTo(x0 + L + 52, y - 24); c.lineTo(x0 + L + 80, y); c.lineTo(x0 + L + 52, y + 24); c.stroke();
      for (i = 0; i <= tot; i++) { var X = x0 + U * i / d, big = i % d === 0; c.lineWidth = big ? 7 : 4; c.beginPath(); c.moveTo(X, y - (big ? 34 : 20)); c.lineTo(X, y + (big ? 34 : 20)); c.stroke(); if (big) txt(c, String(i / d), X, y + 92, 72, P.ink, 'center'); else if (tot <= 14 || (dec && tot <= 20)) { if (dec) txt(c, num(i / 10, 1), X, y + 82, 42, P.dim, 'center'); else { var wh = Math.floor(i / d); if (wh) txt(c, String(wh), X - 24, y + 98, 44, P.dim, 'center'); frac(c, i % d, d, X - 20 + (wh ? 8 : 0) - (wh ? 0 : 4), y + 98, 40, P.dim); } } }
      for (i = 0; i < Math.min(n, Math.ceil(p - .0001)); i++) { var f = LV.clamp(p - i, 0, 1), a = x0 + U * s * i / d, w = U * s / d, h = Math.min(190, 60 + w * .28), k, col = [P.a, P.c, P.m][i % 3]; c.strokeStyle = c.fillStyle = col; c.lineWidth = 11; c.beginPath(); for (k = 0; k <= 24; k++) { var g = f * k / 24, xx = a + w * g, yy = y - 40 - h * 4 * g * (1 - g); if (k) c.lineTo(xx, yy); else c.moveTo(xx, yy); } c.stroke(); if (f >= 1) { c.beginPath(); c.moveTo(a + w, y - 34); c.lineTo(a + w - 30, y - 66); c.lineTo(a + w + 6, y - 76); c.closePath(); c.fill(); } }
      if (p >= n - .001) { var q = s * n, S = dec ? [num(s / 10, 1), '×', String(n), '=', num(q / 10, 1)] : d === 1 ? [String(s), '×', String(n), '=', String(q)] : [[s, d], '×', String(n), '=', [q, d]]; if (!dec && d > 1 && q % d === 0) S = S.concat(['=', String(q / d)]); row(c, S, x0, 78, 84, P.ink); }
    }
  };

  /* 6 平面圖形面積 */
  W.area = {
    name: '面積拼拼看', sub: '平行四邊形、三角形、梯形', w: 1900, h: 940, def: { sh: 0, b: 6, h: 4, u: 3, t: 0 },
    fix: function (v, k) { v.u = Math.min(v.u, v.b - 1); if (k && k !== 't') v.t = 0; return v; },
    ctl: function (v) { var o = [{ t: 'seg', k: 'sh', l: '圖形', o: [[0, '平行四邊形'], [1, '三角形'], [2, '梯形']] }, { t: 'num', k: 'b', l: v.sh === 2 ? '下底' : '底', min: 3, max: 8 }, { t: 'num', k: 'h', l: '高', min: 2, max: 6 }]; if (v.sh === 2) o.splice(1, 0, { t: 'num', k: 'u', l: '上底', min: 1, max: v.b - 1 }); o.push({ t: 'go', l: v.sh === 0 ? '剪下來搬過去' : '再拿一個拼起來', set: function () { return { t: 1 }; }, ms: 1800 }, { t: 'go', l: '還原', set: function () { return { t: 0 }; }, ms: 900 }); return o; },
    draw: function (c, v, P) {
      var sh = R(v.sh), b = R(v.b), h = R(v.h), up = R(v.u), t = v.t, sk = sh === 0 ? 2 : sh === 1 ? Math.max(1, Math.floor(b / 3)) : Math.max(0, Math.floor((b - up) / 2)), wide = sh === 0 ? b + 2 : sh === 1 ? b + b : b + up + sk, U = Math.min(110, 1000 / wide, 720 / h), x0 = 60, y1 = 120 + 720 / 2 + h * U / 2, i;
      function X(q) { return x0 + q * U; } function Y(q) { return y1 - q * U; }
      c.strokeStyle = P.soft; c.lineWidth = 2.5; c.beginPath(); var gw = Math.ceil(wide); for (i = 0; i <= gw; i++) { c.moveTo(X(i), Y(0)); c.lineTo(X(i), Y(h)); } for (i = 0; i <= h; i++) { c.moveTo(X(0), Y(i)); c.lineTo(X(gw), Y(i)); } c.stroke();
      c.lineWidth = 7; c.lineJoin = 'round'; var done = part(t, .85, 1);
      function shape(pts, fill) { poly(c, pts.map(function (q) { return [X(q[0]), Y(q[1])]; })); c.fillStyle = fill; withA(c, .82, function () { c.fill(); }); c.strokeStyle = P.line; c.stroke(); }
      function turn(pts, cx, cy, g) { var A = Math.cos(g), B = Math.sin(g); return pts.map(function (q) { var dx = q[0] - cx, dy = q[1] - cy; return [cx + dx * A - dy * B, cy + dx * B + dy * A]; }); }
      if (sh === 0) { shape([[sk, 0], [b, 0], [b + sk, h], [sk, h]], P.a); var m = t * b; shape([[0 + m, 0], [sk + m, 0], [sk + m, h]], P.b); }
      else { var T = sh === 1 ? [[0, 0], [b, 0], [sk, h]] : [[0, 0], [b, 0], [sk + up, h], [sk, h]], mx = sh === 1 ? (b + sk) / 2 : (b + sk + up) / 2; if (t > 0) withA(c, part(t, 0, .12), function () { shape(turn(T, mx, h / 2, Math.PI * part(t, .12, 1)), P.b); }); shape(T, P.a); }
      /* 高 */
      var hx = sk; c.strokeStyle = P.c; c.lineWidth = 6; c.setLineDash([18, 12]); c.beginPath(); c.moveTo(X(hx), Y(0)); c.lineTo(X(hx), Y(h)); c.stroke(); c.setLineDash([]); c.lineWidth = 5; c.strokeRect(X(hx), Y(0) - 30, 30, 30);
      txt(c, '高 ' + h, X(hx) + 26, Y(h / 2), 58, P.ink); txt(c, (sh === 2 ? '下底 ' : '底 ') + b, X(sh === 0 ? sk * (1 - t) * .5 + b / 2 + t * sk * .5 : b / 2), Y(0) + 58, 58, P.ink, 'center'); if (sh === 2) txt(c, '上底 ' + up, X(sk + up / 2), Y(h) - 44, 58, P.ink, 'center');
      var G = 1180; txt(c, ['平行四邊形', '三角形', '梯形'][sh], G, 190, 78, P.ink);
      withA(c, done, function () {
        if (sh === 0) { txt(c, '變成長方形，面積沒有變', G, 330, 54, P.dim); txt(c, '底 × 高', G, 470, 78, P.ink); txt(c, '= ' + b + ' × ' + h + ' = ' + b * h, G, 600, 78, P.ink); }
        else if (sh === 1) { txt(c, '兩個拼成平行四邊形', G, 330, 54, P.dim); txt(c, '底 × 高 ÷ 2', G, 470, 78, P.ink); txt(c, '= ' + b + ' × ' + h + ' ÷ 2 = ' + num(b * h / 2, 1), G, 600, 78, P.ink); }
        else { txt(c, '兩個拼成平行四邊形', G, 330, 54, P.dim); txt(c, '(上底＋下底) × 高 ÷ 2', G, 470, 64, P.ink); txt(c, '= (' + up + '＋' + b + ') × ' + h + ' ÷ 2', G, 600, 70, P.ink); txt(c, '= ' + num((up + b) * h / 2, 1), G, 710, 78, P.ink); }
      });
    }
  };

  /* 斜投影：正面是正的，往後退 45 度、深度畫一半（課本的畫法） */
  function ob(u, x0, y0) { var k = .5 * Math.SQRT1_2; return function (x, y, z) { return [x0 + (x + y * k) * u, y0 - (z + y * k) * u]; }; }

  /* 7 體積 */
  W.vol = {
    name: '長方體體積', sub: '一個一個排、一層一層數', w: 1700, h: 980, def: { l: 4, w: 3, h: 2, n: 24, g: 0 },
    fix: function (v, k) { if (k === 'l' || k === 'w' || k === 'h') v.n = v.l * v.w * v.h; return v; },
    ctl: function (v) { return [{ t: 'num', k: 'l', l: '長', min: 1, max: 6 }, { t: 'num', k: 'w', l: '寬', min: 1, max: 6 }, { t: 'num', k: 'h', l: '高', min: 1, max: 6 }, { t: 'go', l: '一個一個排', set: function (x) { return { n: x.l * x.w * x.h }; }, from: function () { return { n: 0, g: 0 }; }, ms: function (x) { return Math.min(14000, 260 * x.l * x.w * x.h); } }, { t: 'go', l: v.g ? '合起來' : '一層一層拆開', set: function (x) { return { g: x.g ? 0 : 1 }; }, ms: 800 }]; },
    draw: function (c, v, P) {
      var l = R(v.l), w = R(v.w), h = R(v.h), n = v.n, g = v.g * .75, k = .5 * Math.SQRT1_2, U = Math.min(150, 960 / (l + w * k), 800 / (h + w * k + (h - 1) * g + .2)), H0 = (h + w * k + (h - 1) * g) * U, pr = ob(U, 60, 60 + (860 - H0) / 2 + H0), i, j, z, N = Math.ceil(n - .001), all = N >= l * w * h;
      /* 底板的格線 */
      c.strokeStyle = P.soft; c.lineWidth = 3; c.beginPath(); for (i = 0; i <= l; i++) { var a = pr(i, 0, 0), b = pr(i, w, 0); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); } for (j = 0; j <= w; j++) { a = pr(0, j, 0); b = pr(l, j, 0); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); } c.stroke();
      c.lineWidth = 4; c.lineJoin = 'round'; var cols = [P.a, P.b, P.m, P.c, P.a, P.b];
      for (z = 0; z < h; z++) for (j = w - 1; j >= 0; j--) for (i = 0; i < l; i++) {
        /* 排的順序：先排前面一排，再往後，排滿一層再往上 */
        var id = z * l * w + j * l + i; if (id >= N) continue; var f = LV.clamp(n - id, 0, 1), Z = z * (1 + g) + (1 - f) * .9;
        withA(c, f, function () {
          var q = [pr(i, j, Z), pr(i + 1, j, Z), pr(i + 1, j, Z + 1), pr(i, j, Z + 1), pr(i, j + 1, Z + 1), pr(i + 1, j + 1, Z + 1), pr(i + 1, j + 1, Z)];
          c.strokeStyle = P.line; [[[0, 1, 2, 3], 0], [[3, 2, 5, 4], .32], [[1, 6, 5, 2], -.16]].forEach(function (s) { poly(c, s[0].map(function (e) { return q[e]; })); c.fillStyle = cols[z]; c.fill(); c.fillStyle = s[1] > 0 ? 'rgba(255,255,255,' + s[1] + ')' : 'rgba(0,0,0,' + (-s[1]) + ')'; c.fill(); c.stroke(); });
        });
      }
      var e0 = pr(0, 0, 0), e1 = pr(l, 0, 0), e2 = pr(l, w, 0); txt(c, '長 ' + l, (e0[0] + e1[0]) / 2, e0[1] + 50, 58, P.ink, 'center'); txt(c, '寬 ' + w, (e1[0] + e2[0]) / 2 + 28, (e1[1] + e2[1]) / 2 + 34, 58, P.ink); withA(c, 1 - v.g, function () { var e3 = pr(l, w, 0), e4 = pr(l, w, h); if (all) txt(c, '高 ' + h, e4[0] + 26, (e3[1] + e4[1]) / 2 - 20, 58, P.ink); });
      var X = 1130; if (v.g > .5) { txt(c, '一層有 ' + l + ' × ' + w + ' = ' + l * w + ' 個', X, 230, 56, P.dim); txt(c, '有 ' + h + ' 層', X, 320, 56, P.dim); } else txt(c, '排了 ' + Math.min(Math.floor(n + .001), l * w * h) + ' 個', X, 230, 64, P.dim);
      if (all) { txt(c, '長 × 寬 × 高', X, 480, 78, P.ink); txt(c, '= ' + l + ' × ' + w + ' × ' + h, X, 600, 78, P.ink); txt(c, '= ' + l * w * h, X, 720, 96, P.ink); }
    }
  };

  /* 8 表面積：展開圖 */
  W.net = {
    name: '展開圖與表面積', sub: '長方體打開、折回去', w: 1900, h: 980, def: { l: 5, w: 3, h: 2, t: 0 },
    ctl: function (v) { return [{ t: 'num', k: 'l', l: '長', min: 1, max: 10 }, { t: 'num', k: 'w', l: '寬', min: 1, max: 10 }, { t: 'num', k: 'h', l: '高', min: 1, max: 10 }, { t: 'go', l: v.t > .5 ? '折回去' : '打開來', set: function (x) { return { t: x.t > .5 ? 0 : 1 }; }, ms: 2200 }, { t: 'rng', k: 't', l: '慢慢開', min: 0, max: 1, step: .02 }]; },
    faces: function (l, w, h, t) {
      var g = Math.PI / 2 * (1 - t), C = Math.cos(g), S = Math.sin(g), a = [];
      function add(k, p) { a.push({ k: k, p: p }); }
      add('lw', [[0, 0, 0], [l, 0, 0], [l, w, 0], [0, w, 0]]);
      add('lh', [[0, 0, 0], [l, 0, 0], [l, -h * C, h * S], [0, -h * C, h * S]]);
      var by = w + h * C, bz = h * S; add('lh', [[0, w, 0], [l, w, 0], [l, by, bz], [0, by, bz]]);
      add('wh', [[0, 0, 0], [0, w, 0], [-h * C, w, h * S], [-h * C, 0, h * S]]);
      add('wh', [[l, 0, 0], [l, w, 0], [l + h * C, w, h * S], [l + h * C, 0, h * S]]);
      /* 上面連在後面的邊，再多折 90 度 */
      var g2 = g * 2, dy = w * Math.cos(g2), dz = w * Math.sin(g2); add('lw', [[0, by, bz], [l, by, bz], [l, by + dy, bz + dz], [0, by + dy, bz + dz]]);
      return a;
    },
    draw: function (c, v, P) {
      var l = R(v.l), w = R(v.w), h = R(v.h), t = v.t, fs = W.net.faces(l, w, h, t), e = t * t * (3 - 2 * t), pitch = (1 - e) * 1.02, yaw = (1 - e) * .5, cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw);
      var U = Math.min(1000 / (l + 2 * h), 860 / (2 * w + 2 * h)), U0 = Math.min(150, 820 / (l + w), 700 / (w + h)); U = U0 + (U - U0) * e;
      function pr(q) { var x = q[0] - l / 2, y = q[1] - w / 2, X = x * cy + y * sy, Y = -x * sy + y * cy, z = q[2]; return [X, -(Y * cp + z * sp), -Y * sp + z * cp]; }
      var A = fs.map(function (f) { return { k: f.k, q: f.p.map(pr) }; }), x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; A.forEach(function (f) { f.q.forEach(function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }); });
      var ox = 560 - (x0 + x1) / 2 * U, oy = 490 - (y0 + y1) / 2 * U; A.sort(function (a, b) { return a.q.reduce(function (s, q) { return s + q[2]; }, 0) - b.q.reduce(function (s, q) { return s + q[2]; }, 0); });
      var col = { lw: P.a, lh: P.b, wh: P.m }, nm = { lw: [l, w], lh: [l, h], wh: [w, h] }; c.lineWidth = 6; c.lineJoin = 'round';
      A.forEach(function (f) { poly(c, f.q.map(function (q) { return [ox + q[0] * U, oy + q[1] * U]; })); c.fillStyle = col[f.k]; withA(c, .9, function () { c.fill(); }); c.strokeStyle = P.line; c.stroke(); withA(c, part(t, .9, 1), function () { var m = f.q.reduce(function (s, q) { return [s[0] + q[0] / 4, s[1] + q[1] / 4]; }, [0, 0]); txt(c, nm[f.k][0] + '×' + nm[f.k][1], ox + m[0] * U, oy + m[1] * U, Math.min(56, U * .55), P.on, 'center'); }); });
      var X = 1170; txt(c, '長 ' + l + '　寬 ' + w + '　高 ' + h, X, 170, 66, P.ink); txt(c, '6 個面，兩兩一樣', X, 275, 54, P.dim);
      withA(c, part(t, .9, 1), function () { var z = 58; c.fillStyle = P.a; c.fillRect(X, 372, 40, 40); txt(c, l + ' × ' + w + ' = ' + l * w, X + 64, 392, z, P.ink); c.fillStyle = P.b; c.fillRect(X, 462, 40, 40); txt(c, l + ' × ' + h + ' = ' + l * h, X + 64, 482, z, P.ink); c.fillStyle = P.m; c.fillRect(X, 552, 40, 40); txt(c, w + ' × ' + h + ' = ' + w * h, X + 64, 572, z, P.ink); txt(c, '(' + l * w + '＋' + l * h + '＋' + w * h + ') × 2', X, 700, 66, P.ink); txt(c, '= ' + 2 * (l * w + l * h + w * h), X, 810, 90, P.ink); });
    }
  };

  /* 9 扇形、圓心角 */
  W.sec = {
    name: '扇形與圓心角', sub: '幾度、是幾分之幾圓', w: 1500, h: 860, def: { g: 90 },
    ctl: function () { return [{ t: 'rng', k: 'g', l: '圓心角', min: 0, max: 360, step: 5 }].concat([60, 90, 120, 180, 270].map(function (x) { return { t: 'go', l: x + ' 度', set: function () { return { g: x }; }, ms: 700 }; })); },
    draw: function (c, v, P) {
      var g = v.g, G = R(g), cx = 400, cy = 430, r = 340, a0 = -Math.PI / 2, a1 = a0 + TAU * g / 360; c.fillStyle = P.base; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill(); c.fillStyle = P.b; c.beginPath(); if (g < 360) c.moveTo(cx, cy); c.arc(cx, cy, r, a0, a1); c.closePath(); if (g > 0) c.fill();
      c.strokeStyle = P.soft; c.lineWidth = 3; c.beginPath(); for (var i = 0; i < 36; i++) { var q = TAU * i / 36, z = i % 9 ? 18 : 34; c.moveTo(cx + (r - z) * Math.cos(q), cy + (r - z) * Math.sin(q)); c.lineTo(cx + r * Math.cos(q), cy + r * Math.sin(q)); } c.stroke();
      c.strokeStyle = P.line; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(cx, cy - r); c.lineTo(cx, cy); c.lineTo(cx + r * Math.cos(a1), cy + r * Math.sin(a1)); c.stroke();
      c.strokeStyle = P.c; c.lineWidth = 9; if (G === 90) { c.strokeRect(cx, cy - 54, 54, 54); } else if (g > 2) { c.beginPath(); c.arc(cx, cy, 78, a0, a1); c.stroke(); }
      txt(c, '圓心角 ' + G + ' 度', 830, 260, 92, P.ink); var k = gcd(G, 360); if (G > 0 && G < 360) { txt(c, '是', 830, 460, 80, P.dim); var x = row(c, [[G, 360], '=', [G / k, 360 / k], { t: '圓', c: P.dim }], 930, 460, 100, P.ink); if (x > 1500) return; } else if (G === 360) txt(c, '剛好是一整個圓', 830, 460, 72, P.dim);
    }
  };

  /* 10 線對稱：對折看看 */
  var SH = [['等腰三角形', function () { return [[0, 300], [230, -240], [-230, -240]]; }], ['正三角形', function () { return ng(3, 300, 90); }], ['正方形', function () { return ng(4, 330, 45); }], ['長方形', function () { return [[-340, 200], [340, 200], [340, -200], [-340, -200]]; }], ['菱形', function () { return [[0, 330], [210, 0], [0, -330], [-210, 0]]; }], ['平行四邊形', function () { return [[-180, 190], [360, 190], [180, -190], [-360, -190]]; }], ['正五邊形', function () { return ng(5, 310, 90); }], ['正六邊形', function () { return ng(6, 310, 90); }], ['正八邊形', function () { return ng(8, 310, 90); }], ['等腰梯形', function () { return [[-170, 200], [170, 200], [340, -200], [-340, -200]]; }], ['箏形', function () { return [[0, 300], [210, 90], [0, -330], [-210, 90]]; }], ['圓形', function () { return ng(120, 310, 90); }]];
  function ng(n, r, a) { var o = []; for (var i = 0; i < n; i++) { var g = (a + 360 * i / n) * Math.PI / 180; o.push([r * Math.cos(g), r * Math.sin(g)]); } return o; }
  function center(p) { var a = 0, x = 0, y = 0; p.forEach(function (q, i) { var s = p[(i + 1) % p.length], k = q[0] * s[1] - s[0] * q[1]; a += k; x += (q[0] + s[0]) * k; y += (q[1] + s[1]) * k; }); return p.map(function (q) { return [q[0] - x / (3 * a), q[1] - y / (3 * a)]; }); }
  function half(p, nx, ny, sg) { var o = []; p.forEach(function (q, i) { var s = p[(i + 1) % p.length], a = (q[0] * nx + q[1] * ny) * sg, b = (s[0] * nx + s[1] * ny) * sg; if (a >= -1e-9) o.push(q); if ((a > 1e-9 && b < -1e-9) || (a < -1e-9 && b > 1e-9)) { var t = a / (a - b); o.push([q[0] + (s[0] - q[0]) * t, q[1] + (s[1] - q[1]) * t]); } }); return o; }
  function isAxis(p, nx, ny) { return p.every(function (q) { var d = 2 * (q[0] * nx + q[1] * ny), x = q[0] - d * nx, y = q[1] - d * ny; return p.some(function (s) { return Math.hypot(s[0] - x, s[1] - y) < 1.5; }); }); }
  W.sym = {
    name: '線對稱圖形', sub: '沿著線對折，會不會重疊', w: 1500, h: 860, def: { s: 0, g: 90, t: 0 },
    fix: function (v, k) { if (k && k !== 't') v.t = 0; if (k === 's') v.g = 90; return v; },
    ctl: function (v) { return [{ t: 'pick', k: 's', l: '圖形', o: SH.map(function (x, i) { return [i, x[0]]; }) }, { t: 'rng', k: 'g', l: '折線方向', min: 0, max: v.s === 6 ? 162 : v.s === 8 ? 157.5 : 165, step: v.s === 6 ? 18 : v.s === 8 ? 22.5 : 15 }, { t: 'go', l: v.t > .5 ? '打開' : '對折', set: function (x) { return { t: x.t > .5 ? 0 : 1 }; }, ms: 1500 }]; },
    test: function (s, g) { var a = g * Math.PI / 180; return isAxis(center(SH[s][1]()), -Math.sin(a), Math.cos(a)); },
    count: function (s) { var n = 0; for (var g = 0; g < 180; g += .5) if (W.sym.test(s, g)) n++; return n; },
    draw: function (c, v, P) {
      var p = center(SH[R(v.s)][1]()), a = v.g * Math.PI / 180, nx = -Math.sin(a), ny = Math.cos(a), t = v.t, cx = 430, cy = 430, k = Math.cos(Math.PI * t);
      function at(q) { return [cx + q[0], cy - q[1]]; } var A = half(p, nx, ny, -1), B = half(p, nx, ny, 1).map(function (q) { var d = q[0] * nx + q[1] * ny; return [q[0] - nx * d * (1 - k), q[1] - ny * d * (1 - k)]; });
      c.lineJoin = 'round'; if (t > 0) { poly(c, p.map(at)); c.setLineDash([12, 12]); c.strokeStyle = P.soft; c.lineWidth = 5; c.stroke(); c.setLineDash([]); }
      poly(c, A.map(at)); c.fillStyle = P.a; c.fill(); c.strokeStyle = P.line; c.lineWidth = 6; c.stroke(); poly(c, B.map(at)); withA(c, t > .02 ? .78 : 1, function () { c.fillStyle = t > .5 ? P.b : P.a; c.fill(); }); c.stroke();
      var L = 420; c.strokeStyle = P.c; c.lineWidth = 8; c.setLineDash([26, 16]); c.lineCap = 'round'; c.beginPath(); c.moveTo(cx - L * Math.cos(a), cy + L * Math.sin(a)); c.lineTo(cx + L * Math.cos(a), cy - L * Math.sin(a)); c.stroke(); c.setLineDash([]);
      txt(c, SH[R(v.s)][0], 910, 250, 88, P.ink); withA(c, part(t, .9, 1), function () { var ok = W.sym.test(R(v.s), v.g); txt(c, ok ? '兩邊完全重疊' : '兩邊沒有完全重疊', 910, 420, 62, P.dim); txt(c, ok ? (R(v.s) === 11 ? '通過圓心的都是對稱軸' : '這條是對稱軸') : '這條不是對稱軸', 910, 530, 78, ok ? P.m : P.c); });
    }
  };
  /* 11 分數加減：通分 → 合起來／拿走 */
  W.fadd = {
    name: '分數加減', sub: '先通分，再合起來或拿走', w: 2100, h: 960, def: { a: 1, b: 2, m: 0, c: 1, d: 3, p: 0 },
    val: function (v) { var a = R(v.a), b = R(v.b), c = R(v.c), d = R(v.d), L = b * d / gcd(b, d), x = a * L / b, y = c * L / d; return { L: L, x: x, y: y, z: R(v.m) ? x - y : x + y }; },
    fix: function (v, k) { v.a = Math.min(v.a, v.b * 2); v.c = Math.min(v.c, v.d * 2); if (v.m && v.a * v.d < v.c * v.b) v.c = Math.max(1, Math.floor(v.a * v.d / v.b)); if (v.m && v.a * v.d < v.c * v.b) v.a = Math.ceil(v.c * v.b / v.d); if (k && k !== 'p') v.p = 0; return v; },
    ctl: function (v) { return [{ t: 'seg', k: 'm', l: '算什麼', o: [[0, '加法'], [1, '減法']] }, { t: 'num', k: 'a', l: '第一個：分子', min: 1, max: v.b * 2 }, { t: 'num', k: 'b', l: '分母', min: 1, max: 12 }, { t: 'num', k: 'c', l: '第二個：分子', min: 1, max: v.d * 2 }, { t: 'num', k: 'd', l: '分母', min: 1, max: 12 }, { t: 'go', l: '① 通分', set: function () { return { p: 1 }; }, ms: 1000 }, { t: 'go', l: v.m ? '② 拿走' : '② 合起來', set: function () { return { p: 2 }; }, ms: 1400 }, { t: 'go', l: '重來', set: function () { return { p: 0 }; }, ms: 300 }]; },
    draw: function (c, v, P) {
      var a = R(v.a), b = R(v.b), e = R(v.c), d = R(v.d), m = R(v.m), q = W.fadd.val(v), L = q.L, p1 = part(v.p, 0, 1), p2 = part(v.p, 1, 2), U = 560, H = 150, x0 = 20, i;
      function bar(y, n, den, col, al, cutA) { var k = Math.max(1, Math.ceil(n / den - 1e-9)); withA(c, al, function () { for (var u = 0; u < k; u++) { var X = x0 + u * (U + 30), f = LV.clamp(n / den - u, 0, 1); c.fillStyle = P.base; c.fillRect(X, y, U, H); c.fillStyle = col; c.fillRect(X, y, U * f, H); withA(c, cutA, function () { c.strokeStyle = P.line; c.lineWidth = L > 30 ? 2 : 3; c.setLineDash([10, 8]); c.beginPath(); for (i = 1; i < L; i++) { c.moveTo(X + U * i / L, y); c.lineTo(X + U * i / L, y + H); } c.stroke(); c.setLineDash([]); }); c.strokeStyle = P.line; c.lineWidth = 6; c.beginPath(); for (i = 1; i < den; i++) { c.moveTo(X + U * i / den, y); c.lineTo(X + U * i / den, y + H); } c.stroke(); c.strokeRect(X, y, U, H); } }); }
      bar(40, a, b, P.a, 1, p1); bar(270, e, d, P.b, 1, p1);
      var X = 1230, x = row(c, [[a, b]], X, 115, 108, P.ink); withA(c, p1, function () { row(c, ['=', [q.x, L]], x, 115, 108, P.ink); }); x = row(c, [[e, d]], X, 345, 108, P.ink); withA(c, p1, function () { row(c, ['=', [q.y, L]], x, 345, 108, P.ink); });
      withA(c, p1 * (1 - p2), function () { txt(c, '公分母是 ' + L + '，每一小格都是', x0, 520, 60, P.dim); frac(c, 1, L, x0 + 880, 520, 62, P.dim); });
      if (p2 > 0) {
        var tot = m ? q.x : q.z, k = Math.max(1, Math.ceil(tot / L - 1e-9)), y = 560, g = m ? q.x - q.y * p2 : q.x + q.y * p2;
        withA(c, part(p2, 0, .2), function () { for (var u = 0; u < k; u++) { var XX = x0 + u * (U + 30); c.fillStyle = P.base; c.fillRect(XX, y, U, H); var lo = u * L, f1 = LV.clamp(Math.min(g, q.x) - lo, 0, L) / L; c.fillStyle = P.a; c.fillRect(XX, y, U * f1, H); if (!m && g > q.x) { var s0 = LV.clamp(q.x - lo, 0, L) / L, s1 = LV.clamp(g - lo, 0, L) / L; if (s1 > s0) { c.fillStyle = P.b; c.fillRect(XX + U * s0, y, U * (s1 - s0), H); } } if (m) { var t0 = LV.clamp(g - lo, 0, L) / L, t1 = LV.clamp(q.x - lo, 0, L) / L; if (t1 > t0) { c.save(); c.beginPath(); c.rect(XX + U * t0, y, U * (t1 - t0), H); c.clip(); c.strokeStyle = P.c; c.lineWidth = 5; c.beginPath(); for (i = -H; i < U; i += 26) { c.moveTo(XX + i, y + H); c.lineTo(XX + i + H, y); } c.stroke(); c.restore(); } } c.strokeStyle = P.line; c.lineWidth = L > 30 ? 2 : 3; c.beginPath(); for (i = 1; i < L; i++) { c.moveTo(XX + U * i / L, y); c.lineTo(XX + U * i / L, y + H); } c.stroke(); c.lineWidth = 6; c.strokeRect(XX, y, U, H); } });
        withA(c, part(p2, .85, 1), function () { var z = q.z, S = [[q.x, L], m ? '－' : '＋', [q.y, L], '=', [z, L]], G = gcd(z, L), n = z / G, D = L / G; if (z === 0) S = S.slice(0, 4).concat(['0']); else { if (G > 1 && D > 1) S = S.concat(['=', [n, D]]); if (D === 1) S = S.concat(['=', String(n)]); else if (n > D) S = S.concat(['=', String(Math.floor(n / D)), [n % D, D]]); } row(c, S, x0, 845, 104, P.ink); });
      }
    }
  };

  /* 小小的 3D：旋轉、投影、面的前後 */
  function rot(q, ya, pi) { var x = q[0] * Math.cos(ya) + q[1] * Math.sin(ya), y = -q[0] * Math.sin(ya) + q[1] * Math.cos(ya); return [x, -(q[2] * Math.cos(pi) + y * Math.sin(pi)), y * Math.cos(pi) - q[2] * Math.sin(pi)]; }

  /* 12 柱體、錐體、球 */
  var NM = ['', '', '', '三', '四', '五', '六', '七', '八', '九', '十'];
  W.solid = {
    name: '柱體、錐體和球', sub: '數一數面、頂點、邊', w: 2000, h: 940, def: { k: 0, n: 3, s: 0, r: 25 },
    ctl: function (v) { var o = [{ t: 'seg', k: 'k', l: '形體', o: [[0, '角柱'], [1, '角錐'], [2, '圓柱'], [3, '圓錐'], [4, '球']] }]; if (v.k < 2) o.push({ t: 'num', k: 'n', l: '底面是幾邊形', min: 3, max: 10 }, { t: 'seg', k: 's', l: '數哪一種', o: [[0, '先不數'], [1, '面'], [2, '頂點'], [3, '邊']] }); o.push({ t: 'go', l: '轉一圈', set: function (x) { return { r: x.r + 360 }; }, ms: 5000 }, { t: 'rng', k: 'r', l: '自己轉', min: 0, max: 360, step: 5, get: function (x) { return ((x.r % 360) + 360) % 360; } }); return o; },
    count: function (k, n) { return k ? { f: n + 1, v: n + 1, e: n * 2 } : { f: n + 2, v: n * 2, e: n * 3 }; },
    mesh: function (k, n) { var V = [], F = [], i; for (i = 0; i < n; i++) { var a = TAU * i / n; V.push([Math.cos(a), Math.sin(a), -.95]); } if (k) { V.push([0, 0, 1.05]); F.push(V.slice(0, n).map(function (_, j) { return n - 1 - j; })); for (i = 0; i < n; i++) F.push([i, (i + 1) % n, n]); } else { for (i = 0; i < n; i++) V.push([V[i][0], V[i][1], .95]); F.push(V.slice(0, n).map(function (_, j) { return n - 1 - j; })); F.push(V.slice(0, n).map(function (_, j) { return n + j; })); for (i = 0; i < n; i++) F.push([i, (i + 1) % n, n + (i + 1) % n, n + i]); } return { V: V, F: F }; },
    draw: function (c, v, P) {
      var k = R(v.k), n = R(v.n), s = R(v.s), cx = 450, cy = 480, S = 290, pi = .42, X = 960;
      if (k > 1) {
        c.lineWidth = 7; c.strokeStyle = P.line; var ry = 280 * Math.sin(pi), h = 520 * Math.cos(pi), t = cy - h / 2, b = cy + h / 2;
        if (k === 4) { var g = c.createRadialGradient(cx - 100, cy - 120, 20, cx, cy, 320); g.addColorStop(0, '#fff'); g.addColorStop(.25, P.a); g.addColorStop(1, P.a); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, 310, 0, TAU); c.fill(); c.stroke(); c.lineWidth = 4; c.beginPath(); c.ellipse(cx, cy, 310, 310 * Math.sin(pi), 0, 0, Math.PI); c.stroke(); c.setLineDash([16, 12]); c.beginPath(); c.ellipse(cx, cy, 310, 310 * Math.sin(pi), 0, Math.PI, TAU); c.stroke(); c.setLineDash([]); }
        else { c.fillStyle = P.a; if (k === 2) { c.beginPath(); c.moveTo(cx - 280, t); c.lineTo(cx - 280, b); c.ellipse(cx, b, 280, ry, 0, Math.PI, 0, true); c.lineTo(cx + 280, t); c.fill(); c.stroke(); c.fillStyle = P.b; c.beginPath(); c.ellipse(cx, t, 280, ry, 0, 0, TAU); c.fill(); c.stroke(); } else { c.beginPath(); c.moveTo(cx - 278, b - 16); c.lineTo(cx, t - 120); c.lineTo(cx + 278, b - 16); c.ellipse(cx, b, 280, ry, 0, 0, Math.PI); c.closePath(); c.fill(); c.stroke(); } c.lineWidth = 5; c.setLineDash([16, 12]); c.beginPath(); c.ellipse(cx, b, 280, ry, 0, Math.PI, TAU); c.stroke(); c.setLineDash([]); }
        txt(c, ['圓柱', '圓錐', '球'][k - 2], X, 250, 118, P.ink); var L = k === 2 ? ['上下兩個底面是一樣大的圓', '側面是彎彎的曲面'] : k === 3 ? ['底面 1 個，是圓形', '側面是曲面，有 1 個頂點'] : ['從哪一邊看都是圓形', '沒有底面，也沒有頂點']; txt(c, L[0], X, 430, 64, P.dim); txt(c, L[1], X, 530, 64, P.dim); return;
      }
      var M = W.solid.mesh(k, n), Q = M.V.map(function (q) { return rot(q, v.r * Math.PI / 180, pi); }), at = function (i) { return [cx + Q[i][0] * S, cy + Q[i][1] * S]; }, E = {};
      M.F.forEach(function (f, fi) { var A = 0, i; for (i = 0; i < f.length; i++) { var p = Q[f[i]], q = Q[f[(i + 1) % f.length]]; A += p[0] * q[1] - q[0] * p[1]; } var front = A < 0; f._f = front; f._i = fi; for (i = 0; i < f.length; i++) { var a = f[i], b2 = f[(i + 1) % f.length], key = Math.min(a, b2) + '-' + Math.max(a, b2); E[key] = E[key] || front; } });
      M.F.filter(function (f) { return f._f; }).forEach(function (f) { poly(c, f.map(at)); c.fillStyle = f._i < (k ? 1 : 2) ? P.b : P.a; c.globalAlpha = .9; c.fill(); c.globalAlpha = 1; });
      Object.keys(E).forEach(function (key) { var ab = key.split('-').map(Number), p = at(ab[0]), q = at(ab[1]); c.strokeStyle = s === 3 ? P.c : P.line; c.lineWidth = s === 3 ? 12 : 6; c.lineCap = 'round'; c.setLineDash(E[key] ? [] : [4, 18]); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); }); c.setLineDash([]);
      if (s === 2) M.V.forEach(function (_, i) { var p = at(i); c.fillStyle = P.c; c.beginPath(); c.arc(p[0], p[1], 20, 0, TAU); c.fill(); c.strokeStyle = P.line; c.lineWidth = 4; c.stroke(); });
      if (s === 1) M.F.forEach(function (f, i) { if (!f._f) return; var m = f.reduce(function (a, j) { var p = at(j); return [a[0] + p[0] / f.length, a[1] + p[1] / f.length]; }, [0, 0]); void i; c.fillStyle = P.c; c.beginPath(); c.arc(m[0], m[1], 24, 0, TAU); c.fill(); });
      var C = W.solid.count(k, n), N = NM[n]; txt(c, N + '角' + (k ? '錐' : '柱'), X, 180, 118, P.ink); txt(c, '底面是' + N + '邊形', X, 310, 64, P.dim);
      var T = k ? [['面', n + ' ＋ 1', C.f], ['頂點', n + ' ＋ 1', C.v], ['邊', n + ' × 2', C.e]] : [['面', n + ' ＋ 2', C.f], ['頂點', n + ' × 2', C.v], ['邊', n + ' × 3', C.e]];
      T.forEach(function (r, i) { if (!s) { txt(c, r[0], X, 460 + i * 130, 84, P.dim); txt(c, '？', X + 230, 460 + i * 130, 84, P.dim); return; } var on = s === i + 1; if (s < i + 1) { txt(c, r[0], X, 460 + i * 130, 84, P.dim); txt(c, '？', X + 230, 460 + i * 130, 84, P.dim); } else txt(c, r[0] + '　' + r[1] + ' ＝ ' + r[2], X, 460 + i * 130, 84, on ? P.c : P.ink); });
    }
  };

  /* 13 正方體展開圖：摺摺看 */
  var NETS = [['一字型加上下', '.X../XXXX/.X..'], ['有「田」字', 'XX../XXXX'], ['樓梯型', 'XX../.XX./..XX'], ['兩個在同一邊', 'X.X./XXXX'], ['3＋3 錯開', 'XXX../..XXX'], ['上下錯開', 'X.../XXXX/..X.'], ['2-3-1', 'XX../.XXX/.X..'], ['一排 5 個', 'XXXXX/X....'], ['T 字型', 'XXX/.X./.X./.X.']];
  function netCells(i) { var o = []; NETS[i][1].split('/').forEach(function (r, y) { r.split('').forEach(function (ch, x) { if (ch === 'X') o.push([x, y]); }); }); return o; }
  function netFold(i, t) {
    /* 每一格帶一組 3D 座標軸：從第一格開始，隔壁那格沿著共用的邊往上摺 */
    var C = netCells(i), g = Math.PI / 2 * t, ca = Math.cos(g), sa = Math.sin(g), base = C.reduce(function (b, c) { var n = C.filter(function (d) { return Math.abs(d[0] - c[0]) + Math.abs(d[1] - c[1]) === 1; }).length; return n > b[1] ? [c, n] : b; }, [C[0], 0])[0], done = {}, q = [];
    function K(c) { return c[0] + ',' + c[1]; } function add(a, b, s) { return [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s]; } function mix(a, x, b, y) { return [a[0] * x + b[0] * y, a[1] * x + b[1] * y, a[2] * x + b[2] * y]; }
    done[K(base)] = { c: base, o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1] }; q.push(done[K(base)]);
    while (q.length) { var f = q.shift(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var nc = [f.c[0] + d[0], f.c[1] + d[1]]; if (done[K(nc)] || !C.some(function (z) { return z[0] === nc[0] && z[1] === nc[1]; })) return; var r = { c: nc }; if (d[0]) { var u2 = mix(f.u, ca, f.n, sa * d[0]); r.u = u2; r.v = f.v; r.n = mix(f.n, ca, f.u, -sa * d[0]); r.o = d[0] > 0 ? add(f.o, f.u, 1) : add(f.o, u2, -1); } else { var v2 = mix(f.v, ca, f.n, sa * d[1]); r.v = v2; r.u = f.u; r.n = mix(f.n, ca, f.v, -sa * d[1]); r.o = d[1] > 0 ? add(f.o, f.v, 1) : add(f.o, v2, -1); } done[K(nc)] = r; q.push(r); }); }
    return Object.keys(done).map(function (k) { return done[k]; });
  }
  function mid(f) { return [0, 1, 2].map(function (i) { return f.o[i] + (f.u[i] + f.v[i]) / 2; }); }
  W.fold = {
    name: '正方體展開圖', sub: '摺摺看，會不會疊在一起', w: 1900, h: 940, def: { i: 0, t: 0 }, NETS: NETS,
    fix: function (v, k) { if (k === 'i') v.t = 0; return v; },
    ok: function (i) { var m = netFold(i, 1).map(function (f) { return mid(f).map(function (x) { return x.toFixed(2); }).join(); }); return m.every(function (x, j) { return m.indexOf(x) === j; }); },
    ctl: function (v) { return [{ t: 'pick', k: 'i', l: '展開圖', o: NETS.map(function (n, i) { return [i, n[0]]; }) }, { t: 'go', l: v.t > .5 ? '打開' : '摺起來', set: function (x) { return { t: x.t > .5 ? 0 : 1 }; }, ms: 3000 }, { t: 'rng', k: 't', l: '慢慢摺', min: 0, max: 1, step: .02 }]; },
    draw: function (c, v, P) {
      var i = R(v.i), F = netFold(i, v.t), e = part(v.t, 0, .5), ya = -.55 * e, pi = Math.PI / 2 - (Math.PI / 2 - .62) * e, hits = {}, fin = netFold(i, 1), key = fin.map(function (f) { return mid(f).map(function (x) { return x.toFixed(2); }).join(); });
      key.forEach(function (x, j) { if (key.indexOf(x) !== j || key.lastIndexOf(x) !== j) hits[j] = 1; });
      /* 展開圖的 y 往下，所以投影前把 y 反過來 */
      function pr(q) { return rot([q[0], -q[1], q[2]], ya, pi); } var A = F.map(function (f, j) { var a = f.o, b = [0, 1, 2].map(function (k) { return a[k] + f.u[k]; }), d = [0, 1, 2].map(function (k) { return b[k] + f.v[k]; }), g = [0, 1, 2].map(function (k) { return a[k] + f.v[k]; }), q = [a, b, d, g].map(pr); return { q: q, j: j, z: q.reduce(function (s, x) { return s + x[2]; }, 0) }; });
      var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; A.forEach(function (f) { f.q.forEach(function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }); }); var U = Math.min(250, 1000 / (x1 - x0), 820 / (y1 - y0)), ox = 540 - (x0 + x1) / 2 * U, oy = 470 - (y0 + y1) / 2 * U;
      A.sort(function (a, b) { return b.z - a.z; }); c.lineWidth = 6; c.lineJoin = 'round';
      A.forEach(function (f) { poly(c, f.q.map(function (q) { return [ox + q[0] * U, oy + q[1] * U]; })); var bad = hits[f.j] && v.t > .97; c.fillStyle = bad ? P.c : [P.a, P.b, P.m, P.a, P.b, P.m][f.j % 6]; withA(c, bad ? .75 : .88, function () { c.fill(); }); c.strokeStyle = P.line; c.stroke(); });
      var X = 1190; txt(c, '第 ' + (i + 1) + ' 個展開圖', X, 220, 84, P.ink); withA(c, part(v.t, .95, 1), function () { var ok = W.fold.ok(i); txt(c, ok ? '6 個面都不重疊' : '有兩個面疊在一起', X, 400, 60, P.dim); txt(c, ok ? '可以摺成正方體' : '摺不成正方體', X, 520, 86, ok ? P.m : P.c); });
    }
  };

  /* 14 點子圖：沿著對稱軸畫另一半 */
  var HALF = [['蝴蝶結', [[0, 5], [-2, 4], [-4, 4], [-3, 2], [-5, 0], [0, 0]]], ['小房子', [[0, 6], [-4, 3], [-3, 3], [-3, 0], [0, 0]]], ['聖誕樹', [[0, 7], [-2, 5], [-1, 5], [-3, 3], [-1, 3], [-4, 1], [-1, 1], [-1, 0], [0, 0]]], ['愛心', [[0, 5], [-2, 6], [-4, 5], [-4, 3], [0, 0]]]];
  W.mir = {
    name: '畫出另一半', sub: '點子圖：對稱點離對稱軸一樣遠', w: 1700, h: 960, def: { s: 0, a: 0, p: 0 },
    pts: function (s, a) { var h = HALF[s][1]; if (a === 0) return h.map(function (q) { return [q, [-q[0], q[1]]]; }); if (a === 1) return h.map(function (q) { return [[q[1] - 3, -q[0]], [q[1] - 3, q[0]]]; }); /* 斜 45 度：對稱軸 y=x，點都在格子上 */ return h.map(function (q) { var u = q[1] - 3, w = -q[0], A = [u - 0, u + w]; return [A, [A[1], A[0]]]; }); },
    fix: function (v, k) { if (k && k !== 'p') v.p = 0; return v; },
    ctl: function (v) { var n = HALF[v.s][1].length; return [{ t: 'pick', k: 's', l: '圖形', o: HALF.map(function (h, i) { return [i, h[0]]; }) }, { t: 'seg', k: 'a', l: '對稱軸', o: [[0, '直的'], [1, '橫的'], [2, '斜的']] }, { t: 'go', l: '找下一個點', set: function (x) { return { p: Math.min(n, Math.floor(x.p + .01) + 1) }; }, ms: 900 }, { t: 'go', l: '全部畫完', set: function () { return { p: n + 1 }; }, ms: function (x) { return Math.max(700, 600 * (n + 1 - x.p)); } }, { t: 'go', l: '重來', set: function () { return { p: 0 }; }, ms: 200 }]; },
    draw: function (c, v, P) {
      var a = R(v.a), L = W.mir.pts(R(v.s), a), n = L.length, U = 78, cx = 520, cy = a === 0 ? 480 + 3.2 * U : 480, G = 6, i, j, p = v.p; function at(q) { return [cx + q[0] * U, cy - q[1] * U]; }
      c.fillStyle = P.dim; for (i = -G; i <= G; i++) for (j = -G; j <= G + 3; j++) { var g = at([i, j]); if (g[1] < 12 || g[1] > 950) continue; c.beginPath(); c.arc(g[0], g[1], 5, 0, TAU); c.fill(); }
      c.strokeStyle = P.c; c.lineWidth = 7; c.lineCap = 'round'; c.setLineDash([24, 16]); c.beginPath(); if (a === 0) { c.moveTo(cx, 14); c.lineTo(cx, 946); } else if (a === 1) { c.moveTo(20, cy); c.lineTo(1020, cy); } else { c.moveTo(cx - 460, cy + 460); c.lineTo(cx + 460, cy - 460); } c.stroke(); c.setLineDash([]);
      function path(k, m) { c.beginPath(); for (var t = 0; t < m; t++) { var q = at(L[t][k]); if (t) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); } c.stroke(); } c.lineJoin = 'round'; c.strokeStyle = P.line; c.lineWidth = 9; path(0, n);
      for (i = 0; i < n; i++) { var f = LV.clamp(p - i, 0, 1); if (f <= 0) break; var A = at(L[i][0]), B = at(L[i][1]), X = A[0] + (B[0] - A[0]) * f, Y = A[1] + (B[1] - A[1]) * f, cur = p <= n && Math.ceil(p - .001) === i + 1; if (cur) { c.strokeStyle = P.a; c.lineWidth = 6; c.setLineDash([10, 12]); c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(X, Y); c.stroke(); c.setLineDash([]); } c.fillStyle = P.b; c.beginPath(); c.arc(X, Y, 17, 0, TAU); c.fill(); c.strokeStyle = P.line; c.lineWidth = 4; c.stroke(); }
      if (p > n) withA(c, p - n, function () { c.strokeStyle = P.c; c.lineWidth = 9; path(1, n); });
      var T = 1090; txt(c, HALF[R(v.s)][0], T, 190, 92, P.ink); txt(c, a === 2 ? '斜的對稱軸：' : '離對稱軸幾格，', T, 350, 58, P.dim); txt(c, a === 2 ? '橫的變直的、直的變橫的' : '另一邊就是幾格', T, 435, a === 2 ? 50 : 58, P.dim);
      i = Math.ceil(p - .001) - 1; if (p > 0 && p <= n && L[i]) { var q = L[i][0], d = a === 0 ? Math.abs(q[0]) : a === 1 ? Math.abs(q[1]) : -1; txt(c, d < 0 ? '第 ' + (i + 1) + ' 個點' : d === 0 ? '在軸上，不用動' : '這個點：' + d + ' 格', T, 610, 72, P.ink); }
    }
  };

  /* 15 時間軸：活動幾次、中間休息幾次 */
  W.time = {
    name: '時間軸', sub: '播幾場、休息幾次、幾點結束', w: 2600, h: 640, def: { h: 13, m: 0, a: 75, r: 30, n: 4, p: 4 },
    fix: function (v, k) { if (k === 'n') v.p = v.n; v.p = Math.min(v.p, v.n); return v; }, res: function (v) { var s = v.h * 60 + v.m, all = v.a * v.n + v.r * (v.n - 1); return { all: all, end: s + all }; },
    say: function (t) { t = ((t % 1440) + 1440) % 1440; var h = Math.floor(t / 60), m = t % 60, x = h % 12 || 12; return [(h < 12 ? '上午 ' : h === 12 ? '中午 ' : '下午 ') + x + ' 時' + (m ? ' ' + m + ' 分' : ''), x + ':' + LV.p2(m)]; },
    ctl: function (v) { return [{ t: 'num', k: 'h', l: '開始：幾時（24 小時制）', min: 0, max: 23 }, { t: 'num', k: 'm', l: '幾分', min: 0, max: 55, step: 5 }, { t: 'num', k: 'a', l: '一次多久（分）', min: 5, max: 180, step: 1, big: 5 }, { t: 'num', k: 'r', l: '休息多久（分）', min: 0, max: 60, step: 1, big: 5 }, { t: 'num', k: 'n', l: '一共幾次', min: 1, max: 8 }, { t: 'go', l: '一次一次播', set: function (x) { return { p: x.n }; }, from: function () { return { p: 0 }; }, ms: function (x) { return 900 * x.n; } }]; },
    draw: function (c, v, P) {
      var s = R(v.h) * 60 + R(v.m), a = R(v.a), r = R(v.r), n = R(v.n), q = W.time.res({ h: R(v.h), m: R(v.m), a: a, r: r, n: n }), x0 = 90, L = 2420, k = L / q.all, y = 250, H = 150, i, p = v.p;
      for (i = 0; i < n; i++) { var f = LV.clamp(p - i, 0, 1), t = i * (a + r), X = x0 + t * k; if (f <= 0) break; if (i && r) withA(c, part(f, 0, .3), function () { var w = r * k; c.fillStyle = P.base; c.fillRect(X - w, y + 28, w, H - 56); c.strokeStyle = P.c; c.lineWidth = 5; c.setLineDash([12, 9]); c.strokeRect(X - w, y + 28, w, H - 56); c.setLineDash([]); if (w > 74) txt(c, String(r), X - w / 2, y + H / 2, 48, P.ink, 'center'); }); var g = i ? part(f, .3, 1) : f; c.fillStyle = i % 2 ? P.b : P.a; c.fillRect(X, y, a * k * g, H); c.strokeStyle = P.line; c.lineWidth = 6; c.strokeRect(X, y, a * k * g, H); if (g > .7) { txt(c, '第 ' + (i + 1) + ' 次', X + a * k / 2, y + H / 2, Math.min(56, a * k * .24), P.on, 'center'); if (n <= 5) { txt(c, W.time.say(s + t)[1], X, y + H + 56, 50, P.dim, i ? 'center' : 'left'); } if (g >= 1 && (n <= 5 || i === n - 1)) txt(c, W.time.say(s + t + a)[1], X + a * k, y - 44, 50, i === n - 1 ? P.c : P.dim, i === n - 1 ? 'right' : 'center'); } }
      txt(c, W.time.say(s)[0] + ' 開始', x0, 90, 66, P.ink);
      if (p >= n - .001) { txt(c, '一次 ' + a + ' × ' + n + ' ＋ 休息 ' + r + ' × ' + (n - 1) + ' ＝ ' + q.all + ' 分', x0, 560, 64, P.ink); txt(c, W.time.say(q.end)[0] + ' 結束', x0 + L, 560, 72, P.c, 'right'); }
    }
  };
  LV.WORDER = ['fadd', 'bar', 'pie', 'fmul', 'line', 'hun', 'sym', 'mir', 'area', 'sec', 'solid', 'fold', 'net', 'vol', 'time'];
  LV.SHAPES = SH;
})();
