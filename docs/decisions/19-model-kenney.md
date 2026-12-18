# 19. Phố dùng mô hình Kenney, góc nhìn kiểu game xây phố (18/12/2026)

## Bối cảnh

Nhà gym, trung tâm ngoại ngữ, spa trước đây ghép từ vài khối hộp, trông thô. Camera xoay tự do nên dễ lạc hướng.

## Quyết định

- **Mô hình:** lấy từ City Kit (Commercial, Suburban, Roads) và Nature Kit của Kenney, giấy phép CC0. Repo công khai, nên chỉ dùng tài sản CC0.
- **Nguồn thô không vào repo:** 4 file zip nằm ở `data/raw/kenney/` (git bỏ qua). Tải tại kenney.nl/assets: `city-kit-commercial`, `city-kit-suburban`, `city-kit-roads`, `nature-kit`.
- **Xử lý:** `python -X utf8 web/scripts/models.py` chọn khoảng 40 mô hình, gộp mỗi bộ thành một file `.glb`, nén meshopt bằng `@gltf-transform/cli`. Kết quả ở `web/public/models/`, tổng khoảng 510 KB.
- **Mái theo loại nơi:** script đổi màu xanh trên ảnh colormap của bộ: spa hồng, trung tâm ngoại ngữ tím, gym xanh dương. Nơi khác giữ màu gốc. Kiểu nhà chọn theo `seed` của lô (`modelOf` trong `web/src/city.ts`), nên mỗi lần mở phố nhà đứng đúng chỗ cũ.
- **Nhà công ty niêm yết vẫn dựng từ số liệu** (móng nợ, tầng tài sản, cửa sổ dòng tiền, đèn mái lợi nhuận). Chỉ thêm gờ tầng, lan can, máy lạnh trên mái cho đỡ trơn.
- **Camera:** góc chéo cố định (phương vị 45°, nghiêng 0,86 rad). Kéo chuột hoặc một ngón là trượt trên mặt đất, cuộn hoặc chụm hai ngón là phóng to. Không xoay. Camera không trượt quá 8 đơn vị ra ngoài phố.
- **Phản hồi khi thao tác:** rê chuột lên nhà thì nhà nhấc lên, bấm thì nhà nảy như lò xo (khoảng 0,6 giây) và cánh mai vàng bung ra. Giảm chuyển động thì tắt cả hai.

## Hiệu năng

- Đo trên Chromium (swiftshader), khung 1280×800, khi đang trượt phố: **1.352 → 586 lượt vẽ mỗi khung hình**.
- Cửa sổ, gờ, lan can của nhà niêm yết gộp thành `InstancedMesh`: khoảng 12 lượt vẽ mỗi nhà, trước khoảng 45.
- Đèn và phố đứng yên, nên bóng đổ chỉ vẽ lại khi có vật đổi chỗ: nhà nhấc hoặc nảy, nhà mờ đi khi lọc, mô hình vừa tải xong (`StaticShadows`, `useShadowDirty` trong `web/src/Scene.tsx`).
- Cây, bụi hoa, đèn đường, rừng viền phố vẽ bằng instancing, mỗi loại một lượt.
- Mô hình tải trong `Suspense`: mạng chậm thì phố, đường, nhà niêm yết hiện trước, nhà Kenney và cây hiện sau.

## Còn lại

- Khoảng 137 nhà Kenney vẫn vẽ riêng từng nhà, mỗi nhà một lượt. Gộp theo kiểu nhà sẽ giảm thêm khoảng 120 lượt, nhưng phải tách riêng nhà đang chọn hoặc đang rê chuột để giữ hiệu ứng nhấc và nảy.
- Chưa đo khung hình/giây trên điện thoại thật.
