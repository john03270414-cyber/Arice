/* 聲音：麥克風擷取、壓縮（16 kHz ADPCM，每台裝置都解得開）、音量、播放 */
(function () {
  'use strict';
  var LV = window.LV, A = LV.Audio = {}, AC = window.AudioContext || window.webkitAudioContext, ctx = null, RATE = 16000, BL = 512;
  A.RATE = RATE; A.BL = BL;
  A.ctx = function () { if (!ctx) { ctx = new AC(); } if (ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(function () {}); return ctx; };
  document.addEventListener('visibilitychange', function () { if (ctx && !document.hidden) A.ctx(); });
  ['pointerdown', 'keydown'].forEach(function (k) { document.addEventListener(k, function () { if (ctx && ctx.state !== 'running') A.ctx(); }, true); });
  /* iPhone／iPad：平台的其他頁面把聲音設成「只播放」，開麥克風會失敗，這裡改回自動 */
  A.session = function (mic) { try { if (navigator.audioSession) navigator.audioSession.type = mic ? 'play-and-record' : 'playback'; } catch (e) {} };

  /* 播放用的 <audio>：平板規定要在「按下去」的那一刻先播過一次，之後才能自動出聲。
     所以按「進教室／開始上課」時先準備一批，之後同學進來就從這裡拿。
     只呼叫 play()、不接任何聲音：以前接了一條安靜的聲音，十幾個喇叭同時在播，手機和平板會變卡，還會打斷鏡頭。 */
  var pool = [];
  A.unlock = function (n) {
    A.ctx(); while (pool.length < n) { var a = document.createElement('audio'); a.autoplay = true; a.setAttribute('playsinline', ''); var p = a.play(); if (p) p.catch(function () {}); pool.push(a); }
  };
  A.el = function () { return pool.pop() || (function () { var a = document.createElement('audio'); a.autoplay = true; a.setAttribute('playsinline', ''); return a; })(); };
  A.free = function (a) { a.pause(); a.srcObject = null; a._t = null; a.remove(); if (pool.length < 24) pool.push(a); };

  /* ---------- IMA ADPCM ---------- */
  var IX = [-1, -1, -1, -1, 2, 4, 6, 8, -1, -1, -1, -1, 2, 4, 6, 8], ST = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767];
  /* 一塊 512 個樣本：第 1 個位元組 0=安靜（只有 1 byte）、1=有聲音（預測值 2、階數 1、資料 256） */
  function encBlock(s, stt) {
    var o = new Uint8Array(4 + BL / 2), p = stt.p, x = stt.x; o[0] = 1; o[1] = p & 255; o[2] = (p >> 8) & 255; o[3] = x;
    for (var i = 0; i < BL; i++) {
      var v = Math.max(-32768, Math.min(32767, Math.round(s[i] * 32767))), d = v - p, st = ST[x], n = 0, q = st >> 3; if (d < 0) { n = 8; d = -d; }
      if (d >= st) { n |= 4; d -= st; q += st; } if (d >= st >> 1) { n |= 2; d -= st >> 1; q += st >> 1; } if (d >= st >> 2) { n |= 1; q += st >> 2; }
      p = Math.max(-32768, Math.min(32767, n & 8 ? p - q : p + q)); x = Math.max(0, Math.min(88, x + IX[n])); o[4 + (i >> 1)] |= i & 1 ? n << 4 : n;
    }
    stt.p = p; stt.x = x; return o;
  }
  A.decode = function (u8) {
    var i = 0, n = 0; while (i < u8.length) { n++; i += u8[i] ? 4 + BL / 2 : 1; }
    var out = new Int16Array(n * BL), w = 0; i = 0;
    while (i < u8.length) {
      if (!u8[i]) { i++; w += BL; continue; } if (i + 4 + BL / 2 > u8.length) break;
      var p = (u8[i + 1] | u8[i + 2] << 8) << 16 >> 16, x = Math.min(88, u8[i + 3]); i += 4;
      for (var j = 0; j < BL; j++) { var b = u8[i + (j >> 1)], c = j & 1 ? b >> 4 : b & 15, st = ST[x], q = st >> 3; if (c & 4) q += st; if (c & 2) q += st >> 1; if (c & 1) q += st >> 2; p = Math.max(-32768, Math.min(32767, c & 8 ? p - q : p + q)); x = Math.max(0, Math.min(88, x + IX[c])); out[w++] = p; }
      i += BL / 2;
    }
    return out;
  };
  /* 編碼器：安靜的地方幾乎不佔空間。說話前 3 塊、後 14 塊都保留，字尾不會被切掉 */
  A.Encoder = function () {
    var buf = new Float32Array(BL), n = 0, q = [], hang = 0, stt = { p: 0, x: 0 }, floor = .002;
    function out(b) { return b.on ? encBlock(b.s, stt) : (stt.p = 0, new Uint8Array(1)); }
    return {
      quiet: true,
      push: function (f) {
        var r = []; for (var i = 0; i < f.length; i++) { buf[n++] = f[i]; if (n === BL) { n = 0; var e = 0, j; for (j = 0; j < BL; j++) e += buf[j] * buf[j]; e = Math.sqrt(e / BL); floor = e < floor ? floor * .9 + e * .1 : floor * 1.002 + 1e-7; floor = Math.min(floor, .01); var loud = e > Math.max(.0045, floor * 2.4); if (loud) { hang = 14; q.forEach(function (b) { b.on = 1; }); } else if (hang) hang--; q.push({ s: buf.slice(), on: loud || hang > 0 }); if (q.length > 3) r.push(out(q.shift())); this.quiet = !loud && !hang; } }
        return r;
      },
      end: function () { return q.splice(0).map(out); }
    };
  };
  A.join = function (parts) { var n = 0, o, i = 0; parts.forEach(function (p) { n += p.length; }); o = new Uint8Array(n); parts.forEach(function (p) { o.set(p, i); i += p.length; }); return o; };
  A.wav = function (pcm) { var h = new DataView(new ArrayBuffer(44)), s = function (o, t) { for (var i = 0; i < t.length; i++) h.setUint8(o + i, t.charCodeAt(i)); }; s(0, 'RIFF'); h.setUint32(4, 36 + pcm.length * 2, true); s(8, 'WAVEfmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 1, true); h.setUint32(24, RATE, true); h.setUint32(28, RATE * 2, true); h.setUint16(32, 2, true); h.setUint16(34, 16, true); s(36, 'data'); h.setUint32(40, pcm.length * 2, true); return new Blob([h, pcm], { type: 'audio/wav' }); };

  /* 降取樣到 16 kHz（視窗 sinc 低通）。係數先算好 256 種位置，錄音時只做乘法，舊平板才不會卡 */
  A.Down = function (rate) {
    var ratio = rate / RATE, half = Math.ceil(ratio * 8), N = half * 2, PH = 256, tab = new Float32Array((PH + 1) * N), fc = Math.min(1, .92 / ratio), tail = new Float32Array(0), pos = half, i, k;
    for (i = 0; i <= PH; i++) { var g = 0; for (k = 0; k < N; k++) { var d = k - half + 1 - i / PH, x = Math.PI * d * fc, h = (Math.abs(d) < 1e-6 ? 1 : Math.sin(x) / x) * (.5 + .5 * Math.cos(Math.PI * d / (half + 1))); tab[i * N + k] = h; g += h; } for (k = 0; k < N; k++) tab[i * N + k] /= g; }
    return function (f) {
      var b = new Float32Array(tail.length + f.length), o = [], c, r, s, k; b.set(tail); b.set(f, tail.length);
      while (pos + half + 1 < b.length) { c = Math.floor(pos); r = Math.round((pos - c) * PH) * N; s = 0; c += 1 - half; for (k = 0; k < N; k++) s += b[c + k] * tab[r + k]; o.push(s); pos += ratio; }
      var cut = Math.max(0, Math.floor(pos) - half - 1); tail = b.slice(cut); pos -= cut; return Float32Array.from(o);
    };
  };

  /* 從一條音軌持續取樣：on(Float32Array 16k)。回傳 stop() */
  var WK = null;
  A.tap = function (track, on) {
    var c = A.ctx(), src = c.createMediaStreamSource(new MediaStream([track])), down = A.Down(c.sampleRate), node = null, dead = false, mute = c.createGain(); mute.gain.value = 0; mute.connect(c.destination);
    function feed(f) { if (!dead) on(down(f)); }
    function old() { if (dead) return; node = c.createScriptProcessor(2048, 1, 1); node.onaudioprocess = function (e) { feed(new Float32Array(e.inputBuffer.getChannelData(0))); }; src.connect(node); node.connect(mute); }
    if (c.audioWorklet) {
      WK = WK || c.audioWorklet.addModule(URL.createObjectURL(new Blob(['registerProcessor("lv-tap",class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(1024);this.n=0;this.on=true;this.port.onmessage=()=>{this.on=false}}process(i){if(!this.on)return false;const c=i[0]&&i[0][0];if(c){for(let k=0;k<c.length;k++){this.b[this.n++]=c[k];if(this.n===1024){this.port.postMessage(this.b);this.b=new Float32Array(1024);this.n=0}}}else{this.n=Math.min(1024,this.n+128);if(this.n===1024){this.port.postMessage(this.b);this.b=new Float32Array(1024);this.n=0}}return true}})'], { type: 'text/javascript' })));
      WK.then(function () { if (dead) return; node = new AudioWorkletNode(c, 'lv-tap', { numberOfInputs: 1, numberOfOutputs: 1 }); node.port.onmessage = function (e) { feed(e.data); }; src.connect(node); node.connect(mute); }).catch(old);
    } else old();
    return function () { dead = true; try { src.disconnect(); } catch (e) {} try { if (node) { if (node.port) { node.port.onmessage = null; node.port.postMessage(0); } else node.onaudioprocess = null; node.disconnect(); } } catch (e) {} try { mute.disconnect(); } catch (e) {} };
  };
  /* 音量（0～1），給格子上的「正在說話」用 */
  A.meter = function (track) {
    var c = A.ctx(), src = c.createMediaStreamSource(new MediaStream([track])), an = c.createAnalyser(), b; an.fftSize = 512; b = new Float32Array(an.fftSize); src.connect(an);
    return { get: function () { if (an.getFloatTimeDomainData) an.getFloatTimeDomainData(b); else return 0; var e = 0; for (var i = 0; i < b.length; i++) e += b[i] * b[i]; return Math.min(1, Math.sqrt(e / b.length) * 6); }, stop: function () { try { src.disconnect(); } catch (e) {} } };
  };

  /* 備援模式播放：一包一包接起來放 */
  A.Queue = function () {
    var at = 0; return { play: function (u8) { var c = A.ctx(), pcm = A.decode(u8); if (!pcm.length) return; var b = c.createBuffer(1, pcm.length, RATE), d = b.getChannelData(0); for (var i = 0; i < pcm.length; i++) d[i] = pcm[i] / 32768; var s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); if (at < c.currentTime + .05) at = c.currentTime + .35; if (at > c.currentTime + 6) at = c.currentTime + .35; s.start(at); at += b.duration; } };
  };
})();
