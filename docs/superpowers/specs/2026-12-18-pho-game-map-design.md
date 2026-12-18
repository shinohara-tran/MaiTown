# Phố Mai: map kiểu game xây phố (thiết kế ngắn)

Ngày: 18/12/2026. Hoàng đã duyệt hướng này trong cuộc trò chuyện.

## Vì sao

Map hiện ghép từ hình khối cơ bản nên trông thô. Hoàng muốn map đẹp như một game xây phố nhìn chéo từ trên xuống, thao tác mượt (nhấc, nảy khi bấm, chuyển cảnh êm), màu tươi, thân thiện, để người dùng muốn đi dạo phố mà vẫn đọc được cảnh báo ngay.

## Mục tiêu

- Nhà của gym, spa, trung tâm ngoại ngữ dùng model 3D thật (Kenney City Kit, CC0), khác nhau theo loại nơi.
- Nền cỏ, đường có vạch kẻ, khu đất từng quận có cây bụi, hoa; rừng cây viền quanh phố.
- Góc nhìn cố định chéo khoảng 40°. Kéo để trượt bản đồ, cuộn hoặc chụm hai ngón để phóng to. Không xoay.
- Rê chuột lên nhà: nhà nhấc nhẹ. Bấm: nhà nảy, cánh mai bung, camera trượt tới.

## Không làm

- Không thay nhà của công ty niêm yết bằng model có sẵn: nhà đó vẽ từ số liệu báo cáo tài chính (móng là nợ, tầng là cơ cấu tài sản, cửa sổ là dòng tiền, đèn mái là lãi). Chỉ làm đẹp lại.
- Không đổi ý nghĩa cây mai trước cửa (mức cảnh báo) và sương mù (độ phủ dữ liệu).
- Không thêm âm thanh, nhân vật, xe chạy.
- Không chép hình ảnh, nhân vật hay giao diện của game có sẵn; chỉ mượn kiểu góc nhìn.

## Ràng buộc

- Repo công khai: chỉ dùng asset CC0. Zip gốc nằm ở `data/raw/kenney/` (git bỏ qua); chỉ chép các file `.glb` cần dùng, đã nén, vào `web/public/models/`.
- Không thêm thư viện chạy trên trang: dùng drei (`useGLTF`, `Clone`) và maath đã có.
- Giữ chế độ chỉ vẽ khi có thay đổi, giảm chuyển động, danh sách khi không có WebGL.
- Điện thoại tầm trung vẫn phải mượt: nhà dùng chung hình học, cây hoa trang trí vẽ một lượt (instancing).

## Các cách đã cân nhắc

1. **Model Kenney cho nhà các nơi, giữ nhà niêm yết vẽ từ số liệu** (đã chọn): đẹp, đồng bộ màu, nhẹ, giữ ý nghĩa dữ liệu.
2. Thay mọi nhà bằng model có sẵn, kể cả nhà niêm yết: đẹp đều hơn nhưng mất cách đọc báo cáo tài chính qua ngôi nhà.
3. Tự vẽ lại hình khối kỹ hơn (bo cạnh, viền tối, shader hoạt hình): không cần tải gì nhưng tốn công nhiều và khó đạt độ chi tiết của model thật.

## Phần thợ tự quyết

- Chọn model cụ thể cho từng loại nơi; đổi màu mái theo loại bằng bảng màu riêng (spa hồng, ngoại ngữ tím, gym xanh dương), không theo mức cảnh báo.
- Màu cỏ, đường, đá lát; vị trí cây, hoa, đèn đường.
- Thông số nảy, nhấc, tốc độ camera.
- Dựng thử một quận, chụp ảnh gửi Hoàng xem trước khi làm cả map.
