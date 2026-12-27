/* =============================================================
   台美股資產儀表板（Dark UI）— 自包含前端模組（dashboard.js）
   - 資料介面：window.PortfolioData（目前內建擬真示範資料 Mock，
     之後可直接改接自動更新產生的 market_data.js）
   - 儲存：未登入 → localStorage key "dagoo_portfolio"；
     登入 → Firebase 模組同步至 users/{uid}/portfolio/data
   - 圖表：Chart.js（CDN）；CDN 失敗時退化為卡片/表格呈現
   ============================================================= */
(function () {
  "use strict";
  if (window.__DAGOO_DASHBOARD__) { return; }
  window.__DAGOO_DASHBOARD__ = true;

  var NL = String.fromCharCode(10);

  /* ---------------- Dark UI 樣式 ---------------- */
  var CSS_LINES = [
    ".pd-root{background:#0b0f1a;color:#e5eaf3;min-height:100vh;padding:20px;font-family:'Microsoft JhengHei',system-ui,sans-serif;}",
    ".pd-inner{max-width:1150px;margin:0 auto;}",
    ".pd-title-row{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;margin-bottom:12px;}",
    ".pd-title{font-size:24px;font-weight:800;margin:0;color:#fff;letter-spacing:1px;}",
    ".pd-sub{font-size:12px;color:#7c8db0;margin-top:4px;}",
    ".pd-top-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}",
    ".pd-badge{display:inline-block;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:700;white-space:nowrap;}",
    ".pd-badge-gray{background:#1c2436;color:#8ea0bf;}",
    ".pd-badge-green{background:rgba(47,209,138,.15);color:#2fd18a;}",
    ".pd-badge-orange{background:rgba(255,170,60,.15);color:#ffaa3c;}",
    ".pd-badge-red{background:rgba(255,92,92,.15);color:#ff5c5c;}",
    ".pd-chips{display:inline-flex;background:#131a2b;border:1px solid #232d45;border-radius:999px;padding:3px;gap:2px;flex-wrap:wrap;}",
    ".pd-chip{border:none;background:transparent;color:#8ea0bf;font-size:12px;font-weight:700;padding:5px 12px;border-radius:999px;cursor:pointer;}",
    ".pd-chip.active{background:#2a3a5f;color:#fff;}",
    ".pd-btn{border:none;border-radius:8px;padding:8px 14px;font-size:13px;font-weight:700;cursor:pointer;background:#1c2436;color:#e5eaf3;}",
    ".pd-btn-primary{background:linear-gradient(135deg,#3b82f6,#6366f1);color:#fff;}",
    ".pd-btn-danger{background:rgba(255,92,92,.12);color:#ff5c5c;}",
    ".pd-tabs{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 10px;-webkit-overflow-scrolling:touch;}",
    ".pd-tab{flex:0 0 auto;border:1px solid #232d45;background:#111827;color:#8ea0bf;padding:8px 16px;border-radius:999px;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap;}",
    ".pd-tab.active{background:linear-gradient(135deg,#3b82f6,#6366f1);border-color:transparent;color:#fff;}",
    ".pd-pane{display:none;}",
    ".pd-pane.active{display:block;}",
    ".pd-tabhint{background:linear-gradient(160deg,#16203a,#111827);border:1px solid #263352;border-radius:10px;padding:9px 14px;font-size:13px;color:#aebbd6;margin-bottom:12px;}",
    ".pd-toggle{display:inline-flex;align-items:center;gap:6px;background:#131a2b;border:1px solid #232d45;border-radius:999px;padding:5px 12px;font-size:12px;font-weight:700;color:#8ea0bf;cursor:pointer;user-select:none;}",
    ".pd-toggle input{accent-color:#3b82f6;cursor:pointer;margin:0;}",
    ".pd-cost-warn{background:rgba(255,170,60,.12);color:#ffaa3c;border:1px solid rgba(255,170,60,.35);border-radius:8px;padding:6px 10px;font-size:12px;margin-bottom:8px;}",
    ".pd-light-big{font-size:22px;font-weight:800;}",
    ".pd-light-note{font-size:13px;color:#b9c6dd;line-height:1.8;margin-top:6px;}",
    ".pd-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:12px;margin-bottom:14px;}",
    ".pd-kpi{background:#111827;border:1px solid #1f2a44;border-radius:14px;padding:14px 16px;}",
    ".pd-kpi-label{font-size:12px;color:#7c8db0;}",
    ".pd-kpi-value{font-size:23px;font-weight:800;margin-top:4px;color:#fff;}",
    ".pd-kpi-sub{font-size:12px;margin-top:4px;color:#7c8db0;}",
    ".pd-kpi-pct{font-size:13px;font-weight:700;opacity:.9;margin-left:3px;}",
    ".up{color:#ff5c5c;}.down{color:#2fd18a;}.muted{color:#7c8db0;}",
    ".pd-grid{display:grid;gap:14px;}",
    ".pd-grid-2{grid-template-columns:1fr 1fr;}",
    ".pd-card{background:#111827;border:1px solid #1f2a44;border-radius:14px;padding:16px;margin-bottom:14px;}",
    ".pd-card-title{font-size:14px;font-weight:800;color:#cdd8ec;margin-bottom:10px;}",
    ".pd-card-title-row{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;flex-wrap:wrap;}",
    ".pd-chartbox{position:relative;height:260px;}",
    ".pd-chartbox.pd-tall{height:320px;}",
    ".pd-chartbox canvas{position:absolute;left:0;top:0;}",
    ".pd-rangebar{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:14px;}",
    ".pd-insights{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;}",
    ".pd-insight{background:linear-gradient(160deg,#131c30,#0f1626);border:1px solid #223052;border-radius:12px;padding:14px;font-size:13px;line-height:1.7;color:#b9c6dd;}",
    ".pd-insight b{color:#fff;}",
    ".pd-events{display:flex;flex-direction:column;gap:10px;}",
    ".pd-event{display:flex;gap:12px;align-items:flex-start;background:#0f1626;border:1px solid #223052;border-radius:10px;padding:10px 12px;}",
    ".pd-event-date{min-width:76px;font-size:12px;color:#7c8db0;font-weight:700;padding-top:2px;}",
    ".pd-event-body{font-size:13px;color:#cdd8ec;}",
    ".pd-event-tag{font-size:11px;padding:2px 8px;border-radius:999px;background:#1c2436;color:#8ea0bf;margin-left:8px;}",
    ".pd-event-note{font-size:12px;color:#7c8db0;margin-top:2px;}",
    ".pd-table{width:100%;border-collapse:collapse;font-size:13px;}",
    ".pd-table th{text-align:left;color:#7c8db0;font-weight:700;padding:8px 10px;border-bottom:1px solid #223052;cursor:pointer;white-space:nowrap;}",
    ".pd-table td{padding:8px 10px;border-bottom:1px solid #1a2337;white-space:nowrap;}",
    ".pd-sparks{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;}",
    ".pd-spark{background:#0f1626;border:1px solid #223052;border-radius:10px;padding:10px 12px;}",
    ".pd-spark-head{display:flex;justify-content:space-between;align-items:center;gap:6px;}",
    ".pd-spark-name{font-size:13px;font-weight:800;color:#fff;}",
    ".pd-spark-sub{font-size:12px;color:#7c8db0;margin-top:4px;}",
    ".pd-tag{font-size:11px;font-weight:800;padding:2px 8px;border-radius:6px;}",
    ".pd-tag-up{background:rgba(255,92,92,.15);color:#ff5c5c;}",
    ".pd-tag-down{background:rgba(47,209,138,.15);color:#2fd18a;}",
    ".pd-tag-muted{background:#1c2436;color:#8ea0bf;}",
    ".pd-cal{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;}",
    ".pd-cal-head{font-size:12px;color:#7c8db0;text-align:center;font-weight:700;padding:4px 0;}",
    ".pd-cell{background:#0f1626;border:1px solid #1a2337;border-radius:8px;min-height:64px;padding:6px;font-size:12px;}",
    ".pd-cell .d{color:#7c8db0;font-size:11px;}",
    ".pd-cell .amt{font-weight:800;margin-top:2px;}",
    ".pd-cell .pct{font-size:11px;}",
    ".pd-cell.empty{opacity:.35;}",
    ".pd-weeksum{background:#131c30;border:1px solid #223052;border-radius:8px;min-height:64px;padding:6px;font-size:12px;}",
    ".pd-weeksum .d{color:#7c8db0;font-size:11px;}",
    ".pd-monthnav{display:flex;align-items:center;gap:8px;}",
    ".pd-monthnav button{background:#1c2436;border:none;color:#e5eaf3;border-radius:6px;width:28px;height:28px;cursor:pointer;font-size:12px;}",
    ".pd-monthnav span{font-size:13px;font-weight:800;color:#fff;min-width:88px;text-align:center;}",
    ".pd-modal{position:fixed;left:0;top:0;right:0;bottom:0;background:rgba(4,8,18,.72);z-index:999;display:flex;align-items:flex-start;justify-content:center;padding:24px 12px;overflow:auto;}",
    ".pd-modal-panel{background:#111827;border:1px solid #223052;border-radius:14px;width:100%;max-width:760px;padding:18px;}",
    ".pd-modal-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;font-weight:800;color:#fff;}",
    ".pd-modal-head button{background:#1c2436;border:none;color:#e5eaf3;border-radius:6px;width:28px;height:28px;cursor:pointer;}",
    ".pd-form{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;}",
    ".pd-form input,.pd-form select{background:#0f1626;border:1px solid #223052;color:#e5eaf3;border-radius:8px;padding:8px 10px;font-size:13px;}",
    ".pd-form input{width:132px;}",
    ".pd-import textarea{width:100%;background:#0f1626;border:1px solid #223052;color:#e5eaf3;border-radius:8px;padding:8px;font-size:12px;font-family:inherit;box-sizing:border-box;}",
    ".pd-hint{font-size:12px;color:#7c8db0;margin-bottom:6px;}",
    ".pd-holdlist{margin-top:12px;max-height:300px;overflow:auto;}",
    ".pd-hold{display:flex;align-items:center;gap:8px;padding:8px 6px;border-bottom:1px solid #1a2337;font-size:13px;flex-wrap:wrap;}",
    ".pd-hold .grow{flex:1;min-width:120px;}",
    ".pd-mkt{font-size:11px;font-weight:800;padding:2px 7px;border-radius:6px;}",
    ".pd-mkt-tw{background:rgba(59,130,246,.18);color:#7fb1ff;}",
    ".pd-mkt-us{background:rgba(47,209,138,.15);color:#2fd18a;}",
    ".pd-note{font-size:12px;color:#7c8db0;line-height:1.9;}",
    ".pd-fallback{display:flex;align-items:center;justify-content:center;height:100%;color:#7c8db0;font-size:13px;}",
    "@media (max-width:820px){.pd-grid-2{grid-template-columns:1fr;}.pd-cal{gap:4px;}.pd-cell{min-height:58px;padding:4px;}.pd-kpi-value{font-size:20px;}}"
  ];
  var styleEl = document.createElement("style");
  styleEl.textContent = CSS_LINES.join(NL);
  document.head.appendChild(styleEl);

  /* ---------------- 工具 ---------------- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashCode(s) {
    var h = 2166136261; s = String(s);
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function esc(s) {
    return String(s == null ? "" : s)
      .split("&").join("&amp;")
      .split("<").join("&lt;")
      .split(">").join("&gt;")
      .split(String.fromCharCode(34)).join("&quot;");
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function thou(n) {
    n = Math.round(Math.abs(n)).toString();
    var out = "";
    while (n.length > 3) { out = "," + n.slice(-3) + out; n = n.slice(0, -3); }
    return n + out;
  }
  function fmtMoney(v, opts) {
    var sign = v < 0 ? "-" : (opts && opts.forceSign && v > 0 ? "+" : "");
    var sym = state.currency === "USD" ? "US$" : "NT$";
    return sign + sym + thou(v);
  }
  function fmtPct(v, opts) {
    var s = String(Math.round(v * 100) / 100);
    var sign = v < 0 ? "" : (opts && opts.forceSign ? "+" : "");
    return sign + s + "%";
  }
  function pctCls(v) { return v > 0 ? "up" : (v < 0 ? "down" : "muted"); }
  function dv(v) { return state.currency === "USD" ? v / FX : v; } /* TWD -> 顯示幣別 */

  var C_UP = "#ff5c5c", C_DOWN = "#2fd18a", C_ACC = "#5b8cff", C_WARN = "#ffaa3c", C_MUT = "#8ea0bf";

  /* =============================================================
     示範資料層（Mock）— 之後以真實 market_data.js 取代此區即可
     ============================================================= */
  var FX = 31.5;          /* 示範匯率 USD/TWD */
  var N_DAYS = 400;       /* 內建 400 個交易日歷史 */
  var RANGES = {
    w: { label: "一週", td: 5 },
    m: { label: "一月", td: 21 },
    q: { label: "一季", td: 63 },
    y: { label: "一年", td: 244 }
  };

  /* 報價與基本面示範資料（price/dayPct 為「今日」快照） */
  var QUOTES = {
    "0050": { price: 158.4, dayPct: 0.85, sector: "大盤ETF", isEtf: true, beta: 0.98, divMonths: [1, 7] },
    "2330": { price: 1245, dayPct: 1.62, sector: "半導體", beta: 1.15, divMonths: [1, 4, 7, 10] },
    "2454": { price: 1285, dayPct: -0.92, sector: "半導體", beta: 1.1, divMonths: [1, 7] },
    "0056": { price: 42.1, dayPct: 0.42, sector: "高股息ETF", isEtf: true, beta: 0.85, divMonths: [2, 5, 8, 11] },
    "2884": { price: 29.8, dayPct: 0.21, sector: "金融", beta: 0.75, divMonths: [7] },
    "00878": { price: 19.4, dayPct: 0.31, sector: "高股息ETF", isEtf: true, beta: 0.8, divMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
    "2603": { price: 168.0, dayPct: -1.24, sector: "航運", beta: 1.35, divMonths: [1, 7] },
    "AAPL": { price: 224.5, dayPct: 0.62, sector: "科技", beta: 1.05 },
    "MSFT": { price: 432.2, dayPct: -0.51, sector: "科技", beta: 0.95 },
    "NVDA": { price: 138.7, dayPct: 2.41, sector: "半導體", beta: 1.6 },
    "VOO": { price: 538.9, dayPct: 0.33, sector: "大盤ETF", isEtf: true, beta: 1.0 },
    "TSM": { price: 187.3, dayPct: 1.48, sector: "半導體", beta: 1.15 },
    "KO": { price: 62.4, dayPct: 0.12, sector: "消費", beta: 0.55 }
  };

  var SEED_HOLDINGS = [
    { market: "TW", symbol: "0050", name: "元大台灣50", shares: 300, avgCost: 142.0, divEst: 3.5 },
    { market: "TW", symbol: "2330", name: "台積電", shares: 30, avgCost: 1080, divEst: 13.0 },
    { market: "TW", symbol: "2454", name: "聯發科", shares: 10, avgCost: 1160, divEst: 42.0 },
    { market: "TW", symbol: "0056", name: "元大高股息", shares: 200, avgCost: 39.2, divEst: 1.9 },
    { market: "TW", symbol: "2884", name: "玉山金", shares: 500, avgCost: 28.1, divEst: 0.88 },
    { market: "TW", symbol: "00878", name: "國泰永續高股息", shares: 300, avgCost: 18.1, divEst: 0.9 },
    { market: "TW", symbol: "2603", name: "長榮", shares: 20, avgCost: 152, divEst: 12.0 },
    { market: "US", symbol: "AAPL", name: "蘋果", shares: 3, avgCost: 172, divEst: 1.0 },
    { market: "US", symbol: "MSFT", name: "微軟", shares: 2, avgCost: 402, divEst: 3.32 },
    { market: "US", symbol: "NVDA", name: "輝達", shares: 5, avgCost: 96, divEst: 0.04 },
    { market: "US", symbol: "VOO", name: "先鋒標普500", shares: 2, avgCost: 470, divEst: 6.5 },
    { market: "US", symbol: "TSM", name: "台積電ADR", shares: 1, avgCost: 150, divEst: 2.0 },
    { market: "US", symbol: "KO", name: "可口可樂", shares: 5, avgCost: 58, divEst: 1.94 }
  ];

  /* ETF 穿透持股權重（示範） */
  var ETF_WEIGHTS = {
    "0050": { "2330": 0.54, "2454": 0.045, "2308": 0.03, "2882": 0.025, "3481": 0.02, "2603": 0.012 },
    "0056": { "2884": 0.055, "1215": 0.05, "2603": 0.04, "2882": 0.035, "2301": 0.03, "3264": 0.025 },
    "00878": { "2330": 0.048, "2884": 0.035, "1215": 0.03, "2603": 0.028, "2882": 0.025, "2454": 0.02 },
    "VOO": { "AAPL": 0.065, "MSFT": 0.06, "NVDA": 0.05, "AMZN": 0.035, "GOOGL": 0.03, "KO": 0.004 }
  };
  var SYM_NAMES = {
    "2308": "台達電", "2882": "國泰金", "3481": "群創", "1215": "卜蜂",
    "2301": "光寶科", "3264": "欣銓", "AMZN": "亞馬遜", "GOOGL": "谷歌"
  };

  /* 月營收基準值（億元），無資料的標的會用種子隨機產生 */
  var REV_BASE = { "2330": 2900, "2454": 480, "2884": 78, "2603": 320, "2882": 55, "1215": 9.5 };

  /* 近期事件（offset 天數相對今日） */
  var EVENTS = [
    { offset: -2, tag: "總經", title: "美國 CPI 公布", note: "核心 CPI 年增 2.9%，市場解讀偏鴿" },
    { offset: -1, tag: "除息", title: "00878 月配息入帳", note: "每受益權 0.09 元，已入帳" },
    { offset: 3, tag: "法說", title: "台積電法說會", note: "關注先進製程產能與明年資本支出指引" },
    { offset: 6, tag: "經濟", title: "FOMC 利率決議", note: "期貨市場定價暫停降息機率 82%" },
    { offset: 11, tag: "除息", title: "0056 配息發放", note: "預估每受益權 0.55 元" },
    { offset: 18, tag: "權益", title: "玉山金股東會紀念品領取", note: "持有一股即可領取，記得帶存摺" }
  ];

  function buildDates(count) {
    var out = [];
    var d = new Date(); d.setHours(0, 0, 0, 0);
    while (out.length < count) {
      var wd = d.getDay();
      if (wd !== 0 && wd !== 6) { out.unshift(new Date(d.getTime())); }
      d.setDate(d.getDate() - 1);
    }
    return out;
  }
  var DATES = buildDates(N_DAYS);

  var HIST = {};
  function hist(symbol, lastPrice, dayPct) {
    if (!HIST[symbol]) {
      var rng = mulberry32(hashCode("px:" + symbol));
      var vol = 0.012 + rng() * 0.014;
      var drift = -0.0006 + rng() * 0.0014; /* 約半數標的現價低於其高點，讓高點百分比擬真 */
      var p = new Array(N_DAYS);
      p[N_DAYS - 1] = lastPrice;
      if (N_DAYS > 1) { p[N_DAYS - 2] = lastPrice / (1 + dayPct / 100); }
      for (var k = N_DAYS - 2; k >= 1; k--) {
        var r = drift + (rng() + rng() + rng() - 1.5) * vol;
        p[k - 1] = p[k] / (1 + r);
      }
      HIST[symbol] = p;
    }
    return HIST[symbol];
  }

  var BENCH = {};
  var BENCH_META = { TAIEX: { label: "加權指數" }, B0050: { label: "0050" }, SP500: { label: "S&P 500" } };
  function benchSeries(key) {
    if (!BENCH[key]) {
      var rng = mulberry32(hashCode("bench:" + key));
      var vol = key === "SP500" ? 0.010 : 0.011;
      var arr = new Array(N_DAYS);
      var v = 100;
      for (var i = 0; i < N_DAYS; i++) {
        v = v * (1 + 0.0004 + (rng() + rng() + rng() - 1.5) * vol);
        arr[i] = v;
      }
      BENCH[key] = arr;
    }
    return BENCH[key];
  }

  /* ---------------- 大盤溫度（Mock 示範資料，待接真實盤後 API） ---------------- */
  var MARKET = null;
  function marketData() {
    if (MARKET) { return MARKET; }
    var rng = mulberry32(hashCode("market:mock"));
    var taiex = new Array(N_DAYS), tpex = new Array(N_DAYS), margin = new Array(N_DAYS);
    var t = 22500, x = 245, mr = 168;
    for (var i = 0; i < N_DAYS; i++) {
      var r1 = (rng() + rng() + rng() - 1.5) * 0.011 + 0.0004;
      var r2 = (rng() + rng() + rng() - 1.5) * 0.013 + 0.0005;
      t = Math.max(8000, t * (1 + r1));
      x = Math.max(60, x * (1 + r2));
      mr = clamp(mr + (rng() - 0.48) * 2.2, 128, 185);
      taiex[i] = Math.round(t * 10) / 10;
      tpex[i] = Math.round(x * 100) / 100;
      margin[i] = Math.round(mr * 10) / 10;
    }
    var inst = [];
    for (var j = 0; j < 30; j++) {
      var d = DATES[N_DAYS - 30 + j];
      inst.push({
        date: (d.getMonth() + 1) + "/" + d.getDate(),
        foreign: Math.round((rng() * 420 - 210) * 10) / 10,
        trust: Math.round((rng() * 90 - 40) * 10) / 10,
        dealer: Math.round((rng() * 70 - 32) * 10) / 10
      });
    }
    MARKET = { taiex: taiex, tpex: tpex, margin: margin, institutions: inst };
    return MARKET;
  }
  function marketSignal() {
    var mk = marketData();
    var ma20 = 0;
    for (var i = N_DAYS - 20; i < N_DAYS; i++) { ma20 += mk.taiex[i]; }
    ma20 = ma20 / 20;
    var last = mk.taiex[N_DAYS - 1];
    var above = last >= ma20;
    var mLast = mk.margin[N_DAYS - 1];
    var three = 0;
    mk.institutions.slice(-3).forEach(function (r) { three += r.foreign + r.trust + r.dealer; });
    three = Math.round(three * 10) / 10;
    var score = (above ? 1 : -1) + (mLast >= 165 ? 1 : (mLast >= 150 ? 0 : -1)) + (three > 0 ? 1 : (three < -150 ? -1 : 0));
    var light, color, note;
    if (score >= 2) {
      light = "🟢 綠燈（市場偏多）"; color = C_DOWN;
      note = "大盤站在 20 日均線之上，融資維持率安全，法人近期偏買。氣氛偏多，照自己的節奏追蹤就好，不必急著動作。";
    } else if (score >= 0) {
      light = "🟡 黃燈（中性觀望）"; color = C_WARN;
      note = "大盤位置、融資維持率、法人動向沒有一致方向。建議先觀望，等訊號更清楚再說。";
    } else {
      light = "🔴 紅燈（市場警戒）"; color = C_UP;
      note = "大盤轉弱或融資維持率接近警戒區，法人偏賣。市場氣氛偏空，留意大跌與追繳風險，現金留多一點。";
    }
    var marginNote = mLast < 150
      ? "⚠️ 融資維持率 " + mLast + "%，已低於 150% 警戒線。"
      : (mLast < 165 ? "融資維持率 " + mLast + "%，在 150%～165% 觀察區。" : "融資維持率 " + mLast + "%，高於 165% 安全區。");
    return { light: light, color: color, note: note, marginNote: marginNote, above: above, ma20: Math.round(ma20), three: three, margin: mLast };
  }

  /* =============================================================
     狀態與資料層（window.PortfolioData）
     ============================================================= */
  var LS_KEY = "dagoo_portfolio";
  var state = {
    holdings: [],
    currency: "TWD",
    hideOneShare: false,
    range: "m",
    bench: "TAIEX",
    revSym: null,
    calBase: null,
    sortKey: "q",
    sortDir: -1,
    tab: "overview",
    editing: -1
  };

  function sanitizeHoldings(arr) {
    var out = [];
    (Array.isArray(arr) ? arr : []).forEach(function (h) {
      if (!h || !h.symbol) { return; }
      out.push({
        market: h.market === "US" ? "US" : "TW",
        symbol: String(h.symbol).toUpperCase(),
        name: String(h.name || h.symbol),
        shares: Number(h.shares) || 0,
        avgCost: Number(h.avgCost) || 0,
        divEst: Number(h.divEst) || 0
      });
    });
    return out;
  }
  function seedHoldings() { return JSON.parse(JSON.stringify(SEED_HOLDINGS)); }
  function loadLocal() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (raw) {
        var obj = JSON.parse(raw);
        if (obj && Array.isArray(obj.holdings)) {
          state.holdings = sanitizeHoldings(obj.holdings);
          if (obj.settings && obj.settings.currency) { state.currency = obj.settings.currency === "USD" ? "USD" : "TWD"; }
          if (obj.settings && typeof obj.settings.hideOneShare === "boolean") { state.hideOneShare = obj.settings.hideOneShare; }
          return;
        }
      }
    } catch (e) { /* 讀取失敗就用示範資料 */ }
    state.holdings = seedHoldings();
  }
  function exportData() {
    return { holdings: JSON.parse(JSON.stringify(state.holdings)), settings: { currency: state.currency, hideOneShare: !!state.hideOneShare } };
  }
  function persist(skipCloud) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(exportData())); } catch (e) { /* 私密模式容錯 */ }
    if (!skipCloud && window.DagooCloud && window.DagooCloud.ready && window.DagooCloud.pushPortfolio) {
      window.DagooCloud.pushPortfolio(exportData());
    }
  }
  function applyRemote(data) {
    if (!data) { return; }
    var changed = false;
    if (Array.isArray(data.holdings)) { state.holdings = sanitizeHoldings(data.holdings); changed = true; }
    if (data.settings && data.settings.currency) {
      var c = data.settings.currency === "USD" ? "USD" : "TWD";
      if (c !== state.currency) { changed = true; }
      state.currency = c;
    }
    if (data.settings && typeof data.settings.hideOneShare === "boolean" && data.settings.hideOneShare !== state.hideOneShare) {
      state.hideOneShare = data.settings.hideOneShare;
      changed = true;
    }
    if (changed) {
      if (built) {
        document.querySelectorAll("#pd-cur .pd-chip").forEach(function (x) {
          x.classList.toggle("active", x.getAttribute("data-cur") === state.currency);
        });
        var tgl = document.getElementById("pd-hide1");
        if (tgl) { tgl.checked = !!state.hideOneShare; }
      }
      persist(true);
      renderAll();
    }
  }

  /* ---------------- 個股與組合運算（內部以 TWD 計算） ---------------- */
  function quoteOf(h) {
    var q = QUOTES[h.symbol];
    if (!q) {
      q = {
        price: Math.round((10 + mulberry32(hashCode("q:" + h.symbol))() * 390) * 100) / 100,
        dayPct: Math.round((mulberry32(hashCode("d:" + h.symbol))() * 6 - 3) * 100) / 100,
        sector: "其他", beta: 1, isEtf: false
      };
      QUOTES[h.symbol] = q;
    }
    return q;
  }
  function fxOf(h) { return h.market === "US" ? FX : 1; }
  function valueOf(h) { return h.shares * quoteOf(h).price * fxOf(h); }
  function costOf(h) { return h.shares * h.avgCost * fxOf(h); }
  function dayPnlOf(h) {
    var q = quoteOf(h);
    var prev = q.price / (1 + q.dayPct / 100);
    return h.shares * (q.price - prev) * fxOf(h);
  }

  var sigCache = null, seriesCache = null;
  function holdingsSig() {
    return (state.hideOneShare ? "H1|" : "") + state.holdings.map(function (h) {
      return h.market + ":" + h.symbol + ":" + h.shares + ":" + h.avgCost + ":" + h.divEst;
    }).join("|");
  }
  /* 「隱藏 1 股零股」開關：回傳過濾後的持股清單（全計算管線統一使用） */
  function viewHoldings() {
    return state.hideOneShare ? state.holdings.filter(function (h) { return h.shares !== 1; }) : state.holdings;
  }
  function buildSeries() {
    var vals = new Array(N_DAYS), twv = new Array(N_DAYS), usv = new Array(N_DAYS);
    for (var i = 0; i < N_DAYS; i++) { vals[i] = 0; twv[i] = 0; usv[i] = 0; }
    viewHoldings().forEach(function (h) {
      var p = hist(h.symbol, quoteOf(h).price, quoteOf(h).dayPct);
      var f = fxOf(h);
      for (var i2 = 0; i2 < N_DAYS; i2++) {
        var v = h.shares * p[i2] * f;
        vals[i2] += v;
        if (h.market === "TW") { twv[i2] += v; } else { usv[i2] += v; }
      }
    });
    var cost = 0;
    viewHoldings().forEach(function (h) { cost += costOf(h); });
    return { vals: vals, twv: twv, usv: usv, cost: cost };
  }
  function series() {
    var sig = holdingsSig();
    if (sig !== sigCache || !seriesCache) { seriesCache = buildSeries(); sigCache = sig; }
    return seriesCache;
  }
  function sliceRange() {
    if (state.range === "ytd") {
      var y = DATES[N_DAYS - 1].getFullYear();
      for (var i = 0; i < N_DAYS; i++) { if (DATES[i].getFullYear() === y) { return { from: i }; } }
      return { from: N_DAYS - RANGES.y.td };
    }
    return { from: N_DAYS - RANGES[state.range].td };
  }
  function periodData() {
    var s = series();
    var from = sliceRange().from;
    var dates = DATES.slice(from);
    var vals = s.vals.slice(from);
    var daily = vals.map(function (v, i) { return i === 0 ? 0 : v - vals[i - 1]; });
    var cum = vals.map(function (v) { return v - s.cost; });
    var roi = vals.map(function (v) { return (s.cost > 0 && vals[0] > 0) ? ((v / vals[0]) - 1) * 100 : 0; });
    var b = benchSeries(state.bench).slice(from);
    var broi = b.map(function (v) { return (v / b[0] - 1) * 100; });
    var w = s.vals.slice(Math.max(0, N_DAYS - 244));
    var high = w.length ? Math.max.apply(null, w) : 0;
    var cur = s.vals[N_DAYS - 1];
    var prev = s.vals[N_DAYS - 2] || cur;
    return {
      dates: dates, vals: vals, daily: daily, cum: cum, roi: roi, broi: broi,
      cost: s.cost, twv: s.twv.slice(from), usv: s.usv.slice(from),
      high52: high, cur: cur, prev: prev
    };
  }
  function attribution() {
    return viewHoldings().map(function (h) {
      return { symbol: h.symbol, label: h.name, market: h.market, pnl: dayPnlOf(h), pct: quoteOf(h).dayPct, value: valueOf(h) };
    }).sort(function (a, b) { return b.pnl - a.pnl; });
  }

  /* ---------------- 股利（示範排程） ---------------- */
  function dividendInfo() {
    var now = new Date();
    var buckets = {};
    var paidTotal = 0, estTotal = 0;
    viewHoldings().forEach(function (h) {
      var est = h.shares * h.divEst * fxOf(h);
      if (!(est > 0)) { return; }
      estTotal += est;
      var months = quoteOf(h).divMonths || (h.market === "US" ? [3, 6, 9, 12] : [7]);
      var occ = [];
      for (var i = 0; i < 12; i++) {
        var d = new Date(now.getFullYear(), now.getMonth() + i, 1);
        if (months.indexOf(d.getMonth() + 1) >= 0) { occ.push(d); }
      }
      if (!occ.length) { return; }
      var per = est / occ.length;
      var rng = mulberry32(hashCode("div:" + h.symbol));
      var paidCount = Math.min(occ.length, Math.round(occ.length * (0.25 + rng() * 0.5)));
      paidTotal += per * paidCount;
      occ.forEach(function (d2, i2) {
        var key = d2.getFullYear() + "/" + (d2.getMonth() + 1);
        if (!buckets[key]) { buckets[key] = { paid: 0, est: 0, sort: d2.getTime() }; }
        if (i2 < paidCount) { buckets[key].paid += per; } else { buckets[key].est += per; }
      });
    });
    var keys = Object.keys(buckets).sort(function (a, b) { return buckets[a].sort - buckets[b].sort; });
    return { buckets: buckets, keys: keys, paidTotal: paidTotal, estTotal: estTotal };
  }

  /* ---------------- 月營收（示範） ---------------- */
  function revenue13(symbol) {
    var base = REV_BASE[symbol];
    if (!base) { base = Math.round((5 + mulberry32(hashCode("rev:" + symbol))() * 120) * 10) / 10; }
    var rng = mulberry32(hashCode("rev:" + symbol));
    var vals = [];
    for (var i = 0; i < 25; i++) {
      var season = 1 + 0.10 * Math.sin((i % 12) / 12 * Math.PI * 2);
      vals.push(base * (1 + (rng() - 0.35) * 0.10) * season * (1 + 0.004 * i));
    }
    var out = [];
    var today = DATES[N_DAYS - 1];
    for (var j = 12; j < 25; j++) {
      var mi = new Date(today.getFullYear(), today.getMonth() - (24 - j), 1);
      out.push({
        label: mi.getFullYear() + "/" + pad2(mi.getMonth() + 1),
        v: Math.round(vals[j] * 10) / 10,
        yoy: Math.round((vals[j] / vals[j - 12] - 1) * 1000) / 10
      });
    }
    return out;
  }

  /* ---------------- 穿透 ETF / 壓力測試 / 集中度 / 產業 ---------------- */
  function uName(u) {
    if (SYM_NAMES[u]) { return SYM_NAMES[u]; }
    var hit = state.holdings.filter(function (x) { return x.symbol === u; })[0];
    return hit ? hit.name : u;
  }
  function lookThrough() {
    var direct = {}, viaE = {};
    viewHoldings().forEach(function (h) {
      var q = quoteOf(h);
      var v = valueOf(h);
      if (q.isEtf) {
        var w = ETF_WEIGHTS[h.symbol] || {};
        Object.keys(w).forEach(function (u) { viaE[u] = (viaE[u] || 0) + v * w[u]; });
      } else {
        direct[h.symbol] = (direct[h.symbol] || 0) + v;
      }
    });
    var rows = Object.keys(direct).map(function (u) {
      return { u: u, name: uName(u), direct: direct[u], via: viaE[u] || 0, total: direct[u] + (viaE[u] || 0) };
    });
    Object.keys(viaE).forEach(function (u) {
      if (direct[u]) { return; }
      rows.push({ u: u, name: uName(u), direct: 0, via: viaE[u], total: viaE[u] });
    });
    rows.sort(function (a, b) { return b.total - a.total; });
    return rows.slice(0, 8);
  }
  function stress() {
    var s = series();
    var tw = s.twv[N_DAYS - 1], us = s.usv[N_DAYS - 1];
    return [
      { label: "加權指數 -5%", impact: -tw * 0.05 * 1.05 },
      { label: "S&P 500 -5%", impact: -us * 0.05 },
      { label: "台美同時 -5%", impact: -(tw * 0.05 * 1.05 + us * 0.05) },
      { label: "新台幣升值 1 元", impact: -us / FX }
    ];
  }
  function concentration() {
    var rows = viewHoldings().map(function (h) { return { h: h, v: valueOf(h) }; })
      .sort(function (a, b) { return b.v - a.v; });
    var total = rows.reduce(function (a, r) { return a + r.v; }, 0);
    var top = rows.slice(0, 3).map(function (r) {
      return { name: r.h.name, v: r.v, pct: total > 0 ? (r.v / total) * 100 : 0 };
    });
    var topPct = top.reduce(function (a, t) { return a + t.pct; }, 0);
    return { top: top, topPct: topPct, total: total };
  }
  function sectors() {
    var m = {}, total = 0;
    viewHoldings().forEach(function (h) {
      var q = quoteOf(h);
      var v = valueOf(h);
      total += v;
      var sk = q.sector || "其他";
      m[sk] = (m[sk] || 0) + v;
    });
    return Object.keys(m).map(function (k) { return { name: k, v: m[k] }; })
      .sort(function (a, b) { return b.v - a.v; });
  }
  function radar() {
    var s = series();
    var total = s.vals[N_DAYS - 1] || 0;
    var vh = viewHoldings();
    var n = vh.length;
    var hhi = 1;
    if (total > 0) {
      hhi = vh.reduce(function (acc, h) { var x = valueOf(h) / total; return acc + x * x; }, 0);
    }
    var dispers = n === 0 ? 5 : clamp(Math.round(30 + n * 5 - hhi * 60), 5, 99);
    var div = dividendInfo();
    var yld = total > 0 ? (div.estTotal / total) * 100 : 0;
    var income = clamp(Math.round(yld * 18), 5, 99);
    var win = s.vals.slice(Math.max(0, N_DAYS - 64));
    var rets = [];
    for (var i = 1; i < win.length; i++) { if (win[i - 1] > 0) { rets.push(win[i] / win[i - 1] - 1); } }
    var mean = rets.length ? rets.reduce(function (a, b) { return a + b; }, 0) / rets.length : 0;
    var variance = rets.length ? rets.reduce(function (a, b) { return a + (b - mean) * (b - mean); }, 0) / rets.length : 0;
    var vol = Math.sqrt(variance) * Math.sqrt(252) * 100;
    var stable = clamp(Math.round(100 - vol * 2.6), 5, 99);
    var betaSum = vh.reduce(function (a, h) { return a + valueOf(h) * (quoteOf(h).beta || 1); }, 0);
    var beta = total > 0 ? betaSum / total : 1;
    var defend = clamp(Math.round(100 - beta * 30), 5, 99);
    var pick = 50;
    if (n > 0 && s.vals[N_DAYS - 244] > 0) {
      var roiP = (s.vals[N_DAYS - 1] / s.vals[N_DAYS - 244] - 1) * 100;
      var bT = benchSeries("TAIEX");
      var roiB = (bT[N_DAYS - 1] / bT[N_DAYS - 244] - 1) * 100;
      pick = clamp(Math.round(50 + (roiP - roiB) * 2.2), 5, 99);
    }
    return {
      labels: ["分散力", "收益力", "穩定力", "抗跌力", "選股力"],
      values: [dispers, income, stable, defend, pick],
      yld: yld, vol: vol, beta: beta, hhi: hhi
    };
  }

  /* ---------------- 日曆與表現 ---------------- */
  var dmCacheSig = null, dmCache = null;
  function dailyMap() {
    var sig = holdingsSig();
    if (dmCache && sig === dmCacheSig) { return dmCache; }
    var s = series();
    var m = {};
    for (var i = 1; i < N_DAYS; i++) {
      var d = DATES[i];
      var key = d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
      var pnl = s.vals[i] - s.vals[i - 1];
      m[key] = { pnl: pnl, pct: s.vals[i - 1] > 0 ? (pnl / s.vals[i - 1]) * 100 : 0 };
    }
    dmCache = m; dmCacheSig = sig;
    return m;
  }
  function calendarMonth(y, mIdx) {
    var dm = dailyMap();
    var daysIn = new Date(y, mIdx + 1, 0).getDate();
    var weeks = [];
    var week = { days: [null, null, null, null, null], sum: 0 };
    for (var d2 = 1; d2 <= daysIn; d2++) {
      var wd = (new Date(y, mIdx, d2).getDay() + 6) % 7;
      if (wd < 5) {
        var key = y + "-" + pad2(mIdx + 1) + "-" + pad2(d2);
        var info = dm[key];
        week.days[wd] = { d: d2, pnl: info ? info.pnl : 0, pct: info ? info.pct : 0, has: !!info };
        if (info) { week.sum += info.pnl; }
      }
      if (wd === 4) { weeks.push(week); week = { days: [null, null, null, null, null], sum: 0 }; }
    }
    if (week.days.some(function (x) { return x; })) { weeks.push(week); }
    return { weeks: weeks };
  }
  function perfRows() {
    return viewHoldings().map(function (h) {
      var p = hist(h.symbol, quoteOf(h).price, quoteOf(h).dayPct);
      var qIdx = Math.max(0, N_DAYS - 63);
      return {
        h: h,
        dayPct: quoteOf(h).dayPct,
        qPct: p[qIdx] > 0 ? (p[p.length - 1] / p[qIdx] - 1) * 100 : 0,
        value: valueOf(h)
      };
    });
  }
  function sparkInfo(h) {
    var p = hist(h.symbol, quoteOf(h).price, quoteOf(h).dayPct);
    var win = p.slice(-60);
    var last = win[win.length - 1];
    var sma = 0;
    var w20 = win.slice(-20);
    w20.forEach(function (v) { sma += v; });
    sma = sma / (w20.length || 1);
    var high60 = Math.max.apply(null, win);
    var q = quoteOf(h);
    var tag, cls, note;
    if (q.dayPct >= 3) {
      tag = "急漲"; cls = "up";
      note = "單日大漲 " + fmtPct(q.dayPct, { forceSign: true }) + "，留意短線過熱";
    } else if (last < sma) {
      tag = "破線"; cls = "down";
      note = "股價跌破 20 日均線，短線趨勢轉弱";
    } else if (last <= high60 * 0.95) {
      tag = "回落"; cls = "muted";
      note = "自近期高點回落 " + fmtPct((last / high60 - 1) * 100) + "，可關注支撐";
    } else {
      tag = "持穩"; cls = "up";
      note = "站在 20 日均線之上整理，趨勢尚穩";
    }
    return { tag: tag, cls: cls, note: note, spark: win };
  }
  function insights() {
    var pd = periodData();
    var att = attribution();
    var dayPnl = pd.cur - pd.prev;
    var dayPct = pd.prev > 0 ? ((pd.cur / pd.prev) - 1) * 100 : 0;
    var b = benchSeries("TAIEX");
    var bPct = (b[N_DAYS - 1] / b[N_DAYS - 2] - 1) * 100;
    var lead = dayPct - bPct;
    var offHigh = pd.high52 > 0 ? ((pd.cur / pd.high52) - 1) * 100 : 0;
    var conc = concentration();
    var div = dividendInfo();
    var out = [];
    var t1 = att[0], t2 = att[1];
    if (t1) {
      var line = "今日焦點：<b>" + esc(t1.label) + "</b> " + (t1.pnl >= 0 ? "貢獻" : "拖累") + " <b>" + esc(fmtMoney(t1.pnl, { forceSign: true })) + "</b>";
      if (t2) { line += "；次要為 <b>" + esc(t2.label) + "</b> " + esc(fmtMoney(t2.pnl, { forceSign: true })); }
      line += "。";
      out.push(line);
    }
    out.push("資產現值 <b>" + esc(fmtMoney(dv(pd.cur))) + "</b>，距 52 週高點 <b>" + esc(fmtPct(offHigh)) + "</b>（高點 " + esc(fmtMoney(dv(pd.high52))) + "）。");
    out.push("今日投組 <b class='" + pctCls(dayPct) + "'>" + esc(fmtPct(dayPct, { forceSign: true })) + "</b>（" + esc(fmtMoney(dayPnl, { forceSign: true })) + "），" + (lead >= 0 ? "領先" : "落後") + "加權指數 <b>" + esc(fmtPct(Math.abs(lead))) + "</b>。");
    out.push("預估年化股利 <b>" + esc(fmtMoney(dv(div.estTotal))) + "</b>，近 12 個月已入帳 " + esc(fmtMoney(dv(div.paidTotal))) + "；前三大持股集中度 <b>" + esc(fmtPct(conc.topPct)) + "</b>。");
    return out;
  }

  /* 對外資料介面 */
  window.PortfolioData = {
    fx: FX,
    state: state,
    quotes: QUOTES,
    dates: DATES,
    loadLocal: loadLocal,
    export: exportData,
    applyRemote: applyRemote,
    persist: persist,
    quoteOf: quoteOf,
    valueOf: valueOf,
    costOf: costOf,
    dayPnlOf: dayPnlOf,
    series: series,
    periodData: periodData,
    attribution: attribution,
    dividendInfo: dividendInfo,
    revenue13: revenue13,
    lookThrough: lookThrough,
    stress: stress,
    concentration: concentration,
    sectors: sectors,
    radar: radar,
    calendarMonth: calendarMonth,
    perfRows: perfRows,
    sparkInfo: sparkInfo,
    insights: insights,
    market: marketData,
    marketSignal: marketSignal
  };

  /* =============================================================
     DOM 建構與渲染
     ============================================================= */
  var root = null, built = false, charts = {};

  function buildShell() {
    var lines = [
      "<div class='pd-inner'>",
      "<div class='pd-title-row'>",
      "<div><h1 class='pd-title'>台美股資產儀表板</h1><div class='pd-sub'>示範資料（Mock）・資料介面 window.PortfolioData・之後可無痛接上真實行情</div></div>",
      "<div class='pd-top-actions'>",
      "<span id='pf-sync-status' class='pd-badge pd-badge-gray'>本地模式</span>",
      "<div class='pd-chips' id='pd-cur'>",
      "<button data-cur='TWD' class='pd-chip active'>台幣</button>",
      "<button data-cur='USD' class='pd-chip'>美元</button>",
      "</div>",
      "<button id='pd-sync-inv' class='pd-btn'>📥 從紀念品庫存同步</button>",
      "<label class='pd-toggle' title='把只為了紀念品買的 1 股從儀表板計算中隱藏'><input type='checkbox' id='pd-hide1'>隱藏 1 股零股</label>",
      "<button id='pd-manage' class='pd-btn pd-btn-primary'>管理持股 / 匯入</button>",
      "</div></div>",
      "<div class='pd-tabs' id='pd-tabs'>",
      "<button data-tab='overview' class='pd-tab active'>總覽 & 趨勢</button>",
      "<button data-tab='attribution' class='pd-tab'>今日歸因 & 提醒</button>",
      "<button data-tab='fundamental' class='pd-tab'>基本面 & 股利</button>",
      "<button data-tab='health' class='pd-tab'>帳戶健檢 & 風險</button>",
      "<button data-tab='calendar' class='pd-tab'>報酬日曆 & 表現</button>",
      "<button data-tab='market' class='pd-tab'>大盤溫度</button>",
      "</div>",
      "<div id='pd-tab-overview' class='pd-pane active'>",
      "<div class='pd-tabhint'>💡 這頁看整體：先看「總資產市值」和「今日損益」就好（紅＝賺、綠＝賠）；圖表可用上方按鈕切換一週～一年。</div>",
      "<div class='pd-kpis' id='pd-ov-kpis'></div>",
      "<div class='pd-rangebar'>",
      "<div class='pd-chips' id='pd-range'>",
      "<button data-range='w' class='pd-chip'>一週</button>",
      "<button data-range='m' class='pd-chip active'>一月</button>",
      "<button data-range='q' class='pd-chip'>一季</button>",
      "<button data-range='ytd' class='pd-chip'>年初至今</button>",
      "<button data-range='y' class='pd-chip'>一年</button>",
      "</div>",
      "<div class='pd-chips' id='pd-bench'>",
      "<button data-bench='TAIEX' class='pd-chip active'>對標 加權指數</button>",
      "<button data-bench='B0050' class='pd-chip'>對標 0050</button>",
      "</div>",
      "</div>",
      "<div class='pd-grid pd-grid-2'>",
      "<div class='pd-card'><div class='pd-card-title'>資產走勢</div><div class='pd-chartbox'><canvas id='pd-ov-asset'></canvas></div></div>",
      "<div class='pd-card'><div class='pd-card-title'>累計損益與每日損益</div><div class='pd-chartbox'><canvas id='pd-ov-cum'></canvas></div></div>",
      "<div class='pd-card'><div class='pd-card-title'>投資報酬率曲線</div><div class='pd-chartbox'><canvas id='pd-ov-roi'></canvas></div></div>",
      "<div class='pd-card'><div class='pd-card-title'>今日持股漲跌比例</div><div class='pd-chartbox'><canvas id='pd-ov-updown'></canvas></div></div>",
      "</div>",
      "<div class='pd-insights' id='pd-ov-insights'></div>",
      "</div>",
      "<div id='pd-tab-attribution' class='pd-pane'>",
      "<div class='pd-tabhint'>💡 這頁回答「今天誰在賺、誰在賠」：長條越長＝影響越大；最下面是近期該留意的事件提醒。</div>",
      "<div class='pd-grid pd-grid-2' id='pd-at-focus'></div>",
      "<div class='pd-card'><div class='pd-card-title'>今日損益來源（紅＝賺・綠＝賠，由上到下排序）</div><div class='pd-chartbox pd-tall'><canvas id='pd-at-bar'></canvas></div></div>",
      "<div class='pd-card'><div class='pd-card-title'>近期事件與提醒</div><div id='pd-at-events' class='pd-events'></div></div>",
      "</div>",
      "<div id='pd-tab-fundamental' class='pd-pane'>",
      "<div class='pd-tabhint'>💡 這頁看公司體質：月營收連續成長＝生意變好；股利卡片告訴你一年大概能領多少現金、已經入帳多少。</div>",
      "<div class='pd-card'><div class='pd-card-title'>持股月營收與 YoY（億元）</div><div class='pd-chips' id='pd-fd-syms' style='margin-bottom:10px;'></div><div class='pd-chartbox pd-tall'><canvas id='pd-fd-rev'></canvas></div></div>",
      "<div class='pd-grid pd-grid-2'>",
      "<div class='pd-card' id='pd-fd-divcard'></div>",
      "<div class='pd-card'><div class='pd-card-title'>每月股利現金流（深色＝已入帳・淺色＝預估）</div><div class='pd-chartbox'><canvas id='pd-fd-div'></canvas></div></div>",
      "</div></div>",
      "<div id='pd-tab-health' class='pd-pane'>",
      "<div class='pd-tabhint'>💡 這頁幫投資組合做體檢：集中度太高＝雞蛋放在同一籃；壓力測試＝大盤大跌 5% 時你可能虧多少。</div>",
      "<div class='pd-grid pd-grid-2'>",
      "<div class='pd-card'><div class='pd-card-title'>穿透 ETF 後的真實持股（前 8 大）</div><div class='pd-chartbox pd-tall'><canvas id='pd-hl-look'></canvas></div></div>",
      "<div class='pd-card'><div class='pd-card-title'>大盤下跌壓力測試（預估資產影響）</div><div class='pd-chartbox pd-tall'><canvas id='pd-hl-stress'></canvas></div></div>",
      "<div class='pd-card'><div class='pd-card-title'>持股集中度（前三大占比）</div><div class='pd-chartbox'><canvas id='pd-hl-conc'></canvas></div></div>",
      "<div class='pd-card'><div class='pd-card-title'>產業配置</div><div class='pd-chartbox'><canvas id='pd-hl-sector'></canvas></div></div>",
      "</div>",
      "<div class='pd-grid pd-grid-2'>",
      "<div class='pd-card'><div class='pd-card-title'>投資五力雷達</div><div class='pd-chartbox pd-tall'><canvas id='pd-hl-radar'></canvas></div></div>",
      "<div class='pd-card' id='pd-hl-notes'></div>",
      "</div></div>",
      "<div id='pd-tab-calendar' class='pd-pane'>",
      "<div class='pd-tabhint'>💡 這頁用日曆看每天賺賠（紅＝賺、綠＝賠），最右欄是整週合計；下面表格點標題可以排序。</div>",
      "<div class='pd-card'><div class='pd-card-title-row'><div class='pd-card-title'>月度報酬日曆</div>",
      "<div class='pd-monthnav'><button id='pd-cal-prev'>◀</button><span id='pd-cal-label'></span><button id='pd-cal-next'>▶</button></div></div>",
      "<div id='pd-cal-grid'></div></div>",
      "<div class='pd-grid pd-grid-2'>",
      "<div class='pd-card'><div class='pd-card-title'>個股表現（點標題排序）</div><div id='pd-perf-table'></div></div>",
      "<div class='pd-card'><div class='pd-card-title'>股價位置與狀態（近 60 日）</div><div id='pd-sparks' class='pd-sparks'></div></div>",
      "</div></div>",
      "<div id='pd-tab-market' class='pd-pane'>",
      "<div class='pd-tabhint'>💡 這頁看市場冷熱：燈號＝現在的市場氛圍（🟢偏多、🟡觀望、🔴警戒）；融資維持率跌破 150% 時要特別小心斷頭賣壓。目前為示範資料。</div>",
      "<div class='pd-grid pd-grid-2'>",
      "<div class='pd-card' id='pd-mk-light'></div>",
      "<div class='pd-card'><div class='pd-card-title'>三大法人買賣超（近 30 日・億元）</div><div class='pd-chartbox pd-tall'><canvas id='pd-mk-inst'></canvas></div></div>",
      "</div>",
      "<div class='pd-grid pd-grid-2'>",
      "<div class='pd-card'><div class='pd-card-title'>加權指數 & 櫃買指數（近半年）</div><div class='pd-chartbox pd-tall'><canvas id='pd-mk-index'></canvas></div></div>",
      "<div class='pd-card'><div class='pd-card-title'>融資維持率走勢（165% 安全・150% 警戒・140% 危險）</div><div class='pd-chartbox pd-tall'><canvas id='pd-mk-margin'></canvas></div></div>",
      "</div></div>",
      "<div id='pd-modal' class='pd-modal' style='display:none;'>",
      "<div class='pd-modal-panel'>",
      "<div class='pd-modal-head'><div>管理台美股持股 / 匯入</div><button id='pd-modal-close'>✕</button></div>",
      "<div class='pd-form'>",
      "<select id='pd-f-market'><option value='TW'>台股</option><option value='US'>美股</option></select>",
      "<input id='pd-f-symbol' placeholder='股號（2330 / AAPL）'>",
      "<input id='pd-f-name' placeholder='股名'>",
      "<input id='pd-f-shares' type='number' min='0' placeholder='股數'>",
      "<input id='pd-f-cost' type='number' min='0' placeholder='平均成本'>",
      "<input id='pd-f-div' type='number' min='0' placeholder='預估年配息/股'>",
      "<button id='pd-f-add' class='pd-btn pd-btn-primary'>新增</button>",
      "<button id='pd-f-save' class='pd-btn' style='display:none;'>儲存修改</button>",
      "</div>",
      "<div class='pd-import'>",
      "<div class='pd-hint'>批次匯入：每行「市場,股號,股名,股數,平均成本,預估配息/股」（市場填 TW 或 US，可留空預設 TW）</div>",
      "<textarea id='pd-f-import' rows='3' placeholder='TW,2884,玉山金,500,27.5,0.88'></textarea>",
      "<button id='pd-f-import-btn' class='pd-btn' style='margin-top:8px;'>匯入</button>",
      "</div>",
      "<div id='pd-holdlist' class='pd-holdlist'></div>",
      "</div></div>",
      "</div>"
    ];
    root.innerHTML = lines.join(NL);
    if (!state.calBase) { var t = new Date(); state.calBase = new Date(t.getFullYear(), t.getMonth(), 1); }
    wire();
    built = true;
  }

  function wire() {
    document.getElementById("pd-hide1").checked = !!state.hideOneShare;
    document.getElementById("pd-hide1").addEventListener("change", function () {
      state.hideOneShare = this.checked;
      persist(false);
      renderAll();
    });
    document.getElementById("pd-sync-inv").addEventListener("click", syncFromInventory);
    document.getElementById("pd-tabs").addEventListener("click", function (e) {
      var b = e.target.closest("button[data-tab]");
      if (!b) { return; }
      document.querySelectorAll("#pd-tabs .pd-tab").forEach(function (x) { x.classList.remove("active"); });
      b.classList.add("active");
      document.querySelectorAll(".pd-pane").forEach(function (p) { p.classList.remove("active"); });
      document.getElementById("pd-tab-" + b.getAttribute("data-tab")).classList.add("active");
      renderTab(b.getAttribute("data-tab"));
    });
    document.getElementById("pd-cur").addEventListener("click", function (e) {
      var b = e.target.closest("button[data-cur]");
      if (!b) { return; }
      state.currency = b.getAttribute("data-cur");
      document.querySelectorAll("#pd-cur .pd-chip").forEach(function (x) { x.classList.toggle("active", x === b); });
      persist(false);
      renderAll();
    });
    document.getElementById("pd-range").addEventListener("click", function (e) {
      var b = e.target.closest("button[data-range]");
      if (!b) { return; }
      state.range = b.getAttribute("data-range");
      document.querySelectorAll("#pd-range .pd-chip").forEach(function (x) { x.classList.toggle("active", x === b); });
      renderTab("overview");
    });
    document.getElementById("pd-bench").addEventListener("click", function (e) {
      var b = e.target.closest("button[data-bench]");
      if (!b) { return; }
      state.bench = b.getAttribute("data-bench");
      document.querySelectorAll("#pd-bench .pd-chip").forEach(function (x) { x.classList.toggle("active", x === b); });
      renderTab("overview");
    });
    document.getElementById("pd-manage").addEventListener("click", openModal);
    document.getElementById("pd-modal-close").addEventListener("click", closeModal);
    document.getElementById("pd-modal").addEventListener("click", function (e) {
      if (e.target.id === "pd-modal") { closeModal(); }
    });
    document.getElementById("pd-f-add").addEventListener("click", addHolding);
    document.getElementById("pd-f-save").addEventListener("click", saveHolding);
    document.getElementById("pd-f-import-btn").addEventListener("click", importHoldings);
    document.getElementById("pd-holdlist").addEventListener("click", function (e) {
      var ed = e.target.closest("button[data-edit]");
      var del = e.target.closest("button[data-del]");
      if (ed) { startEdit(parseInt(ed.getAttribute("data-edit"), 10)); }
      if (del) {
        var i = parseInt(del.getAttribute("data-del"), 10);
        if (confirm("確定刪除「" + state.holdings[i].name + "」？")) {
          state.holdings.splice(i, 1);
          afterMutation();
        }
      }
    });
    document.getElementById("pd-fd-syms").addEventListener("click", function (e) {
      var b = e.target.closest("button[data-sym]");
      if (!b) { return; }
      state.revSym = b.getAttribute("data-sym");
      renderFundamental();
    });
    document.getElementById("pd-perf-table").addEventListener("click", function (e) {
      var th = e.target.closest("th[data-key]");
      if (!th) { return; }
      var k = th.getAttribute("data-key");
      if (state.sortKey === k) { state.sortDir = -state.sortDir; } else { state.sortKey = k; state.sortDir = -1; }
      renderPerfTable();
    });
    document.getElementById("pd-cal-prev").addEventListener("click", function () { shiftMonth(-1); });
    document.getElementById("pd-cal-next").addEventListener("click", function () { shiftMonth(1); });
  }

  /* ---------------- Chart.js helpers ---------------- */
  function themeCharts() {
    if (typeof Chart === "undefined" || Chart.__pdThemed) { return; }
    Chart.defaults.color = "#8ea0bf";
    Chart.defaults.borderColor = "rgba(148,163,184,0.12)";
    Chart.defaults.font.family = "Microsoft JhengHei, system-ui, sans-serif";
    Chart.__pdThemed = true;
  }
  function setFallback(box, text) {
    var wrap = box.parentNode;
    if (!wrap) { return; }
    var fb = wrap.querySelector(".pd-fallback");
    if (!fb) {
      fb = document.createElement("div");
      fb.className = "pd-fallback";
      wrap.appendChild(fb);
    }
    fb.textContent = text;
  }
  /* Chart.js 改為需要時才載入：避免 CDN 卡住時拖延整個 dashboard.js 的執行 */
  function loadChartLib(done) {
    if (typeof Chart !== "undefined") { done(true); return; }
    if (window.__pdChartFailed) { done(false); return; }
    if (window.__pdChartQueue) { window.__pdChartQueue.push(done); return; }
    window.__pdChartQueue = [done];
    var s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js";
    s.onload = function () {
      (window.__pdChartQueue || []).forEach(function (f) { f(true); });
      window.__pdChartQueue = null;
    };
    s.onerror = function () {
      window.__pdChartFailed = true;
      (window.__pdChartQueue || []).forEach(function (f) { f(false); });
      window.__pdChartQueue = null;
    };
    document.head.appendChild(s);
  }
  function mkChart(id, cfg) {
    var box = document.getElementById(id);
    if (!box) { return null; }
    if (typeof Chart === "undefined") {
      setFallback(box, window.__pdChartFailed ? "圖表庫載入失敗（CDN 不可達），卡片與表格仍可使用" : "圖表載入中…");
      return null;
    }
    var wrap2 = box.parentNode;
    if (wrap2) {
      var old = wrap2.querySelector(".pd-fallback");
      if (old && old.parentNode) { old.parentNode.removeChild(old); }
    }
    if (charts[id]) { charts[id].destroy(); delete charts[id]; }
    themeCharts();
    try {
      charts[id] = new Chart(box.getContext("2d"), cfg);
    } catch (err) {
      console.error("[dashboard] 圖表初始化失敗:", id, err);
      setFallback(box, "此圖表初始化失敗，其餘功能不受影響");
      return null;
    }
    return charts[id];
  }
  function moneyTick(v) {
    var x = dv(v);
    var s = state.currency === "USD" ? "US$" : "NT$";
    var a = Math.abs(x);
    var sign = x < 0 ? "-" : "";
    if (a >= 1e8) { return sign + s + (Math.round(a / 1e8 * 100) / 100) + "億"; }
    if (a >= 1e6) { return sign + s + (Math.round(a / 1e4 * 10) / 10) + "萬"; }
    if (a >= 1e4) { return sign + s + (Math.round(a / 1e4 * 100) / 100) + "萬"; }
    return sign + s + thou(a);
  }
  var TOOLTIP_MONEY = {
    callbacks: {
      label: function (ctx) {
        var p = ctx.parsed;
        var v = typeof p === "number" ? p : (p && p.y !== undefined && p.y !== null ? p.y : (p ? p.x : 0));
        var lbl = ctx.dataset.label ? ctx.dataset.label + ": " : "";
        return lbl + fmtMoney(dv(v), { forceSign: false });
      }
    }
  };

  /* ---------------- 分頁渲染調度 ---------------- */
  function renderTab(tab) {
    state.tab = tab;
    if (tab === "overview") { renderOverview(); }
    else if (tab === "attribution") { renderAttribution(); }
    else if (tab === "fundamental") { renderFundamental(); }
    else if (tab === "health") { renderHealth(); }
    else if (tab === "market") { renderMarket(); }
    else { renderCalendarTab(); }
  }
  function renderAll() {
    if (!built) { return; }
    renderTab(state.tab);
  }

  function kpiCard(label, valueHtml, subHtml) {
    return "<div class='pd-kpi'><div class='pd-kpi-label'>" + label + "</div><div class='pd-kpi-value'>" + valueHtml + "</div><div class='pd-kpi-sub'>" + subHtml + "</div></div>";
  }

  /* ---------------- 總覽 & 趨勢 ---------------- */
  function renderOverview() {
    var pd = periodData();
    var dayPnl = pd.cur - pd.prev;
    var dayPct = pd.prev > 0 ? ((pd.cur / pd.prev) - 1) * 100 : 0;
    var b = benchSeries("TAIEX");
    var bPct = (b[N_DAYS - 1] / b[N_DAYS - 2] - 1) * 100;
    var lead = dayPct - bPct;
    var att = attribution();
    var ups = att.filter(function (a) { return a.pct > 0; }).length;
    var downs = att.filter(function (a) { return a.pct < 0; }).length;
    var flat = att.length - ups - downs;
    var offHigh = pd.high52 > 0 ? ((pd.cur / pd.high52) - 1) * 100 : 0;
    document.getElementById("pd-ov-kpis").innerHTML =
      kpiCard("總資產市值", esc(fmtMoney(dv(pd.cur))),
        "距 52 週高點 <b class='" + pctCls(offHigh) + "'>" + esc(fmtPct(offHigh)) + "</b>・高點 " + esc(fmtMoney(dv(pd.high52)))) +
      kpiCard("今日損益", "<span class='" + pctCls(dayPnl) + "'>" + esc(fmtMoney(dayPnl, { forceSign: true })) + "<span class='pd-kpi-pct'>" + esc(fmtPct(dayPct, { forceSign: true })) + "</span></span>",
        "台股 " + esc(fmtMoney(dv(pd.twv[pd.twv.length - 1]))) + "・美股 " + esc(fmtMoney(dv(pd.usv[pd.usv.length - 1])))) +
      kpiCard("對比大盤（加權指數）", (lead >= 0 ? "<span class='up'>領先 " : "<span class='down'>落後 ") + esc(fmtPct(Math.abs(lead))) + "</span>",
        "投組 " + esc(fmtPct(dayPct, { forceSign: true })) + "・大盤 " + esc(fmtPct(bPct, { forceSign: true }))) +
      "<div class='pd-kpi'><div class='pd-kpi-label'>持股上漲比例</div><div style='display:flex;align-items:center;gap:12px;margin-top:4px;'><div style='position:relative;width:74px;height:74px;'><canvas id='pd-ov-updown'></canvas></div><div class='pd-kpi-sub'><b style='color:#fff;font-size:18px;'>" + ups + "</b> 檔上漲<br>" + downs + " 跌・" + flat + " 平</div></div></div>";
    mkChart("pd-ov-updown", {
      type: "doughnut",
      data: { labels: ["上漲", "下跌", "持平"], datasets: [{ data: [ups, downs, flat], backgroundColor: [C_UP, C_DOWN, "#33415c"], borderWidth: 0 }] },
      options: { cutout: "68%", maintainAspectRatio: false, plugins: { legend: { display: false } } }
    });
    var labels = pd.dates.map(function (d) { return (d.getMonth() + 1) + "/" + d.getDate(); });
    mkChart("pd-ov-asset", {
      type: "line",
      data: {
        labels: labels,
        datasets: [{
          label: "資產市值", data: pd.vals.map(dv), borderColor: C_ACC, backgroundColor: "rgba(91,140,255,0.14)",
          fill: true, tension: 0.25, pointRadius: 0, borderWidth: 2
        }]
      },
      options: {
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: { legend: { display: false }, tooltip: TOOLTIP_MONEY },
        scales: { x: { ticks: { maxTicksLimit: 8 } }, y: { ticks: { maxTicksLimit: 6, callback: moneyTick } } }
      }
    });
    var dailyColors = pd.daily.map(function (v) { return v >= 0 ? C_UP : C_DOWN; });
    mkChart("pd-ov-cum", {
      type: "bar",
      data: {
        labels: labels,
        datasets: [
          { type: "bar", label: "每日損益", data: pd.daily.map(dv), backgroundColor: dailyColors, yAxisID: "y1", borderWidth: 0 },
          { type: "line", label: "累計損益", data: pd.cum.map(dv), borderColor: "#ffd166", backgroundColor: "rgba(255,209,102,0.08)", fill: true, tension: 0.25, pointRadius: 0, borderWidth: 2, yAxisID: "y" }
        ]
      },
      options: {
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: { legend: { labels: { boxWidth: 12 } }, tooltip: TOOLTIP_MONEY },
        scales: {
          x: { ticks: { maxTicksLimit: 8 } },
          y: { ticks: { maxTicksLimit: 6, callback: moneyTick } },
          y1: { position: "right", grid: { drawOnChartArea: false }, ticks: { maxTicksLimit: 6, callback: moneyTick } }
        }
      }
    });
    var benchLabel = (BENCH_META[state.bench] || BENCH_META.TAIEX).label;
    mkChart("pd-ov-roi", {
      type: "line",
      data: {
        labels: labels,
        datasets: [
          { label: "本投組", data: pd.roi, borderColor: C_ACC, backgroundColor: "rgba(91,140,255,0.10)", fill: true, tension: 0.25, pointRadius: 0, borderWidth: 2 },
          { label: benchLabel, data: pd.broi, borderColor: C_MUT, borderDash: [6, 4], tension: 0.25, pointRadius: 0, borderWidth: 1.6 }
        ]
      },
      options: {
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: { legend: { labels: { boxWidth: 12 } } },
        scales: {
          x: { ticks: { maxTicksLimit: 8 } },
          y: { ticks: { callback: function (v) { return v + "%"; } } }
        }
      }
    });
    document.getElementById("pd-ov-insights").innerHTML =
      insights().map(function (t) { return "<div class='pd-insight'>" + t + "</div>"; }).join("");
  }

  /* ---------------- 今日歸因 & 提醒 ---------------- */
  function renderAttribution() {
    var att = attribution();
    var best = att[0], worst = att[att.length - 1];
    var focusHtml = "";
    if (best) {
      focusHtml += "<div class='pd-card'><div class='pd-card-title'>今日最大貢獻</div><div style='font-size:20px;font-weight:800;color:#fff;'>" + esc(best.label) + " <span class='up'>" + esc(fmtMoney(best.pnl, { forceSign: true })) + "</span></div><div class='pd-kpi-sub'>單日 " + esc(fmtPct(best.pct, { forceSign: true })) + "・持值 " + esc(fmtMoney(dv(best.value))) + "</div></div>";
    }
    if (worst && att.length > 1) {
      focusHtml += "<div class='pd-card'><div class='pd-card-title'>今日最大拖累</div><div style='font-size:20px;font-weight:800;color:#fff;'>" + esc(worst.label) + " <span class='down'>" + esc(fmtMoney(worst.pnl, { forceSign: true })) + "</span></div><div class='pd-kpi-sub'>單日 " + esc(fmtPct(worst.pct, { forceSign: true })) + "・持值 " + esc(fmtMoney(dv(worst.value))) + "</div></div>";
    }
    document.getElementById("pd-at-focus").innerHTML = focusHtml;
    var ordered = att.slice().sort(function (a, b) { return b.pnl - a.pnl; });
    mkChart("pd-at-bar", {
      type: "bar",
      data: {
        labels: ordered.map(function (a) { return a.label + "（" + a.symbol + "）"; }),
        datasets: [{
          label: "今日損益",
          data: ordered.map(function (a) { return dv(a.pnl); }),
          backgroundColor: ordered.map(function (a) { return a.pnl >= 0 ? C_UP : C_DOWN; }),
          borderWidth: 0
        }]
      },
      options: {
        indexAxis: "y",
        maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: TOOLTIP_MONEY },
        scales: { x: { ticks: { maxTicksLimit: 6, callback: moneyTick } } }
      }
    });
    var today = new Date();
    document.getElementById("pd-at-events").innerHTML = EVENTS.map(function (ev) {
      var d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + ev.offset);
      var dateStr = (d.getMonth() + 1) + "/" + d.getDate() + (ev.offset < 0 ? "（已過）" : "");
      return "<div class='pd-event'><div class='pd-event-date'>" + dateStr + "</div><div class='pd-event-body'>" + esc(ev.title) + "<span class='pd-event-tag'>" + esc(ev.tag) + "</span><div class='pd-event-note'>" + esc(ev.note) + "</div></div></div>";
    }).join("");
  }

  /* ---------------- 基本面 & 股利 ---------------- */
  function renderFundamental() {
    var twHeld = viewHoldings().filter(function (h) { return h.market === "TW"; });
    if (!state.revSym || !twHeld.some(function (h) { return h.symbol === state.revSym; })) {
      state.revSym = twHeld.length ? twHeld[0].symbol : null;
    }
    var chips = twHeld.map(function (h) {
      return "<button data-sym='" + esc(h.symbol) + "' class='pd-chip" + (h.symbol === state.revSym ? " active" : "") + "'>" + esc(h.symbol + " " + h.name) + "</button>";
    }).join("");
    document.getElementById("pd-fd-syms").innerHTML = chips;
    if (state.revSym) {
      var rows = revenue13(state.revSym);
      var hit = state.holdings.filter(function (h) { return h.symbol === state.revSym; })[0];
      var revTitle = state.revSym + " " + (hit ? hit.name : "");
      mkChart("pd-fd-rev", {
        type: "bar",
        data: {
          labels: rows.map(function (r) { return r.label; }),
          datasets: [
            { type: "line", label: "YoY（%）", data: rows.map(function (r) { return r.yoy; }), borderColor: C_WARN, backgroundColor: C_WARN, tension: 0.25, pointRadius: 2, borderWidth: 1.6, yAxisID: "y1" },
            { type: "bar", label: "月營收（億）", data: rows.map(function (r) { return r.v; }), backgroundColor: "rgba(91,140,255,0.55)", borderWidth: 0, yAxisID: "y" }
          ]
        },
        options: {
          maintainAspectRatio: false,
          interaction: { mode: "index", intersect: false },
          plugins: { legend: { labels: { boxWidth: 12 } }, title: { display: true, text: revTitle, color: "#cdd8ec" } },
          scales: {
            x: { ticks: { maxTicksLimit: 13 } },
            y: { ticks: { callback: function (v) { return v + "億"; } } },
            y1: { position: "right", grid: { drawOnChartArea: false }, ticks: { callback: function (v) { return v + "%"; } } }
          }
        }
      });
    }
    var div = dividendInfo();
    var total = series().vals[N_DAYS - 1];
    var yld = total > 0 ? (div.estTotal / total) * 100 : 0;
    var paidRatio = div.estTotal > 0 ? Math.round(div.paidTotal / div.estTotal * 100) : 0;
    document.getElementById("pd-fd-divcard").innerHTML =
      "<div class='pd-card-title'>持股股利總覽（示範排程）</div>" +
      "<div class='pd-kpis' style='margin-bottom:0;'>" +
      kpiCard("預估全年股利", esc(fmtMoney(dv(div.estTotal))), "依持股數 × 預估年配息/股") +
      kpiCard("近 12 個月已入帳", "<span class='up'>" + esc(fmtMoney(dv(div.paidTotal))) + "</span>", "約占預估 " + paidRatio + "%") +
      kpiCard("現金殖利率（預估）", "<span style='color:#fff;'>" + esc(fmtPct(yld)) + "</span>", "預估股利 ÷ 總資產市值") +
      "</div>";
    var keys = div.keys;
    mkChart("pd-fd-div", {
      type: "bar",
      data: {
        labels: keys,
        datasets: [
          { label: "已入帳", data: keys.map(function (k) { return dv(div.buckets[k].paid); }), backgroundColor: "#2b6ef2", stack: "s", borderWidth: 0 },
          { label: "預估", data: keys.map(function (k) { return dv(div.buckets[k].est); }), backgroundColor: "rgba(139,168,220,0.35)", stack: "s", borderWidth: 0 }
        ]
      },
      options: {
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: { legend: { labels: { boxWidth: 12 } }, tooltip: TOOLTIP_MONEY },
        scales: { x: { stacked: true, ticks: { maxTicksLimit: 12 } }, y: { stacked: true, ticks: { maxTicksLimit: 6, callback: moneyTick } } }
      }
    });
  }

  /* ---------------- 帳戶健檢 & 風險 ---------------- */
  function renderHealth() {
    var look = lookThrough();
    mkChart("pd-hl-look", {
      type: "bar",
      data: {
        labels: look.map(function (r) { return r.name + "（" + r.u + "）"; }),
        datasets: [
          { label: "直接持有", data: look.map(function (r) { return dv(r.direct); }), backgroundColor: "#3b82f6", stack: "s", borderWidth: 0 },
          { label: "透過ETF持有", data: look.map(function (r) { return dv(r.via); }), backgroundColor: "rgba(139,168,220,0.45)", stack: "s", borderWidth: 0 }
        ]
      },
      options: {
        indexAxis: "y",
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: { legend: { labels: { boxWidth: 12 } }, tooltip: TOOLTIP_MONEY },
        scales: { x: { stacked: true, ticks: { maxTicksLimit: 6, callback: moneyTick } }, y: { stacked: true } }
      }
    });
    var st = stress();
    var maxAbs = Math.max.apply(null, st.map(function (r) { return Math.abs(r.impact); }).concat([1]));
    mkChart("pd-hl-stress", {
      type: "bar",
      data: {
        labels: st.map(function (r) { return r.label; }),
        datasets: [{
          label: "預估影響金額",
          data: st.map(function (r) { return dv(r.impact); }),
          backgroundColor: st.map(function (r) {
            var mag = Math.abs(r.impact) / maxAbs;
            return "rgba(47,209,138," + (0.35 + mag * 0.55).toFixed(2) + ")";
          }),
          borderWidth: 0
        }]
      },
      options: {
        indexAxis: "y",
        maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: TOOLTIP_MONEY },
        scales: { x: { ticks: { maxTicksLimit: 6, callback: moneyTick } } }
      }
    });
    var conc = concentration();
    var others = Math.max(0, conc.total - conc.top.reduce(function (a, t) { return a + t.v; }, 0));
    var cc = ["#3b82f6", "#8b5cf6", "#f59e0b"];
    mkChart("pd-hl-conc", {
      type: "bar",
      data: {
        labels: ["持股結構"],
        datasets: conc.top.map(function (t, i) {
          return { label: "No." + (i + 1) + " " + t.name + "（" + fmtPct(t.pct) + "）", data: [dv(t.v)], backgroundColor: cc[i], stack: "s", borderWidth: 0 };
        }).concat([{
          label: "其他", data: [dv(others)], backgroundColor: "#28324b", stack: "s", borderWidth: 0
        }])
      },
      options: {
        indexAxis: "y",
        maintainAspectRatio: false,
        plugins: { legend: { labels: { boxWidth: 12, font: { size: 11 } } }, tooltip: TOOLTIP_MONEY },
        scales: { x: { stacked: true, ticks: { maxTicksLimit: 6, callback: moneyTick } }, y: { stacked: true } }
      }
    });
    var secs = sectors();
    var palette = ["#3b82f6", "#8b5cf6", "#f59e0b", "#2fd18a", "#ff5c5c", "#38bdf8", "#a3e635", "#f472b6", "#64748b"];
    mkChart("pd-hl-sector", {
      type: "doughnut",
      data: {
        labels: secs.map(function (s) { return s.name; }),
        datasets: [{ data: secs.map(function (s) { return dv(s.v); }), backgroundColor: secs.map(function (s, i) { return palette[i % palette.length]; }), borderWidth: 0 }]
      },
      options: {
        maintainAspectRatio: false,
        plugins: { legend: { position: "right", labels: { boxWidth: 12, font: { size: 11 } } }, tooltip: TOOLTIP_MONEY }
      }
    });
    var rd = radar();
    mkChart("pd-hl-radar", {
      type: "radar",
      data: {
        labels: rd.labels,
        datasets: [{
          label: "投資五力",
          data: rd.values,
          borderColor: C_ACC,
          backgroundColor: "rgba(91,140,255,0.22)",
          pointBackgroundColor: C_ACC,
          borderWidth: 2
        }]
      },
      options: {
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          r: {
            min: 0, max: 100,
            ticks: { display: false, stepSize: 25 },
            pointLabels: { color: "#9fb0cc", font: { size: 13, weight: "bold" } },
            grid: { color: "rgba(148,163,184,0.15)" },
            angleLines: { color: "rgba(148,163,184,0.15)" }
          }
        }
      }
    });
    document.getElementById("pd-hl-notes").innerHTML =
      "<div class='pd-card-title'>健檢筆記</div><div class='pd-note'>" +
      "・分散力 " + rd.values[0] + "／收益力 " + rd.values[1] + "／穩定力 " + rd.values[2] + "／抗跌力 " + rd.values[3] + "／選股力 " + rd.values[4] + "（0–100 示範評分）<br>" +
      "・預估現金殖利率 " + esc(fmtPct(rd.yld)) + "，近一年波動約 " + esc(fmtPct(rd.vol)) + "，投組 beta 約 " + (Math.round(rd.beta * 100) / 100) + "<br>" +
      "・壓力測試假設台股 beta 1.05、美股 beta 1.0；匯率情境以示範匯率 " + FX + " 計算<br>" +
      "・穿透 ETF 權重為示範值，實際請以各 ETF 公開說明書為準<br>" +
      "・以上皆為 <b style='color:#fff;'>示範資料（Mock）</b>，接上 market_data.js 後自動更新</div>";
  }

  /* ---------------- 報酬日曆 & 表現 ---------------- */
  function shiftMonth(delta) {
    state.calBase = new Date(state.calBase.getFullYear(), state.calBase.getMonth() + delta, 1);
    renderCalendarTab();
  }
  function renderCalendarTab() {
    var y = state.calBase.getFullYear(), mIdx = state.calBase.getMonth();
    document.getElementById("pd-cal-label").textContent = y + " 年 " + (mIdx + 1) + " 月";
    var cal = calendarMonth(y, mIdx);
    var html = [
      "<div class='pd-cal'>",
      "<div class='pd-cal-head'>週一</div><div class='pd-cal-head'>週二</div><div class='pd-cal-head'>週三</div><div class='pd-cal-head'>週四</div><div class='pd-cal-head'>週五</div><div class='pd-cal-head'>週損益</div>"
    ];
    cal.weeks.forEach(function (wk) {
      wk.days.forEach(function (day) {
        if (!day) { html.push("<div class='pd-cell empty'></div>"); return; }
        var cls = day.has ? (day.pnl >= 0 ? "up" : "down") : "muted";
        html.push(
          "<div class='pd-cell" + (day.has ? "" : " empty") + "'>" +
          "<div class='d'>" + day.d + " 日</div>" +
          (day.has
            ? "<div class='amt " + cls + "'>" + esc(fmtMoney(dv(day.pnl), { forceSign: true })) + "</div><div class='pct " + cls + "'>" + esc(fmtPct(day.pct, { forceSign: true })) + "</div>"
            : "<div class='amt muted'>—</div>") +
          "</div>"
        );
      });
      html.push("<div class='pd-weeksum'><div class='d'>本週</div><div class='amt " + (wk.sum >= 0 ? "up" : "down") + "'>" + esc(fmtMoney(dv(wk.sum), { forceSign: true })) + "</div></div>");
    });
    html.push("</div>");
    document.getElementById("pd-cal-grid").innerHTML = html.join(NL);
    renderPerfTable();
    renderSparks();
  }
  function renderPerfTable() {
    var rows = perfRows().sort(function (a, b) {
      var ka = state.sortKey === "day" ? a.dayPct : a.qPct;
      var kb = state.sortKey === "day" ? b.dayPct : b.qPct;
      return (ka - kb) * state.sortDir;
    });
    var html = "<table class='pd-table'><thead><tr>" +
      "<th>股號</th><th>股名</th>" +
      "<th data-key='day'>近一日 " + (state.sortKey === "day" ? (state.sortDir < 0 ? "▼" : "▲") : "") + "</th>" +
      "<th data-key='q'>近一季 " + (state.sortKey === "q" ? (state.sortDir < 0 ? "▼" : "▲") : "") + "</th>" +
      "</tr></thead><tbody>";
    rows.forEach(function (r) {
      html += "<tr><td><b style='color:#fff;'>" + esc(r.h.symbol) + "</b> <span class='pd-mkt " + (r.h.market === "TW" ? "pd-mkt-tw" : "pd-mkt-us") + "'>" + r.h.market + "</span></td>" +
        "<td>" + esc(r.h.name) + "</td>" +
        "<td class='" + pctCls(r.dayPct) + "'>" + esc(fmtPct(r.dayPct, { forceSign: true })) + "</td>" +
        "<td class='" + pctCls(r.qPct) + "'>" + esc(fmtPct(r.qPct, { forceSign: true })) + "</td></tr>";
    });
    html += "</tbody></table>";
    document.getElementById("pd-perf-table").innerHTML = html;
  }
  function renderSparks() {
    var rows = viewHoldings().map(function (h) { return { h: h, v: valueOf(h) }; })
      .sort(function (a, b) { return b.v - a.v; });
    var html = rows.map(function (r) {
      var info = sparkInfo(r.h);
      var q = quoteOf(r.h);
      var p = info.spark;
      var mn = Math.min.apply(null, p), mx = Math.max.apply(null, p);
      var w = 110, hg = 34;
      var pts = p.map(function (v, i) {
        var x = (i / (p.length - 1 || 1)) * w;
        var yv = hg - ((v - mn) / ((mx - mn) || 1)) * (hg - 4) - 2;
        return Math.round(x) + "," + Math.round(yv);
      }).join(" ");
      var lineColor = q.dayPct >= 0 ? C_UP : C_DOWN;
      var price = dv(r.h.market === "US" ? q.price * FX : q.price);
      return "<div class='pd-spark'><div class='pd-spark-head'><span class='pd-spark-name'>" + esc(r.h.name) + "</span>" +
        "<span class='pd-tag pd-tag-" + info.cls + "'>" + esc(info.tag) + "</span></div>" +
        "<div style='display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:4px;'>" +
        "<div class='pd-spark-sub'>" + esc(r.h.symbol) + "・" + esc(fmtMoney(price)) + " <span class='" + pctCls(q.dayPct) + "'>" + esc(fmtPct(q.dayPct, { forceSign: true })) + "</span></div>" +
        "<svg width='" + w + "' height='" + hg + "' viewBox='0 0 " + w + " " + hg + "'><polyline fill='none' stroke='" + lineColor + "' stroke-width='1.8' points='" + pts + "'/></svg>" +
        "</div><div class='pd-spark-sub'>" + esc(info.note) + "</div></div>";
    }).join("");
    document.getElementById("pd-sparks").innerHTML = html;
  }

  /* ---------------- 大盤溫度分頁 ---------------- */
  function renderMarket() {
    var mk = marketData();
    var sig = marketSignal();
    document.getElementById("pd-mk-light").innerHTML =
      "<div class='pd-card-title'>今日大盤燈號（白話版）</div>" +
      "<div class='pd-light-big' style='color:" + sig.color + ";'>" + esc(sig.light) + "</div>" +
      "<div class='pd-light-note'>" + esc(sig.note) + "</div>" +
      "<div class='pd-light-note'>" + esc(sig.marginNote) + "</div>" +
      "<div class='pd-light-note'>大盤 " + (sig.above ? "站上" : "跌破") + " 20 日均線（" + thou(sig.ma20) + " 點）；法人近 3 日合計 " + (sig.three > 0 ? "+" : "") + sig.three + " 億元。</div>";
    var win = 130;
    var labels = DATES.slice(-win).map(function (d) { return (d.getMonth() + 1) + "/" + d.getDate(); });
    mkChart("pd-mk-index", {
      type: "line",
      data: {
        labels: labels,
        datasets: [
          { label: "加權指數", data: mk.taiex.slice(-win), borderColor: C_ACC, backgroundColor: "rgba(91,140,255,0.10)", fill: true, tension: 0.25, pointRadius: 0, borderWidth: 2, yAxisID: "y" },
          { label: "櫃買指數", data: mk.tpex.slice(-win), borderColor: C_WARN, tension: 0.25, pointRadius: 0, borderWidth: 1.6, yAxisID: "y1" }
        ]
      },
      options: {
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: { legend: { labels: { boxWidth: 12 } }, tooltip: { callbacks: { label: function (ctx) { return ctx.dataset.label + ": " + thou(ctx.parsed.y); } } } },
        scales: {
          x: { ticks: { maxTicksLimit: 8 } },
          y: { ticks: { maxTicksLimit: 6, callback: function (v) { return thou(v); } } },
          y1: { position: "right", grid: { drawOnChartArea: false }, ticks: { maxTicksLimit: 6 } }
        }
      }
    });
    var flat165 = labels.map(function () { return 165; });
    var flat150 = labels.map(function () { return 150; });
    var flat140 = labels.map(function () { return 140; });
    mkChart("pd-mk-margin", {
      type: "line",
      data: {
        labels: labels,
        datasets: [
          { label: "融資維持率", data: mk.margin.slice(-win), borderColor: C_ACC, backgroundColor: "rgba(91,140,255,0.12)", fill: true, tension: 0.25, pointRadius: 0, borderWidth: 2 },
          { label: "165% 安全線", data: flat165, borderColor: "rgba(47,209,138,.85)", borderDash: [6, 4], pointRadius: 0, borderWidth: 1.4 },
          { label: "150% 警戒線", data: flat150, borderColor: "rgba(255,170,60,.9)", borderDash: [6, 4], pointRadius: 0, borderWidth: 1.4 },
          { label: "140% 危險線", data: flat140, borderColor: "rgba(255,92,92,.9)", borderDash: [6, 4], pointRadius: 0, borderWidth: 1.4 }
        ]
      },
      options: {
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: { legend: { labels: { boxWidth: 12 } }, tooltip: { callbacks: { label: function (ctx) { return ctx.dataset.label + ": " + ctx.parsed.y + "%"; } } } },
        scales: {
          x: { ticks: { maxTicksLimit: 8 } },
          y: { min: 125, ticks: { maxTicksLimit: 6, callback: function (v) { return v + "%"; } } }
        }
      }
    });
    mkChart("pd-mk-inst", {
      type: "bar",
      data: {
        labels: mk.institutions.map(function (r) { return r.date; }),
        datasets: [
          { label: "外資", data: mk.institutions.map(function (r) { return r.foreign; }), backgroundColor: "#3b82f6", stack: "s", borderWidth: 0 },
          { label: "投信", data: mk.institutions.map(function (r) { return r.trust; }), backgroundColor: "#8b5cf6", stack: "s", borderWidth: 0 },
          { label: "自營商", data: mk.institutions.map(function (r) { return r.dealer; }), backgroundColor: "#f59e0b", stack: "s", borderWidth: 0 }
        ]
      },
      options: {
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: { legend: { labels: { boxWidth: 12 } }, tooltip: { callbacks: { label: function (ctx) { return ctx.dataset.label + ": " + (ctx.parsed.y > 0 ? "+" : "") + ctx.parsed.y + " 億"; } } } },
        scales: {
          x: { stacked: true, ticks: { maxTicksLimit: 10 } },
          y: { stacked: true, ticks: { maxTicksLimit: 6, callback: function (v) { return v + "億"; } } }
        }
      }
    });
  }

  /* ---------------- 管理持股彈窗 ---------------- */
  function openModal() {
    document.getElementById("pd-modal").style.display = "flex";
    renderHoldList();
  }
  function closeModal() {
    document.getElementById("pd-modal").style.display = "none";
    state.editing = -1;
    document.getElementById("pd-f-add").style.display = "";
    document.getElementById("pd-f-save").style.display = "none";
  }
  function afterMutation() {
    persist(false);
    renderHoldList();
    renderAll();
  }
  function readForm() {
    var market = document.getElementById("pd-f-market").value;
    var symbol = document.getElementById("pd-f-symbol").value.trim().toUpperCase();
    var name = document.getElementById("pd-f-name").value.trim();
    var shares = Number(document.getElementById("pd-f-shares").value);
    var avgCost = Number(document.getElementById("pd-f-cost").value);
    var divEst = Number(document.getElementById("pd-f-div").value) || 0;
    if (!symbol) { alert("請輸入股號"); return null; }
    if (!name) { name = symbol; }
    if (!(shares > 0)) { alert("股數必須大於 0"); return null; }
    if (!(avgCost >= 0)) { alert("請輸入平均成本"); return null; }
    return { market: market, symbol: symbol, name: name, shares: shares, avgCost: avgCost, divEst: divEst };
  }
  function addHolding() {
    var h = readForm();
    if (!h) { return; }
    var ex = state.holdings.filter(function (x) { return x.market === h.market && x.symbol === h.symbol; })[0];
    if (ex) {
      if (!confirm(h.market + ":" + h.symbol + " 已存在，要累加股數嗎？（成本與預估配息將覆寫）")) { return; }
      ex.shares += h.shares;
      ex.avgCost = h.avgCost;
      ex.divEst = h.divEst;
    } else {
      state.holdings.push(h);
    }
    afterMutation();
  }
  function startEdit(i) {
    var h = state.holdings[i];
    if (!h) { return; }
    state.editing = i;
    document.getElementById("pd-f-market").value = h.market;
    document.getElementById("pd-f-symbol").value = h.symbol;
    document.getElementById("pd-f-name").value = h.name;
    document.getElementById("pd-f-shares").value = h.shares;
    document.getElementById("pd-f-cost").value = h.avgCost;
    document.getElementById("pd-f-div").value = h.divEst;
    document.getElementById("pd-f-add").style.display = "none";
    document.getElementById("pd-f-save").style.display = "";
  }
  function saveHolding() {
    var h = readForm();
    if (!h) { return; }
    if (state.editing < 0 || !state.holdings[state.editing]) { closeModal(); return; }
    state.holdings[state.editing] = h;
    state.editing = -1;
    document.getElementById("pd-f-add").style.display = "";
    document.getElementById("pd-f-save").style.display = "none";
    afterMutation();
  }
  function renderHoldList() {
    var needCost = state.holdings.filter(function (h) { return !(h.avgCost > 0); }).length;
    var html = (needCost ? "<div class='pd-cost-warn'>⚠️ 有 " + needCost + " 檔持股成本「待補」，累計損益與報酬率暫會失真，請在上方表單補上平均成本。</div>" : "") +
      state.holdings.map(function (h, i) {
      return "<div class='pd-hold'>" +
        "<span class='pd-mkt " + (h.market === "TW" ? "pd-mkt-tw" : "pd-mkt-us") + "'>" + h.market + "</span>" +
        "<span class='grow'><b style='color:#fff;'>" + esc(h.symbol) + "</b> " + esc(h.name) + "</span>" +
        "<span>" + thou(h.shares) + " 股</span><span>成本 " + (h.avgCost > 0 ? thou(h.avgCost) : "<span class='pd-tag pd-tag-muted'>待補</span>") + "</span><span>配息 " + thou(h.divEst) + "</span>" +
        "<button class='pd-btn' data-edit='" + i + "'>編輯</button>" +
        "<button class='pd-btn pd-btn-danger' data-del='" + i + "'>刪除</button>" +
        "</div>";
    }).join("");
    if (!state.holdings.length) { html = "<div class='pd-hint'>目前沒有持股，請新增或匯入。</div>"; }
    document.getElementById("pd-holdlist").innerHTML = html;
  }
  function importHoldings() {
    var raw = document.getElementById("pd-f-import").value.trim();
    if (!raw) { alert("請先貼上匯入資料"); return; }
    var lines = raw.split(NL);
    var added = 0, skipped = 0;
    lines.forEach(function (line) {
      var t = line.trim();
      if (!t) { return; }
      var cols = t.split(",");
      if (cols.length < 4) { skipped++; return; }
      var market = (cols[0] || "").trim().toUpperCase() === "US" ? "US" : "TW";
      var symbol = (cols[1] || "").trim().toUpperCase();
      var name = (cols[2] || "").trim() || symbol;
      var shares = Number((cols[3] || "").trim());
      var avgCost = Number((cols[4] || "0").trim());
      var divEst = Number((cols[5] || "0").trim()) || 0;
      if (!symbol || !(shares > 0) || !isFinite(avgCost)) { skipped++; return; }
      state.holdings.push({ market: market, symbol: symbol, name: name, shares: shares, avgCost: avgCost, divEst: divEst });
      added++;
    });
    if (!added) { alert("匯入失敗：沒有可辨識的資料列（格式：市場,股號,股名,股數,平均成本,預估配息）" + (skipped ? "，略過 " + skipped + " 列" : "")); return; }
    document.getElementById("pd-f-import").value = "";
    afterMutation();
    alert("成功匯入 " + added + " 筆持股" + (skipped ? "，略過 " + skipped + " 筆格式錯誤" : ""));
  }

  /* ---------------- 從紀念品庫存同步台股持股 ---------------- */
  function syncFromInventory() {
    var inv = (window.DagooApp && window.DagooApp.getInventory) ? window.DagooApp.getInventory() : [];
    if (!inv.length) { alert("紀念品庫存是空的，沒有東西可以同步。"); return; }
    var twIdx = {};
    state.holdings.forEach(function (h, i) { if (h.market === "TW") { twIdx[h.symbol] = i; } });
    var added = 0, updated = 0;
    inv.forEach(function (x) {
      var code = String(x.code || "").trim().toUpperCase();
      var shares = Number(x.shares) || 0;
      if (!code || !(shares > 0)) { return; }
      if (twIdx[code] !== undefined) {
        var h = state.holdings[twIdx[code]];
        if (h.shares !== shares) { h.shares = shares; updated++; }
      } else {
        state.holdings.push({ market: "TW", symbol: code, name: String(x.name || code), shares: shares, avgCost: 0, divEst: 0 });
        twIdx[code] = state.holdings.length - 1;
        added++;
      }
    });
    if (!added && !updated) { alert("台股持股已與紀念品庫存一致，不需要同步。"); return; }
    if (!confirm("從紀念品庫存同步台股持股：\n・新增 " + added + " 檔（平均成本待補）\n・更新 " + updated + " 檔股數\n\n既有平均成本會保留。確定？")) { return; }
    afterMutation();
    alert("已同步：新增 " + added + " 檔、更新 " + updated + " 檔股數。");
  }

  /* ---------------- 初始化 ---------------- */
  function init() {
    root = document.getElementById("sys-dashboard");
    if (!root) { return; }
    loadLocal();
    buildShell();
    var navBtn = document.getElementById("nav-dashboard");
    if (navBtn) { navBtn.style.display = "inline-block"; } /* 覆寫行內 display:none，明確顯示按鈕 */
    window.PortfolioDashboard = {
      activate: function () {
        var ready = typeof Chart !== "undefined";
        renderTab(state.tab);
        if (!ready && !window.__pdChartFailed) {
          loadChartLib(function (ok) { if (ok) { renderTab(state.tab); } });
        }
      }
    };
  }
  init();
})();
