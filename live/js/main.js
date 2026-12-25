/* 進入點：登入（共用 lib/shim.js）→ 大廳，或老師的第二台裝置 */
(function () {
  'use strict';
  var LV = window.LV, app = LV.$('#app'), q = new URLSearchParams(location.search);
  if (!window.ARICE || !window.firebase) { app.innerHTML = '<div class="full"><h1>打不開</h1><p>請檢查網路，再重新整理。</p></div>'; return; }
  ARICE.boot().then(function (ok) {
    if (!ok) { app.innerHTML = '<div class="full"><h1>打不開</h1><p>資料庫沒有設定好，請截圖給老師。</p></div>'; return; }
    LV.fs = ARICE.raw(); LV.me = ARICE.me; app.innerHTML = '<div class="full"><i class="spin"></i></div>';
    if (q.get('aux')) LV.aux(q.get('aux') === 'cam' ? 'cam' : 'pad'); else LV.lobby();
  });
})();
