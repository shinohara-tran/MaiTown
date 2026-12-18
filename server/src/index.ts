// Máy chủ nhỏ của Phố Mai (GIAI-DOAN-1.md mục 12) trên Cloudflare Workers + D1.
// Không tài khoản người dùng, không lưu vị trí, không ghi IP vào database.

import { type PushTarget, send } from "./push";
import { checkContribution, checkSubscription } from "./validate";

export interface Env {
  DB: D1Database;
  DATA_URL: string; // gốc nhánh data, ví dụ https://raw.githubusercontent.com/<chủ>/<repo>/data
  APP_URL: string; // địa chỉ web, mở khi bấm thông báo
  ALLOWED_ORIGINS: string; // cách nhau bằng dấu phẩy
  TURNSTILE_SITE_KEY: string;
  VAPID_PUBLIC_KEY: string;
  // Bí mật (wrangler secret / bảng điều khiển Cloudflare):
  VAPID_PRIVATE_JWK: string;
  TURNSTILE_SECRET: string;
  ADMIN_PASSWORD: string;
  PIPELINE_KEY: string;
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS subscriptions (id TEXT PRIMARY KEY, endpoint TEXT UNIQUE NOT NULL, keys_json TEXT NOT NULL,
    place_ids_json TEXT NOT NULL, created_at TEXT NOT NULL, last_sent_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS contributions (id TEXT PRIMARY KEY, kind TEXT NOT NULL, target_id TEXT, target_name TEXT,
    source_url TEXT NOT NULL, description TEXT, status TEXT NOT NULL DEFAULT 'pending', note TEXT, created_at TEXT NOT NULL, decided_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS state (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
];
let schemaReady = false;
async function db(env: Env): Promise<D1Database> {
  if (!schemaReady) { await env.DB.batch(SCHEMA.map((s) => env.DB.prepare(s))); schemaReady = true; }
  return env.DB;
}

// Giới hạn tần suất trong bộ nhớ của isolate, không ghi IP đi đâu.
// shortcut: mỗi isolate đếm riêng nên giới hạn thật lỏng hơn con số này; đủ chặn spam thô, cần Rate Limiting binding nếu bị tấn công thật.
const hits = new Map<string, number[]>();
function limited(ip: string, bucket: string, max: number): boolean {
  const k = `${bucket}:${ip}`, now = Date.now();
  const recent = (hits.get(k) ?? []).filter((t) => now - t < 3600_000);
  recent.push(now);
  hits.set(k, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > max;
}

const now = () => new Date().toISOString();
const json = (body: unknown, status = 200, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...headers } });

function cors(req: Request, env: Env): Record<string, string> {
  const origin = req.headers.get("Origin") ?? "";
  if (!env.ALLOWED_ORIGINS.split(",").map((s) => s.trim()).includes(origin)) return {};
  return { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "GET, PUT, POST, DELETE", "Access-Control-Allow-Headers": "Content-Type", Vary: "Origin" };
}

async function readJson(req: Request): Promise<unknown> {
  if (Number(req.headers.get("Content-Length") ?? 0) > 16_000) throw new Error("Thân yêu cầu quá dài");
  return req.json();
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const path = url.pathname;
    if (path === "/admin" || path.startsWith("/admin/")) return admin(req, env, path);

    const ch = cors(req, env);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: ch });
    const ip = req.headers.get("CF-Connecting-IP") ?? "?";
    try {
      if (req.method === "GET" && path === "/api/health") return json({ ok: true }, 200, ch);
      if (req.method === "GET" && path === "/api/config")
        return json({ vapid_public_key: env.VAPID_PUBLIC_KEY, turnstile_site_key: env.TURNSTILE_SITE_KEY }, 200, ch);

      if (req.method === "PUT" && path === "/api/subscriptions") {
        if (limited(ip, "sub", 60)) return json({ error: "Thử lại sau ít phút." }, 429, ch);
        const body = checkSubscription(await readJson(req));
        const d = await db(env);
        const old = await d.prepare("SELECT id FROM subscriptions WHERE endpoint = ?").bind(body.subscription.endpoint).first<{ id: string }>();
        const id = old?.id ?? crypto.randomUUID();
        await d.prepare(`INSERT INTO subscriptions (id, endpoint, keys_json, place_ids_json, created_at) VALUES (?, ?, ?, ?, ?)
          ON CONFLICT(endpoint) DO UPDATE SET keys_json = excluded.keys_json, place_ids_json = excluded.place_ids_json`)
          .bind(id, body.subscription.endpoint, JSON.stringify(body.subscription.keys), JSON.stringify(body.place_ids), now()).run();
        return json({ subscription_id: id }, 200, ch);
      }

      const del = path.match(/^\/api\/subscriptions\/([0-9a-f-]{36})$/);
      if (req.method === "DELETE" && del) {
        await (await db(env)).prepare("DELETE FROM subscriptions WHERE id = ?").bind(del[1]).run();
        return new Response(null, { status: 204, headers: ch });
      }

      if (req.method === "POST" && path === "/api/contributions") {
        if (limited(ip, "contrib", 10)) return json({ error: "Bạn đã gửi nhiều phiếu trong giờ qua. Thử lại sau." }, 429, ch);
        const c = checkContribution(await readJson(req));
        if (!(await turnstileOk(c.turnstile_token, ip, env))) return json({ error: "Chưa qua bước kiểm tra chống spam. Tải lại trang rồi thử lại." }, 400, ch);
        await (await db(env)).prepare(`INSERT INTO contributions (id, kind, target_id, target_name, source_url, description, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)`).bind(crypto.randomUUID(), c.kind, c.target_id, c.target_name, c.source_url, c.description, now()).run();
        return json({ status: "pending" }, 201, ch);
      }

      if (req.method === "POST" && path === "/api/internal/changes") {
        if (!env.PIPELINE_KEY || !same(req.headers.get("X-Pipeline-Key") ?? "", env.PIPELINE_KEY)) return json({ error: "forbidden" }, 403);
        return json(await notify(env));
      }
      return json({ error: "Không có đường dẫn này" }, 404, ch);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      return json({ error: msg }, e instanceof SyntaxError || e instanceof TypeError ? 400 : 500, ch);
    }
  },

  // Mỗi giờ: xem nhánh data có phiên bản mới thì gửi thông báo; dọn phiếu cũ.
  async scheduled(_: ScheduledController, env: Env): Promise<void> {
    await notify(env);
    await (await db(env)).prepare(`UPDATE contributions SET description = NULL
      WHERE status != 'pending' AND decided_at < datetime('now', '-180 days')`).run();
  },
};

async function turnstileOk(token: string, ip: string, env: Env): Promise<boolean> {
  const form = new FormData();
  form.append("secret", env.TURNSTILE_SECRET);
  form.append("response", token);
  form.append("remoteip", ip);
  const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
  return ((await r.json()) as { success?: boolean }).success === true;
}

interface Change { id: string; kind: string; summary_vi: string }

/** Đọc changes-<ngày>.json của phiên bản mới nhất (nếu chưa xử lý) và gửi cho người đang theo dõi. */
export async function notify(env: Env): Promise<{ version: string; changes: number; sent: number; removed: number; skipped?: boolean }> {
  const get = async (p: string) => {
    const r = await fetch(`${env.DATA_URL}/${p}`, { cf: { cacheTtl: 60 } } as RequestInit);
    if (!r.ok) throw new Error(`Không tải được ${p}: ${r.status}`);
    return r.json() as Promise<any>;
  };
  const d = await db(env);
  const latest = await get("latest.json");
  const version: string = latest.version;
  const done = await d.prepare("SELECT value FROM state WHERE key = 'last_version'").first<{ value: string }>();
  if (done?.value === version) return { version, changes: 0, sent: 0, removed: 0, skipped: true };

  const changes: Change[] = (await get(`changes-${version.slice(1)}.json`)).changes;
  let sent = 0, removed = 0;
  if (changes.length) {
    const [places, entities] = await Promise.all([get(`${version}/places-hanoi.json`), get(`${version}/entities.json`)]);
    const name = new Map<string, string>();
    for (const p of places) name.set(p.id, p.display_name);
    for (const e of entities) name.set(e.id, e.stock_ticker ? `${e.stock_ticker}: ${e.legal_name.value}` : e.legal_name.value);
    const byId = new Map<string, Change[]>();
    for (const c of changes) byId.set(c.id, [...(byId.get(c.id) ?? []), c]);

    const vapid = { privateJwk: JSON.parse(env.VAPID_PRIVATE_JWK) as JsonWebKey, publicKey: env.VAPID_PUBLIC_KEY, subject: env.APP_URL };
    const subs = await d.prepare("SELECT id, endpoint, keys_json, place_ids_json FROM subscriptions").all<{ id: string; endpoint: string; keys_json: string; place_ids_json: string }>();
    for (const s of subs.results) {
      const hit = (JSON.parse(s.place_ids_json) as string[]).filter((id) => byId.has(id));
      if (!hit.length) continue;
      const first = hit[0];
      const body = byId.get(first)![0].summary_vi + (hit.length > 1 ? ` Và ${hit.length - 1} nơi khác bạn theo dõi cũng có thay đổi.` : "");
      const payload = JSON.stringify({ title: name.get(first) ?? "Một nơi bạn theo dõi", body, url: `${env.APP_URL}?place=${encodeURIComponent(first)}` });
      const target: PushTarget = { endpoint: s.endpoint, keys: JSON.parse(s.keys_json) };
      const status = await send(target, payload, vapid).catch(() => 0);
      if (status === 404 || status === 410) { await d.prepare("DELETE FROM subscriptions WHERE id = ?").bind(s.id).run(); removed++; }
      else if (status >= 200 && status < 300) { await d.prepare("UPDATE subscriptions SET last_sent_at = ? WHERE id = ?").bind(now(), s.id).run(); sent++; }
    }
  }
  await d.prepare("INSERT INTO state (key, value) VALUES ('last_version', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(version).run();
  return { version, changes: changes.length, sent, removed };
}

// ---------- trang duyệt ----------

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function authorized(req: Request, env: Env): boolean {
  const h = req.headers.get("Authorization") ?? "";
  if (!env.ADMIN_PASSWORD || !h.startsWith("Basic ")) return false;
  return same(atob(h.slice(6)).split(":").slice(1).join(":"), env.ADMIN_PASSWORD);
}

/** So sánh thời gian cố định để không lộ mật khẩu hay khoá qua thời gian phản hồi. */
function same(x: string, y: string): boolean {
  const a = new TextEncoder().encode(x), b = new TextEncoder().encode(y);
  return a.length === b.length && crypto.subtle.timingSafeEqual(a, b);
}

async function admin(req: Request, env: Env, path: string): Promise<Response> {
  if (!authorized(req, env))
    return new Response("Cần đăng nhập.", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="Pho Mai admin", charset="UTF-8"' } });
  const d = await db(env);
  const decide = path.match(/^\/admin\/contributions\/([0-9a-f-]{36})\/decision$/);
  if (req.method === "POST" && decide) {
    if (req.headers.get("Origin") !== new URL(req.url).origin) return new Response("Sai nguồn gửi.", { status: 403 });
    const form = await req.formData();
    const decision = form.get("decision");
    if (decision !== "accept" && decision !== "reject") return new Response("Quyết định không hợp lệ.", { status: 400 });
    await d.prepare("UPDATE contributions SET status = ?, note = ?, decided_at = ? WHERE id = ?")
      .bind(decision === "accept" ? "accepted" : "rejected", String(form.get("note") ?? "").slice(0, 500), now(), decide[1]).run();
    return Response.redirect(new URL("/admin", req.url).toString(), 303);
  }
  if (req.method !== "GET" || path !== "/admin") return new Response("Không có trang này.", { status: 404 });

  const rows = (await d.prepare("SELECT * FROM contributions ORDER BY status = 'pending' DESC, created_at DESC LIMIT 200").all<Record<string, string>>()).results;
  const subs = await d.prepare("SELECT COUNT(*) AS n FROM subscriptions").first<{ n: number }>();
  const last = await d.prepare("SELECT value FROM state WHERE key = 'last_version'").first<{ value: string }>();
  const kind = (k: string) => (k === "add_place" ? "Đề nghị thêm nơi" : "Báo dữ liệu sai");
  const html = `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Duyệt phiếu, Phố Mai</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:860px;margin:24px auto;padding:0 16px;color:#231B3A}
article{border:1.5px solid #E3DDF0;border-radius:12px;padding:14px 16px;margin:12px 0}article.done{opacity:.6}
h1{font-size:1.5rem}small{color:#5C5470}form{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
input[name=note]{flex:1;min-width:200px;padding:8px;border:1.5px solid #CFC6E4;border-radius:8px}
button{padding:8px 14px;border-radius:8px;border:1.5px solid #CFC6E4;background:#fff;font:inherit;cursor:pointer}
button[value=accept]{background:#5B3FD6;color:#fff;border-color:#5B3FD6}p.desc{white-space:pre-wrap}</style>
<h1>Phiếu đóng góp</h1>
<p><small>${subs?.n ?? 0} đăng ký thông báo. Phiên bản dữ liệu đã gửi thông báo: ${esc(last?.value ?? "chưa có")}.
Chấp nhận nghĩa là bạn sẽ tự nhập dữ liệu vào <code>pipeline/manual/*.csv</code> với nguồn này.</small></p>
${rows.length ? "" : "<p>Chưa có phiếu nào.</p>"}
${rows.map((r) => `<article class="${r.status === "pending" ? "" : "done"}">
<strong>${kind(r.kind)}</strong> ${r.target_name ? `cho <em>${esc(r.target_name)}</em> <small>(${esc(r.target_id)})</small>` : ""}
<br><small>${esc(r.created_at.slice(0, 16).replace("T", " "))}, trạng thái: ${esc(r.status)}${r.note ? `, ghi chú: ${esc(r.note)}` : ""}</small>
<p class="desc">${esc(r.description ?? "(đã xoá mô tả sau 180 ngày)")}</p>
<p>Nguồn: <a href="${esc(r.source_url)}" target="_blank" rel="noopener noreferrer nofollow">${esc(r.source_url)}</a></p>
${r.status === "pending" ? `<form method="post" action="/admin/contributions/${esc(r.id)}/decision">
<input name="note" placeholder="Ghi chú (bắt buộc khi từ chối)" maxlength="500">
<button name="decision" value="accept">Chấp nhận</button><button name="decision" value="reject">Từ chối</button></form>` : ""}
</article>`).join("")}`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Frame-Options": "DENY" } });
}
