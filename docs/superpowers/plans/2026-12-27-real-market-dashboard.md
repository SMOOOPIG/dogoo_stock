# 台美股資產儀表板「真實盤後數據＋完整記帳」四階段改版計畫

> **For agentic workers:** REQUIRED SUB-SKILL: executing-plans（本機單人 inline 執行，不派 subagent）。Steps 用 checkbox 追蹤。

**Goal:** 把 dogoo_stock 儀表板從 Mock 示範資料升級為 100% 真實盤後數據＋新手友善＋完整買賣記帳，且不動紀念品爬蟲/CSV/update.yml/inventory 同步。

**Architecture:** 新增獨立 Python 管線（update_market.py + update_market.yml）每天盤後輸出 `market_data.js`（window.MARKET_DATA）；dashboard.js 的資料層改吃 MARKET_DATA 真實收盤（缺價→「無報價」不計入總資產），新增 trades 買賣記帳（移動加權平均＋已實現損益，隨 exportData 同步 Firestore），基本面/大盤溫度全面改用官方指標＋新手燈號與教學；本機無 Python，管線邏輯以 Node 鏡像腳本實測端點並產生真實種子資料驗證。

**Tech Stack:** GitHub Actions + Python(requests, yfinance)、TWSE OpenAPI(股票日收盤/PE-PB-殖利率/月營收/損益率/融資融券/三大法人T86)、Yahoo chart API(美股、匯率、上櫃個股、個股歷史)、原生 JS(Chart.js)、Firestore。

**Spec:** 使用者 2026-12-27 四階段改版需求（對話原文）；本計畫補上資料源實測結論。

## 資料源實測結論（2026-12-27 實測，計畫與程式據此實作）
- 可用：STOCK_DAY_ALL(上市全數收盤+漲跌)、BWIBBU_ALL(全數 PE/殖利率/PB)、openapi MI_MARGN(今日全數融資券餘額)、www FMTQIK?date=YYYYMM01(加權指數月內日線，取 3 個月≈60 日)、rwd/zh/fund/T86?date=(三大法人買賣超股數，逐日)、t187ap05_L(月營收 MoM/YoY/產業別)、t187ap17_L(季毛利率/營益率/稅後純益率)、t187ap14_L(季 EPS)、Yahoo chart(USDTWD=X、美股、.TW 上櫃與個股歷史)。
- 不可用（暫缺標示）：TPEx 官方 OpenAPI(全 404)、Yahoo 櫃買指數(^TWOII/0000.TWO/TWOII 皆 404)、整戶擔保維持率日資料、T86 官方「金額」彙總(→以 T86 股數×官方收盤價估算金額並明確標註)、ROE/EPS-TTM(TW 端由官方 PE 反推 TTM EPS；ROE 用 yfinance，缺→「—」)。
- 單位：MI_MARGN 融資=仟元、融券=張；FMTQIK 指數=點；T86=股數；t187ap05 營收=仟元。

## Global Constraints
- 嚴禁任何亂數/擬真假行情；官方取不到的欄位一律「資料暫缺/待更新」。
- 不修改 update_dagoo.py、data.js 結構、.github/workflows/update.yml（含 state.json 還原）、index.html 的 inventory/Firestore 邏輯（除新增 market_data.js script tag 與 dashboard 相關程式）。
- update_market.yml 與 update.yml 完全獨立（不同排程、無共用 step）。
- Firebase 機密禁碰；推送前 git pull --rebase origin main。
- 本機無 Python：Python 邏輯以 Node 鏡像實測；py_compile 於 Actions 執行，驗收報告如實標註。

## Review Focus（spec 未列測試、最易咬人的五類輸入）
1. MARKET_DATA 缺漏/壞值（NaN、null、缺 symbol）→ 任何下游計算必須 null-safe；測試：tests/market_data.test.mjs 全欄位 finite/range 檢查（Task 3）。
2. 不在報價內的冷門股 → 不得計入市值、UI 顯示「無報價」；測試：valuation missing 隔離（Task 7）。
3. 賣超持有股數/零股/負數 → 防呆拒絕；測試：calcSell ok:false（Task 7）。
4. 融資維持率暫缺 → UI 顯示暫缺卡而非 0/假線；審查：Task 10 code review 逐欄核對 available 欄位。
5. 手機寬度（≤420px）→ 卡片不破版、圖表容器有固定高、表格可橫滑；審查：Task 11 CSS 靜態審查＋既有 media query 驗證。

---

### Task 1（Phase1）update_market.py
**Files:** Create update_market.py；Test: tests/market_data.test.mjs（Node 鏡像結構測試）
**Interfaces:** Produces market_data.js（schema 見 Task 2 頂部註解與 plan「資料源實測結論」）；SYMBOLS_US / SYMBOLS_OTC / SYMBOLS_TW_HISTORY 常數可配置。
- [ ] Step1 實作 fetch 層（UA+retry3+timeout）、民國日期轉換、千分位清理、"X"/"---"→null、json.dump(allow_nan=False)
- [ ] Step2 實作各源抓取：FMTQIK×3月→TAIEX 60日、T86 最近10個交易日→法人(股數+×收盤估算金額億)、MI_MARGN 今日→融資(仟元→億)/融券(張)+合併既有 history 去重累積、STOCK_DAY_ALL+BWIBBU+ap05+ap17+ap14 merge→quotes、Yahoo→fx+usQuotes(含60日歷史+trailingEps/ROE try)+SYMBOLS_OTC/SYMBOLS_TW_HISTORY 歷史、TPEx openapi try→失敗 available:false
- [ ] Step3 輸出 market_data.js + 自我驗證（必填鍵、數值 finite、範圍 assert）+ 非 0 exit code on failure
- [ ] Step4 Node 鏡像同邏輯跑通並產生真實種子 market_data.js（scratch，不入庫）；commit update_market.py

### Task 2（Phase1）update_market.yml
**Files:** Create .github/workflows/update_market.yml
- [ ] Step1 排程 cron「0 11,14 * * 1-5」(TW 19:00/22:00)+workflow_dispatch；steps: checkout→setup-python@v5(3.12)→pip install requests yfinance→run→git config→pull --rebase→push；permissions contents:write
- [ ] Step2 審查：與 update.yml 無共用 step/state.json；commit

### Task 3（Phase1）market_data.js 真實種子＋結構測試
**Files:** Create tests/market_data.test.mjs；Create market_data.js（真實資料）
- [ ] Step1 tests/market_data.test.mjs：stub window→eval market_data.js→斷言無 NaN、fx∈[10,50]、taiex.last>1000、quotes["0050"].price>0、institutions≤10 全 finite、missing 清單存在
- [ ] Step2 先跑測試確認 FAIL（檔案不存在）→ 以 Node 鏡像產生真實 market_data.js → 測試 PASS
- [ ] Step3 人工抽查 3 個數字對照公開資訊（0050/2330/匯率）；commit

### Task 4（Phase2）dashboard 資料層真實化
**Files:** Modify index.html(+market_data.js tag)、dashboard.js（資料層）
**Interfaces:** MD()=window.MARKET_DATA；quoteOf(h)→{price,prev,name,...}|{missing:true}；valuation()（Task 6 介面）
- [ ] Step1 移除 QUOTES/HIST/BENCH/N_DAYS 系列/SEED_HOLDINGS/ETF_WEIGHTS/REV_BASE 等 Mock 來源；保留 EVENTS（純提醒內容）
- [ ] Step2 quoteOf 改查 MARKET_DATA（TW quotes / US usQuotes×fx）；snapshots 機制（activate 記錄當日總值）；minShares 預設 3（settings 持久化），viewHoldings 過濾 shares<=minShares，同步按鈕同門檻
- [ ] Step3 UI：無報價標籤、資料更新時間標示、MD 缺檔時儀表板顯示「行情資料尚未建立」

### Task 5（Phase2）valuation 純函式＋KPI 真實化
**Files:** Modify dashboard.js；Test: tests/dashboard.test.mjs（先寫）
**Interfaces:** PortfolioData.calcBuy(holding,shares,price)→{shares,avgCost}；calcSell(holding,shares,price)→{ok,reason?,shares,avgCost,realized}；valuation(holdings,fx)→{totalValue,totalCost,unrealized,dayPnl,realized,per[],missing[]}；trades=[{id,market,symbol,type,shares,price,date,note,realized}]
- [ ] Step1 先寫 tests/dashboard.test.mjs（stub→eval dashboard.js→calcBuy/calcSell/valuation 斷言）→ 跑 → FAIL
- [ ] Step2 實作 calcBuy/calcSell/valuation（valuation 逐檔 share×price 加總，missing 不計入並回報）→ PASS（均價110、賣出損益+1000、加總零誤差）
- [ ] Step3 KPI 改真實：總市值/總成本/未實現/已實現/今日損益(×真實昨收)；對比大盤用真實 TAIEX 昨收；commit

### Task 6（Phase2）買進/賣出 UI＋trades 同步
**Files:** Modify dashboard.js、index.html（module applyRemote sanitize trades）
- [ ] Step1 管理彈窗+持股列新增「買進」「賣出」→彈窗(股數/單價/日期/備註)→套用 calcBuy/calcSell→trades.push→afterMutation（Firestore 由既有 pushPortfolio 帶整份 export）
- [ ] Step2 已結清清單（shares==0 之標的，由 trades 彙算已實現）；export()/applyRemote/loadLocal 增 trades sanitize
- [ ] Step3 測試補 trades sanitize roundtrip；commit

### Task 7（Phase3）白話基本面卡＋詳情彈窗＋燈號
**Files:** Modify dashboard.js
**Interfaces:** 基本面欄位取自 quotes：pe/pb/yieldPct/revMoM/revYoY/grossMargin/netMargin/epsQ（TW 官方）；usQuotes：priceUsd/epsTtm/roe（yfinance，缺→「—」）
- [ ] Step1 持股列點擊→詳情彈窗：核心指標網格＋紅黃綠燈標籤（規則寫死於 HELP 常數：殖利率>5%高、YoY>0成長、PE>30偏高、稅後純益率>0穩定獲利）＋每區塊 <details>「▶ 怎麼看」白話教學
- [ ] Step2 基本面分頁重構：真實月營收單月卡(MoM/YoY)、真實殖利率/PE 分佈；移除 mock 穿透/壓力測試/五力雷達；健檢頁改集中度(真實)+產業配置(ap05 產業別)+待補成本/無報價清單
- [ ] Step3 靜態審查 esc() 覆蓋所有內插；commit

### Task 8（Phase3）大盤溫度重構
**Files:** Modify dashboard.js
- [ ] Step1 燈號改真實：TAIEX vs 20日均(真實60日)、法人10日合計(估算標註)、融資餘額水位；維持率=暫缺卡(130/140/165 教學)；TPEx 缺→暫缺標示；頁首顯示 tradeDate/updatedAt
- [ ] Step2 融資餘額趨勢圖（history 不足 2 點→「累積中」提示）；法人10日圖改真實資料
- [ ] Step3 自我審查：逐欄 available/source 檢查、無假線；commit

### Task 9（Phase3）響應式與 UI 防破版審查
**Files:** Modify dashboard.js（僅 CSS 行）
- [ ] Step1 靜態審查：media query 覆蓋新卡、pd-light/基本面網格手機單欄、圖表容器固定高、表格 overflow-x
- [ ] Step2 檢查無 Y 軸刻度重複（maxTicksLimit 已有）與 0 寬圖表路徑（fallback 已有）；commit

### Task 10（Phase4）全量驗證
- [ ] Step1 node --check dashboard.js market_data.js tests/*.mjs；inline scripts 抽取檢查；py_compile 本機不可行→Node 鏡像已驗＋靜態審查（驗收報告標註）
- [ ] Step2 逐條 spec 審查：市值公式/買賣計算/無假數據/新手友善/紀念品功能未動（git diff update_dagoo.py update.yml 應為空）

### Task 11（Phase4）收尾與推送
**Files:** Modify AGENTS.md、PROJECT_STATE.md
- [ ] Step1 AGENTS.md 更新（market_data.js/update_market.py/update_market.yml/資料暫缺規則）
- [ ] Step2 PROJECT_STATE.md 覆蓋更新
- [ ] Step3 code-review 全分支自審 → 修復 → git pull --rebase origin main → git push → 回報 hash
- [ ] Step4 產出簡明驗收報告（各階段審查結果/修改檔案/commit/暫缺欄位清單）
