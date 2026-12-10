# Render 免費後端與 GitHub Pages

GitHub Pages 提供靜態介面，Render 執行同一個 Node.js 後端的 `/api/chat`、`/api/analyze` 與 `/api/status`。瀏覽器只傳問題及分析快照；Gemini 金鑰由後端加入 Google API 請求，不會傳回瀏覽器。

目前服務：[volleyboard-eugene.onrender.com](https://volleyboard-eugene.onrender.com)，使用 Free、Oregon、Node.js 24。2026-12-10 管理者已在 Render 設定金鑰，並從公開 GitHub Pages 完成一般聊天、聊天追問、球場分析及分析追問，共 4 次真實 Gemini 請求。健康檢查確認 `configured: true` 與 `enabled: true`；訪客不需輸入金鑰。詳細驗證見 [測試紀錄](測試紀錄.md)。

此服務使用公開 Git 網址建立。更新後端時請到 Render → Manual Deploy → Deploy latest commit，並確認新版本成功；GitHub Pages 仍由既有 GitHub Actions 自動部署。服務不會讀取或同步本機 .env。

## 部署設定

從 Render 的 New → Web Service，連接本專案 `main` 分支。Root Directory 留白、Runtime 選 Node、Instance Type 必須選 **Free**。也可使用根目錄的 `render.yaml` Blueprint；範本已指定 `plan: free`。

| 設定 | 值 |
|---|---|
| Build Command | `npm run check && npm test` |
| Start Command | `node server/index.mjs` |
| Health Check Path | `/api/status` |
| NODE_VERSION | `24` |
| HOST | `0.0.0.0` |
| PORT | 使用 Render 提供的環境變數，不匯入本機的 3000 |
| GEMINI_API_KEY | 管理者在 Render → Environment 私下填入 |
| GEMINI_MODEL | 與目前本機測試可用的模型相同 |
| ALLOWED_ORIGINS | `https://eugene-xyz.github.io`（不加專案路徑或結尾斜線） |
| AI_ENABLED | `true`；設為 `false` 並部署即可暫停兩種 AI 功能 |
| CHAT_RATE_LIMIT | `10`：每個辨識來源每分鐘最多 10 次 POST |
| AI_GLOBAL_RATE_LIMIT | `20`：全服務每分鐘最多 20 次 AI 嘗試 |
| AI_DAILY_REQUEST_LIMIT | `200`：本次運行中每個 UTC 日期最多 200 次 AI 嘗試 |
| AI_MAX_CONCURRENT | `3`：同時最多 3 個 Gemini 請求 |
| TRUST_PROXY_HOPS | Render 範本為 `1`；本機為 `0` |

同一位訪客的聊天與分析共用限制。格式錯誤不消耗 AI 總額度，但仍會計入來源速率限制。已送達上游的失敗請求也算一次嘗試；前端不自動重送 AI POST，以免重複消耗配額。

## 保護的範圍與限制

以上計數只在單一 Node.js 服務的記憶體保存。Render Free 休眠、重新部署或重啟會歸零；每日日期按 UTC 計算（臺灣時間上午 8 點換日）。這不是跨重啟的持久每日配額，也不是帳單硬上限。需要持久限制時應另接持久儲存；不要依靠免費主機的暫存檔案。Google AI Studio 專案的配額、計費及可用的支出限制需由管理者另外確認。

來源 IP 的轉送標頭只有在明確信任代理時才讀取，按可信代理層數從右側選取，不使用呼叫者可自行填入的最左值。更換主機、增加代理或讓使用者能繞過代理直接連到 Node.js 時，必須重新確認 `TRUST_PROXY_HOPS`。來源限制與 CORS 不是登入驗證，公開端點仍可被外部程式呼叫。

設定 `AI_ENABLED=false` 後，健康檢查仍正常，球場、畫筆、戰術動畫、匯入／匯出、預設教材繼續運作。已在執行中的上游請求不保證取消或免計費。

## 連接 Pages，保留本機模式

取得 Render HTTPS 網址後，只將網址填入 `public/config.js` 的 `pagesBackend`。網址可以公開，金鑰絕不可寫進這個檔案。設定只在 `eugene-xyz.github.io` 啟用；localhost、127.0.0.1 及 Render 自己的網頁使用同源後端，因此原本的本機 `.env` 繼續有效。

更新 `public/config.js` 並推送 `main` 會觸發 Pages 部署。Render 服務應設定追蹤相同分支；若使用公開 Git URL 而非連接 Git 帳戶，需依 Render 方案手動部署更新。換用自己的 GitHub 帳號時，也需修改 config 中的 Pages 主機名稱與後端 `ALLOWED_ORIGINS`。

## 免費服務啟動與重試

Render Free 閒置後會休眠。兩個 AI 面板針對外部後端的健康檢查最長等候約 90 秒，並顯示啟動中提示；只重試不計費的 `/api/status` GET。等待時仍可使用球場與教材；連線失敗可以按「重新檢查連線」。分析面板關閉時會取消這次連線等待，重新開啟可再檢查。

本機健康檢查仍以 5 秒為上限。AI 分析與聊天 POST 維持原有超時與錯誤提示，不會自動重送。失敗的問題保留，原球場與已完成的分析不會被清除。

## 部署後驗收

1. `/api/status` 回傳 `configured: true`、`enabled: true`、`features.courtAnalysis: true`，且沒有金鑰欄位。
2. 從 Pages 開啟一般聊天室，確認顯示 Gemini 模式，提問及追問皆成功。
3. 載入六人站位、指定接發人員後送出分析，確認三段式結果、追問與快照變更提醒。
4. 手機或窄視窗檢查兩種面板與重新連線按鈕；檢查球員拖曳、畫筆及動畫仍可操作。
5. 檢查瀏覽器傳出的請求僅到自家後端，不含金鑰。`.env`、後端原始碼與設定檔不能從網站下載。
6. 確認 localhost 仍連到本機 API，沒有誤用雲端服務；原有本機金鑰無須重填。

## 官方資料

- [Render Web Services](https://render.com/docs/web-services)
- [Render 免費方案及休眠限制](https://render.com/docs/free)
- [Render 環境變數與秘密設定](https://render.com/docs/configure-environment-variables)
- [Gemini API 計費與配額](https://ai.google.dev/gemini-api/docs/billing)

Render 免費服務與 Gemini API 是兩項不同服務。選擇 Free 不代表 Gemini 所有模型及流量免費；費用與配額以帳戶設定及官方當時方案為準。
