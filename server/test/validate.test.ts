import assert from "node:assert/strict";
import { test } from "node:test";
import { checkContribution, checkSubscription } from "../src/validate.ts";

const sub = { endpoint: "https://push.example/1", keys: { p256dh: "a", auth: "b" } };
const good = { kind: "report_error", target_id: "osm-node-1", source_url: "https://example.org/a", description: "Sai địa chỉ", confirmed: true, turnstile_token: "t" };

test("đăng ký: bỏ trùng, chặn id lạ và endpoint không https", () => {
  assert.deepEqual(checkSubscription({ subscription: sub, place_ids: ["osm-node-1", "osm-node-1"] }).place_ids, ["osm-node-1"]);
  assert.throws(() => checkSubscription({ subscription: sub, place_ids: ["<script>"] }), TypeError);
  assert.throws(() => checkSubscription({ subscription: { ...sub, endpoint: "http://x" }, place_ids: [] }), TypeError);
});

test("đóng góp: link phải http/https, cần xác nhận, mô tả tối đa 500", () => {
  assert.equal(checkContribution(good).kind, "report_error");
  assert.throws(() => checkContribution({ ...good, source_url: "javascript:alert(1)" }), /http/);
  assert.throws(() => checkContribution({ ...good, confirmed: false }), TypeError);
  assert.throws(() => checkContribution({ ...good, description: "x".repeat(501) }), /500/);
  assert.throws(() => checkContribution({ ...good, target_id: null }), TypeError);
  assert.equal(checkContribution({ ...good, kind: "add_place", target_id: null, target_name: "Gym Mới, 12 Láng Hạ" }).target_id, null);
  assert.throws(() => checkContribution({ ...good, kind: "add_place", target_id: null }), /tên nơi/);
});
