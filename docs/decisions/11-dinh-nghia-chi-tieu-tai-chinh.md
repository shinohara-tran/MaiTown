# 11. Định nghĩa 12 chỉ tiêu tài chính theo mã số trên báo cáo

*Ngày: 04/12/2026. Trạng thái: đã chốt. Bổ sung cho `GIAI-DOAN-1.md` mục 6.3 và quyết định 08.*

## Quyết định

Mỗi chỉ tiêu trong `pipeline/manual/financials.csv` lấy đúng **một dòng** có mã số trên báo cáo tài chính theo chế độ kế toán doanh nghiệp (Thông tư 200: mẫu B01, B02, B03, bản hợp nhất có hậu tố /HN). Lấy cột **cuối kỳ** (31/12/2025) hoặc **năm nay**, không lấy cột đầu năm hay năm trước.

| Chỉ tiêu | Báo cáo | Mã số | Tên dòng trên báo cáo |
| --- | --- | --- | --- |
| `total_assets` | Bảng cân đối kế toán | 270 | Tổng cộng tài sản |
| `total_liabilities` | Bảng cân đối kế toán | 300 | Nợ phải trả |
| `equity` | Bảng cân đối kế toán | 400 | Vốn chủ sở hữu (đã gồm lợi ích cổ đông không kiểm soát, mã 429) |
| `current_assets` | Bảng cân đối kế toán | 100 | Tài sản ngắn hạn |
| `cash` | Bảng cân đối kế toán | 110 | Tiền và các khoản tương đương tiền |
| `receivables` | Bảng cân đối kế toán | 130 | Các khoản phải thu ngắn hạn |
| `inventories` | Bảng cân đối kế toán | 140 | Hàng tồn kho (số thuần, đã trừ dự phòng) |
| `fixed_assets` | Bảng cân đối kế toán | 220 | Tài sản cố định (hữu hình + thuê tài chính + vô hình). **Không** cộng xây dựng cơ bản dở dang |
| `current_liabilities` | Bảng cân đối kế toán | 310 | Nợ ngắn hạn |
| `revenue` | Báo cáo kết quả kinh doanh | 10 | Doanh thu thuần về bán hàng và cung cấp dịch vụ |
| `net_income` | Báo cáo kết quả kinh doanh | 60 | Lợi nhuận sau thuế thu nhập doanh nghiệp (cả tập đoàn, **không** lấy mã 61 phần công ty mẹ) |
| `operating_cash_flow` | Báo cáo lưu chuyển tiền tệ | 20 | Lưu chuyển tiền thuần từ hoạt động kinh doanh |

- Số âm (lỗ, dòng tiền âm) ghi dấu trừ: `-1234567`. Báo cáo in trong ngoặc `(1.234.567)` cũng là số âm.
- `value_vnd` luôn là **đồng**. Báo cáo in theo triệu đồng (VIC, VHM, VRE, VPL năm 2025) hay nghìn đồng (HAG) thì nhân về đồng khi nhập; link vẫn trỏ trang gốc. Xem "Đơn vị tính" ở đầu mỗi bảng trước khi chép.
- Năm tài chính không theo năm dương lịch vẫn ghi `period` = `2025`, ngày kết thúc ghi trong `source_name`: CTD kết thúc 30/6/2025, HSG 30/9/2025, CMG 31/3/2026.
- Báo cáo tổng hợp hoặc báo cáo riêng (không phải hợp nhất) ghi `consolidated` = `false`, `source_name` ghi đúng loại báo cáo. Năm 2025: ACV, RAL (tổng hợp), VSN, DHG, IMP (riêng; bìa ghi mẫu B 01-DN, không phải B 01-DN/HN).
- `source_url` trỏ đúng trang có dòng đó (`#page=`). Trang của PDF là trang trong trình xem, không phải số in ở chân trang.
- Công ty không theo mẫu trên (ngân hàng, bảo hiểm, chứng khoán) đã bị loại ở quyết định 08.

## Vì sao

Cùng một chữ "lợi nhuận" hay "phải thu" có thể là hai dòng khác nhau trên báo cáo. Nếu mỗi công ty lấy một kiểu, so sánh giữa các nhà trên phố sẽ sai mà không ai phát hiện. Ghi mã số giúp người nhập và người kiểm tra lấy cùng một dòng.

- `equity` mã 400 đã gồm phần cổ đông không kiểm soát, nên `net_income` lấy mã 60 (cả tập đoàn) để hai số cùng phạm vi.
- `receivables`, `inventories`, `cash` đều nằm trong tài sản ngắn hạn (mã 100). Phải thu dài hạn, xây dựng dở dang và các khoản khác rơi vào tầng "tài sản khác" (tổng trừ các tầng, mục 10.1).
- Kiểm tra nhanh khi nhập: `current_liabilities` ≤ `total_liabilities`, và `cash` + `receivables` + `inventories` ≤ `current_assets`. Nợ ngắn hạn bằng đúng nợ phải trả là hợp lệ khi báo cáo không có dòng 330 (Nợ dài hạn), ví dụ MWG năm 2025. Có dòng 330 mà vẫn bằng nhau thì là chép nhầm dòng 300 vào ô 310.
