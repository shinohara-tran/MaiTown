# Giai đoạn 2: Nhà cá nhân riêng tư

*Thuộc dự án Phố Mai. Đọc `README.md` trước. Chỉ bắt đầu khi giai đoạn 1 đạt "Định nghĩa hoàn thành". Cập nhật 03/12/2026.*

> Giai đoạn này thuộc nhánh "phát triển ứng dụng tài chính hỗ trợ quản lý cá nhân" của đề tài số 10. Nó **tái dùng bộ máy của HeyMai** thay vì viết lại.

---

## 1. Mục tiêu

Mỗi người dùng có **một ngôi nhà của riêng mình** trong thành phố:

1. Nhà được dựng từ **dữ liệu tài chính của chính họ**, theo cùng "ngôn ngữ hình khối" với tòa nhà doanh nghiệp ở giai đoạn 1 (móng là nợ, thân là tài sản, đèn là dòng tiền…). Nhờ vậy người dùng hiểu tài chính của mình bằng chính thứ họ đã học khi xem các công ty.
2. **Dữ liệu chỉ nằm trên máy người dùng.** Không ai khác thấy, kể cả chủ dự án.
3. Nối thẳng với giai đoạn 1 qua **"tài sản treo"**: các khoản đã trả trước mà chưa dùng hết. Khi nơi nhận tiền có tín hiệu xấu, ngôi nhà cho thấy người dùng **có thể mất bao nhiêu**.

## 2. Ngoài phạm vi (không làm)

- Gửi dữ liệu tài chính cá nhân lên máy chủ, dù chỉ để xử lý tạm thời.
- So sánh nhà mình với nhà người khác, bảng xếp hạng.
- Chấm điểm tín dụng, "điểm uy tín" cá nhân.
- Tự động lấy giao dịch từ ngân hàng (cần pháp nhân và hợp đồng với ngân hàng, giống lý do của HeyMai).
- Đồng bộ nhiều máy (cân nhắc ở giai đoạn sau, chỉ khi có mã hoá đầu cuối).
- Lời khuyên đầu tư.

---

## 3. Quan hệ với HeyMai

HeyMai đã có (xem tài liệu tiến trình HeyMai):

- Bộ đọc sao kê ngân hàng và ví (MB Bank, BIDV, Techcombank, MoMo thật; Vietcombank, Techcombank, MoMo mô phỏng).
- Ghép cặp tiền tự chuyển giữa các ví.
- Phân loại giao dịch, quy tắc người dùng dạy.
- Nhận ra khoản định kỳ và đổi giá.
- Lưu dữ liệu trong trình duyệt (localStorage, IndexedDB).

### 3.1 Ba cách nối (chọn ở đầu giai đoạn 2, ghi vào `docs/decisions/`)

| Cách | Mô tả | Được | Mất |
| --- | --- | --- | --- |
| **(a) Xuất / nhập file** | HeyMai thêm nút "Xuất sang Phố Mai" ra một file JSON tóm tắt (số dư theo ví, nợ, dòng tiền tháng, khoản định kỳ). Người dùng mở file đó trong Phố Mai | Hai sản phẩm độc lập, đơn giản, không chạm máy chủ | Người dùng phải thao tác tay mỗi lần cập nhật |
| **(b) Đọc sao kê ngay trong trình duyệt** | Đóng gói phần đọc sao kê của `vnfin` chạy bằng Pyodide (Python trong trình duyệt), hoặc viết lại phần cần thiết bằng TypeScript | Không cần HeyMai, không có máy chủ | Pyodide nặng (vài MB); viết lại tốn công và có thể lệch kết quả với `vnfin` |
| **(c) Cùng một app** | Phố Mai trở thành một khu trong HeyMai, hoặc ngược lại | Trải nghiệm liền mạch | Hai dự án dính chặt; giao diện và thương hiệu phải thống nhất lại |

**Đề xuất:** bắt đầu bằng **(a)** vì nhanh và giữ nguyên tắc "dữ liệu không rời máy". Cân nhắc (b) sau. HeyMai cũng có việc "đọc sao kê ngay trong trình duyệt (Pyodide)" trong danh sách chưa làm, nên (b) có thể làm chung cho cả hai.

### 3.2 Định dạng file trao đổi (cách a)

```json
{
  "format": "pho-mai.personal.v1",
  "generated_at": "2026-12-03T20:00:00+07:00",
  "generator": "HeyMai x.y.z",
  "currency": "VND",
  "accounts": [
    { "id": "a1", "label": "Ví chính", "kind": "bank|ewallet|cash|savings", "balance": 0, "as_of": "2026-12-01" }
  ],
  "liabilities": [
    { "id": "l1", "label": "Trả góp điện thoại", "kind": "installment|bnpl|loan|other", "remaining": 0, "monthly_payment": 0, "due_day": 15 }
  ],
  "monthly": [
    { "month": "2026-11", "income": 0, "spending": 0, "fixed": 0, "savings": 0 }
  ],
  "recurring": [
    { "label": "Netflix", "amount": 0, "period_days": 30, "next_date": "2026-12-10" }
  ]
}
```

- Chỉ số tổng, không có từng giao dịch, không có tên người nhận, không có số tài khoản.
- Phố Mai kiểm tra định dạng bằng schema trước khi nhận, báo lỗi dễ hiểu nếu sai.
- Test chỉ dùng file giả.

---

## 4. Ngôi nhà cá nhân

### 4.1 Ánh xạ số liệu sang hình khối

Cùng ngôn ngữ với tòa nhà doanh nghiệp ở giai đoạn 1, đổi tên cho đời thường:

| Thành phần | Số liệu cá nhân | Lời giải thích |
| --- | --- | --- |
| Thân nhà | Tổng tài sản: tiền các ví, tiết kiệm, **tài sản treo** | "Những gì bạn đang có" |
| Tầng riêng màu khác | Tài sản treo (khoản trả trước chưa dùng hết) | "Tiền bạn đã gửi gắm ở nơi khác" |
| Móng | Nợ: trả góp, ví trả sau, vay | "Những khoản bạn còn phải trả" |
| Vết nứt móng | Tổng trả nợ hằng tháng vượt một tỷ lệ thu nhập (ngưỡng ghi trong `docs/decisions/`) | "Nợ đang chiếm nhiều thu nhập" |
| Đèn mái | Dòng tiền tháng gần nhất (thu − chi) | Sáng khi dư, tắt khi thiếu |
| Cửa sổ | Số tháng có thể sống nếu mất thu nhập (tiền mặt + tiết kiệm ÷ chi tiêu thiết yếu) | Mỗi cửa sổ sáng là một tháng |
| Sương mù | Dữ liệu cũ (lần cập nhật cuối > 30 ngày) | "Lâu rồi bạn chưa cập nhật" |

Ngôi nhà **không có biển cảnh báo đỏ** kiểu doanh nghiệp. Thay vào đó là các **nhắc nhẹ** (mục 4.3). Ngôn ngữ không phán xét.

### 4.2 Tài sản treo

Đây là phần **nối giai đoạn 1 với giai đoạn 2**, và là phần mới nhất của sản phẩm.

- Người dùng thêm một khoản trả trước: chọn nơi (tìm trong thành phố, liên kết với `place_id` của giai đoạn 1, hoặc nhập tên tự do), số tiền đã trả, ngày trả, thời hạn (ngày hết hạn hoặc số buổi), số đã dùng.
- App tính **giá trị còn lại**:
  - Theo thời gian: `số tiền × (ngày còn lại ÷ tổng số ngày)`.
  - Theo buổi: `số tiền × (buổi còn lại ÷ tổng số buổi)`.
  - Người dùng có thể sửa tay.
- Mỗi khoản hiện như một **sợi dây** nối từ nhà người dùng tới tòa nhà nơi nhận tiền trong thành phố. Màu sợi dây theo mức cảnh báo của nơi đó.
- Khi nơi đó chuyển sang 🟡 hoặc 🔴 (dữ liệu của giai đoạn 1): sợi dây đổi màu, và có dòng **"Nếu nơi này ngừng hoạt động, bạn có thể mất khoảng X đồng"**, kèm thẻ "Việc nên làm" của giai đoạn 1.
- Khi đăng ký theo dõi ở giai đoạn 1, chỉ `place_id` được gửi lên máy chủ. **Số tiền tài sản treo không bao giờ rời máy.**

### 4.3 Nhắc nhẹ

Tính trên máy, hiện trong nhà, có thể tắt từng loại:

- Tài sản treo lớn hơn một tỷ lệ tiền mặt (ví dụ "Bạn đang có nhiều tiền trả trước hơn tiền trong ví").
- Có khoản trả trước ở nơi 🔴.
- Khoản trả góp sắp tới hạn trong 7 ngày.
- Dữ liệu đã cũ hơn 30 ngày.

**Không có** nhắc kiểu "bạn chi quá nhiều cho X" để tránh trùng vai trò HeyMai và tránh phán xét.

### 4.4 Tương tác và vui

- Nhà đổi diện mạo theo thời gian (cây quanh nhà lớn lên khi người dùng cập nhật đều đặn, giống tinh thần "chuỗi chốt sổ" của HeyMai: **thưởng cho thói quen nhìn tiền**, không phạt khi tiêu lố).
- Ảnh chia sẻ ngôi nhà **giấu hết số tiền** (HeyMai đã có cách làm tương tự).
- Không có bảng xếp hạng, không so với người khác.

---

## 5. Lưu trữ và bảo mật trên máy

| Việc | Cách làm |
| --- | --- |
| Nơi lưu | IndexedDB cho dữ liệu, localStorage cho cài đặt nhỏ |
| Khoá bằng mã PIN | Tuỳ chọn. Dẫn khoá bằng PBKDF2 hoặc Argon2 (bản WebAssembly) từ PIN, mã hoá AES-GCM qua WebCrypto. Quên PIN là mất dữ liệu; nói rõ trước khi bật |
| Sao lưu | Nút "Xuất bản sao lưu" ra file đã mã hoá; "Khôi phục từ bản sao lưu" |
| Xoá | Nút "Xoá toàn bộ dữ liệu nhà của tôi", hỏi xác nhận hai bước |
| Nhiều hồ sơ trên một máy | Như HeyMai, mỗi hồ sơ một bộ khoá riêng |
| Gửi đi | Không có đường gửi dữ liệu cá nhân lên máy chủ. Test tự động kiểm tra: mọi yêu cầu mạng từ trang nhà cá nhân chỉ được tới domain của dữ liệu công khai |

---

## 6. Màn hình mới

| Màn | Nội dung |
| --- | --- |
| **Nhà của tôi** | Ngôi nhà 3D, các sợi dây tài sản treo, nhắc nhẹ, nút cập nhật dữ liệu |
| **Nhập dữ liệu** | Mở file từ HeyMai, hoặc nhập tay nhanh (tài sản, nợ, thu chi tháng) |
| **Khoản trả trước** | Danh sách tài sản treo, thêm / sửa / đánh dấu đã dùng hết |
| **Riêng tư** | Giải thích dữ liệu nằm ở đâu, bật PIN, sao lưu, xoá |

Nhập tay phải đủ nhanh để người không dùng HeyMai vẫn có nhà trong 2 phút (5 ô: tiền đang có, tiết kiệm, nợ còn lại, thu nhập tháng, chi tiêu tháng).

---

## 7. Kiểm thử và đánh giá

| Loại | Nội dung | Mục tiêu |
| --- | --- | --- |
| Unit test | Tính giá trị còn lại của tài sản treo, ánh xạ hình khối, nhắc nhẹ, kiểm tra schema file trao đổi | Chạy trong CI |
| Bảo mật | Mã hoá / giải mã, sai PIN, khôi phục sao lưu; test "không có yêu cầu mạng mang dữ liệu cá nhân" | Chạy trong CI |
| Đối chiếu HeyMai | Cùng một bộ dữ liệu giả: số liệu trong nhà khớp số liệu HeyMai | Khớp 100% |
| Người dùng thử | 5 người: tạo nhà bằng nhập tay, thêm một khoản trả trước, giải thích lại "móng nhà của bạn nói gì" | Hiểu đúng ít nhất 4/5 người |
| Giao diện | Playwright: nhập file, nhập tay, tài sản treo đổi màu khi nơi nhận tiền đổi mức (dữ liệu giả) | Chạy trong CI |

---

## 8. Lịch làm đề xuất (4 tuần)

| Tuần | Việc |
| --- | --- |
| 1 | Chốt cách nối HeyMai (mục 3.1), định dạng file trao đổi, nút xuất bên HeyMai (sửa HeyMai chỉ khi Hoàng đồng ý) |
| 2 | Ngôi nhà cá nhân 3D, nhập tay nhanh, lưu trữ trên máy |
| 3 | Tài sản treo, sợi dây nối với thành phố, nhắc nhẹ |
| 4 | PIN và mã hoá, sao lưu, người dùng thử, sửa theo góp ý |

## 9. Định nghĩa hoàn thành

- [ ] Tạo được nhà từ file HeyMai và từ nhập tay.
- [ ] Tài sản treo liên kết với tòa nhà ở giai đoạn 1, đổi màu theo mức cảnh báo thật.
- [ ] Không có dữ liệu cá nhân nào rời máy (có test chứng minh).
- [ ] PIN, sao lưu, khôi phục, xoá hoạt động.
- [ ] 5 người dùng thử, có ghi chép.
- [ ] Ghi các quyết định vào `docs/decisions/`.

## 10. Rủi ro

| Rủi ro | Cách giảm |
| --- | --- |
| Người dùng nhập số tài sản treo sai | Cho sửa tay, hiện cách tính, không dùng số này cho bất kỳ việc gì ngoài máy họ |
| Quên PIN mất dữ liệu | Cảnh báo rõ trước khi bật, nhắc sao lưu |
| Trùng vai trò với HeyMai | Nhà cá nhân chỉ nhìn **tổng thể và tài sản treo**; chi tiêu hằng ngày để HeyMai lo |
| Pyodide quá nặng (nếu chọn cách b) | Giữ cách a làm mặc định |

## 11. Câu hỏi mở

1. Chọn cách nối HeyMai nào (a, b hay c).
2. ~~Linh vật~~ Đã chốt: dùng chung bé Mai của HeyMai (xem `README.md` mục 3.1). Còn mở: ngôi nhà cá nhân có cây mai riêng không, và cây mai đó đo cái gì (gợi ý: thói quen cập nhật dữ liệu, giống chuỗi chốt sổ của HeyMai, không đo số tiền).
3. Ngưỡng "vết nứt móng" và "nhắc tài sản treo" cụ thể (cần tham khảo tài liệu tài chính cá nhân có nguồn).
