# VolleyBoard｜排球站位與戰術教學

從空白球場開始，拖曳兩隊球員與排球，畫出跑位與球路，再透過單一戰術圖解與排球教學聊天室理解配合。

[開啟 VolleyBoard 線上展示](https://eugene-xyz.github.io/Generative-AI-Text-and-Image-Synthesis-Principles-and-Practice-FINAL/)

**1.2.0 新增六個接發練習和球員定位。** 在「我的戰術板」旁按「教學情境」，選隊伍與情境，拖動球員、看提示，或將你的安排和參考解法並排比較。按「帶入 AI 分析」確認分工，送出後可點回覆裡的球員代號或「一起標示」。[查看示範、資料來源與使用限制](docs/接發情境與球員標示.md)

線上版提供球場、戰術動畫、教材聊天室，並透過 [Render 免費後端](https://volleyboard-eugene.onrender.com) 提供即時 Gemini 聊天與球場分析。2026-12-10 已從公開網頁驗證兩項 AI 功能及各自的追問；訪客不需填入金鑰。服務休眠時會顯示啟動等待提示；本機版仍使用自己的 .env。

免費雲端設定與金鑰存放方式見 [Render 免費部署說明](docs/Render免費部署說明.md)。版本 1.1.1 加入外部主機啟動等待、聊天室重新連線、兩種 AI 共用的流量控制與暫停開關；本機模式保留。免費主機的記憶體計數會在休眠／重啟後歸零，不是帳單上限。

![主網頁](docs/screenshots/01-home.png)

## 快速開始（Windows）

1. 雙擊「啟動VolleyBoard.cmd」，瀏覽器會開啟本機網站。
2. 若沒有 Node.js，請先安裝 [Node.js 24 LTS](https://nodejs.org/)，再執行一次。
3. 關閉服務時，在啟動的終端機按 Ctrl+C。

本專案不需安裝任何第三方執行套件。若電腦已有 Codex 附帶的 Node.js，啟動工具也會嘗試尋找它；移到別台電腦建議安裝標準 Node.js。

也可以在專案資料夾開啟終端機，執行：

~~~sh
node server/index.mjs
~~~

開啟 http://localhost:3000 。請透過伺服器操作，不要直接雙擊 public/index.html。

## 啟用 Gemini AI

1. 雙擊「設定Gemini金鑰.cmd」，會用記事本開啟本機 .env。
2. 在 GEMINI_API_KEY= 後填入你的金鑰；不要加中文說明或把金鑰填進 public/。
3. 儲存，停止並重新啟動 VolleyBoard。
4. 打開防守或位置聊天室，狀態會顯示「Gemini 模式」；可取消或勾選教材模式。

預設模型為 gemini-3.5-flash-lite。模型存取及配額取決於你的 Google 帳戶；如需調整，修改 .env 的 GEMINI_MODEL，依 [Google 模型文件](https://ai.google.dev/gemini-api/docs/models) 選擇可用名稱。

金鑰只在 Node.js 後端使用。.gitignore 已排除 .env；公開範本 .env.example 不含金鑰。若無金鑰、使用尚未連接後端的靜態版或 API 暫時無法使用，戰術板和預設教材仍可操作，畫面會明確標示模式。已於 2026-12-09 完成本機真實 Gemini 測試，並於 2026-12-10 完成公開 Pages 聊天、球場分析與追問驗證；模型權限與配額仍依帳戶當時狀態。

## AI 分析目前球場（接發站位第一版）

右側開啟「接發站位分析」，設定我方隊伍、完整／局部示範、接發人員及來球情境，按下分析取得目前配置的觀察、需要確認的資訊、調整與練習建議。支援同一快照追問、球場／設定變更提醒、重新分析、取消等待及下載分析紀錄。

與原本聊天室共用後端的 `GEMINI_API_KEY`：本機在 `.env` 設定，公開版在 Render 環境變數設定。此功能不會移動球員，也不會在拖曳時自動呼叫 API。詳細操作、金鑰位置與驗收清單請看 [AI 球場分析使用說明](docs/AI球場分析使用說明.md)。

## 已實作功能

- 完整直式球場、雙方半場、球網與三公尺線；第一次開啟為空場。
- 藍紅兩隊 S、OH、OP、MB、L 角色圓圈，每隊六名一般球員及一名 L 待放。
- 滑鼠與指標拖曳、點選後放置、鍵盤微調；每隊場上最多六人。
- L 拖到同隊球員位置可替換，球員可拖回場外或按 Delete 移回。
- 單顆排球拖曳、畫筆、方向箭頭、線色線寬、整條路徑橡皮擦、復原／重做及重設。
- 六人輪轉範例與輪轉練習；初始狀態不會自動放球員。
- 六個接發情境可切換紅、藍隊，預設來球線、任務、提示與參考站位均可離線運算。練習暫存與自由配置分開。
- 從分析及追問文字定位球員，支援單人、多人與指定接發組。位置或設定更動後，只對照原快照。
- 六種防守主題與可開關的責任區域範例。
- 二十種攻擊戰術／技巧的獨立圖解，一次只顯示一條實際球路。
- 加入我方 S／MB／OH／OP、助跑虛線、起跳位置、牽制者及三步配合順序，方便比較相近戰術。
- 20 種戰術支援簡單動畫：播放、暫停、重播、進度拖曳、0.5／1／1.5 倍速與靜態總覽；依序呈現助跑、起跳、球路與落地。
- 交叉戰術標明具體跑法；Pipe／Bic 說明命名差異；打手出界僅標觸手點，不畫對方攔網手。
- 黑色人物示意圖：站立身高與網頂比例依約 175:243 設計，圖片不標高度。
- 防守及五個位置的聊天室，支援 Gemini 連續對話與明確標示的教材模式。
- 接發站位 AI 分析：角色座標、紅藍隊視角、完整／局部示範、固定快照、追問與變更提醒、TXT 分析紀錄下載。
- 本機自動存檔、JSON 匯出／載入、PNG 球場匯出。
- 桌面、平板與手機版面；教學視窗可用 Escape 關閉。

## 教學頁面

選擇右側戰術後按「播放」開始；按「暫停」觀察某一動作，或拖曳進度精確查看。背飛呈現單腳起跳後的橫移，交叉呈現錯時通過，時間差呈現先牽制再實攻。動畫為放慢的教學示意，時間長短不是比賽標準。詳見 [動畫使用說明](docs/動畫使用說明.md)。

![背飛動畫暫停畫面](docs/screenshots/animations/01-slide-jump.png)

![A 快教學](docs/screenshots/02-a-quick.png)

![聊天室](docs/screenshots/03-chat.png)

## 專案結構

~~~text
VolleyBoard/
├─ public/                  網頁原始碼，可做靜態部署
│  ├─ index.html
│  ├─ styles.css
│  ├─ app.js
│  ├─ config.js              分離部署時的後端網址
│  ├─ data/content.js        位置、防守與教材來源
│  ├─ data/tactics.js        20 種戰術、教學要點與配合順序
│  ├─ modules/               戰術板狀態、SVG 圖形、聊天室
│  └─ assets/                原創圖示
├─ server/index.mjs          本機伺服器與 Gemini 後端
├─ scripts/                 啟動、設定、靜態打包與圖解匯出
├─ tests/                   狀態、後端及瀏覽器測試
├─ docs/
│  ├─ concepts/             原始介面與流程概念圖
│  ├─ screenshots/          主頁、A 快、聊天室與背飛動畫，共 4 張展示截圖
│  ├─ 使用與部署說明.md
│  ├─ 專案報告.md
│  ├─ 教材來源與圖解設計.md
│  └─ 測試紀錄.md
├─ .github/workflows/       自動測試與 GitHub Pages 發布
├─ .env.example             不含金鑰的設定範本
├─ render.yaml              Node.js 雲端部署範本
└─ LICENSE
~~~

## 完整功能驗收

2026-12-14 已通過 57 項 Node.js 測試與 7 組瀏覽器驗收，包含 12 種題目與隊伍組合、觸控、鍵盤、快照變更、配額不足、站位還原及舊功能回歸。自動化中的 AI 回覆以模擬資料驗證，詳見 [測試紀錄](docs/測試紀錄.md)。

2026-12-09 已完成完整功能檢查，包含真實 Gemini 回覆，並修正局部 L 替換、錯誤匯入驗證及 320px 小螢幕溢出。可直接照 [完整功能測試清單與結果](docs/完整功能測試清單與結果.md) 操作。

## 測試與打包

~~~sh
npm test
npm run check
npm run build
node scripts/export-diagrams.mjs
~~~

無 npm 時可直接使用：

~~~sh
node --test tests/*.test.mjs
node --check public/app.js
node scripts/build.mjs
~~~

瀏覽器測試是可選的開發工具，需另備 Playwright 與 Chromium／Chrome：

~~~sh
npm install --no-save playwright
npx playwright install chromium
node tests/run-browser.mjs
~~~

瀏覽器測試啟動獨立的暫時本機伺服器，不使用真實金鑰；完成後會關閉。已有 Playwright 安裝時可用 VB_PLAYWRIGHT 指定其 index.mjs，VB_BROWSER 指定 Chrome 執行檔。

戰術圖的查核依據與修正詳見 [戰術修正紀錄](docs/戰術修正紀錄.md)。介面截圖在 docs/screenshots/，原始概念圖在 docs/concepts/。

需要完整戰術圖片時，執行 node scripts/export-diagrams.mjs，會輸出 20 張 SVG 至 test-results/tactic-diagrams/。瀏覽器測試的新截圖也集中在 test-results/；此資料夾已排除於 GitHub 提交清單。dist/ 是執行打包才會產生的網站副本，本機啟動不需要預先保留。

## 放上 GitHub

目前的[專案儲存庫](https://github.com/Eugene-xyz/Generative-AI-Text-and-Image-Synthesis-Principles-and-Practice-FINAL)已啟用 GitHub Pages。將網頁、打包設定或 Pages 流程更新推送至 main 後，會自動檢查並發布；也可以在 Actions 手動執行「Publish static lesson site」。

將這個 VolleyBoard 資料夾作為儲存庫根目錄即可，不必上傳外層資料夾。可使用 GitHub Desktop 或 Git 指令，詳見 [使用與部署說明](docs/使用與部署說明.md)。

只上傳程式與文件，勿提交 .env、node_modules 或任何真實金鑰。目前 GitHub Pages 已連接 Render Node.js 後端，提供即時 Gemini；若複製至自己的儲存庫，需另行部署後端並設定網址與允許來源。

## 已知範圍

站位、輪轉與責任區域用於教學；系統不自動裁判站位或犯規。一般教學聊天室依文字描述回答；接發分析則在按下分析時讀取固定球場快照。快照不包含畫筆語意、影片、腳部或輪轉身分，不能用來裁判犯規。教材的前／後與快攻名稱依舉球員面向及球隊約定，請先閱讀各圖解附註；後排攻擊不可只看圖上位置判斷合法性。

程式及自行繪製的 SVG 採 MIT 授權；外部教材與原始概念圖的來源及適用範圍見 [教材來源與圖解設計](docs/教材來源與圖解設計.md)。

