# 08. Phạm vi 50 công ty có "nhà đầy đủ"

*Ngày: 03/12/2026. Trạng thái: đã chốt theo danh sách Hoàng lập (`danh-sach-50-cong-ty.csv`). Trả lời `GIAI-DOAN-1.md` mục 17, câu 2.*

## Quyết định

1. **Không đưa ngân hàng, bảo hiểm, công ty chứng khoán** vào bản đầu. Báo cáo của các ngành này có cấu trúc khác (không có tài sản ngắn hạn / nợ ngắn hạn theo nghĩa thông thường, "nợ" chủ yếu là tiền gửi của khách). Ánh xạ sang móng / thân nhà sẽ dạy sai.
2. **Nhận cả công ty trên UPCoM** (QNS, VSN, VNZ, VGI, FOX, ACV, OIL…). Đây là "đăng ký giao dịch", không phải "niêm yết". Giao diện ghi đúng sàn, không gọi chung là "niêm yết".
3. Cột `vai_tro_tren_pho`: `day_kien_thuc` (nhà dạy cách đọc) và `ca_hoc_rui_ro` (HVN, NVL, HAG: nhà dùng để dạy dấu hiệu rủi ro). Lời giải thích cho nhóm `ca_hoc_rui_ro` chỉ mô tả số liệu có nguồn, không kết luận.
4. Cột `san_da_xac_minh` phải là `co (<ngày>)` cho cả 50 dòng trước khi xuất dữ liệu. Hiện còn nhiều dòng `chua`, và MCM, DBC còn `chua_ro` sàn.

5. **Kỳ báo cáo bản đầu: chỉ năm 2025, hợp nhất, đã kiểm toán** (`report_type = annual_audited`, `consolidated = true`). 12 chỉ tiêu × 50 công ty = 600 con số nhập tay (9 chỉ tiêu ở `GIAI-DOAN-1.md` mục 6.3, cộng phải thu, hàng tồn kho, tài sản cố định cho các tầng trong thân nhà ở mục 10.1). Báo cáo quý để sau, khi luồng nhập tay đã ổn. Công ty không có công ty con thì dùng báo cáo riêng, ghi `consolidated = false`.

## Vì sao

Mục tiêu của nhà đầy đủ là **dạy** đọc sức khoẻ tài chính. Những ngành mà hình khối chung sẽ hiểu sai thì để ngoài, hơn là thêm một bộ ánh xạ riêng ngay bản đầu.
