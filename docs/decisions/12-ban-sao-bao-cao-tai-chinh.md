# 12. Dùng bản sao báo cáo tài chính khi không có link chính thức

*Ngày: 08/12/2026. Trạng thái: đã chốt. Nới quy tắc "nguồn chính thức" ở `docs/nguon-du-lieu.md` (S5) cho báo cáo năm 2025. Danh sách nguồn từng công ty: `docs/nguon-bctc-2025.csv`.*

## Quyết định

1. **Ưu tiên link chính thức**: file công ty đăng trên trang quan hệ cổ đông, HOSE hoặc HNX.
2. **Không có link chính thức công khai** (trang công ty chặn, lỗi, hoặc không đăng) thì được dùng **bản sao** trên trang dữ liệu tài chính (Vietstock, 24hmoney, CafeF…), với điều kiện đã kiểm tra bản sao **đúng là** báo cáo đó:
   - có chữ ký số của chính công ty, hoặc bìa / ý kiến kiểm toán ghi đúng tên công ty, năm 2025, hợp nhất (hoặc riêng nếu không có công ty con), đã kiểm toán;
   - trong file có đủ các bảng (cân đối kế toán, kết quả kinh doanh, lưu chuyển tiền tệ), không chỉ là văn bản công bố thông tin.
3. Dòng lấy từ bản sao ghi rõ ở `source_name`, ví dụ `BCTC hợp nhất kiểm toán 2025 - DXG (bản sao trên 24hmoney)`. Web hiển thị đúng chữ đó, người dùng biết đây là bản sao.
4. Có link chính thức sau này thì thay link, kiểm tra lại số trang.
5. **6 công ty để sương mù** trong bản đầu: BHN, DBC, MCH, MSN, MCM, VCF. Không lấy được link kiểm chứng được (bản scan, chưa đọc được bìa, trang công ty không vào được). Không nhập `financials.csv` cho các công ty này. Vẫn nhập `entity_facts.csv` nếu có nguồn.

Phạm vi "nhà đầy đủ" của bản đầu vì vậy là **44 công ty** (quyết định 08 ghi 50).

## Vì sao

Nhiều công ty không công khai file trên trang của mình, hoặc trang chặn truy cập tự động. Bỏ hết thì mất gần một phần tư số nhà. Bản sao có chữ ký số hoặc bìa kiểm toán đúng thì nội dung giống bản gốc, và ghi rõ "bản sao" giữ được tính minh bạch với người dùng.

## Đổi lại

Link bản sao có thể chết khi trang kia dọn file. File gốc đã lưu riêng ở `data/raw/bctc/` (không đẩy lên repo) để đối chiếu.
