// Kiểu dữ liệu khớp pipeline/models.py. Web chỉ đọc, không tính lại cảnh báo.
export type Level = "red" | "yellow" | "green";
export type Category = "gym" | "language_center" | "beauty_spa" | "other_prepaid";

export interface Sourced<T> {
  value: T;
  source_url: string;
  source_name: string;
  published_at?: string;
  checked_at: string;
}

export interface Reason {
  code: string;
  level: "red" | "yellow";
  text_vi: string;
  on?: string;
  source_url?: string;
  source_name?: string;
}

export interface Alert {
  level: Level;
  reasons: Reason[];
  data_coverage: number;
}

export const METRICS = [
  "total_assets", "total_liabilities", "equity", "revenue", "net_income", "operating_cash_flow",
  "cash", "current_assets", "current_liabilities", "receivables", "inventories", "fixed_assets",
] as const;
export type Metric = (typeof METRICS)[number];

export type Financials = { period: string; report_type: string; consolidated: boolean } & Record<Metric, Sourced<number>>;

export interface Entity {
  id: string;
  tax_id: string;
  legal_name: Sourced<string>;
  entity_type: "listed_company" | "company" | "household_business" | "unknown";
  founded_on?: Sourced<string>;
  registered_address?: Sourced<string>;
  tax_status?: Sourced<string>;
  stock_ticker?: string;
  financials?: Financials[];
  alert?: Alert;
}

export interface Match {
  method: "manual" | "auto" | "candidate" | "none";
  entity_id?: string;
  confidence: number;
  evidence?: string[];
}

export interface Place {
  id: string;
  display_name: string;
  category: Category;
  address?: string;
  ward?: string;
  district?: string;
  lat: number;
  lon: number;
  entity_id?: string;
  match?: Match;
  alert?: Alert;
  osm_attribution?: boolean;
  source_url?: string;
}

export interface Signal {
  id: string;
  entity_id: string;
  type: string;
  severity: "red" | "yellow" | "info";
  amount?: number;
  published_at?: string;
  detected_at: string;
  source_url: string;
  source_name: string;
  summary_vi: string;
}

export interface Dataset {
  version: string;
  generatedAt: string;
  entities: Entity[];
  places: Place[];
  signals: Signal[];
  attribution: string[];
  byEntity: Map<string, Entity>;
}

const base = `${import.meta.env.BASE_URL}data/`;

async function getJson<T>(path: string): Promise<T> {
  const r = await fetch(base + path, { cache: "no-cache" });
  if (!r.ok) throw new Error(`Không tải được ${path} (mã ${r.status})`);
  return r.json() as Promise<T>;
}

export async function loadDataset(): Promise<Dataset> {
  const latest = await getJson<{ version: string; manifest: string }>("latest.json");
  const manifest = await getJson<{ generated_at: string; files: Record<string, string>; attribution: string[] }>(latest.manifest);
  const v = latest.version;
  const [entities, places, signals] = await Promise.all([
    getJson<Entity[]>(`${v}/entities.json`),
    getJson<Place[]>(`${v}/places-hanoi.json`),
    "signals.json" in manifest.files ? getJson<Signal[]>(`${v}/signals.json`) : Promise.resolve([]),
  ]);
  return {
    version: v,
    generatedAt: manifest.generated_at,
    entities,
    places: normalizeDistricts(places),
    signals,
    attribution: manifest.attribution ?? [],
    byEntity: new Map(entities.map((e) => [e.id, e])),
  };
}

/** OSM ghi quận lúc có lúc không, lúc "Quận Cầu Giấy" lúc "Cầu Giấy". Thiếu thì lấy quận gần nhất. */
function normalizeDistricts(places: Place[]): Place[] {
  const clean = (d?: string) => d?.replace(/^(Quận|Huyện|Thị xã)\s+/i, "").trim() || undefined;
  const named = places.map((p) => ({ ...p, district: clean(p.district) }));
  const groups = new Map<string, { lat: number; lon: number; n: number }>();
  for (const p of named) {
    if (!p.district || p.district.startsWith("Phường") || p.district.startsWith("Mỹ Đình")) continue;
    const g = groups.get(p.district) ?? { lat: 0, lon: 0, n: 0 };
    g.lat += p.lat; g.lon += p.lon; g.n += 1;
    groups.set(p.district, g);
  }
  const centers = [...groups].map(([name, g]) => ({ name, lat: g.lat / g.n, lon: g.lon / g.n }));
  return named.map((p) => {
    if (p.district && groups.has(p.district)) return p;
    let best = centers[0];
    for (const c of centers) {
      if ((c.lat - p.lat) ** 2 + (c.lon - p.lon) ** 2 < (best.lat - p.lat) ** 2 + (best.lon - p.lon) ** 2) best = c;
    }
    return { ...p, district: best?.name ?? "Hà Nội" };
  });
}

export const latestFinancials = (e?: Entity) => e?.financials?.at(-1);
export const levelOf = (x?: { alert?: Alert }): Level => x?.alert?.level ?? "yellow";
