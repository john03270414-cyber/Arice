# Arice 開發須知

中正補習班五年級學習平台（GitHub Pages：學習島 `island/`、勇者衝鋒 `brave/`、首頁 `index.html`、家長專區 `parent.html`、學生帳號管理 `accounts.html`），登入和資料走 Firebase（`lib/shim.js`）。

## 新版本一律做「老師先試」

老師要能在自己的帳號直接試新版本，不用等學生帳號。所以：

1. **新功能都要有開關**：寫成「上線時間到了 `||` `window.ARPV`」才出現。
   - `window.ARPV` 由 `lib/preview.js` 設定。老師在首頁老師工具列按「🧪 試玩新版本」後，這台裝置的 `ARPV` 就是 `true`，每一頁上方會出現「新版本預覽中」的標籤和「關掉」按鈕。
   - 學生或家長帳號在同一台裝置登入時，`lib/shim.js` 會自動把預覽關掉，學生不會看到還沒上線的東西。
   - 有上線時間的功能，用台灣時間（UTC+8）判斷，參考 `island/index.html` 的 `SCHED`、`lib/avatar.js` 的 `xmas()`。
2. **新頁面**也要在 `lib/shim.js` 前面載入 `lib/preview.js`（同步，不要 `defer`）。
3. 有開關的新功能可以**提早合併到 main**：學生看不到，老師可以先用「試玩新版本」從頭到尾檢查一遍，上線時間一到就自動出現。
4. 改了共用的 `lib/*.js` 或遊戲裡的 `.js`，要把各頁 `<script src="...?v=">` 的版本號一起改掉，平板才會載到新檔。

## 其他

- 介面文字一律繁體中文，給五年級小朋友看得懂的用詞。
- 頭像代碼（`lib/avatar.js` 的 `x:` 代碼）存在學生資料裡：新增選項只能接在原清單**最後面**，不能新增分類或改順序，否則舊代碼會讀錯。隨機和預設頭像不要抽到季節限定選項（`items` 第三格標 `1`），預設頭像才不會變。

- 數學加強題放在 `island/bank_math2.js`（每題有 `x2:1`，單元「已學會」只看原本的題目）。改題目後要跑 `node --test test/math2.test.mjs`，它會把每題答案重算一次；檔案的 `?v=` 要在 `island/index.html` 和 `parent.html` 一起改。
- 單元遊戲 `island/mgame.html` 由學習島用 iframe 打開，成績用 postMessage 傳回來存在 `stu/{學生}.mg`，老師後台「🎮 單元遊戲」看。改遊戲時不要拿掉 `tell(...)`，並把 `island/index.html` 的 `MGV` 版本號一起改。
- 決鬥場 `island/duel.js`：玩法說明是第一次進去才出現的圖卡（`GUIDE`，看過記在 `stu/{學生}.gd`），改規則時圖卡要一起改；「跟電腦比」的強度在最上面的 `BOT`（答對率、作答秒數），固定強度、不看比分，不要加放水。改檔後 `island/index.html` 的 `duel.js?v=` 要換。

- 寒假遊戲：學習島寒假可能會關，所以每課遊戲都是**自己的網頁**，不用學習島、不用先登入、也沒有「老師先試」的開關（老師指定的）。需要的檔案都放在自己的資料夾（`boat/lib/` 是 Firebase 和 QR code 的副本）。
  - `boat/`＝國語 1 草船借箭（皮影戲：自己玩、雙人對戰、全班比賽）。老師在頁面裡用 Arice 老師密碼登入就能開全班比賽。
  - 講義上的 QR code 是 `camp/?t=zh1` … `zh5`，網址不能變；`camp/index.html` 的 `CAMP_NEW` 會轉到那一課的網頁。
  - `boat/index.html` 是打包好的檔案，不要直接改。2026-12 起第 1 課也改成卡通動畫版，原始碼在 `games/boat/`（`python3 games/build.py boat`）；`boat/src/` 是舊的皮影戲版，只留存。
  - 全班比賽：房間 `camp_rooms/zh1` 只有老師寫；學生只聽房間、不互相讀資料，由老師的畫面統計名次再寫回房間（省 Firestore 免費額度）。學生寫的欄位要符合 `firestore.rules` 的 `campPlayer`。
  - 自己玩的成績每台裝置一天一筆：`camp_players/zh1_{裝置代號}s`，`sess` 是日期（例如 20270121）。
  - 第 1～5 課（卡通動畫風）共用 `games/kit/`（選單、題目卡、雙人對戰、全班比賽、結算），每課的畫面和玩法在 `games/<課>/`（`meta.json`、`conf.js`、`q.json` 題目（第一個選項是答案，最多 28 題）、`art.js`/`play.js`/`view.js`）。打包：`python3 games/build.py sun`（需要 `hb-subset`、`woff2_compress`、全字庫正楷體 TW-Kai；Ubuntu 套件 `libharfbuzz-bin woff2 fonts-cns11643-kai`），產出 `sun/index.html` 等，不要直接改產出的檔案。
  - 課與網址：zh1 草船借箭 `boat/`（存檔前綴沿用 `cc-`，舊的最佳紀錄還在）；zh2 夸父追日 `sun/`；zh3 馬偕在淡水 `mackay/`；zh4 八田與一 `canal/`；zh5 班上的選舉 `vote/`。做好一課才把它加進 `camp/index.html` 的 `CAMP_NEW`。
  - 測試在 `games/test/`（Playwright＋Chromium；假的 Firestore `fakefb.js`＋`mock.cjs` 照 firestore.rules 檢查）：`shot.cjs` 截圖、`sim.cjs` 弱中強電腦玩家、`duel.cjs` 雙人、`race.cjs sun 8` 全班比賽、`wk.cjs` 用 WebKit（Safari 核心）跑一遍。

## AI 協作分工

- Codex 負責檢查、規劃和圖片生成。
- Claude 負責製作精緻的最終成品。
- Ponytail 負責縮小範圍、簡化方案。
