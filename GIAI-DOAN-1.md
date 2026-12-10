# Giai đoạn 1: Hồ sơ uy tín tài chính doanh nghiệp

*Thuộc dự án Phố Mai. Đọc `README.md` trước để nắm câu chuyện, nguyên tắc bất biến và kiến trúc tổng. Cập nhật 03/12/2026.*

> Đây là **lõi** của dự án và là phần dùng cho đề tài thực tập số 10, nhánh "hệ thống thông tin tài chính". Mọi thứ trong file này phải làm xong và đạt "Định nghĩa hoàn thành" (mục 15) trước khi sang giai đoạn 2.

---

## 1. Mục tiêu

Một người không học tài chính, trước khi đóng tiền trước cho một phòng gym, trung tâm hay spa, có thể **trong vòng 1 phút**:

1. Tìm ra nơi đó trong thành phố 3D.
2. Biết nơi đó thuộc pháp nhân nào (hoặc biết là **chưa xác định được**).
3. Thấy tòa nhà của nơi đó: minh bạch tới đâu, có tín hiệu xấu nào.
4. Nhận cảnh báo 🟢 🟡 🔴, kèm **lý do có nguồn** và **lời khuyên cụ thể**.

Và sau khi đã trả tiền, họ có thể **ghim** nơi đó để được báo khi xuất hiện tín hiệu xấu.

Ngoài ra, người dùng có thể **học** cách đọc sức khoẻ tài chính qua các tòa nhà của công ty niêm yết.

## 2. Ngoài phạm vi giai đoạn 1 (không làm)

- Nhà cá nhân, dữ liệu tài chính của người dùng (giai đoạn 2).
- Tài khoản người dùng, bình luận tự do, mạng xã hội (giai đoạn 3).
- Blockchain, hợp đồng thông minh (giai đoạn 3).
- Tra cứu trực tiếp, theo thời gian thực các cổng chính thức có captcha.
- Thành phố khác ngoài Hà Nội (cho nhà sương mù).
- Ứng dụng di động native.
- Mô hình học máy dự đoán "sắp phá sản". Cảnh báo chỉ dùng **luật cố định, giải thích được**.
- Thu tiền dưới mọi hình thức.

## 3. Phạm vi dữ liệu bản đầu

| Nhóm | Số lượng mục tiêu | Kiểu nhà |
| --- | --- | --- |
| Công ty niêm yết | Khoảng 50 (chọn những tên người trẻ biết: ngân hàng, bán lẻ, công nghệ, sữa, hàng tiêu dùng…; danh sách chốt trong `docs/decisions/`) | 🏢 Nhà đầy đủ |
| Gym, trung tâm ngoại ngữ, spa / thẩm mỹ tại Hà Nội | Bắt đầu 100–300 cơ sở lấy từ OpenStreetMap, ghép pháp nhân dần | 🏚️ Nhà sương mù |
| Các chuỗi gym đã có tin đóng cửa năm 2026 | Toàn bộ những chuỗi tìm được tin | 🏚️ Dùng làm **ca kiểm tra**: hệ thống phải bật 🔴 cho những nơi này |

> **Ca kiểm tra ngược quan trọng:** với các chuỗi đã đóng cửa năm 2026, dựng lại trạng thái dữ liệu **trước ngày đóng cửa** (theo ngày công bố của từng tín hiệu) và kiểm tra hệ thống có bật 🟡 hoặc 🔴 sớm hay không. Đây là bằng chứng mạnh nhất cho báo cáo và phỏng vấn.

---

## 4. Các luồng người dùng

### 4.1 Luồng A: Soi trước khi trả trước

```
Mở app
  └─▶ Ô tìm "Bạn sắp tới đâu?"  (gõ tên, hoặc "Gần tôi" dùng vị trí trên máy)
        └─▶ Danh sách cơ sở khớp (tên biển hiệu + địa chỉ + khoảng cách)
              └─▶ Chọn một cơ sở
                    ├─▶ Đã ghép pháp nhân chắc chắn  → vào thẳng tòa nhà
                    ├─▶ Có ứng viên nhưng chưa chắc   → "Nơi này có phải thuộc Công ty ABC
                    │                                    (MST ..., địa chỉ ...)?"  [Đúng] [Không] [Không biết]
                    └─▶ Chưa có ứng viên                → nhà sương mù dày + 🟡 "Chưa xác định
                                                           được pháp nhân" + nút "Đề nghị thêm"
              └─▶ Tòa nhà 3D + thẻ cảnh báo
                    ├─ Mức 🟢/🟡/🔴 và một câu tóm tắt
                    ├─ Danh sách lý do, mỗi lý do có [Nguồn] và ngày
                    ├─ "Nên làm gì bây giờ" (lời khuyên)
                    ├─ "Câu nên hỏi tư vấn viên"
                    └─ [Theo dõi nơi này]  [Báo dữ liệu sai]
```

- **Vị trí "Gần tôi"** chỉ dùng trên máy để lọc danh sách. **Không gửi vị trí lên máy chủ.**
- Câu trả lời "Đúng / Không" khi ghép pháp nhân được lưu **trên máy** người dùng và có thể gửi đi như một phiếu đóng góp ẩn danh (người dùng chọn), để Hoàng duyệt.

### 4.2 Luồng B: Theo dõi nơi đã trả trước

```
Trên tòa nhà: [Theo dõi nơi này]
  └─▶ Hỏi: "Bạn đã trả trước cho nơi này chưa?"  [Rồi] [Chưa, chỉ muốn theo dõi]
  └─▶ Xin quyền thông báo của trình duyệt (giải thích trước vì sao)
        ├─▶ Đồng ý   → gửi lên máy chủ: { địa chỉ nhận thông báo, id nơi theo dõi }
        └─▶ Từ chối  → vẫn theo dõi trên máy; cảnh báo hiện khi mở app
Trang "Đang theo dõi": danh sách nơi, mức hiện tại, thay đổi gần nhất
Khi pipeline phát hiện tín hiệu mới cho nơi đó:
  └─▶ Máy chủ gửi thông báo: "XYZ Gym vừa có tên trong danh sách nợ BHXH công bố 02/12.
                              Xem chi tiết và việc nên làm."
        └─▶ Mở app tới thẻ "Việc nên làm khi nơi bạn đã trả trước có dấu hiệu xấu"
```

- Danh sách theo dõi **luôn có bản trên máy** (localStorage). Máy chủ chỉ giữ bản tối thiểu để gửi thông báo.
- Có nút **"Ngừng theo dõi tất cả và xoá khỏi máy chủ"**.

### 4.3 Luồng C: Học qua tòa nhà công ty niêm yết

- Màn "Học" có mini game **"Đoán sức khoẻ tòa nhà"**: hiện một tòa nhà niêm yết đã ẩn tên và nhãn số, hỏi một câu (ví dụ "Móng nhà này dày hay mỏng so với thân?", "Đèn mái đang sáng hay tắt?"). Trả lời xong hiện giải thích bằng lời thường và con số thật có nguồn.
- Mỗi câu dạy **một khái niệm**: tổng tài sản, nợ phải trả, vốn chủ sở hữu, lợi nhuận sau thuế, dòng tiền kinh doanh, tỷ lệ nợ trên tài sản.
- Phần thưởng: đánh dấu "đã hiểu" từng khái niệm, mở khoá trang trí cho thành phố. **Không có điểm xếp hạng với người khác, không có tiền, không có đặt cược.**
- Tiến độ lưu trên máy.

### 4.4 Luồng D: Đóng góp có kiểm chứng

```
[Đề nghị thêm nơi này]    hoặc    [Báo dữ liệu sai]
  └─▶ Form: tên nơi / thông tin sai là gì
            link nguồn (bắt buộc, phải là http/https)
            mô tả ngắn (tối đa 500 ký tự)
            ô chọn "Tôi xác nhận thông tin này có nguồn, không phải ý kiến cá nhân"
  └─▶ Chống spam (Cloudflare Turnstile hoặc tương đương, không cần tài khoản)
  └─▶ Gửi lên máy chủ → trạng thái "Đang chờ duyệt"
Hoàng mở trang duyệt → [Chấp nhận] [Từ chối + lý do]
  └─▶ Chấp nhận: Hoàng nhập dữ liệu vào pipeline/manual/*.csv với nguồn đó
                 → lần chạy pipeline kế tiếp đưa lên tòa nhà
```

- Không có bình luận tự do. Không hiển thị nội dung phiếu đóng góp công khai.
- Doanh nghiệp cũng dùng "Báo dữ liệu sai" để phản hồi.

---

## 5. Nguồn dữ liệu chi tiết

Mỗi nguồn được ghi trong `docs/nguon-du-lieu.md` với: URL, dữ liệu lấy được, cách lấy, **điều khoản sử dụng (trích đoạn liên quan + ngày đọc)**, tần suất cập nhật, người kiểm tra.

| # | Nguồn | Lấy được gì | Cách lấy trong giai đoạn 1 | Việc cần làm trước |
| --- | --- | --- | --- | --- |
| S1 | `dangkykinhdoanh.gov.vn` | Tên pháp nhân, mã số doanh nghiệp, địa chỉ trụ sở, ngành nghề, người đại diện, ngày thành lập | **Tra tay**, nhập vào `pipeline/manual/entity_facts.csv`, mỗi dòng một trường kèm nguồn (`docs/decisions/09`) | Không cào tự động (có captcha). Không lưu tên người đại diện vào dữ liệu xuất (không cần cho sản phẩm, là dữ liệu cá nhân) |
| S2 | `tracuunnt.gdt.gov.vn` | Tình trạng hoạt động theo mã số thuế | **Tra tay**, cột `tax_status`, `source_url`, `checked_at` | Như S1 |
| S3 | Danh sách công khai người nộp thuế nợ thuế (website cơ quan thuế Hà Nội và các tỉnh có chuỗi gym) | Tên, mã số thuế, số nợ, ngày công bố | Khảo sát định dạng. Nếu là file tải được và không cấm tái sử dụng: viết bộ đọc. Nếu không: nhập tay | Xác định URL, định dạng, điều khoản |
| S4 | Danh sách công khai đơn vị nợ bảo hiểm xã hội (BHXH Hà Nội và các tỉnh) | Tên đơn vị, số nợ, số tháng nợ, ngày công bố | Như S3 | Như S3 |
| S5 | Báo cáo tài chính công ty niêm yết (công bố trên HOSE, HNX, website doanh nghiệp) | Bảng cân đối kế toán, kết quả kinh doanh, lưu chuyển tiền tệ | Tải file công bố chính thức, trích các chỉ tiêu cần (mục 6.3). Không dùng thư viện bên thứ ba cho số hiển thị (xem `docs/nguon-du-lieu.md`) | Đã chốt: 50 công ty theo `docs/decisions/08`; bản đầu chỉ báo cáo **năm 2025 hợp nhất đã kiểm toán** |
| S6 | OpenStreetMap qua Overpass API | Vị trí, tên, loại cơ sở (`leisure=fitness_centre`, `amenity=language_school`, `shop=beauty`…) trong ranh giới Hà Nội | Tự động trong pipeline | Ghi công "© OpenStreetMap contributors" trên giao diện. Tôn trọng giới hạn truy vấn của Overpass |
| S7 | Báo chí chính thống | Sự kiện: đóng cửa chi nhánh, nợ lương, tranh chấp với hội viên | **Nhập tay** vào `pipeline/manual/news.csv`: link, ngày đăng, loại sự kiện, tóm tắt **một dòng tự viết** | Không chép nội dung bài, không lưu ảnh |
| S8 | Phiếu đóng góp đã duyệt | Bất kỳ trường nào ở trên | Hoàng nhập tay sau khi duyệt, giữ nguồn của người đóng góp | — |

**Quy tắc chung:**

- Không có `source_url` và `checked_at` thì **pipeline từ chối dòng đó** (lỗi, không phải cảnh báo).
- Dữ liệu nào quá 90 ngày chưa kiểm tra lại thì đánh dấu "cũ" và làm sương mù dày thêm.
- Không lưu và không hiển thị: tên người đại diện pháp luật, số điện thoại cá nhân, ảnh.

---

## 6. Mô hình dữ liệu

Định nghĩa bằng pydantic trong pipeline, xuất JSON Schema cho web dùng chung (sinh kiểu TypeScript từ schema).

### 6.1 Trường nguồn dùng chung

Mọi giá trị hiển thị được bọc trong:

```json
{
  "value": "...",
  "source_url": "https://...",
  "source_name": "Cổng thông tin quốc gia về đăng ký doanh nghiệp",
  "published_at": "2026-11-20",   // ngày nguồn công bố, nếu có
  "checked_at": "2026-12-01"      // ngày dự án kiểm tra lần cuối
}
```

### 6.2 `Entity` (pháp nhân)

| Trường | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | string | `mst-<mã số thuế>` |
| `tax_id` | string | Mã số thuế / mã số doanh nghiệp |
| `legal_name` | Sourced<string> | Tên đăng ký |
| `entity_type` | enum | `listed_company`, `company`, `household_business`, `unknown` |
| `founded_on` | Sourced<date> \| null | |
| `registered_address` | Sourced<string> \| null | Chỉ địa chỉ trụ sở doanh nghiệp, không phải địa chỉ cá nhân |
| `tax_status` | Sourced<enum> \| null | `active`, `suspended`, `not_at_address`, `closed`, `other` |
| `stock_ticker` | string \| null | Chỉ với công ty niêm yết |
| `financials` | `Financials[]` | Chỉ với công ty niêm yết |
| `signals` | `Signal[]` | |
| `data_coverage` | number 0–1 | Tính ở mục 8.3 |

### 6.3 `Financials` (chỉ công ty niêm yết)

| Trường | Ghi chú |
| --- | --- |
| `period` | `2025`, `2026Q3`… |
| `report_type` | `annual_audited`, `quarterly`, `semiannual_reviewed` |
| `consolidated` | true/false (ưu tiên hợp nhất) |
| `total_assets` | Tổng tài sản |
| `total_liabilities` | Nợ phải trả |
| `equity` | Vốn chủ sở hữu |
| `revenue` | Doanh thu thuần |
| `net_income` | Lợi nhuận sau thuế |
| `operating_cash_flow` | Lưu chuyển tiền thuần từ hoạt động kinh doanh |
| `cash` | Tiền và tương đương tiền |
| `current_assets`, `current_liabilities` | Để tính khả năng thanh toán ngắn hạn |
| `receivables`, `inventories`, `fixed_assets` | Phải thu ngắn hạn, hàng tồn kho, tài sản cố định: các tầng trong thân nhà (mục 10.1) |

Mỗi chỉ tiêu lấy đúng một dòng có mã số trên báo cáo (ví dụ `net_income` là mã 60, không phải 61): xem `docs/decisions/11-dinh-nghia-chi-tieu-tai-chinh.md`.

Mỗi chỉ tiêu là `Sourced<number>` (đơn vị: đồng). Ngân hàng có cấu trúc báo cáo khác: hoặc loại ngân hàng khỏi bản đầu, hoặc có mapping riêng (ghi quyết định trong `docs/decisions/`).

### 6.4 `Place` (cơ sở / biển hiệu)

| Trường | Ghi chú |
| --- | --- |
| `id` | `osm-<loại>-<id>` hoặc `manual-<số>` |
| `display_name` | Tên biển hiệu |
| `category` | `gym`, `language_center`, `beauty_spa`, `other_prepaid` |
| `address`, `ward`, `district` | |
| `lat`, `lon` | |
| `entity_id` | null nếu chưa ghép |
| `match` | `{ method: "manual" | "auto" | "user_confirmed", confidence: 0–1, evidence: [...] }` |
| `osm_attribution` | true nếu từ OSM |

### 6.5 `Signal` (tín hiệu)

| Trường | Ghi chú |
| --- | --- |
| `id` | |
| `entity_id` | |
| `type` | `tax_debt_listed`, `social_insurance_debt_listed`, `tax_status_changed`, `branch_closure_news`, `wage_arrears_news`, `member_dispute_news`, `young_entity`, `entity_not_identified`, `data_stale` |
| `severity` | `red`, `yellow`, `info` (theo bảng luật mục 7) |
| `amount` | số tiền nếu có (đồng) |
| `published_at` | ngày nguồn công bố |
| `detected_at` | ngày pipeline thấy lần đầu |
| `expires_at` | null hoặc ngày tín hiệu hết hiệu lực (ví dụ tin cũ hơn 12 tháng) |
| `source_url`, `source_name` | bắt buộc |
| `summary_vi` | một câu trung tính, tự viết |

### 6.6 Dữ liệu xuất cho web

```
data/published/
  v2026-12-03/
    manifest.json        phiên bản, ngày chạy, số lượng, hash từng file
    entities.json
    places-hanoi.json
    signals.json
    lessons.json         nội dung bài học, câu hỏi game
  latest.json            { "version": "v2026-12-03", ... }  (không dùng symlink, xem docs/decisions/02)
  changes-2026-12-03.json  danh sách tín hiệu mới so với lần trước (máy chủ đọc để gửi thông báo)
```

Thư mục này nằm ở nhánh `data`, không ở `main` (xem `docs/decisions/03`).

Web tải `latest.json`, rồi `manifest.json` của phiên bản đó, rồi tải các file cần (chia nhỏ theo quận nếu file lớn).

---

## 7. Luật cảnh báo

Cảnh báo **chỉ dựa trên tín hiệu có nguồn**, luật cố định, viết trong một file cấu hình (`pipeline/rules.toml`, xem `docs/decisions/15`) để đọc và chỉnh được. Ngưỡng dưới đây là **đề xuất ban đầu**, sẽ hiệu chỉnh bằng ca kiểm tra ngược (mục 3).

### 7.1 Bảng luật

| Mức | Điều kiện (bất kỳ điều kiện nào) |
| --- | --- |
| 🔴 **Đừng trả trước lúc này** | Đang có tên trong danh sách nợ thuế công khai, công bố trong 12 tháng qua · Đang có tên trong danh sách nợ BHXH công khai, công bố trong 12 tháng qua · Tình trạng mã số thuế là `suspended`, `not_at_address` hoặc `closed` · Có tin chính thống về đóng cửa chi nhánh hoặc nợ lương trong 90 ngày qua |
| 🟡 **Cẩn thận** | Pháp nhân thành lập dưới 12 tháng · Chưa xác định được pháp nhân · Dữ liệu quan trọng đã cũ hơn 90 ngày · Có tin tranh chấp với hội viên trong 12 tháng qua · Độ phủ dữ liệu dưới 40% |
| 🟢 **Chưa thấy tín hiệu xấu** | Không thoả điều kiện nào ở trên |

Câu cố định đi kèm 🟢: *"Chưa thấy tín hiệu xấu trong các nguồn công khai mà Phố Mai theo dõi. Điều này không có nghĩa là an toàn tuyệt đối."*

### 7.2 Giải thích

- Thẻ cảnh báo liệt kê **từng điều kiện đã kích hoạt**, mỗi dòng có ngày và [Nguồn]. Riêng "độ phủ dưới 40%" không hiện khi "chưa xác định được pháp nhân" đã hiện (xem `docs/decisions/05`).
- Ngôn ngữ trung tính, mô tả sự kiện: "Có tên trong danh sách nợ BHXH do BHXH Hà Nội công bố ngày 02/12/2026, số nợ 1,2 tỷ đồng." Không dùng "lừa đảo", "sắp phá sản", "ôm tiền".

### 7.3 Lời khuyên (nội dung tĩnh, viết sẵn theo mức)

Mọi mức:

- Ưu tiên gói theo **tháng** hoặc theo **buổi** thay vì gói năm, nhiều năm.
- Trả qua **chuyển khoản hoặc thẻ**, giữ biên lai, hợp đồng, hoá đơn.
- Đọc kỹ điều khoản **hoàn tiền, bảo lưu, chuyển nhượng** trước khi ký.
- **Không ký ngay trong buổi tư vấn.** Về nhà suy nghĩ ít nhất 24 giờ.
- Chụp lại các cam kết miệng của tư vấn viên (khuyến mãi, quà tặng) và đề nghị ghi vào hợp đồng.

🟡 thêm: hỏi rõ pháp nhân ký hợp đồng (tên công ty, mã số thuế) và tự kiểm tra lại.

🔴 thêm: cân nhắc không trả trước; nếu vẫn muốn tập, chỉ trả theo buổi.

Thẻ "Việc nên làm khi nơi bạn **đã** trả trước có dấu hiệu xấu" (luồng B): tập hợp giấy tờ, ghi lại số buổi còn lại, liên hệ cơ sở bằng văn bản, các kênh hỗ trợ người tiêu dùng chính thức. Nội dung pháp lý phần này **phải nhờ người có chuyên môn đọc lại** trước khi đưa lên.

"Câu nên hỏi tư vấn viên": hợp đồng ký với công ty nào, mã số thuế là gì; nếu cơ sở đóng cửa thì xử lý tiền còn lại thế nào; có được bảo lưu, chuyển nhượng không; có xuất hoá đơn không.

---

## 8. Ghép cơ sở với pháp nhân

Đây là **bài toán kỹ thuật chính** và là điểm sáng tạo đáng trình bày.

### 8.1 Đầu vào và đầu ra

- Đầu vào: một `Place` (tên biển hiệu, địa chỉ, toạ độ) và danh sách `Entity` đã biết.
- Đầu ra: `entity_id` + `confidence` + `evidence` (vì sao ghép), hoặc "không ghép".

### 8.2 Cách làm đề xuất

1. **Chuẩn hoá tên:** bỏ dấu để so (vẫn giữ bản có dấu để hiển thị), viết thường, bỏ các từ chung ("gym", "fitness", "yoga", "center", "trung tâm", "công ty", "TNHH", "cổ phần", "chi nhánh", "cơ sở"…), bỏ tên quận ở cuối.
2. **Sinh ứng viên:** pháp nhân có tên chuẩn hoá chứa hoặc gần giống phần còn lại của tên biển hiệu (độ giống ký tự, `difflib` của Python, xem `docs/decisions/10`), **hoặc** pháp nhân có tên thương hiệu đã được nhập tay trong `pipeline/manual/brands.csv` (thương hiệu → mã số thuế, có nguồn).
3. **Chấm điểm** từ các bằng chứng: độ giống tên, khớp thương hiệu đã biết, cùng quận / phường với trụ sở hoặc chi nhánh, ngành nghề đăng ký phù hợp (thể thao, giáo dục, làm đẹp).
4. **Ngưỡng (đề xuất, hiệu chỉnh sau):**
   - ≥ 0,9 và có khớp thương hiệu đã biết: ghép tự động, vẫn ghi "do hệ thống ghép" và bằng chứng.
   - 0,6–0,9: hỏi người dùng xác nhận trong luồng A, đồng thời đưa vào hàng chờ duyệt của Hoàng.
   - < 0,6: không ghép, nhà sương mù dày, 🟡 "Chưa xác định được pháp nhân".
5. Phương án **thủ công luôn thắng**: ghép do Hoàng nhập (`method: manual`) không bao giờ bị thuật toán ghi đè. Nhập ở `pipeline/manual/place_matches.csv`; để trống `tax_id` nghĩa là Hoàng đã xác nhận không xác định được pháp nhân (`method: none`).
6. Hai pháp nhân điểm chênh nhau ≤ 0,05 thì không ghép tự động, chuyển thành ứng viên (`method: candidate`).

### 8.3 Độ phủ dữ liệu (độ dày sương mù)

Tỷ lệ các trường sau có giá trị và chưa cũ (≤ 90 ngày), có trọng số:

| Trường | Trọng số |
| --- | --- |
| Đã ghép pháp nhân | 0,30 |
| Tình trạng mã số thuế | 0,20 |
| Ngày thành lập | 0,10 |
| Đã kiểm tra danh sách nợ thuế (có hoặc không có tên đều tính, miễn là đã kiểm tra) | 0,15 |
| Đã kiểm tra danh sách nợ BHXH | 0,15 |
| Có báo cáo tài chính (chỉ niêm yết) | 0,10 |

Nhà sương mù có độ phủ tối đa 0,9 (không có báo cáo tài chính).

### 8.4 Đánh giá

- Hoàng gán nhãn tay 50 cơ sở (pháp nhân đúng hoặc "không xác định").
- Đo: tỷ lệ ghép tự động đúng (mục tiêu ≥ 95%), tỷ lệ ghép tự động sai (mục tiêu ≈ 0), tỷ lệ phải hỏi người dùng.
- Script `pipeline/evaluate_matching.py` in bảng kết quả, chạy trong CI.

---

## 9. Pipeline dữ liệu

```
pipeline/
  sources/
    osm.py               S6: lấy cơ sở tại Hà Nội
    tax_debt.py          S3: đọc danh sách nợ thuế (khi đã khảo sát)
    si_debt.py           S4: đọc danh sách nợ BHXH
    tax_status_list.py   S2: đọc danh sách mã số thuế trạng thái 03, 06 (docs/decisions/14)
    financials.py        S5: đọc chỉ tiêu báo cáo tài chính từ file đã tải / nhập tay
  manual/
    entity_facts.csv     S1, S2 nhập tay, mỗi dòng một trường (docs/decisions/09)
    brands.csv           thương hiệu → mã số thuế
    places.csv           cơ sở OSM thiếu, id manual-<số>
    place_matches.csv    ghép tay cơ sở → pháp nhân, luôn thắng
    s2_files.csv         file S2 đã tải vào data/raw/s2/
    news.csv             S7
    financials.csv       S5 nhập tay khi cần
  normalize.py
  validate.py
  match.py               mục 8
  signals.py             tạo Signal từ dữ liệu
  rules.toml             luật cảnh báo mục 7 (TOML thay YAML, docs/decisions/15)
  alerts.py              tính mức cho từng entity / place
  export.py              ghi data/published/<phiên bản>/ và changes-*.json
  evaluate_matching.py
  run.py                 chạy toàn bộ: python -m pipeline.run
  tests/
```

### 9.1 Các bước của `run.py`

1. Thu thập từ các nguồn tự động, đọc các file nhập tay.
2. Chuẩn hoá (tên, địa chỉ, ngày, đơn vị tiền về đồng).
3. **Kiểm tra** (dừng lỗi nếu vi phạm):
   - Mọi giá trị hiển thị có `source_url` và `checked_at`.
   - Báo cáo tài chính: `total_assets` ≈ `total_liabilities` + `equity` (sai lệch ≤ 0,5%).
   - Mã số thuế đúng định dạng (10 hoặc 13 số).
   - Không có trường bị cấm (tên người đại diện, số điện thoại cá nhân).
4. Ghép cơ sở với pháp nhân.
5. Sinh tín hiệu, tính cảnh báo theo `rules.yaml`, tính độ phủ.
6. Xuất phiên bản mới, so với phiên bản trước, ghi `changes-*.json` (chỉ tín hiệu **mới** hoặc mức cảnh báo **đổi**).
7. In báo cáo tóm tắt: số entity, place, signal, số dòng bị loại và lý do.

### 9.2 Chạy định kỳ

- GitHub Actions chạy `python -m pipeline.run` mỗi đêm (giờ Việt Nam), commit `data/published/` vào nhánh `data` (giữ 30 phiên bản gần nhất, xem `docs/decisions/03`).
- Nếu bước kiểm tra lỗi: **không xuất**, giữ phiên bản cũ, mở issue tự động.
- Sau khi xuất thành công: gọi máy chủ nhỏ (có khoá bí mật) để báo có `changes-*.json` mới.

---

## 10. Thiết kế tòa nhà 3D

### 10.1 Ánh xạ số liệu sang hình khối (nhà đầy đủ)

| Thành phần | Số liệu | Cách thể hiện | Giải thích bằng lời thường khi bấm vào |
| --- | --- | --- | --- |
| Chiều cao thân nhà | Tổng tài sản | Tỷ lệ theo log (để công ty lớn không che hết thành phố) | "Công ty này đang nắm giữ bao nhiêu thứ có giá trị" |
| Các tầng trong thân | Cơ cấu tài sản (tiền, phải thu, hàng tồn kho, tài sản cố định, khác) | Mỗi loại một màu, độ dày theo tỷ trọng | "Tài sản đó nằm ở đâu" |
| Móng nhà | Nợ phải trả | Độ dày móng theo tỷ lệ nợ / tổng tài sản. Vượt ngưỡng thì có **vết nứt** | "Công ty đang dựa vào tiền đi vay, tiền chưa trả bao nhiêu" |
| Phần thân phía trên móng | Vốn chủ sở hữu | | "Phần thật sự thuộc về chủ công ty" |
| Đèn mái | Lợi nhuận sau thuế kỳ gần nhất | Sáng khi lãi (độ sáng theo biên lợi nhuận), tắt khi lỗ | "Năm vừa rồi công ty lãi hay lỗ" |
| Cửa sổ | Dòng tiền kinh doanh | Cửa sổ sáng khi dòng tiền dương, tối khi âm | "Tiền mặt thật sự chảy vào từ việc kinh doanh" |
| Sương mù | Độ phủ dữ liệu | Độ dày ngược với độ phủ | "Thông tin công khai về nơi này ít hay nhiều" |
| **Cây mai trước cửa** | Mức cảnh báo | 🌼 nở = 🟢 · 🌱 nụ + sương = 🟡 · 🍂 rụng cánh = 🔴, luôn kèm chữ và biểu tượng mức | Mở thẻ cảnh báo, bé Mai đọc lý do |

> **Đã chốt (03/12/2026):** mái nhà (đèn mái) là **lợi nhuận**, không phải review. Review của người dùng chỉ có ở giai đoạn 3 và nằm trong hộp thư trước cửa, không gắn vào tòa nhà hay cây mai.

Ngưỡng vết nứt, độ sáng: ghi trong `docs/decisions/`, có câu giải thích vì sao chọn.

### 10.2 Nhà sương mù

- Hình khối chung (một kiểu cho gym, một kiểu cho trung tâm, một kiểu cho spa), **không có tầng tài chính** vì không có dữ liệu.
- Các tấm "giấy tờ" dán quanh nhà: Đăng ký (tuổi đời), Thuế (tình trạng), Nợ thuế (có / không / chưa kiểm tra), Nợ BHXH, Tin tức. Tấm nào chưa có dữ liệu thì mờ.
- Sương mù quanh nhà theo độ phủ.
- Cây mai trước cửa như nhà đầy đủ.

### 10.3 Phố hoa mai

- Bản đồ **cách điệu** theo chủ đề phố / công viên hoa mai ngày Tết, chia khu theo quận Hà Nội (ô lưới isometric), không phải bản đồ thật. Khu riêng "Phố niêm yết" cho 50 công ty.
- Hai bên đường trồng mai, có đèn lồng, câu đối nhẹ nhàng làm cảnh. Trang trí chỉ là cảnh, không mang thông tin; thông tin chỉ nằm ở tòa nhà và cây mai trước cửa.
- Camera: kéo để xoay, chụm để phóng, bấm nhà để bay tới. Có nút "Về toàn cảnh".
- Cây mai rụng cánh (🔴) có cánh hoa bay nhẹ để nhìn từ xa cũng thấy. Tôn trọng "giảm chuyển động": khi bật thì cánh hoa đứng yên, thay bằng biểu tượng.

### 10.3b Bé Mai

- Mai đứng ở góc màn hình (như HeyMai), dùng lại bộ biểu cảm v3 và quy tắc chuyển động của HeyMai.
- Mai nói khi: mở app lần đầu (hướng dẫn), bấm vào một phần tòa nhà (giải thích bằng lời thường), mở thẻ cảnh báo (đọc tóm tắt), có tin mới ở nơi đang theo dõi, trong mini game Học.
- Báo tin xấu: Mai bình tĩnh, cúi đầu nhẹ, không lắc, không đỏ. Không doạ người dùng.
- Mọi câu Mai nói cũng có ở dạng chữ trong thẻ, để người tắt Mai hoặc dùng trình đọc màn hình không mất thông tin. Có nút ẩn Mai.

### 10.4 Hiệu năng và khả năng tiếp cận

- Hình học đơn giản (low-poly), dùng instancing cho nhà giống nhau, tải theo khu.
- Ngân sách: lần tải đầu (trừ dữ liệu) dưới ~1,5 MB nén; ~30 khung hình/giây trên điện thoại tầm trung.
- **Bản 2D dự phòng:** danh sách + thẻ cảnh báo, tự bật khi máy không hỗ trợ WebGL hoặc chạy quá chậm, và có nút chuyển tay.
- Tôn trọng "giảm chuyển động" của hệ điều hành.
- Mọi thông tin trong 3D đều có bản chữ tương đương (cho trình đọc màn hình).
- Tương phản màu đạt WCAG AA; không dùng **chỉ màu** để báo mức (luôn kèm chữ và biểu tượng).

---

## 11. Các màn hình

| Màn | Nội dung chính |
| --- | --- |
| **Chào** | Một câu giới thiệu, nút "Soi một nơi", nút "Dạo phố", câu về nguồn dữ liệu và giới hạn |
| **Phố** | Thành phố 3D, ô tìm kiếm nổi, bộ lọc loại cơ sở và mức cảnh báo |
| **Tìm** | Kết quả theo tên, nút "Gần tôi" |
| **Tòa nhà** | Mô hình 3D, thẻ cảnh báo, tab "Giấy tờ" (dữ liệu và nguồn), tab "Nên làm gì", nút Theo dõi, Báo sai |
| **Đang theo dõi** | Danh sách nơi đã ghim, mức hiện tại, thay đổi gần nhất, nút bật / tắt thông báo |
| **Học** | Mini game, danh sách khái niệm đã hiểu |
| **Đóng góp** | Form đề nghị thêm nơi / báo sai, trạng thái phiếu đã gửi (lưu trên máy) |
| **Nguồn và phương pháp** | Danh sách nguồn, cách tính cảnh báo, giới hạn, ghi công OSM, liên hệ để phản hồi |
| **Duyệt** (chỉ Hoàng) | Hàng chờ phiếu đóng góp, chấp nhận / từ chối |

Ngôn ngữ: tiếng Việt, câu ngắn, mọi thuật ngữ có chú thích. Phong cách đồ hoạ: chủ đề phố hoa mai, kế thừa bảng màu và bé Mai của HeyMai; chi tiết chốt bằng bản phác thảo (Hoàng duyệt).

---

## 12. Máy chủ nhỏ

### 12.1 Trách nhiệm

1. Giữ đăng ký theo dõi để gửi thông báo đẩy.
2. Nhận phiếu đóng góp.
3. Gửi thông báo khi pipeline báo có thay đổi.
4. Trang duyệt cho Hoàng.

**Không** có tài khoản người dùng, **không** lưu vị trí, **không** lưu dữ liệu tài chính của ai.

### 12.2 API

| Phương thức | Đường dẫn | Mô tả |
| --- | --- | --- |
| `GET` | `/api/health` | Kiểm tra sống |
| `GET` | `/api/config` | Khoá công khai Web Push và site key Turnstile (đổi từ `/api/vapid-public-key`, xem quyết định 18) |
| `PUT` | `/api/subscriptions` | Thân: `{ subscription: <PushSubscription>, place_ids: [...] }`. Tạo hoặc cập nhật. Trả `subscription_id` ngẫu nhiên, web lưu trên máy |
| `DELETE` | `/api/subscriptions/{subscription_id}` | Xoá hoàn toàn |
| `POST` | `/api/contributions` | Thân: `{ kind: "add_place" | "report_error", target_id?, source_url, description, turnstile_token }` |
| `POST` | `/api/internal/changes` | Pipeline gọi (khoá bí mật trong header). Máy chủ tải `changes-*.json`, tìm các đăng ký liên quan, gửi thông báo |
| `GET` | `/admin` | Trang duyệt, bảo vệ bằng mật khẩu riêng của Hoàng (biến môi trường), chỉ HTTPS |
| `POST` | `/admin/contributions/{id}/decision` | `{ decision: "accept" | "reject", note }` |

### 12.3 Lưu trữ (SQLite)

- `subscriptions(id, endpoint, keys_json, place_ids_json, created_at, last_sent_at)`
- `contributions(id, kind, target_id, source_url, description, status, note, created_at, decided_at)`

### 12.4 Bảo mật và riêng tư

- Giới hạn tần suất theo địa chỉ IP **trong bộ nhớ**, không ghi IP vào database.
- Kiểm tra `source_url` là http/https, độ dài giới hạn, không hiển thị lại nội dung người dùng gửi ở bất kỳ trang công khai nào.
- Đăng ký không dùng (thông báo trả lỗi 404/410 từ dịch vụ push) thì xoá tự động.
- Phiếu đóng góp đã xử lý quá 180 ngày thì xoá phần mô tả.
- CORS chỉ cho phép domain của web app.
- Trang "Nguồn và phương pháp" nói rõ máy chủ giữ gì, giữ bao lâu, xoá thế nào.

---

## 13. Kiểm thử và đánh giá

| Loại | Nội dung | Mục tiêu |
| --- | --- | --- |
| Unit test pipeline | Chuẩn hoá, kiểm tra, ghép, luật cảnh báo, xuất, so sánh phiên bản | Chạy trong CI |
| Khớp dữ liệu | So 30 công ty (cả niêm yết và nhỏ) với nguồn chính thức, theo danh sách trường hiển thị | 100% khớp |
| Ghép pháp nhân | 50 cơ sở gán nhãn tay (mục 8.4) | Ghép tự động đúng ≥ 95%, sai ≈ 0 |
| Ca kiểm tra ngược | Các chuỗi gym đóng cửa 2026: dữ liệu trước ngày đóng có bật 🟡/🔴 không, sớm bao lâu | Ghi kết quả thật, kể cả trường hợp không bắt được |
| Test giao diện | Playwright: luồng A, B (giả lập thông báo), C, D, bản 2D | Chạy trong CI |
| Hiệu năng | Đo khung hình trên máy thật tầm trung, đo dung lượng tải | Theo ngân sách mục 10.4 |
| Người dùng thử | 5 người không học tài chính, kịch bản "bạn sắp đăng ký gym ở X" | Tự trả lời đúng "có nên trả trước không, vì sao" |
| Máy chủ | Test API, test xoá đăng ký, test giới hạn tần suất | Chạy trong CI |

Mọi kết quả đánh giá ghi vào `README.md` của repo (bảng) và báo cáo thực tập.

---

## 14. Lịch làm đề xuất (6 tuần, chỉnh khi biết hạn nộp)

| Tuần | Việc | Sản phẩm cuối tuần |
| --- | --- | --- |
| 1 | Khảo sát nguồn S1–S7 (URL, định dạng, điều khoản), ghi `docs/nguon-du-lieu.md`. Chốt danh sách 50 công ty niêm yết. Dựng khung repo, CI | Bảng nguồn có ngày kiểm tra; repo chạy được test rỗng |
| 2 | Pipeline: mô hình dữ liệu, kiểm tra, OSM Hà Nội, nhập tay 20 pháp nhân + báo cáo tài chính 50 công ty. Xuất JSON | `python -m pipeline.run` chạy ra phiên bản đầu |
| 3 | Ghép pháp nhân + đánh giá 50 cơ sở. Tín hiệu, luật cảnh báo, ca kiểm tra ngược | Bảng đánh giá ghép, kết quả ca kiểm tra ngược |
| 4 | Web: thành phố 3D, tòa nhà đầy đủ và sương mù, thẻ cảnh báo, tìm kiếm, bản 2D | Demo chạy trên máy |
| 5 | Máy chủ nhỏ, Web Push, theo dõi, đóng góp, trang duyệt. Mini game Học | Luồng A–D chạy đầu cuối |
| 6 | Người dùng thử 5 người, sửa theo góp ý, đo hiệu năng, đưa lên mạng, viết kết quả vào README | Link demo công khai + bảng kết quả |

---

## 15. Định nghĩa hoàn thành

Giai đoạn 1 xong khi **tất cả** các điều sau đúng:

- [ ] Link demo công khai chạy trên điện thoại và máy tính, có bản 2D dự phòng.
- [ ] Có ít nhất 50 nhà đầy đủ và 100 nhà sương mù tại Hà Nội.
- [ ] Mọi con số hiển thị có nguồn và ngày; pipeline từ chối dữ liệu thiếu nguồn.
- [ ] Khớp 100% trên 30 công ty kiểm tra.
- [ ] Ghép pháp nhân đạt mục tiêu ở mục 8.4, có bảng kết quả.
- [ ] Có kết quả ca kiểm tra ngược (dù tốt hay chưa tốt), ghi trung thực.
- [ ] Luồng A, B, C, D chạy đầu cuối; thông báo đẩy hoạt động trên ít nhất Chrome Android và Chrome máy tính.
- [ ] 5 người dùng thử hoàn thành kịch bản, có ghi chép góp ý.
- [ ] Trang "Nguồn và phương pháp" đầy đủ, có ghi công OpenStreetMap.
- [ ] Phần lời khuyên pháp lý đã được người có chuyên môn đọc lại.
- [ ] CI xanh: test pipeline, máy chủ, giao diện.

---

## 16. Rủi ro và cách giảm

| Rủi ro | Ảnh hưởng | Cách giảm |
| --- | --- | --- |
| Danh sách nợ thuế / nợ BHXH công khai khó lấy, định dạng PDF scan, hoặc điều khoản cấm tái sử dụng | Mất tín hiệu mạnh nhất | Nhập tay cho phạm vi nhỏ; ghi rõ "đã kiểm tra ngày…"; nói trung thực trong báo cáo |
| Ghép pháp nhân sai | Cảnh báo nhầm, ảnh hưởng uy tín một doanh nghiệp | Ngưỡng cao cho ghép tự động, hỏi người dùng khi chưa chắc, thủ công luôn thắng, nút báo sai |
| Doanh nghiệp phản đối cảnh báo | Rủi ro pháp lý | Chỉ hiển thị sự kiện có nguồn, ngôn ngữ trung tính, kênh phản hồi, sửa nhanh khi sai |
| 3D chậm trên điện thoại yếu | Người dùng bỏ đi | Ngân sách hiệu năng, instancing, bản 2D tự bật |
| Người dùng hiểu 🟢 là "an toàn tuyệt đối" | Mất tiền vẫn xảy ra | Câu cố định dưới 🟢, lời khuyên chung cho mọi mức |
| Thông báo đẩy không chạy trên iPhone nếu chưa cài web ra màn hình chính | Giảm giữ chân | Hướng dẫn cài ra màn hình chính; luôn có cảnh báo khi mở app |
| Dữ liệu cũ | Sai thông tin | Ngày kiểm tra trên mọi giá trị, tự làm dày sương mù khi quá 90 ngày |
| Phạm vi phình | Không kịp hạn | Mục 2 "ngoài phạm vi" là cố định trong giai đoạn 1 |

---

## 17. Câu hỏi mở cho giai đoạn 1

1. Hạn nộp và ngày bắt đầu thực tập (để chốt lịch mục 14).
2. Có đưa ngân hàng vào 50 công ty niêm yết không (báo cáo ngân hàng cần mapping riêng).
3. Chi tiết đồ hoạ phố hoa mai, kiểu tòa nhà, cây mai (cần bản phác thảo để Hoàng chọn; Hoàng có thể làm cùng trợ lý thiết kế như với HeyMai).
4. Dịch vụ chạy máy chủ nhỏ (chọn khi tới tuần 5, ưu tiên miễn phí và có HTTPS). **Bắt buộc** ổ đĩa giữ được SQLite qua các lần khởi động lại, hoặc dùng database ngoài (xem `docs/decisions/04`).
5. Người có chuyên môn pháp lý nào đọc lại phần lời khuyên (giảng viên, phòng pháp chế của trường…).
