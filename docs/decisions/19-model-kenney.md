# 19. Phố dùng mô hình Kenney, góc nhìn kiểu game xây phố (18/12/2026)

## Bối cảnh

Nhà gym, trung tâm ngoại ngữ, spa trước đây ghép từ vài khối hộp, trông thô. Camera xoay tự do nên dễ lạc hướng.

Cập nhật cùng ngày: nhà công ty niêm yết, cây mai và đèn lồng vẫn còn ghép từ khối, nên cũng chuyển sang mô hình Kenney.

## Quyết định

- **Mô hình:** lấy từ City Kit (Commercial, Suburban, Roads) và Nature Kit của Kenney, giấy phép CC0. Repo công khai, nên chỉ dùng tài sản CC0.
- **Nguồn thô không vào repo:** 4 file zip nằm ở `data/raw/kenney/` (git bỏ qua). Tải tại kenney.nl/assets: `city-kit-commercial`, `city-kit-suburban`, `city-kit-roads`, `nature-kit`.
- **Xử lý:** `python -X utf8 web/scripts/models.py` chọn khoảng 40 mô hình, gộp mỗi bộ thành một file `.glb`, nén meshopt bằng `@gltf-transform/cli`. Kết quả ở `web/public/models/`, tổng khoảng 700 KB.
- **Mái theo loại nơi:** script đổi màu xanh trên ảnh colormap của bộ: spa hồng, trung tâm ngoại ngữ tím, gym xanh dương. Nơi khác giữ màu gốc. Kiểu nhà chọn theo `seed` của lô (`modelOf` trong `web/src/city.ts`), nên mỗi lần mở phố nhà đứng đúng chỗ cũ.
- **Nhà công ty niêm yết dùng nhà cao tầng Kenney** (9 kiểu, từ `building-c` tới `building-skyscraper-d`). Mỗi công ty lấy kiểu có dáng gần chiều cao số liệu nhất, rồi kéo dãn dọc cho khớp đúng chiều cao.
  - Giữ: chiều cao theo tổng tài sản, móng theo nợ (nứt khi nợ trên 70%), đèn mái theo lợi nhuận, cửa sổ sáng hay tối theo dòng tiền kinh doanh.
  - Bỏ: các dải màu cơ cấu tài sản trên thân nhà. Cơ cấu tài sản vẫn hiện bằng thanh màu trong thẻ; màn Học không dạy khái niệm này.
  - Cửa sổ: script tô lại ô kính xanh của colormap Commercial (vùng x 256–384, y 128–256 trên ảnh 512) thành `windows-lit.png` (vàng ấm) và `windows-dark.png` (tím than). `windows-glow.png` là ảnh phát sáng, chỉ sáng ở vùng kính.
  - Bỏ `building-skyscraper-e` vì gần như không có ô kính, không thể hiện được cửa sổ sáng hay tối.
- **Cây mai:** mô hình `tree_default_fall` của Nature Kit, tô lá theo mức: vàng mai (an toàn), xanh nụ (cẩn thận), nâu héo kèm cánh rụng (nguy hiểm).
- **Đèn lồng Phố niêm yết:** cột đèn `light-curved` của bộ Roads, treo một quả đèn lồng đỏ ở đầu cần.
- **Camera:** góc chéo cố định (phương vị 45°, nghiêng 0,86 rad). Kéo chuột hoặc một ngón là trượt trên mặt đất, cuộn hoặc chụm hai ngón là phóng to. Không xoay. Camera không trượt quá 8 đơn vị ra ngoài phố.
- **Phản hồi khi thao tác:** rê chuột lên nhà thì nhà nhấc lên, bấm thì nhà nảy như lò xo (khoảng 0,6 giây) và cánh mai vàng bung ra. Giảm chuyển động thì tắt cả hai.

## Hiệu năng

- Đo trên Chromium (swiftshader), khung 1280×800, khi đang trượt phố: **1.352 → 586 lượt vẽ mỗi khung hình**.
- Cửa sổ, gờ, lan can của nhà niêm yết gộp thành `InstancedMesh`: khoảng 12 lượt vẽ mỗi nhà, trước khoảng 45.
- Đèn và phố đứng yên, nên bóng đổ chỉ vẽ lại khi có vật đổi chỗ: nhà nhấc hoặc nảy, nhà mờ đi khi lọc, mô hình vừa tải xong (`StaticShadows`, `useShadowDirty` trong `web/src/Scene.tsx`).
- Cây, bụi hoa, đèn đường, rừng viền phố vẽ bằng instancing, mỗi loại một lượt.
- Đo lại sau khi đổi nhà niêm yết, cây mai, đèn lồng sang mô hình: **586 → 245 lượt vẽ mỗi khung hình**.
- Mô hình tải trong `Suspense`: mạng chậm thì phố và đường hiện trước, nhà và cây hiện sau. Mỗi phần mô hình bọc thêm một vùng chặn lỗi (`Lazy` trong `web/src/Scene.tsx`): một file tải hỏng chỉ mất phần đó, không làm trắng cả phố.

## Phố trắng khi trình duyệt thu hồi khung vẽ

- Trình duyệt có thể thu hồi khung vẽ WebGL, ví dụ khi laptop hai GPU đổi card. Phố chỉ vẽ khi có thao tác, nên sau khi khung vẽ được cấp lại, phố vẫn trắng tới khi người dùng kéo.
- Cách xử lý (`watchContext` trong `web/src/Scene.tsx`): khung vẽ được cấp lại thì vẽ lại ngay, kể cả bóng đổ. Sau 2 giây chưa được cấp lại thì dựng khung vẽ mới, tối đa 3 lần.
- Tên nút trong file `.glb`: scene gộp từng mang tên model đầu tiên của bộ, nên three đổi tên model đó thành `<tên>_1` và tìm theo tên trả về cả scene. Script đặt tên scene là `kit-<bộ>`; code tìm model theo tên gốc ở cấp đầu của scene.

## Còn lại

- Khoảng 137 nhà Kenney vẫn vẽ riêng từng nhà, mỗi nhà một lượt. Gộp theo kiểu nhà sẽ giảm thêm khoảng 120 lượt, nhưng phải tách riêng nhà đang chọn hoặc đang rê chuột để giữ hiệu ứng nhấc và nảy.
- Chưa đo khung hình/giây trên điện thoại thật.
