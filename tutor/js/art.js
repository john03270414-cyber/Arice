/* AI 老師的五位名人：半身像（會眨眼、會說話）和每位老師背後的紙雕布景。全部是自己畫的 SVG，不用另外下載圖。
   TA.bust(id) 半身像；TA.head(id) 只有頭（小按鈕用）；TA.scene(id) 布景。
   表情由外層的 class 控制：is-think 想事情、is-talk 說話、is-happy 開心。 */
(function () {
  'use strict';
  var T = {
    liu: { n: '劉徽', full: '劉徽老師', era: '魏晉・數學家', good: '數學', tag: '愛畫圖，一步一步慢慢拆', c: '#1F6B66', d: '#0F3F3E', l: '#DDEFEA', m: '#8CC3B8',
      hi: '不會沒關係。把題目給我，我們先畫一張圖，再一步一步拆開來看。',
      fact: '他替古代的數學書《九章算術》寫注解，還用正多邊形一直切，算出很準的圓周率。' },
    li: { n: '李白', full: '李白老師', era: '唐朝・詩人', good: '國語', tag: '幽默愛開玩笑，用打比方講', c: '#34498C', d: '#17224F', l: '#E1E7F7', m: '#93A6DB',
      hi: '哈哈，被題目卡住啦？來，說給我聽，我打個比方你就懂了！',
      fact: '他寫過〈靜夜思〉，大家叫他「詩仙」。' },
    vin: { n: '達文西', full: '達文西老師', era: '文藝復興・畫家和發明家', good: '自然', tag: '什麼都想動手試試看', c: '#A6502B', d: '#5A2712', l: '#F8E4D8', m: '#E0A183',
      hi: '嗯，有意思！我們先猜猜看，再動手試一試，答案就會跑出來。',
      fact: '他畫了〈蒙娜麗莎〉，筆記本裡還畫滿飛行機器和人體的觀察。' },
    xu: { n: '徐霞客', full: '徐霞客老師', era: '明朝・旅行家', good: '社會', tag: '帶你去旅行，邊走邊說故事', c: '#3F7339', d: '#1E3F1D', l: '#E3F0DC', m: '#9DC690',
      hi: '背包背好了嗎？這一題，我們就當成一趟旅行，一站一站走過去！',
      fact: '他用三十多年走遍各地，把看到的山水寫成《徐霞客遊記》。' },
    sha: { n: '莎士比亞', full: '莎士比亞老師', era: '英國・劇作家', good: '英文', tag: '用演戲的方式，把句子演出來', c: '#8E2B4C', d: '#4A1026', l: '#F7E0E7', m: '#DE97AE',
      hi: '燈光亮，布幕拉開！把題目念給我聽，我們一起把它演出來。',
      fact: '他寫了《羅密歐與茱麗葉》等三十多部劇本。' }
  };
  var ORDER = ['liu', 'li', 'vin', 'xu', 'sha'];
  var INK = '#2A2026';

  /* ---------- 共用的五官 ---------- */
  function face(s, sh) {
    return '<ellipse cx="121" cy="182" rx="15" ry="21" fill="' + sh + '"/><ellipse cx="279" cy="182" rx="15" ry="21" fill="' + sh + '"/>'
      + '<ellipse cx="123" cy="183" rx="9" ry="14" fill="' + s + '"/><ellipse cx="277" cy="183" rx="9" ry="14" fill="' + s + '"/>'
      + '<path d="M124 158C124 100 158 74 200 74s76 26 76 84c0 56-32 106-76 106s-76-50-76-106Z" fill="' + s + '"/>'
      + '<path d="M276 158c0 56-32 106-76 106-12 0-23-4-33-10 58 2 86-46 88-128 14 6 21 18 21 32Z" fill="' + sh + '" opacity=".55"/>';
  }
  function eyes(o) {
    o = o || {}; var y = o.y || 180, lid = o.lid || '';
    return '<g class="a-eyes" style="transform-origin:200px ' + y + 'px"><g class="a-look"><ellipse cx="168" cy="' + y + '" rx="8.5" ry="11.500" fill="' + INK + '"/><ellipse cx="232" cy="' + y + '" rx="8.500" ry="11.500" fill="' + INK + '"/>'
      + '<circle cx="171" cy="' + (y - 4) + '" r="3" fill="#fff"/><circle cx="235" cy="' + (y - 4) + '" r="3" fill="#fff"/></g></g>'
      + '<g class="a-smile-eyes" fill="none" stroke="' + INK + '" stroke-width="5.500" stroke-linecap="round"><path d="M156 183q12-14 24 0M220 183q12-14 24 0"/></g>' + lid;
  }
  function brows(c, l, r, w) { return '<g class="a-brow" fill="none" stroke="' + c + '" stroke-width="' + (w || 7) + '" stroke-linecap="round"><path d="' + l + '"/><path d="' + r + '"/></g>'; }
  function nose(sh) { return '<path d="M200 182c-3 13-9 20-7 25 3 5 13 4 16 0" fill="none" stroke="' + sh + '" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'; }
  function cheeks(c) { return '<ellipse cx="150" cy="209" rx="13" ry="8.500" fill="' + c + '" opacity=".5"/><ellipse cx="250" cy="209" rx="13" ry="8.500" fill="' + c + '" opacity=".5"/>'; }
  function mouth(y) {
    return '<g class="a-m0"><path d="M184 ' + y + 'q16 13 32 0" fill="none" stroke="#8C3B34" stroke-width="5" stroke-linecap="round"/></g>'
      + '<g class="a-m1" style="transform-origin:200px ' + (y + 3) + 'px"><path d="M183 ' + (y - 2) + 'q17-5 34 0-2 19-17 19t-17-19Z" fill="#7A2A2A"/><path d="M190 ' + (y + 11) + 'q10-6 20 0-4 6-10 6t-10-6Z" fill="#E58479"/></g>'
      + '<g class="a-m2"><path d="M178 ' + (y - 4) + 'q22 6 44 0-3 24-22 24t-22-24Z" fill="#7A2A2A"/><path d="M181 ' + (y - 3) + 'q19 5 38 0l-2 6q-17 3-34 0Z" fill="#fff"/></g>'
      + '<g class="a-m3"><ellipse cx="206" cy="' + (y + 3) + '" rx="7" ry="6" fill="#7A2A2A"/></g>';
  }
  function fist(x, y, s, sh, r) {
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + (r || 0) + ')"><path d="M-25-12C-25-25-12-29 2-28c16 0 26 8 26 24S16 24 0 24s-25-10-25-36Z" fill="' + s + '"/><path d="M-22-9c12-5 24-5 34 0M-23 3c12-4 24-4 33 1M-19 14c9-3 19-3 26 0" fill="none" stroke="' + sh + '" stroke-width="3.500" stroke-linecap="round"/></g>';
  }
  var neck = function (s, sh) { return '<path d="M168 236h64v58q-32 24-64 0Z" fill="' + s + '"/><path d="M168 246q32 34 64 0v18q-32 32-64 0Z" fill="' + sh + '" opacity=".8"/>'; };

  /* ---------- 五位老師 ---------- */
  var ART = {
    /* 劉徽：束髮小冠、青綠交領長袍、手拿圓規，割圓術的六邊形 */
    liu: function () {
      var s = '#F2C9A3', sh = '#DDA57C', h = '#2B2730';
      return '<path d="M40 440c4-92 46-140 116-154h88c70 14 112 62 116 154Z" fill="#17524F"/>'
        + '<path d="M58 440c6-84 44-126 104-142l38 74 38-74c60 16 98 58 104 142Z" fill="#2B8079"/>'
        + '<path d="M58 440c6-84 44-126 104-142l12 24c-52 24-76 60-80 118Z" fill="#3B9A90"/>'
        + neck(s, sh)
        + '<path d="M156 282l50 74-14 26-54-84Z" fill="#F4F1E4"/><path d="M244 282l-98 158h34l84-146Z" fill="#FFFDF4"/>'
        + '<path d="M145 291l50 80-15 28-54-94Z" fill="#0F3F3E"/><path d="M255 289l-92 151h36l75-134Z" fill="#17524F"/>'
        + ''
        + '<path d="M118 172C108 96 146 54 200 54s92 42 82 118l-12-10c-2-34-22-56-70-56s-68 22-70 56Z" fill="' + h + '"/>'
        + face(s, sh)
        + '<path d="M121 166C116 104 150 66 200 66s84 38 79 100c-7-34-20-52-34-60-26 9-64 9-90 0-14 8-27 26-34 60Z" fill="' + h + '"/><path d="M150 82c14-10 32-14 50-14" fill="none" stroke="#5A5463" stroke-width="5" stroke-linecap="round"/>'
        + '<path d="M176 70c-6-16-2-38 24-40 26 2 30 24 24 40Z" fill="' + h + '"/><path d="M170 72c0-15 8-25 30-25s30 10 30 25q-30 10-60 0Z" fill="#C98F3C"/><path d="M178 70c0-9 6-15 22-15s22 6 22 15" fill="none" stroke="#F0C878" stroke-width="4"/><path d="M146 59h108" stroke="#E9D7A8" stroke-width="7" stroke-linecap="round"/><circle cx="146" cy="59" r="6" fill="#2B8079"/>'
        + brows(h, 'M151 153q17-10 33-2', 'M216 151q16-8 33 2')
        + eyes() + cheeks('#E88C72') + nose(sh) + mouth(229)
        + '<path d="M198 218c-14-6-34-2-44 18 16-9 30-8 44-10ZM202 218c14-6 34-2 44 18-16-9-30-8-44-10Z" fill="' + h + '"/><path d="M186 254q14 7 28 0l-8 40q-6 9-12 0Z" fill="' + h + '"/>'
        + '<g class="a-prop"><path d="M318 262l-26 102M318 262l34 98" stroke="#8A5A1E" stroke-width="9" stroke-linecap="round"/><path d="M318 262l-26 102M318 262l34 98" stroke="#E0A94A" stroke-width="4" stroke-linecap="round"/><circle cx="318" cy="258" r="13" fill="#8A5A1E"/><circle cx="318" cy="258" r="6" fill="#F0C878"/><path d="M304 316q15 9 32 0" fill="none" stroke="#8A5A1E" stroke-width="6"/></g>'
        + fist(326, 340, s, sh, -10) + '<path d="M286 372c22-22 56-24 74-4l10 72H270Z" fill="#2B8079"/><path d="M286 372c22-22 56-24 74-4l2 14c-22-16-54-14-78 6Z" fill="#F4F1E4"/>';
    },
    /* 李白：黑色幞頭、白袍藍帶、拿毛筆，一邊眉毛挑起來 */
    li: function () {
      var s = '#F6D2AF', sh = '#E2AE86', h = '#26222C';
      return '<path d="M36 440c4-96 50-140 120-154h88c70 14 116 58 120 154Z" fill="#B9C6E6"/>'
        + '<path d="M54 440c6-86 48-126 108-142l38 60 38-60c60 16 102 56 108 142Z" fill="#F5F7FD"/>'
        + '<path d="M54 440c6-86 48-126 108-142l10 18c-56 24-80 66-84 124Z" fill="#fff"/><path d="M300 330c18 26 26 62 28 110M96 340c-10 30-14 62-14 100" stroke="#C9D4EE" stroke-width="6" fill="none" stroke-linecap="round"/>'
        + neck(s, sh)
        + '<path d="M150 288c10 40 34 66 86 104l-20 48h-34C160 400 132 350 126 304Z" fill="#4C64B4"/><path d="M250 288c-8 44-34 80-84 118l8 34h34c42-34 62-80 66-136Z" fill="#34498C"/>'
        + '<path d="M132 408q68 20 136 0v20q-68 18-136 0Z" fill="#E8B34B"/><path d="M190 414h24v26h-24Z" fill="#C98F2C"/>'
        + '<path d="M120 178c-16-70 18-116 80-116s96 46 80 116l-14 4c4-44-18-70-66-70s-70 26-66 70Z" fill="' + h + '"/>'
        + face(s, sh)
        + '<path d="M118 150c-2-58 34-92 82-92s84 34 82 92c-22-22-50-32-82-32s-60 10-82 32Z" fill="#1E1B26"/><path d="M142 74c0-34 26-54 58-54s58 20 58 54c-16 16-100 16-116 0Z" fill="#2E2A3A"/><path d="M118 150c22-22 50-32 82-32s60 10 82 32l-2 14c-22-20-48-28-80-28s-58 8-80 28Z" fill="#3B3650"/><path d="M160 48c10-10 24-14 38-14" stroke="#5B5575" stroke-width="6" stroke-linecap="round" fill="none"/><circle cx="200" cy="129" r="8" fill="#7FD0C4"/><circle cx="198" cy="127" r="3" fill="#E4FFFA"/>'
        + '<path class="a-ribbon" d="M280 146c30 6 34 34 26 70-6 26 2 40 12 50-26-2-36-22-32-50 4-26 4-46-10-56Z" fill="#2E2A3A"/>'
        + brows(h, 'M150 161q17-6 33 1', 'M217 152q18-13 34 1', 8)
        + eyes({ y: 184 }) + cheeks('#EE8B78') + nose(sh) + mouth(231)
        + '<path d="M197 220c-12-7-34-4-46 6 16-1 30 5 46 2ZM203 220c12-7 34-4 46 6-16-1-30 5-46 2Z" fill="' + h + '"/><path d="M192 256q8 4 16 0l-5 30q-3 6-6 0Z" fill="' + h + '"/>'
        + '<g class="a-prop"><path d="M296 372 356 226" stroke="#7A4A22" stroke-width="11" stroke-linecap="round"/><path d="M298 368 354 232" stroke="#C98B4A" stroke-width="4" stroke-linecap="round"/><path d="M349 240l16 7c10-18 8-32 14-52-16 10-28 24-30 45Z" fill="#F5EBD8"/><path d="M365 218c5-8 8-14 14-23 0 18-4 34-14 52l-5-2c4-10 6-18 5-27Z" fill="#26222C"/></g>'
        + fist(318, 336, s, sh, 18) + '<path d="M262 380c14-26 62-34 92-14l12 74H262Z" fill="#F5F7FD"/><path d="M270 372c22-22 60-24 84-6l3 16c-28-18-62-14-88 10Z" fill="#4C64B4"/>';
    },
    /* 達文西：長長的白鬍子、紅色軟帽、棕袍、拿炭筆 */
    vin: function () {
      var s = '#F4CBA8', sh = '#DDA27B', h = '#EFE7DC', hs = '#D3C4B2';
      return '<path d="M38 440c4-94 48-140 118-154h88c70 14 114 60 118 154Z" fill="#6B3319"/>'
        + '<path d="M58 440c6-84 46-128 104-142h76c58 14 98 58 104 142Z" fill="#8E4826"/><path d="M58 440c6-84 46-128 104-142l8 18c-52 24-74 66-78 124Z" fill="#A65B34"/>'
        + '<path d="M122 306c24 30 132 30 156 0l18 20c-36 46-156 46-192 0Z" fill="#D9A441"/><path d="M122 306c24 30 132 30 156 0l6 7c-32 36-136 36-168 0Z" fill="#F0C56B"/>'
        + '<path d="M106 178c-18 40-32 92-18 142 14 18 40 20 54 8l116 0c14 12 40 10 54-8 14-50 0-102-18-142-4-60-44-96-94-96s-90 36-94 96Z" fill="' + hs + '"/>'
        + '<path d="M112 176c-20 48-22 94-10 134 10 12 24 12 34 4-14-46-10-92 2-138ZM288 176c20 48 22 94 10 134-10 12-24 12-34 4 14-46 10-92-2-138Z" fill="' + h + '"/>'
        + face(s, sh)
        + '<path d="M130 212c2 74 22 142 70 158 48-16 68-84 70-158-10 14-30 12-46 6-14-6-34-6-48 0-16 6-36 8-46-6Z" fill="' + h + '"/>'
        + '<path d="M152 246c2 44 14 80 34 102M248 246c-2 44-14 80-34 102M176 262c2 36 10 66 22 88M224 262c-2 36-10 66-22 88M200 268v84" stroke="' + hs + '" stroke-width="5" stroke-linecap="round" fill="none"/>'
        + '<path d="M104 140c-22-38 20-94 96-96s126 42 104 90c-4 12-20 18-34 14-42-14-98-14-138 0-12 4-24 0-28-8Z" fill="#9E2F2B"/><path d="M122 122c-6-30 28-62 80-62 30 0 54 8 70 22-30-8-60-10-90-2-30 8-50 22-60 42Z" fill="#C4463D"/><path d="M118 146c44-24 120-24 164 0l2 14c-46-22-122-22-168 0Z" fill="#7A201F"/>'
        + brows('#E8DDCE', 'M148 162q18-13 37-3', 'M215 159q19-10 37 3', 11)
        + eyes({ y: 184 }) + cheeks('#E98A6E') + nose(sh) + mouth(238)
        + '<path d="M198 219c-20-8-42 0-54 26 20-8 38-6 54-14ZM202 219c20-8 42 0 54 26-20-8-38-6-54-14Z" fill="#FBF6EE"/>'
        + '<g class="a-prop"><path d="M300 378 348 262" stroke="#3A2A20" stroke-width="13" stroke-linecap="round"/><path d="M302 372 346 268" stroke="#7D5636" stroke-width="5" stroke-linecap="round"/><path d="M342 268l13 6 4-30Z" fill="#F0D9B8"/><path d="M353 254l5 2 1-12Z" fill="#2A2026"/></g>'
        + fist(322, 344, s, sh, 14) + '<path d="M266 392c12-28 58-38 92-18l12 66H266Z" fill="#8E4826"/><path d="M274 382c20-24 58-28 84-8l3 15c-30-18-62-14-88 10Z" fill="#F0C56B"/>';
    },
    /* 徐霞客：竹斗笠、曬黑的臉、背包和登山杖 */
    xu: function () {
      var s = '#E5B084', sh = '#C98A5E', h = '#2C2622';
      return '<path d="M66 300c-26 4-34 26-34 60v80h70V306Z" fill="#8A5A2C"/><path d="M334 300c26 4 34 26 34 60v80h-70V306Z" fill="#6F4520"/><path d="M52 296q14-24 44-18l10 34-64 6Z" fill="#C99A5C"/><path d="M348 296q-14-24-44-18l-10 34 64 6Z" fill="#B0803F"/>'
        + '<path d="M52 440c4-92 44-140 108-152h80c64 12 104 60 108 152Z" fill="#2C5528"/><path d="M70 440c6-82 40-124 94-140l36 66 36-66c54 16 88 58 94 140Z" fill="#4C8A43"/><path d="M70 440c6-82 40-124 94-140l10 20c-46 24-66 62-70 120Z" fill="#62A257"/>'
        + neck(s, sh)
        + '<path d="M156 284l50 78-16 30-52-94Z" fill="#F0E3C4"/><path d="M244 284l-94 156h40l72-142Z" fill="#FBF1D8"/>'
        + '<path d="M112 306c12 40 14 86 12 134h26c4-52-2-100-16-142ZM288 306c-12 40-14 86-12 134h-26c-4-52 2-100 16-142Z" fill="#8A5A2C"/><path d="M118 348h30v14h-30ZM252 348h30v14h-30Z" fill="#E8B34B"/>'
        + '<path d="M124 196c-8-50 10-90 76-90s84 40 76 90l-12-14c-10-20-40-34-64-34s-54 14-64 34Z" fill="' + h + '"/>'
        + face(s, sh)
        + '<path d="M130 146c14-26 40-36 70-36s56 10 70 36c-20-8-44-12-70-12s-50 4-70 12Z" fill="' + h + '"/>'
        + '<path d="M126 206c6 40 34 72 74 72s68-32 74-72c-14 22-30 24-44 22-18-8-42-8-60 0-14 2-30 0-44-22Z" fill="' + h + '"/><path d="M176 226q24-14 48 0 4 24-24 26-28-2-24-26Z" fill="' + s + '"/>'
        + '<path d="M44 146C84 92 146 34 200 28c54 6 116 64 156 118-40 18-98 22-156 22S84 164 44 146Z" fill="#C99A4C"/><path d="M44 146C84 92 146 34 200 28c10 34 2 90-20 139-52-1-100-6-136-21Z" fill="#E3BC72"/><path d="M200 28 118 158M200 28 160 165M200 28v140M200 28l40 137M200 28l82 130M200 28 74 154M200 28l126 126" stroke="#A67A34" stroke-width="3" opacity=".75"/><path d="M96 112c60 26 148 26 208 0M136 74c40 16 88 16 128 0" stroke="#A67A34" stroke-width="3.500" fill="none" opacity=".75"/><path d="M44 146c40 18 98 22 156 22s116-4 156-22" stroke="#8A6126" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="200" cy="30" r="8" fill="#8A6126"/>'
        + '<path d="M130 166c-8 40 0 84 30 116M270 166c8 40 0 84-30 116" stroke="#B3402F" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M160 282q40 22 80 0" stroke="#B3402F" stroke-width="5" fill="none"/>'
        + eyes({ y: 190 }) + cheeks('#DE7650') + nose(sh) + mouth(234)
        + '<path d="M198 222c-10-5-26-3-36 6 14 1 24 3 36 0ZM202 222c10-5 26-3 36 6-14 1-24 3-36 0Z" fill="' + h + '"/>'
        + '<g class="a-prop"><path d="M344 440 330 214" stroke="#5E3B1C" stroke-width="14" stroke-linecap="round"/><path d="M341 436 328 218" stroke="#A8733C" stroke-width="5" stroke-linecap="round"/><path d="M330 214c-2-16 14-24 22-12" stroke="#5E3B1C" stroke-width="12" fill="none" stroke-linecap="round"/></g>'
        + fist(334, 346, s, sh, -4) + '<path d="M290 388c14-22 54-26 78-8l6 60h-84Z" fill="#4C8A43"/><path d="M296 380c18-20 50-20 70-4l2 15c-22-14-50-12-74 6Z" fill="#F0E3C4"/>';
    },
    /* 莎士比亞：高額頭、及肩捲髮、大白領、拿羽毛筆 */
    sha: function () {
      var s = '#F7D5BA', sh = '#E3AE90', h = '#6B4128', hl = '#8C5A3A';
      return '<path d="M40 440c4-90 46-136 116-150h88c70 14 112 60 116 150Z" fill="#5E1631"/><path d="M60 440c6-80 44-122 102-138h76c58 16 96 58 102 138Z" fill="#8E2B4C"/><path d="M60 440c6-80 44-122 102-138l8 16c-50 24-72 64-76 122Z" fill="#AC4064"/>'
        + '<path d="M200 330v110" stroke="#5E1631" stroke-width="5"/><circle cx="200" cy="378" r="7" fill="#EBC069"/><circle cx="200" cy="410" r="7" fill="#EBC069"/><path d="M128 344l-22 96M272 344l22 96" stroke="#D98BA3" stroke-width="5" stroke-linecap="round" opacity=".7"/>'
        + '<path d="M112 160c-22 30-28 74-14 116 14 26 44 34 102 34s88-8 102-34c14-42 8-86-14-116Z" fill="' + h + '"/>'
        + neck(s, sh)
        + face(s, sh)
        + '<path d="M122 206C98 180 100 116 138 88c-8 26-4 44-8 62-2 20-10 34-8 56ZM278 206c24-26 22-90-16-118 8 26 4 44 8 62 2 20 10 34 8 56Z" fill="' + h + '"/><path d="M118 176c-18 26-24 62-14 94 8 10 22 12 32 6-12-30-14-64-18-100ZM282 176c18 26 24 62 14 94-8 10-22 12-32 6 12-30 14-64 18-100Z" fill="' + hl + '"/><path d="M138 92c14-20 36-28 62-28s48 8 62 28c-18-10-38-14-62-14s-44 4-62 14Z" fill="' + h + '"/>'
        + '<path d="M150 112c14-12 34-18 56-16" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".45" fill="none"/>'
        + brows(h, 'M150 158q17-13 34-3', 'M216 155q17-10 34 3', 6.500)
        + eyes() + cheeks('#F08E86') + nose(sh) + mouth(230)
        + '<path d="M197 219c-10-6-24-4-32 5 11-1 21 3 32 1ZM203 219c10-6 24-4 32 5-11-1-21 3-32 1Z" fill="' + h + '"/><path d="M188 253q12 6 24 0l-7 17q-5 6-10 0Z" fill="' + h + '"/><circle cx="118" cy="207" r="5.500" fill="none" stroke="#EBC069" stroke-width="3.500"/>'
        + ruff()
        + '<g class="a-prop"><path d="M300 392C316 340 336 300 372 236" stroke="#C9B8A6" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M316 340c-12-40 6-92 60-122 8 52-6 100-46 130l6-22-14 10Z" fill="#FFFDF8"/><path d="M318 338c14-40 32-76 58-120 8 52-6 100-46 130l6-22-14 10Z" fill="#E9DDD0"/></g>'
        + fist(316, 364, s, sh, 10) + '<path d="M262 408c12-24 54-34 88-16l12 48H262Z" fill="#8E2B4C"/><path d="M270 398c18-22 54-26 80-8l3 14c-28-16-58-12-82 8Z" fill="#fff"/>';
    }
  };
  function ruff() {
    var o = '', i, n = 13;
    for (i = 0; i < n; i++) { var a = Math.PI * (0.04 + 0.92 * i / (n - 1)), x = 200 + Math.cos(a) * 96, y = 264 + Math.sin(a) * 46; o += '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="17" ry="25" transform="rotate(' + (90 - a * 180 / Math.PI).toFixed(0) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')" fill="' + (i % 2 ? '#fff' : '#ECE7F0') + '"/>'; }
    return o + '<path d="M118 262c18 44 146 44 164 0 2 30-32 52-82 52s-84-22-82-52Z" fill="#FBF9FD"/><path d="M130 280c26 28 114 28 140 0" fill="none" stroke="#D8D0E0" stroke-width="4"/>';
  }

  /* ---------- 紙雕布景（800×700，超出的部分會被裁掉） ---------- */
  function poly(n, r, cx, cy, rot) { var p = []; for (var i = 0; i < n; i++) { var a = Math.PI * 2 * i / n + (rot || 0); p.push((cx + Math.cos(a) * r).toFixed(1) + ',' + (cy + Math.sin(a) * r).toFixed(1)); } return p.join(' '); }
  function hill(d, f) { return '<path d="' + d + '" fill="#000" opacity=".14" transform="translate(0 -9)"/><path d="' + d + '" fill="' + f + '"/>'; }
  var SC = {
    /* 圓裡切六邊形、十二邊形、二十四邊形：割圓術 */
    liu: function () {
      return '<rect width="800" height="700" fill="#8CC3B8"/><circle cx="400" cy="300" r="292" fill="#000" opacity=".1" transform="translate(0 9)"/><circle cx="400" cy="300" r="288" fill="#E9F5F1"/><polygon points="' + poly(24, 288, 400, 300) + '" fill="#CBE6DF"/><polygon points="' + poly(12, 288, 400, 300) + '" fill="#A9D3C9"/><polygon points="' + poly(6, 288, 400, 300) + '" fill="#6FB0A4"/><g stroke="#E9F5F1" stroke-width="3" opacity=".8"><path d="M112 300h576M256 51l288 498M544 51 256 549"/></g>'
        + '<g opacity=".9"><path d="M40 120h84M40 144h84M40 168h84M150 96v50M172 96v50" stroke="#1F6B66" stroke-width="8" stroke-linecap="round" opacity=".35"/><path d="M676 96h84M676 120h84M704 146v50M728 146v50" stroke="#1F6B66" stroke-width="8" stroke-linecap="round" opacity=".35"/></g>'
        + hill('M0 560c140-44 260-10 400-30s280-50 400 4v166H0Z', '#2B8079') + hill('M0 622c180-36 300 6 420-6s260-30 380 6v78H0Z', '#1F6B66');
    },
    /* 大月亮、山和小船 */
    li: function () {
      return '<rect width="800" height="700" fill="#2C3F80"/><circle cx="520" cy="230" r="230" fill="#3D5299"/><circle cx="520" cy="230" r="182" fill="#5A70B8"/><circle cx="520" cy="230" r="132" fill="#000" opacity=".12" transform="translate(0 8)"/><circle cx="520" cy="230" r="132" fill="#FFF3CC"/><path d="M430 200c30-40 90-60 140-34-50-6-96 10-140 34Z" fill="#FBE3A2"/>'
        + '<g fill="#fff"><circle cx="90" cy="90" r="4"/><circle cx="210" cy="50" r="3"/><circle cx="150" cy="190" r="3"/><circle cx="290" cy="130" r="4"/><circle cx="720" cy="70" r="4"/><circle cx="50" cy="260" r="3"/><circle cx="752" cy="250" r="3"/></g>'
        + '<g fill="#E1E7F7" opacity=".9"><path d="M40 330c8-26 44-30 58-10 16-22 56-14 56 12 26-4 36 24 14 32H50c-26 0-32-28-10-34Z"/><path d="M640 392c8-22 38-26 50-8 14-18 48-12 48 10 22-3 30 20 12 27H648c-22 0-27-24-8-29Z"/></g>'
        + hill('M0 520 120 390l70 80 110-150 130 170 90-90 110 110 80-70 90 90v170H0Z', '#46599F') + hill('M0 590l150-100 120 90 140-60 150 80 120-70 120 80v90H0Z', '#34498C') + hill('M0 640c130-26 270 10 400-4s270-20 400 4v60H0Z', '#1F2D66');
    },
    /* 齒輪、飛行機器、設計圖格線 */
    vin: function () {
      function gear(cx, cy, r, n, f) { var o = '<g transform="translate(' + cx + ' ' + cy + ')">'; for (var i = 0; i < n; i++) o += '<rect x="-' + (r * .13).toFixed(1) + '" y="-' + (r * 1.2).toFixed(1) + '" width="' + (r * .26).toFixed(1) + '" height="' + (r * .4).toFixed(1) + '" rx="5" transform="rotate(' + (360 / n * i) + ')" fill="' + f + '"/>'; return o + '<circle r="' + r + '" fill="' + f + '"/><circle r="' + (r * .62) + '" fill="#F3D2BF"/><circle r="' + (r * .2) + '" fill="' + f + '"/><path d="M0-' + (r * .62) + 'V' + (r * .62) + 'M-' + (r * .62) + ' 0H' + (r * .62) + '" stroke="' + f + '" stroke-width="' + (r * .13) + '"/></g>'; }
      var g = ''; for (var i = 1; i < 16; i++) g += '<path d="M' + i * 50 + ' 0V700"/>'; for (i = 1; i < 14; i++) g += '<path d="M0 ' + i * 50 + 'H800"/>';
      return '<rect width="800" height="700" fill="#F3D2BF"/><g stroke="#E3B59B" stroke-width="2">' + g + '</g>'
        + gear(108, 188, 86, 12, '#CF7F58') + gear(238, 82, 50, 9, '#DD9B78') + gear(716, 398, 78, 12, '#CF7F58')
        + '<g transform="translate(560 150) rotate(-10)"><path d="M0 40C-70-40-170-40-220 10c50-10 90 0 120 24-30-6-60-2-80 12 60-4 110 10 180 14Z" fill="#fff"/><path d="M0 40C70-40 170-40 220 10c-50-10-90 0-120 24 30-6 60-2 80 12-60-4-110 10-180 14Z" fill="#FBEDE3"/><path d="M0 44C-60-14-140-30-216 10M0 44C60-14 140-30 216 10M-100 34-60-14M100 34l-40-48" stroke="#A6502B" stroke-width="5" fill="none"/><path d="M-12 24h24l8 66q-20 14-40 0Z" fill="#A6502B"/></g>'
        + hill('M0 570h800v130H0Z', '#A6502B') + hill('M0 628h800v72H0Z', '#7E3A1D');
    },
    /* 一層一層的山、小路、瀑布 */
    xu: function () {
      return '<rect width="800" height="700" fill="#CFE6E6"/><circle cx="650" cy="130" r="62" fill="#FBD98A"/>'
        + hill('M0 400 130 220l80 90L330 130l130 200 90-110 120 140 130-90v430H0Z', '#A9CFB9') + hill('M0 470l110-120 110 100 130-170 120 180 130-110 100 120 100-60v290H0Z', '#83B77D')
        + '<path d="M344 296c10 60-14 110 6 190s-6 120 0 160h34c-8-50 16-90 0-160s14-130-16-190Z" fill="#F2FBFB"/>'
        + '<g fill="#fff" opacity=".9"><path d="M60 220c8-24 42-28 54-10 16-20 52-12 52 12 24-4 34 22 14 30H70c-26 0-32-26-10-32Z"/><path d="M470 100c6-20 34-24 46-8 12-16 44-10 44 10 20-3 28 18 11 25H478c-22 0-26-22-8-27Z"/></g>'
        + hill('M0 560c110-50 230-20 340-40s300-60 460 10v170H0Z', '#5E9A54') + '<path d="M560 700c-40-60 60-80 20-130-20-26-60-24-70-52" stroke="#F0E3C4" stroke-width="22" fill="none" stroke-linecap="round"/>' + hill('M0 632c150-34 280 4 420-6s260-20 380 8v66H0Z', '#3F7339');
    },
    /* 劇場布幕、燈光 */
    sha: function () {
      var o = '<rect width="800" height="700" fill="#F2C9A0"/><path d="M400-40 90 640h620Z" fill="#FFF0CF" opacity=".75"/><circle cx="400" cy="300" r="180" fill="#FFF7E3" opacity=".8"/>'
        + '<g opacity=".6" fill="#DFA673"><path d="M230 560V380l40-40 40 40v180ZM490 560V380l40-40 40 40v180ZM310 560V430h180v130Z"/><path d="M370 560v-70a30 30 0 0 1 60 0v70Z" fill="#F2C9A0"/></g>';
      [[0, 1], [800, -1]].forEach(function (k) { o += '<g transform="translate(' + k[0] + ' 0) scale(' + k[1] + ' 1)"><path d="M0 0h250c0 150-50 250-120 330 60 70 60 220 50 370H0Z" fill="#000" opacity=".14" transform="translate(10 0)"/><path d="M0 0h250c0 150-50 250-120 330 60 70 60 220 50 370H0Z" fill="#A5325A"/><path d="M60 0c0 160-10 260-30 330 24 70 30 220 24 370h34c6-160 0-300-30-370C96 250 116 140 112 0ZM168 0c0 130-26 230-78 326 44 80 50 220 44 374h26c10-160 0-300-46-370C172 250 208 140 210 0Z" fill="#8E2B4C"/><path d="M40 322h110v22H40Z" fill="#EBC069"/></g>'; });
      o += '<path d="M0 0h800v64c-40 40-94 40-133 0-40 40-94 40-134 0-40 40-93 40-133 0-40 40-94 40-133 0-40 40-94 40-134 0-40 40-93 40-133 0Z" fill="#6E1B38"/><path d="M0 62c40 40 93 40 133 0 40 40 94 40 134 0 39 40 93 40 133 0 40 40 93 40 133 0 40 40 94 40 134 0 39 40 93 40 133 0" fill="none" stroke="#EBC069" stroke-width="7"/>';
      return o + hill('M0 590h800v110H0Z', '#8A4A2B') + '<path d="M0 640h800M120 590 60 700M280 590l-30 110M440 590v110M600 590l30 110M720 590l60 110" stroke="#6B3519" stroke-width="4"/>';
    }
  };
  function svg(vb, inner, cls, label, par) { return '<svg class="' + cls + '" viewBox="' + vb + '" preserveAspectRatio="' + (par || 'xMidYMax meet') + '"' + (label ? ' role="img" aria-label="' + label + '"' : ' aria-hidden="true"') + '>' + inner + '</svg>'; }
  window.TA = {
    T: T, ORDER: ORDER,
    bust: function (id) { return svg('0 0 400 440', ART[id](), 'bust b-' + id, T[id].full + '的畫像'); },
    head: function (id) { return svg(id === 'xu' ? '30 14 340 290' : '80 14 240 270', ART[id](), 'hd', '', 'xMidYMid slice'); },
    scene: function (id) { return svg('0 0 800 700', SC[id](), 'scene', '', 'xMidYMax slice'); }
  };
})();
