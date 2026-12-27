#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
update_market.py — 盤後真實市場資料管線 → market_data.js（window.MARKET_DATA）

資料源（全免費、官方優先）：
  - TWSE OpenAPI：STOCK_DAY_ALL（上市全數收盤）、BWIBBU_ALL（PE/殖利率/PB）、
    MI_MARGN（今日全數融資融券餘額）、opendata t187ap05_L（月營收 MoM/YoY/產業別）、
    t187ap17_L（季毛利率/稅後純益率）、t187ap14_L（季 EPS）
  - TWSE 網站端點：FMTQIK（加權指數日線，取近 3 個月≈60 日）、rwd/zh/fund/T86（三大法人買賣超股數，逐日）
  - Yahoo chart API：USD/TWD 匯率、美股（含歷史、trailingEps/ROE）、上櫃個股、台股個股歷史（補齊用）

鐵律：官方取不到的欄位一律 null／available:false，UI 顯示「資料暫缺」，嚴禁亂數假資料。
已知情暫缺：TPEx 櫃買指數官方日線（openapi 404，Yahoo 亦無代號）、大盤整戶擔保維持率日資料、
三大法人「官方金額」彙總（改以官方股數×官方收盤價估算並標註）。
"""
import json
import re
import sys
import datetime
import urllib.request
import urllib.error

OUT = "market_data.js"
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36", "Accept": "application/json"}

SYMBOLS_US = ["AAPL", "MSFT", "NVDA", "GOOGL", "AMZN", "META", "TSLA", "VOO", "SPY", "QQQ", "TSM", "KO"]
SYMBOLS_OTC = ["5203", "4943", "6488", "6533", "5288", "8069", "6112", "3105", "3374", "3682", "6669", "8464", "6547", "3532", "4967", "6409", "5471", "3163", "4938", "6510"]
SYMBOLS_TW_HISTORY = ["0050", "0056", "00878", "2330", "2454", "2603", "2884", "1215", "2308", "006208", "00850", "2882", "2891", "2301", "2886"]
CODE_RE = re.compile(r"^d{4}[A-Z]{0,2}$")


def http_get(url, tries=3, timeout=25):
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return json.loads(r.read().decode("utf-8", "replace"))
        except Exception as e:  # noqa: BLE001
            last = e
            time_sleep = 1.5 * (i + 1)
            import time
            time.sleep(time_sleep)
    raise RuntimeError("GET failed: %s (%s)" % (url, last))


def num(s):
    """'12,345.6' → float；'X'/'---'/'-'/''/None → None"""
    if s is None:
        return None
    s = str(s).strip().replace(",", "").replace("+", "")
    if s in ("", "X", "---", "-", "N/A", "None"):
        return None
    try:
        v = float(s)
        return v if v == v else None  # NaN → None
    except ValueError:
        return None


def roc_to_iso(s):
    """民國日期 '1151224' 或 '115/12/24' → '2026-12-24'"""
    if not s:
        return None
    digits = re.sub(r"[^0-9]", "", str(s))
    if len(digits) < 5:
        return None
    y = int(digits[:3]) + 1911
    rest = digits[3:]
    if len(rest) == 4:
        return "%04d-%02d-%02d" % (y, int(rest[:2]), int(rest[2:]))
    return None


def iso_from_roc_title(s):
    m = re.search(r"(\d{3})年(\d{1,2})月(\d{1,2})日", s or "")
    if not m:
        return None
    return "%04d-%02d-%02d" % (int(m.group(1)) + 1911, int(m.group(2)), int(m.group(3)))


def prev_weekdays(n_days_back=25, need=10):
    """回傳最近 n 天內的星期一～五（YYYYMMDD 字串，新→舊），供 T86 逐日抓取"""
    days, d = [], datetime.date.today()
    while len(days) < need and (datetime.date.today() - d).days <= n_days_back + 10:
        if d.weekday() < 5:
            days.append(d.strftime("%Y%m%d"))
        d -= datetime.timedelta(days=1)
    return days


def yf_chart(symbol, rng="3mo"):
    j = http_get("https://query1.finance.yahoo.com/v8/finance/chart/%s?range=%s&interval=1d" % (symbol, rng))
    res = j["chart"]["result"][0]
    meta = res.get("meta", {})
    ts = res.get("timestamp", []) or []
    closes = (res.get("indicators", {}).get("quote", [{}])[0].get("close", [])) or []
    hist = []
    for t, c in zip(ts, closes):
        if c is None:
            continue
        d = datetime.datetime.utcfromtimestamp(t + 8 * 3600).strftime("%Y-%m-%d")
        hist.append({"d": d, "c": round(float(c), 4)})
    hist = hist[-60:]
    price = num(meta.get("regularMarketPrice"))
    if price is None and hist:
        price = hist[-1]["c"]
    prev = hist[-2]["c"] if len(hist) >= 2 else None
    return {"price": price, "prev": prev, "hist": hist, "meta": meta}


def fetch_taiex():
    rows = {}
    today = datetime.date.today()
    months = []
    for k in range(3):
        m = today.replace(day=1) - datetime.timedelta(days=30 * k)
        months.append(m.strftime("%Y%m01"))
    for ym in months:
        try:
            j = http_get("https://www.twse.com.tw/exchangeReport/FMTQIK?response=json&date=" + ym)
        except Exception:
            continue
        if j.get("stat") != "OK":
            continue
        for r in j.get("data", []):
            d = roc_to_iso(r[0])
            c = num(r[4])
            if d and c:
                rows[d] = c
    hist = [{"d": k, "c": rows[k]} for k in sorted(rows)][-60:]
    if not hist:
        return {"available": False, "note": "加權指數抓取失敗", "history": []}
    return {"available": True, "source": "TWSE FMTQIK", "history": hist,
            "last": hist[-1]["c"], "prev": hist[-2]["c"] if len(hist) >= 2 else None}


def fetch_tpex_index():
    for url in ("https://www.tpex.org.tw/openapi/v1/tpex_main_index",):
        try:
            j = http_get(url)
            rows = j if isinstance(j, list) else []
            if rows:
                return {"available": True, "source": "TPEx OpenAPI", "history": [], "last": num(rows[-1].get("IndexClose")), "prev": None}
        except Exception:
            pass
    return {"available": False, "note": "櫃買指數官方日線目前無免費可達端點（OpenAPI 404、Yahoo 無代號）→ 資料暫缺", "history": []}


def fetch_quotes():
    day = http_get("https://openapi.twse.com.tw/v1/exchangeReport/STOCK_DAY_ALL")
    if not isinstance(day, list) or not day:
        raise RuntimeError("STOCK_DAY_ALL 無資料")
    trade_date = roc_to_iso(day[0].get("Date")) or None
    quotes = {}
    for r in day:
        code = str(r.get("Code", "")).strip()
        if not CODE_RE.match(code):
            continue
        price = num(r.get("ClosingPrice"))
        if price is None or price <= 0:
            continue  # 未成交（X）→ 不給價，交由「無報價」機制
        chg = num(r.get("Change"))
        prev = (price - chg) if chg is not None else None
        pct = (chg / prev * 100) if (prev and prev > 0) else None
        quotes[code] = {"name": str(r.get("Name", "")).strip(), "price": price, "prev": prev,
                        "changePct": round(pct, 2) if pct is not None else None, "source": "TWSE"}
    # 官方 PE / 殖利率 / PB
    try:
        for r in http_get("https://openapi.twse.com.tw/v1/exchangeReport/BWIBBU_ALL"):
            q = quotes.get(str(r.get("Code", "")).strip())
            if q:
                q["pe"] = num(r.get("PEratio"))
                q["yieldPct"] = num(r.get("DividendYield"))
                q["pb"] = num(r.get("PBratio"))
    except Exception as e:  # noqa: BLE001
        print("[warn] BWIBBU_ALL 失敗：%s" % e, file=sys.stderr)
    # 月營收 MoM / YoY / 產業別
    try:
        for r in http_get("https://openapi.twse.com.tw/v1/opendata/t187ap05_L"):
            q = quotes.get(str(r.get("公司代號", "")).strip())
            if q:
                rev = num(r.get("營業收入-當月營收"))          # 仟元
                q["revMonth"] = str(r.get("資料年月", "")).strip() or None
                q["revYi"] = round(rev / 1e5, 2) if rev else None   # 仟元 → 億元
                q["revMoM"] = num(r.get("營業收入-上月比較增減(%)"))
                q["revYoY"] = num(r.get("營業收入-去年同月增減(%)"))
                q["sector"] = str(r.get("產業別", "")).strip() or None
    except Exception as e:  # noqa: BLE001
        print("[warn] t187ap05_L 失敗：%s" % e, file=sys.stderr)
    # 季損益率 / 季 EPS
    try:
        for r in http_get("https://openapi.twse.com.tw/v1/opendata/t187ap17_L"):
            q = quotes.get(str(r.get("公司代號", "")).strip())
            if q:
                q["grossMargin"] = num(r.get("毛利率(%)(營業毛利)/(營業收入)"))
                q["netMargin"] = num(r.get("稅後純益率(%)(稅後純益)/(營業收入)"))
                q["finQuarter"] = "民國%s年Q%s" % (r.get("年度"), r.get("季別"))
    except Exception as e:  # noqa: BLE001
        print("[warn] t187ap17_L 失敗：%s" % e, file=sys.stderr)
    try:
        for r in http_get("https://openapi.twse.com.tw/v1/opendata/t187ap14_L"):
            q = quotes.get(str(r.get("公司代號", "")).strip())
            if q:
                q["epsQ"] = num(r.get("基本每股盈餘(元)"))
    except Exception as e:  # noqa: BLE001
        print("[warn] t187ap14_L 失敗：%s" % e, file=sys.stderr)
    return trade_date, quotes


def fetch_institutions(quotes, want=10):
    rows = []
    for ymd in prev_weekdays(need=want):
        if len(rows) >= want:
            break
        try:
            j = http_get("https://www.twse.com.tw/rwd/zh/fund/T86?response=json&date=%s&selectType=ALL" % ymd)
        except Exception:
            continue
        if j.get("stat") != "OK" or not j.get("data"):
            continue
        d = iso_from_roc_title(j.get("title", ""))
        if not d:
            continue
        f_s = t_s = dl_s = 0
        f_amt = t_amt = dl_amt = 0.0
        ok = False
        for r in j["data"]:
            code = str(r[0]).strip()
            f = num(r[4]); fd = num(r[7]); t = num(r[10]); dl = num(r[11])
            if f is None and fd is None and t is None and dl is None:
                continue
            ok = True
            f_v = (f or 0) + (fd or 0)
            t_v = t or 0
            dl_v = dl or 0
            f_s += f_v; t_s += t_v; dl_s += dl_v
            px = (quotes.get(code) or {}).get("price")
            if px:
                f_amt += f_v * px / 1e8; t_amt += t_v * px / 1e8; dl_amt += dl_v * px / 1e8
        if ok:
            rows.append({"d": d, "foreignShares": f_s, "trustShares": t_s, "dealerShares": dl_s,
                         "foreign": round(f_amt, 1), "trust": round(t_amt, 1), "dealer": round(dl_amt, 1)})
    rows.sort(key=lambda x: x["d"])
    return {"available": bool(rows), "unit": "億元（官方股數×官方收盤價估算）", "sharesUnit": "股",
            "rows": rows[:want], "note": None if rows else "三大法人資料抓取失敗"}


def fetch_margin(existing):
    data = http_get("https://openapi.twse.com.tw/v1/exchangeReport/MI_MARGN")
    if not isinstance(data, list) or not data:
        return {"available": False, "note": "融資融券餘額抓取失敗", "history": existing.get("history", [])}
    fin_lots = 0  # 張（實測 MI_MARGN openapi 融資今日餘額單位為張；合計×均價≈大盤融資金額千億級）
    short_sh = 0
    for r in data:
        v = num(r.get("融資今日餘額"))
        if v is not None:
            fin_lots += int(v)
        v2 = num(r.get("融券今日餘額"))
        if v2 is not None:
            short_sh += int(v2)
    today = None
    try:
        day = http_get("https://openapi.twse.com.tw/v1/exchangeReport/STOCK_DAY_ALL")
        today = roc_to_iso(day[0].get("Date")) if isinstance(day, list) and day else None
    except Exception:
        pass
    hist = list(existing.get("history", []))
    if today and (not hist or hist[-1].get("d") != today):
        hist.append({"d": today, "finShares": fin_lots, "shortShares": short_sh})
    hist = hist[-60:]
    return {"available": True, "asOf": today, "finShares": fin_lots,
            "shortShares": short_sh, "units": "融資餘額=官方欄位合計（張）；融券餘額=官方欄位合計（張）",
            "maintenanceRatio": None,
            "note": "整戶擔保維持率：證交所無每日公開數值 → 資料暫缺；下方為官方融資餘額（仟元合計）與融券餘額（張合計），走勢隨本腳本每日執行累積",
            "history": hist}


def fetch_us_and_fx(symbols):
    out = {}
    missing = []
    for s in symbols:
        try:
            ch = yf_chart(s, "3mo")
            if not ch["price"]:
                raise RuntimeError("no price")
            q = {"priceUsd": ch["price"], "prevUsd": ch["prev"],
                 "changePct": round((ch["price"] / ch["prev"] - 1) * 100, 2) if ch["prev"] else None,
                 "hist": ch["hist"], "source": "Yahoo"}
            out[s] = q
        except Exception as e:  # noqa: BLE001
            missing.append(s)
            print("[warn] US %s 失敗：%s" % (s, e), file=sys.stderr)
    # 基本面（yfinance，缺→None）
    try:
        import yfinance as yf
        for s in symbols:
            if s not in out:
                continue
            try:
                info = yf.Ticker(s).info or {}
                eps = info.get("trailingEps")
                roe = info.get("returnOnEquity")
                out[s]["epsTtm"] = float(eps) if eps is not None else None
                out[s]["roe"] = round(float(roe) * 100, 2) if roe is not None else None
                nm = info.get("shortName") or info.get("longName")
                if nm:
                    out[s]["name"] = nm
            except Exception:
                pass  # 節流或無資料 → 欄位留空（UI 標示 —）
    except ImportError:
        print("[warn] 未安裝 yfinance，美股 EPS/ROE 留空（Actions 會安裝）", file=sys.stderr)
    return out, missing


def load_existing():
    try:
        with open(OUT, "r", encoding="utf-8") as f:
            txt = f.read()
        txt = txt.strip()
        if txt.startswith("window.MARKET_DATA"):
            txt = txt.split("=", 1)[1].strip().rstrip(";")
        return json.loads(txt)
    except Exception:
        return {}


def main():
    data = {}
    trade_date = None
    quotes = {}
    fatal = None
    try:
        trade_date, quotes = fetch_quotes()
        data["quotes"] = quotes
    except Exception as e:  # noqa: BLE001
        fatal = "STOCK_DAY_ALL/quotes 失敗：%s" % e
        data["quotes"] = {}
    existing = load_existing()
    taiex = fetch_taiex()
    tpex = fetch_tpex_index()
    inst = fetch_institutions(quotes) if quotes else {"available": False, "rows": [], "note": "無收盤價可估算金額"}
    margin = fetch_margin(existing.get("margin") or {})
    # 匯率
    fx = {"available": False, "note": "匯率抓取失敗"}
    try:
        ch = yf_chart("USDTWD=X", "1mo")
        if ch["price"]:
            fx = {"available": True, "usdTwd": ch["price"], "prev": ch["prev"],
                  "source": "Yahoo USDTWD=X", "history": ch["hist"]}
    except Exception as e:  # noqa: BLE001
        fx = {"available": False, "note": "匯率抓取失敗：%s" % e}
    # 美股
    us_quotes = {}
    missing = []
    try:
        us_quotes, m2 = fetch_us_and_fx(SYMBOLS_US)
        missing += m2
    except Exception as e:  # noqa: BLE001
        print("[warn] US 區塊失敗：%s" % e, file=sys.stderr)
    # 上櫃與台股歷史（Yahoo 補齊）
    for c in SYMBOLS_OTC:
        try:
            ch = yf_chart(c + ".TW", "3mo")
            if ch["price"]:
                data["quotes"][c] = {"name": (ch["meta"].get("shortName") or c), "price": ch["price"],
                                     "prev": ch["prev"],
                                     "changePct": round((ch["price"] / ch["prev"] - 1) * 100, 2) if ch["prev"] else None,
                                     "hist": ch["hist"], "source": "Yahoo（上櫃）"}
        except Exception as e:  # noqa: BLE001
            missing.append(c)
    for c in SYMBOLS_TW_HISTORY:
        try:
            ch = yf_chart(c + ".TW", "3mo")
            if ch["price"] and c in data["quotes"]:
                data["quotes"][c]["hist"] = ch["hist"]
        except Exception:
            pass
    now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8)))
    data.update({
        "generatedAt": now.strftime("%Y-%m-%dT%H:%M:%S+08:00"),
        "tradeDate": trade_date,
        "fx": fx,
        "indexes": {"taiex": taiex, "tpex": tpex},
        "institutions": inst,
        "margin": margin,
        "usQuotes": us_quotes,
        "missing": sorted(set(missing)),
        "disclaimers": {
            "maintenanceRatio": "暫缺：證交所無每日公開大盤整戶擔保維持率",
            "tpexIndex": tpex.get("note"),
            "institutions": "金額為官方股數×官方收盤價估算，非官方公布金額",
            "roeEps": "美股 EPS/ROE 來自 yfinance；台股 ROE 暫無官方日資料 → 標示 —",
        },
    })
    validate(data, fatal)
    if fatal:
        sys.exit(2)  # 保留舊檔不覆寫
    js = "window.MARKET_DATA = " + json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False) + ";\n"
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write(js)
    print("OK 已寫入 %s（tradeDate=%s，quotes=%d 筆，us=%d 筆）" % (OUT, trade_date, len(data["quotes"]), len(us_quotes)))


def validate(data, fatal):
    if fatal:
        print("[FATAL] " + fatal + "（保留舊檔，不覆寫）", file=sys.stderr)
        return
    tx = data["indexes"]["taiex"]
    assert tx["available"] and tx["last"] and tx["last"] > 1000, "TAIEX 不合理"
    fxa = data["fx"]
    assert fxa.get("available") and 10 < fxa["usdTwd"] < 50, "匯率不合理"
    assert len(data["quotes"]) > 100, "上市報價過少"
    q50 = data["quotes"].get("0050")
    assert q50 and q50["price"] and q50["price"] > 10, "0050 報價缺失"
    for k, v in data["quotes"].items():
        assert isinstance(v["price"], float) and v["price"] > 0, "壞報價 " + k
    if data["institutions"]["available"]:
        for r in data["institutions"]["rows"]:
            for k in ("foreign", "trust", "dealer"):
                assert isinstance(r[k], float), "法人資料壞值 " + k
    print("[validate] 結構與數值範圍檢查通過")


if __name__ == "__main__":
    main()
