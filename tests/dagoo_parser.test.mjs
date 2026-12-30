import { readFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";

// 契約測試：鏡射 update_dagoo.py 的表頭對應與正規化規則。
// 官方（dagoo.tw）為 React 表格，表頭常帶排序箭頭；此測試鎖定「欄位對應」不因改版錯位。
const HEADER_EXACT = {
  股號: "code", 代號: "code", 股票代號: "code",
  股名: "name", 名稱: "name", 股票名稱: "name", 公司名稱: "name",
  臨時會: "extra",
  紀念品: "gift", 紀念品內容: "gift", 贈品: "gift",
  紀念品效期: "giftExpiry", 效期: "giftExpiry",
  最後買進日: "lastBuy", 最後買入日: "lastBuy",
  股東會日期: "meetingDate", 股東會: "meetingDate",
  委託開始日: "start", 開始日: "start",
  委託截止日: "deadline", 截止日: "deadline", 委託期限: "deadline",
  本次代領條件: "cond", 代領條件: "cond", 領取條件: "cond", 條件: "cond",
  平台收購價: "price", 收購價: "price", 收購價格: "price",
  平台代領費: "fee", 代領費: "fee", 手續費: "fee",
  異地領: "remotePickup", 備註: "note",
};
const HEADER_KEYWORDS = [
  ["deadline", ["截止", "期限"]],
  ["start", ["開始"]],
  ["lastBuy", ["最後買進", "最後買入", "買進"]],
  ["cond", ["條件"]],
  ["price", ["收購價"]],
  ["fee", ["代領費", "手續費", "費用"]],
  ["gift", ["紀念品", "贈品"]],
  ["meetingDate", ["股東會"]],
  ["code", ["代號", "股號"]],
  ["name", ["股名", "名稱"]],
];
const BOOLEAN_HEADERS = new Set(["extra", "remotePickup"]);
const NUMERIC_HEADERS = new Set(["price", "fee"]);

const cleanText = (s) => (s || "").replace(/\u00a0/g, " ").trim();
const normCell = (v) => { const t = cleanText(v); return t === "-" ? "" : t; };
const toNumber = (v) => {
  const s = cleanText(v).replace(/,/g, "");
  if (/^-?\d+$/.test(s)) return parseInt(s, 10);
  const f = Number(s);
  return s !== "" && Number.isFinite(f) ? f : v;
};
const mapHeader = (raw) => {
  const h = cleanText(raw).replace(/[↑↓↕]/g, "").trim();
  if (h in HEADER_EXACT) return HEADER_EXACT[h];
  for (const [field, keys] of HEADER_KEYWORDS) if (keys.some((k) => h.includes(k))) return field;
  return null;
};
const cellText = (td) =>
  td.replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ");
const parseListTable = (html) => {
  const tableM = html.match(/<table[^>]*>([\s\S]*?)<\/table>/i);
  if (!tableM) return [[], []];
  const table = tableM[0];
  if (!/<thead[\s\S]*?<\/thead>/.test(table) || !/<tbody[\s\S]*?<\/tbody>/.test(table)) return [[], []];
  const headers = [...table.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((m) => cellText(m[1]));
  const fields = headers.map(mapHeader);
  const tbody = table.match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/i)[1];
  const rows = [];
  for (const trM of tbody.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
    const tds = [...trM[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1]);
    if (!tds.length) continue;
    const row = {};
    fields.forEach((f, i) => {
      if (!f || i >= tds.length) return;
      const val = normCell(cellText(tds[i]));
      if (BOOLEAN_HEADERS.has(f)) row[f] = val !== "";
      else if (NUMERIC_HEADERS.has(f)) row[f] = val === "" ? "" : toNumber(val);
      else row[f] = val;
    });
    if (!cleanText(row.code) || !cleanText(row.name)) continue;
    rows.push(row);
  }
  return [headers, rows];
};

// 1) 合成表格：排序箭頭、✓/-、數字與「未定」
const synthetic = `<table><thead><tr><th>股號<span>↕</span></th><th>股名</th><th>臨時會</th><th>紀念品</th><th>最後買進日<span>↑</span></th><th>委託開始日<span>↕</span></th><th>委託截止日<span>↕</span></th><th>本次代領條件</th><th>平台收購價<span>↕</span></th><th>平台代領費<span>↕</span></th></tr></thead><tbody>
<tr><td>1310</td><td>台苯</td><td><span>✓</span></td><td>神守精華膠囊</td><td>26/12/30</td><td>27/01/05</td><td>27/01/09</td><td>需身分證</td><td>3</td><td>16</td></tr>
<tr><td>1449</td><td>佳和</td><td></td><td>佳和口罩</td><td>26/12/31</td><td>27/01/06</td><td>未定</td><td>-</td><td>-</td><td>-</td></tr>
</tbody></table>`;
const [sHeaders, sRows] = parseListTable(synthetic);
assert.equal(sRows.length, 2, "合成表應解析出 2 列");
assert.equal(mapHeader("股號↕"), "code", "排序箭頭應剝除後比對");
assert.equal(mapHeader("最後買進日↑"), "lastBuy", "↑ 箭頭不影響映射");
assert.equal(mapHeader("委託截止日↓"), "deadline", "↓ 箭頭不影響映射");
assert.equal(mapHeader("紀念品效期"), "giftExpiry", "紀念品效期不得誤映射為 gift");
assert.equal(sRows[0].code, "1310");
assert.equal(sRows[0].extra, true, "✓ 應轉為 true");
assert.equal(sRows[0].deadline, "27/01/09");
assert.equal(sRows[0].cond, "需身分證");
assert.equal(sRows[0].price, 3, "收購價應轉數字");
assert.equal(sRows[0].fee, 16, "代領費應轉數字");
assert.equal(sRows[1].extra, false, "空儲存格應轉為 false");
assert.equal(sRows[1].deadline, "未定", "未定應保留原字");
assert.equal(sRows[1].cond, "", "整列 '-' 欄位應在解析階段正規化為空字串");

// 2) 真實頁面快照（raw_purchasable.html 僅存在本機、已 gitignore；CI 自動略過）
const rawPath = new URL("../raw_purchasable.html", import.meta.url);
let realRows = 0;
if (existsSync(rawPath)) {
  const [, rows] = parseListTable(readFileSync(rawPath, "utf8"));
  realRows = rows.length;
  assert.equal(rows.length, 3, "官方可買進列表快照應有 3 列");
  const r0 = rows[0];
  assert.equal(r0.code, "6698");
  assert.equal(r0.name, "旭輝應材");
  assert.equal(r0.extra, true);
  assert.equal(r0.gift, "未確定(2026:全家禮物卡35元)");
  assert.equal(r0.lastBuy, "26/12/28");
  assert.equal(r0.start, "27/01/14");
  assert.equal(r0.deadline, "未定");
  assert.equal(r0.price, "", "「-」應正規化為空字串");
  const r2 = rows[2];
  assert.equal(r2.code, "1711");
  assert.equal(r2.extra, false);
  assert.equal(r2.cond, "身分證、健保卡、駕照");
  assert.equal(r2.meetingDate, "27/05/27", "股東會日期不應誤映射到 start/lastBuy");
}
console.log("dagoo parser contract tests: PASS（synthetic=2, real=" + realRows + "）");

// 3) load_previous_payload 邏輯（鏡射 update_dagoo.py）：data.js 應能被正確剝殼並解析
const dataRaw = readFileSync(new URL("../data.js", import.meta.url), "utf8").trim();
let inner = dataRaw.startsWith("window.DAGOO_DATA") ? dataRaw.slice("window.DAGOO_DATA".length) : dataRaw;
inner = inner.trim();
if (inner.startsWith("=")) inner = inner.slice(1);
const prev = JSON.parse(inner.trim().replace(/;$/, ""));
assert.ok(prev && typeof prev === "object", "data.js 應可解析為物件");
for (const k of ["updatedAt", "stockMap", "purchasable", "delegable"]) {
  assert.ok(k in prev, "data.js 缺鍵 " + k);
}
assert.ok(Object.keys(prev.stockMap).length > 1000, "stockMap 規模不合理");
console.log("load_previous_payload contract: PASS（stockMap=" + Object.keys(prev.stockMap).length + "）");
