import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const raw = readFileSync(new URL("../market_data.js", import.meta.url), "utf8");
const sandbox = { window: {} };
new Function("window", raw)(sandbox.window);
const MD = sandbox.window.MARKET_DATA;
assert.ok(MD, "window.MARKET_DATA 不存在");
for (const k of ["generatedAt", "tradeDate", "fx", "indexes", "institutions", "margin", "quotes", "usQuotes", "missing", "disclaimers"]) {
  assert.ok(k in MD, "缺鍵 " + k);
}
const fin = (v) => typeof v === "number" && Number.isFinite(v);

assert.ok(MD.fx.available, "fx.available 應為 true");
assert.ok(MD.fx.usdTwd > 10 && MD.fx.usdTwd < 50, "匯率超出合理區間");

const tx = MD.indexes.taiex;
assert.ok(tx.available && fin(tx.last) && tx.last > 1000 && tx.last < 200000, "TAIEX 不合理");
assert.ok(Array.isArray(tx.history) && tx.history.length >= 40, "TAIEX 歷史不足 40 點");
for (const h of tx.history) {
  assert.ok(fin(h.c) && h.c > 1000, "TAIEX 歷史壞值");
  assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(h.d), "TAIEX 日期格式錯誤");
}

const tp = MD.indexes.tpex;
assert.ok(tp.available === false ? (typeof tp.note === "string" && tp.note.length > 0) : fin(tp.last), "TPEx 暫缺必須附說明");

const q = MD.quotes;
assert.ok(Object.keys(q).length > 100, "上市報價過少");
assert.ok(fin(q["0050"]?.price) && q["0050"].price > 10, "0050 報價異常");
assert.ok(fin(q["2330"]?.price) && q["2330"].price > 100, "2330 報價異常");
for (const [code, v] of Object.entries(q)) {
  assert.ok(fin(v.price) && v.price > 0, "壞 price " + code);
  if (v.prev !== null && v.prev !== undefined) assert.ok(fin(v.prev) && v.prev > 0, "壞 prev " + code);
  if (v.pe !== null && v.pe !== undefined) assert.ok(fin(v.pe) && v.pe > 0, "壞 pe " + code);
}

assert.ok(Object.keys(MD.usQuotes).length >= 5, "美股報價過少");
for (const [s, v] of Object.entries(MD.usQuotes)) assert.ok(fin(v.priceUsd) && v.priceUsd > 0, "壞美股 " + s);

if (MD.institutions.available) {
  assert.ok(MD.institutions.rows.length >= 5 && MD.institutions.rows.length <= 10, "法人日數異常");
  for (const r of MD.institutions.rows) {
    for (const k of ["foreign", "trust", "dealer"]) assert.ok(fin(r[k]), "法人壞值 " + k);
  }
}

if (MD.margin.available) {
  assert.ok(fin(MD.margin.finShares) && MD.margin.finShares > 1e6, "融資餘額（張合計）不合理");
  assert.ok(fin(MD.margin.shortShares) && MD.margin.shortShares > 1e4, "融券餘額（張合計）不合理");
  assert.ok(typeof MD.margin.note === "string" && MD.margin.note.length > 0, "融資 note 缺（維持率暫缺說明）");
}

assert.ok(!raw.includes("NaN") && !raw.includes("Infinity"), "market_data.js 含 NaN/Infinity");
console.log("market_data structure tests: PASS（quotes=" + Object.keys(q).length + "）");
