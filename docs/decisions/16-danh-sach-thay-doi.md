# 16. Định dạng `changes-<ngày>.json`

*Ngày: 10/12/2026. Trạng thái: đã chốt cho bản đầu. Code: `pipeline/changes.py`, `pipeline/export.py`. Bổ sung cho `GIAI-DOAN-1.md` mục 6.6 và mục 9 bước 6.*

## Quyết định

- Mỗi lần xuất ghi `data/published/changes-<ngày>.json`, **trước** `latest.json`:

```json
{
  "version": "v2026-12-10",
  "changes": [
    {"id": "osm-node-123", "kind": "level_changed", "from": "green", "to": "red", "summary_vi": "Mức cảnh báo đổi từ … sang …."},
    {"id": "mst-0100000001", "kind": "new_signal", "signal_id": "si-…", "severity": "red", "summary_vi": "…", "source_url": "…#page=4"}
  ]
}
```

- `id` là id mà người dùng theo dõi: id cơ sở (`osm-…`, `manual-…`) hoặc id pháp nhân (`mst-…`). Máy chủ chỉ cần tra đăng ký theo `id`.
- Chỉ ghi hai loại:
  - `level_changed`: mức cảnh báo khác phiên bản trước. Nơi mới xuất hiện không tính.
  - `new_signal`: tín hiệu có `id` chưa có ở phiên bản trước. Ghi cho pháp nhân **và** cho từng cơ sở đã ghép chắc với pháp nhân đó, vì người dùng theo dõi biển hiệu chứ không theo dõi công ty.
- Lần chạy đầu (chưa có phiên bản trước): danh sách rỗng, để không gửi thông báo hàng loạt.
- `detected_at` của tín hiệu giữ ngày của phiên bản trước nếu tín hiệu đã có.

## Vì sao

Thông báo chỉ có ích khi có điều mới. Mỗi mục mang sẵn câu tóm tắt và link nguồn, máy chủ gửi được ngay mà không phải đọc lại dữ liệu.

## Đổi lại

Chạy lại trong cùng một ngày thì `changes-<ngày>.json` bị ghi đè bằng thay đổi so với lần chạy trước đó trong ngày. Workflow chạy mỗi đêm một lần nên chưa cần gộp.
