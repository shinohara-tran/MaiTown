# 14. Đọc danh sách mã số thuế trạng thái 03, 06 (S2)

*Ngày: 10/12/2026. Trạng thái: đã chốt cho bản đầu. Code: `pipeline/sources/tax_status_list.py`, `pipeline/signals.py` (`apply_tax_status`), `pipeline/run.py`.*

## Quyết định

- **Bán tự động**, như `docs/nguon-du-lieu.md` mục S2 đề xuất. Mỗi đợt, Hoàng tải file PDF từ thư mục Drive công khai (qua mã QR trên hanoi.gdt.gov.vn) vào `data/raw/s2/`, rồi khai một dòng trong `pipeline/manual/s2_files.csv`:
  `file, status_code, tcs, data_as_of, source_url, source_name, published_at, checked_at`.
  - `source_url` là link xem file trên Drive. Bài trên cổng thuế không có file đính kèm, chỉ có mã QR trỏ tới Drive, nên link Drive là nơi duy nhất mở được đúng tài liệu. `source_name` ghi rõ đường đi: Drive công khai qua mã QR trên hanoi.gdt.gov.vn.
  - Pipeline đọc tiêu đề trang 1 để biết file là danh sách 03 hay 06, và dừng nếu khác `status_code` đã khai.
- Bộ đọc chỉ giữ **4 cột đầu**: STT, mã số thuế, tên, địa chỉ. Bốn cột "Thông tin cá nhân liên quan" (họ tên, chức danh, 4 số cuối giấy tờ, loại giấy tờ) bị bỏ ngay trong vòng lặp đọc, không vào đối tượng nào, không ghi ra file nào.
- Kiểm tra khi đọc: tiêu đề bảng đúng mẫu, STT liền mạch 1..N, mã số thuế đúng định dạng. Sai thì dừng cả lần chạy (file do Hoàng khai, lỗi là lỗi nhập).
- Ghép **theo mã số thuế**, chắc chắn. Pháp nhân có tên trong danh sách được gán `tax_status`:
  - 03 (ngừng hoạt động nhưng chưa hoàn thành thủ tục chấm dứt hiệu lực mã số thuế) → `closed`;
  - 06 (không hoạt động tại địa chỉ đã đăng ký) → `not_at_address`.
  Cả hai là điều kiện 🔴 ở `GIAI-DOAN-1.md` mục 7.1. `source_name` của giá trị ghi nguyên nghĩa của mã, kèm STT, để giao diện hiện đúng chữ của cơ quan thuế.
- **Không có tên trong danh sách không đổi gì**, không bao giờ suy ra `active`.
- `tax_status` nhập tay chỉ bị thay khi danh sách công bố sau ngày Hoàng kiểm tra giá trị đó.

## Vì sao

S2 là nguồn duy nhất trong bản đầu có mã số thuế, nên ghép chắc, không có rủi ro gán nhầm như S4. Thư mục Drive mỗi Thuế cơ sở đóng gói một kiểu (PDF rời, tách 03/06, file nén), nên chưa viết script tự đi cây thư mục cho tới khi định dạng ổn định qua 2–3 đợt.

Đọc thử file "Công khai 06_T11.pdf" của Thuế cơ sở 1 (đợt 25/11/2026): 73 trang, 1.513 dòng, STT liền mạch, mọi mã số thuế hợp lệ, mất khoảng 2 phút 20 giây.

## Đổi lại

- File S2 chỉ có trên máy Hoàng (`data/raw/` không lên repo công khai vì có tên người). Chạy pipeline ở nơi khác cần có file, tức là cần nơi lưu file gốc riêng tư cho workflow chạy hằng đêm. Việc này chưa làm.
- Mã 03 gán là `closed` dù thủ tục chấm dứt chưa xong. Giao diện phải hiện câu gốc trong `source_name`, không hiện chữ "đã đóng cửa".
