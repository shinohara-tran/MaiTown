# 17. Giao diện web bản đầu

*Ngày: 10/12/2026. Trạng thái: bản đầu, chờ Hoàng duyệt hình. Code: `web/`. Bổ sung cho `GIAI-DOAN-1.md` mục 10 và 11.*

## Đã làm

- **Một màn chính là con phố.** Ô tìm, bộ lọc, nút đổi sang danh sách nổi trên phố. Bấm một nhà thì thẻ mở bên phải; trên điện thoại thẻ mở từ dưới lên. Camera bay tới và dời khung nhìn để nhà không bị thẻ che.
- **Bản đồ cách điệu.** Mỗi quận một khu, nhà xếp theo tên. Riêng "Phố niêm yết" ở đầu, có đèn lồng. Quận lấy từ OSM, thiếu thì lấy quận có tâm gần nhất (`web/src/data.ts`).
- **Ngôi nhà** theo mục 10.1:
  - Nhà đầy đủ (có báo cáo tài chính): chiều cao theo log tổng tài sản; móng dày theo nợ / tài sản, nứt khi trên 70%; đèn mái sáng khi lãi; cửa sổ sáng khi dòng tiền kinh doanh dương. Từ quyết định 19, thân nhà là nhà cao tầng Kenney, không còn các tầng màu cơ cấu tài sản.
  - Nhà sương mù: một kiểu cho mỗi loại cơ sở (gym mái bằng có quả tạ, trung tâm mái chóp tím, spa mái vòm hồng).
  - Sương mù: số cụm mây quanh nhà tỉ lệ với phần độ phủ còn thiếu.
- **Cây mai trước cửa:** nở vàng = 🟢, nụ xanh = 🟡, trơ cành và cánh rơi = 🔴. Cây, sương, đèn lồng vẽ bằng instancing, mỗi loại một lần vẽ.
- **Không chỉ dùng màu.** Mức cảnh báo luôn có chữ và biểu tượng riêng (hoa nở, nụ, cành rụng) vẽ bằng SVG.
- **Bé Mai** ở góc trái, lời Mai đổi theo nơi đang xem. Lời Mai cũng có trong thẻ, có nút ẩn Mai. Chuyển động theo HeyMai: nảy khi đổi lời, chớp mắt, cúi nhẹ khi tin xấu.
- **Bản 2D:** chế độ "Danh sách" nhóm theo mức. Tự bật khi máy không có WebGL.
- **Lưu trên máy:** nơi đang theo dõi, câu trả lời "nơi này có phải thuộc công ty X", đã xem màn chào. Không gửi đi đâu.

## Vì sao chọn vậy

- Phông và màu lấy từ HeyMai (Baloo 2, SN Pro; tím `#6D4BE5`, vàng `#FFD13F`, mực `#251C3B`) để hai sản phẩm nhìn là biết cùng một nhà.
- Thông tin chỉ nằm ở nhà và cây mai. Mặt đường, đèn lồng chỉ là cảnh, để người xem không đoán nghĩa từ trang trí.
- Không vẽ chữ trong 3D bằng font tải từ CDN. Nhãn quận, tên nhà là HTML, dùng chung phông với trang.

## Màn Học (bổ sung 10/12/2026)

- Nút "Học" ở thanh trên mở màn riêng (`src/Learn.tsx`, câu hỏi ở `src/quiz.ts`). Mỗi câu dạy một trong 6 khái niệm: tổng tài sản, nợ phải trả, tỷ lệ nợ, vốn chủ, lợi nhuận, dòng tiền kinh doanh.
- Câu hỏi dựng từ báo cáo tài chính thật của công ty niêm yết, nhà 3D vẽ bằng đúng hàm của phố. Tên công ty chỉ hiện sau khi trả lời, để người học nhìn nhà chứ không đoán theo tên.
- Lời giải thích kèm link nguồn từng con số. Khái niệm đã trả lời đúng lưu trên máy (`pho-mai-learn`). Không chấm điểm, không xếp hạng.
- Câu so tài sản chỉ chọn hai công ty chênh nhau trên 3 lần: nhà vẽ theo thang log, chênh ít thì mắt không phân biệt được.

## Luồng A, B, C trên máy (bổ sung 10/12/2026)

- **Gần tôi** (luồng A): nút định vị trong ô tìm kiếm. Vị trí chỉ dùng trong trình duyệt để xếp 8 cơ sở gần nhất kèm khoảng cách, không gửi đi đâu, không lưu. Từ chối quyền thì báo và gợi ý gõ tên.
- **Theo dõi** (luồng B): bấm "Theo dõi nơi này" thì hỏi "Bạn đã trả trước cho nơi này chưa?". Hai danh sách `pho-mai-follow` và `pho-mai-paid` lưu trên máy. Nút chuông trên thanh trên cùng mở màn "Đang theo dõi": nơi đỏ và nơi đã trả tiền lên đầu, bấm để mở lại thẻ, có "Ngừng theo dõi tất cả". Nơi đã biến mất khỏi dữ liệu mới vẫn hiện một dòng báo, không âm thầm xoá.
- **Phần thưởng màn Học** (luồng C): hiểu đủ 6 khái niệm thì đèn lồng trên Phố niêm yết sáng. Tiến độ lưu `pho-mai-learn`.
- Trên điện thoại, nút "Về toàn cảnh" ẩn để thanh công cụ vừa một dòng; chụm hai ngón để thu nhỏ.

## Chưa làm

- Thông báo đẩy và xin quyền thông báo (luồng B): cần máy chủ. Danh sách theo dõi đã sẵn trên máy.
- Màn Đóng góp, Duyệt. "Báo dữ liệu sai" tạm mở một issue trên GitHub.
- Các tấm "giấy tờ" dán quanh nhà sương mù (mục 10.2) nằm ở tab Giấy tờ, chưa vẽ trong 3D.
- Tải theo khu (mục 10.4): 136 nơi vẽ một lần vẫn nhẹ. Cần khi lên vài nghìn nơi.
- Chưa đo khung hình trên điện thoại tầm trung thật.

## Mượt hơn, dễ thao tác hơn (10/12/2026)

- Cảnh 3D chỉ vẽ khi có thay đổi (`frameloop="demand"`): camera di chuyển, chọn hoặc rê chuột lên nhà. Phố đứng yên thì GPU nghỉ. Cánh mai rơi quanh cây 🔴 tự xin vẽ tiếp, nên chỉ khi có nơi 🔴 trên phố mới vẽ liên tục.
- Điện thoại: bóng đổ 1024 thay vì 2048, độ phân giải tối đa 1,5 lần.
- Màn Học dùng lại một canvas cho mọi câu thay vì tạo canvas mới mỗi câu.
- Mặt đường phủ quanh các khối để khe giữa khối đọc thành phố; nền trời chuyển màu nhẹ sau phố.
- Lần đầu mở, camera hạ từ trên cao xuống toàn cảnh (tắt khi giảm chuyển động).
- Gợi ý thao tác ("Kéo để xoay phố…", từ quyết định 19 là "Kéo để đi dạo phố…") hiện tới khi người dùng tự kéo hoặc phóng to lần đầu.

## Chạy thử như người dùng (18/12/2026)

`web/tests/journey.py` bấm qua mọi nút như một người dùng: chào, tìm, thẻ, tab, theo dõi, bật thông báo, ngừng theo dõi, lọc, danh sách, toàn cảnh, nguồn, bé Mai, Học, link `?place=`, gần tôi, phiếu đóng góp, máy chủ chết, điện thoại 320–390px. Máy chủ và Turnstile được giả lập, các trạng thái dữ liệu thật chưa có (nơi đỏ, nơi nghi thuộc công ty, công ty lỗ) dùng dữ liệu giả. Cách chạy ghi ở đầu file. Lần chạy cuối: 101/101 bước đạt.

Lỗi tìm ra và đã sửa:

- **Tìm kiếm xếp sai:** gõ đúng "Hương Anh Beauty Spa" thì "Phương Anh Beauty & Spa" đứng đầu (chữ "phuong" chứa "huong"), Enter mở nhầm nơi. Giờ xếp: trùng tên, tên bắt đầu bằng chữ gõ, khớp đầu từ, rồi mới tới khớp giữa chữ.
- **"Ngừng theo dõi tất cả" có thể không xoá hết trên máy chủ:** web gửi cùng lúc lệnh xoá và lệnh cập nhật danh sách rỗng; lệnh cập nhật tới sau thì máy chủ ghi lại địa chỉ nhận thông báo. Giờ chỉ gửi lệnh xoá. Trình duyệt cũng huỷ đăng ký push trước khi gọi máy chủ, nên lệnh xoá có lỗi mạng thì lần gửi sau máy chủ nhận 410 và tự xoá.
- **Hộp "Đang theo dõi" ghi sai trạng thái thông báo:** nó chỉ đọc trạng thái lúc mở trang, nên sau khi bật từ thẻ nơi vẫn ghi "chưa bật", sau khi ngừng vẫn ghi "đang bật". Giờ đọc lại mỗi lần hiện.
- **Máy chủ không trả lời thì báo lỗi tiếng Anh ("Failed to fetch") và nhớ lỗi tới khi tải lại trang.** Giờ báo "Chưa kết nối được máy chủ…" và lần sau hỏi lại.
- **Link `?place=` tới nơi đã bị gỡ** vẫn giữ một nơi đang chọn không tồn tại (ẩn gợi ý thao tác). Giờ bỏ qua.
- **Điện thoại 320px:** hàng nút xuống dòng, ô tìm kiếm đè lên hàng lọc. Giờ nút 44px, khoảng cách hẹp hơn, vừa một dòng.
- **Chữ phụ trong thẻ 13px trên điện thoại:** nâng lên 14px.

Thêm cho dễ dùng:

- Bấm chỗ trống trên phố thì đóng thẻ (kéo phố rồi nhả chuột thì không).
- Escape đóng màn Học, như mọi hộp khác.
- "Đề nghị thêm nơi này" điền sẵn chữ vừa gõ vào ô Tên nơi. Máy chủ từ chối phiếu đề nghị thêm nơi không có tên.

## Thẻ thu gọn trên điện thoại (30/12/2026)

Thử trên iPhone: thẻ chiếm 60% màn, thêm ba hàng nút phía trên, gần như không còn thấy phố. Từ 760px trở xuống:

- Thẻ mở ở dạng thu gọn: loại hình và địa chỉ, tên, mức cảnh báo, hàng nút. Cao khoảng 1/3 màn 390×690.
- Vuốt lên, chạm đầu thẻ hoặc bấm "Xem chi tiết" thì bung lên 78% màn, có đủ ba tab. Vuốt xuống thì thu gọn, vuốt xuống lần nữa thì đóng.
- "Báo dữ liệu sai" chỉ còn biểu tượng lá cờ, vẫn giữ tên cho trình đọc màn hình.
- Khi thẻ mở trên phố, phía trên chỉ còn ô tìm kiếm. Đóng thẻ thì hàng nút và bộ lọc hiện lại.
- Camera đặt nhà vào giữa ô tìm kiếm và mép thẻ thu gọn.
- Phần chi tiết đang khuất có `inert`, bàn phím và trình đọc màn hình không đi vào. Thẻ giữ nguyên chiều cao và chỉ trượt bằng `transform`.

`web/tests/journey.py` thêm các bước trên và không còn phụ thuộc vị trí nhà hay thứ tự công ty trong dữ liệu. Lần chạy cuối: 110/110 bước đạt.
