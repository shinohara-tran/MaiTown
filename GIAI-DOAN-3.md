# Giai đoạn 3: Tín hiệu giữa các nhà, cộng đồng và blockchain

*Thuộc dự án Phố Mai. Đọc `README.md` trước. Chỉ bắt đầu khi giai đoạn 2 xong **và** đã đối chiếu các quy định ở mục 3. Cập nhật 03/12/2026.*

> Giai đoạn này thuộc nhánh "ứng dụng Blockchain trong quản lý giao dịch tài chính và hợp đồng thông minh" của đề tài số 10. Đây là giai đoạn **nhiều rủi ro pháp lý nhất**, nên tài liệu này nặng phần ranh giới hơn phần tính năng.

---

## 1. Mục tiêu

Biến thành phố thành nơi các ngôi nhà **nói chuyện được với nhau**, theo đúng tầm nhìn ban đầu của Hoàng: vừa là mạng xã hội, vừa là trò chơi, vừa giúp người dùng biết nên tin ai trước khi giao dịch.

Cụ thể:

1. **Cộng đồng có kiểm duyệt:** người dùng có tài khoản, bình luận và chia sẻ trải nghiệm về các cơ sở, kèm bằng chứng.
2. **Doanh nghiệp nhận nhà:** chủ cơ sở xác minh và trả lời cảnh báo, bình luận về mình.
3. **Uy tín do chính người dùng sở hữu:** sau mỗi giao dịch giữa hai người (mua bán đồ cũ, đặt cọc, cho mượn tiền), **cả hai cùng xác nhận**. Ngôi nhà lớn dần theo số giao dịch đã được xác nhận. Người dùng **tự chọn** cho ai xem, qua link hoặc QR.
4. **Tín hiệu giữa các nhà:** trước khi giao dịch, nhà A gửi "lời chào" tới nhà B. B **đồng ý** thì A thấy hồ sơ uy tín B đã chọn chia sẻ.
5. **Ghi dấu lên blockchain (testnet):** các xác nhận giao dịch được ghi dưới dạng **mã băm** để không ai sửa được lịch sử, đồng thời không lộ dữ liệu cá nhân.
6. **Mô hình doanh thu** không làm hỏng niềm tin.

## 2. Ngoài phạm vi (không làm)

- Chấm điểm, xếp hạng, đánh giá **một cá nhân khi người đó không tham gia và không đồng ý**.
- Hiển thị công khai hồ sơ cá nhân mà chủ nhà không chọn chia sẻ.
- Đọc danh bạ, đọc mạng xã hội khác để "tự nhận ra người quen".
- Giữ tiền hộ (ký quỹ thật), cho vay, huy động vốn, hụi / họ có tiền thật.
- Token có giá trị, mua bán token, mainnet.
- Ghi bất kỳ dữ liệu cá nhân nào (tên, số điện thoại, số tiền) lên blockchain.
- Nhận tiền từ cơ sở để thay đổi cảnh báo, độ sương mù hay thứ hạng.

---

## 3. Điều kiện pháp lý phải xong trước khi bắt đầu

Giai đoạn 3 **không bắt đầu** khi chưa có câu trả lời (ghi vào `docs/decisions/` kèm nguồn văn bản và người đã tư vấn):

| Câu hỏi | Văn bản cần đối chiếu |
| --- | --- |
| Một trang có tài khoản và bình luận như thế này có phải "mạng xã hội" theo quy định không? Nếu có thì cần đăng ký / giấy phép gì, xác thực tài khoản thế nào? Nếu chỉ là đồ án demo có giới hạn người dùng thì sao? | Nghị định 147/2024/NĐ-CP (cần đối chiếu bản hiện hành) |
| Thu thập, lưu thông tin tài khoản và lịch sử giao dịch giữa người dùng cần những gì (đồng ý, thông báo, quyền xoá, đánh giá tác động)? | Luật Bảo vệ dữ liệu cá nhân (hiệu lực 01/01/2026) và văn bản hướng dẫn |
| Bình luận của người dùng về một doanh nghiệp có tên thật: trách nhiệm của chủ trang tới đâu, quy trình gỡ khi có khiếu nại? | Bộ luật Dân sự, quy định về thông tin trên mạng |
| "Uy tín do người dùng tự sở hữu" có bị coi là hoạt động thông tin tín dụng không? | Nghị định 58/2021/NĐ-CP |
| Ghi mã băm lên blockchain công khai (testnet) có vướng gì không? Quyền xoá dữ liệu cá nhân xử lý thế nào khi blockchain không xoá được? | Luật Bảo vệ dữ liệu cá nhân; quy định về tài sản mã hoá |

Phương án dự phòng nếu câu trả lời là "cần giấy phép mà sinh viên không xin được": giữ giai đoạn 3 ở dạng **bản demo đóng** (chỉ tài khoản mời, dữ liệu giả lập, không mở công khai), trình bày như một nguyên mẫu kỹ thuật trong báo cáo.

---

## 4. Tài khoản

- Đăng ký bằng email (hoặc phương thức bắt buộc theo mục 3), mật khẩu băm bằng Argon2id, hoặc đăng nhập không mật khẩu bằng passkey (WebAuthn).
- Tên hiển thị tự chọn, **không bắt buộc tên thật** trên giao diện công khai.
- Dữ liệu nhà cá nhân của giai đoạn 2 **vẫn chỉ nằm trên máy**. Tài khoản chỉ dùng cho: bình luận, nhận nhà doanh nghiệp, xác nhận giao dịch, lời chào giữa các nhà.
- Quyền: xem, tải xuống, xoá toàn bộ dữ liệu tài khoản.
- Lúc này dự án **cần database thật** (đề xuất PostgreSQL). Đây là thay đổi kiến trúc lớn so với giai đoạn 1 và 2, ghi thành quyết định riêng.

---

## 5. Cộng đồng có kiểm duyệt

### 5.1 Bình luận về cơ sở: "hộp thư trước cửa" 📮

- Trên phố, bình luận hiện như **một hộp thư trước cửa mỗi tòa nhà doanh nghiệp** (đã chốt 03/12/2026). Bấm vào hộp thư mới mở danh sách bình luận.
- Hộp thư **tách hẳn** khỏi cây mai cảnh báo và khỏi tòa nhà: không đổi màu cây mai, không thay đổi hình khối, không làm sương mù dày hay mỏng. Số thư trong hộp chỉ là số đếm, không có điểm sao trung bình.

- Chỉ bình luận được trên **nhà doanh nghiệp**, không có trang cá nhân công khai để bình luận về người khác.
- Mỗi bình luận chọn một loại: **Trải nghiệm** (đã dùng dịch vụ), **Câu hỏi**, **Cập nhật** (có link nguồn).
- Bình luận dạng "Trải nghiệm" có thể đính kèm bằng chứng đã trả tiền (ảnh hoá đơn **che thông tin cá nhân**). Bằng chứng chỉ người kiểm duyệt thấy; công khai chỉ hiện nhãn "Đã xác minh là khách hàng".
- Bình luận **không ảnh hưởng tới mức cảnh báo** 🟢🟡🔴. Mức cảnh báo vẫn chỉ tính từ tín hiệu có nguồn chính thống (giai đoạn 1). Lý do: tránh bị dùng để hạ uy tín đối thủ.

### 5.2 Kiểm duyệt

- Bộ lọc tự động trước khi đăng: từ ngữ xúc phạm, số điện thoại, số tài khoản, tên người (cá nhân) trong nội dung.
- Bình luận từ tài khoản mới (dưới 7 ngày) vào hàng chờ duyệt.
- Nút báo cáo vi phạm trên mỗi bình luận.
- Quy trình **thông báo và gỡ**: doanh nghiệp hoặc cá nhân khiếu nại → ẩn tạm trong thời gian xem xét (thời hạn ghi trong chính sách) → quyết định có lý do.
- Chính sách cộng đồng viết rõ, đặt ở trang riêng, người dùng đồng ý khi tạo tài khoản.
- Nhật ký kiểm duyệt (ai quyết, lúc nào, lý do), không xoá cứng ngay để còn đối chiếu khi có tranh chấp, sau thời hạn lưu thì xoá.

### 5.3 Doanh nghiệp nhận nhà

- Chủ cơ sở xác minh bằng: email theo tên miền của doanh nghiệp, **hoặc** tải giấy chứng nhận đăng ký doanh nghiệp / hộ kinh doanh có mã số thuế khớp, kèm cách liên hệ đã công bố.
- Sau khi nhận nhà: trả lời bình luận, gửi phản hồi chính thức cho từng cảnh báo (hiện ngay dưới cảnh báo), cập nhật thông tin như giờ mở cửa, chính sách hoàn tiền.
- Doanh nghiệp **không** sửa được tín hiệu, không xoá được bình luận, không đổi được mức cảnh báo. Muốn sửa dữ liệu sai thì gửi bằng chứng qua kênh "Báo dữ liệu sai" như mọi người.

---

## 6. Uy tín do người dùng tự sở hữu

### 6.1 Ý tưởng

Thay vì app **chấm điểm** người khác, mỗi người **tự gom** bằng chứng uy tín của mình: những giao dịch đã hoàn thành mà **cả hai bên cùng xác nhận**. Người dùng quyết định cho ai xem.

### 6.2 Luồng xác nhận giao dịch hai chiều

```
A và B đã giao dịch xong ngoài đời (A bán đồ cũ cho B, B đã nhận hàng, A đã nhận tiền)
  └─▶ A mở app, tạo "phiếu giao dịch": loại (mua bán, đặt cọc, cho mượn), khoảng giá trị
      (dưới 500k / 500k–2tr / 2tr–10tr / trên 10tr, KHÔNG nhập số chính xác), ngày
  └─▶ App tạo link / QR, A gửi cho B
  └─▶ B mở link, xem phiếu → [Xác nhận đã hoàn thành tốt] [Có vấn đề] [Không phải tôi]
        ├─ Cả hai xác nhận tốt  → phiếu "hoàn thành", cả hai nhà lớn thêm
        ├─ "Có vấn đề"           → phiếu "chưa giải quyết", KHÔNG hiện công khai,
        │                          không trừ điểm ai, chỉ hai bên thấy
        └─ "Không phải tôi"      → huỷ phiếu
```

- Chỉ đếm **những gì cả hai đồng ý là tốt**. Không có cơ chế "tố cáo" một người qua phiếu giao dịch. Lý do: tránh biến app thành công cụ bôi nhọ cá nhân.
- Giới hạn chống tự tạo phiếu ảo giữa các tài khoản quen nhau: cùng một cặp tài khoản chỉ tính tối đa một số phiếu mỗi tháng; tài khoản mới tính trọng số thấp hơn. Ghi rõ là **không chống được hoàn toàn**.

### 6.3 Hồ sơ uy tín chia sẻ được

- Người dùng chọn hiển thị: số giao dịch hoàn thành theo loại và khoảng giá trị, thời gian dùng app, đã xác minh email / số điện thoại hay chưa.
- Chia sẻ qua link có hạn dùng hoặc QR. Có thể thu hồi link.
- **Không có con số tổng kiểu "điểm uy tín 850"**. Chỉ hiện sự kiện có thật, để người xem tự đánh giá.

### 6.4 Tín hiệu giữa các nhà

```
A sắp giao dịch với B (người lạ)
  └─▶ A gửi "lời chào" tới nhà B (qua tên người dùng hoặc QR của B)
  └─▶ B nhận thông báo: "A muốn xem hồ sơ uy tín của bạn trước khi giao dịch"
        ├─ B đồng ý  → A thấy hồ sơ B đã chọn chia sẻ, trong 7 ngày
        └─ B từ chối hoặc im lặng → A chỉ thấy "B chưa chia sẻ hồ sơ"
```

- Nếu A và B có **bạn chung trong app** (hai người đã từng hoàn thành phiếu giao dịch với cùng một người), và **cả hai đều bật** "cho phép hiện bạn chung", thì hiện số bạn chung. Không đọc danh bạ, không đọc mạng xã hội ngoài.

---

## 7. Blockchain

### 7.1 Vì sao dùng

- Bằng chứng giao dịch đã xác nhận **không bị sửa hay xoá lén**, kể cả bởi chủ dự án.
- Người dùng có thể **mang bằng chứng uy tín đi nơi khác** (kiểm chứng độc lập với app).
- Đúng nhánh blockchain của đề tài số 10, và nối tiếp kinh nghiệm của Hoàng từ dự án VolFee-AMM.

### 7.2 Ghi gì lên chuỗi

Chỉ ghi **mã băm cam kết (commitment)**, không ghi dữ liệu:

```
commitment = keccak256( phiếu_giao_dịch_chuẩn_hoá || muối_ngẫu_nhiên )
```

- `phiếu_giao_dịch_chuẩn_hoá` gồm: id phiếu, loại, khoảng giá trị, ngày, id ẩn danh của hai bên (không phải tên, không phải email).
- `muối_ngẫu_nhiên` giữ ngoài chuỗi. **Xoá muối là bằng chứng không còn liên kết được với ai** → cách xử lý quyền xoá dữ liệu cá nhân (cần đối chiếu mục 3).
- Khi người dùng muốn chứng minh với bên thứ ba: đưa phiếu + muối, bên thứ ba tự tính lại mã băm và so với chuỗi.

### 7.3 Lựa chọn kỹ thuật (đề xuất, chốt khi bắt đầu giai đoạn)

| Lựa chọn | Mô tả | Ghi chú |
| --- | --- | --- |
| **Ethereum Attestation Service (EAS)** trên testnet (ví dụ Sepolia hoặc testnet của một mạng lớp 2) | Dùng hạ tầng chứng thực có sẵn, định nghĩa một schema "giao dịch đã xác nhận" | Ít code hợp đồng tự viết, dễ kiểm chứng, có công cụ xem sẵn |
| **Hợp đồng Solidity tự viết** (Foundry) | Hợp đồng `ReceiptRegistry`: `submit(commitment)` chỉ nhận khi có chữ ký của **cả hai bên** | Thể hiện năng lực viết hợp đồng thông minh tốt hơn cho đồ án; phải tự test và tự kiểm tra bảo mật |
| **Gom nhiều phiếu thành cây Merkle**, ghi gốc cây định kỳ | Rẻ phí, mỗi phiếu chứng minh bằng đường đi trong cây | Có thể kết hợp với một trong hai lựa chọn trên |

**Đề xuất:** hợp đồng tự viết + gom Merkle mỗi ngày, vì cho đồ án nhiều nội dung kỹ thuật để trình bày; dùng EAS làm phương án dự phòng.

### 7.4 Ai trả phí giao dịch

- Testnet nên phí bằng token thử nghiệm miễn phí.
- Người dùng **không cần ví crypto**: máy chủ ký và gửi giao dịch gom Merkle bằng một ví dịch vụ (khoá giữ trong biến môi trường, chỉ có token testnet).
- Người dùng muốn tự kiểm chứng thì dùng trang "Kiểm chứng bằng chứng" (nhập phiếu + muối, trang tự đọc chuỗi và so).

### 7.5 Kiểm thử hợp đồng

- Unit test Foundry: chỉ nhận khi đủ hai chữ ký, chống gửi lại (replay), sự kiện phát ra đúng.
- Fuzz test cho hàm kiểm tra chữ ký và Merkle proof.
- Chạy công cụ phân tích tĩnh (ví dụ Slither) trong CI.
- Ghi rõ trong README: **hợp đồng chưa được kiểm toán, chỉ dùng trên testnet**.

---

## 8. Mô hình doanh thu

Nguyên tắc từ `README.md` mục 4.4 được giữ tuyệt đối. Các phương án:

| Phương án | Mô tả | Được | Rủi ro / ranh giới |
| --- | --- | --- | --- |
| **Gói nâng cao cho người dùng** | Theo dõi không giới hạn số nơi, xuất báo cáo PDF "hồ sơ nơi tôi sắp trả trước", nhận thông báo sớm hơn | Người trả tiền chính là người được bảo vệ, không xung đột lợi ích | Phần cảnh báo cơ bản **luôn miễn phí** |
| **Gói cho doanh nghiệp đã nhận nhà** | Công cụ trả lời, trang thông tin đẹp hơn, thống kê lượt xem nhà | Có nguồn thu từ phía doanh nghiệp | **Tuyệt đối không** ảnh hưởng mức cảnh báo, sương mù, thứ tự hiển thị. Ghi rõ trên trang nhà: "Doanh nghiệp này dùng gói trả phí. Gói trả phí không ảnh hưởng cảnh báo" |
| **Hoa hồng giới thiệu** | Giới thiệu sản phẩm bảo vệ người tiêu dùng (ví dụ bảo hiểm) | | Công khai là liên kết có hoa hồng, tách khỏi thẻ cảnh báo, không bao giờ đặt trong luồng đang báo 🔴. Kiểm tra quy định về giới thiệu sản phẩm tài chính trước khi làm |
| **Bán dữ liệu người dùng** | | | **Cấm** |
| **Giữ tiền, cho vay, hưởng lãi trên tiền người dùng** | | | **Cấm** (cần giấy phép) |

Đối với đồ án: chỉ cần **trình bày mô hình** và có trang giá thử nghiệm; không bắt buộc thu tiền thật.

---

## 9. Kiến trúc thay đổi

```
Web app (như giai đoạn 1, 2)
  + màn: Tài khoản, Bình luận, Nhận nhà, Phiếu giao dịch, Lời chào, Hồ sơ chia sẻ, Kiểm chứng

Máy chủ (nâng cấp từ máy chủ nhỏ)
  + PostgreSQL: users, businesses_claims, comments, moderation_log,
                receipts, receipt_confirmations, greetings, share_links
  + Hàng đợi kiểm duyệt, trang quản trị cho người kiểm duyệt
  + Dịch vụ gom Merkle hằng ngày → gửi gốc cây lên hợp đồng testnet

Hợp đồng thông minh (contracts/, Foundry)
  ReceiptRegistry.sol

Pipeline dữ liệu công khai: giữ nguyên giai đoạn 1
```

Dữ liệu nhà cá nhân của giai đoạn 2 **vẫn không lên máy chủ**.

---

## 10. Kiểm thử và đánh giá

| Loại | Nội dung |
| --- | --- |
| Bảo mật tài khoản | Đăng nhập, khôi phục, giới hạn đăng nhập sai, phiên |
| Kiểm duyệt | Bộ lọc tự động, hàng chờ, quy trình khiếu nại – gỡ, nhật ký |
| Phiếu giao dịch | Luồng hai chiều, chống tự tạo phiếu ảo, thu hồi link chia sẻ |
| Blockchain | Unit + fuzz test hợp đồng, kiểm chứng đầu cuối (tạo phiếu → gom → lên chuỗi → kiểm chứng bằng trang riêng), test xoá muối |
| Quyền riêng tư | Xuất và xoá dữ liệu tài khoản; xác nhận không có dữ liệu cá nhân trên chuỗi |
| Người dùng thử | Nhóm nhỏ có mời, kịch bản mua bán đồ cũ giữa hai người lạ |

## 11. Lịch làm đề xuất (6–8 tuần, sau khi xong mục 3)

| Tuần | Việc |
| --- | --- |
| 1 | Hoàn tất mục 3 (pháp lý), chốt kiến trúc, database |
| 2 | Tài khoản, quyền riêng tư (xuất / xoá) |
| 3 | Bình luận, kiểm duyệt, chính sách cộng đồng |
| 4 | Doanh nghiệp nhận nhà, phản hồi cảnh báo |
| 5 | Phiếu giao dịch hai chiều, hồ sơ chia sẻ, lời chào giữa các nhà |
| 6 | Hợp đồng thông minh, gom Merkle, trang kiểm chứng |
| 7 | Trang giá thử nghiệm, người dùng thử nhóm mời |
| 8 | Sửa theo góp ý, viết kết quả |

## 12. Định nghĩa hoàn thành

- [ ] Mục 3 có câu trả lời bằng văn bản, ghi trong `docs/decisions/`.
- [ ] Tài khoản, bình luận có kiểm duyệt, nhận nhà doanh nghiệp chạy đầu cuối.
- [ ] Phiếu giao dịch hai chiều, hồ sơ chia sẻ, lời chào giữa các nhà chạy đầu cuối.
- [ ] Bằng chứng giao dịch kiểm chứng được độc lập qua testnet; không có dữ liệu cá nhân trên chuỗi.
- [ ] Hợp đồng có unit test, fuzz test, phân tích tĩnh trong CI.
- [ ] Mô hình doanh thu trình bày rõ, có trang giá thử nghiệm, tuân thủ mục 8.
- [ ] Nhóm người dùng thử hoàn thành kịch bản, có ghi chép.

## 13. Rủi ro

| Rủi ro | Cách giảm |
| --- | --- |
| Bị xếp vào "mạng xã hội" cần giấy phép | Phương án demo đóng (mục 3) |
| Bình luận bôi nhọ doanh nghiệp | Bình luận không ảnh hưởng cảnh báo, kiểm duyệt, thông báo và gỡ, quyền phản hồi |
| Tự tạo phiếu giao dịch ảo để "đánh bóng" | Giới hạn theo cặp, trọng số tài khoản mới, không có điểm tổng; nói rõ giới hạn |
| Dữ liệu cá nhân bị suy ra từ chuỗi | Chỉ ghi mã băm có muối, id ẩn danh, gom Merkle |
| Khoá ví dịch vụ bị lộ | Chỉ có token testnet, xoay khoá, lưu trong kho bí mật của nền tảng chạy |
| Phạm vi quá lớn cho thời gian còn lại | Ưu tiên theo thứ tự: phiếu giao dịch + blockchain (phần đề tài) → nhận nhà → bình luận |

## 14. Câu hỏi mở

1. Giảng viên hướng dẫn muốn phần blockchain sâu tới đâu (dùng EAS có sẵn, hay phải tự viết hợp đồng).
2. Mở công khai hay chỉ demo đóng (phụ thuộc mục 3).
3. Dùng mạng testnet nào.
4. Thứ tự ưu tiên nếu thiếu thời gian (đề xuất ở mục 13).
