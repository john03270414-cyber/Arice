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
- 單元遊戲 `island/mgame.html` 由學習島用 iframe 打開，成績用 postMessage 傳回來存在 `stu/{學生}.mg`，老師後台「🎮 單元遊戲」看。改遊戲時不要拿掉 `tell(...)`，並把 `island/index.html` 的 `MGV` 版本號一起改。12/26 10:00 前學生玩的是舊版 `mgame-old.html`（上線後可以刪掉）。圖在 `island/assets/games/`（`cov-*` 封面、`s/*` 小物件，大小和腳底位置寫在 `mgame.html` 的 `SP`）；底圖用 `layer()` 畫一次就留著，只換上面會動的部分，平板才不會閃。網址加 `&t=1` 會多出 `window.MGT` 可以直接跳關檢查，`?selftest=1` 跑自我檢查。
- 決鬥場 `island/duel.js`：玩法說明是第一次進去才出現的圖卡（`GUIDE`，看過記在 `stu/{學生}.gd`），改規則時圖卡要一起改；「跟電腦比」的強度在最上面的 `BOT`（答對率、作答秒數），固定強度、不看比分，不要加放水。改檔後 `island/index.html` 的 `duel.js?v=` 要換。
- 決鬥場新畫面 `island/duel3.js`＋`duel3.css`（12/26 10:00 開放）：只管畫面，規則、連線、存成績都還在 `duel.js`，兩邊按鈕的 `data-act` 一樣。整個畫面就是棋盤，三種排法的位置寫在 `GRID`（橫的平板 9×5、直的 5×9、手機 7×7）。小圖在 `island/assets/duel/sprite.webp`（6×6 格，順序看 `IX`），文字裡的表情符號由 `ico()` 自動換成小圖。自己的 class 都用 `q` 結尾或 `q-` 開頭，才不會跟別的頁面打架。改檔後 `island/index.html` 的 `duel3.js?v=`、`duel3.css?v=` 要換。

- 動畫館 `island/geo.html`：地理 24 支＋數學 11 支（`ep-math1/2.js`）＋自然 18 支（`ep-sci1/2.js`），都放在 `island/geo/ep-*.js`（`G.add('代號',{...})`），畫圖工具在 `art.js`、教具（蛋糕、杯子、算式卡……）在 `kit.js`、立體地圖在 `tw3d.js`、播放器在 `core.js`（三科片單在 `G.SB`）。學習島用 iframe 打開，看完和「考考你」的結果用 postMessage 傳回來，存在 `stu/{學生}.geo`，老師後台「🎬 教學動畫」看。改檔後，`geo.html` 裡的 `?v=` 和 `island/ui3.js` 的 `GEOV` 一起換。
  - 數學、自然教學 12/26 10:00 對學生開放（`ui3.js` 的 `EDU_FROM`／`eduOn()`，或 `ARPV`）；地理早就開了，不受影響。
  - 教學以**易懂**為主：一步只講一件事、先問「猜猜看」（步驟的 `ask:{o,a}`）再看圖、講最常錯的地方、最後「動手試」和 3 題「考考你」。分數寫成 `1/2`、`3又1/4`，畫面會自動變成直的，旁白另外用 `v` 或自動唸法。
  - 哪一題對到哪一支：數學在 `EPM`（關鍵字）＋`EPMU`（各版本單元）、自然在 `EPU`，個別指定用 `EPQ`。還沒做的：數學第 1～5 單元、南一自然 SN12、SN13、SN21～SN23、SN43。
- 學習島新版內頁 `island/ui3.js`＋`ui3.css`（12/26 10:00 開放，`islFullOn()` 判斷）：科目航線圖、單元四站、重點卡、練習、結果、學習檔案、小遊戲封面。只管畫面，出題和存成績還是 `island/index.html`。題目對到哪支動畫寫在 `EPU`（關鍵字）和 `EPQ`（直接指定）。圖在 `island/assets/ui/`。改檔後 `island/index.html` 的 `ui3.js?v=`、`ui3.css?v=` 要換。

- 省電 2D 的新畫面 `island/sea.js`＋`sea.css`（航海圖，12/26 10:00 開放，`seaOn()` 判斷；之前是 `walkDraw` 的舊畫面）：五科和四個小地方都是紙雕小島，點了小船開過去就打開。海和天空只畫一次、15 秒沒碰就停下來（省電），不要改成每一格重畫。位置寫在 `plan()`（橫的、直的、很矮的三種）。圖在 `island/assets/ui/sea-*.webp`，`-n` 是晚上（17:30 以後）用的。class 都是 `sz` 開頭。改檔後 `island/index.html` 的 `sea.js?v=`、`sea.css?v=` 要換。

- 寒假遊戲：學習島寒假可能會關，所以每課遊戲都是**自己的網頁**，不用學習島、不用先登入、也沒有「老師先試」的開關（老師指定的）。需要的檔案都放在自己的資料夾（`boat/lib/` 是 Firebase 和 QR code 的副本）。
  - `boat/`＝國語 1 草船借箭（皮影戲：自己玩、雙人對戰、全班比賽）。老師在頁面裡用 Arice 老師密碼登入就能開全班比賽。
  - 講義上的 QR code 是 `camp/?t=zh1` … `zh5`，網址不能變；`camp/index.html` 的 `CAMP_NEW` 會轉到那一課的網頁。
  - `boat/index.html` 是打包好的檔案，不要直接改。改 `boat/src/`，照 `boat/src/README.md` 重新打包。
  - 全班比賽：房間 `camp_rooms/zh1` 只有老師寫；學生只聽房間、不互相讀資料，由老師的畫面統計名次再寫回房間（省 Firestore 免費額度）。學生寫的欄位要符合 `firestore.rules` 的 `campPlayer`。
  - 自己玩的成績每台裝置一天一筆：`camp_players/zh1_{裝置代號}s`，`sess` 是日期（例如 20270121）。

- 維修告示（`island/index.html` 的 `#xmaint`，時間看 `SCHED.updFrom`～`updTo`）：學生和老師都會看到，老師的告示多「試玩新版本」「老師後台」。圖在 `island/assets/ui/mt-*.webp`（`mt-map` 新地圖、`mt-site` 工地、`mt-man` 工人兩格）。12/26 10:00 起老師帳號打開學習島也直接進新地圖（不記成績），名單頁按「回名單」才看得到。

## 數學直播教室 `live/`

- 自己的網頁，用共用的 `lib/shim.js` 登入（`data-app="live"`）。**開關是資料庫 `live_cfg/main.open`**：老師在直播教室「設定」打開「開放給學生」，學生才進得來、首頁才出現卡片（代替「老師先試」的時間開關）。
- 檔案：`base` 小工具和 Firestore、`board` 白板引擎、`widgets` 15 種圖形教具、`audio` 聲音、`rtc` 視訊連線、`files` 講義（含自動切題）、`rec` 存檔／錄製／備援／回放、`room` 教室、`ui` 大廳和設定、`main` 進入點。改檔後 `live/index.html` 的 `?v=` 要全部一起換。
- **連線**：老師那台是中心，每個學生各連一條 WebRTC；`live_in`（學生寫）和 `live_ans`（老師寫）只用來交換一次連線資料。白板、聊天、舉手全部走資料通道，不寫資料庫（省免費額度）。連兩次都失敗的學生自動改「備援模式」：老師端每 1.5 秒把白板和聲音包成一份寫進 `live_rly`。
- **白板**所有動作都是 op（清單在 `board.js` 最上面），老師、學生、手寫板、回放共用。加新動作時，`Doc.apply` 要改，學生能不能用在 `room.js` 的 `fromPeer` 管。
- **身分**：學生寫的資料一定有 `_uid`，讀「老師寫的」資料一律用 `LV.T()` 擋掉有 `_uid` 的；老師端用 `members/{_uid}` 確認學生代號。沒有另外改 `firestore.rules`，用的是通用規則。
- **回放**：`live_rec/{課}_e*`（白板動作）、`_a*`（老師聲音，16 kHz ADPCM，安靜不佔空間）、`_s*`（實物鏡頭截圖）。只錄老師，不錄學生的影像和聲音。
- **講義切題**（`files.js` 的 `findCards`）：認左邊框的長直線當題目卡，再用文字層找「看到這句／解題步驟／答／易錯」。攻略本版型不要改掉外框和這四個標題，否則切不出來。講義預設學生不能下載。
- **鏡頭**：`rtc.js` 的 `LV.Watch` 每 1.2 秒檢查一次，斷線、被系統暫停、畫面定住就自動重開，兩分鐘內救 3 次不行就關掉並說明（不要改成一直重試，會閃）。鏡頭和麥克風要一次開（`getUserMedia` 只叫一次）。老師平常 640×480、「大臉」才 720p（`LV.camOf`）。`LV.Audio.unlock` 只呼叫 `play()`，不要接安靜的聲音，會卡。有人說卡住或鏡頭壞掉時，請他在「設定」或教室「⋯」按「複製檢查資訊」貼過來。
- **測試版** `live-test/`：`live/` 的新版副本（鏡頭限時、選鏡頭、平板寫字），只有老師進得去，和正式版共用資料庫。老師測完同意上線後，把改動搬回 `live/`（不含測試版標題和老師限定），再刪掉這個資料夾。
- **換版**：`main.js` 開頁時會讀線上的 `index.html`，看到比較新的 `main.js?v=` 就自動重開一次（瀏覽器會把網頁檔留 10 分鐘），所以 `?v=` 一定要全部一起加 1。
- **直的畫面**（`.room.tall`，手機和直放的平板）：教具設定放在白板下面，不要蓋住白板；顏色列固定高度，換工具白板才不會跳。
- 教具的數學改完要跑 `node --test test/live.test.mjs`。
- `live/vendor` 是 pdf.js 3.11（舊版 iPad 也能跑）；圖示是 Lucide。

## AI 老師 `tutor/`

- 自己的網頁（學習島關掉也能用），共用 `lib/shim.js` 登入（`data-app="tutor"`）。五位老師：劉徽、李白、達文西、徐霞客、莎士比亞。
- **開關**：資料庫 `tut_cfg/main` 的 `{api, open}`，在 AI 老師的「老師後台→設定」改。沒有 `api` 就是示範模式（回答寫在 `js/demo.js`，只有老師進得去）。首頁卡片和學習島答錯時的「問 AI 老師」（`island/ui3.js` 的 `TUT`）也看這個開關。
- **伺服器** `tutor/worker/`：Cloudflare Worker＋一個 Durable Object（`Hub`）。金鑰只放在 Cloudflare 的 Secret `ANTHROPIC_API_KEY`，絕對不能寫進程式。每人每天題數、追問次數、每月花費上限、對話紀錄都在伺服器管，網頁繞不過。送給 Claude 的內容不含學生名字和代號。
- 說話規則和圖的格式在 `worker/src/prompt.js`；圖由 `js/fig.js` 畫，**加新的圖兩邊都要改**，還要在 `test/tutor.test.mjs` 的 `OK` 加一個例子。直式、短除法的答案由網頁自己算；`TF.check` 會把回答裡的算式重算，算錯就跳出提醒。
- 檢查：`node --test test/tutor.test.mjs`；伺服器在 `tutor/worker` 跑 `npm i && node test.mjs`（用假的 Claude，不花錢）。
- 字型用「芫荽」（Iansui，照教育部標準字形）。不要換成霞鶩文楷，它的「為、教、真」是舊寫法。
- 人物和布景是 `js/art.js` 的 SVG，表情靠外層 class（`is-think`、`is-talk`、`is-happy`）。改檔後 `tutor/index.html` 的 `?v=` 要全部一起加 1。

## AI 協作分工

- Codex 負責檢查、規劃和圖片生成。
- Claude 負責製作精緻的最終成品。
- Ponytail 負責縮小範圍、簡化方案。
