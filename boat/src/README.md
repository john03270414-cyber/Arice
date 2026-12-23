# 草船借箭（舊的皮影戲版）原始碼

> 2026-12 起 `../index.html` 改成卡通動畫版，由 `games/boat/` 用 `python3 games/build.py boat` 打包；這個資料夾只是舊版留存，改這裡不會影響網頁。

`../index.html` 是由這裡打包出來的單一檔案，不要直接改。

- `game.js` 遊戲（畫面、三種玩法、題目），`race.js` 全班比賽的學生畫面和老師大螢幕，`net.js` Firebase，`props.js` 草船、江水、霧、鼓等道具，`puppet.js` 人物，`scenery.js` 場景，`gl.js` 燈光，`audio.js` 聲音（全部合成，沒有音檔），`q1.json` 題目（每題第一個選項是答案），`shell.html` 版面和樣式。
- 打包：把這些檔案放成 `src/*.js`、`src/q1.json`，其他（`shell.html`、`build.py`、`font.py`、`names.txt`）放在 `src/` 的上一層，`npm i esbuild@0.24`、`pip install fonttools brotli`，設定 `TWKAI`（npm 套件 `@ivanagyro/tw-kai` 解開的資料夾）和 `LXGW`（LXGWWenKaiTC-Medium.ttf）兩個環境變數，建 `dist/` 和 `font/` 後跑 `python3 build.py`。結果 `dist/site.html` 就是 `../index.html`，`dist/names.woff2` 是學生名字用的字。
- 沒有 WebGL2 的舊平板會自動改用 `gl.js` 的 `makeFlat`（網址加 `?flat=1` 可以看）。
- 測試（需要 Playwright）：`test/sim.cjs` 不同程度的電腦玩家玩整場，`test/live.cjs` 真的觸控操作，`test/duel.cjs` 雙人對戰，`test/race.cjs 12` 一個老師加 12 個學生的全班比賽，`test/entry.cjs` 各種打開方式和老師登入（`mock.cjs` 代替 Firestore，會照 `firestore.rules` 檢查欄位）。
- 字型：全字庫正楷體 TW-Kai（數位發展部）、LXGW WenKai TC，皆為 SIL OFL 1.1。
