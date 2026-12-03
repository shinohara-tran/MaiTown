# 03. Dữ liệu xuất nằm ở nhánh `data`

*Ngày: 03/12/2026. Trạng thái: đã chốt. Chốt phương án còn bỏ ngỏ trong `GIAI-DOAN-1.md` mục 9.2 và README mục 6.1.*

## Quyết định

- Pipeline chạy mỗi đêm commit `data/published/` vào nhánh **`data`**, không commit vào `main`.
- `main` chỉ chứa code, tài liệu, `pipeline/manual/*.csv` (dữ liệu nhập tay, có nguồn) và `data/fixtures/`.
- Workflow đưa web lên Pages: build web từ `main`, checkout nhánh `data`, chép `data/published/` vào thư mục build.
- Nhánh `data` giữ tối đa **30 thư mục phiên bản** gần nhất trong cây file. Bản cũ hơn vẫn còn trong lịch sử git của nhánh `data`, đủ cho ca kiểm tra ngược.
- Xem lại quyết định này nếu repo vượt 500 MB.

## Vì sao

- Commit dữ liệu mỗi đêm vào `main` làm lịch sử code lẫn với hàng trăm commit dữ liệu, khó đọc và khó review.
- Tách nhánh giúp CI của code không chạy lại mỗi khi chỉ có dữ liệu đổi.
- Không cần dịch vụ lưu trữ ngoài; vẫn giữ tinh thần "không cần database cho phần đọc".
