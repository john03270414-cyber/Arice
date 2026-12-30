/* 拍照後「框起題目」：拉四個角把要問的那一題框起來。回傳縮小過的 JPEG（dataURL），太大就自動再壓。
   TC.open(file) → Promise（dataURL；取消就是 null；想重拍是 'again'） */
(function () {
  'use strict';
  var load = function (src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; }); };
  function shrink(img, max) { var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); return c; }
  function turn(c) { var d = document.createElement('canvas'); d.width = c.height; d.height = c.width; var g = d.getContext('2d'); g.translate(d.width, 0); g.rotate(Math.PI / 2); g.drawImage(c, 0, 0); return d; }
  function out(c, r) {
    var sw = Math.max(1, Math.round(c.width * r.w)), sh = Math.max(1, Math.round(c.height * r.h)), max = 1280, q = .84, s;
    for (var n = 0; n < 8; n++) { var k = Math.min(1, max / Math.max(sw, sh)), d = document.createElement('canvas'); d.width = Math.max(1, Math.round(sw * k)); d.height = Math.max(1, Math.round(sh * k)); d.getContext('2d').drawImage(c, c.width * r.x, c.height * r.y, sw, sh, 0, 0, d.width, d.height); s = d.toDataURL('image/jpeg', q); if (s.length < 520000) break; max *= .85; q = Math.max(.6, q - .06); }
    return s;
  }
  window.TC = {
    out: out, shrink: shrink,
    open: function (file) {
      var url = URL.createObjectURL(file);
      return load(url).then(function (im) {
        URL.revokeObjectURL(url); var cv = shrink(im, 2400), r;
        return new Promise(function (done) {
          var o = document.createElement('div'); o.className = 'crop'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', '框起題目');
          o.innerHTML = '<p>拉四個角，把<b>要問的那一題</b>框起來</p><div class="cv"><div class="ci"><div class="cb" tabindex="0" aria-label="題目的框，可以拖動"><i data-h="nw"></i><i data-h="ne"></i><i data-h="sw"></i><i data-h="se"></i></div></div></div><div class="ca"><button type="button" data-c="again">重拍</button><button type="button" data-c="turn">轉一下</button><button type="button" class="go" data-c="ok">就是這一題</button></div>';
          document.body.appendChild(o); var ci = o.querySelector('.ci'), cb = o.querySelector('.cb'), wrap = o.querySelector('.cv');
          var fit = function () { var W = wrap.clientWidth - 56, H = wrap.clientHeight - 56, /* 四邊留 28px，角才拉得到 */ k = Math.min(W / cv.width, H / cv.height); ci.style.width = Math.floor(cv.width * k) + 'px'; ci.style.height = Math.floor(cv.height * k) + 'px'; draw(); };
          var draw = function () { cb.style.left = r.x * 100 + '%'; cb.style.top = r.y * 100 + '%'; cb.style.width = r.w * 100 + '%'; cb.style.height = r.h * 100 + '%'; };
          var set = function () { var old = ci.querySelector('canvas'); if (old) old.remove(); cv.style.cssText = 'width:100%;height:100%;display:block'; ci.insertBefore(cv, cb); r = { x: .06, y: .06, w: .88, h: .88 }; fit(); };
          var drag = null, MIN = .06;
          cb.addEventListener('pointerdown', function (e) { e.preventDefault(); drag = { h: e.target.dataset.h || 'mv', x: e.clientX, y: e.clientY, r: Object.assign({}, r), id: e.pointerId }; cb.setPointerCapture(e.pointerId); });
          cb.addEventListener('pointermove', function (e) { if (!drag || e.pointerId !== drag.id) return; var b = ci.getBoundingClientRect(), dx = (e.clientX - drag.x) / b.width, dy = (e.clientY - drag.y) / b.height, a = drag.r, cl = function (v, l, h) { return Math.min(h, Math.max(l, v)); };
            if (drag.h === 'mv') { r.x = cl(a.x + dx, 0, 1 - a.w); r.y = cl(a.y + dy, 0, 1 - a.h); }
            else { if (/w/.test(drag.h)) { var nx = cl(a.x + dx, 0, a.x + a.w - MIN); r.w = a.x + a.w - nx; r.x = nx; } else r.w = cl(a.w + dx, MIN, 1 - a.x); if (/n/.test(drag.h)) { var ny = cl(a.y + dy, 0, a.y + a.h - MIN); r.h = a.y + a.h - ny; r.y = ny; } else r.h = cl(a.h + dy, MIN, 1 - a.y); } draw(); });
          ['pointerup', 'pointercancel'].forEach(function (n) { cb.addEventListener(n, function () { drag = null; }); });
          var end = function (v) { window.removeEventListener('resize', fit); document.removeEventListener('keydown', key); o.remove(); done(v); }, key = function (e) { if (e.key === 'Escape') end(null); };
          window.addEventListener('resize', fit); document.addEventListener('keydown', key);
          o.addEventListener('click', function (e) { var a = e.target.closest('[data-c]'); if (!a) return; a = a.dataset.c; if (a === 'turn') { cv = turn(cv); set(); } else end(a === 'ok' ? out(cv, r) : 'again'); });
          set(); o.querySelector('.go').focus({ preventScroll: true });
        });
      }, function () { URL.revokeObjectURL(url); throw new Error('img'); });
    }
  };
})();
