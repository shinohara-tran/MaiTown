# 09. Định dạng dữ liệu nhập tay: mỗi dòng một giá trị, kèm nguồn riêng

*Ngày: 03/12/2026. Trạng thái: đã chốt. Thay cho `pipeline/manual/entities.csv` ở `GIAI-DOAN-1.md` mục 5 và 9.*

## Quyết định

- `pipeline/manual/entity_facts.csv`: `tax_id, field, value, source_url, source_name, published_at, checked_at`. Mỗi dòng là **một** trường của **một** pháp nhân.
  - `field` chỉ nhận: `legal_name`, `founded_on`, `registered_address`, `tax_status`, `entity_type`, `stock_ticker`. Trường khác (ví dụ tên người đại diện, số điện thoại) là **lỗi**, dừng cả lần chạy.
  - `founded_on` là **ngày đăng ký lần đầu** ghi trên giấy chứng nhận đăng ký doanh nghiệp của mã số thuế đó, không phải ngày thành lập trong lịch sử công ty. Ví dụ công ty cổ phần hoá từ doanh nghiệp nhà nước: lấy ngày đăng ký lần đầu của công ty cổ phần. Nguồn: cổng đăng ký doanh nghiệp quốc gia, hoặc mục "Thông tin chung" trong báo cáo tài chính.
- `pipeline/manual/financials.csv`: `tax_id, period, report_type, consolidated, metric, value_vnd, source_url, source_name, published_at, checked_at`. Mỗi dòng là một chỉ tiêu. Đủ 12 chỉ tiêu (`pipeline/models.py`, `FINANCIAL_METRICS`) mới thành một kỳ báo cáo.
- **Số trang** ghi thẳng vào link: `https://.../bao-cao.pdf#page=12`. Trình duyệt mở đúng trang, không cần thêm cột.
- Mọi lỗi được gom lại, in kèm `tên file:số dòng`, rồi dừng (`pipeline/run.py` trả mã 1, không xuất).

## Vì sao

Mỗi trường của một pháp nhân đến từ một nguồn khác nhau (tên từ cổng đăng ký doanh nghiệp, tình trạng thuế từ danh sách 03/06, số liệu từ trang 12 của báo cáo). Một dòng mỗi pháp nhân thì chỉ ghi được một nguồn. Dạng dài giữ đúng nguyên tắc "mỗi con số một nguồn" (README mục 4.1.2) mà không cần nhiều cột nguồn.

## Đổi lại

File dài hơn, khó đọc bằng mắt hơn. Nếu nhập tay thấy chậm, có thể làm một trang nhập liệu nhỏ sau.
