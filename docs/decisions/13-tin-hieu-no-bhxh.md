# 13. Tín hiệu nợ BHXH: ghép theo tên trùng khớp hoàn toàn

*Ngày: 10/12/2026. Trạng thái: đã chốt cho bản đầu. Code: `pipeline/signals.py`, `pipeline/run.py`.*

## Quyết định

- Danh sách nợ BHXH Hà Nội (S4) không có mã số thuế. Dòng chỉ được gắn vào một pháp nhân khi **tên đơn vị trùng khớp hoàn toàn** với tên đăng ký, sau khi bỏ dấu, viết thường và mở các viết tắt `CTCP`, `Cty`, `CP`, `TCT`.
- Không ghép gần đúng. Hai pháp nhân cùng tên thì không ghép dòng nào.
- Chi nhánh ("… - Chi nhánh Hà Nội") là đơn vị khác, không gắn vào công ty mẹ.
- Mỗi dòng ghép được thành một `Signal`:
  - `type = social_insurance_debt_listed`, `severity = red`;
  - `published_at` = ngày lấy số liệu ghi trên file (không có thì ngày "tính đến hết");
  - `expires_at` = `published_at` + 365 ngày (luật 🔴 ở `GIAI-DOAN-1.md` mục 7.1: công bố trong 12 tháng qua);
  - `source_url` = link file PDF trên cổng BHXH Hà Nội + `#page=<trang>`.
- Dòng không ghép được bị bỏ, không xuất ra (`docs/decisions/07`).
- Tải hoặc đọc S4 lỗi (mạng, trang đổi cấu trúc, file thiếu dòng) thì dùng lại tín hiệu của phiên bản trước. Chưa có phiên bản trước thì **dừng**, không xuất.

## Vì sao

Đọc thử file tháng 10/2026 thấy hơn 20 đơn vị có chữ "Hòa Phát" trong tên ("Công ty TNHH Thiết bị Hòa Phát", "Công ty cổ phần in Hòa Phát"…), không đơn vị nào là Công ty Cổ phần Tập đoàn Hòa Phát. Ghép gần đúng sẽ gắn cảnh báo đỏ cho một doanh nghiệp không liên quan.

Xuất bản mới mà thiếu tín hiệu thì doanh nghiệp đang nợ sẽ hiện 🟢. Dừng còn hơn hiện sai.

## Đổi lại

- Bỏ sót khi tên trên danh sách BHXH viết khác tên đăng ký (sai chính tả, tên cũ). Bổ sung sau bằng file ghép tay theo mã đơn vị BHXH, giống `place_matches.csv`, nếu gặp ca thật.
- Đọc cả file mất khoảng 30 phút mỗi lần chạy.
- `detected_at` là ngày pipeline thấy tín hiệu lần đầu, giữ từ phiên bản trước (`pipeline/changes.py`).
