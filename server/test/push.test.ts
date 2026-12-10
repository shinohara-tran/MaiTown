// Kiểm tra mã hoá Web Push bằng http_ece (cài đặt độc lập, của tác giả RFC 8188) và chữ ký VAPID.
import assert from "node:assert/strict";
import { createECDH, randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import { test } from "node:test";
import { b64u, encrypt, unb64u, vapidAuth } from "../src/push.ts";

const ece = createRequire(import.meta.url)("http_ece");

test("trình duyệt giải mã được thân thông báo", async () => {
  const ua = createECDH("prime256v1");
  ua.generateKeys();
  const auth = randomBytes(16);
  const payload = JSON.stringify({ title: "XYZ Gym", body: "Vừa có tên trong danh sách nợ BHXH công bố 02/12." });
  const body = await encrypt({ endpoint: "https://push.example/x", keys: { p256dh: b64u(ua.getPublicKey()), auth: b64u(auth) } }, payload);
  const plain = ece.decrypt(Buffer.from(body), { version: "aes128gcm", privateKey: ua, authSecret: auth });
  assert.equal(plain.toString("utf8"), payload);
});

test("JWT VAPID đúng aud và kiểm được chữ ký", async () => {
  const pair = (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"])) as CryptoKeyPair;
  const pub = b64u(new Uint8Array((await crypto.subtle.exportKey("raw", pair.publicKey)) as ArrayBuffer));
  const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
  const h = await vapidAuth("https://fcm.googleapis.com/fcm/send/abc", jwk, pub, "https://example.org/");
  const [, t, k] = h.match(/^vapid t=([^,]+), k=(.+)$/)!;
  assert.equal(k, pub);
  const [head, claims, sig] = t.split(".");
  assert.equal(JSON.parse(Buffer.from(claims, "base64url").toString()).aud, "https://fcm.googleapis.com");
  const ok = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, pair.publicKey, unb64u(sig), new TextEncoder().encode(`${head}.${claims}`));
  assert.ok(ok);
});
