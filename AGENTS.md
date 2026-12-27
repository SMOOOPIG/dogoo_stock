# AGENTS.md — 專案結構與安全規範

## 倉庫概要

- GitHub 倉庫：SMOOOPIG/dogoo_stock（以 GitHub Pages 部署）
- 部署網址：https://smooopig.github.io/dogoo_stock/
- 頂部主導覽列切換兩大系統：「股東紀念品追蹤」（淺色）與「台美股資產儀表板」（Dark UI，由 `dashboard.js` 自包含模組動態建構）

## 專案結構

| 檔案 / 目錄 | 說明 |
| --- | --- |
| `index.html` | 前端介面，讀取 `data.js`；使用者持股存於瀏覽器 `localStorage`，登入 Google 後透過 Firebase Firestore（`users/{uid}/inventory/data`，SDK 由 gstatic CDN 載入）雲端同步；庫存支援即時搜尋與「編輯」改股數 |
| `dashboard.js` | 台美股資產儀表板（Chart.js CDN，響應式 Dark UI）：資料介面 `window.PortfolioData`，行情唯一來源為 `window.MARKET_DATA`（market_data.js 真實盤後資料；無報價標的顯示「無報價」且不計入總資產，嚴禁假行情）；持股＋交易紀錄存於 localStorage key `dagoo_portfolio`，登入後同步至 Firestore `users/{uid}/portfolio/data`（含 trades）；支援買進/賣出記帳（移動加權平均＋已實現損益）、「從紀念品庫存同步」（門檻可調，預設過濾 ≤3 股）與「隱藏零股」開關 |
| `market_data.js` | `window.MARKET_DATA`：真實盤後資料（收盤價/PE/PB/殖利率/月營收/毛利率/季EPS/匯率/TAIEX/法人/融資券），由 `update_market.py` 自動更新；官方取不到的欄位一律標 null＋UI 顯示「暫缺」，嚴禁亂數假資料 |
| `update_market.py` | 盤後行情管線：TWSE OpenAPI（STOCK_DAY_ALL/BWIBBU/MI_MARGN/T86/t187ap05_L/t187ap17_L/t187ap14_L/FMTQIK）＋ Yahoo chart（美股/匯率/上櫃/歷史）。與 update_dagoo.py 完全獨立 |
| `.github/workflows/update_market.yml` | 每天 TW 19:00/22:00（cron `0 11,14 * * 1-5`）執行 update_market.py 並推送 market_data.js；與 update.yml 完全獨立，不碰 state.json/data.js |
| `tests/` | Node 測試：market_data 結構防呆（無 NaN/數值範圍/必填鍵）＋ dashboard 純函式（移動加權平均買進、賣出防呆與已實現損益、估值加總零誤差、無報價隔離、trades sanitize） |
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
