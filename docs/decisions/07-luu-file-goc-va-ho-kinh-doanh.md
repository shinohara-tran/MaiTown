# 07. Lưu file gốc của nguồn, và dòng hộ kinh doanh mang tên người

*Ngày: 03/12/2026. Trạng thái: đã chốt. Bổ sung cho `docs/decisions/03`.*

## Bối cảnh

- Trang BHXH Hà Nội chỉ giữ bản danh sách mới nhất (`docs/nguon-du-lieu.md`, S4). Không tự lưu thì mất lịch sử cho ca kiểm tra ngược.
- Danh sách có nhiều dòng **hộ kinh doanh** đặt tên theo chủ hộ (ví dụ "Chủ Hộ kinh doanh <tên người>"). Đó là tên một cá nhân.

## Quyết định

1. `fetch()` lưu mỗi file gốc tải về vào `data/raw/<nguồn>/<16 ký tự đầu sha256>.pdf`, kèm file `.json` (link nguồn, trang danh sách, thời điểm tải, sha256). Trùng hash thì không lưu lại.
2. `data/raw/` **không commit vào repo công khai**, kể cả nhánh `data`. Lý do: đăng lại nguyên file là phát tán lại tên các cá nhân chủ hộ, trái với README mục 4.2.2. File gốc lưu ở nơi riêng tư (repo riêng tư hoặc kho lưu trữ riêng của Hoàng; chốt khi dựng workflow chạy đêm).
3. Pipeline đọc **toàn bộ** danh sách (để kiểm tra đủ dòng), nhưng chỉ **xuất** những dòng đã ghép được với một pháp nhân đang có nhà trong Phố Mai. Danh sách đầy đủ đã đọc không bao giờ nằm trong `data/published/`.
4. Hộ kinh doanh chỉ được ghép khi có bằng chứng đủ mạnh như mọi pháp nhân khác (`GIAI-DOAN-1.md` mục 8). Không ghép theo tên người.

## Hệ quả

- Ca kiểm tra ngược chỉ có dữ liệu từ bản tháng 10/2026 trở đi, trừ khi tìm được bản cũ (Wayback Machine, ItemID cũ). Ghi trung thực trong báo cáo.
- Đọc cả file bản 10/2026 mất khoảng 34 phút trên máy của Hoàng (PyMuPDF `find_tables`, 1.748 trang, 19.218 dòng, STT liền mạch). GitHub Actions cho mỗi job tối đa 6 giờ. Chấp nhận được vì file chỉ đổi mỗi tháng: workflow đêm chỉ đọc lại khi hash đổi.
