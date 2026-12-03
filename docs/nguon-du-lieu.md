# Nguồn dữ liệu

*Danh sách nguồn, cách lấy, điều khoản, ngày kiểm tra. Mỗi nguồn ghi rõ phần nào **đã kiểm tra tận nơi** và phần nào **chưa**. Cập nhật 03/12/2026.*

| # | Nguồn | Trạng thái khảo sát |
| --- | --- | --- |
| S1 | Đăng ký doanh nghiệp | Giữ cách tra tay (xem mục S1 và S7) |
| S2 | Tình trạng mã số thuế (danh sách công khai trạng thái 03, 06) | **Đã khảo sát 03/12/2026** |
| S3 | Danh sách nợ thuế, Thuế TP Hà Nội | **Đã khảo sát 03/12/2026** |
| S4 | Danh sách chậm đóng BHXH, BHXH TP Hà Nội | **Đã khảo sát 03/12/2026** |
| S5 | Báo cáo tài chính niêm yết | **Đã khảo sát sơ bộ 03/12/2026** (chưa mở được file PDF nào) |
| S6 | OpenStreetMap | **Đã khảo sát 03/12/2026** |
| S7 | Báo chí | Nhập tay, không cần khảo sát kỹ thuật |

---

## S4. Danh sách đơn vị chậm đóng, trốn đóng BHXH, BHYT, BHTN (BHXH TP Hà Nội)

| Mục | Kết quả |
| --- | --- |
| Trang danh sách | https://hanoi.baohiemxahoi.gov.vn/Pages/ds-don-vi-cham-dong-bhxh-bhyt-bhtn.aspx (menu "Các đơn vị chậm đóng tiền BHXH, BHYT, BHTN (cập nhật hàng tháng)") |
| Bản mới nhất | "tháng 10/2026", đăng 10/11/2026. File: `https://hanoi.baohiemxahoi.gov.vn/content/tintuc/Lists/News/Attachments/37226/DS DON VI CHAM DONG THANG 10.pdf` (~7,2 MB) |
| Tần suất | Hằng tháng |
| Định dạng | PDF **có lớp chữ** (trích được bằng `pdftotext`, không cần OCR). 1.748 trang, **19.218 dòng**. Mẫu D15-TS theo Quyết định 366/QĐ-BHXH ngày 29/4/2026 của BHXH Việt Nam |
| Ngày số liệu | Dòng đầu file: "Số liệu tạm tính đến hết 31/10/2026 theo C12-TS lấy ngày 05/11/2026" |
| Các cột | STT · Tên đơn vị · **Mã đơn vị (mã BHXH, không phải mã số thuế)** · Địa chỉ · Số lao động · Số tiền chậm đóng, trốn đóng · Ghi chú |
| Captcha / đăng nhập | Không có |
| robots.txt | Không có (HTTP 404) |
| Điều khoản | Chân trang: yêu cầu ghi rõ nguồn "Cổng thông tin điện tử BHXH Thành phố Hà Nội" hoặc "hanoi.baohiemxahoi.gov.vn" khi phát hành lại thông tin. Không thấy trang điều khoản riêng |
| Dữ liệu mở | Danh mục dữ liệu mở ngành BHXH (Quyết định 911/QĐ-BHXH ngày 23/09/2021) chỉ có **số nợ tổng hợp** (toàn quốc, theo tỉnh), **không** có danh sách từng đơn vị. Danh sách đơn vị là thông tin công khai trên cổng, không phải dữ liệu mở có giấy phép |

**Thử nhanh trên bản tháng 10/2026** (tìm theo tên, chưa ghép pháp nhân, chưa kiểm tra từng dòng): có dòng "Công ty TNHH Trung tâm Thể dục Thể hình & Yoga California - Chi nhánh Hà Nội" (216 lao động), cùng nhiều tên có "Fitness", "Yoga", "Spa", "Anh ngữ", "Ngoại ngữ". Nguồn này **chạm đúng nhóm cơ sở Phố Mai cần**.

**Kết luận:** đọc tự động được. Chân trang cho phép phát hành lại nếu ghi nguồn. Đây là nguồn tín hiệu tự động đầu tiên nên làm.

**Đã làm (03/12/2026):** `pipeline/sources/si_debt.py` tải, lưu file gốc, đọc bảng bằng PyMuPDF `find_tables`, kiểm tra STT liền mạch. Test trên fixture 2 trang. Lưu file gốc và xử lý hộ kinh doanh: `docs/decisions/07`.

**Lưu ý (ghi lúc khảo sát):**

1. **Không có mã số thuế.** Ghép với pháp nhân phải dựa vào tên đăng ký + địa chỉ. Tên trong danh sách là tên pháp nhân (không phải biển hiệu), nên ghép dễ hơn ghép biển hiệu, nhưng vẫn phải qua ngưỡng ở `GIAI-DOAN-1.md` mục 8. Ghép sai ở đây nghĩa là gán 🔴 nhầm cho một doanh nghiệp.
2. **Bố cục cột lệch khi đọc bằng `pdftotext -layout`.** Bảng có kẻ ô, nên đọc theo ô bằng PyMuPDF `find_tables` thì đúng (đã kiểm chéo bằng toạ độ chữ). Không dùng regex trên text.
3. **Trang chỉ hiện bản mới nhất.** Bản cũ không thấy trên trang. Pipeline phải **tự lưu lại file PDF mỗi tháng** (kèm ngày tải, hash) từ bây giờ, nếu không sẽ mất lịch sử cho ca kiểm tra ngược. Bản trước 10/2026: thử Wayback Machine hoặc các ItemID cũ (chưa thử).
4. **Danh sách rất rộng** (19.218 đơn vị, có đơn vị chỉ 1 lao động, nợ vài chục triệu). Bản thân file không ghi số tháng chậm đóng. Luật 🔴 "có tên trong danh sách nợ BHXH" ở `GIAI-DOAN-1.md` mục 7.1 có thể quá gắt. Cần hiệu chỉnh (theo số tiền, theo số kỳ liên tiếp xuất hiện) bằng ca kiểm tra ngược trước khi chốt.
5. Ghi công trên giao diện và trong `source_name`: "Cổng thông tin điện tử BHXH Thành phố Hà Nội".

---

## S3. Danh sách người nộp thuế nợ tiền thuế (Thuế TP Hà Nội)

| Mục | Kết quả |
| --- | --- |
| Trang danh sách | https://hanoi.gdt.gov.vn/wps/portal/hanoi/news/list?WCM_GLOBAL_CONTEXT=/HaNoi/site/news/ttcb (mục "Thông tin cảnh báo người nộp thuế") |
| Ai công bố | Từng **Thuế cơ sở** (1, 4, 5, 7, 22…) và Thuế TP Hà Nội, mỗi nơi một thông báo riêng |
| Tần suất | Vài thông báo mỗi tháng, mỗi thông báo có ngày khoá sổ nợ riêng |
| Bản mới nhất thấy được | 02/12/2026, Thuế cơ sở 7: 1.338 người nộp thuế, tổng 73.327.300.768 đồng, khoá sổ 31/10/2026. Đính kèm "DS CONG KHAI 02.12.26.pdf" (2,08 MB, 38 trang) |
| Định dạng | PDF **scan** (ảnh đen trắng, không có lớp chữ). Phải OCR mới đọc được |
| Các cột | **Chưa biết** (chưa OCR). Báo chí đưa tin thường có tên, mã số thuế, số nợ; cần xác nhận trên file |
| Căn cứ công khai | Thông báo dẫn Điều 7 Luật Quản lý thuế 108/2025/QH15 và Điều 4 Nghị định 252/2026/NĐ-CP (theo nội dung trang, chưa đọc văn bản gốc) |
| Captcha / đăng nhập | Không có |
| robots.txt | Chỉ chặn `coccocbot`, không có luật cho các bot khác |
| Điều khoản | Không thấy điều khoản sử dụng hay câu về phát hành lại. Chân trang chỉ ghi "Chịu trách nhiệm nội dung: Thuế Thành phố Hà Nội" |

**Kết luận:** lấy được, nhưng **tốn công nhất**: nhiều thông báo nhỏ rải rác theo từng Thuế cơ sở, file scan cần OCR, chưa có câu cho phép tái sử dụng.

**Hướng làm đề xuất (cần Hoàng chốt):**

- Thu thập tự động **danh sách thông báo** (tiêu đề, ngày, link file) và lưu file PDF gốc. Đây là trang công khai, không có captcha, robots không cấm.
- **Không** đưa thẳng kết quả OCR lên tòa nhà. OCR (Tesseract tiếng Việt) chỉ để **tìm ứng viên** khớp với các pháp nhân đang có trong Phố Mai. Mỗi tín hiệu nợ thuế phải được người **đối chiếu tay** với ảnh gốc rồi nhập vào `pipeline/manual/`, kèm link file và số trang. Lý do: OCR sai một chữ số mã số thuế là gán 🔴 nhầm cho doanh nghiệp khác.
- Trên máy hiện **chưa cài Tesseract**.
- Hỏi giảng viên / người có chuyên môn: thông tin công khai theo Luật Quản lý thuế có được tái sử dụng kèm ghi nguồn không, khi trang không có điều khoản.

**Cập nhật 03/12/2026:** thư mục Google Drive của đợt công khai trạng thái 03, 06 (xem S2) có cả file "Danh sach cong khai No T11.2026 - TCS 4.pdf". Có thể một số Thuế cơ sở cũng đăng danh sách nợ thuế dạng PDF có chữ ở đây. Chưa mở file này.

---

## S2. Danh sách người nộp thuế có mã số thuế trạng thái 03, 06 (Thuế TP Hà Nội)

Không thay được việc tra tình trạng mã số thuế của **mọi** pháp nhân (vẫn cần tra tay `tracuunnt.gdt.gov.vn` cho những nơi không có tên). Nhưng nó bắt được đúng hai trạng thái 🔴 quan trọng nhất, và có mã số thuế nên ghép chắc chắn.

| Mục | Kết quả |
| --- | --- |
| Bài công khai | Mục "Thông báo" trên https://hanoi.gdt.gov.vn, bài "Thuế TP Hà Nội công khai danh sách người nộp thuế có mã số thuế ở trạng thái 03, 06 (Dữ liệu tính đến ngày 21/11/2026)", đăng 25/11/2026 |
| Ý nghĩa | 03: ngừng hoạt động nhưng chưa hoàn thành thủ tục chấm dứt hiệu lực mã số thuế. 06: không hoạt động tại địa chỉ đã đăng ký |
| Căn cứ | Điều 4 Nghị định 252/2026/NĐ-CP ngày 30/6/2026; Công văn 5322/CT-PC ngày 28/7/2026 của Cục Thuế (theo bài, chưa đọc văn bản gốc) |
| Tần suất | Hằng tháng ("Định kỳ hàng tháng"). Đã có các đợt 25/08, 25/09, 23/10, 25/11/2026 |
| Cách lấy file | Bài **không có file đính kèm**. Danh sách nằm sau một **mã QR** (ảnh) trỏ tới thư mục Google Drive công khai: https://drive.google.com/drive/folders/1G4YWTHsZKj03ShZTHtQ9s5crqgbk5tQA. Trong đó: thư mục theo tháng → thư mục theo Thuế cơ sở (đợt 11/2026 có TCS 1, TCS4, TCS17, TCS20) → file |
| Định dạng | PDF **có lớp chữ** (đã thử trên "Công khai 06_T11.pdf" của TCS 1, 73 trang). Tên file và cách đóng gói **không thống nhất** giữa các Thuế cơ sở: PDF rời, PDF tách 03 / 06, có nơi nén `.zip` |
| Các cột (file TCS 1) | STT · **Mã số thuế** · Tên người nộp thuế · Địa chỉ · "Thông tin cá nhân liên quan (nếu có)": họ tên, chức danh, 4 số cuối giấy tờ, loại giấy tờ |
| Captcha / đăng nhập | Không. Cổng thuế chặn `curl` mặc định (trang "Request Rejected"), mở bằng trình duyệt thì được |
| Điều khoản | Không thấy. Thư mục Drive ẩn chủ sở hữu, chỉ biết là của cơ quan thuế qua mã QR trên cổng chính thức |

**Kết luận:** dùng được và có giá trị cao (có mã số thuế, có lớp chữ). Nhưng lấy file không tự động hoá sạch được: phải giải mã QR, đi qua cây thư mục Drive, mỗi Thuế cơ sở một kiểu file.

**Ràng buộc bắt buộc khi viết bộ đọc:**

1. **Bỏ ngay các cột "Thông tin cá nhân liên quan"** (họ tên người đại diện, chức danh, 4 số cuối giấy tờ) khi đọc, không lưu ra bất kỳ file trung gian nào. README mục 4.1 và `GIAI-DOAN-1.md` mục 5 cấm lưu tên người đại diện.
2. Nhiều dòng là **hộ kinh doanh mang tên người** (tên người nộp thuế = tên chủ hộ). Xử lý như `docs/decisions/07`: chỉ xuất dòng ghép được với nơi có nhà trong Phố Mai.
3. `source_url` của tín hiệu trỏ về **bài công khai trên cổng thuế** (nguồn chính thức), kèm link file Drive và số trang để đối chiếu.
4. Mỗi đợt chỉ một số Thuế cơ sở đăng. Không có tên trong danh sách **không** có nghĩa là trạng thái bình thường; không được dùng S2 để ghi `tax_status = active`.

**Đề xuất cách làm giai đoạn 1:** bán tự động. Mỗi tháng Hoàng (hoặc script có người chạy) tải các file PDF của đợt mới vào `data/raw/` → bộ đọc PDF (chung kiểu với `si_debt.py`) trích **MST, tên, địa chỉ** → ghép theo MST với các pháp nhân đang có trong `pipeline/manual/entities.csv`. Chưa viết script đi cây thư mục Drive cho tới khi thấy định dạng ổn định qua 2–3 đợt.

---

## S6. OpenStreetMap qua Overpass API

Truy vấn ngày 03/12/2026 (dữ liệu OSM lúc 10:05 UTC), vùng `ISO3166-2=VN-HN`, thẻ: `leisure=fitness_centre`, `leisure=sports_centre` + `sport~fitness|yoga|gym`, `amenity=language_school`, `shop=beauty`, `leisure=spa`, `amenity=spa`.

| Nhóm | Số phần tử | Có tên | Có địa chỉ (`addr:*`) | Có điện thoại / web |
| --- | --- | --- | --- | --- |
| Gym, yoga | 47 | 33 | 20 | 11 |
| Trung tâm ngoại ngữ | 34 | 34 | 30 | 18 |
| Làm đẹp, spa | 150 | 125 | 117 | 47 |
| **Tổng** | **231** | 192 | 167 | 76 |

- Không phần tử nào có thẻ `brand`. 194 node, 36 way, 1 relation (way/relation dùng `out center` để có toạ độ).
- Có tên đáng chú ý cho ca kiểm tra ngược: "California Fitness & Yoga", "Elite Fitness" (2 cơ sở). Có các chuỗi ngoại ngữ "IELTS Fighter", "Apollo English".

**Kết luận:** dùng được, giấy phép rõ (ODbL, ghi công "© OpenStreetMap contributors"), nhưng **dữ liệu mỏng**:

1. Chỉ 33 gym có tên trên toàn Hà Nội. Thực tế có nhiều hơn rất nhiều. Mục tiêu "100 nhà sương mù" chỉ đạt nếu tính cả nhóm làm đẹp.
2. `shop=beauty` lẫn cả **cửa hàng mỹ phẩm, tiệm nail** (ví dụ "Cửa Hàng Mỹ Phẩm Nail Kitchen"), không phải nơi bán gói trả trước. Cần lọc theo `beauty=*` hoặc lọc tay.
3. 39 phần tử không có tên: bỏ, vì người dùng không tìm được và không ghép được.

**Đã làm (03/12/2026):** `pipeline/sources/osm.py` lọc theo luật trong `category()` (giữ `shop=beauty` khi thẻ `beauty` có spa / chăm sóc da / thẩm mỹ hoặc tên có "spa", "thẩm mỹ", "clinic", "beauty", "viện"; bỏ tên có "mỹ phẩm", "nail", "pet"). Áp lên dữ liệu khảo sát: **136 cơ sở** (33 gym, 34 ngoại ngữ, 69 làm đẹp). Luật lọc theo tên sẽ còn sót và còn nhầm; xem lại khi gán nhãn 50 cơ sở ở tuần 3.

**Đề xuất:** OSM là **nguồn vị trí nền**, không phải nguồn đủ. Thêm `pipeline/manual/places.csv` (tên biển hiệu, địa chỉ, toạ độ, link nguồn) cho các cơ sở quan trọng mà OSM thiếu: các chuỗi gym có tin đóng cửa năm 2026, và các cơ sở gym / ngoại ngữ / spa vừa tìm thấy trong danh sách BHXH (S4). Nơi nhập tay có `id` dạng `manual-<số>` như `GIAI-DOAN-1.md` mục 6.4 đã định.

**Overpass khi chạy định kỳ:**

- Máy chủ chính `overpass-api.de` trả **502 (quá tải)** hai lần liền trong ngày khảo sát, lần thứ ba (sau ~3 phút) mới được. Hai mirror thử (`overpass.kumi.systems`, `overpass.private.coffee`) đều báo lỗi database. Bộ đọc phải **thử lại có giãn cách** và nếu vẫn lỗi thì **giữ dữ liệu lần trước**, không làm hỏng cả lần chạy.
- Một truy vấn mỗi đêm, kèm User-Agent riêng của dự án, là mức dùng hợp lý theo chính sách sử dụng công bằng của Overpass.
- Ghi công OSM trên giao diện và trang "Nguồn và phương pháp" (README mục 4.1.5).

---

## S5. Báo cáo tài chính công ty niêm yết

Danh sách công ty: `danh-sach-50-cong-ty.csv` (Hoàng lập). Không có ngân hàng, bảo hiểm, chứng khoán (xem `docs/decisions/08`).

| Nơi | Kết quả |
| --- | --- |
| HNX `hnx.vn` | Mỗi bài công bố có file đính kèm PDF **có chữ ký số** (`..._signed.pdf`), bản tiếng Việt và tiếng Anh, tại `https://owa.hnx.vn/ftp///cims/<năm>/<tháng>_W<tuần>/<số>_VI_BaoCaoTaiChinh_....pdf`. Chân trang: "© 2009 Bản quyền thuộc Sở Giao dịch Chứng khoán Hà Nội". Không captcha |
| HOSE `hsx.vn` | Có mục "Thông tin công bố" (`https://www.hsx.vn/vi/tin-tuc/thong-tin-cong-bo-hose`). HOSE **bán** dịch vụ cung cấp thông tin và data feed, nên không coi dữ liệu trên trang là được tái sử dụng tự do. Trang chủ có mục "Bị cảnh báo liên quan báo cáo tài chính": có thể là một nguồn tín hiệu cho nhà đầy đủ, chưa xem |
| Trang nhà đầu tư của công ty | FPT có mục "Báo cáo tài chính" và "Công bố thông tin" nhưng công cụ tải trang không đọc được trang con. Vinamilk: lỗi chứng chỉ khi tải tự động. Chưa có link file nào |
| Thư viện bên thứ ba (vnstock và các API của công ty chứng khoán) | Giấy phép của vnstock chỉ cho dùng phần mềm, **không cấp quyền dùng dữ liệu** của nguồn, và hướng tới cá nhân, phi thương mại. **Không dùng** cho dữ liệu hiển thị trên Phố Mai |

**Chưa kiểm tra được:** file PDF báo cáo có lớp chữ hay là ảnh scan. Mở link PDF của HNX trong trình duyệt thì trình duyệt bật hộp thoại tải file. Tải file cần Hoàng đồng ý, nên chưa tải.

**Đề xuất:**

- Nguồn chính thức cho mỗi con số: file báo cáo do công ty công bố (trên HNX, HOSE hoặc trang nhà đầu tư), ghi link file + **số trang** vào `pipeline/manual/financials.csv`.
- Nhập tay, kèm kiểm tra tự động `total_assets ≈ total_liabilities + equity` (`GIAI-DOAN-1.md` mục 9.1).
- **Thu hẹp bản đầu:** chỉ báo cáo **năm 2025 hợp nhất đã kiểm toán**: 12 chỉ tiêu × 50 công ty = 600 con số. Thêm 4 quý gần nhất sau, khi luồng nhập tay đã chạy ổn. **Hoàng đã chốt 03/12/2026** (`docs/decisions/08`, điểm 5).

---

## S1 và S7

- **S1 (đăng ký doanh nghiệp):** chưa khảo sát lại. Giữ cách đã định ở `GIAI-DOAN-1.md` mục 5: tra tay, không cào (cổng có captcha). S2 và S4 cho thêm tên, địa chỉ, mã số thuế của nhiều pháp nhân, nên số pháp nhân cần tra tay sẽ ít hơn dự tính.
- **S7 (báo chí):** không cần khảo sát kỹ thuật. Quy trình nhập tay vào `pipeline/manual/news.csv` (link, ngày, loại sự kiện, tóm tắt một dòng tự viết) đã định ở mục 5.

---

## Chưa làm được trong lần khảo sát này

- Chưa OCR file nợ thuế nên chưa biết cột.
- Chưa mở trang "các doanh nghiệp nợ đóng BHXH" thứ hai trên cổng BHXH (`/Pages/ds-don-vi-no-bhxh-bhyt-bhtn.aspx`). Trang này có vẻ trỏ cùng bài.
- S2: mới mở 1 file (TCS 1, trạng thái 06). Chưa xem file trạng thái 03, chưa xem các đợt trước tháng 11, chưa đếm số dòng.
- Chưa khảo sát các tỉnh khác có chuỗi gym (TP.HCM cho California, Getfit, Elite) cho ca kiểm tra ngược.
- Chưa đọc văn bản gốc Luật 108/2025/QH15, Nghị định 252/2026/NĐ-CP, Quyết định 366/QĐ-BHXH.
