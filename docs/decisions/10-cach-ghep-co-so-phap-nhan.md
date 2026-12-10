# 10. Cách ghép cơ sở với pháp nhân (bản đầu)

*Ngày: 03/12/2026. Trạng thái: đã chốt cho bản đầu, hiệu chỉnh ngưỡng sau khi có 50 nhãn tay (`GIAI-DOAN-1.md` mục 8.4).*

## Quyết định

- Code ở `pipeline/match.py`. Thứ tự: ghép tay (`place_matches.csv`) → thương hiệu đã biết (`brands.csv`) → giống tên.
- Độ giống tên dùng `difflib.SequenceMatcher` của Python, **không** thêm `rapidfuzz`. Tên được bỏ dấu, viết thường, bỏ từ chung ("gym", "công ty", "TNHH", "thể hình", "đào tạo"…) trước khi so.
- Chỉ so độ giống tên khi hai tên (sau khi bỏ từ chung) có chung ít nhất một từ nguyên vẹn dài từ 3 chữ trở lên. Bổ sung 10/12/2026 sau ca thật: "Hoàn Mỹ Clinic" còn lại "hoan", "Tập đoàn Hòa Phát" còn lại "hoa", so ký tự ra 86% nên bị hỏi nhầm là cùng công ty.
- Điểm:
  - Tên biển hiệu chứa nguyên từ thương hiệu đã biết của pháp nhân: 0,9.
  - Giống tên: độ giống × 0,85. Giống tên một mình không bao giờ đạt 0,9.
  - Trụ sở cùng quận / huyện với cơ sở: +0,05.
- Ghép tự động (`method: auto`) chỉ khi điểm ≥ 0,9, **có** thương hiệu đã biết, và không pháp nhân nào khác có điểm cách dưới 0,05.
- Còn lại, nếu điểm ≥ 0,6: `method: candidate`. `Match.entity_id` ghi pháp nhân ứng viên, nhưng `Place.entity_id` để trống. Web chỉ hỏi người dùng, không gán cảnh báo của ứng viên cho cơ sở.
- Dưới 0,6: không có `match`. Nhà sương mù dày.
- `place_matches.csv` trỏ tới mã số thuế không có trong `entity_facts.csv` thì dừng cả lần chạy.

## Vì sao

Ghép sai thì cảnh báo của công ty này hiện lên biển hiệu của công ty khác. Đó là lỗi nặng nhất của sản phẩm. Vì vậy chỉ cho ghép tự động khi có bằng chứng Hoàng đã kiểm tra (thương hiệu có nguồn). Tên giống nhau chỉ được hỏi lại.

`difflib` có sẵn, đủ nhanh cho vài trăm cơ sở × 50–100 pháp nhân. Chưa cần thêm thư viện.

## Đổi lại

Lúc đầu gần như mọi cơ sở là `candidate` hoặc không ghép, cho tới khi `brands.csv` và `place_matches.csv` có dữ liệu. Nếu số cơ sở tăng lên hàng chục nghìn, đổi sang `rapidfuzz`.

## Đánh giá (bổ sung 10/12/2026)

- `python -m pipeline.evaluate_matching --sample` đã chọn 50 cơ sở (17 spa, 17 ngoại ngữ, 16 gym, hạt giống 2026) vào `pipeline/manual/match_labels.csv`. Lệnh này không ghi đè khi file đã có.
- Hoàng điền cột `label`: mã số thuế đúng, hoặc `khong_xac_dinh` nếu đã tìm mà không ra. Để trống là chưa gán. Ghi cách tìm vào `note`, ngày vào `checked_at`.
- `python -m pipeline.evaluate_matching` chạy trong CI. Không dùng `place_matches.csv`, để chỉ đo phần máy tự làm. CI đỏ khi có cơ sở bị ghép tự động sai.
- Nhãn cũng là dữ liệu để chỉnh trọng số và ngưỡng: khi có nhãn, sửa ngưỡng rồi chạy lại để so.
