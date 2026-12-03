# Nguồn dữ liệu

*Danh sách nguồn, cách lấy, điều khoản, ngày kiểm tra. Mỗi nguồn ghi rõ phần nào **đã kiểm tra tận nơi** và phần nào **chưa**. Cập nhật 03/12/2026.*

| # | Nguồn | Trạng thái khảo sát |
| --- | --- | --- |
| S1 | Đăng ký doanh nghiệp | Chưa khảo sát |
| S2 | Tình trạng mã số thuế | Chưa khảo sát (có manh mối, xem cuối S3) |
| S3 | Danh sách nợ thuế, Thuế TP Hà Nội | **Đã khảo sát 03/12/2026** |
| S4 | Danh sách chậm đóng BHXH, BHXH TP Hà Nội | **Đã khảo sát 03/12/2026** |
| S5 | Báo cáo tài chính niêm yết | Chưa khảo sát |
| S6 | OpenStreetMap | Chưa khảo sát |
| S7 | Báo chí | Chưa khảo sát |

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

**Manh mối cho S2 (chưa mở):** trong mục "Thông báo" có "Thuế TP Hà Nội công khai danh sách người nộp thuế có mã số thuế ở trạng thái 03, 06 (dữ liệu tính đến ngày 21/11/2026)", đăng 25/11/2026. Trạng thái 06 là "không hoạt động tại địa chỉ đã đăng ký", đúng điều kiện 🔴 ở mục 7.1. Nếu file này có lớp chữ, nó có thể thay một phần việc tra tay S2.

---

## Chưa làm được trong lần khảo sát này

- Chưa OCR file nợ thuế nên chưa biết cột.
- Chưa mở trang "các doanh nghiệp nợ đóng BHXH" thứ hai trên cổng BHXH (`/Pages/ds-don-vi-no-bhxh-bhyt-bhtn.aspx`). Trang này có vẻ trỏ cùng bài.
- Chưa mở danh sách mã số thuế trạng thái 03, 06.
- Chưa khảo sát các tỉnh khác có chuỗi gym (TP.HCM cho California, Getfit, Elite) cho ca kiểm tra ngược.
- Chưa đọc văn bản gốc Luật 108/2025/QH15, Nghị định 252/2026/NĐ-CP, Quyết định 366/QĐ-BHXH.
