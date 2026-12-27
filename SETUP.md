# 部署設定（最後只需手動做 3 步）

## 步驟 1：建立 GitHub Repo 並 Push

在 GitHub 建立一個公開倉庫（Pages 免費版需要公開），然後在本資料夾執行：

    git init
    git add .
    git commit -m "init: 股東紀念品追蹤面板"
    git branch -M main
    git remote add origin https://github.com/<你的帳號>/<倉庫名>.git
    git push -u origin main

## 步驟 2：開啟 GitHub Pages

GitHub 倉庫頁面 → Settings → Pages：

- Build and deployment → Source 選 Deploy from a branch
- Branch 選 main、資料夾選 / (root) → Save

之後手機就能開啟 https://<你的帳號>.github.io/<倉庫名>/ 查看面板。

## 步驟 3：設定 Discord Webhook Secret

GitHub 倉庫頁面 → Settings → Secrets and variables → Actions → New repository secret：

- Name：DISCORD_WEBHOOK_URL
- Secret：貼上你的 Discord Webhook 網址（Discord 伺服器頻道 → 編輯頻道 → 整合 → Webhook）

（選配）同頁的 Variables 頁籤可加一個 PAGES_URL，值為你的 Pages 網址，Discord 推播就會顯示正式連結。

## 完成！之後會自動運作

- 每天台灣時間 08:30 自動執行更新（.github/workflows/update.yml）
- 出現新的「可委託且有庫存」股票時，自動推播到 Discord
- 也可到 Actions 頁籤手動點 Run workflow 立即測試

## 注意事項

- browser_profile/ 內有大股登入 Cookie，已列入 .gitignore，不會上傳。
- GitHub Actions 上沒有你的登入狀態，爬蟲抓不到登入後資料時會退回腳本內建的基準清單（面板不會空白，但資料非即時）；Discord 推播與 Pages 部署仍正常運作。
- update_dagoo.py.bak 是改版前的原始備份，確認新檔正常後可自行刪除。
