import { GraduationCap, Info, LayoutList, Map as MapIcon, Maximize2, Search } from "lucide-react";
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { type City, type Lot, buildCity } from "./city";
import { type Dataset, type Level, loadDataset } from "./data";
import Mai, { maiLine } from "./Mai";
import Panel from "./Panel";
import { CATEGORY, LEVEL, day } from "./text";
import { LevelBadge, MaiIcon } from "./ui";
import { useLocal } from "./useLocal";

const Scene = lazy(() => import("./Scene"));
const Learn = lazy(() => import("./Learn"));
const LEVELS: Level[] = ["red", "yellow", "green"];
const KINDS = ["gym", "language_center", "beauty_spa", "listed"] as const;

const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const hasWebGL = () => {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; }
};
const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "d").toLowerCase();

export default function App() {
  const [ds, setDs] = useState<Dataset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [levels, setLevels] = useState<Set<Level>>(new Set());
  const [kinds, setKinds] = useState<Set<string>>(new Set());
  const [view, setView] = useState<"3d" | "list">(() => (hasWebGL() ? "3d" : "list"));
  const [overview, setOverview] = useState(0);
  const [learning, setLearning] = useState(false);
  const [welcomed, setWelcomed] = useLocal("pho-mai-welcomed", false);
  const [maiOn, setMaiOn] = useLocal("pho-mai-mai", true);
  const [reduced] = useState(reducedMotion);
  const searchRef = useRef<HTMLInputElement>(null);
  const methodRef = useRef<HTMLDialogElement>(null);

  useEffect(() => { loadDataset().then(setDs, (e: Error) => setError(e.message)); }, []);
  const city: City | null = useMemo(() => (ds ? buildCity(ds) : null), [ds]);
  const selected = city?.lots.find((l) => l.id === selectedId) ?? null;
  const dimmed = useMemo(() => {
    if (!city || (!levels.size && !kinds.size)) return null;
    return new Set(city.lots.filter((l) => (!levels.size || levels.has(l.level)) && (!kinds.size || kinds.has(l.kind))).map((l) => l.id));
  }, [city, levels, kinds]);

  const toggle = <T,>(set: Set<T>, v: T, put: (s: Set<T>) => void) => {
    const n = new Set(set); if (n.has(v)) n.delete(v); else n.add(v); put(n);
  };

  if (error) return (
    <main className="state">
      <img src="./mascot/lo-lang.webp" alt="" width={140} height={140} />
      <h1>Chưa mở được con phố</h1>
      <p>{error}. Kiểm tra kết nối mạng rồi tải lại trang.</p>
      <button className="btn" onClick={() => location.reload()}>Tải lại trang</button>
    </main>
  );
  if (!ds || !city) return (
    <main className="state" aria-busy="true">
      <img src="./mascot/suy-nghi.webp" alt="" width={140} height={140} />
      <p>Đang dựng phố…</p>
    </main>
  );

  if (learning) return (
    <div className="app app-learn">
      <Suspense fallback={null}>
        <Learn entities={ds.entities} reduced={reduced} onClose={() => setLearning(false)} />
      </Suspense>
    </div>
  );

  return (
    <div className="app">
      <h1 className="sr-only">Phố Mai: soi doanh nghiệp trước khi trả trước</h1>
      {view === "3d" ? (
        <div className="stage" role="application" aria-label="Phố 3D. Kéo để xoay, cuộn để phóng to. Dùng ô tìm kiếm hoặc chế độ danh sách nếu dùng bàn phím.">
          <Suspense fallback={null}>
            <Scene city={city} selectedId={selectedId} hoveredId={hoveredId} dimmed={dimmed} reduced={reduced} overview={overview}
              onSelect={setSelectedId} onHover={setHoveredId} />
          </Suspense>
        </div>
      ) : (
        <ListView lots={city.lots} dimmed={dimmed} selectedId={selectedId} onSelect={setSelectedId} />
      )}

      <header className="topbar">
        <a className="brand" href="./" aria-label="Phố Mai, về trang đầu">
          <img src="./icon.svg" alt="" width={36} height={36} />
          <span>Phố Mai</span>
        </a>
        <SearchBox lots={city.lots} inputRef={searchRef} onPick={(id) => { setSelectedId(id); }} />
        <div className="tools">
          {view === "3d" && (
            <button className="icon-btn" onClick={() => { setSelectedId(null); setOverview((x) => x + 1); }} aria-label="Về toàn cảnh" title="Về toàn cảnh">
              <Maximize2 size={20} />
            </button>
          )}
          <button className="btn btn-learn" onClick={() => { setSelectedId(null); setLearning(true); }}>
            <GraduationCap size={18} /><span>Học</span>
          </button>
          <div className="seg" role="group" aria-label="Cách xem">
            <button aria-pressed={view === "3d"} onClick={() => setView("3d")} disabled={!hasWebGL()}><MapIcon size={18} /><span>Phố</span></button>
            <button aria-pressed={view === "list"} onClick={() => setView("list")}><LayoutList size={18} /><span>Danh sách</span></button>
          </div>
          <button className="icon-btn" onClick={() => methodRef.current?.showModal()} aria-label="Nguồn dữ liệu và cách tính"><Info size={20} /></button>
        </div>
      </header>

      <nav className="filters" aria-label="Lọc">
        {LEVELS.map((l) => (
          <button key={l} className={`chip chip-${l}`} aria-pressed={levels.has(l)} onClick={() => toggle(levels, l, setLevels)}>
            <MaiIcon level={l} size={16} />{LEVEL[l].label}
          </button>
        ))}
        <span className="filters-gap" aria-hidden="true" />
        {KINDS.map((k) => (
          <button key={k} className="chip" aria-pressed={kinds.has(k)} onClick={() => toggle(kinds, k, setKinds)}>{CATEGORY[k]}</button>
        ))}
      </nav>

      {view === "3d" && <Legend />}

      {selected && <Panel key={selected.id} lot={selected} ds={ds} onClose={() => setSelectedId(null)} />}

      {maiOn && !selected && welcomed && view === "3d" && <Mai level={null} line={maiLine(null)} onHide={() => setMaiOn(false)} />}
      {maiOn && selected && <Mai level={selected.level} line={maiLine(selected)} onHide={() => setMaiOn(false)} docked />}
      {!maiOn && <button className="mai-return" onClick={() => setMaiOn(true)} aria-label="Hiện bé Mai"><img src="./mascot/avatar.webp" alt="" width={48} height={48} /></button>}

      <dialog ref={methodRef} className="sheet" aria-labelledby="method-h">
        <Method ds={ds} onClose={() => methodRef.current?.close()} />
      </dialog>

      {!welcomed && (
        <Welcome
          counts={{ places: ds.places.length, listed: city.lots.filter((l) => l.kind === "listed").length }}
          onSearch={() => { setWelcomed(true); setTimeout(() => searchRef.current?.focus(), 50); }}
          onWalk={() => setWelcomed(true)}
        />
      )}
    </div>
  );
}

function SearchBox({ lots, inputRef, onPick }: { lots: Lot[]; inputRef: React.RefObject<HTMLInputElement>; onPick: (id: string) => void }) {
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const index = useMemo(() => lots.map((l) => ({ l, key: fold(`${l.name} ${l.place?.address ?? ""} ${l.district} ${l.entity?.legal_name.value ?? ""} ${l.entity?.tax_id ?? ""}`) })), [lots]);
  const hits = useMemo(() => {
    const t = fold(q.trim());
    return t.length < 2 ? [] : index.filter((x) => t.split(/\s+/).every((w) => x.key.includes(w))).slice(0, 8).map((x) => x.l);
  }, [q, index]);
  const pick = (l: Lot) => { onPick(l.id); setQ(""); inputRef.current?.blur(); };
  return (
    <div className="search" role="search">
      <label htmlFor="q" className="sr-only">Tìm nơi bạn sắp trả trước</label>
      <Search size={18} aria-hidden="true" className="search-icon" />
      <input
        id="q" ref={inputRef} value={q} autoComplete="off" spellCheck={false}
        placeholder="Bạn sắp trả trước cho nơi nào?"
        role="combobox" aria-expanded={hits.length > 0} aria-controls="q-list"
        aria-activedescendant={hits[active] ? `q-${hits[active].id}` : undefined}
        onChange={(e) => { setQ(e.target.value); setActive(0); }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, hits.length - 1)); }
          if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
          if (e.key === "Enter" && hits[active]) pick(hits[active]);
          if (e.key === "Escape") setQ("");
        }}
      />
      {q.trim().length >= 2 && (
        <ul id="q-list" role="listbox" className="results" aria-label="Kết quả">
          {hits.length === 0 && <li className="results-empty">Chưa có nơi này trên phố. Thử gõ tên ngắn hơn, hoặc tên công ty.</li>}
          {hits.map((l, i) => (
            <li key={l.id} id={`q-${l.id}`} role="option" aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()} onClick={() => pick(l)} onMouseEnter={() => setActive(i)}>
              <MaiIcon level={l.level} size={18} />
              <span className="r-name">{l.name}</span>
              <span className="r-meta">{CATEGORY[l.kind]}, {l.place?.address ?? l.district}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ListView({ lots, dimmed, selectedId, onSelect }: { lots: Lot[]; dimmed: Set<string> | null; selectedId: string | null; onSelect: (id: string) => void }) {
  const shown = dimmed ? lots.filter((l) => dimmed.has(l.id)) : lots;
  return (
    <main className="list-view">
      {LEVELS.map((lv) => {
        const group = shown.filter((l) => l.level === lv).sort((a, b) => a.name.localeCompare(b.name, "vi"));
        if (!group.length) return null;
        return (
          <section key={lv} aria-labelledby={`g-${lv}`}>
            <h2 id={`g-${lv}`}><LevelBadge level={lv} /> <span className="count">{group.length} nơi</span></h2>
            <ul>
              {group.map((l) => (
                <li key={l.id}>
                  <button className={`row${l.id === selectedId ? " row-on" : ""}`} onClick={() => onSelect(l.id)}>
                    <span className="r-name">{l.name}</span>
                    <span className="r-meta">{CATEGORY[l.kind]}, {l.place?.address ?? l.district}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {!shown.length && <p className="calm">Không có nơi nào khớp bộ lọc. Bỏ bớt một lựa chọn để xem thêm.</p>}
    </main>
  );
}

function Legend() {
  return (
    <details className="legend">
      <summary>Cách đọc phố</summary>
      <dl>
        {LEVELS.map((l) => (
          <div key={l}><dt><MaiIcon level={l} size={18} />{LEVEL[l].tree}</dt><dd>{LEVEL[l].label}</dd></div>
        ))}
        <div><dt>Sương mù</dt><dd>Ít thông tin công khai</dd></div>
        <div><dt>Chiều cao</dt><dd>Tổng tài sản</dd></div>
        <div><dt>Móng nhà</dt><dd>Nợ phải trả; nứt khi nợ quá 70%</dd></div>
        <div><dt>Đèn mái</dt><dd>Sáng khi có lãi</dd></div>
        <div><dt>Cửa sổ</dt><dd>Sáng khi kinh doanh ra tiền mặt</dd></div>
      </dl>
      <p className="muted">Nhà nhiều tầng màu chỉ có ở công ty niêm yết, vì có báo cáo tài chính.</p>
    </details>
  );
}

function Welcome({ counts, onSearch, onWalk }: { counts: { places: number; listed: number }; onSearch: () => void; onWalk: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} className="welcome" aria-labelledby="w-h" onCancel={onWalk}>
      <img className="welcome-mai" src="./mascot/chao-vay.webp" alt="Bé Mai vẫy tay chào" width={200} height={200} />
      <h2 id="w-h">Sắp trả trước cả năm cho phòng gym, trung tâm hay spa? Soi nơi đó trước đã.</h2>
      <p>
        Mỗi nơi là một ngôi nhà trên phố. Cây mai trước cửa nở khi chưa thấy tín hiệu xấu, rụng cánh khi có tên trong danh sách nợ
        hoặc mã số thuế ngừng hoạt động. Mọi điều Mai nói đều có link tới nguồn công khai.
      </p>
      <div className="welcome-actions">
        <button className="btn btn-primary" onClick={onSearch}><Search size={18} />Soi một nơi</button>
        <button className="btn" onClick={onWalk}>Dạo phố</button>
      </div>
      <p className="muted small">
        Hiện có {counts.places} cơ sở ở Hà Nội và {counts.listed} công ty niêm yết. Đây là công cụ tham khảo, không phải kết luận
        về một doanh nghiệp.
      </p>
    </dialog>
  );
}

function Method({ ds, onClose }: { ds: Dataset; onClose: () => void }) {
  return (
    <div className="method">
      <h2 id="method-h">Nguồn dữ liệu và cách tính</h2>
      <p>Phiên bản dữ liệu {day(ds.version.slice(1))}, cập nhật lúc {new Date(ds.generatedAt).toLocaleString("vi-VN")}.</p>
      <h3>Lấy từ đâu</h3>
      <ul>
        <li>Cơ sở kinh doanh: OpenStreetMap (phòng gym, trung tâm ngoại ngữ, spa ở Hà Nội).</li>
        <li>Nợ bảo hiểm xã hội: danh sách BHXH Hà Nội công bố hằng tháng.</li>
        <li>Mã số thuế ngừng hoạt động, không hoạt động tại địa chỉ: danh sách Thuế Hà Nội công khai.</li>
        <li>Báo cáo tài chính: báo cáo đã kiểm toán năm 2025 của công ty niêm yết, mỗi số có link tới đúng trang.</li>
      </ul>
      <h3>Cách ra mức cảnh báo</h3>
      <ul>
        <li><LevelBadge level="red" /> khi có tên trong danh sách nợ công bố trong 12 tháng, hoặc mã số thuế tạm ngừng, ngừng hoạt động, không hoạt động tại địa chỉ.</li>
        <li><LevelBadge level="yellow" /> khi chưa xác định được công ty đứng sau, công ty mới đăng ký dưới 12 tháng, thông tin đã cũ hơn 90 ngày, hoặc có quá ít thông tin.</li>
        <li><LevelBadge level="green" /> khi không có điều nào ở trên.</li>
      </ul>
      <h3>Giới hạn</h3>
      <p>Phố Mai chỉ đọc nguồn công khai. Không thấy tín hiệu xấu không có nghĩa là chắc chắn an toàn. Tên một cơ sở chỉ được gắn với công ty khi có bằng chứng, nên nhiều nơi còn sương mù.</p>
      <p className="muted small">{ds.attribution.join(" ")} Mã nguồn: <a href="https://github.com/shinohara-tran/MaiTown" target="_blank" rel="noopener noreferrer">github.com/shinohara-tran/MaiTown</a></p>
      <button className="btn" onClick={onClose} autoFocus>Đóng</button>
    </div>
  );
}
