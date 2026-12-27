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
    ".pd-tag-row{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0;}",
    ".pd-lt{font-size:11px;font-weight:800;padding:2px 8px;border-radius:999px;}",
    ".pd-lt-g{background:rgba(47,209,138,.15);color:#2fd18a;}",
    ".pd-lt-y{background:rgba(255,170,60,.15);color:#ffaa3c;}",
    ".pd-lt-r{background:rgba(255,92,92,.15);color:#ff5c5c;}",
    ".pd-lt-muted-tag{background:#1c2436;color:#8ea0bf;}",
    ".pd-miss{background:rgba(255,92,92,.12);color:#ff5c5c;border:1px solid rgba(255,92,92,.3);border-radius:6px;padding:1px 6px;font-size:11px;font-weight:800;white-space:nowrap;}",
    ".pd-teach{font-size:12px;color:#8ea0bf;margin-top:8px;}",
    ".pd-teach summary{cursor:pointer;color:#7fb1ff;font-weight:700;}",
    ".pd-teach div{margin-top:6px;line-height:1.8;}",
    ".pd-detail-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;}",
    ".pd-dg{background:#0f1626;border:1px solid #223052;border-radius:10px;padding:10px;}",
    ".pd-dg .k{font-size:12px;color:#7c8db0;}",
    ".pd-dg .v{font-size:16px;font-weight:800;color:#fff;margin-top:2px;}",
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
  function dv(v) { return state.currency === "USD" ? v / curFx() : v; } /* TWD -> 顯示幣別 */

  var C_UP = "#ff5c5c", C_DOWN = "#2fd18a", C_ACC = "#5b8cff", C_WARN = "#ffaa3c", C_MUT = "#8ea0bf";

  /* =============================================================
     真實行情資料層（window.MARKET_DATA，由 update_market.py / GitHub Actions 產生）
     鐵律：MARKET_DATA 缺漏時一律「無報價／資料暫缺」，嚴禁亂數假行情。
     ============================================================= */
  var FX_FALLBACK = 32; /* 匯率抓取失敗時的顯示用暫估，UI 會標示 */
  function MD() { return window.MARKET_DATA || null; }
  function curFx() {
    var m = MD();
    var v = (m && m.fx && m.fx.available) ? m.fx.usdTwd : FX_FALLBACK;
    return (v > 10 && v < 50) ? v : FX_FALLBACK;
  }
  function fxOf(h) { return h.market === "US" ? curFx() : 1; }
  function quoteOf(h) {
    var m = MD();
    if (!m) { return { missing: true, note: "行情資料尚未建立（等 Actions 第一次執行）" }; }
    if (h.market === "US") {
      var u = m.usQuotes ? m.usQuotes[h.symbol] : null;
      if (u && u.priceUsd > 0) {
        return { price: u.priceUsd, prev: u.prevUsd, changePct: u.changePct, name: u.name || h.symbol, source: u.source, hist: u.hist, epsTtm: u.epsTtm, roe: u.roe };
      }
      return { missing: true, note: "美股無報價" };
    }
    var q = m.quotes ? m.quotes[h.symbol] : null;
    if (q && q.price > 0) {
      return { price: q.price, prev: q.prev, changePct: q.changePct, name: q.name || h.symbol, source: q.source, hist: q.hist,
        pe: q.pe, pb: q.pb, yieldPct: q.yieldPct, revMonth: q.revMonth, revYi: q.revYi, revMoM: q.revMoM, revYoY: q.revYoY,
        sector: q.sector, grossMargin: q.grossMargin, netMargin: q.netMargin, epsQ: q.epsQ, finQuarter: q.finQuarter };
    }
    return { missing: true, note: "無報價" };
  }
  function valueOf(h) { var q = quoteOf(h); return q.missing ? 0 : h.shares * q.price * fxOf(h); }
  function costOf(h) { return h.shares * (h.avgCost || 0) * fxOf(h); }
  function dayPnlOf(h) { var q = quoteOf(h); if (q.missing || !q.prev) { return 0; } return h.shares * (q.price - q.prev) * fxOf(h); }

  /* 近期事件提醒（靜態內容，非行情資料） */
  var EVENTS = [
    { offset: -2, tag: "總經", title: "美國 CPI 公布", note: "核心 CPI 年增 2.9%，市場解讀偏鴿" },
    { offset: 3, tag: "法說", title: "台積電法說會", note: "關注先進製程產能與明年資本支出指引" },
    { offset: 6, tag: "經濟", title: "FOMC 利率決議", note: "期貨市場定價暫停降息機率 82%" },
    { offset: 11, tag: "除息", title: "高股息 ETF 配息發放", note: "以各 ETF 官方公告為準" },
    { offset: 18, tag: "權益", title: "股東會紀念品領取", note: "持有一股即可領取，記得帶存摺" }
  ];

  /* =============================================================
     狀態與資料層（window.PortfolioData）
     ============================================================= */
  var LS_KEY = "dagoo_portfolio";
  var state = {
    holdings: [],
    trades: [],
    snapshots: [],
    currency: "TWD",
    hideZeroLot: false,
    minShares: 3,
    revSym: null,
    sortKey: "day",
    sortDir: -1,
    tab: "overview",
    editing: -1,
    tradeIdx: -1,
    tradeType: null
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
  function sanitizeTrades(arr) {
    var out = [];
    (Array.isArray(arr) ? arr : []).forEach(function (t) {
      if (!t || !t.symbol) { return; }
      out.push({
        id: String(t.id || (Date.now() + ":" + Math.floor(Math.random() * 1e6))),
        market: t.market === "US" ? "US" : "TW",
        symbol: String(t.symbol).toUpperCase(),
        name: String(t.name || t.symbol),
        type: t.type === "sell" ? "sell" : "buy",
        shares: Number(t.shares) || 0,
        price: Number(t.price) || 0,
        date: String(t.date || "").slice(0, 10),
        note: String(t.note || ""),
        realized: (typeof t.realized === "number" && isFinite(t.realized)) ? t.realized : null
      });
    });
    return out;
  }
  function loadLocal() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (raw) {
        var obj = JSON.parse(raw);
        if (obj && Array.isArray(obj.holdings)) {
          state.holdings = sanitizeHoldings(obj.holdings);
          state.trades = sanitizeTrades(obj.trades);
          state.snapshots = (Array.isArray(obj.snapshots) ? obj.snapshots : [])
            .filter(function (s) { return s && s.d && typeof s.v === "number"; })
            .map(function (s) { return { d: String(s.d).slice(0, 10), v: s.v }; });
          if (obj.settings) {
            if (obj.settings.currency) { state.currency = obj.settings.currency === "USD" ? "USD" : "TWD"; }
            state.hideZeroLot = !!(obj.settings.hideZeroLot || obj.settings.hideOneShare);
            if (typeof obj.settings.minShares === "number" && obj.settings.minShares >= 1 && obj.settings.minShares <= 20) { state.minShares = Math.floor(obj.settings.minShares); }
          }
          return;
        }
      }
    } catch (e) { /* 讀取失敗就用空庫存＋提示 */ }
    state.holdings = [];
    state.trades = [];
    state.snapshots = [];
  }
  function exportData() {
    return {
      holdings: JSON.parse(JSON.stringify(state.holdings)),
      trades: JSON.parse(JSON.stringify(state.trades)),
      snapshots: JSON.parse(JSON.stringify(state.snapshots)),
      settings: { currency: state.currency, hideZeroLot: !!state.hideZeroLot, minShares: state.minShares }
    };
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
    if (Array.isArray(data.trades)) { state.trades = sanitizeTrades(data.trades); changed = true; }
    if (Array.isArray(data.snapshots)) {
      state.snapshots = data.snapshots.filter(function (s) { return s && s.d && typeof s.v === "number"; })
        .map(function (s) { return { d: String(s.d).slice(0, 10), v: s.v }; });
      changed = true;
    }
    if (data.settings && data.settings.currency) {
      var c = data.settings.currency === "USD" ? "USD" : "TWD";
      if (c !== state.currency) { changed = true; }
      state.currency = c;
    }
    if (data.settings) {
      var hz = !!(data.settings.hideZeroLot || data.settings.hideOneShare);
      if (hz !== state.hideZeroLot) { state.hideZeroLot = hz; changed = true; }
      if (typeof data.settings.minShares === "number" && data.settings.minShares >= 1 && data.settings.minShares <= 20 && data.settings.minShares !== state.minShares) {
        state.minShares = Math.floor(data.settings.minShares); changed = true;
      }
    }
    if (changed) {
      if (built) {
        document.querySelectorAll("#pd-cur .pd-chip").forEach(function (x) {
          x.classList.toggle("active", x.getAttribute("data-cur") === state.currency);
        });
        var tgl = document.getElementById("pd-hide1");
        if (tgl) { tgl.checked = !!state.hideZeroLot; }
        var ms = document.getElementById("pd-minshares");
        if (ms) { ms.value = String(state.minShares); }
      }
      persist(true);
      renderAll();
    }
  }

  /* ---------------- 持股過濾與交易計算（純函式，供測試） ---------------- */
  function viewHoldings() {
    if (!state.hideZeroLot) { return state.holdings; }
    var n = state.minShares || 3;
    return state.holdings.filter(function (h) { return h.shares > n; });
  }
  function calcBuy(h, shares, price) {
    shares = Math.floor(Number(shares)); price = Number(price);
    if (!isFinite(shares) || !(shares > 0)) { return { ok: false, reason: "股數必須大於 0" }; }
    if (!isFinite(price) || !(price > 0)) { return { ok: false, reason: "成交單價必須大於 0" }; }
    var totalCost = (h.shares || 0) * (h.avgCost || 0) + shares * price;
    var newShares = (h.shares || 0) + shares;
    return { ok: true, shares: newShares, avgCost: newShares > 0 ? totalCost / newShares : 0 };
  }
  function calcSell(h, shares, price) {
    shares = Math.floor(Number(shares)); price = Number(price);
    if (!isFinite(shares) || !(shares > 0)) { return { ok: false, reason: "股數必須大於 0" }; }
    if (!(h.shares > 0)) { return { ok: false, reason: "此標的已無持股" }; }
    if (shares > h.shares) { return { ok: false, reason: "賣出股數不可超過持有股數（目前持有 " + h.shares + " 股）" }; }
    if (!isFinite(price) || !(price > 0)) { return { ok: false, reason: "成交單價必須大於 0" }; }
    var realized = (price - (h.avgCost || 0)) * shares;
    return { ok: true, shares: h.shares - shares, avgCost: h.avgCost || 0, realized: realized };
  }
  function realizedFromTrades(trades) {
    var s = 0;
    (trades || []).forEach(function (t) { if (t.type === "sell" && typeof t.realized === "number" && isFinite(t.realized)) { s += t.realized; } });
    return s;
  }
  /* 估值：真實收盤價 × 股數（美股 × 真實匯率）。無報價標的隔離，不計入總市值。 */
  function valuation(holdings, fxArg) {
    var fx = fxArg || curFx();
    var totalValue = 0, totalCost = 0, unrealized = 0, dayPnl = 0, twValue = 0, usValue = 0;
    var per = [], missing = [];
    (Array.isArray(holdings) ? holdings : state.holdings).forEach(function (h) {
      var q = quoteOf(h);
      var f = h.market === "US" ? fx : 1;
      if (q.missing) {
        missing.push({ market: h.market, symbol: h.symbol, name: h.name, note: q.note });
        per.push({ h: h, value: null, cost: null, pnl: null, dayPnl: null, changePct: null });
        return;
      }
      var value = h.shares * q.price * f;
      var cost = h.shares * (h.avgCost || 0) * f;
      var dp = q.prev ? h.shares * (q.price - q.prev) * f : 0;
      totalValue += value; totalCost += cost; unrealized += value - cost; dayPnl += dp;
      if (h.market === "TW") { twValue += value; } else { usValue += value; }
      per.push({ h: h, value: value, cost: cost, pnl: value - cost, dayPnl: dp, changePct: q.changePct });
    });
    return { totalValue: totalValue, totalCost: totalCost, unrealized: unrealized, dayPnl: dayPnl,
      twValue: twValue, usValue: usValue, per: per, missing: missing, realized: realizedFromTrades(state.trades) };
  }
  function recordSnapshot() {
    try {
      var v = valuation(state.holdings).totalValue;
      if (!(v > 0)) { return; }
      var d = new Date().toISOString().slice(0, 10);
      if (!state.snapshots.length || state.snapshots[state.snapshots.length - 1].d !== d) {
        state.snapshots.push({ d: d, v: Math.round(v * 100) / 100 });
        state.snapshots = state.snapshots.slice(-400);
      }
    } catch (e) { /* 快照失敗不影響主流程 */ }
  }
  function closedSummary() {
    var held = {};
    state.holdings.forEach(function (h) { held[h.market + ":" + h.symbol] = true; });
    var m = {};
    state.trades.forEach(function (t) {
      var k = t.market + ":" + t.symbol;
      if (held[k]) { return; }
      if (!m[k]) { m[k] = { market: t.market, symbol: t.symbol, name: t.name, realized: 0, sells: 0, last: "" }; }
      if (t.type === "sell" && typeof t.realized === "number") { m[k].realized += t.realized; m[k].sells++; }
      if (t.date && t.date > m[k].last) { m[k].last = t.date; }
    });
    return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.last.localeCompare(a.last); });
  }

  /* ---------------- 集中度 / 產業 / 表現（真實資料） ---------------- */
  function concentration() {
    var rows = viewHoldings().map(function (h) { var q = quoteOf(h); return { h: h, v: q.missing ? 0 : valueOf(h), miss: q.missing }; })
      .filter(function (r) { return !r.miss && r.v > 0; })
      .sort(function (a, b) { return b.v - a.v; });
    var total = rows.reduce(function (a, r) { return a + r.v; }, 0);
    var top = rows.slice(0, 3).map(function (r) { return { name: r.h.name, v: r.v, pct: total > 0 ? (r.v / total) * 100 : 0 }; });
    var topPct = top.reduce(function (a, t) { return a + t.pct; }, 0);
    return { top: top, topPct: topPct, total: total };
  }
  function sectors() {
    var m = {}, total = 0;
    viewHoldings().forEach(function (h) {
      var q = quoteOf(h);
      if (q.missing) { return; }
      var v = valueOf(h);
      total += v;
      var sk = q.sector || "其他";
      m[sk] = (m[sk] || 0) + v;
    });
    return Object.keys(m).map(function (k) { return { name: k, v: m[k] }; }).sort(function (a, b) { return b.v - a.v; });
  }
  function perfRows() {
    return viewHoldings().map(function (h) {
      var q = quoteOf(h);
      var h60 = null;
      if (!q.missing && q.hist && q.hist.length >= 2) {
        var first = q.hist[Math.max(0, q.hist.length - 61)].c;
        var last = q.hist[q.hist.length - 1].c;
        if (first > 0) { h60 = (last / first - 1) * 100; }
      }
      return { h: h, dayPct: q.missing ? null : q.changePct, h60: h60, value: q.missing ? null : valueOf(h), miss: q.missing };
    });
  }
  function sparkInfo(h) {
    var q = quoteOf(h);
    if (q.missing || !q.hist || q.hist.length < 5) {
      return { tag: "暫缺", cls: "muted", note: "無歷史資料（等管線累積或擴充涵蓋清單）", spark: null };
    }
    var win = q.hist.slice(-60).map(function (x) { return x.c; });
    var last = win[win.length - 1];
    var w20 = win.slice(-20);
    var sma = 0; w20.forEach(function (v) { sma += v; }); sma = sma / (w20.length || 1);
    var high60 = Math.max.apply(null, win);
    var dayPct = q.changePct || 0;
    var tag, cls, note;
    if (dayPct >= 3) { tag = "急漲"; cls = "up"; note = "單日大漲 " + fmtPct(dayPct, { forceSign: true }) + "，留意短線過熱"; }
    else if (last < sma) { tag = "破線"; cls = "down"; note = "股價跌破 20 日均線，短線趨勢轉弱"; }
    else if (last <= high60 * 0.95) { tag = "回落"; cls = "muted"; note = "自近期高點回落 " + fmtPct((last / high60 - 1) * 100) + "，可關注支撐"; }
    else { tag = "持穩"; cls = "up"; note = "站在 20 日均線之上整理，趨勢尚穩"; }
    return { tag: tag, cls: cls, note: note, spark: win };
  }
  function insights() {
    var v = valuation(state.holdings);
    var out = [];
    var rows = v.per.filter(function (p) { return p.value != null; }).sort(function (a, b) { return b.dayPnl - a.dayPnl; });
    var t1 = rows[0], t2 = rows[1];
    if (t1) {
      var line = "今日焦點：<b>" + esc(t1.h.name) + "</b> " + (t1.dayPnl >= 0 ? "貢獻" : "拖累") + " <b>" + esc(fmtMoney(t1.dayPnl, { forceSign: true })) + "</b>";
      if (t2) { line += "；次要為 <b>" + esc(t2.h.name) + "</b> " + esc(fmtMoney(t2.dayPnl, { forceSign: true })); }
      out.push(line);
    }
    if (v.missing.length) {
      out.push("⚠️ 有 <b>" + v.missing.length + "</b> 檔「" + esc(v.missing.map(function (x) { return x.symbol; }).join("、")) + "」無報價，未計入總資產市值（不會用假價格亂算）。");
    }
    var needCost = state.holdings.filter(function (h) { return !(h.avgCost > 0); }).length;
    if (needCost) { out.push("⚠️ 有 <b>" + needCost + "</b> 檔成本「待補」，未實現損益會暫時失真；請在管理持股補上平均成本。"); }
    var snap = state.snapshots;
    if (snap.length >= 2) {
      var high = 0, first = snap[0].v;
      snap.forEach(function (s) { if (s.v > high) { high = s.v; } });
      var last = snap[snap.length - 1].v;
      out.push("快照累積 <b>" + snap.length + "</b> 天（" + esc(snap[0].d) + " 起）；自首次快照 <b>" + esc(fmtPct(first > 0 ? (last / first - 1) * 100 : 0, { forceSign: true })) + "</b>，距快照高點 <b>" + esc(fmtPct(high > 0 ? (last / high - 1) * 100 : 0)) + "</b>。");
    } else {
      out.push("資產走勢由每日快照累積：每次開啟儀表板自動記錄當日總市值，累積幾天後就能看走勢。");
    }
    var m = MD();
    if (m && m.indexes.taiex.available) {
      var tx = m.indexes.taiex;
      out.push("加權指數收盤 <b>" + thou(tx.last) + "</b>（" + esc(tx.prev ? fmtPct((tx.last / tx.prev - 1) * 100, { forceSign: true }) : "—") + "），資料日 " + esc(m.tradeDate || "—") + "。");
    }
    return out;
  }

  /* ---------------- 大盤溫度（真實資料版） ---------------- */
  function marketSignal() {
    var m = MD();
    if (!m || !m.indexes.taiex.available) {
      return { light: "⚪ 資料暫缺", color: "#8ea0bf", note: "加權指數資料尚未建立或暫缺（等 update_market 管線執行）。", marginNote: "", above: null, ma20: null, three: null, margin: null };
    }
    var tx = m.indexes.taiex;
    var h = tx.history || [];
    var ma20 = 0, n = Math.min(20, h.length);
    for (var i = h.length - n; i < h.length; i++) { ma20 += h[i].c; }
    ma20 = n > 0 ? ma20 / n : 0;
    var above = tx.last >= ma20;
    var three = null;
    if (m.institutions.available && m.institutions.rows.length >= 3) {
      three = 0;
      m.institutions.rows.slice(-3).forEach(function (r) { three += (r.foreign || 0) + (r.trust || 0) + (r.dealer || 0); });
      three = Math.round(three * 10) / 10;
    }
    var score = (above ? 1 : -1) + (three == null ? 0 : (three > 0 ? 1 : (three < 0 ? -1 : 0)));
    var light, color, note;
    if (score >= 1) {
      light = "🟢 綠燈（偏多／偏熱）"; color = "#2fd18a";
      note = "大盤站在 20 日均線之上" + (three != null && three > 0 ? "，法人近 3 日合計買超" : "") + "。市場偏多，照自己的節奏追蹤就好，不必急著動作。";
    } else if (score <= -1) {
      light = "🔴 紅燈（偏空／警戒）"; color = "#ff5c5c";
      note = "大盤跌破 20 日均線" + (three != null && three < 0 ? "，法人近 3 日合計賣超" : "") + "。留意大跌與追繳風險，現金留多一點。";
    } else {
      light = "🟡 黃燈（中性觀望）"; color = "#ffaa3c";
      note = "均線位置與法人動向訊號不一致。建議先觀望，等方向更清楚再說。";
    }
    var marginNote = "";
    if (m.margin.available) {
      marginNote = "融資餘額 " + thou(m.margin.finShares) + " 張・融券餘額 " + thou(m.margin.shortShares) + " 張（" + esc(m.margin.asOf || "—") + "）";
    } else {
      marginNote = "融資融券資料暫缺";
    }
    return { light: light, color: color, note: note, marginNote: marginNote, above: above, ma20: Math.round(ma20), three: three, margin: m.margin.available ? m.margin.finShares : null };
  }


  /* 對外資料介面 */
  window.PortfolioData = {
    fx: curFx,
    state: state,
    marketData: function () { return MD(); },
    loadLocal: loadLocal,
    export: exportData,
    applyRemote: applyRemote,
    persist: persist,
    quoteOf: quoteOf,
    valueOf: valueOf,
    costOf: costOf,
    dayPnlOf: dayPnlOf,
    viewHoldings: viewHoldings,
    calcBuy: calcBuy,
    calcSell: calcSell,
    valuation: valuation,
    realizedFromTrades: realizedFromTrades,
    concentration: concentration,
    sectors: sectors,
    perfRows: perfRows,
    sparkInfo: sparkInfo,
    insights: insights,
    marketSignal: marketSignal,
    recordSnapshot: recordSnapshot
  };


  /* =============================================================
     DOM 建構與渲染
     ============================================================= */
  var root = null, built = false, charts = {};

  function buildShell() {
    var lines = [
      "<div class='pd-inner'>",
      "<div class='pd-title-row'>",
      "<div><h1 class='pd-title'>台美股資產儀表板</h1><div class='pd-sub' id='pd-sub'>真實盤後資料・資料來源 TWSE/TPEx 官方與 Yahoo・缺漏欄位明確標示暫缺</div></div>",
      "<div class='pd-top-actions'>",
      "<span id='pf-sync-status' class='pd-badge pd-badge-gray'>本地模式</span>",
      "<div class='pd-chips' id='pd-cur'>",
      "<button data-cur='TWD' class='pd-chip active'>台幣</button>",
      "<button data-cur='USD' class='pd-chip'>美元</button>",
      "</div>",
      "<button id='pd-sync-inv' class='pd-btn'>📥 從紀念品庫存同步</button>",
      "<label class='pd-toggle' title='把零股從儀表板計算與同步中隱藏'><input type='checkbox' id='pd-hide1'>隱藏零股 ≤</label>",
      "<input type='number' id='pd-minshares' min='1' max='20' value='3' style='width:56px;background:#0f1626;border:1px solid #223052;color:#e5eaf3;border-radius:8px;padding:5px 6px;font-size:12px;' title='零股門檻：股數 ≤ 此值視為紀念品零股'>",
      "<label class='pd-toggle' style='border:none;background:transparent;padding:5px 0;'>股</label>",
      "<button id='pd-manage' class='pd-btn pd-btn-primary'>管理持股 / 匯入</button>",
      "</div></div>",
      "<div class='pd-tabs' id='pd-tabs'>",
      "<button data-tab='overview' class='pd-tab active'>總覽</button>",
      "<button data-tab='attribution' class='pd-tab'>今日歸因 & 提醒</button>",
      "<button data-tab='fundamental' class='pd-tab'>基本面 & 股利</button>",
      "<button data-tab='health' class='pd-tab'>帳戶健檢</button>",
      "<button data-tab='calendar' class='pd-tab'>表現追蹤</button>",
      "<button data-tab='market' class='pd-tab'>大盤溫度</button>",
      "</div>",
      "<div id='pd-tab-overview' class='pd-pane active'>",
      "<div class='pd-tabhint'>💡 這頁看整體：先看「總資產市值」和「今日損益」就好（紅＝賺、綠＝賠）；全部用真實收盤價計算，無報價的股票不會被亂算進來。</div>",
      "<div class='pd-kpis' id='pd-ov-kpis'></div>",
      "<div class='pd-grid pd-grid-2'>",
      "<div class='pd-card'><div class='pd-card-title'>資產走勢（每日快照累積）</div><div class='pd-chartbox'><canvas id='pd-ov-asset'></canvas></div></div>",
      "<div class='pd-card'><div class='pd-card-title'>今日持股漲跌比例</div><div class='pd-chartbox'><canvas id='pd-ov-updown'></canvas></div></div>",
      "<div class='pd-card'><div class='pd-card-title'>持股市值排行（真實收盤價）</div><div class='pd-chartbox pd-tall'><canvas id='pd-ov-rank'></canvas></div></div>",
      "<div class='pd-card'><div class='pd-card-title'>台股 / 美股配置</div><div class='pd-chartbox'><canvas id='pd-ov-mix'></canvas></div></div>",
      "</div>",
      "<div class='pd-insights' id='pd-ov-insights'></div>",
      "</div>",
      "<div id='pd-tab-attribution' class='pd-pane'>",
      "<div class='pd-tabhint'>💡 這頁回答「今天誰在賺、誰在賠」：長條越長＝影響越大（用真實昨收價計算）；最下面是近期該留意的事件提醒。</div>",
      "<div class='pd-grid pd-grid-2' id='pd-at-focus'></div>",
      "<div class='pd-card'><div class='pd-card-title'>今日損益來源（紅＝賺・綠＝賠，由上到下排序）</div><div class='pd-chartbox pd-tall'><canvas id='pd-at-bar'></canvas></div></div>",
      "<div class='pd-card'><div class='pd-card-title'>近期事件與提醒</div><div id='pd-at-events' class='pd-events'></div></div>",
      "</div>",
      "<div id='pd-tab-fundamental' class='pd-pane'>",
      "<div class='pd-tabhint'>💡 這頁看公司體質：本益比＝回本年數（越低越便宜但不絕對）、殖利率＝每年配的現金比率、營收 YoY＝生意有沒有變好。指標來自證交所官方，缺的會顯示 —。</div>",
      "<div class='pd-chips' id='pd-fd-syms' style='margin-bottom:10px;'></div>",
      "<div class='pd-card' id='pd-fd-detail'></div>",
      "<div class='pd-grid pd-grid-2'>",
      "<div class='pd-card' id='pd-fd-divcard'></div>",
      "<div class='pd-card'><div class='pd-card-title'>各持股現金殖利率（證交所官方）</div><div class='pd-chartbox'><canvas id='pd-fd-div'></canvas></div></div>",
      "</div></div>",
      "<div id='pd-tab-health' class='pd-pane'>",
      "<div class='pd-tabhint'>💡 這頁幫投資組合做體檢：集中度太高＝雞蛋放在同一籃；「無報價／成本待補」清單提醒你哪些數字還不準。</div>",
      "<div class='pd-grid pd-grid-2'>",
      "<div class='pd-card'><div class='pd-card-title'>持股集中度（前三大占比）</div><div class='pd-chartbox'><canvas id='pd-hl-conc'></canvas></div></div>",
      "<div class='pd-card'><div class='pd-card-title'>產業配置（證交所產業別）</div><div class='pd-chartbox'><canvas id='pd-hl-sector'></canvas></div></div>",
      "<div class='pd-card' id='pd-hl-issues'></div>",
      "<div class='pd-card' id='pd-hl-closed'></div>",
      "</div></div>",
      "<div id='pd-tab-calendar' class='pd-pane'>",
      "<div class='pd-tabhint'>💡 這頁追蹤個股表現：今日漲跌用真實昨收計算；近 60 日報酬只在有歷史資料時顯示，沒有的標「暫缺」。</div>",
      "<div class='pd-card'><div class='pd-card-title' id='pd-snap-note'>個股表現（點標題排序）</div><div id='pd-perf-table'></div></div>",
      "<div class='pd-card'><div class='pd-card-title'>股價位置與狀態（真實歷史）</div><div id='pd-sparks' class='pd-sparks'></div></div>",
      "</div>",
      "<div id='pd-tab-market' class='pd-pane'>",
      "<div class='pd-tabhint'>💡 這頁看市場冷熱：燈號＝現在的市場氛圍（🟢偏多、🟡觀望、🔴警戒）；融資維持率是斷頭潮觀察指標，官方無每日大盤值時會標示暫缺。</div>",
      "<div class='pd-card' id='pd-mk-light'></div>",
      "<div class='pd-grid pd-grid-2'>",
      "<div class='pd-card'><div class='pd-card-title'>加權指數 & 櫃買指數（真實日線）</div><div class='pd-chartbox pd-tall'><canvas id='pd-mk-index'></canvas></div><div id='pd-mk-tpex-note' class='pd-note' style='margin-top:6px;'></div></div>",
      "<div class='pd-card'><div class='pd-card-title'>融資餘額走勢（官方張數・每日累積）</div><div class='pd-chartbox pd-tall'><canvas id='pd-mk-margin'></canvas></div><details class='pd-teach'><summary>▶ 怎麼看（融資維持率 130% / 140% / 165%）</summary><div>融資維持率＝擔保品市值 ÷ 融資金額，低於 130% 會被強制追繳（斷頭線）、140% 以下進入警戒、165% 以上算安全。證交所沒有公布「大盤」每日維持率，所以這裡標示暫缺，改看融資餘額張數變化：餘額暴增＝散戶進場（常在高點）、快速下降＝斷頭或停損賣壓。</div></details></div>",
      "</div>",
      "<div class='pd-card'><div class='pd-card-title'>三大法人買賣超（近 10 個交易日）</div><div class='pd-chartbox pd-tall'><canvas id='pd-mk-inst'></canvas></div><div id='pd-mk-inst-note' class='pd-note' style='margin-top:6px;'></div></div>",
      "</div>",
      "<div id='pd-modal' class='pd-modal' style='display:none;'>",
      "<div class='pd-modal-panel'>",
      "<div class='pd-modal-head'><div>管理台美股持股 / 買賣記帳 / 匯入</div><button id='pd-modal-close'>✕</button></div>",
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
      "<div id='pd-trade-form' style='display:none;background:#0f1626;border:1px solid #223052;border-radius:10px;padding:10px;margin-bottom:12px;'>",
      "<div class='pd-hint' id='pd-trade-title'>買進 / 賣出</div>",
      "<div class='pd-form' style='margin-bottom:6px;'>",
      "<input id='pd-t-shares' type='number' min='1' placeholder='股數'>",
      "<input id='pd-t-price' type='number' min='0' step='0.01' placeholder='成交單價'>",
      "<input id='pd-t-date' type='date'>",
      "<input id='pd-t-note' placeholder='備註（選填）'>",
      "<button id='pd-t-confirm' class='pd-btn pd-btn-primary'>確認</button>",
      "<button id='pd-t-cancel' class='pd-btn'>取消</button>",
      "</div></div>",
      "<div class='pd-import'>",
      "<div class='pd-hint'>批次匯入：每行「市場,股號,股名,股數,平均成本,預估配息/股」（市場填 TW 或 US，可留空預設 TW）</div>",
      "<textarea id='pd-f-import' rows='3' placeholder='TW,2884,玉山金,500,27.5,0.88'></textarea>",
      "<button id='pd-f-import-btn' class='pd-btn' style='margin-top:8px;'>匯入</button>",
      "</div>",
      "<div id='pd-holdlist' class='pd-holdlist'></div>",
      "<div id='pd-tradelist' class='pd-holdlist' style='max-height:220px;'></div>",
      "</div></div>",
      "</div>"
    ];
    root.innerHTML = lines.join(NL);
    wire();
    built = true;
  }


  function wire() {
    document.getElementById("pd-hide1").checked = !!state.hideZeroLot;
    document.getElementById("pd-hide1").addEventListener("change", function () {
      state.hideZeroLot = this.checked;
      persist(false);
      renderAll();
    });
    document.getElementById("pd-minshares").addEventListener("change", function () {
      var n = Math.floor(Number(this.value));
      if (!(n >= 1 && n <= 20)) { this.value = String(state.minShares); return; }
      state.minShares = n;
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
    document.getElementById("pd-manage").addEventListener("click", openModal);
    document.getElementById("pd-modal-close").addEventListener("click", closeModal);
    document.getElementById("pd-modal").addEventListener("click", function (e) {
      if (e.target.id === "pd-modal") { closeModal(); }
    });
    document.getElementById("pd-f-add").addEventListener("click", addHolding);
    document.getElementById("pd-f-save").addEventListener("click", saveHolding);
    document.getElementById("pd-f-import-btn").addEventListener("click", importHoldings);
    document.getElementById("pd-t-confirm").addEventListener("click", confirmTrade);
    document.getElementById("pd-t-cancel").addEventListener("click", cancelTrade);
    document.getElementById("pd-holdlist").addEventListener("click", function (e) {
      var buy = e.target.closest("button[data-buy]");
      var sell = e.target.closest("button[data-sell]");
      var ed = e.target.closest("button[data-edit]");
      var del = e.target.closest("button[data-del]");
      if (buy) { openTrade(parseInt(buy.getAttribute("data-buy"), 10), "buy"); }
      if (sell) { openTrade(parseInt(sell.getAttribute("data-sell"), 10), "sell"); }
      if (ed) { startEdit(parseInt(ed.getAttribute("data-edit"), 10)); }
      if (del) {
        var i = parseInt(del.getAttribute("data-del"), 10);
        if (confirm("確定刪除「" + state.holdings[i].name + "」？（不影響已存在的交易紀錄）")) {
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

  /* ---------------- 總覽 ---------------- */
  function renderOverview() {
    var v = valuation(state.holdings);
    var m = MD();
    var fxNote = (m && m.fx && m.fx.available) ? "" : "（匯率暫缺，以 " + curFx() + " 顯示）";
    var ups = 0, downs = 0, flat = 0;
    v.per.forEach(function (p) { if (p.changePct == null) { return; } if (p.changePct > 0) { ups++; } else if (p.changePct < 0) { downs++; } else { flat++; } });
    var needCost = state.holdings.filter(function (h) { return !(h.avgCost > 0); }).length;
    document.getElementById("pd-ov-kpis").innerHTML =
      kpiCard("總資產市值（真實收盤價）", esc(fmtMoney(dv(v.totalValue))),
        "台股 " + esc(fmtMoney(dv(v.twValue))) + "・美股 " + esc(fmtMoney(dv(v.usValue))) + esc(fxNote) + (v.missing.length ? "・<span class='pd-miss'>" + v.missing.length + " 檔無報價未計入</span>" : "")) +
      kpiCard("今日損益", "<span class='" + pctCls(v.dayPnl) + "'>" + esc(fmtMoney(v.dayPnl, { forceSign: true })) + "<span class='pd-kpi-pct'>" + esc(v.dayPnl && v.totalValue ? fmtPct(v.dayPnl / (v.totalValue - v.dayPnl) * 100, { forceSign: true }) : "—") + "</span></span>",
        "以真實昨收價計算" + (v.missing.length ? "・無報價標的不計" : "")) +
      kpiCard("未實現損益", "<span class='" + pctCls(v.unrealized) + "'>" + esc(fmtMoney(v.unrealized, { forceSign: true })) + "</span>",
        needCost ? "<span class='pd-miss'>" + needCost + " 檔成本待補，此數字暫不準</span>" : "市值 − 持有成本") +
      kpiCard("已實現損益（交易紀錄）", "<span class='" + pctCls(v.realized) + "'>" + esc(fmtMoney(v.realized, { forceSign: true })) + "</span>",
        state.trades.length + " 筆交易紀錄・在管理彈窗買進/賣出記帳");
    var snap = state.snapshots;
    if (snap.length >= 2) {
      mkChart("pd-ov-asset", {
        type: "line",
        data: { labels: snap.map(function (s) { return s.d.slice(5); }), datasets: [{ label: "總資產市值", data: snap.map(function (s) { return dv(s.v); }), borderColor: C_ACC, backgroundColor: "rgba(91,140,255,0.14)", fill: true, tension: 0.25, pointRadius: 2, borderWidth: 2 }] },
        options: { maintainAspectRatio: false, interaction: { mode: "index", intersect: false }, plugins: { legend: { display: false }, tooltip: TOOLTIP_MONEY }, scales: { x: { ticks: { maxTicksLimit: 8 } }, y: { ticks: { maxTicksLimit: 6, callback: moneyTick } } } }
      });
    } else {
      setFallbackText("pd-ov-asset", "快照累積中：每天開啟儀表板會自動記錄當日總市值（目前 " + snap.length + " 天），累積 2 天以上就會畫出走勢。");
    }
    mkChart("pd-ov-updown", {
      type: "doughnut",
      data: { labels: ["上漲", "下跌", "持平/無資料"], datasets: [{ data: [ups, downs, flat], backgroundColor: [C_UP, C_DOWN, "#33415c"], borderWidth: 0 }] },
      options: { maintainAspectRatio: false, plugins: { legend: { position: "right", labels: { boxWidth: 12, font: { size: 11 } } } } }
    });
    var rank = v.per.filter(function (p) { return p.value != null; }).sort(function (a, b) { return b.value - a.value; }).slice(0, 10);
    mkChart("pd-ov-rank", {
      type: "bar",
      data: { labels: rank.map(function (p) { return p.h.name + "（" + p.h.symbol + "）"; }), datasets: [{ label: "持股市值", data: rank.map(function (p) { return dv(p.value); }), backgroundColor: rank.map(function (p) { return p.h.market === "TW" ? "#3b82f6" : "#2fd18a"; }), borderWidth: 0 }] },
      options: { indexAxis: "y", maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: TOOLTIP_MONEY }, scales: { x: { ticks: { maxTicksLimit: 6, callback: moneyTick } } } }
    });
    mkChart("pd-ov-mix", {
      type: "doughnut",
      data: { labels: ["台股", "美股"], datasets: [{ data: [dv(v.twValue), dv(v.usValue)], backgroundColor: ["#3b82f6", "#2fd18a"], borderWidth: 0 }] },
      options: { maintainAspectRatio: false, plugins: { legend: { position: "right", labels: { boxWidth: 12, font: { size: 11 } } }, tooltip: TOOLTIP_MONEY } }
    });
    document.getElementById("pd-ov-insights").innerHTML = insights().map(function (t) { return "<div class='pd-insight'>" + t + "</div>"; }).join("");
  }
  function setFallbackText(id, text) {
    var box = document.getElementById(id);
    if (!box) { return; }
    var wrap = box.parentNode;
    var fb = wrap.querySelector(".pd-fallback");
    if (!fb) { fb = document.createElement("div"); fb.className = "pd-fallback"; wrap.appendChild(fb); }
    fb.textContent = text;
  }

  /* ---------------- 今日歸因 & 提醒 ---------------- */
  function renderAttribution() {
    var v = valuation(state.holdings);
    var rows = v.per.filter(function (p) { return p.dayPnl != null; }).sort(function (a, b) { return b.dayPnl - a.dayPnl; });
    var best = rows[0], worst = rows[rows.length - 1];
    var focusHtml = "";
    if (best) {
      focusHtml += "<div class='pd-card'><div class='pd-card-title'>今日最大貢獻</div><div style='font-size:20px;font-weight:800;color:#fff;'>" + esc(best.h.name) + " <span class='up'>" + esc(fmtMoney(best.dayPnl, { forceSign: true })) + "</span></div><div class='pd-kpi-sub'>單日 " + esc(fmtPct(best.changePct || 0, { forceSign: true })) + "・持值 " + esc(fmtMoney(dv(best.value))) + "</div></div>";
    }
    if (worst && rows.length > 1) {
      focusHtml += "<div class='pd-card'><div class='pd-card-title'>今日最大拖累</div><div style='font-size:20px;font-weight:800;color:#fff;'>" + esc(worst.h.name) + " <span class='down'>" + esc(fmtMoney(worst.dayPnl, { forceSign: true })) + "</span></div><div class='pd-kpi-sub'>單日 " + esc(fmtPct(worst.changePct || 0, { forceSign: true })) + "・持值 " + esc(fmtMoney(dv(worst.value))) + "</div></div>";
    }
    document.getElementById("pd-at-focus").innerHTML = focusHtml || "<div class='pd-card'><div class='pd-card-title'>今日最大貢獻</div><div class='pd-kpi-sub'>尚無可計算的持股（先新增持股或等行情資料建立）</div></div>";
    mkChart("pd-at-bar", {
      type: "bar",
      data: {
        labels: rows.map(function (p) { return p.h.name + "（" + p.h.symbol + "）"; }),
        datasets: [{ label: "今日損益", data: rows.map(function (p) { return dv(p.dayPnl); }), backgroundColor: rows.map(function (p) { return p.dayPnl >= 0 ? C_UP : C_DOWN; }), borderWidth: 0 }]
      },
      options: { indexAxis: "y", maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: TOOLTIP_MONEY }, scales: { x: { ticks: { maxTicksLimit: 6, callback: moneyTick } } } }
    });
    var today = new Date();
    document.getElementById("pd-at-events").innerHTML = EVENTS.map(function (ev) {
      var d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + ev.offset);
      var dateStr = (d.getMonth() + 1) + "/" + d.getDate() + (ev.offset < 0 ? "（已過）" : "");
      return "<div class='pd-event'><div class='pd-event-date'>" + dateStr + "</div><div class='pd-event-body'>" + esc(ev.title) + "<span class='pd-event-tag'>" + esc(ev.tag) + "</span><div class='pd-event-note'>" + esc(ev.note) + "</div></div></div>";
    }).join("");
  }

  /* ---------------- 基本面 & 股利（官方指標 + 新手燈號 + 白話教學） ---------------- */
  function fdLights(q) {
    var tags = [];
    if (q.yieldPct != null) { tags.push(q.yieldPct >= 5 ? "<span class='pd-lt pd-lt-g'>殖利率高（" + esc(fmtPct(q.yieldPct)) + "）</span>" : (q.yieldPct < 1.5 ? "<span class='pd-lt pd-lt-y'>殖利率偏低（" + esc(fmtPct(q.yieldPct)) + "）</span>" : "<span class='pd-lt pd-lt-muted-tag'>殖利率普通（" + esc(fmtPct(q.yieldPct)) + "）</span>")); }
    if (q.revYoY != null) { tags.push(q.revYoY > 0 ? "<span class='pd-lt pd-lt-g'>營收成長（YoY +" + esc(fmtPct(q.revYoY)) + "）</span>" : "<span class='pd-lt pd-lt-r'>營收衰退（YoY " + esc(fmtPct(q.revYoY)) + "）</span>"); }
    if (q.pe != null) { tags.push(q.pe > 30 ? "<span class='pd-lt pd-lt-y'>本益比偏高（" + esc(num1(q.pe)) + " 倍）</span>" : (q.pe < 15 ? "<span class='pd-lt pd-lt-g'>本益比低（" + esc(num1(q.pe)) + " 倍）</span>" : "<span class='pd-lt pd-lt-muted-tag'>本益比適中（" + esc(num1(q.pe)) + " 倍）</span>")); }
    if (q.netMargin != null) { tags.push(q.netMargin > 0 ? "<span class='pd-lt pd-lt-g'>穩定獲利（稅後淨利率 " + esc(fmtPct(q.netMargin)) + "）</span>" : "<span class='pd-lt pd-lt-r'>本季虧損</span>"); }
    if (!tags.length) { tags.push("<span class='pd-lt pd-lt-muted-tag'>此檔暫無官方指標（如 ETF 或資料暫缺）</span>"); }
    return tags.join("");
  }
  function num1(v) { return Math.round(v * 10) / 10; }
  function dash(v, fmt) { return (v == null || !isFinite(v)) ? "—" : (fmt ? fmt(v) : String(v)); }
  function renderFundamental() {
    var held = viewHoldings();
    if (!state.revSym || !held.some(function (h) { return h.symbol === state.revSym; })) { state.revSym = held.length ? held[0].symbol : null; }
    document.getElementById("pd-fd-syms").innerHTML = held.map(function (h) {
      return "<button data-sym='" + esc(h.symbol) + "' class='pd-chip" + (h.symbol === state.revSym ? " active" : "") + "'>" + esc(h.symbol + " " + h.name) + "</button>";
    }).join("") || "<span class='pd-hint'>尚無持股，先到「管理持股」新增。</span>";
    var hit = held.filter(function (h) { return h.symbol === state.revSym; })[0];
    var detail = document.getElementById("pd-fd-detail");
    if (!hit) { detail.innerHTML = "<div class='pd-card-title'>白話基本面</div><div class='pd-note'>先新增持股就能看每檔的官方指標與新手燈號。</div>"; }
    else {
      var q = quoteOf(hit);
      var priceLine = q.missing ? "<span class='pd-miss'>無報價</span> " + esc(q.note || "") : "<b style='color:#fff;font-size:18px;'>" + esc(fmtMoney(hit.market === "US" ? q.price * curFx() : q.price)) + "</b> <span class='" + pctCls(q.changePct || 0) + "'>" + esc(fmtPct(q.changePct || 0, { forceSign: true })) + "</span>（昨收 " + esc(fmtMoney(hit.market === "US" ? (q.prev || 0) * curFx() : q.prev)) + "・來源 " + esc(q.source || "—") + "）";
      detail.innerHTML =
        "<div class='pd-card-title'>白話基本面：" + esc(hit.symbol + " " + hit.name) + (q.finQuarter ? "（財報 " + esc(q.finQuarter) + "）" : "") + "</div>" +
        "<div style='margin-bottom:8px;'>" + priceLine + "</div>" +
        "<div class='pd-tag-row'>" + fdLights(q) + "</div>" +
        "<div class='pd-detail-grid'>" +
        "<div class='pd-dg'><div class='k'>本益比（PE）</div><div class='v'>" + esc(dash(q.pe, num1) + (q.pe ? " 倍" : "")) + "</div></div>" +
        "<div class='pd-dg'><div class='k'>股價淨值比（PB）</div><div class='v'>" + esc(dash(q.pb, num1) + (q.pb ? " 倍" : "")) + "</div></div>" +
        "<div class='pd-dg'><div class='k'>現金殖利率</div><div class='v'>" + esc(dash(q.yieldPct, function (x) { return fmtPct(x); })) + "</div></div>" +
        "<div class='pd-dg'><div class='k'>最新月營收</div><div class='v'>" + esc(dash(q.revYi, function (x) { return num1(x) + " 億"; })) + "<div class='k' style='margin-top:2px;'>" + esc(dash(q.revMonth, function (x) { return "民國 " + x; })) + "</div></div></div>" +
        "<div class='pd-dg'><div class='k'>營收 YoY / MoM</div><div class='v'>" + esc(dash(q.revYoY, function (x) { return fmtPct(x, { forceSign: true }); })) + " / " + esc(dash(q.revMoM, function (x) { return fmtPct(x, { forceSign: true }); })) + "</div></div>" +
        "<div class='pd-dg'><div class='k'>毛利率</div><div class='v'>" + esc(dash(q.grossMargin, function (x) { return fmtPct(x); })) + "</div></div>" +
        "<div class='pd-dg'><div class='k'>稅後純益率</div><div class='v'>" + esc(dash(q.netMargin, function (x) { return fmtPct(x); })) + "</div></div>" +
        "<div class='pd-dg'><div class='k'>最新季 EPS</div><div class='v'>" + esc(dash(q.epsQ, function (x) { return x + " 元"; })) + "</div></div>" +
        "<div class='pd-dg'><div class='k'>" + (hit.market === "US" ? "EPS (TTM) / ROE" : "ROE") + "</div><div class='v'>" + (hit.market === "US" ? esc(dash(q.epsTtm, function (x) { return x + " 元"; })) + " / " + esc(dash(q.roe, function (x) { return fmtPct(x); })) : "—") + "</div></div>" +
        "</div>" +
        "<details class='pd-teach'><summary>▶ 怎麼看，點開看說明</summary><div>本益比＝股價 ÷ 每年賺的錢，可粗略想成「幾年回本」，高低要跟同產業比；殖利率＝每年配的現金 ÷ 股價，5% 以上算不錯但要注意能不能持續；營收 YoY＝跟去年同期比生意有沒有變大；毛利率高＝產品有定價能力。單一指標好壞不等於該買該賣，要合起來看。</div></details>";
    }
    var divTotal = 0, divRows = [];
    viewHoldings().forEach(function (h) {
      var est = h.shares * (h.divEst || 0) * fxOf(h);
      if (est > 0) { divTotal += est; }
      var q = quoteOf(h);
      if (!q.missing && q.yieldPct != null) { divRows.push({ name: h.symbol + " " + h.name, y: q.yieldPct }); }
    });
    document.getElementById("pd-fd-divcard").innerHTML =
      "<div class='pd-card-title'>持股股利總覽（依你輸入的預估配息）</div>" +
      "<div class='pd-note'>預估全年股利現金流 <b style='color:#fff;'>" + esc(fmtMoney(dv(divTotal))) + "</b>。<br>個股官方殖利率見右圖；未填預估配息的持股不會計入。</div>" +
      "<details class='pd-teach'><summary>▶ 怎麼看，點開看說明</summary><div>「預估年配息/股」是你在管理持股自己填的數字（可在券商或公開資訊觀測站查到），乘上股數就是這檔一年大約領到的現金。右邊的殖利率是證交所官方用最近股價與配息算的，兩者對照可以檢查自己估得準不準。</div></details>";
    if (divRows.length) {
      mkChart("pd-fd-div", {
        type: "bar",
        data: { labels: divRows.map(function (r) { return r.name; }), datasets: [{ label: "現金殖利率（%）", data: divRows.map(function (r) { return r.y; }), backgroundColor: "rgba(91,140,255,0.55)", borderWidth: 0 }] },
        options: { indexAxis: "y", maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (ctx) { return "殖利率 " + ctx.parsed.x + "%"; } } } }, scales: { x: { ticks: { maxTicksLimit: 6, callback: function (v2) { return v2 + "%"; } } } } }
      });
    } else {
      setFallbackText("pd-fd-div", "尚無持股的官方殖利率資料（ETF 或資料暫缺時不顯示）。");
    }
  }

  /* ---------------- 帳戶健檢 ---------------- */
  function renderHealth() {
    var conc = concentration();
    var others = Math.max(0, conc.total - conc.top.reduce(function (a, t) { return a + t.v; }, 0));
    var cc = ["#3b82f6", "#8b5cf6", "#f59e0b"];
    mkChart("pd-hl-conc", {
      type: "bar",
      data: {
        labels: ["持股結構"],
        datasets: conc.top.map(function (t, i) { return { label: "No." + (i + 1) + " " + t.name + "（" + fmtPct(t.pct) + "）", data: [dv(t.v)], backgroundColor: cc[i], stack: "s", borderWidth: 0 }; }).concat([{ label: "其他", data: [dv(others)], backgroundColor: "#28324b", stack: "s", borderWidth: 0 }])
      },
      options: { indexAxis: "y", maintainAspectRatio: false, plugins: { legend: { labels: { boxWidth: 12, font: { size: 11 } } }, tooltip: TOOLTIP_MONEY }, scales: { x: { stacked: true, ticks: { maxTicksLimit: 6, callback: moneyTick } }, y: { stacked: true } } }
    });
    var secs = sectors();
    var palette = ["#3b82f6", "#8b5cf6", "#f59e0b", "#2fd18a", "#ff5c5c", "#38bdf8", "#a3e635", "#f472b6", "#64748b"];
    if (secs.length) {
      mkChart("pd-hl-sector", {
        type: "doughnut",
        data: { labels: secs.map(function (s) { return s.name; }), datasets: [{ data: secs.map(function (s) { return dv(s.v); }), backgroundColor: secs.map(function (s, i) { return palette[i % palette.length]; }), borderWidth: 0 }] },
        options: { maintainAspectRatio: false, plugins: { legend: { position: "right", labels: { boxWidth: 12, font: { size: 11 } } }, tooltip: TOOLTIP_MONEY } }
      });
    } else {
      setFallbackText("pd-hl-sector", "尚無可計算市值的持股。");
    }
    var v = valuation(state.holdings);
    var issues = "";
    if (v.missing.length) {
      issues += "<div class='pd-card-title'>無報價標的（未計入總資產）</div><div class='pd-note'>" + v.missing.map(function (x) { return "・<b>" + esc(x.market + ":" + x.symbol + " " + x.name) + "</b>（" + esc(x.note || "無報價") + "）"; }).join("<br>") + "<br>把股號加入 update_market.py 的涵蓋清單或等管線更新後就會有報價。</div>";
    }
    var needCost = state.holdings.filter(function (h) { return !(h.avgCost > 0); });
    if (needCost.length) {
      issues += "<div class='pd-card-title' style='margin-top:10px;'>成本待補</div><div class='pd-note'>" + needCost.map(function (h) { return "・<b>" + esc(h.symbol + " " + h.name) + "</b>（" + thou(h.shares) + " 股）"; }).join("<br>") + "<br>到「管理持股」補上平均成本，未實現損益才會準確。</div>";
    }
    var hidden = state.holdings.length - viewHoldings().length;
    if (hidden > 0 && state.hideZeroLot) {
      issues += "<div class='pd-card-title' style='margin-top:10px;'>已隱藏零股</div><div class='pd-note'>" + hidden + " 檔股數 ≤ " + state.minShares + " 的零股已從儀表板計算隱藏（可用上方開關調整）。</div>";
    }
    document.getElementById("pd-hl-issues").innerHTML = issues || "<div class='pd-card-title'>資料健康</div><div class='pd-note'>目前沒有缺漏：報價與成本都完整 👍</div>";
    var closed = closedSummary();
    document.getElementById("pd-hl-closed").innerHTML =
      "<div class='pd-card-title'>已結清持股（賣出到 0 股）</div>" +
      (closed.length
        ? "<div class='pd-note'>" + closed.map(function (c) { return "・<b>" + esc(c.symbol + " " + c.name) + "</b>：已實現 <span class='" + pctCls(c.realized) + "'>" + esc(fmtMoney(c.realized, { forceSign: true })) + "</span>（最後交易 " + esc(c.last || "—") + "）"; }).join("<br>") + "</div>"
        : "<div class='pd-note'>還沒有完全賣出的標的。在管理彈窗對持股按「賣出」記帳，賣到 0 股後會自動移到這裡結算。</div>") +
      "<details class='pd-teach'><summary>▶ 怎麼看，點開看說明</summary><div>已實現損益＝（賣出價 − 當時平均成本）× 賣出股數，是已經落袋的賺賠；未實現損益則會隨股價浮動。兩個加起來才是這檔投資最終的總成績。</div></details>";
  }

  /* ---------------- 表現追蹤 ---------------- */
  function renderCalendarTab() {
    var snap = state.snapshots;
    document.getElementById("pd-snap-note").textContent = "個股表現（點標題排序）" + (snap.length ? "・快照已累積 " + snap.length + " 天（" + snap[0].d + " 起）" : "・快照尚未累積");
    renderPerfTable();
    renderSparks();
  }
  function renderPerfTable() {
    var rows = perfRows().sort(function (a, b) {
      var ka = state.sortKey === "h60" ? (a.h60 == null ? -1e9 : a.h60) : (a.dayPct == null ? -1e9 : a.dayPct);
      var kb = state.sortKey === "h60" ? (b.h60 == null ? -1e9 : b.h60) : (b.dayPct == null ? -1e9 : b.dayPct);
      return (ka - kb) * state.sortDir;
    });
    var html = "<table class='pd-table'><thead><tr>" +
      "<th>股號</th><th>股名</th>" +
      "<th data-key='day'>今日 " + (state.sortKey === "day" ? (state.sortDir < 0 ? "▼" : "▲") : "") + "</th>" +
      "<th data-key='h60'>近 60 日 " + (state.sortKey === "h60" ? (state.sortDir < 0 ? "▼" : "▲") : "") + "</th>" +
      "<th>持值</th></tr></thead><tbody>";
    rows.forEach(function (r) {
      html += "<tr><td><b style='color:#fff;'>" + esc(r.h.symbol) + "</b> <span class='pd-mkt " + (r.h.market === "TW" ? "pd-mkt-tw" : "pd-mkt-us") + "'>" + r.h.market + "</span></td>" +
        "<td>" + esc(r.h.name) + "</td>" +
        "<td class='" + pctCls(r.dayPct || 0) + "'>" + (r.miss ? "<span class='pd-miss'>無報價</span>" : esc(fmtPct(r.dayPct || 0, { forceSign: true }))) + "</td>" +
        "<td class='" + pctCls(r.h60 || 0) + "'>" + (r.h60 == null ? "—" : esc(fmtPct(r.h60, { forceSign: true }))) + "</td>" +
        "<td>" + (r.value == null ? "—" : esc(fmtMoney(dv(r.value)))) + "</td></tr>";
    });
    html += "</tbody></table>";
    document.getElementById("pd-perf-table").innerHTML = html;
  }
  function renderSparks() {
    var rows = viewHoldings().map(function (h) { return { h: h, v: quoteOf(h).missing ? 0 : valueOf(h) }; }).sort(function (a, b) { return b.v - a.v; });
    var html = rows.map(function (r) {
      var info = sparkInfo(r.h);
      var q = quoteOf(r.h);
      var head = "<div class='pd-spark'><div class='pd-spark-head'><span class='pd-spark-name'>" + esc(r.h.name) + "</span>" +
        "<span class='pd-tag pd-tag-" + info.cls + "'>" + esc(info.tag) + "</span></div>";
      if (info.spark == null) {
        return head + "<div class='pd-spark-sub'>" + esc(r.h.symbol) + "・" + (q.missing ? "<span class='pd-miss'>無報價</span>" : esc(fmtMoney(dv(r.h.market === "US" ? q.price * curFx() : q.price))) + " <span class='" + pctCls(q.changePct || 0) + "'>" + esc(fmtPct(q.changePct || 0, { forceSign: true })) + "</span>") + "</div><div class='pd-spark-sub'>" + esc(info.note) + "</div></div>";
      }
      var p = info.spark;
      var mn = Math.min.apply(null, p), mx = Math.max.apply(null, p);
      var w = 110, hg = 34;
      var pts = p.map(function (v, i) { var x = (i / (p.length - 1 || 1)) * w; var yv = hg - ((v - mn) / ((mx - mn) || 1)) * (hg - 4) - 2; return Math.round(x) + "," + Math.round(yv); }).join(" ");
      var lineColor = (q.changePct || 0) >= 0 ? C_UP : C_DOWN;
      return head +
        "<div style='display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:4px;'>" +
        "<div class='pd-spark-sub'>" + esc(r.h.symbol) + "・" + esc(fmtMoney(dv(r.h.market === "US" ? q.price * curFx() : q.price))) + " <span class='" + pctCls(q.changePct || 0) + "'>" + esc(fmtPct(q.changePct || 0, { forceSign: true })) + "</span></div>" +
        "<svg width='" + w + "' height='" + hg + "' viewBox='0 0 " + w + " " + hg + "'><polyline fill='none' stroke='" + lineColor + "' stroke-width='1.8' points='" + pts + "'/></svg>" +
        "</div><div class='pd-spark-sub'>" + esc(info.note) + "</div></div>";
    }).join("");
    document.getElementById("pd-sparks").innerHTML = html || "<div class='pd-hint'>尚無持股。</div>";
  }

  /* ---------------- 大盤溫度（真實資料） ---------------- */
  function renderMarket() {
    var m = MD();
    var sig = marketSignal();
    var dateLine = m ? "資料日 " + esc(m.tradeDate || "—") + "・更新於 " + esc((m.generatedAt || "").replace("T", " ").slice(0, 16) || "—") : "行情資料尚未建立";
    document.getElementById("pd-mk-light").innerHTML =
      "<div class='pd-card-title'>今日大盤燈號（白話版）</div>" +
      "<div class='pd-light-big' style='color:" + sig.color + ";'>" + esc(sig.light) + "</div>" +
      "<div class='pd-light-note'>" + esc(sig.note) + "</div>" +
      (sig.marginNote ? "<div class='pd-light-note'>" + esc(sig.marginNote) + "</div>" : "") +
      (sig.ma20 != null ? "<div class='pd-light-note'>大盤 " + (sig.above ? "站上" : "跌破") + " 20 日均線（" + thou(sig.ma20) + " 點）" + (sig.three != null ? "；法人近 3 日合計 " + (sig.three > 0 ? "+" : "") + sig.three + " 億元（官方股數×收盤估算）" : "") + "。</div>" : "") +
      "<div class='pd-note' style='margin-top:8px;'>" + dateLine + (m && m.fx && m.fx.available ? "・USD/TWD " + m.fx.usdTwd : "・匯率暫缺") + "</div>" +
      "<details class='pd-teach'><summary>▶ 怎麼看，點開看說明</summary><div>燈號由「大盤是否站上 20 日均線」＋「三大法人近 3 日買賣超方向」組成：兩者都偏多＝綠燈、都偏空＝紅燈、訊號混雜＝黃燈。燈號是氣氛參考，不是買賣訊號；真正要小心的是融資維持率跌破 130% 斷頭線後的強制賣壓。</div></details>";
    var tx = (m && m.indexes.taiex.available) ? m.indexes.taiex : null;
    var tp = (m && m.indexes.tpex.available) ? m.indexes.tpex : null;
    var labels = tx ? tx.history.map(function (x) { return x.d.slice(5); }) : [];
    var datasets = [];
    if (tx) { datasets.push({ label: "加權指數", data: tx.history.map(function (x) { return x.c; }), borderColor: C_ACC, backgroundColor: "rgba(91,140,255,0.10)", fill: true, tension: 0.25, pointRadius: 0, borderWidth: 2, yAxisID: "y" }); }
    if (tp && tp.history && tp.history.length) { datasets.push({ label: "櫃買指數", data: tp.history.map(function (x) { return x.c; }), borderColor: C_WARN, tension: 0.25, pointRadius: 0, borderWidth: 1.6, yAxisID: "y1" }); }
    if (tx) {
      mkChart("pd-mk-index", {
        type: "line",
        data: { labels: labels, datasets: datasets },
        options: {
          maintainAspectRatio: false, interaction: { mode: "index", intersect: false },
          plugins: { legend: { labels: { boxWidth: 12 } }, tooltip: { callbacks: { label: function (ctx) { return ctx.dataset.label + ": " + thou(ctx.parsed.y); } } } },
          scales: { x: { ticks: { maxTicksLimit: 8 } }, y: { ticks: { maxTicksLimit: 6, callback: function (v) { return thou(v); } } }, y1: (tp && tp.history && tp.history.length) ? { position: "right", grid: { drawOnChartArea: false }, ticks: { maxTicksLimit: 6 } } : undefined }
        }
      });
    } else {
      setFallbackText("pd-mk-index", "加權指數資料暫缺（等 update_market 管線執行後自動出現）。");
    }
    document.getElementById("pd-mk-tpex-note").innerHTML = tp ? "" : "<span class='pd-miss'>櫃買指數：暫缺</span> " + esc((m && m.indexes.tpex.note) || "官方端點目前無免費可達來源");
    var mg = (m && m.margin && m.margin.available) ? m.margin : null;
    if (mg && mg.history && mg.history.length >= 2) {
      mkChart("pd-mk-margin", {
        type: "line",
        data: { labels: mg.history.map(function (x) { return x.d.slice(5); }), datasets: [{ label: "融資餘額（張）", data: mg.history.map(function (x) { return x.finShares; }), borderColor: C_ACC, backgroundColor: "rgba(91,140,255,0.12)", fill: true, tension: 0.25, pointRadius: 2, borderWidth: 2 }] },
        options: { maintainAspectRatio: false, interaction: { mode: "index", intersect: false }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (ctx) { return thou(ctx.parsed.y) + " 張"; } } } }, scales: { x: { ticks: { maxTicksLimit: 8 } }, y: { ticks: { maxTicksLimit: 6, callback: function (v) { return thou(v); } } } } }
      });
    } else {
      var needDays = mg ? (2 - (mg.history ? mg.history.length : 0)) : 2;
      setFallbackText("pd-mk-margin", mg ? "融資餘額走勢累積中：還需 " + needDays + " 個交易日的資料（目前 " + (mg.history ? mg.history.length : 0) + " 天）。融資餘額 " + (mg.finShares ? thou(mg.finShares) : "—") + " 張・融券 " + (mg.shortShares ? thou(mg.shortShares) : "—") + " 張（" + esc(mg.asOf || "—") + "）。" : "融資融券資料暫缺。");
    }
    var inst = (m && m.institutions.available && m.institutions.rows.length) ? m.institutions : null;
    if (inst) {
      mkChart("pd-mk-inst", {
        type: "bar",
        data: {
          labels: inst.rows.map(function (r) { return r.d.slice(5); }),
          datasets: [
            { label: "外資", data: inst.rows.map(function (r) { return r.foreign; }), backgroundColor: "#3b82f6", stack: "s", borderWidth: 0 },
            { label: "投信", data: inst.rows.map(function (r) { return r.trust; }), backgroundColor: "#8b5cf6", stack: "s", borderWidth: 0 },
            { label: "自營商", data: inst.rows.map(function (r) { return r.dealer; }), backgroundColor: "#f59e0b", stack: "s", borderWidth: 0 }
          ]
        },
        options: {
          maintainAspectRatio: false, interaction: { mode: "index", intersect: false },
          plugins: { legend: { labels: { boxWidth: 12 } }, tooltip: { callbacks: { label: function (ctx) { return ctx.dataset.label + ": " + (ctx.parsed.y > 0 ? "+" : "") + ctx.parsed.y + " 億"; } } } },
          scales: { x: { stacked: true, ticks: { maxTicksLimit: 10 } }, y: { stacked: true, ticks: { maxTicksLimit: 6, callback: function (v) { return v + "億"; } } } }
        }
      });
      document.getElementById("pd-mk-inst-note").innerHTML = "單位：" + esc(inst.unit || "億元（估算）") + "。" + (m && m.disclaimers ? esc(m.disclaimers.institutions || "") : "");
    } else {
      setFallbackText("pd-mk-inst", "三大法人資料暫缺。");
      document.getElementById("pd-mk-inst-note").innerHTML = "";
    }
  }

  /* ---------------- 管理持股彈窗（含買進/賣出記帳） ---------------- */
  function openModal() { document.getElementById("pd-modal").style.display = "flex"; renderHoldList(); renderTradeList(); }
  function closeModal() {
    document.getElementById("pd-modal").style.display = "none";
    state.editing = -1;
    cancelTrade();
    document.getElementById("pd-f-add").style.display = "";
    document.getElementById("pd-f-save").style.display = "none";
  }
  function afterMutation() {
    recordSnapshot();
    persist(false);
    renderHoldList();
    renderTradeList();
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
    cancelTrade();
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
  function openTrade(i, type) {
    var h = state.holdings[i];
    if (!h) { return; }
    state.tradeIdx = i; state.tradeType = type; state.editing = -1;
    document.getElementById("pd-f-add").style.display = "";
    document.getElementById("pd-f-save").style.display = "none";
    var form = document.getElementById("pd-trade-form");
    form.style.display = "block";
    document.getElementById("pd-trade-title").innerHTML = "<b style='color:#fff;'>" + (type === "buy" ? "買進" : "賣出") + "</b> " + esc(h.market + ":" + h.symbol + " " + h.name) + (type === "sell" ? "（持有 " + thou(h.shares) + " 股・均價 " + (h.avgCost > 0 ? thou(h.avgCost) : "待補") + "）" : "");
    document.getElementById("pd-t-shares").value = "";
    document.getElementById("pd-t-price").value = "";
    document.getElementById("pd-t-date").value = new Date().toISOString().slice(0, 10);
    document.getElementById("pd-t-note").value = "";
    document.getElementById("pd-t-shares").focus();
  }
  function cancelTrade() {
    state.tradeIdx = -1; state.tradeType = null;
    var form = document.getElementById("pd-trade-form");
    if (form) { form.style.display = "none"; }
  }
  function confirmTrade() {
    var i = state.tradeIdx, type = state.tradeType;
    var h = state.holdings[i];
    if (!h || !type) { return; }
    var shares = Math.floor(Number(document.getElementById("pd-t-shares").value));
    var price = Number(document.getElementById("pd-t-price").value);
    var date = document.getElementById("pd-t-date").value || new Date().toISOString().slice(0, 10);
    var note = document.getElementById("pd-t-note").value.trim();
    if (type === "buy") {
      var r = calcBuy(h, shares, price);
      if (!r.ok) { alert(r.reason); return; }
      h.shares = r.shares;
      h.avgCost = Math.round(r.avgCost * 100) / 100;
      state.trades.push({ id: String(Date.now()), market: h.market, symbol: h.symbol, name: h.name, type: "buy", shares: shares, price: price, date: date, note: note, realized: null });
    } else {
      var r2 = calcSell(h, shares, price);
      if (!r2.ok) { alert(r2.reason); return; }
      var realized = Math.round(r2.realized * 100) / 100;
      h.shares = r2.shares;
      state.trades.push({ id: String(Date.now()), market: h.market, symbol: h.symbol, name: h.name, type: "sell", shares: shares, price: price, date: date, note: note, realized: realized });
      if (h.shares === 0) { state.holdings.splice(i, 1); }
    }
    cancelTrade();
    afterMutation();
  }
  function renderHoldList() {
    var needCost = state.holdings.filter(function (h) { return !(h.avgCost > 0); }).length;
    var html = (needCost ? "<div class='pd-cost-warn'>⚠️ 有 " + needCost + " 檔持股成本「待補」，累計損益與報酬率暫會失真，請在上方表單補上平均成本。</div>" : "") +
      state.holdings.map(function (h, i) {
        var q = quoteOf(h);
        var px = q.missing ? "<span class='pd-miss'>無報價</span>" : esc(fmtMoney(dv(h.market === "US" ? q.price * curFx() : q.price))) + " <span class='" + pctCls(q.changePct || 0) + "'>" + esc(fmtPct(q.changePct || 0, { forceSign: true })) + "</span>";
        return "<div class='pd-hold'>" +
          "<span class='pd-mkt " + (h.market === "TW" ? "pd-mkt-tw" : "pd-mkt-us") + "'>" + h.market + "</span>" +
          "<span class='grow'><b style='color:#fff;'>" + esc(h.symbol) + "</b> " + esc(h.name) + "</span>" +
          "<span>" + thou(h.shares) + " 股</span><span>成本 " + (h.avgCost > 0 ? thou(h.avgCost) : "<span class='pd-tag pd-tag-muted'>待補</span>") + "</span><span>現價 " + px + "</span>" +
          "<button class='pd-btn pd-btn-primary' data-buy='" + i + "'>買進</button>" +
          "<button class='pd-btn' data-sell='" + i + "'>賣出</button>" +
          "<button class='pd-btn' data-edit='" + i + "'>編輯</button>" +
          "<button class='pd-btn pd-btn-danger' data-del='" + i + "'>刪除</button>" +
          "</div>";
      }).join("");
    if (!state.holdings.length) { html = "<div class='pd-hint'>目前沒有持股。先新增持股、匯入 CSV，或用「從紀念品庫存同步」。</div>"; }
    document.getElementById("pd-holdlist").innerHTML = html;
  }
  function renderTradeList() {
    var el = document.getElementById("pd-tradelist");
    var rows = state.trades.slice().reverse().slice(0, 15);
    el.innerHTML = (rows.length
      ? "<div class='pd-card-title' style='margin:10px 0 6px;'>最近交易紀錄（共 " + state.trades.length + " 筆）</div>" + rows.map(function (t) {
        return "<div class='pd-hold'><span class='pd-mkt " + (t.market === "TW" ? "pd-mkt-tw" : "pd-mkt-us") + "'>" + (t.type === "buy" ? "買" : "賣") + "</span>" +
          "<span class='grow'><b style='color:#fff;'>" + esc(t.symbol) + "</b> " + esc(t.name) + " " + thou(t.shares) + " 股 @ " + esc(t.price) + "</span>" +
          "<span>" + esc(t.date || "—") + "</span>" +
          (t.type === "sell" ? "<span class='" + pctCls(t.realized || 0) + "'>損益 " + esc(fmtMoney(t.realized || 0, { forceSign: true })) + "</span>" : "") +
          (t.note ? "<span class='pd-event-tag'>" + esc(t.note) + "</span>" : "") +
          "</div>";
      }).join("")
      : "");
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

  /* ---------------- 從紀念品庫存同步台股持股（門檻可調整） ---------------- */
  function syncFromInventory() {
    var inv = (window.DagooApp && window.DagooApp.getInventory) ? window.DagooApp.getInventory() : [];
    var minN = state.minShares || 3;
    var eligible = inv.filter(function (x) { return (Number(x.shares) || 0) > minN; });
    if (!inv.length) { alert("紀念品庫存是空的，沒有東西可以同步。"); return; }
    if (!eligible.length) { alert("紀念品庫存裡沒有股數 > " + minN + " 股的標的（同步門檻可在上方「隱藏零股 ≤」調整）。"); return; }
    var twIdx = {};
    state.holdings.forEach(function (h, i) { if (h.market === "TW") { twIdx[h.symbol] = i; } });
    var added = 0, updated = 0;
    eligible.forEach(function (x) {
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
    if (!confirm("從紀念品庫存同步台股持股（僅含股數 > " + minN + " 股的標的）：\n・新增 " + added + " 檔（平均成本待補）\n・更新 " + updated + " 檔股數\n\n既有平均成本會保留。確定？")) { return; }
    afterMutation();
    alert("已同步：新增 " + added + " 檔、更新 " + updated + " 檔股數。");
  }


  /* ---------------- 初始化 ---------------- */
  /* ---------------- 初始化 ---------------- */
  function init() {
    root = document.getElementById("sys-dashboard");
    if (!root) { return; }
    loadLocal();
    buildShell();
    recordSnapshot();
    persist(true);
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
