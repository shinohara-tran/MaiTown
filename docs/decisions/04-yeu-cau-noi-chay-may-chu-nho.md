# 04. Yêu cầu bắt buộc với nơi chạy máy chủ nhỏ

*Ngày: 03/12/2026. Trạng thái: đã chốt yêu cầu. Dịch vụ cụ thể chọn ở tuần 5 (`GIAI-DOAN-1.md` mục 17, câu 4).*

## Quyết định

Nơi chạy máy chủ nhỏ phải có **ổ đĩa giữ được dữ liệu qua các lần khởi động lại** cho file SQLite. Nếu dịch vụ không có, dùng một database ngoài có gói miễn phí thay cho SQLite, giữ nguyên hai bảng ở mục 12.3.

Ngoài ra phải có: HTTPS (Web Push và trang `/admin` cần), biến môi trường bí mật (khoá VAPID, khoá pipeline, mật khẩu duyệt), và cho phép một tác vụ nền gửi thông báo.

## Vì sao

Nhiều gói miễn phí dùng ổ đĩa tạm: máy chủ ngủ hoặc triển khai lại là mất file. Với Phố Mai, mất bảng `subscriptions` nghĩa là người dùng đã bật theo dõi **im lặng không còn được báo**, đúng vào lúc họ cần nhất. Bản trên máy (localStorage) vẫn còn nhưng máy chủ không biết gửi cho ai.

## Kiểm tra khi chọn

- Triển khai lại → đăng ký theo dõi cũ còn nguyên.
- Máy chủ ngủ rồi thức → còn nguyên.
- Ghi vào trang "Nguồn và phương pháp": dữ liệu máy chủ nằm ở đâu.
