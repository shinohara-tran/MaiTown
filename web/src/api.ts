// Nói chuyện với máy chủ nhỏ (server/). Không có VITE_API_URL thì web chạy như cũ: theo dõi chỉ trên máy, báo sai qua GitHub.

export const API = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") || null;
const SUB_KEY = "pho-mai-sub";

type Config = { vapid_public_key: string; turnstile_site_key: string };
let config: Promise<Config> | null = null;
export const getConfig = () =>
  (config ??= fetch(`${API}/api/config`)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Máy chủ chưa trả lời"))))
    .catch((e: Error) => { config = null; throw e.message.startsWith("Máy chủ") ? e : new Error("Chưa kết nối được máy chủ. Kiểm tra mạng rồi thử lại."); })); // lỗi thì lần sau hỏi lại, không nhớ lỗi mãi

async function call(method: string, path: string, body?: unknown): Promise<Response> {
  const r = await fetch(`${API}${path}`, { method, headers: body ? { "Content-Type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined })
    .catch(() => { throw new Error("Chưa kết nối được máy chủ. Kiểm tra mạng rồi thử lại."); });
  if (!r.ok && r.status !== 204) throw new Error(((await r.json().catch(() => ({}))) as { error?: string }).error ?? `Máy chủ báo lỗi ${r.status}`);
  return r;
}

export const pushSupported = () => !!API && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
export const pushOn = () => pushSupported() && Notification.permission === "granted" && !!localStorage.getItem(SUB_KEY);

const key = (b64: string) => Uint8Array.from(atob(b64.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/** Xin quyền, đăng ký push, gửi danh sách nơi theo dõi lên máy chủ. Trả false nếu người dùng từ chối. */
export async function enablePush(placeIds: string[]): Promise<boolean> {
  if (await Notification.requestPermission() !== "granted") return false;
  const reg = await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
  await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription())
    ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key((await getConfig()).vapid_public_key) }));
  const r = await call("PUT", "/api/subscriptions", { subscription: sub.toJSON(), place_ids: placeIds });
  localStorage.setItem(SUB_KEY, ((await r.json()) as { subscription_id: string }).subscription_id);
  return true;
}

/** Cập nhật danh sách nơi theo dõi trên máy chủ (chỉ khi đã bật thông báo). */
export async function syncPush(placeIds: string[]): Promise<void> {
  if (!pushOn()) return;
  const sub = await (await navigator.serviceWorker.getRegistration(`${import.meta.env.BASE_URL}`))?.pushManager.getSubscription();
  if (sub) await call("PUT", "/api/subscriptions", { subscription: sub.toJSON(), place_ids: placeIds });
}

/** Xoá đăng ký khỏi máy chủ và huỷ push trên máy. */
export async function disablePush(): Promise<void> {
  const id = localStorage.getItem(SUB_KEY);
  localStorage.removeItem(SUB_KEY); // trên máy coi như tắt ngay, giao diện không còn ghi "đang bật"
  // Huỷ push trên máy trước lệnh xoá: lệnh xoá có lỗi mạng thì máy chủ gửi tới địa chỉ đã huỷ sẽ nhận 410 và tự xoá.
  await (await navigator.serviceWorker?.getRegistration(`${import.meta.env.BASE_URL}`))?.pushManager.getSubscription().then((s) => s?.unsubscribe());
  if (id) await call("DELETE", `/api/subscriptions/${id}`);
}

export type Contribution = {
  kind: "add_place" | "report_error";
  target_id?: string;
  target_name?: string;
  source_url: string;
  description: string;
  confirmed: boolean;
  turnstile_token: string;
};
export const contribute = (c: Contribution) => call("POST", "/api/contributions", c);
