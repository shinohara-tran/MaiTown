# Kết quả đối chiếu số liệu báo cáo tài chính

Sinh bởi `python -m pipeline.verify_financials`. Mỗi con số trong `pipeline/manual/financials.csv` được tìm trên đúng trang PDF mà link nguồn dẫn tới.

- **Tự động:** tìm số trong chữ của trang. Chỉ tin được với PDF có chữ gốc; phần lớn báo cáo là bản scan, có file kèm chữ OCR sai số.
- **So tay:** với số không tự khớp, đọc ảnh trang và ghi kết quả vào `pipeline/manual/financials_checked.csv`. Kết quả so tay mất hiệu lực khi giá trị trong `financials.csv` đổi.
- So với file gốc lưu ở `data/raw/bctc/` (không đưa lên GitHub). Số trang giả định file gốc giống file ở link nguồn.

Tổng 144 con số: Khớp 6; Khớp (so tay 2026-12-10) 138.

| Công ty | Chỉ tiêu | Trang | Giá trị (đồng) | Kết quả |
| --- | --- | --- | ---: | --- |
| | | | | Mọi con số đều khớp |
