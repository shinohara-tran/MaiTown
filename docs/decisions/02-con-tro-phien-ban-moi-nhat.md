# 02. Con trỏ "phiên bản mới nhất" là file JSON, không phải symlink

*Ngày: 03/12/2026. Trạng thái: đã chốt. Thay cho dòng `latest -> v...` trong `GIAI-DOAN-1.md` mục 6.6.*

## Quyết định

`data/published/latest.json`:

```json
{ "version": "v2026-12-03", "manifest": "v2026-12-03/manifest.json" }
```

Web tải `latest.json` trước, rồi tải `manifest.json` của phiên bản đó.

## Vì sao

- Symlink trên Windows cần quyền đặc biệt hoặc chế độ nhà phát triển; git trên Windows mặc định lưu nó thành file chữ.
- GitHub Pages không đảm bảo đi theo symlink.
- Một file JSON nhỏ chạy giống nhau ở mọi nơi, và đổi phiên bản chỉ là ghi một file (nguyên tử hơn đổi symlink).

## Hệ quả

- Web nên tải `latest.json` với `cache: "no-cache"`; các file trong thư mục phiên bản không đổi sau khi xuất nên cache lâu được.
