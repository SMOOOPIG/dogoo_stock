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
        if browser:
            browser.close()
    print("登入狀態已儲存至 browser_profile 資料夾！")


def scrape_dagoo():
    """背景靜默抓取大股頁面"""
    purchasable = []
    delegable = []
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

        # 1. 抓可買進列表
        page.goto(URL_PURCHASABLE, wait_until="networkidle", timeout=30000)
        html_p = page.content()
        if "登出" not in html_p:
            print("【警告】登入狀態似乎已過期，請執行：python update_dagoo.py --login")
        else:
            soup = BeautifulSoup(html_p, "html.parser")
            # 備註：此處會把頁面抓到的原始文字先存一份 raw_p.html，方便你對照選擇器
            with open(os.path.join(BASE_DIR, "raw_purchasable.html"), "w", encoding="utf-8") as f:
                f.write(html_p)
            print("已成功抓取可買進列表頁面（已存成 raw_purchasable.html 供檢查）")

        context.close()
        if browser:
            browser.close()
    return purchasable, delegable


def main():
    if "--login" in sys.argv:
        login_mode()
        return

    stock_map = fetch_stock_map()
    p_live, d_live = scrape_dagoo()

    # 若尚未完成網頁解析器，先保留已知基準資料不讓面板空白
    purchasable = p_live or [
        {"code": "6698", "name": "旭輝應材", "extra": True, "gift": "未確定(2026:全家禮物卡35元)", "lastBuy": "26/12/28", "start": "27/01/14", "cond": "-"},
        {"code": "2891", "name": "中信金", "extra": True, "gift": "未確定(2026:琉璃工房牡丹花開碗盤組)", "lastBuy": "27/02/01", "start": "27/02/25", "cond": "-"},
        {"code": "1711", "name": "永光", "extra": False, "gift": "未確定(2026:全家禮物卡35元)", "lastBuy": "27/03/24", "start": "27/04/27", "cond": "身分證、健保卡、駕照"},
    ]
    delegable = d_live or [
        {"code": "1310", "name": "台苯", "gift": "神守精華膠囊", "deadline": "27/01/09", "cond": "需身分證", "price": 3, "fee": 16},
        {"code": "1591", "name": "駿吉", "gift": "全家禮物卡50元", "deadline": "26/12/27", "cond": "無", "price": 38, "fee": 9},
        {"code": "3540", "name": "曜越", "gift": "統一商品卡50元", "deadline": "26/12/27", "cond": "無", "price": 37, "fee": 9},
        {"code": "1449", "name": "佳和", "gift": "佳和口罩", "deadline": "26/12/27", "cond": "無", "price": 1, "fee": 16},
    ]

    for s in purchasable + delegable:
        stock_map[s["code"]] = s["name"]

    # ===== 「可委託」且「有庫存（缺股可買進）」過濾 + Discord 去重通知 =====
    both_items = build_both_items(purchasable, delegable, stock_map)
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
        "stockMap": stock_map,
        "purchasable": purchasable,
        "delegable": delegable,
    }

    with open(OUTPUT_JS, "w", encoding="utf-8") as f:
        f.write(f"window.DAGOO_DATA = {json.dumps(payload, ensure_ascii=False, indent=2)};\n")
    print(f"已更新 data.js（對照表共 {len(stock_map)} 檔）")


if __name__ == "__main__":
    main()
