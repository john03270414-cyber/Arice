/* 📲 老師手機通知：家長在家長專區留言、學生在學習島傳訊息給老師時，老師手機跳通知。
   - 用免費的 ntfy（https://ntfy.sh）：老師手機裝 ntfy App、訂閱下面的 TOPIC 就收得到；不用伺服器、不用改 Firebase 方案。
   - 這個代碼寫在公開的網頁程式裡，任何看得到程式碼的人都能讀到這個頻道，
     所以通知「不放名字、不放留言內容」，只說有新訊息；點通知打開老師後台再看。
   - 被亂發通知的話：把 TOPIC 換一串新的亂碼、改各頁 notify.js 的 ?v=，老師在 App 重新訂閱即可。
   - 12/5 00:00（台灣時間）上線；老師開「試玩新版本」可以先試。 */
(function () {
  var TOPIC = 'arice-fbiyy1yn6zkkmltdhq';
  var GO = Date.UTC(2026, 11, 4, 16);           // 2026/12/5 00:00 台灣時間
  var GAP = 60e3;                                // 同一台裝置、同一種訊息，一分鐘最多通知一次（避免狂按送出時一直響）
  var SRV = 'https://ntfy.sh/';
  var me = document.currentScript && document.currentScript.src;
  function at(path) { try { return new URL(path, me || location.href).href; } catch (e) { return path; } }
  var KIND = {
    p: { title: '👪 家長傳了新訊息', message: '點這裡打開學習島 → 老師後台 → 👪 家長，查看並回覆。', click: at('../island/#par') },
    s: { title: '💬 學生傳了新訊息', message: '點這裡打開學習島 → 老師後台 → 💬 訊息，查看並回覆。', click: at('../island/#chat') },
    t: { title: '✅ 測試通知', message: '收到這則，代表手機通知設定好了！家長或學生傳訊息時會像這樣跳出來。', click: at('../island/#chat') }
  };
  function on() { return Date.now() >= GO || !!window.ARPV; }
  function body(kind) {
    var k = KIND[kind];
    return JSON.stringify({ topic: TOPIC, title: k.title, message: k.message, click: k.click, priority: 4 });
  }
  /* 家長、學生那邊：送出訊息後呼叫。不讀回應（no-cors），失敗也不影響留言本身 */
  function send(kind) {
    if (!KIND[kind] || kind === 't' || !on()) return;
    var key = 'arice-ntfy-' + kind, now = Date.now();
    try { if (now - (+localStorage.getItem(key) || 0) < GAP) return; localStorage.setItem(key, String(now)); } catch (e) {}
    try { fetch(SRV, { method: 'POST', mode: 'no-cors', keepalive: true, body: body(kind) }).catch(function () {}); } catch (e) {}
  }
  /* 老師測試：回傳 Promise<true|false> */
  function test() {
    return fetch(SRV, { method: 'POST', body: body('t') })
      .then(function (r) { return r.ok; })
      .catch(function () {
        return fetch(SRV, { method: 'POST', mode: 'no-cors', body: body('t') }).then(function () { return true; }, function () { return false; });
      });
  }
  /* 老師開著網頁時：在這台裝置跳系統通知（需先允許）；畫面正在看就不跳 */
  function local(title, text, tag) {
    try {
      if (!('Notification' in window) || Notification.permission !== 'granted' || !document.hidden) return;
      var opt = { body: text || '', tag: tag || 'arice-msg', icon: at('../island/icon-192.png') };
      if (navigator.serviceWorker && navigator.serviceWorker.controller) {
        navigator.serviceWorker.ready.then(function (r) { r.showNotification(title, opt); }).catch(function () {});
      } else {
        var n = new Notification(title, opt);
        n.onclick = function () { try { window.focus(); } catch (e) {} n.close(); };
      }
    } catch (e) {}
  }
  function perm() {
    try {
      if (!('Notification' in window)) return Promise.resolve('unsupported');
      if (Notification.permission !== 'default') return Promise.resolve(Notification.permission);
      var r = Notification.requestPermission(function () {});
      return r && r.then ? r : Promise.resolve(Notification.permission);
    } catch (e) { return Promise.resolve('unsupported'); }
  }
  window.ARNOTIFY = {
    topic: TOPIC, on: on, send: send, test: test, local: local, perm: perm,
    web: SRV + TOPIC,
    ios: 'https://apps.apple.com/app/ntfy/id1625396347',
    android: 'https://play.google.com/store/apps/details?id=io.heckel.ntfy'
  };
})();
