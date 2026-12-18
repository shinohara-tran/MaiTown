// Tự kiểm tra cách xếp phố bằng dữ liệu BỊA: chạy `npm test`.
import assert from "node:assert/strict";
import { buildCity, distanceKm, houseShape, modelOf } from "../src/city";
import { CONCEPTS, type Concept, makeQuestion } from "../src/quiz";
import type { Dataset, Entity, Place } from "../src/data";

const src = { source_url: "https://example.org/a.pdf#page=3", source_name: "Nguồn giả", checked_at: "2026-12-01" };
const num = (value: number) => ({ ...src, value });
const fin = (assets: number, debt: number) => ({
  period: "2025-12-31", report_type: "annual_audited", consolidated: true,
  total_assets: num(assets), total_liabilities: num(debt), equity: num(assets - debt), revenue: num(assets / 2),
  net_income: num(assets / 20), operating_cash_flow: num(-1), cash: num(assets / 10), current_assets: num(assets / 2),
  current_liabilities: num(debt / 2), receivables: num(assets / 10), inventories: num(assets / 10), fixed_assets: num(assets / 5),
});
const entity = (i: number, assets: number, debt: number): Entity => ({
  id: `mst-01000000${i}`, tax_id: `01000000${i}`, legal_name: { ...src, value: `Công ty giả ${i}` }, entity_type: "listed_company",
  stock_ticker: `GA${i}`, financials: [fin(assets, debt)], alert: { level: "green", reasons: [], data_coverage: 0.7 },
});
const place = (i: number, district?: string): Place => ({
  id: `osm-node-${i}`, display_name: `Cơ sở ${i}`, category: (["gym", "language_center", "beauty_spa"] as const)[i % 3],
  district, lat: 21 + i / 1000, lon: 105.8 + i / 1000,
});
const entities = [entity(1, 5e12, 4e12), entity(2, 2e14, 5e13)];
const places = Array.from({ length: 40 }, (_, i) => place(i, ["Đống Đa", "Cầu Giấy", "Hai Bà Trưng"][i % 3]));
const ds = { version: "v", generatedAt: "", entities, places, signals: [], attribution: [], byEntity: new Map(entities.map((e) => [e.id, e])) } as Dataset;

const city = buildCity(ds);
assert.equal(city.lots.length, 42, "mỗi cơ sở và mỗi công ty niêm yết có đúng một nhà");
assert.equal(new Set(city.lots.map((l) => l.id)).size, 42);
for (const a of city.lots) for (const b of city.lots) {
  if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= 3.5, `hai nhà chồng nhau: ${a.id} ${b.id}`);
}
const small = houseShape(entities[0]), big = houseShape(entities[1]);
assert.ok(big.height > small.height && big.height <= 11, "nhà công ty lớn cao hơn nhưng không vượt trần");
assert.ok(small.cracked && !big.cracked, "móng nứt khi nợ > 70% tài sản");
assert.ok(!small.cashIn && small.profit > 0, "cửa sổ tối khi dòng tiền âm, đèn mái sáng khi lãi");
let seed = 1;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
for (const c of Object.keys(CONCEPTS) as Concept[]) {
  for (let i = 0; i < 20; i++) {
    const q = makeQuestion(c, entities, rand);
    assert.ok(q, `có câu hỏi cho ${c}`);
    assert.ok(q.answer >= 0 && q.answer < q.options.length, `đáp án nằm trong lựa chọn (${c})`);
    if (c === "debt_ratio") {
      const r = q.entities[0].financials![0].total_liabilities.value / q.entities[0].financials![0].total_assets.value;
      assert.equal(q.options[q.answer].startsWith("Dày"), r >= 0.5);
    }
    if (c === "total_liabilities") assert.ok(q.options[q.answer].startsWith("Tiền công ty đi vay"));
  }
}
assert.equal(makeQuestion("total_assets", [entities[0]], rand), null, "so tài sản cần hai công ty");
// Hồ Gươm tới Lăng Bác khoảng 2,2 km đường chim bay.
const d = distanceKm({ lat: 21.0287, lon: 105.8524 }, { lat: 21.0367, lon: 105.8346 });
assert.ok(d > 1.9 && d < 2.3, `distanceKm = ${d}`);
assert.equal(distanceKm({ lat: 21, lon: 105 }, { lat: 21, lon: 105 }), 0);

console.log("city.check: OK");

// Model nhà: mọi loại nơi đều có model, cùng seed ra cùng model, loại nào có mái màu của loại đó.
for (const kind of ["gym", "language_center", "beauty_spa", "other_prepaid"] as const) {
  const a = modelOf({ kind, seed: 0.42 }), b = modelOf({ kind, seed: 0.42 });
  assert.deepEqual(a, b, `model ổn định theo seed: ${kind}`);
  assert.ok(a.node && a.kit, `có model cho ${kind}`);
}
assert.equal(modelOf({ kind: "beauty_spa", seed: 0.1 }).skin, "spa");
assert.equal(modelOf({ kind: "gym", seed: 0.99 }).skin, "gym");
assert.equal(modelOf({ kind: "other_prepaid", seed: 0.5 }).skin, null);
assert.ok(new Set(Array.from({ length: 50 }, (_, i) => modelOf({ kind: "gym", seed: i / 50 }).node)).size > 1, "một loại có nhiều kiểu nhà");
