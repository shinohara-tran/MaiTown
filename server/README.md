# Máy chủ nhỏ Phố Mai (Cloudflare Workers + D1)

Làm 4 việc (GIAI-DOAN-1.md mục 12):

- giữ đăng ký thông báo đẩy;
- nhận phiếu đóng góp;
- mỗi giờ xem nhánh `data` có phiên bản mới không, có thì gửi thông báo cho người đang theo dõi nơi có thay đổi;
- trang duyệt phiếu `/admin`.

Máy chủ không có tài khoản người dùng, không lưu vị trí và không ghi IP vào database.

| Đường dẫn | Việc |
| --- | --- |
| `GET /api/health` | Kiểm tra máy chủ còn sống |
| `GET /api/config` | Khoá công khai VAPID và site key Turnstile cho web |
| `PUT /api/subscriptions` | `{ subscription, place_ids }`: tạo hoặc cập nhật, trả `subscription_id` |
| `DELETE /api/subscriptions/{id}` | Xoá hẳn |
| `POST /api/contributions` | Phiếu đóng góp, có kiểm tra Turnstile |
| `POST /api/internal/changes` | Gửi thông báo ngay, không chờ lịch mỗi giờ. Header `X-Pipeline-Key` |
| `GET /admin` | Trang duyệt, đăng nhập bằng `ADMIN_PASSWORD` |

## Triển khai lần đầu

Làm theo đúng thứ tự dưới đây. Bước nào cần dán khoá thì làm đúng chỗ ghi: **khoá bí mật chỉ dán vào bảng điều khiển Cloudflare, không đưa vào file nào trong repo.**

### 1. Tạo database D1

1. Vào https://dash.cloudflare.com, chọn **Storage & databases → D1 SQL database → Create database**.
2. Đặt tên `pho-mai`, bấm **Create**.
3. Chép **Database ID** (dạng `xxxxxxxx-xxxx-...`) rồi dán vào `wrangler.toml`, thay cho `DIEN-ID-D1-VAO-DAY`. ID này không phải bí mật.

Bảng do máy chủ tự tạo ở lần gọi đầu tiên, không phải chạy migration.

### 2. Tạo khoá VAPID cho thông báo đẩy

```powershell
cd server; npm install; npm run vapid
```

Lệnh in ra hai dòng:

- `VAPID_PUBLIC_KEY`: dán vào `wrangler.toml` (dòng `VAPID_PUBLIC_KEY = ""`).
- `VAPID_PRIVATE_JWK`: **bí mật**. Giữ cửa sổ này để dán ở bước 5. Đừng lưu khoá này vào file trong repo.

Lưu ý: nếu sau này đổi khoá VAPID, mọi đăng ký cũ sẽ hỏng và người dùng phải bật thông báo lại.

### 3. Tạo widget Turnstile (chống spam)

1. Trong bảng điều khiển, chọn **Turnstile → Add widget**.
2. Đặt tên `Pho Mai`, thêm 2 hostname: `shinohara-tran.github.io` và `localhost`. Chế độ: **Managed**.
3. Bạn nhận được 2 khoá:
   - **Site key**: công khai, dán vào `wrangler.toml` (dòng `TURNSTILE_SITE_KEY = ""`).
   - **Secret key**: bí mật, giữ để dán ở bước 5.

### 4. Đưa `wrangler.toml` lên GitHub

Commit và push `server/wrangler.toml` đã điền 3 giá trị công khai: ID D1, `VAPID_PUBLIC_KEY`, `TURNSTILE_SITE_KEY`.

### 5. Tạo Worker từ repo GitHub

1. Chọn **Workers & Pages → Create → Import a repository**, rồi chọn `shinohara-tran/MaiTown`.
2. Điền cấu hình build:
   - Project name: `maitown` (phải trùng `name` trong `wrangler.toml`)
   - **Root directory: `server`**
   - Build command: để trống
   - Deploy command: `npx wrangler deploy`
3. Bấm **Deploy**. Lần đầu có thể báo lỗi vì chưa có khoá bí mật. Bạn vẫn làm tiếp các bước sau.
4. Mở Worker `maitown`, chọn **Settings → Variables and Secrets**. Thêm 4 mục, loại **Secret**:

   | Tên | Giá trị |
   | --- | --- |
   | `VAPID_PRIVATE_JWK` | Dòng JSON bí mật ở bước 2 |
   | `TURNSTILE_SECRET` | Secret key ở bước 3 |
   | `ADMIN_PASSWORD` | Mật khẩu dài bạn tự đặt, dùng cho trang duyệt |
   | `PIPELINE_KEY` | Một chuỗi ngẫu nhiên dài bạn tự đặt |

5. Vào **Deployments** và deploy lại (hoặc push một commit bất kỳ).

Từ giờ, mỗi lần push lên `main`, Cloudflare tự deploy lại. Muốn chỉ deploy khi sửa `server/`: **Settings → Build → Build watch paths**, điền `server/*`.

### 6. Kiểm tra máy chủ

Mở `https://maitown.<subdomain>.workers.dev/api/health`. Trang hiện `{"ok":true}` là máy chủ đã chạy.

### 7. Nối web với máy chủ

1. Trên GitHub, vào **Settings → Secrets and variables → Actions → tab Variables → New repository variable**.
2. Name: `API_URL`, Value: `https://maitown.<subdomain>.workers.dev` (không có `/` ở cuối).
3. Vào tab **Actions → Pages → Run workflow**.

Khi build xong, web có thêm:

- nút bật thông báo sau khi bạn bấm Theo dõi;
- form "Báo dữ liệu sai" và "Đề nghị thêm nơi này";
- mục "Máy chủ giữ gì" trong hộp Nguồn và cách tính.

### 8. Duyệt phiếu

Mở `https://maitown.<subdomain>.workers.dev/admin`. Tên đăng nhập gõ gì cũng được, mật khẩu là `ADMIN_PASSWORD`.

**Chấp nhận** một phiếu chỉ đánh dấu phiếu đó. Dữ liệu chỉ vào phố khi bạn tự nhập nguồn vào `pipeline/manual/*.csv` rồi chạy pipeline.

## Thông báo đẩy chạy thế nào

1. Bạn chạy pipeline, rồi đẩy phiên bản mới lên nhánh `data`, gồm `latest.json` và `changes-<ngày>.json`.
2. Trong vòng 1 giờ (lịch `17 * * * *`), máy chủ thấy `latest.json` đổi phiên bản. Máy chủ đọc `changes-<ngày>.json` rồi gửi thông báo cho đăng ký nào đang theo dõi nơi có thay đổi.
3. Mỗi phiên bản chỉ được gửi một lần.
4. Đăng ký mà dịch vụ push trả 404 hoặc 410 thì máy chủ tự xoá.

Muốn gửi ngay mà không chờ lịch:

```powershell
curl.exe -X POST -H "X-Pipeline-Key: <PIPELINE_KEY>" https://maitown.<subdomain>.workers.dev/api/internal/changes
```

## Chạy thử trên máy

1. Tạo `server/.dev.vars` (git đã bỏ qua file này) với các khoá thử. Turnstile có sẵn cặp khoá thử luôn đạt: site key `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA`.
2. Chạy `npm run dev`.

Test: `npm test`. Test kiểm tra:

- mã hoá thân thông báo, bằng cách giải mã lại với thư viện độc lập `http_ece`;
- chữ ký VAPID;
- phần kiểm tra dữ liệu người dùng gửi lên.
