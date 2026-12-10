// Tự kiểm tra cách xếp phố bằng dữ liệu BỊA: chạy `npm test`.
import assert from "node:assert/strict";
import { buildCity, houseShape } from "../src/city";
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
console.log("city.check: OK");
