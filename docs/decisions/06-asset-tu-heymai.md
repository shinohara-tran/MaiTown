# 06. Lấy asset bé Mai và hoa mai từ HeyMai

*Ngày: 03/12/2026. Trạng thái: đã chốt nguồn. Chép vào repo khi dựng web (tuần 4).*

## Nguồn đúng (bản mới nhất)

Bản HeyMai mới nhất nằm ở `F:\project cá nhân\mới\vn-finance-analyzer` (TIEN-TRINH cập nhật 01/12/2026). Bản ở `F:\project cá nhân\vn-finance-analyzer` là bản cũ (12/10/2026), không dùng.

| Cần gì | Lấy ở đâu |
| --- | --- |
| Bé Mai, sticker v3.1 (`.webp` 512px, ~50KB/ảnh, chung một khung) | `mới\vn-finance-analyzer\web\public\mascot\` |
| Quy tắc chuyển động của Mai | HeyMai `docs/decisions/13-chuyen-dong.md` và `web/src/motion.ts`: nảy khi hiện, chớp mắt, cúi khi tin xấu (không lắc, không đỏ), mọi chuyển động tự chạy dưới 5 giây, tắt khi "giảm chuyển động" |
| Logo, icon thương hiệu HeyMai | `mới\vn-finance-analyzer\web\public\brand\`, gói gốc `F:\project cá nhân\logo\` |
| Hoa, nụ, cành, cánh rơi (cho cây mai trước cửa và trang trí phố) | `F:\project cá nhân\mới\FINAMI_VUON_MAI_ASSETS_v1\` (PNG RGBA, có `manifest.json`) |
| Motif, icon, component SVG, CSS | `F:\project cá nhân\heym_ai_ui_art_kit_v1\` |

## Cảnh báo

- `F:\project cá nhân\finami_mascot_v3\README.txt` liệt kê tên file (`an-mung.png`, `chao-don.png`…) **không khớp** với file thật trong thư mục đó. Đừng dựa vào README đó.
- Không trỏ trực tiếp tới thư mục ngoài repo trong code. Chép những file thật sự dùng vào `web/public/`, ghi nguồn vào file này.

## Gợi ý dùng cho Phố Mai

- Cây mai 🟢: hoa nở (`01_Hoa_Nu/hoa-mai-no-*`). 🟡: nụ (`nu-mai-*`). 🔴: cánh rơi (`03_La_Canh_Hoa_Roi/canh-hoa-mai-roi-*`). Trong 3D có thể dùng làm sprite/billboard thay vì dựng hình hoa bằng khối.
- Mai báo tin xấu: sticker kiểu `lo-lang` hoặc `xin-loi`, không dùng biểu cảm hoảng hốt.

## Đã chép vào repo (10/12/2026)

Từ `mới\vn-finance-analyzer\web\public\` sang `web/public/`:

- `mascot/`: `mac-dinh`, `mac-dinh-chop`, `mac-dinh-nham`, `suy-nghi`, `lo-lang`, `chao-vay`, `avatar` (`.webp`).
- `icon.svg` từ `brand/icon.svg`.

Hoa và cánh rơi trên phố vẽ bằng khối 3D, chưa dùng ảnh hoa mai.
