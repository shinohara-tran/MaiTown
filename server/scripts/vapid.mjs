// Tạo cặp khoá VAPID cho Web Push. Chạy một lần: npm run vapid
// In khoá công khai (dán vào VAPID_PUBLIC_KEY) và khoá bí mật dạng JWK (dán vào secret VAPID_PRIVATE_JWK).
const { publicKey, privateKey } = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
const raw = new Uint8Array(await crypto.subtle.exportKey("raw", publicKey));
const jwk = await crypto.subtle.exportKey("jwk", privateKey);
console.log("VAPID_PUBLIC_KEY (biến thường, công khai):\n" + Buffer.from(raw).toString("base64url"));
console.log("\nVAPID_PRIVATE_JWK (bí mật, đừng gửi cho ai, đừng commit):\n" + JSON.stringify({ kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y, d: jwk.d }));
