# 15. Luật cảnh báo và độ phủ: bản đầu

*Ngày: 10/12/2026. Trạng thái: đã chốt cho bản đầu. Code: `pipeline/alerts.py`, ngưỡng ở `pipeline/rules.toml`.*

## Quyết định

- Ngưỡng và trọng số nằm ở `pipeline/rules.toml`, không phải `rules.yaml` như `GIAI-DOAN-1.md` mục 7 viết. Python 3.11 đọc TOML bằng `tomllib` có sẵn, không phải thêm thư viện YAML. File vẫn đọc và sửa tay được.
- Mỗi `Entity` và `Place` có thêm `alert`:
  - `level`: `red`, `yellow`, `green`;
  - `reasons`: mỗi luật kích hoạt là một dòng (`code`, `level`, `text_vi`, `on`, `source_url`, `source_name`), đúng yêu cầu "mỗi dòng có ngày và [Nguồn]" ở mục 7.2;
  - `data_coverage`: 0–1, quyết định độ dày sương mù.
- Luật đã làm:

| Mức | Luật (`code`) | Điều kiện |
| --- | --- | --- |
| 🔴 | `si_debt_listed`, `tax_debt_listed` | Tín hiệu nợ BHXH / nợ thuế công bố trong 365 ngày và chưa hết hiệu lực |
| 🔴 | `tax_status` | `tax_status` là `suspended`, `not_at_address` hoặc `closed` |
| 🟡 | `young_entity` | Đăng ký lần đầu chưa đủ 365 ngày |
| 🟡 | `data_stale` | Tình trạng mã số thuế kiểm tra lần cuối hơn 90 ngày trước |
| 🟡 | `entity_not_identified` | Cơ sở chưa ghép chắc được pháp nhân (kể cả khi chỉ có ứng viên) |
| 🟡 | `low_coverage` | Độ phủ dưới 0,40. Không thêm khi đã có `entity_not_identified` (`docs/decisions/05`) |

- Độ phủ (mục 8.3): đã ghép 0,30 · tình trạng mã số thuế còn mới (≤ 90 ngày) 0,20 · ngày thành lập 0,10 · đã kiểm tra danh sách nợ thuế 0,15 · đã kiểm tra danh sách nợ BHXH 0,15 · có báo cáo tài chính (niêm yết) 0,10.
  - "Đã kiểm tra nợ BHXH" chỉ tính cho pháp nhân **có trụ sở ở Hà Nội**, vì danh sách là của BHXH Hà Nội. Công ty ở TP Hồ Chí Minh không có tên trong danh sách Hà Nội không có nghĩa là đã được kiểm tra.
  - Cơ sở chưa ghép được pháp nhân: độ phủ 0.
- Cơ sở đã ghép lấy lý do và độ phủ của pháp nhân.

## Chưa làm

- Luật tin tức (đóng cửa chi nhánh, nợ lương, tranh chấp với hội viên) và nợ thuế (S3): chưa có nguồn. Code đã nhận `tax_debt_listed` khi có.
- Khi S4 lỗi và dùng lại tín hiệu cũ, chưa biết ngày số liệu cũ nên độ phủ không tính "đã kiểm tra nợ BHXH". Sương mù dày hơn thực tế, không bao giờ mỏng hơn.

## Vì sao

Giữ đúng bảng luật mục 7.1, chỉ đổi định dạng file cấu hình. Tính "đã kiểm tra" theo phạm vi địa lý của danh sách để độ phủ không cao hơn thực tế: độ phủ cao làm sương mù mỏng đi, người dùng sẽ tin nhiều hơn mức dữ liệu cho phép.

## Kết quả với dữ liệu hiện có

12 công ty đã nhập đều 🟢, độ phủ 0,40 (đã ghép 0,30 + báo cáo tài chính 0,10). Nhập `tax_status` và `founded_on` sẽ nâng lên 0,70, và 0,85 với công ty có trụ sở ở Hà Nội.
