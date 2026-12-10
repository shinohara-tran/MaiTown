# 17. Giao diện web bản đầu

*Ngày: 10/12/2026. Trạng thái: bản đầu, chờ Hoàng duyệt hình. Code: `web/`. Bổ sung cho `GIAI-DOAN-1.md` mục 10 và 11.*

## Đã làm

- **Một màn chính là con phố.** Ô tìm, bộ lọc, nút đổi sang danh sách nổi trên phố. Bấm một nhà thì thẻ mở bên phải; trên điện thoại thẻ mở từ dưới lên. Camera bay tới và dời khung nhìn để nhà không bị thẻ che.
- **Bản đồ cách điệu.** Mỗi quận một khu, nhà xếp theo tên. Riêng "Phố niêm yết" ở đầu, có đèn lồng. Quận lấy từ OSM, thiếu thì lấy quận có tâm gần nhất (`web/src/data.ts`).
- **Ngôi nhà** theo mục 10.1:
  - Nhà đầy đủ (có báo cáo tài chính): chiều cao theo log tổng tài sản; các tầng màu là cơ cấu tài sản; móng dày theo nợ / tài sản, nứt khi trên 70%; đèn mái sáng khi lãi; dải cửa sổ sáng khi dòng tiền kinh doanh dương.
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

## Chưa làm

- Thông báo đẩy: nút Theo dõi mới lưu trên máy, chưa có máy chủ.
- Màn Đóng góp, Duyệt. "Báo dữ liệu sai" tạm mở một issue trên GitHub.
- Các tấm "giấy tờ" dán quanh nhà sương mù (mục 10.2) nằm ở tab Giấy tờ, chưa vẽ trong 3D.
- Tải theo khu (mục 10.4): 136 nơi vẽ một lần vẫn nhẹ. Cần khi lên vài nghìn nơi.
- Chưa đo khung hình trên điện thoại tầm trung thật.
