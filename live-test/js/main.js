/* 進入點：登入（共用 lib/shim.js）→ 大廳，或老師的第二台裝置 */
(function () {
  'use strict';
  var LV = window.LV, app = LV.$('#app'), q = new URLSearchParams(location.search);
  /* 有新版就自動換：網頁檔會被瀏覽器留 10 分鐘，老師更新後才不會一直用到舊的（上課中、開著視窗時不換） */
  var ver = +((document.currentScript && document.currentScript.src.match(/v=(\d+)/)) || [])[1] || 0;
  if (ver && window.fetch) fetch('./?n=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.text(); }).then(function (t) { var m = t.match(/js\/main\.js\?v=(\d+)/); if (!m || +m[1] <= ver || LV.room || LV.$('.back')) return; if (sessionStorage.getItem('lv.up') === m[1]) return; sessionStorage.setItem('lv.up', m[1]); var u = new URL(location.href); u.searchParams.set('r', m[1]); location.replace(u); }).catch(function () {});
  if (!window.ARICE || !window.firebase) { app.innerHTML = '<div class="full"><h1>打不開</h1><p>請檢查網路，再重新整理。</p></div>'; return; }
  ARICE.boot().then(function (ok) {
    if (!ok) { app.innerHTML = '<div class="full"><h1>打不開</h1><p>資料庫沒有設定好，請截圖給老師。</p></div>'; return; }
    LV.fs = ARICE.raw(); LV.me = ARICE.me; app.innerHTML = '<div class="full"><i class="spin"></i></div>';
    if (LV.me.role !== 'teacher') { app.innerHTML = '<div class="full"><h1>這是老師測試用的</h1><p>上課請到直播教室。</p><a class="b pri" href="../live/">去直播教室</a></div>'; return; }
    if (q.get('aux')) LV.aux(q.get('aux') === 'cam' ? 'cam' : 'pad'); else LV.lobby();
  });
})();
