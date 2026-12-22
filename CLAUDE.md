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

## AI 協作分工

- Codex 負責檢查、規劃和圖片生成。
- Claude 負責製作精緻的最終成品。
- Ponytail 負責縮小範圍、簡化方案。
