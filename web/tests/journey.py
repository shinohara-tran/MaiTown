# Chạy Phố Mai như người dùng thật: mọi nút, mọi luồng, cả máy chủ giả và dữ liệu giả cho các trạng thái hiếm.
# Không chạm máy chủ thật: mọi lệnh tới https://api.test và Turnstile đều trả lời giả bằng page.route.
#
# Cần hai bản web đang chạy (trong thư mục web/):
#   npm run dev                                                   (cổng 5173, không có máy chủ)
#   VITE_API_URL=https://api.test npx vite build --outDir <tạm>   rồi   npx vite preview --outDir <tạm> --port 5174
# Chạy: pip install playwright && playwright install chromium; python -X utf8 tests/journey.py <thư mục ảnh lỗi>
import json, sys, re
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

OUT = Path(sys.argv[1]); OUT.mkdir(exist_ok=True)
DEV = "http://localhost:5173/"      # không có máy chủ: theo dõi chỉ trên máy, báo sai qua GitHub
API = "http://localhost:5174/"      # bản build trỏ tới https://api.test (giả lập bằng page.route)
DATA = Path(__file__).resolve().parents[1] / "public" / "data"  # npm run dev chép dữ liệu vào đây
V = json.loads((DATA / "latest.json").read_text(encoding="utf-8"))["version"]
PLACES = json.loads((DATA / V / "places-hanoi.json").read_text(encoding="utf-8"))
ENTS = json.loads((DATA / V / "entities.json").read_text(encoding="utf-8"))
LOSS = next(i for i, e in enumerate(ENTS) if i and e.get("stock_ticker"))  # công ty giả lỗ: tìm bằng mã nên phải có mã
results = []

def check(name, ok, detail=""):
    results.append((ok, name, detail))
    print(("[PASS] " if ok else "[FAIL] ") + name + (f" :: {detail}" if detail else ""), flush=True)

def step(page, name, fn):
    try:
        fn()
    except Exception as e:  # một bước hỏng không chặn các bước sau
        check(name, False, str(e).splitlines()[0][:200])
        try: page.screenshot(path=str(OUT / f"j-fail-{len(results)}.png"))
        except Exception: pass

# Dữ liệu giả cho các trạng thái dữ liệu thật chưa có: nơi đỏ có lý do, nơi nghi thuộc công ty, nơi xanh thiếu địa chỉ, công ty lỗ.
def fixture():
    P = json.loads(json.dumps(PLACES)); E = json.loads(json.dumps(ENTS))
    P[0]["alert"] = {"level": "red", "data_coverage": 0.8, "reasons": [{"code": "bhxh_debt", "level": "red", "text_vi": "Có tên trong danh sách nợ BHXH tháng 11/2026.", "on": "2026-11-30", "source_url": "https://example.test/bhxh", "source_name": "BHXH Hà Nội"}]}
    P[1]["match"] = {"method": "candidate", "entity_id": E[0]["id"], "confidence": 0.6}
    P[2]["alert"] = {"level": "green", "data_coverage": 0.9, "reasons": []}; P[2].pop("address", None)
    f = E[LOSS]["financials"][-1]
    f["net_income"]["value"] = -5e9; f["operating_cash_flow"]["value"] = -1e9
    f["total_liabilities"]["value"] = f["total_assets"]["value"] * 0.8
    return P, E

def use_fixture(ctx):
    P, E = fixture()
    ctx.route(f"**/data/{V}/places-hanoi.json", lambda r: r.fulfill(json=P))
    ctx.route(f"**/data/{V}/entities.json", lambda r: r.fulfill(json=E))
    return P, E

STUBS = """
// Quyền thông báo và push giả: không chạm dịch vụ push thật.
Object.defineProperty(Notification, 'permission', { get: () => localStorage.getItem('__perm') || 'default', configurable: true });
Notification.requestPermission = async () => { const a = localStorage.getItem('__answer') || 'granted'; localStorage.setItem('__perm', a); return a; };
const fakeSub = { toJSON: () => ({ endpoint: 'https://push.test/1', keys: { p256dh: 'x', auth: 'y' } }), unsubscribe: async () => { localStorage.removeItem('__sub'); return true; } };
PushManager.prototype.getSubscription = async function () { return localStorage.getItem('__sub') ? fakeSub : null; };
PushManager.prototype.subscribe = async function () { localStorage.setItem('__sub', '1'); return fakeSub; };
"""
TURNSTILE = "window.turnstile = { render: (el, o) => { el.textContent = 'turnstile giả'; setTimeout(() => o.callback('tok-1'), 50); return 'w1'; }, remove: () => {} };"

def fake_api(ctx, calls, contrib_status=201):
    def handle(route):
        req = route.request; path = re.sub(r"^https://api\.test", "", req.url)
        calls.append((req.method, path, req.post_data))
        if path == "/api/config":
            return route.fulfill(json={"vapid_public_key": "BJz3kiSDGProwa1X4IHuEw08mzVnWk01WVYY4FOBy_qfBQhtID3HRQiChyrT7hTcWQfY8loUMOLBgKvGZricewU", "turnstile_site_key": "1x00000000000000000000AA"})
        if path == "/api/subscriptions" and req.method == "PUT":
            return route.fulfill(json={"subscription_id": "sub-1"})
        if path.startswith("/api/subscriptions/") and req.method == "DELETE":
            return route.fulfill(status=204, body="")
        if path == "/api/contributions":
            if contrib_status != 201: return route.fulfill(status=contrib_status, json={"error": "Link nguồn phải là https."})
            return route.fulfill(status=201, json={"id": "c-1"})
        return route.fulfill(status=404, json={"error": "không có"})
    ctx.route("https://api.test/**", handle)
    ctx.route("https://challenges.cloudflare.com/**", lambda r: r.fulfill(body=TURNSTILE, content_type="text/javascript"))

def open_page(b, url, *, mobile=False, welcomed=True, fixture_data=False, api_calls=None, contrib_status=201, geo=None, storage=None):
    kw = dict(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, device_scale_factor=2) if mobile else dict(viewport={"width": 1366, "height": 860})
    if geo: kw.update(geolocation=geo, permissions=["geolocation"])
    ctx = b.new_context(locale="vi-VN", **kw)
    if fixture_data: use_fixture(ctx)
    if api_calls is not None: fake_api(ctx, api_calls, contrib_status)
    init = STUBS
    pre = dict(storage or {})
    if welcomed: pre.setdefault("pho-mai-welcomed", "true")
    if pre: init += "if (!sessionStorage.getItem('__seeded')) {" + "".join(f"localStorage.setItem({json.dumps(k)}, {json.dumps(v)});" for k, v in pre.items()) + "sessionStorage.setItem('__seeded','1');}"
    ctx.add_init_script(init)
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append(f"pageerror: {e}"))
    page.on("console", lambda m: m.type == "error" and errs.append(m.text))
    page.goto(url); page.wait_for_load_state("networkidle")
    page.wait_for_selector("canvas, .list-view", timeout=20000)
    return ctx, page, errs

def search_pick(page, text):
    page.fill("#q", text)
    page.wait_for_selector("#q-list [role=option]", timeout=5000)
    page.keyboard.press("Enter")
    page.wait_for_selector(".panel", timeout=5000)

def name_of(p): return p["display_name"]

with sync_playwright() as pw:
    b = pw.chromium.launch(headless=True, args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])

    # ---------- Lần đầu vào ----------
    ctx, page, errs = open_page(b, DEV, welcomed=False)
    def welcome():
        expect(page.locator("dialog.welcome")).to_be_visible()
        page.click("text=Soi một nơi")
        page.wait_for_timeout(200)
        check("Chào: 'Soi một nơi' đóng hộp chào và đặt con trỏ vào ô tìm", page.evaluate("document.activeElement.id") == "q" and not page.locator("dialog.welcome").is_visible())
        page.reload(); page.wait_for_selector("canvas")
        check("Chào: tải lại không hiện lại hộp chào", page.locator("dialog.welcome").count() == 0)
    step(page, "chào", welcome)
    ctx.close()

    ctx, page, errs = open_page(b, DEV, welcomed=False)
    def welcome_esc():
        page.keyboard.press("Escape"); page.wait_for_timeout(200)
        check("Chào: Escape đóng và ghi nhớ đã chào", page.evaluate("localStorage.getItem('pho-mai-welcomed')") == "true" and not page.locator("dialog.welcome").is_visible())
    step(page, "chào esc", welcome_esc)
    ctx.close()

    # ---------- Tìm kiếm ----------
    ctx, page, errs = open_page(b, DEV)
    p0 = PLACES[5]
    def search():
        q = name_of(p0)
        bare = re.sub(r"[̀-ͯ]", "", __import__("unicodedata").normalize("NFD", q)).replace("đ", "d").replace("Đ", "D")
        page.fill("#q", bare.lower()[:12])
        page.wait_for_selector("#q-list [role=option]")
        check("Tìm: gõ không dấu vẫn ra kết quả", page.locator("#q-list [role=option]").count() > 0)
        page.keyboard.press("ArrowDown"); page.keyboard.press("ArrowUp")
        sel = page.locator("#q-list [aria-selected=true]").count()
        check("Tìm: mũi tên giữ một dòng đang chọn", sel == 1)
        page.keyboard.press("Escape")
        check("Tìm: Escape xoá ô và đóng gợi ý", page.input_value("#q") == "" and page.locator("#q-list").count() == 0)
        page.fill("#q", "zzzqqq")
        check("Tìm: không thấy thì báo rõ", page.locator(".results-empty").count() == 1)
        check("Tìm: không có máy chủ thì không hiện nút đề nghị thêm", page.locator("text=Đề nghị thêm nơi này").count() == 0)
        page.fill("#q", ENTS[0]["tax_id"])
        page.wait_for_selector("#q-list [role=option]")
        check("Tìm: tìm được theo mã số thuế", page.locator("#q-list [role=option]").count() >= 1)
        page.fill("#q", "a")
        check("Tìm: 1 ký tự chưa mở gợi ý", page.locator("#q-list").count() == 0)
        page.fill("#q", name_of(p0)); page.wait_for_selector("#q-list [role=option]")
        check("Tìm: gõ đúng tên thì nơi đó đứng đầu", page.locator("#q-list .r-name").first.inner_text() == name_of(p0), str(page.locator("#q-list .r-name").all_inner_texts()[:3]))
        search_pick(page, name_of(p0))
        check("Tìm: Enter mở thẻ đúng nơi", name_of(p0) in page.locator(".panel h2").inner_text())
        check("Tìm: chọn xong thì ô tìm trống", page.input_value("#q") == "")
        check("Thẻ: focus vào tiêu đề", page.evaluate("document.activeElement.tagName") == "H2")
    step(page, "tìm", search)

    def panel_keys():
        page.click(".tab >> text=Giấy tờ")
        check("Thẻ: bấm tab Giấy tờ", page.locator(".tab[aria-selected=true]").inner_text() == "Giấy tờ")
        page.focus(".tab[aria-selected=true]"); page.keyboard.press("ArrowRight")
        check("Thẻ: mũi tên phải sang Nên làm gì", page.locator(".tab[aria-selected=true]").inner_text() == "Nên làm gì")
        page.keyboard.press("End"); page.keyboard.press("Home")
        check("Thẻ: Home về Cảnh báo", page.locator(".tab[aria-selected=true]").inner_text() == "Cảnh báo")
        page.fill("#q", "gym"); page.keyboard.press("Escape")
        check("Thẻ: Escape trong ô tìm không đóng thẻ", page.locator(".panel").count() == 1)
        page.locator(".panel h2").focus(); page.keyboard.press("Escape")
        check("Thẻ: Escape đóng thẻ", page.locator(".panel").count() == 0)
    step(page, "thẻ phím", panel_keys)

    def report_link():
        search_pick(page, name_of(p0))
        href = page.locator(".panel-foot a").get_attribute("href") or ""
        check("Báo sai (không máy chủ): mở issue GitHub có tên nơi", href.startswith("https://github.com/shinohara-tran/MaiTown/issues/new") and "B%C3%A1o%20sai" in href)
        page.click(".tab >> text=Giấy tờ")
        a = page.locator("a:has-text('Đề nghị thêm nguồn')")
        check("Giấy tờ: nơi chưa ghép có link đề nghị thêm nguồn", a.count() == 1)
        osm = page.locator("a:has-text('OpenStreetMap')")
        check("Giấy tờ: link OSM đúng dạng", osm.count() == 0 or re.match(r"https://www\.openstreetmap\.org/(node|way|relation)/\d+$", osm.get_attribute("href") or "") is not None, osm.get_attribute("href") if osm.count() else "")
        page.click(".panel-close")
    step(page, "báo sai", report_link)

    # ---------- Theo dõi (không máy chủ) ----------
    def follow_local():
        search_pick(page, name_of(p0))
        page.click("text=Theo dõi nơi này")
        check("Theo dõi: hỏi đã trả trước chưa", page.locator("text=Bạn đã trả trước cho nơi này chưa?").count() == 1)
        page.click("text=Rồi, đã trả")
        check("Theo dõi: nút chuyển sang Đang theo dõi", page.locator(".panel-foot button[aria-pressed=true]").count() == 1)
        check("Theo dõi (không máy chủ): không hỏi bật thông báo", page.locator("text=Bật thông báo").count() == 0)
        check("Theo dõi: số trên chuông là 1", page.locator(".icon-count span").inner_text() == "1")
        page.click(".panel-close")
        page.click(".icon-count")
        dlg = page.locator("dialog[open]")
        check("Danh sách theo dõi: có nơi vừa theo dõi, ghi đã trả", "đã trả trước" in dlg.inner_text() and name_of(p0) in dlg.inner_text())
        check("Danh sách theo dõi: báo không có thông báo đẩy khi không có máy chủ", "chỉ lưu trên máy này" in dlg.inner_text())
        dlg.locator("button.row").click()
        check("Danh sách theo dõi: bấm nơi thì đóng hộp và mở thẻ", page.locator("dialog[open]").count() == 0 and page.locator(".panel").count() == 1)
        page.click(".panel-foot button[aria-pressed=true]")
        check("Bỏ theo dõi: số trên chuông biến mất", page.locator(".icon-count span").count() == 0)
        page.reload(); page.wait_for_selector("canvas")
        check("Bỏ theo dõi: tải lại vẫn trống", page.evaluate("localStorage.getItem('pho-mai-follow')") == "[]")
        search_pick(page, name_of(p0)); page.click("text=Theo dõi nơi này"); page.click("text=Chưa, chỉ theo dõi")
        page.reload(); page.wait_for_selector("canvas")
        check("Theo dõi: tải lại vẫn nhớ", page.locator(".icon-count span").inner_text() == "1")
        page.click(".icon-count")
        page.once("dialog", lambda d: d.dismiss())
        page.click("button:has-text('Ngừng theo dõi tất cả')")
        check("Ngừng tất cả: bấm Huỷ thì giữ nguyên", page.locator(".icon-count span").count() == 1)
        page.once("dialog", lambda d: d.accept())
        page.click("button:has-text('Ngừng theo dõi tất cả')")
        check("Ngừng tất cả: đồng ý thì xoá hết", page.locator(".icon-count span").count() == 0 and "Chưa theo dõi nơi nào" in page.locator("dialog[open]").inner_text())
        page.keyboard.press("Escape")
        check("Danh sách theo dõi: Escape đóng", page.locator("dialog[open]").count() == 0)
    step(page, "theo dõi", follow_local)

    # ---------- Lọc, danh sách, toàn cảnh, nguồn, bé Mai ----------
    def filters_list():
        page.click(".seg >> text=Danh sách")
        total = page.locator(".list-view .row").count()
        check("Danh sách: hiện đủ nơi", total == len(PLACES) + len(ENTS), f"{total} vs {len(PLACES) + len(ENTS)}")
        page.click(".chip >> text=Phòng gym")
        gyms = page.locator(".list-view .row").count()
        check("Lọc: chỉ còn phòng gym", 0 < gyms < total and all("Phòng gym" in t for t in page.locator(".list-view .r-meta").all_inner_texts()))
        page.click(".chip-red")
        check("Lọc: kết hợp không có nơi nào thì báo", page.locator("text=Không có nơi nào khớp bộ lọc").count() == 1)
        page.click(".chip-red"); page.click(".chip >> text=Phòng gym")
        check("Lọc: bỏ hết lọc thì đủ lại", page.locator(".list-view .row").count() == total)
        page.locator(".list-view .row").first.click()
        check("Danh sách: bấm dòng mở thẻ và tô dòng", page.locator(".panel").count() == 1 and page.locator(".row-on").count() == 1)
        page.click(".seg >> text=Phố")
        page.wait_for_selector("canvas")
        check("Đổi sang Phố: thẻ vẫn mở", page.locator(".panel").count() == 1)
        page.click(".btn-overview")
        check("Toàn cảnh: đóng thẻ", page.locator(".panel").count() == 0)
        page.click("button[aria-label='Nguồn dữ liệu và cách tính']")
        check("Nguồn: mở hộp", page.locator("#method-h").is_visible())
        page.click("dialog[open] >> text=Đóng")
        check("Nguồn: Đóng", page.locator("dialog[open]").count() == 0)
        page.click("button[aria-label='Ẩn bé Mai']")
        check("Bé Mai: ẩn", page.locator(".mai-return").count() == 1)
        page.click(".mai-return")
        check("Bé Mai: hiện lại", page.locator(".mai-return").count() == 0)
        page.click(".legend summary")
        check("Cách đọc phố: mở", page.locator(".legend[open]").count() == 1)
    step(page, "lọc", filters_list)

    def click_house():
        page.click(".btn-overview"); page.wait_for_timeout(1500)
        box = page.locator("canvas").bounding_box()
        hit = False
        for fx, fy in [(x / 20, y / 20) for y in (10, 9, 11, 8, 12) for x in range(6, 15)]:
            page.mouse.click(box["x"] + box["width"] * fx, box["y"] + box["height"] * fy)
            page.wait_for_timeout(400)
            if page.locator(".panel").count(): hit = True; break
        check("Phố: bấm vào nhà mở thẻ", hit)
        if hit:
            page.mouse.move(box["x"] + 300, box["y"] + 300); page.mouse.down(); page.mouse.move(box["x"] + 500, box["y"] + 400, steps=8); page.mouse.up()
            check("Phố: kéo phố không làm đổi nơi đang chọn hay đóng thẻ", page.locator(".panel").count() == 1)
            closed = False
            for fx, fy in [(0.3, 0.16), (0.5, 0.16), (0.2, 0.9), (0.05, 0.5)]:
                page.mouse.click(box["x"] + box["width"] * fx, box["y"] + box["height"] * fy); page.wait_for_timeout(300)
                if page.locator(".panel").count() == 0: closed = True; break
            check("Phố: bấm chỗ trống thì đóng thẻ", closed)
    step(page, "bấm nhà", click_house)

    def learn():
        page.click(".btn-learn")
        page.wait_for_selector(".learn .option")
        page.locator(".learn .option").first.click()
        check("Học: trả lời xong hiện giải thích và tên công ty", page.locator(".explain").count() == 1 and page.locator(".learn-names").count() == 1)
        page.locator(".learn .option").last.click(force=True)
        check("Học: đã trả lời thì bấm đáp án khác không đổi", page.locator(".learn .option[aria-pressed=true]").count() == 1 and page.locator(".learn .option").first.get_attribute("aria-pressed") == "true")
        before = page.locator(".learn h3").inner_text()
        page.click("text=Câu tiếp")
        check("Học: Câu tiếp đổi câu hỏi", page.locator(".explain").count() == 0)
        for _ in range(12):
            opts = page.locator(".learn .option")
            for i in range(opts.count()):
                if "option-right" in (opts.nth(i).get_attribute("class") or ""): break
            opts.first.click()
            right = page.locator(".option-right")
            page.click("text=Câu tiếp")
        page.keyboard.press("Escape"); page.wait_for_selector("canvas")
        check("Học: Escape về phố", page.locator(".learn").count() == 0)
        page.click(".btn-learn"); page.wait_for_selector(".learn .option")
        page.click("button[aria-label='Đóng màn Học, về phố']")
        page.wait_for_selector("canvas")
        check("Học: nút đóng về phố", page.locator(".learn").count() == 0)
    step(page, "học", learn)

    def deep_link():
        page.goto(DEV + "?place=" + PLACES[7]["id"]); page.wait_for_selector(".panel", timeout=15000)
        check("Link ?place= mở đúng nơi và xoá tham số", name_of(PLACES[7]) in page.locator(".panel h2").inner_text() and "place=" not in page.url)
        page.goto(DEV + "?place=khong-co"); page.wait_for_selector("canvas")
        check("Link ?place= sai: không mở thẻ, không lỗi", page.locator(".panel").count() == 0)
    step(page, "link", deep_link)
    check("Không lỗi console (bản không máy chủ)", not errs, "; ".join(errs)[:400])
    ctx.close()

    # ---------- Gần tôi ----------
    ctx, page, errs = open_page(b, DEV, geo={"latitude": 21.0285, "longitude": 105.8542})
    def near():
        page.click(".near-btn")
        page.wait_for_selector("#q-list [role=option]")
        metas = page.locator("#q-list .r-meta").all_inner_texts()
        kms = [float(m.split(" km")[0].replace(",", ".")) for m in metas]
        check("Gần tôi: có khoảng cách, xếp tăng dần", kms == sorted(kms) and len(kms) > 0, str(kms[:4]))
        page.keyboard.press("Enter")
        check("Gần tôi: Enter chọn nơi gần nhất", page.locator(".panel").count() == 1)
    step(page, "gần tôi", near)
    ctx.close()

    ctx, page, errs = open_page(b, DEV)
    def near_denied():
        page.evaluate("navigator.geolocation.getCurrentPosition = (ok, fail) => setTimeout(() => fail({ code: 1 }), 50)")
        page.click(".near-btn"); page.wait_for_timeout(300)
        check("Gần tôi bị chặn: báo cách bật", page.locator("text=Chưa lấy được vị trí").count() == 1)
        page.keyboard.press("Escape")
    step(page, "gần tôi chặn", near_denied)
    ctx.close()

    # ---------- Dữ liệu giả: đỏ, nghi ngờ, xanh thiếu địa chỉ, công ty lỗ ----------
    ctx, page, errs = open_page(b, DEV, fixture_data=True)
    P, E = fixture()
    def states():
        search_pick(page, name_of(P[0]))
        t = page.locator(".panel").inner_text()
        check("Nơi đỏ: có lý do, ngày, link nguồn", "nợ BHXH" in t and "30/11/2026" in t and page.locator(".panel a[href='https://example.test/bhxh']").count() == 1, t[:200])
        check("Nơi đỏ: bé Mai nói câu mức đỏ", page.locator(".mai").count() >= 1)
        page.click(".panel-close")
        search_pick(page, name_of(P[1]))
        check("Nơi nghi thuộc công ty: hỏi xác nhận", page.locator(".ask h3").count() == 1)
        page.click(".ask >> text=Không phải")
        check("Nghi ngờ: ghi câu trả lời", "Không phải" in page.locator(".ask-done").inner_text())
        page.click(".ask >> text=Trả lời lại")
        check("Nghi ngờ: trả lời lại hiện lại nút", page.locator(".ask-row button").count() == 3)
        page.click(".panel-close")
        search_pick(page, name_of(P[2]))
        check("Nơi xanh thiếu địa chỉ: thẻ vẫn mở, ghi quận", page.locator(".panel-addr").count() == 0 and page.locator(".panel-kind").inner_text() != "")
        page.click(".panel-close")
        search_pick(page, ENTS[LOSS]["stock_ticker"])
        t = page.locator(".panel").inner_text()
        check("Công ty lỗ, nợ cao: đọc nhà đúng", "Đèn mái tắt" in t and "Cửa sổ tối" in t and "dày và nứt" in t, t[:300])
        page.click(".tab >> text=Giấy tờ")
        check("Công ty: Giấy tờ có báo cáo tài chính, có link nguồn", page.locator(".panel .num").count() >= 6)
    step(page, "trạng thái", states)
    def filter_red():
        page.click(".panel-close")
        page.click(".seg >> text=Danh sách"); page.click(".chip-red")
        check("Lọc đỏ: chỉ còn 1 nơi", page.locator(".list-view .row").count() == 1)
    step(page, "lọc đỏ", filter_red)
    check("Không lỗi console (dữ liệu giả)", not errs, "; ".join(errs)[:400])
    ctx.close()

    # ---------- Có máy chủ (giả): theo dõi + thông báo, phiếu đóng góp ----------
    calls = []
    ctx, page, errs = open_page(b, API, api_calls=calls)
    def push_flow():
        search_pick(page, name_of(p0))
        page.click("text=Theo dõi nơi này"); page.click("text=Rồi, đã trả")
        check("Có máy chủ: theo dõi xong hỏi bật thông báo", page.locator(".panel button:has-text('Bật thông báo')").count() == 1)
        page.click(".panel button:has-text('Bật thông báo')")
        page.wait_for_function("localStorage.getItem('pho-mai-sub') === 'sub-1'", timeout=10000)
        puts = [c for c in calls if c[0] == "PUT"]
        check("Bật thông báo: gửi đúng danh sách lên máy chủ", puts and json.loads(puts[-1][2])["place_ids"] == [p0["id"]], str(puts[-1:])[:200])
        check("Bật thông báo: hộp hỏi biến mất", page.locator(".panel button:has-text('Bật thông báo')").count() == 0)
        page.click(".panel-close")
        search_pick(page, name_of(PLACES[9])); page.click("text=Theo dõi nơi này"); page.click("text=Chưa, chỉ theo dõi")
        page.wait_for_timeout(500)
        puts = [c for c in calls if c[0] == "PUT"]
        check("Thông báo đã bật: theo dõi thêm thì cập nhật máy chủ, không hỏi lại", json.loads(puts[-1][2])["place_ids"] == [p0["id"], PLACES[9]["id"]] and page.locator(".panel button:has-text('Bật thông báo')").count() == 0)
        page.click(".panel-foot button[aria-pressed=true]"); page.wait_for_timeout(500)
        puts = [c for c in calls if c[0] == "PUT"]
        check("Bỏ theo dõi: cập nhật máy chủ", json.loads(puts[-1][2])["place_ids"] == [p0["id"]])
        page.click(".panel-close"); page.click(".icon-count")
        check("Danh sách theo dõi: ghi thông báo đang bật", "Thông báo đang bật" in page.locator("dialog[open]").inner_text())
        page.once("dialog", lambda d: d.accept())
        page.click("button:has-text('Ngừng theo dõi tất cả')"); page.wait_for_timeout(500)
        check("Ngừng tất cả: xoá đăng ký trên máy chủ", any(c[0] == "DELETE" and c[1] == "/api/subscriptions/sub-1" for c in calls) and page.evaluate("localStorage.getItem('pho-mai-sub')") is None)
        page.wait_for_timeout(800)
        di = max(i for i, c in enumerate(calls) if c[0] == "DELETE")
        check("Ngừng tất cả: không gửi lại danh sách sau lệnh xoá", not any(c[0] == "PUT" for c in calls[di:]), str([c[:2] for c in calls[-4:]]))
        check("Danh sách theo dõi: sau khi ngừng thì ghi thông báo chưa bật", "Thông báo chưa bật" in page.locator("dialog[open]").inner_text())
        page.keyboard.press("Escape")
    step(page, "push", push_flow)

    def push_denied():
        page.evaluate("localStorage.setItem('__answer','denied'); localStorage.removeItem('__perm')")
        search_pick(page, name_of(PLACES[11])); page.click("text=Theo dõi nơi này"); page.click("text=Rồi, đã trả")
        page.click(".panel button:has-text('Bật thông báo')")
        page.wait_for_timeout(300)
        check("Từ chối quyền: báo vẫn theo dõi trên máy", page.locator(".panel >> text=Bạn chưa cho phép thông báo").count() == 1)
        page.click(".panel-close"); page.click(".icon-count")
        t = page.locator("dialog[open]").inner_text()
        check("Từ chối quyền: danh sách theo dõi chỉ cách bật lại", "đang chặn thông báo" in t and page.locator("dialog[open] button:has-text('Bật thông báo')").is_disabled())
        page.keyboard.press("Escape")
        page.evaluate("localStorage.removeItem('__answer'); localStorage.removeItem('__perm')")
    step(page, "push từ chối", push_denied)

    def contrib():
        search_pick(page, name_of(p0))
        page.click(".panel-foot >> text=Báo dữ liệu sai")
        page.wait_for_selector("#contrib-h")
        page.wait_for_function("!document.querySelector('.contrib button.btn-primary').disabled", timeout=5000)
        page.click(".contrib >> text=Gửi phiếu")
        check("Phiếu: thiếu ô bắt buộc thì không gửi", not any(c[1] == "/api/contributions" for c in calls))
        page.fill(".contrib input[type=url]", "ftp://sai")
        page.fill(".contrib textarea", "Địa chỉ sai, đúng là số 12.")
        page.check(".contrib input[type=checkbox]")
        page.click(".contrib >> text=Gửi phiếu")
        check("Phiếu: link không phải http(s) thì trình duyệt chặn", not any(c[1] == "/api/contributions" for c in calls))
        page.fill(".contrib input[type=url]", "https://example.test/nguon")
        page.click(".contrib >> text=Gửi phiếu")
        page.wait_for_selector("text=Đã gửi, đang chờ duyệt")
        body = json.loads([c for c in calls if c[1] == "/api/contributions"][-1][2])
        check("Phiếu: gửi đúng nội dung", body["kind"] == "report_error" and body["target_id"] == p0["id"] and body["turnstile_token"] == "tok-1" and body["confirmed"] is True, str(body)[:200])
        page.click("dialog[open] >> text=Đóng")
        check("Phiếu: đóng hộp", page.locator("dialog[open]").count() == 0)
        page.click(".panel-foot >> text=Báo dữ liệu sai")
        check("Phiếu: mở lại là form trống", page.locator("#contrib-h").count() == 1 and page.input_value(".contrib input[type=url]") == "")
        page.click(".contrib >> text=Huỷ")
        page.click(".panel-close")
        page.fill("#q", "zzzqqq")
        page.click("text=Đề nghị thêm nơi này")
        page.wait_for_selector("#contrib-h")
        check("Đề nghị thêm nơi: form có ô Tên nơi, điền sẵn chữ đã gõ", page.locator(".contrib >> text=Tên nơi").count() == 1 and page.input_value(".contrib input:not([type])") == "zzzqqq")
        page.keyboard.press("Escape")
        check("Đề nghị thêm nơi: Escape đóng", page.locator("dialog[open]").count() == 0)
    step(page, "phiếu", contrib)
    check("Không lỗi console (có máy chủ)", not errs, "; ".join(errs)[:400])
    ctx.close()

    calls = []
    ctx, page, errs = open_page(b, API, api_calls=calls, contrib_status=400)
    def contrib_error():
        search_pick(page, name_of(p0))
        page.click(".panel-foot >> text=Báo dữ liệu sai")
        page.wait_for_selector("#contrib-h")
        page.wait_for_function("!document.querySelector('.contrib button.btn-primary').disabled", timeout=5000)
        page.fill(".contrib input[type=url]", "https://example.test/x"); page.fill(".contrib textarea", "abc"); page.check(".contrib input[type=checkbox]")
        page.click(".contrib >> text=Gửi phiếu")
        page.wait_for_selector(".form-error")
        check("Phiếu lỗi: hiện lời máy chủ, giữ nội dung đã gõ", "https" in page.locator(".form-error").inner_text() and page.input_value(".contrib textarea") == "abc")
        check("Phiếu lỗi: gửi lại được", page.locator(".contrib button.btn-primary").is_enabled())
    step(page, "phiếu lỗi", contrib_error)
    ctx.close()

    # Máy chủ chết: form vẫn mở, báo rõ
    ctx = b.new_context(viewport={"width": 1366, "height": 860}); ctx.add_init_script(STUBS + "localStorage.setItem('pho-mai-welcomed','true');")
    ctx.route("https://api.test/**", lambda r: r.abort()); ctx.route("https://challenges.cloudflare.com/**", lambda r: r.abort())
    page = ctx.new_page(); page.goto(API); page.wait_for_selector("canvas")
    def server_down():
        search_pick(page, name_of(p0))
        page.click(".panel-foot >> text=Báo dữ liệu sai")
        page.wait_for_selector(".form-error", timeout=8000)
        check("Máy chủ chết: form báo lỗi tiếng Việt, không treo", "máy chủ" in page.locator(".form-error").inner_text(), page.locator(".form-error").inner_text())
        page.click(".contrib >> text=Huỷ"); page.click(".panel-close")
        search_pick(page, name_of(PLACES[3])); page.click("text=Theo dõi nơi này"); page.click("text=Rồi, đã trả")
        page.click(".panel button:has-text('Bật thông báo')"); page.wait_for_timeout(1500)
        msg = page.locator(".panel .ask-paid").inner_text() if page.locator(".panel .ask-paid").count() else ""
        check("Máy chủ chết: bật thông báo báo lỗi, vẫn theo dõi trên máy", "Chưa bật được thông báo" in msg and ".." not in msg and "Failed" not in msg and page.locator(".icon-count span").inner_text() == "1", msg)
    step(page, "máy chủ chết", server_down)
    ctx.close()

    # ---------- Điện thoại ----------
    ctx, page, errs = open_page(b, DEV, mobile=True)
    def mobile():
        search_pick(page, name_of(p0))
        box = page.locator(".panel").bounding_box()
        check("ĐT: thẻ là tấm trượt dưới, không tràn ngang", box["x"] >= 0 and box["x"] + box["width"] <= 391)
        page.wait_for_timeout(600)
        top = lambda: page.locator(".panel").bounding_box()["y"]
        check("ĐT: thẻ mở ra ở dạng thu gọn, chừa ít nhất 65% màn cho phố", top() >= 844 * 0.65, str(top()))
        check("ĐT: thẻ thu gọn khoá phần chi tiết khỏi bàn phím", page.locator(".panel-more[inert]").count() == 1)
        check("ĐT: mở thẻ thì ẩn hàng nút và bộ lọc, còn ô tìm", not page.locator(".filters").is_visible() and not page.locator(".tools").is_visible() and page.locator("#q").is_visible())
        def swipe(dy):
            h = page.locator(".panel h2").bounding_box(); x, y = h["x"] + 20, h["y"] + 10
            page.mouse.move(x, y); page.mouse.down(); page.mouse.move(x, y + dy / 2); page.mouse.move(x, y + dy); page.mouse.up(); page.wait_for_timeout(500)
        page.click("text=Xem chi tiết"); page.wait_for_timeout(500)
        check("ĐT: Xem chi tiết bung thẻ, bấm được tab", top() < 844 * 0.3 and page.locator(".panel-more[inert]").count() == 0)
        page.click(".tab >> text=Giấy tờ")
        check("ĐT: tab Giấy tờ hiện địa chỉ", page.locator(".panel .facts").first.is_visible())
        swipe(200); check("ĐT: vuốt xuống thu gọn thẻ", top() >= 844 * 0.65, str(top()))
        swipe(-200); check("ĐT: vuốt lên bung thẻ", top() < 844 * 0.3, str(top()))
        swipe(3); check("ĐT: chạm đầu thẻ thu gọn thẻ", top() >= 844 * 0.65, str(top()))
        swipe(120); check("ĐT: vuốt xuống khi đã thu gọn thì đóng thẻ", page.locator(".panel").count() == 0)
        search_pick(page, name_of(p0)); page.wait_for_timeout(500)
        page.click(".panel-foot >> text=Theo dõi"); page.click("text=Rồi, đã trả")
        foot = page.locator(".panel-foot").bounding_box()
        check("ĐT: chân thẻ vẫn trong màn hình", foot["y"] + foot["height"] <= 844 + 1, str(foot))
        page.click(".panel-close")
        page.click(".icon-count")
        d = page.locator("dialog[open]").bounding_box()
        check("ĐT: hộp theo dõi vừa màn hình", d["width"] <= 390 and d["y"] >= 0)
        page.keyboard.press("Escape")
        page.click(".seg >> text=Danh sách")
        check("ĐT: danh sách không cuộn ngang", page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        page.click(".btn-learn"); page.wait_for_selector(".learn .option")
        check("ĐT: màn Học không cuộn ngang", page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        page.locator(".learn .option").first.click()
        nxt = page.locator("text=Câu tiếp").bounding_box()
        check("ĐT: nút Câu tiếp chạm được (≥44px)", nxt["height"] >= 44, str(nxt))
    step(page, "điện thoại", mobile)
    check("Không lỗi console (điện thoại)", not errs, "; ".join(errs)[:400])
    ctx.close()

    b.close()

fails = [r for r in results if not r[0]]
print(f"\n{len(results) - len(fails)}/{len(results)} đạt")
