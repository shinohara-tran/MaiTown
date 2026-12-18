// Kiểm tra dữ liệu người dùng gửi lên (ranh giới tin cậy). Ném TypeError với câu tiếng Việt khi sai.

const ID = /^[a-z0-9-]{1,80}$/;

const fail = (msg: string): never => { throw new TypeError(msg); };
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : fail("Thân yêu cầu phải là object JSON"));
const str = (v: unknown, name: string, max: number): string =>
  typeof v === "string" && v.length > 0 && v.length <= max ? v : fail(`${name} thiếu hoặc dài quá ${max} ký tự`);

export function checkSubscription(input: unknown) {
  const body = obj(input);
  const sub = obj(body.subscription);
  const endpoint = str(sub.endpoint, "endpoint", 1000);
  if (!endpoint.startsWith("https://")) fail("endpoint phải là https");
  const keys = obj(sub.keys);
  const ids = Array.isArray(body.place_ids) ? body.place_ids : fail("place_ids phải là mảng");
  if (ids.length > 300) fail("Theo dõi tối đa 300 nơi");
  return {
    subscription: { endpoint, keys: { p256dh: str(keys.p256dh, "p256dh", 200), auth: str(keys.auth, "auth", 100) } },
    place_ids: [...new Set(ids.map((x) => (typeof x === "string" && ID.test(x) ? x : fail("place_ids có id không hợp lệ"))))],
  };
}

export function checkContribution(input: unknown) {
  const b = obj(input);
  const kind = b.kind === "add_place" || b.kind === "report_error" ? b.kind : fail("kind phải là add_place hoặc report_error");
  const source_url = str(b.source_url, "Link nguồn", 1000);
  let u: URL | null = null;
  try { u = new URL(source_url); } catch { /* báo ở dưới */ }
  if (!u || (u.protocol !== "https:" && u.protocol !== "http:")) fail("Link nguồn phải bắt đầu bằng http:// hoặc https://");
  if (b.confirmed !== true) fail("Cần xác nhận thông tin có nguồn");
  const target_id = b.target_id == null || b.target_id === "" ? null : typeof b.target_id === "string" && ID.test(b.target_id) ? b.target_id : fail("target_id không hợp lệ");
  if (kind === "report_error" && !target_id) fail("Báo dữ liệu sai cần chỉ rõ nơi nào");
  const target_name = b.target_name == null || b.target_name === "" ? null : str(b.target_name, "Tên nơi", 200);
  if (kind === "add_place" && !target_name) fail("Đề nghị thêm nơi cần tên nơi"); // không có tên thì người duyệt không biết tìm nơi nào
  return {
    kind,
    target_id,
    target_name,
    source_url,
    description: str(b.description, "Mô tả", 500),
    turnstile_token: str(b.turnstile_token, "Bước chống spam", 2048),
  };
}
