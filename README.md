# Phố Mai

> **Soi trước khi trả trước.** Một con phố hoa mai 3D, mỗi doanh nghiệp là một tòa nhà có cây mai trước cửa. Nhìn tòa nhà và cây mai là biết nơi đó minh bạch tới đâu, có tín hiệu nguy hiểm nào không, trước khi bạn đóng tiền trước cho một phòng gym, trung tâm tiếng Anh hay spa. Bé Mai (linh vật của HeyMai) dẫn đường.

*Tài liệu tổng thể. Cập nhật 03/12/2026. Viết để chuyển sang Claude Code làm tiếp. Chi tiết từng giai đoạn nằm ở `GIAI-DOAN-1.md`, `GIAI-DOAN-2.md`, `GIAI-DOAN-3.md`.*

> Tên chính thức: **Phố Mai** (Hoàng chốt ngày 03/12/2026). Tên gói trong code: `pho-mai`.
>
> Tên "MaiHomes" đã được cân nhắc và **bỏ**: ở Hà Nội đã có Công ty CP Kinh doanh Bất động sản MayHomes (đọc giống hệt), và chữ "Homes" gắn chặt với bất động sản nên người dùng dễ tưởng là app mua bán nhà. Trước khi công bố rộng, vẫn nên tra cơ sở dữ liệu nhãn hiệu của Cục Sở hữu trí tuệ cho tên "Phố Mai".

---

## Tiến độ (cập nhật 18/12/2026)

Đang ở **giai đoạn 1**: pipeline dữ liệu xong phần chính (tuần 1–3 của `GIAI-DOAN-1.md` mục 14), web app 3D chạy trên GitHub Pages, máy chủ nhỏ chạy trên Cloudflare Workers. Chưa thử thông báo đẩy trên điện thoại thật.

### Đã làm

| Phần | Nội dung | Code |
| --- | --- | --- |
| Khảo sát nguồn | 7 nguồn công khai (S1–S7): định dạng, điều khoản, tần suất cập nhật, rủi ro. Ghi ở `docs/nguon-du-lieu.md` | |
| Mô hình dữ liệu | Pydantic, mọi giá trị hiển thị bọc trong `Sourced` (link nguồn, tên nguồn, ngày công bố, ngày kiểm tra). Thiếu nguồn thì không tạo được bản ghi | `pipeline/models.py` |
| Đọc danh sách nợ BHXH Hà Nội (S4) | Đọc bảng trong PDF bằng PyMuPDF, kiểm tra đủ dòng và khớp tổng. Chạy thử trên file tháng 10/2026: 19.218 đơn vị, tổng nợ 1.824.741.332.525 đ | `pipeline/sources/si_debt.py` |
| Cơ sở tại Hà Nội (S6, OpenStreetMap) | Truy vấn Overpass, lọc gym / trung tâm ngoại ngữ / spa (136 cơ sở), thử lại khi máy chủ lỗi, dùng lại phiên bản trước nếu vẫn lỗi | `pipeline/sources/osm.py` |
| Dữ liệu nhập tay có kiểm tra | CSV dạng dài, mỗi dòng một giá trị kèm nguồn và số trang PDF. Gom mọi lỗi kèm `file:dòng` rồi dừng, không xuất dữ liệu sai. Kiểm tra cân đối kế toán (tài sản = nợ + vốn, lệch ≤ 0,5%) và bắt lỗi chép nhầm dòng (nợ ngắn hạn > tổng nợ…) | `pipeline/manual.py` |
| Báo cáo tài chính 2025 | Phạm vi 50 công ty (không ngân hàng, bảo hiểm, chứng khoán), 12 chỉ tiêu gắn với mã dòng trên báo cáo theo Thông tư 200. Đã thu thập nguồn cho cả 50 công ty, đã nhập 42 công ty. Báo cáo in theo triệu hay nghìn đồng được quy về đồng | `pipeline/manual/financials.csv`, `docs/nguon-bctc-2025.csv` |
| Đối chiếu số liệu với báo cáo gốc | Tìm từng con số trên đúng trang PDF đã dẫn; bản scan thì đọc ảnh trang và ghi kết quả so tay (mất hiệu lực khi số đổi). 504 con số của 42 công ty: 190 đã khớp (40 tự động, 150 so tay); 314 con số của bản scan mới đọc ảnh một lần và qua kiểm tra cân đối (mã 270 = 100 + 200 = 300 + 400, 300 = 310 + 330), chưa so lần hai | `pipeline/verify_financials.py`, `docs/ket-qua-khop-du-lieu.md` |
| Ghép cơ sở với pháp nhân | Bỏ dấu, bỏ từ chung, chấm điểm theo thương hiệu đã biết, độ giống tên, cùng quận. Chỉ ghép tự động khi có thương hiệu kiểm chứng và không hoà điểm; còn lại là ứng viên để người dùng xác nhận. Ghép tay luôn thắng | `pipeline/match.py` |
| Đánh giá ghép | 50 cơ sở chọn rải đều theo loại (`pipeline/manual/match_labels.csv`), gán nhãn tay pháp nhân đúng hoặc "không xác định". Script đo tỷ lệ ghép tự động đúng/sai và tỷ lệ phải hỏi người dùng, chạy trong CI, báo lỗi khi có ghép tự động sai. Đang chờ gán nhãn | `pipeline/evaluate_matching.py` |
| Trạng thái mã số thuế (S2) | Đọc danh sách mã số thuế trạng thái 03, 06 của Thuế TP Hà Nội (thử trên file thật 73 trang, 1.513 dòng). Bỏ 4 cột thông tin cá nhân ngay khi đọc. Ghép chắc theo mã số thuế, không suy ra "đang hoạt động" khi không có tên | `pipeline/sources/tax_status_list.py` |
| Tín hiệu nợ BHXH | Gắn dòng nợ vào pháp nhân chỉ khi tên trùng khớp hoàn toàn (file thật có hơn 20 đơn vị tên chứa "Hòa Phát" không phải Tập đoàn Hòa Phát). Mỗi tín hiệu có số nợ, ngày công bố, ngày hết hiệu lực, link tới đúng trang PDF | `pipeline/signals.py` |
| Luật cảnh báo 🟢🟡🔴 và độ phủ dữ liệu | Mỗi pháp nhân và cơ sở có mức cảnh báo, danh sách lý do (mỗi lý do có ngày và link nguồn) và độ phủ 0–1 quyết định độ dày sương mù. Ngưỡng ở file cấu hình, sửa không cần đụng code | `pipeline/alerts.py`, `pipeline/rules.toml` |
| Xuất dữ liệu có phiên bản | `v<ngày>/` gồm JSON, manifest có sha256 và ghi công OSM; `latest.json` ghi sau cùng để web không đọc phải bản dở. So với phiên bản trước, ghi `changes-<ngày>.json` (tín hiệu mới, mức cảnh báo đổi) cho máy chủ gửi thông báo | `pipeline/export.py`, `pipeline/run.py` |
| Web app 3D | React Three Fiber, góc nhìn chéo cố định kiểu game xây phố (kéo để trượt, cuộn để phóng to). Mỗi nơi là một ngôi nhà: mọi nhà, cây, đèn dùng mô hình CC0 của Kenney. Nhà công ty niêm yết là nhà cao tầng đọc từ báo cáo tài chính (chiều cao theo tài sản, móng theo nợ, đèn mái theo lợi nhuận, cửa sổ theo dòng tiền); gym, trung tâm, spa tô mái theo loại, nhà chưa đủ dữ liệu phủ sương. Cây mai trước cửa nở vàng, còn nụ hay héo theo mức cảnh báo. Thẻ nơi có lý do kèm nguồn, giấy tờ, việc nên làm. Có tìm kiếm, bộ lọc, bản danh sách 2D, bé Mai, giao diện điện thoại | `web/` |
| Kiểm thử | 70 test pytest và bài tự kiểm tra web, chỉ dùng dữ liệu giả hoặc công khai; CI chạy trên GitHub Actions | `pipeline/tests/`, `.github/workflows/ci.yml` |
| Quyết định thiết kế | 17 quyết định có lý do và đánh đổi | `docs/decisions/` |

### Nguyên tắc đã áp dụng trong code

- Không nguồn thì không hiển thị; dữ liệu nhập tay sai thì dừng cả lần chạy.
- Repo công khai: file PDF gốc (có tên chủ hộ kinh doanh) chỉ lưu ở máy, không đẩy lên. Cột thông tin cá nhân bị bỏ ngay khi đọc.
- Ghép sai pháp nhân là lỗi nặng nhất (gán cảnh báo cho nhầm doanh nghiệp), nên thuật toán thà hỏi lại còn hơn tự ghép.

### Việc tiếp theo

1. Báo cáo tài chính: tìm lại đúng file của REE và TLG (file đã lưu là báo cáo của PV Power và Tổng Công ty Thăng Long), rồi so lần hai 314 con số của bản scan để đạt tiêu chí "khớp 100%".
2. Đọc danh sách nợ thuế (S3, file scan cần OCR); nơi lưu file gốc riêng tư cho workflow chạy hằng đêm.
3. Thử thông báo đẩy trên Chrome Android và Chrome máy tính với máy chủ đã chạy trên Cloudflare.

### Chạy thử

Bản trên mạng: https://shinohara-tran.github.io/MaiTown/ (web ở `main`, dữ liệu ở nhánh `data`, workflow `.github/workflows/pages.yml`).

```bash
python -m venv .venv && .venv/Scripts/pip install -e ".[dev]"   # Linux/macOS: .venv/bin/pip
.venv/Scripts/python -m pytest -q
.venv/Scripts/python -X utf8 -m pipeline.run                     # xuất vào data/published/
cd web && npm install && npm run dev                              # chép bản mới nhất sang web/public/data rồi mở http://localhost:5173
```

---

## 1. Câu chuyện gốc và vì sao làm

### 1.1 Câu chuyện của chủ dự án

Hoàng từng đăng ký tập ở một phòng gym. Anh chưa thật sự ưng chỗ đó, nhưng thiếu kiến thức nên bị tư vấn viên chèo kéo mua thêm dịch vụ. Anh không biết nơi đó có uy tín hay từng "dính phốt" gì không. Sau một thời gian, phòng gym tự ý đóng cửa và anh mất số tiền đã trả trước.

Điểm mấu chốt rút ra từ câu chuyện:

- Người gây thiệt hại **không phải một cá nhân, mà là một cơ sở kinh doanh**.
- Thiệt hại đến từ **tiền trả trước** cho dịch vụ dùng dần trong tương lai.
- Người dùng **không có công cụ nào** để kiểm tra nơi đó ngay lúc bị tư vấn, và **không được báo** khi nơi đó bắt đầu có dấu hiệu xấu sau khi đã trả tiền.

### 1.2 Bối cảnh 2026: không phải chuyện cá biệt

Từ tháng 7/2026, nhiều chuỗi gym lớn ở Việt Nam đóng cửa hàng loạt. Một vài mốc báo chí đã đưa tin (dùng làm bối cảnh, cần đọc lại bài gốc trước khi trích trong báo cáo):

- California Fitness & Yoga từng có 35 phòng tập, nay chỉ còn 3 cơ sở. Nhiều hội viên đứng trước nguy cơ mất các gói trả trước trị giá hàng chục tới hàng trăm triệu đồng. ([24hmoney](https://24hmoney.vn/news/california-dong-cua-tien-hoi-vien-di-dau-c2a2850157.html), [Vietcetera](https://vietcetera.com/vn/cac-phong-gym-lon-dong-loat-dong-cua-dan-tinh-khong-con-man-ma-voi-viec-tap-luyen-nua))
- Tính tới cuối 9/2026, trụ sở CFY tại TP.HCM còn nợ hơn 9 tỷ đồng tiền bảo hiểm của 416 người lao động. (Vietcetera, link trên)
- Công ty Getfit nằm trong danh sách nợ thuế của ngành thuế với 2,4 tỷ đồng, rồi rời thị trường vào tháng 2/2026. ([VnExpress](https://vnexpress.net/cac-phong-gym-no-thue-tien-ty-5125209.html))
- Elite Fitness rút khỏi miền Nam vào tháng 5/2026. ([Vietcetera EN](https://vietcetera.com/en/major-gym-chains-closing-across-vietnam-why-and-what-you-should-do-next))

**Bài học cho sản phẩm:** trước khi một nơi sập, thường đã có **tín hiệu công khai** như nợ thuế, nợ bảo hiểm xã hội, đóng bớt chi nhánh, tin xấu trên báo. Người dùng bình thường không biết tìm những tín hiệu đó ở đâu. Sản phẩm này gom chúng lại, hiển thị trực quan và báo cho người dùng.

### 1.3 Đề tài thực tập

Dự án gắn với đề tài số **(10) "Xây dựng và triển khai các hệ thống thông tin tài chính"** trong danh sách của trường. Ba giai đoạn phủ cả ba nhánh của đề tài:

| Giai đoạn | Nhánh của đề tài số 10 |
| --- | --- |
| 1. Hồ sơ uy tín tài chính doanh nghiệp | Thiết kế và xây dựng hệ thống quản trị / thông tin tài chính trên nền tảng công nghệ |
| 2. Nhà cá nhân riêng tư | Phát triển ứng dụng tài chính hỗ trợ quản lý cá nhân |
| 3. Tín hiệu giữa các nhà, cộng đồng | Ứng dụng Blockchain trong quản lý giao dịch tài chính và hợp đồng thông minh |

Dự án cũng là một sản phẩm trong portfolio xin việc fintech, đặt cạnh HeyMai (ứng dụng quản lý chi tiêu cá nhân).

---

## 2. Người dùng mang về điều gì

Hoàng muốn người dùng, sau khi dùng, mang về bốn điều:

1. **Hạn chế rủi ro tài chính** nhiều nhất có thể, trước hết là rủi ro mất tiền trả trước.
2. **Xây dựng niềm tin tài chính**: biết nơi nào đáng tin, và tự tin hơn khi giao dịch.
3. **Thấy thoả mãn và muốn quay lại** dùng tiếp.
4. **Chủ dự án có nguồn thu** từ dịch vụ (giai đoạn sau, xem mục 4.6).

### 2.1 Người dùng chính

- Sinh viên và người mới đi làm, hay mua gói trả trước (gym, khoá học tiếng Anh, spa, thẩm mỹ, khoá kỹ năng).
- Không có kiến thức tài chính, không đọc được báo cáo tài chính, dễ bị tư vấn chèo kéo.
- Dùng điện thoại là chính.

### 2.2 Khoảnh khắc sản phẩm xuất hiện

Trước khi tới một nơi, hoặc khi đang đứng ở đó: người dùng mở app, báo "mình sắp tới / đang ở chỗ X". App tìm X, cho biết X đã có "nhà" trong thành phố chưa, uy tín công khai ra sao, rồi đưa ra **cảnh báo kèm lời khuyên** cụ thể.

Sau khi đã trả tiền: người dùng ghim nơi đó vào danh sách **theo dõi**. App canh giúp và báo ngay khi nơi đó xuất hiện tín hiệu xấu, để người dùng kịp đòi quyền lợi.

---

## 3. Thương hiệu và ẩn dụ "phố hoa mai"

### 3.1 Gia đình Mai

- Phố Mai là sản phẩm thứ hai trong "gia đình Mai", cùng với **HeyMai** (quản lý chi tiêu cá nhân). Cùng chủ dự án, dùng chung linh vật.
- **Bé Mai** (cô gái chibi của HeyMai) là người dẫn đường: chào khi mở app, giải thích từng phần tòa nhà bằng lời thường, đọc cảnh báo, nhắc khi nơi đang theo dõi có tin mới, dẫn mini game Học. Dùng lại bộ biểu cảm và quy tắc chuyển động của HeyMai (không lắc, không đỏ khi báo tin xấu; cúi đầu nhẹ, giọng bình tĩnh).
- Bảng màu kế thừa HeyMai: Tím Mai `#6D4BE5`, Vàng hoa mai `#FFD13F`, Hồng Mai `#FF9DBC`, Mực `#251C3B`, Kem `#FFF7E7`. Phố Mai có thể thêm màu riêng cho cảnh vật (đường, cỏ, sương), chốt bằng bản phác thảo.
- Logo Phố Mai: chưa có, Hoàng thiết kế (có thể biến thể từ bông mai 5 cánh của HeyMai).

### 3.2 Phố hoa mai và ngôi nhà

- Cả sản phẩm là **một con phố / công viên hoa mai 3D** (bản đồ cách điệu, không phải bản đồ thật), mang không khí Tết Việt Nam.
- Mỗi doanh nghiệp là **một tòa nhà**. Hình dáng tòa nhà thể hiện tình hình tài chính và độ minh bạch.
- **Trước cửa mỗi tòa nhà có một cây mai**, dùng đúng "ngôn ngữ bông mai" người dùng HeyMai đã quen, để báo mức cảnh báo:

| Cây mai | Mức | Ý nghĩa |
| --- | --- | --- |
| 🌼 Mai nở | 🟢 | Chưa thấy tín hiệu xấu trong các nguồn công khai |
| 🌱 Mai còn nụ, có sương | 🟡 | Cẩn thận, hoặc chưa đủ dữ liệu |
| 🍂 Mai rụng cánh | 🔴 | Có tín hiệu xấu có nguồn |

  Cây mai luôn đi kèm chữ và biểu tượng mức cảnh báo, không chỉ dựa vào hình ảnh.
- **Bình luận / review của người dùng không bao giờ gắn vào cây mai hay tòa nhà.** Ở giai đoạn 3, review nằm trong **hộp thư trước cửa** 📮, tách hẳn khỏi cảnh báo (xem `GIAI-DOAN-3.md`).
- Có hai kiểu nhà:

| Kiểu nhà | Dành cho | Dữ liệu | Vai trò |
| --- | --- | --- | --- |
| 🏢 **Nhà đầy đủ** | Công ty niêm yết | Báo cáo tài chính công bố bắt buộc: tài sản, nợ, vốn, doanh thu, lợi nhuận, dòng tiền | **Dạy** người dùng đọc sức khoẻ tài chính một cách trực quan |
| 🏚️ **Nhà sương mù** | Gym, trung tâm, spa, cơ sở nhỏ | Không công bố tài chính. Chỉ có: tình trạng đăng ký, tuổi đời, nợ thuế, nợ bảo hiểm, tin tức | **Bảo vệ** người dùng trước khi trả trước |

- **Phần nào không có dữ liệu thì tòa nhà phủ sương mù.** Sương mù tự nó là một thông điệp: nơi càng mờ thì càng ít minh bạch, càng nên cẩn thận. Sản phẩm **không bao giờ đoán** để lấp chỗ trống.
- Giai đoạn 2 thêm **ngôi nhà của chính người dùng** (riêng tư, chỉ chủ nhà thấy).
- Giai đoạn 3 cho các nhà **gửi tín hiệu cho nhau**.

---

## 4. Nguyên tắc bất biến

Mọi giai đoạn phải tuân thủ. Một tính năng vi phạm nguyên tắc nào dưới đây thì không làm, dù chạy được.

### 4.1 Dữ liệu

1. Chỉ dùng **dữ liệu công khai** hoặc **dữ liệu người dùng tự nguyện đưa vào cho chính họ**.
2. **Mỗi con số, mỗi tín hiệu đều có nguồn (đường link) và ngày cập nhật.** Người dùng bấm vào là thấy.
3. **Không có dữ liệu thì phủ sương mù, không đoán, không suy diễn**.
4. Không cào tự động những trang có captcha hoặc điều khoản cấm thu thập tự động. Nguồn nào chưa rõ điều khoản thì nhập tay có ghi nguồn, cho tới khi xác nhận được phép.
5. Không lưu dữ liệu bản đồ hay đánh giá của Google Maps (điều khoản Google cấm lưu lâu dài). Dùng OpenStreetMap (giấy phép ODbL, phải ghi công) cho vị trí cơ sở.

### 4.2 Pháp lý và đạo đức

1. **Không dùng từ "điểm tín dụng" và không chấm điểm tín dụng cá nhân.** Hoạt động thông tin tín dụng ở Việt Nam do CIC và các công ty được cấp phép thực hiện (Nghị định 58/2021/NĐ-CP).
2. **Không đánh giá một cá nhân khi họ không tham gia và không đồng ý.**
3. Cảnh báo về doanh nghiệp phải **dựa trên sự kiện có nguồn**, viết bằng ngôn ngữ trung tính ("đang có tên trong danh sách nợ thuế công bố ngày…"), **không kết luận** kiểu "lừa đảo".
4. Doanh nghiệp có **quyền phản hồi** (giai đoạn 1: qua kênh "báo dữ liệu sai"; giai đoạn 3: nhận nhà và trả lời).
5. Dữ liệu tài chính cá nhân **chỉ nằm trên máy người dùng** (local-first, như HeyMai).
6. Không giữ tiền của người dùng, không cho vay, không hứa lãi suất. Đó là hoạt động cần giấy phép.
7. Blockchain chỉ chạy trên **testnet**, token không có giá trị thật. Ở Việt Nam tiền mã hoá không phải phương tiện thanh toán hợp pháp.

### 4.3 Tâm lý người dùng

1. **Dopamine chỉ thưởng cho hành vi an toàn** (kiểm tra trước khi trả, theo dõi khoản đã trả, học được một khái niệm). Không bao giờ thưởng cho việc chi tiêu, đặt cược hay giao dịch nhiều hơn.
2. Lý do quay lại là **sự yên tâm** (được canh giúp), không phải bị dụ bấm.
3. Mức 🟢 **không có nghĩa là an toàn tuyệt đối**. Luôn ghi rõ điều đó.

### 4.4 Kinh doanh

1. **Không bao giờ nhận tiền từ chính các cơ sở để thay đổi màu cảnh báo, thứ hạng hay độ sương mù.** Làm vậy là mất niềm tin ngay lập tức.
2. Nguồn thu (giai đoạn sau) chỉ theo hướng: gói nâng cao cho người dùng, hoặc hoa hồng giới thiệu có công khai và tách bạch khỏi phần cảnh báo. Chi tiết ở `GIAI-DOAN-3.md`.

### 4.5 Luật cần đối chiếu

Danh sách dưới đây là để **đọc và đối chiếu lại**. Người viết tài liệu không phải luật sư. Trước khi nộp báo cáo, Hoàng nên hỏi giảng viên hướng dẫn hoặc người có chuyên môn.

| Văn bản | Liên quan tới |
| --- | --- |
| Luật Bảo vệ dữ liệu cá nhân (hiệu lực 01/01/2026) và Nghị định 13/2023/NĐ-CP | Mọi dữ liệu về người dùng, nhất là dữ liệu tài chính (nhạy cảm) |
| Nghị định 58/2021/NĐ-CP về hoạt động thông tin tín dụng | Lý do không làm "điểm tín dụng" |
| Quy định về dịch vụ Internet và mạng xã hội (Nghị định 147/2024/NĐ-CP, cần đối chiếu) | Giai đoạn 3: bình luận, tài khoản, cộng đồng |
| Bộ luật Dân sự, quy định về danh dự, uy tín của pháp nhân | Nội dung cảnh báo, bình luận của người dùng |
| Luật Bảo vệ quyền lợi người tiêu dùng 2023 | Phần lời khuyên, quyền đòi lại tiền trả trước |
| Quy định về tài sản mã hoá | Giai đoạn 3: chỉ testnet |
| Điều khoản sử dụng của từng nguồn dữ liệu | Mọi nguồn trong pipeline |

### 4.6 Ranh giới "chưa làm" cố định

- Không tra cứu trực tiếp, theo thời gian thực, các cổng chính thức có captcha.
- Không có bình luận tự do ở giai đoạn 1 và 2.
- Không có app di động native ở giai đoạn 1 (web chạy tốt trên điện thoại, cài được ra màn hình chính).

---

## 5. Ba giai đoạn

### Giai đoạn 1: Hồ sơ uy tín tài chính doanh nghiệp (lõi) → `GIAI-DOAN-1.md`

- Thành phố 3D gồm khoảng **50 công ty niêm yết** (nhà đầy đủ) và các **gym, trung tâm, spa tại Hà Nội** (nhà sương mù).
- **Soi trước khi trả trước:** tìm nơi, ghép với đúng pháp nhân, xem tòa nhà, nhận cảnh báo 🟢🟡🔴 kèm lý do, nguồn và lời khuyên.
- **Theo dõi nơi đã trả trước:** ghim nơi đã đóng tiền, nhận thông báo đẩy khi có tín hiệu mới.
- **Học:** mini game "đoán sức khoẻ tòa nhà" với công ty niêm yết.
- **Đóng góp có kiểm chứng:** "Đề nghị thêm nơi này" và "Báo dữ liệu sai", kèm link nguồn, Hoàng duyệt rồi mới lên tòa nhà.

### Giai đoạn 2: Nhà cá nhân riêng tư → `GIAI-DOAN-2.md`

- Ngôi nhà của chính người dùng, dựng từ dữ liệu của họ, **chỉ nằm trên máy họ**.
- Nối với bộ máy của HeyMai (đọc sao kê, phân loại, khoản định kỳ).
- Điểm nối với giai đoạn 1: **"tài sản treo"**, tức các khoản đã trả trước còn chưa dùng hết. Nếu nơi nhận tiền có tín hiệu xấu, ngôi nhà cá nhân cho thấy người dùng có thể mất bao nhiêu.

### Giai đoạn 3: Tín hiệu giữa các nhà, cộng đồng, blockchain → `GIAI-DOAN-3.md`

- Tài khoản, bình luận có kiểm duyệt, doanh nghiệp nhận nhà và phản hồi.
- Uy tín do chính người dùng sở hữu: xác nhận giao dịch hai chiều, ghi dấu (chỉ mã băm) lên blockchain testnet, tự chọn chia sẻ qua link hoặc QR.
- Mô hình doanh thu.

### Điều kiện chuyển giai đoạn

| Chuyển sang | Khi nào |
| --- | --- |
| Giai đoạn 2 | Giai đoạn 1 đạt đủ "Định nghĩa hoàn thành" trong `GIAI-DOAN-1.md`, có link demo công khai |
| Giai đoạn 3 | Giai đoạn 2 xong, **và** đã đối chiếu xong các quy định về mạng xã hội, dữ liệu cá nhân cho phần cộng đồng |

---

## 6. Kiến trúc tổng thể (hướng C: "lai")

Đã chọn **hướng C**: bộ dữ liệu dựng sẵn, được kiểm tra trước, cộng một máy chủ siêu nhỏ chỉ để báo tin và nhận phiếu đóng góp.

Hai hướng đã cân nhắc và **không chọn**:

- **A. Web tĩnh thuần:** rẻ nhất, nhưng không đẩy được thông báo, mà thông báo theo dõi là lý do chính để người dùng quay lại.
- **B. Máy chủ + database tra cứu trực tiếp:** tra được mọi nơi, nhưng phải tra cổng chính thức có captcha (rủi ro điều khoản), dữ liệu chưa kịp kiểm tra nên dễ sai, phải giữ tài khoản người dùng. Trái với tiêu chí "đúng thông tin là quan trọng nhất".

```
                 ┌───────────────────────────────────────────┐
                 │  PIPELINE DỮ LIỆU (GitHub Actions, mỗi đêm)│
 Nguồn công khai │  thu thập → chuẩn hoá → kiểm tra → ghép   │
 (xem mục 7) ───▶│  pháp nhân → tính tín hiệu → xuất JSON    │
 + nhập tay      │  có phiên bản → so với lần trước          │
 có ghi nguồn    └──────────────┬──────────────┬─────────────┘
                                │ JSON tĩnh    │ danh sách thay đổi
                                ▼              ▼
              ┌───────────────────────┐  ┌──────────────────────────┐
              │  WEB APP (GitHub Pages)│  │ MÁY CHỦ NHỎ               │
              │  React + Three Fiber   │  │ - đăng ký theo dõi        │
              │  - thành phố 3D        │◀─┤   (chỉ id nơi + địa chỉ   │
              │  - tìm, soi, cảnh báo  │  │    nhận thông báo đẩy)    │
              │  - theo dõi (local)    │─▶│ - nhận phiếu đóng góp     │
              │  - học, đóng góp       │  │ - gửi Web Push khi có     │
              └───────────────────────┘  │   thay đổi                │
                                          │ - trang duyệt cho Hoàng   │
                                          └──────────────────────────┘
```

**Máy chủ nhỏ không có tài khoản người dùng, không lưu tiền, không lưu tên.** Chỉ giữ: id các nơi đang theo dõi, địa chỉ nhận thông báo đẩy của trình duyệt, phiếu đóng góp (link + mô tả). Tinh thần giống quyết định của HeyMai: "máy chủ chỉ lưu giờ nhắc, không lưu tiền".

### 6.1 Công nghệ đề xuất

Đây là đề xuất của người viết tài liệu, Hoàng có thể đổi:

| Phần | Công nghệ | Lý do |
| --- | --- | --- |
| Web app | React 18 + Vite + TypeScript | Hoàng đã quen từ HeyMai |
| 3D | React Three Fiber + @react-three/drei | Viết 3D theo kiểu component React |
| Mô hình 3D | Dựng bằng code (khối hình học) là chính, Blender hoặc Spline cho chi tiết trang trí | Hình dạng phải sinh từ số liệu, không vẽ tay từng nhà |
| Pipeline dữ liệu | Python 3.11+, pandas, pydantic (kiểm tra schema), pytest | Giống HeyMai |
| Chạy pipeline định kỳ | GitHub Actions (cron mỗi đêm) | Miễn phí, không cần máy chủ |
| Lưu trữ dữ liệu xuất | File JSON có phiên bản trong repo hoặc nhánh `data` | Không cần database cho phần đọc |
| Máy chủ nhỏ | FastAPI + SQLite, chạy trên dịch vụ miễn phí hoặc rẻ (chọn khi làm) | Ít phụ thuộc, Hoàng đã quen FastAPI |
| Thông báo đẩy | Web Push (khoá VAPID) + service worker | Không cần app native |
| Bản đồ nền | Dữ liệu OpenStreetMap (ghi công ODbL) | Được phép lưu và dùng lại |
| Kiểm thử giao diện | Playwright | Giống HeyMai |

---

## 7. Nguồn dữ liệu tổng quan

Chi tiết cách lấy, tần suất và tình trạng điều khoản ở `GIAI-DOAN-1.md` mục 5.

| Loại dữ liệu | Nguồn | Cách lấy ban đầu |
| --- | --- | --- |
| Thông tin đăng ký doanh nghiệp (tên, mã số, ngày thành lập, địa chỉ, ngành nghề) | Cổng thông tin quốc gia về đăng ký doanh nghiệp `dangkykinhdoanh.gov.vn` | Tra tay, ghi nguồn (có captcha, không cào tự động) |
| Tình trạng mã số thuế (đang hoạt động, tạm ngừng, không hoạt động tại địa chỉ…) | Trang tra cứu người nộp thuế `tracuunnt.gdt.gov.vn` | Tra tay, ghi nguồn |
| Danh sách nợ thuế công khai | Website cơ quan thuế các tỉnh, thành | Cần khảo sát định dạng (PDF/HTML), kiểm tra điều khoản |
| Danh sách nợ bảo hiểm xã hội công khai | Website bảo hiểm xã hội tỉnh, thành | Cần khảo sát định dạng, kiểm tra điều khoản |
| Báo cáo tài chính công ty niêm yết | Công bố thông tin trên HOSE, HNX và website doanh nghiệp | Tải file công bố, trích số liệu; kiểm tra điều khoản nếu dùng thư viện bên thứ ba |
| Vị trí cơ sở (gym, trung tâm, spa) | OpenStreetMap (Overpass API) | Tự động, ghi công |
| Tin tức (đóng cửa, nợ lương, tranh chấp) | Báo chính thống | Lưu link + tóm tắt một dòng tự viết, không chép nội dung bài |
| Đóng góp của người dùng | Phiếu đóng góp kèm link nguồn | Hoàng duyệt tay |

---

## 8. Tiêu chí thành công (do Hoàng đặt) và cách đo

| Tiêu chí | Cách đo |
| --- | --- |
| **Lên được mô hình 3D** | Thành phố và tòa nhà chạy mượt trên điện thoại tầm trung (mục tiêu ~30 khung hình/giây), máy tính (~60). Có bản 2D dự phòng cho máy yếu hoặc người bật "giảm chuyển động" |
| **Trực quan, dễ nhìn, dễ dùng** | 5 người không học tài chính dùng thử, tự trả lời được "nơi này có đáng tin để trả trước không, vì sao?" mà không cần ai giải thích |
| **Đúng thông tin, phải chuẩn** (quan trọng nhất) | So 30 công ty với nguồn chính thức: khớp 100% các trường hiển thị. Mỗi con số có nguồn và ngày. Ghép biển hiệu với pháp nhân: đo độ chính xác trên 50 nơi gán nhãn tay. Không chắc thì hỏi người dùng xác nhận, không tự gán |
| **Giữ chân được người dùng** | Tỷ lệ người dùng ghim ít nhất một nơi để theo dõi; tỷ lệ bật thông báo; số lần quay lại sau thông báo. Đo bằng số đếm ẩn danh, không tên, không tiền |

---

## 9. Cách làm việc (giữ nguyên khi chuyển sang Claude Code)

- **Chủ dự án:** Trần Minh Hoàng, sinh viên Fintech PTIT.
- **Cách làm:** Hoàng "vibe code": AI viết code, **tự chạy và kiểm tra từ đầu tới cuối**. Hoàng duyệt thiết kế và quyết định sản phẩm.
- **AI cần:** tự phát hiện và báo vấn đề, hướng dẫn cụ thể từng bước, ghi rõ mọi quyết định thiết kế vào `docs/decisions/`.
- **Test chỉ dùng dữ liệu giả hoặc dữ liệu công khai.** Không đưa dữ liệu cá nhân thật vào repo.
- **Mọi con số trong test fixture công khai phải có nguồn**, ghi trong file fixture.
- Ngôn ngữ giao diện: **tiếng Việt**, viết cho người không học tài chính. Mọi thuật ngữ có câu giải thích bằng lời thường.

### 9.1 Cấu trúc thư mục đề xuất

Gốc repo là `F:\MaiTown` (xem `docs/decisions/01`). Asset bé Mai và hoa mai lấy từ HeyMai theo `docs/decisions/06`.

```
pho-mai/
  README.md               tài liệu này
  GIAI-DOAN-1.md
  GIAI-DOAN-2.md
  GIAI-DOAN-3.md
  docs/
    decisions/            mỗi quyết định thiết kế một file, đánh số 01, 02…
    nguon-du-lieu.md      danh sách nguồn, điều khoản, ngày kiểm tra
  pipeline/               Python: thu thập, chuẩn hoá, kiểm tra, ghép, tín hiệu, xuất
    sources/              mỗi nguồn một module
    manual/               dữ liệu nhập tay (CSV) có cột nguồn + ngày
    tests/
  data/
    published/            JSON đã xuất, có phiên bản (web đọc từ đây)
    fixtures/             dữ liệu cho test
  web/                    React + Vite + Three Fiber
  server/                 FastAPI nhỏ: theo dõi, Web Push, đóng góp, trang duyệt
  .github/workflows/      chạy pipeline mỗi đêm, CI, đưa web lên Pages
```

---

## 10. Thuật ngữ

| Từ | Nghĩa trong dự án |
| --- | --- |
| **Pháp nhân** | Doanh nghiệp hoặc hộ kinh doanh có đăng ký, có mã số thuế. Một pháp nhân có thể có nhiều cơ sở |
| **Cơ sở / biển hiệu** | Địa điểm người dùng thấy ngoài đời ("XYZ Gym Cầu Giấy"). Tên biển hiệu thường khác tên pháp nhân |
| **Ghép pháp nhân** | Tìm xem cơ sở thuộc pháp nhân nào. Bài toán kỹ thuật chính của giai đoạn 1 |
| **Tín hiệu** | Một sự kiện công khai có nguồn: có tên trong danh sách nợ thuế, nợ bảo hiểm, đổi tình trạng mã số thuế, tin đóng cửa chi nhánh… |
| **Cảnh báo** | Mức 🟢 🟡 🔴 tính từ tín hiệu theo luật cố định, có giải thích |
| **Độ phủ dữ liệu** | Tỷ lệ thông tin có được trên tổng thông tin cần. Quyết định độ dày sương mù |
| **Theo dõi** | Người dùng ghim một nơi đã trả trước để được báo khi có tín hiệu mới |
| **Tài sản treo** (giai đoạn 2) | Phần tiền đã trả trước mà chưa dùng hết dịch vụ |

---

## 11. Câu hỏi còn mở

1. Logo Phố Mai và màu riêng cho cảnh vật phố.
2. Hạn nộp đề tài thực tập và ngày bắt đầu thực tập (để chốt lịch tuần trong `GIAI-DOAN-1.md`).
3. Giảng viên hướng dẫn có yêu cầu riêng về định dạng báo cáo, hay về phần blockchain không.
4. Danh sách nợ thuế, nợ bảo hiểm công khai của Hà Nội đang đăng ở đâu, định dạng gì, điều khoản ra sao (việc cần khảo sát đầu tiên).
5. Có quan hệ gì giữa repo này và repo HeyMai (dùng chung gói `vnfin` qua cài đặt, hay chép mã) — quyết định ở giai đoạn 2.
