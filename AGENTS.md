# AGENTS.md — 專案結構與安全規範

## 倉庫概要

- GitHub 倉庫：SMOOOPIG/dogoo_stock（以 GitHub Pages 部署）
- 部署網址：https://smooopig.github.io/dogoo_stock/
- 頂部主導覽列切換兩大系統：「股東紀念品追蹤」（淺色）與「台美股資產儀表板」（Dark UI，由 `dashboard.js` 自包含模組動態建構）

## 專案結構

| 檔案 / 目錄 | 說明 |
| --- | --- |
| `index.html` | 前端介面，讀取 `data.js`；使用者持股存於瀏覽器 `localStorage`，登入 Google 後透過 Firebase Firestore（`users/{uid}/inventory/data`，SDK 由 gstatic CDN 載入）雲端同步；庫存支援即時搜尋與「編輯」改股數 |
| `dashboard.js` | 台美股資產儀表板（Chart.js CDN，響應式 Dark UI）：資料介面 `window.PortfolioData`（目前為擬真示範資料，之後可接 `market_data.js`；大盤溫度資料掛 `window.PortfolioData.market`，Mock）；持股存於 localStorage key `dagoo_portfolio`，登入後同步至 Firestore `users/{uid}/portfolio/data`（與紀念品 inventory 分開）；支援「從紀念品庫存同步」與「隱藏 1 股零股」 |
| `update_dagoo.py` | Playwright 爬蟲與 Discord 推播，更新 `data.js` 與 `last_notified.json` |
| `.github/workflows/update.yml` | GitHub Actions：每天台灣時間 08:30（cron `30 0 * * *` UTC）自動執行 |
| `data.js` / `last_notified.json` | 由爬蟲自動更新，會與手動修改產生衝突（見下方規範 2） |

## 認證與推播機密

機密全部存放於 GitHub Secrets，本機不得保存：

- `AUTH_STATE_JSON`：Actions 執行時還原成 `state.json`（Playwright 登入狀態，內含 Cookie）
- `DISCORD_WEBHOOK_URL`：Discord 推播用 Webhook

## 安全規範（必讀）

1. **絕不可**要求、讀取、修改或提交 `state.json`、`browser_profile`、`一鍵續命並複製憑證.bat` 或任何 Webhook/Cookie 機密。這些檔案已列入 `.gitignore`，保持現狀即可。
2. 每次修改完成並要推送到 GitHub 時，務必先執行 `git pull --rebase origin main` 再 `git push`，避免與 GitHub Actions 自動更新的 `data.js` 產生衝突。
3. 不可破壞 `.github/workflows/update.yml` 裡的 `state.json` 還原步驟（即使用 `AUTH_STATE_JSON` 寫出 `state.json` 的那一個 step）。
