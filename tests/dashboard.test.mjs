import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const code = readFileSync(new URL("../dashboard.js", import.meta.url), "utf8");
const store = {};
const sandbox = {
  confirm: () => true,
  alert: () => {},
};
const documentStub = {
  createElement: () => ({ style: {} }),
  head: { appendChild() {} },
  getElementById: () => null,
  querySelectorAll: () => [],
};
sandbox.window = {};
sandbox.document = documentStub;
sandbox.localStorage = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: (k) => { delete store[k]; },
};
new Function("window", "document", "localStorage", "confirm", "alert", code)(
  sandbox.window, sandbox.document, sandbox.localStorage, sandbox.confirm, sandbox.alert
);
const PD = sandbox.window.PortfolioData;
assert.ok(PD, "PortfolioData 未暴露");

// --- 買進：移動加權平均 ---
const b1 = PD.calcBuy({ shares: 100, avgCost: 100 }, 100, 120);
assert.ok(b1.ok);
assert.equal(b1.shares, 200);
assert.equal(Math.round(b1.avgCost * 100) / 100, 110, "加權均價應為 110");
const b2 = PD.calcBuy({ shares: 0, avgCost: 0 }, 300, 50);
assert.ok(b2.ok && b2.shares === 300 && b2.avgCost === 50);
assert.equal(PD.calcBuy({ shares: 100, avgCost: 100 }, 0, 120).ok, false, "0 股買進應拒絕");
assert.equal(PD.calcBuy({ shares: 100, avgCost: 100 }, 10, 0).ok, false, "0 元買進應拒絕");

// --- 賣出：防呆＋已實現損益 ---
const s1 = PD.calcSell({ shares: 200, avgCost: 110 }, 50, 130);
assert.ok(s1.ok);
assert.equal(s1.shares, 150, "賣出後剩 150 股");
assert.equal(s1.avgCost, 110, "均價不變");
assert.equal(s1.realized, 1000, "已實現損益 (130-110)*50 = +1000");
assert.equal(PD.calcSell({ shares: 200, avgCost: 110 }, 500, 130).ok, false, "超賣應拒絕");
assert.equal(PD.calcSell({ shares: 200, avgCost: 110 }, 0, 130).ok, false, "0 股賣出應拒絕");

// --- 估值：真實收盤 × 股數加總，零誤差；無報價隔離 ---
const holdings = [
  { market: "TW", symbol: "A", name: "甲", shares: 100, avgCost: 8, divEst: 0 },
  { market: "US", symbol: "B", name: "乙", shares: 10, avgCost: 1.5, divEst: 0 },
  { market: "TW", symbol: "C", name: "丙", shares: 5, avgCost: 0, divEst: 0 },
];
sandbox.window.MARKET_DATA = {
  fx: { available: true, usdTwd: 30 },
  quotes: { A: { name: "甲", price: 10, prev: 9 } },
  usQuotes: { B: { priceUsd: 2, prevUsd: 1.9 } },
  indexes: {}, institutions: { available: false, rows: [] }, margin: { available: false }, missing: [],
};
const v = PD.valuation(holdings, 30);
assert.equal(v.totalValue, 100 * 10 + 10 * 2 * 30, "總市值 = Σ 股數×收盤×匯率");
assert.equal(v.totalCost, 100 * 8 + 10 * 1.5 * 30, "總成本");
assert.equal(v.unrealized, v.totalValue - v.totalCost, "未實現損益");
assert.equal(v.dayPnl, 100 * (10 - 9) + 10 * (2 - 1.9) * 30, "今日損益用真實昨收");
let sum = 0;
for (const p of v.per) { if (p.value != null) sum += p.value; }
assert.equal(sum, v.totalValue, "逐檔加總與總市值誤差為 0");
assert.deepEqual(v.missing.map(x => x.symbol), ["C"], "無報價標的隔離並回報");

// --- 已實現損益彙總 ---
const trades = [
  { type: "buy", symbol: "A", shares: 100, price: 100, realized: null },
  { type: "sell", symbol: "A", shares: 50, price: 130, realized: 1000 },
  { type: "sell", symbol: "B", shares: 1, price: 2, realized: -3.5 },
];
assert.equal(PD.realizedFromTrades(trades), 996.5);

// --- trades sanitize roundtrip（applyRemote → export）---
PD.applyRemote({
  holdings: holdings,
  trades: [{ market: "TW", symbol: "a", name: "甲", type: "sell", shares: "50", price: "130", date: "2026-12-24", note: "test", realized: 1000 }],
  settings: { currency: "TWD", minShares: 3 },
});
const ex = PD.export();
assert.equal(ex.trades.length, 1);
assert.equal(ex.trades[0].symbol, "A");
assert.equal(ex.trades[0].shares, 50);
assert.equal(ex.trades[0].realized, 1000);
assert.equal(ex.settings.minShares, 3);
assert.ok(Array.isArray(ex.snapshots));

console.log("dashboard calc tests: PASS");
