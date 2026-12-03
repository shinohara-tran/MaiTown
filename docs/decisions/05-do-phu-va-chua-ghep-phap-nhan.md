# 05. Luật "độ phủ dưới 40%" và "chưa xác định được pháp nhân"

*Ngày: 03/12/2026. Trạng thái: đã chốt. Bổ sung cho `GIAI-DOAN-1.md` mục 7 và 8.3.*

## Vấn đề

Theo trọng số ở mục 8.3, nơi chưa ghép pháp nhân mất ngay 0,30 và thực tế cũng không kiểm tra được thuế, BHXH, ngày thành lập (vì chưa biết mã số thuế). Độ phủ của nó gần như luôn dưới 40%. Hai luật 🟡 vì vậy thường kích hoạt cùng nhau cho cùng một nguyên nhân.

## Quyết định

- **Giữ cả hai luật.** Luật độ phủ vẫn có ích riêng: nơi **đã ghép** pháp nhân nhưng chưa kiểm tra được gì thêm (ví dụ chỉ có ghép + ngày thành lập = 0,40, còn chỉ có ghép = 0,30 → 🟡).
- **Thẻ cảnh báo không liệt kê trùng lý do.** Khi `entity_not_identified` đã kích hoạt thì không hiện thêm dòng "độ phủ dữ liệu thấp"; độ phủ vẫn quyết định độ dày sương mù như thường.
- Ngưỡng 40% là ngưỡng **dưới** (`< 0,40`), nên 0,40 không kích hoạt.

## Vì sao

Hai dòng lý do nói cùng một chuyện làm người dùng tưởng nơi đó có hai vấn đề riêng, và làm thẻ dài hơn mà không thêm thông tin.

## Test cần có

- Nơi chưa ghép: thẻ có đúng một lý do 🟡 "Chưa xác định được pháp nhân".
- Nơi đã ghép, độ phủ 0,30: thẻ có lý do "độ phủ thấp".
- Nơi đã ghép, độ phủ 0,40: không có lý do độ phủ.
