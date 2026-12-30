import json
import sys
import os
from datetime import datetime
import requests
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright

# ===== 路徑設定（一律相對於腳本所在資料夾；Windows / Linux / GitHub Actions 皆可執行，無寫死絕對路徑） =====
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
OUTPUT_JS = os.path.join(BASE_DIR, "data.js")
PROFILE_DIR = os.path.join(BASE_DIR, "browser_profile")
LAST_NOTIFIED_PATH = os.path.join(BASE_DIR, "last_notified.json")

URL_PURCHASABLE = "https://www.dagoo.tw/purchasable-item-list"
# 若你有「目前可委託列表」的網址，直接替換下方 URL
URL_DELEGABLE = "https://www.dagoo.tw/delegable-item-list"

# ===== Discord 通知設定（皆由環境變數提供；未設定就靜默跳過，不影響本機執行） =====
DISCORD_WEBHOOK_URL = os.environ.get("DISCORD_WEBHOOK_URL", "").strip()
PAGES_URL = os.environ.get("PAGES_URL", "").strip() or "https://<你的帳號>.github.io/<倉庫名>/"


def load_last_notified():
    """讀取上次已通知的股票代號清單（檔案不存在或損壞時回傳空清單）"""
    if not os.path.exists(LAST_NOTIFIED_PATH):
        return []
    try:
        with open(LAST_NOTIFIED_PATH, "r", encoding="utf-8") as f:
            data = json.load(f)
        return data if isinstance(data, list) else []
    except Exception as e:
        print(f"讀取 last_notified.json 失敗，本次視為空清單：{e}")
        return []


def save_last_notified(codes):
    """將本次符合條件的股票代號寫回 last_notified.json（去重依據）"""
    with open(LAST_NOTIFIED_PATH, "w", encoding="utf-8") as f:
        json.dump(sorted(set(codes)), f, ensure_ascii=False, indent=2)
        f.write("\n")


def build_both_items(purchasable, delegable, stock_map):
    """過濾邏輯：同一個股號同時出現在「可買進（有庫存）」與「可委託」兩份清單 = 可委託且有庫存"""
    purchasable_map = {p["code"]: p for p in purchasable}
    delegable_map = {d["code"]: d for d in delegable}
    both_codes = purchasable_map.keys() & delegable_map.keys()
    items = []
    for code in sorted(both_codes):
        d = delegable_map[code]
        p = purchasable_map[code]
        items.append({
            "code": code,
            "name": d.get("name") or p.get("name") or stock_map.get(code, code),
            "gift": d.get("gift") or p.get("gift") or "",
            "deadline": d.get("deadline") or "",
            "lastBuy": p.get("lastBuy") or "",
            "price": d.get("price") or "",
            "fee": d.get("fee") or "",
        })
    return items


def send_discord_notification(new_items):
    """發送 Discord Webhook；未設定 URL 或沒有新股票時靜默跳過"""
    if not DISCORD_WEBHOOK_URL:
        print("未設定 DISCORD_WEBHOOK_URL，略過 Discord 通知。")
        return
    if not new_items:
        print("沒有新出現的符合條件股票，不發送 Discord 通知。")
        return

    lines = ["🎯 **大股紀念品提醒：可委託且有庫存的新股票**"]
    for item in new_items:
        gift = item.get("gift") or "（紀念品未確認）"
        lines.append(f"• **{item['code']} {item['name']}**｜{gift}")
    lines.append("")
    lines.append(f"📊 完整面板：{PAGES_URL}")
    content = "\n".join(lines)
    if len(content) > 1900:
        content = content[:1900] + "\n…（內容過長已截斷）"

    headers = {
        "Content-Type": "application/json",
        "User-Agent": "DagooNotifier/1.0",
    }
    payload = json.dumps({"content": content}, ensure_ascii=False).encode("utf-8")
    try:
        resp = requests.post(DISCORD_WEBHOOK_URL, data=payload, headers=headers, timeout=15)
        if resp.status_code in (200, 204):
            print(f"Discord 通知已發送（{len(new_items)} 檔：{', '.join(i['code'] for i in new_items)}）")
        else:
            print(f"Discord 通知失敗：HTTP {resp.status_code} {resp.text[:200]}")
    except Exception as e:
        print(f"Discord 通知發生例外：{e}")


def fetch_stock_map():
    """從證交所/櫃買抓取基本股號股名對照"""
    stock_map = {}
    try:
        r1 = requests.get("https://openapi.twse.com.tw/v1/exchangeReport/STOCK_DAY_AVG_ALL", timeout=10)
        for item in r1.json():
            stock_map[item["Code"].strip()] = item["Name"].strip()
        r2 = requests.get("https://www.tpex.org.tw/openapi/v1/tpex_mainboard_daily_close_quotes", timeout=10)
        for item in r2.json():
            stock_map[item["SecuritiesCompanyCode"].strip()] = item["CompanyName"].strip()
    except Exception as e:
        print("抓公開股名表失敗：", e)
    return stock_map


def login_mode():
    """手動登入模式：開啟視窗讓你登入一次大股，並把登入狀態存進 browser_profile"""
    with sync_playwright() as p:
        context = p.chromium.launch_persistent_context(
            user_data_dir=PROFILE_DIR,
            headless=False,
        )
        page = context.pages[0] if context.pages else context.new_page()
        page.goto(URL_PURCHASABLE)
        print("=========================================")
        print("請在跳出的瀏覽器視窗中完成【大股】登入。")
        print("確認看得到「可買進列表」後，回到這裡按 Enter 結束並儲存狀態...")
        print("=========================================")
        input()
        context.close()
    print("登入狀態已儲存至 browser_profile 資料夾！")


# ===== 表格解析（依表頭文字對應欄位；官方調整欄位順序/新增欄位也不會壞） =====
HEADER_EXACT = {
    "股號": "code", "代號": "code", "股票代號": "code",
    "股名": "name", "名稱": "name", "股票名稱": "name", "公司名稱": "name",
    "臨時會": "extra",
    "紀念品": "gift", "紀念品內容": "gift", "贈品": "gift",
    "紀念品效期": "giftExpiry", "效期": "giftExpiry",
    "最後買進日": "lastBuy", "最後買入日": "lastBuy",
    "股東會日期": "meetingDate", "股東會": "meetingDate",
    "委託開始日": "start", "開始日": "start",
    "委託截止日": "deadline", "截止日": "deadline", "委託期限": "deadline",
    "本次代領條件": "cond", "代領條件": "cond", "領取條件": "cond", "條件": "cond",
    "平台收購價": "price", "收購價": "price", "收購價格": "price",
    "平台代領費": "fee", "代領費": "fee", "手續費": "fee",
    "異地領": "remotePickup", "備註": "note",
}
# 表頭沒有完全命中時的關鍵字規則（陣列順序即優先權）
HEADER_KEYWORDS = [
    ("deadline", ("截止", "期限")),
    ("start", ("開始",)),
    ("lastBuy", ("最後買進", "最後買入", "買進")),
    ("cond", ("條件",)),
    ("price", ("收購價",)),
    ("fee", ("代領費", "手續費", "費用")),
    ("gift", ("紀念品", "贈品")),
    ("meetingDate", ("股東會",)),
    ("code", ("代號", "股號")),
    ("name", ("股名", "名稱")),
]
BOOLEAN_HEADERS = {"extra", "remotePickup"}
NUMERIC_HEADERS = {"price", "fee"}
PAGE_SIZE = "100"
MAX_PAGES = 30


def clean_text(s):
    return (s or "").replace("\u00a0", " ").strip()


def norm_cell(val):
    """正規化儲存格：去空白，單一「-」視為空值。"""
    val = clean_text(val)
    return "" if val == "-" else val


def to_number(val):
    """收購價/代領費轉數字；轉不動就保留原字串。"""
    v = clean_text(val).replace(",", "")
    try:
        return int(v)
    except ValueError:
        try:
            return float(v)
        except ValueError:
            return val


def map_header(raw):
    h = clean_text(raw)
    # 官方表頭常帶排序箭頭（↑/↓/↕），比對前先剝掉
    for ch in ("↑", "↓", "↕"):
        h = h.replace(ch, "")
    if h in HEADER_EXACT:
        return HEADER_EXACT[h]
    for field, keys in HEADER_KEYWORDS:
        if any(k in h for k in keys):
            return field
    return None


def parse_list_table(html):
    """解析列表頁的表格；回傳 (headers, rows)，抓不到表格時回傳 ([], [])。"""
    soup = BeautifulSoup(html, "html.parser")
    table = None
    for t in soup.find_all("table"):
        if t.select("thead th") and t.select("tbody tr"):
            table = t
            break
    if table is None:
        return [], []
    headers = [clean_text(th.get_text()) for th in table.select("thead th")]
    fields = [map_header(h) for h in headers]
    rows = []
    for tr in table.select("tbody tr"):
        tds = tr.find_all("td")
        if not tds:
            continue
        row = {}
        for i, field in enumerate(fields):
            if field is None or i >= len(tds):
                continue
            val = norm_cell(tds[i].get_text())
            if field in BOOLEAN_HEADERS:
                row[field] = val != ""
            elif field in NUMERIC_HEADERS:
                row[field] = to_number(val) if val else ""
            else:
                row[field] = val
        if not clean_text(row.get("code", "")) or not clean_text(row.get("name", "")):
            continue
        rows.append(row)
    return headers, rows


def normalize_items(rows, kind):
    """整理成 data.js 既有欄位結構，index.html 不用改也能直接吃。"""
    items = []
    for r in rows:
        item = {"code": r.get("code", ""), "name": r.get("name", "")}
        if kind == "purchasable":
            item["extra"] = bool(r.get("extra"))
            item["gift"] = r.get("gift", "")
            item["lastBuy"] = r.get("lastBuy", "")
            item["start"] = r.get("start", "")
            item["cond"] = r.get("cond", "")
            if r.get("deadline"):
                item["deadline"] = r["deadline"]
        else:
            item["gift"] = r.get("gift", "")
            item["deadline"] = r.get("deadline", "")
            item["cond"] = r.get("cond", "")
            item["price"] = r.get("price") if isinstance(r.get("price"), (int, float)) else 0
            item["fee"] = r.get("fee") if isinstance(r.get("fee"), (int, float)) else 0
        items.append(item)
    return items


def _goto_and_check(page, url, label, raw_path):
    """載入列表頁並確認登入狀態；未登入回傳 None。"""
    page.goto(url, wait_until="networkidle", timeout=45000)
    html = page.content()
    if "登出" not in html:
        print(f"【警告】{label}：登入狀態似乎已過期，請執行：python update_dagoo.py --login")
        return None
    with open(raw_path, "w", encoding="utf-8") as f:
        f.write(html)
    print(f"已成功抓取{label}頁面（已存成 {os.path.basename(raw_path)} 供檢查）")
    return html


def _set_page_size_max(page):
    """把「每頁顯示」切到最大，減少翻頁次數；失敗不影響主流程。"""
    try:
        page.wait_for_selector("select", timeout=5000)
        page.locator("select").first.select_option(PAGE_SIZE)
        page.wait_for_timeout(1200)
    except Exception:
        pass


def _parse_all_pages(page, label):
    """解析表格，必要時按「下一頁」翻頁，最後依股號去重。"""
    headers, rows = parse_list_table(page.content())
    if not rows:
        print(f"【警告】{label}：表格解析不到任何資料（官網版面可能改版）")
        return None
    seen = {r["code"] for r in rows}
    for _ in range(MAX_PAGES):
        try:
            next_btn = page.locator("button", has_text="下一頁").first
            if next_btn.count() == 0 or not next_btn.is_enabled():
                break
            next_btn.click()
            page.wait_for_timeout(1200)
            _, more = parse_list_table(page.content())
            fresh = [r for r in more if r["code"] not in seen]
            if not fresh:
                break
            seen.update(r["code"] for r in fresh)
            rows.extend(fresh)
        except Exception as e:
            print(f"【警告】{label}：翻頁時發生例外（{e}），以已取得的 {len(rows)} 筆繼續")
            break
    print(f"{label}：共解析 {len(rows)} 筆（欄位：{'、'.join(headers)}）")
    return rows


def scrape_dagoo():
    """登入並抓取「可買進列表」與「目前可委託列表」，實際解析成資料。

    回傳 (purchasable, delegable)；任一列表解析失敗時以 None 表示，
    由 main() 決定沿用上次資料，絕不用空資料或備援覆寫面板。
    """
    purchasable = None
    delegable = None
    state_file = os.path.join(BASE_DIR, "state.json")
    with sync_playwright() as p:
        browser = None
        if os.path.exists(state_file) and os.path.getsize(state_file) > 10:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context(storage_state=state_file)
            page = context.new_page()
        else:
            context = p.chromium.launch_persistent_context(
                user_data_dir=PROFILE_DIR,
                headless=True,
            )
            page = context.pages[0] if context.pages else context.new_page()

        # 1. 可買進列表（任何單頁失敗都不拖垮另一頁）
        try:
            if _goto_and_check(page, URL_PURCHASABLE, "可買進列表",
                               os.path.join(BASE_DIR, "raw_purchasable.html")) is not None:
                _set_page_size_max(page)
                purchasable = _parse_all_pages(page, "可買進列表")
        except Exception as e:
            print(f"【警告】可買進列表：抓取或解析失敗（{e}），將沿用上次資料")

        # 2. 目前可委託列表
        try:
            if _goto_and_check(page, URL_DELEGABLE, "目前可委託列表",
                               os.path.join(BASE_DIR, "raw_delegable.html")) is not None:
                _set_page_size_max(page)
                delegable = _parse_all_pages(page, "目前可委託列表")
        except Exception as e:
            print(f"【警告】目前可委託列表：抓取或解析失敗（{e}），將沿用上次資料")

        context.close()
        if browser:
            browser.close()
    return purchasable, delegable


# 僅在「完全沒有上次資料可沿用」時的最後防線（解析成功後就不會再用到）
FALLBACK_PURCHASABLE = [
    {"code": "6698", "name": "旭輝應材", "extra": True, "gift": "未確定(2026:全家禮物卡35元)", "lastBuy": "26/12/28", "start": "27/01/14", "cond": "-"},
    {"code": "2891", "name": "中信金", "extra": True, "gift": "未確定(2026:琉璃工房牡丹花開碗盤組)", "lastBuy": "27/02/01", "start": "27/02/25", "cond": "-"},
    {"code": "1711", "name": "永光", "extra": False, "gift": "未確定(2026:全家禮物卡35元)", "lastBuy": "27/03/24", "start": "27/04/27", "cond": "身分證、健保卡、駕照"},
]
FALLBACK_DELEGABLE = [
    {"code": "1310", "name": "台苯", "gift": "神守精華膠囊", "deadline": "27/01/09", "cond": "需身分證", "price": 3, "fee": 16},
    {"code": "1591", "name": "駿吉", "gift": "全家禮物卡50元", "deadline": "26/12/27", "cond": "無", "price": 38, "fee": 9},
    {"code": "3540", "name": "曜越", "gift": "統一商品卡50元", "deadline": "26/12/27", "cond": "無", "price": 37, "fee": 9},
    {"code": "1449", "name": "佳和", "gift": "佳和口罩", "deadline": "26/12/27", "cond": "無", "price": 1, "fee": 16},
]


def load_previous_payload():
    """讀取現有 data.js 的 JSON 內容（失敗回傳空 dict）。"""
    try:
        with open(OUTPUT_JS, "r", encoding="utf-8") as f:
            text = f.read().strip()
        if text.startswith("window.DAGOO_DATA"):
            text = text[len("window.DAGOO_DATA"):]
        text = text.strip()
        if text.startswith("="):
            text = text[1:]
        data = json.loads(text.strip().rstrip(";"))
        return data if isinstance(data, dict) else {}
    except Exception as e:
        print(f"讀取現有 data.js 失敗（本次將無法沿用上次資料）：{e}")
        return {}


def main():
    if "--login" in sys.argv:
        login_mode()
        return

    # 先讀上次資料：解析失敗時沿用，股名對照表只增不減
    prev = load_previous_payload()
    prev_map = prev.get("stockMap") if isinstance(prev.get("stockMap"), dict) else {}
    prev_purchasable = prev.get("purchasable") if isinstance(prev.get("purchasable"), list) else []
    prev_delegable = prev.get("delegable") if isinstance(prev.get("delegable"), list) else []

    stock_map = fetch_stock_map()
    merged_map = dict(prev_map)
    merged_map.update(stock_map)

    p_live, d_live = scrape_dagoo()

    status = {"purchasable": "live", "delegable": "live"}
    if p_live:
        purchasable = normalize_items(p_live, "purchasable")
    else:
        purchasable = prev_purchasable or FALLBACK_PURCHASABLE
        status["purchasable"] = "kept" if prev_purchasable else "fallback"
        print("可買進列表本次未取得新資料，沿用上次內容。")
    if d_live:
        delegable = normalize_items(d_live, "delegable")
    else:
        delegable = prev_delegable or FALLBACK_DELEGABLE
        status["delegable"] = "kept" if prev_delegable else "fallback"
        print("可委託列表本次未取得新資料，沿用上次內容。")

    for s in purchasable + delegable:
        merged_map[s["code"]] = s["name"]

    # ===== 「可委託」且「有庫存（缺股可買進）」過濾 + Discord 去重通知 =====
    both_items = build_both_items(purchasable, delegable, merged_map)
    last_notified = set(load_last_notified())
    new_items = [i for i in both_items if i["code"] not in last_notified]

    if both_items:
        print("目前同時符合【可委託】且【有庫存】：" + "、".join(f"{i['code']} {i['name']}" for i in both_items))
    else:
        print("目前沒有同時符合【可委託】且【有庫存】的股票。")

    send_discord_notification(new_items)

    # 以「本次交集」覆寫 last_notified.json：持續符合者不重複通知；
    # 下架後又重新出現時，會被視為新股票再次通知
    save_last_notified([i["code"] for i in both_items])

    payload = {
        "updatedAt": datetime.now().strftime("%Y/%m/%d %H:%M"),
        "syncStatus": status,
        "stockMap": merged_map,
        "purchasable": purchasable,
        "delegable": delegable,
    }

    with open(OUTPUT_JS, "w", encoding="utf-8") as f:
        f.write(f"window.DAGOO_DATA = {json.dumps(payload, ensure_ascii=False, indent=2)};\n")
    print(f"已更新 data.js（對照表共 {len(merged_map)} 檔；可買進 {len(purchasable)} 筆、可委託 {len(delegable)} 筆；狀態：{json.dumps(status, ensure_ascii=False)}）")


if __name__ == "__main__":
    main()
