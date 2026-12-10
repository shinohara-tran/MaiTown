# 18. Máy chủ nhỏ trên Cloudflare Workers + D1

Ngày: 10/12/2026

## Quyết định

- Máy chủ ở `server/` chạy trên **Cloudflare Workers**. Database là **D1** (SQLite), triển khai từ GitHub bằng Workers Builds. Cách triển khai: `server/README.md`.
- **Web Push không dùng thư viện.** Phần mã hoá aes128gcm (RFC 8291) và chữ ký VAPID (RFC 8292) chỉ dùng WebCrypto, khoảng 80 dòng trong `server/src/push.ts`. Gói `web-push` cần Node, không chạy trên Workers. Test giải mã lại bằng `http_ece`, một cài đặt độc lập do tác giả RFC 8188 viết.
- **Máy chủ tự kéo dữ liệu.** Mỗi giờ máy chủ đọc `latest.json` trên nhánh `data`; thấy phiên bản mới thì đọc `changes-<ngày>.json` và gửi thông báo. Pipeline chạy trên máy Hoàng, nên không cần nhớ gọi máy chủ. `POST /api/internal/changes` vẫn có để gửi ngay.
- **`/api/config` thay `/api/vapid-public-key`.** Web cần cả khoá VAPID lẫn site key Turnstile. Gom vào một đường dẫn thì web không phải build lại khi đổi khoá.
- Web chỉ bật các tính năng máy chủ khi lúc build có `VITE_API_URL` (biến `API_URL` của repo). Không có biến này thì web chạy như cũ: theo dõi chỉ trên máy, báo sai mở issue GitHub.
- Trang `/admin` dùng Basic Auth với `ADMIN_PASSWORD`, so sánh thời gian cố định. Nút quyết định kiểm tra header `Origin` để chặn gửi chéo trang. Mọi chữ người dùng gửi được thoát HTML.

## Vì sao

- Gói miễn phí của Workers và D1 đủ cho giai đoạn 1, có HTTPS, không phải lo ổ đĩa giữ SQLite (mục 16 câu 4).
- Bạn đã nối Cloudflare với GitHub, nên mỗi lần push là deploy.

## Giới hạn đã biết

- Giới hạn tần suất đếm trong bộ nhớ của từng isolate, nên thực tế lỏng hơn con số đặt ra. Đủ để chặn spam thô. Nếu bị tấn công thật thì chuyển sang Rate Limiting binding của Cloudflare.
- Thông báo trễ tối đa 1 giờ sau khi đẩy dữ liệu lên nhánh `data`, trừ khi gọi `/api/internal/changes`.
- Chưa thử gửi tới dịch vụ push thật (FCM, Mozilla, Apple). Mới thử với một máy nhận giả trên máy cục bộ: nhận đúng 1 thông báo đã mã hoá, có chữ ký VAPID, và chỉ người theo dõi nơi thay đổi mới nhận.
