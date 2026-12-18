// Xếp các ngôi nhà thành phố: mỗi quận một khu, cộng "Phố niêm yết" ở đầu. Bản đồ cách điệu, không theo toạ độ thật.
import { type Category, type Dataset, type Entity, type Level, type Place, latestFinancials } from "./data";

export interface Lot {
  id: string;
  x: number;
  z: number;
  name: string;
  kind: Category | "listed";
  district: string;
  level: Level;
  coverage: number;
  place?: Place;
  entity?: Entity;
  seed: number;
}

export interface Block {
  name: string;
  x: number;
  z: number;
  w: number;
  d: number;
  listed: boolean;
}

export interface City {
  lots: Lot[];
  blocks: Block[];
  size: number;
}

const LOT = 3.6;
const LISTED_LOT = 5.2;
const PAD = 1.8;
const STREET = 3.4;
const ROW_MAX = 58;

const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
};

export function buildCity(ds: Dataset): City {
  const lots: Lot[] = [];
  const blocks: Block[] = [];

  const listed = ds.entities.filter((e) => latestFinancials(e)).sort((a, b) => (a.stock_ticker ?? a.id).localeCompare(b.stock_ticker ?? b.id));
  const districts = new Map<string, Place[]>();
  for (const p of ds.places) districts.set(p.district ?? "Hà Nội", [...(districts.get(p.district ?? "Hà Nội") ?? []), p]);
  const order = [...districts].sort((a, b) => b[1].length - a[1].length);

  let x = 0, z = 0, rowDepth = 0, maxX = 0;
  const place = (w: number, d: number) => {
    if (x > 0 && x + w > ROW_MAX) { x = 0; z += rowDepth + STREET; rowDepth = 0; }
    const at = { x, z };
    x += w + STREET; rowDepth = Math.max(rowDepth, d); maxX = Math.max(maxX, x - STREET);
    return at;
  };

  if (listed.length) {
    const perRow = Math.min(listed.length, Math.floor((ROW_MAX - 2 * PAD) / LISTED_LOT));
    const rows = Math.ceil(listed.length / perRow);
    const w = perRow * LISTED_LOT + 2 * PAD, d = rows * LISTED_LOT + 2 * PAD;
    const at = place(w, d);
    blocks.push({ name: "Phố niêm yết", ...at, w, d, listed: true });
    listed.forEach((e, i) => lots.push({
      id: e.id,
      x: at.x + PAD + (i % perRow + 0.5) * LISTED_LOT,
      z: at.z + PAD + (Math.floor(i / perRow) + 0.5) * LISTED_LOT,
      name: e.stock_ticker ? `${e.stock_ticker}: ${e.legal_name.value}` : e.legal_name.value,
      kind: "listed",
      district: "Phố niêm yết",
      level: e.alert?.level ?? "yellow",
      coverage: e.alert?.data_coverage ?? 0,
      entity: e,
      seed: hash(e.id),
    }));
    x = 0; z += d + STREET; rowDepth = 0;
  }

  for (const [name, ps] of order) {
    const cols = Math.max(2, Math.ceil(Math.sqrt(ps.length * 1.4)));
    const rows = Math.ceil(ps.length / cols);
    const w = cols * LOT + 2 * PAD, d = rows * LOT + 2 * PAD;
    const at = place(w, d);
    blocks.push({ name, ...at, w, d, listed: false });
    [...ps].sort((a, b) => a.display_name.localeCompare(b.display_name, "vi")).forEach((p, i) => {
      const entity = p.entity_id && p.match && (p.match.method === "auto" || p.match.method === "manual") ? ds.byEntity.get(p.entity_id) : undefined;
      lots.push({
        id: p.id,
        x: at.x + PAD + (i % cols + 0.5) * LOT,
        z: at.z + PAD + (Math.floor(i / cols) + 0.5) * LOT,
        name: p.display_name,
        kind: p.category,
        district: name,
        level: p.alert?.level ?? "yellow",
        coverage: p.alert?.data_coverage ?? 0,
        place: p,
        entity,
        seed: hash(p.id),
      });
    });
  }

  const depth = z + rowDepth;
  const cx = maxX / 2, cz = depth / 2;
  for (const l of lots) { l.x -= cx; l.z -= cz; }
  for (const b of blocks) { b.x -= cx; b.z -= cz; }
  return { lots, blocks, size: Math.max(maxX, depth) };
}

/** Hình khối nhà đầy đủ từ báo cáo tài chính (GIAI-DOAN-1.md mục 10.1). */
export function houseShape(e: Entity) {
  const f = latestFinancials(e)!;
  const v = (k: keyof typeof f) => (f[k] as { value: number }).value;
  const assets = v("total_assets");
  const height = Math.min(11, Math.max(2.2, 1.4 + 1.55 * Math.log10(Math.max(assets, 1e10) / 1e10)));
  const debtRatio = v("total_liabilities") / assets;
  const parts = { fixed_assets: v("fixed_assets"), inventories: v("inventories"), receivables: v("receivables"), cash: v("cash") };
  const known = Object.values(parts).reduce((s, x) => s + Math.max(0, x), 0);
  const shares = { ...parts, other: Math.max(0, assets - known) };
  const revenue = v("revenue");
  return {
    height,
    debtRatio,
    foundation: 0.25 + 1.1 * debtRatio,
    cracked: debtRatio > 0.7,
    shares: Object.fromEntries(Object.entries(shares).map(([k, x]) => [k, Math.max(0, x) / assets])) as Record<keyof typeof shares, number>,
    profit: v("net_income"),
    margin: revenue > 0 ? v("net_income") / revenue : 0,
    cashIn: v("operating_cash_flow") > 0,
  };
}

/** Khoảng cách gần đúng (km) giữa hai điểm; đủ chính xác trong phạm vi một thành phố. */
export function distanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const rad = Math.PI / 180;
  const x = (b.lon - a.lon) * rad * Math.cos(((a.lat + b.lat) / 2) * rad);
  const y = (b.lat - a.lat) * rad;
  return Math.hypot(x, y) * 6371;
}

const MODELS = {
  gym: { kit: "commercial", skin: "gym", nodes: ["building-a", "building-b", "building-c", "building-e", "building-h"] },
  beauty_spa: { kit: "suburban", skin: "spa", nodes: ["building-type-a", "building-type-c", "building-type-f", "building-type-n", "building-type-s"] },
  language_center: { kit: "suburban", skin: "lang", nodes: ["building-type-d", "building-type-k", "building-type-o", "building-type-r", "building-type-t"] },
  other_prepaid: { kit: "commercial", skin: null, nodes: ["building-d", "building-f", "building-g"] },
} as const;
export type Skin = "gym" | "spa" | "lang" | null;

/** Model Kenney cho nhà một nơi (không phải công ty niêm yết): mái theo loại nơi, kiểu nhà theo seed. */
export function modelOf(l: { kind: Category; seed: number }): { kit: "commercial" | "suburban"; node: string; skin: Skin } {
  const m = MODELS[l.kind];
  return { kit: m.kit, node: m.nodes[Math.floor(l.seed * m.nodes.length) % m.nodes.length], skin: m.skin };
}
