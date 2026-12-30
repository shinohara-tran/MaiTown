import { Bell, BellRing, ChevronDown, ChevronUp, Flag, X } from "lucide-react";
import { type PointerEvent, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { type Lot, houseShape } from "./city";
import { type Dataset, type Entity, type Metric, latestFinancials } from "./data";
import { ADVICE, CATEGORY, LAYERS, LEVEL, METRIC_TEXT, QUESTIONS, TAX_STATUS, day, money, pct } from "./text";
import { Fact, MaiIcon, SourceLink } from "./ui";
import { useLocal } from "./useLocal";
import { API, enablePush, pushOn, pushSupported } from "./api";

type Tab = "alert" | "papers" | "todo";
const REPO = "https://github.com/shinohara-tran/MaiTown/issues/new";

const PHONE = matchMedia("(max-width: 760px)"); // cùng ngưỡng với styles.css
const usePhone = () => useSyncExternalStore((f) => { PHONE.addEventListener("change", f); return () => PHONE.removeEventListener("change", f); }, () => PHONE.matches);

export type Follow = { ids: string[]; paid: string[] };

export default function Panel({ lot, ds, follow, setFollow, onReport, onClose }:
  { lot: Lot; ds: Dataset; follow: Follow; setFollow: (f: Follow) => void; onReport: () => void; onClose: () => void }) {
  const [tab, setTab] = useState<Tab>("alert");
  const [asking, setAsking] = useState<false | "paid" | "push" | string>(false);
  // Điện thoại: thẻ mở ở dạng thu gọn (tên, mức, nút) để còn thấy phố; vuốt lên hoặc bấm "Xem chi tiết" mới bung.
  const phone = usePhone();
  const [open, setOpen] = useState(false);
  const folded = phone && !open;
  const sheet = useRef<HTMLElement>(null);
  const more = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; base: number } | null>(null);
  useLayoutEffect(() => {
    // Phần thu gọn cao đúng bằng những gì nằm trên khối chi tiết, kể cả khi hộp hỏi hiện ra hay chữ xuống dòng.
    const measure = () => sheet.current!.style.setProperty("--peek", `${more.current!.offsetTop}px`);
    const ro = new ResizeObserver(measure);
    measure(); ro.observe(more.current!);
    return () => ro.disconnect();
  }, []);
  const dragStart = (e: PointerEvent<HTMLElement>) => {
    if (!phone || (e.target as HTMLElement).closest("button, a")) return;
    drag.current = { y: e.clientY, base: open ? 0 : sheet.current!.offsetHeight - more.current!.offsetTop };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const dragMove = (e: PointerEvent) => {
    const d = drag.current; if (!d) return;
    sheet.current!.style.transition = "none";
    sheet.current!.style.transform = `translateY(${Math.max(0, d.base + e.clientY - d.y)}px)`;
  };
  const dragEnd = (e: PointerEvent, cancelled = false) => {
    const d = drag.current; if (!d) return;
    drag.current = null;
    sheet.current!.style.transition = sheet.current!.style.transform = "";
    const dy = e.clientY - d.y;
    if (cancelled) return;
    if (Math.abs(dy) < 8) setOpen(!open); // chạm nhẹ vào đầu thẻ
    else if (dy < -40) setOpen(true);
    else if (dy > 40) { if (open) setOpen(false); else onClose(); }
  };
  const id = useId();
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => { setTab("alert"); setAsking(false); head.current?.focus({ preventScroll: true }); }, [lot.id]);
  useEffect(() => {
    // Escape đóng thẻ, trừ khi đang ở ô nhập hoặc hộp thoại (chúng tự xử lý Escape).
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "Escape" && !e.defaultPrevented && !t.closest("input, dialog")) onClose();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [onClose]);

  const p = lot.place;
  const alert = p?.alert ?? lot.entity?.alert;
  const level = lot.level;
  const following = follow.ids.includes(lot.id);
  const start = (paid: boolean) => {
    setFollow({ ids: [...follow.ids, lot.id], paid: paid ? [...follow.paid, lot.id] : follow.paid });
    // Giải thích trước rồi mới để trình duyệt hỏi quyền thông báo (GIAI-DOAN-1.md mục 4.2).
    setAsking(pushSupported() && !pushOn() && Notification.permission !== "denied" ? "push" : false);
  };
  const turnOn = async () => {
    setAsking("busy");
    try { setAsking((await enablePush(follow.ids.includes(lot.id) ? follow.ids : [...follow.ids, lot.id])) ? false : "Bạn chưa cho phép thông báo. Mai vẫn theo dõi trên máy này; mở lại Phố Mai để xem mức mới."); }
    catch (e) { setAsking(`Chưa bật được thông báo: ${(e as Error).message.replace(/\.$/, "")}. Mai vẫn theo dõi trên máy này.`); }
  };
  const stop = () => setFollow({ ids: follow.ids.filter((x) => x !== lot.id), paid: follow.paid.filter((x) => x !== lot.id) });
  const tabs: [Tab, string][] = [["alert", "Cảnh báo"], ["papers", "Giấy tờ"], ["todo", "Nên làm gì"]];
  const bad = encodeURIComponent(`Báo sai: ${lot.name}`);
  const report = API ? (
    <button className="btn btn-quiet" onClick={onReport}><Flag size={18} /><span>Báo dữ liệu sai</span></button>
  ) : (
    <a className="btn btn-quiet" href={`${REPO}?title=${bad}`} target="_blank" rel="noopener noreferrer"><Flag size={18} /><span>Báo dữ liệu sai</span></a>
  );

  return (
    <aside ref={sheet} className={`panel panel-${level}${folded ? " panel-folded" : ""}`} aria-labelledby={`${id}-h`}>
      <header className="panel-head" onPointerDown={dragStart} onPointerMove={dragMove} onPointerUp={dragEnd} onPointerCancel={(e) => dragEnd(e, true)}>
        <div className="panel-kind">{CATEGORY[lot.kind]}{p?.district ? `, ${p.district}` : ""}{phone && p?.address ? `, ${p.address}` : ""}</div>
        <h2 id={`${id}-h`} ref={head} tabIndex={-1}>{lot.name}</h2>
        {!phone && p?.address && <p className="panel-addr">{p.address}</p>}
        <button className="icon-btn panel-close" onClick={onClose} aria-label="Đóng thẻ"><X size={20} /></button>
        <div className={`verdict verdict-${level}`}>
          <MaiIcon level={level} size={34} />
          <div>
            <strong>{LEVEL[level].label}</strong>
            <p>{LEVEL[level].summary}</p>
          </div>
        </div>
      </header>

      {/* inert (React 18 chưa có kiểu): phần đang nằm dưới mép màn hình không nhận focus hay trình đọc màn hình */}
      <div ref={more} id={`${id}-more`} className="panel-more" {...(folded ? { inert: "" } : {})}>
      <div className="tabs" role="tablist" aria-label="Nội dung thẻ" onKeyDown={(e) => {
        // Mẫu ARIA tabs: mũi tên trái/phải, Home/End chuyển tab và focus.
        const i = tabs.findIndex(([k]) => k === tab);
        const j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (j === undefined) return;
        e.preventDefault();
        const k = tabs[(j + tabs.length) % tabs.length][0];
        setTab(k);
        document.getElementById(`${id}-t-${k}`)?.focus();
      }}>
        {tabs.map(([k, label]) => (
          <button key={k} role="tab" id={`${id}-t-${k}`} aria-selected={tab === k} aria-controls={`${id}-p-${k}`} tabIndex={tab === k ? 0 : -1} className="tab" onClick={() => setTab(k)}>
            {label}
          </button>
        ))}
      </div>

      <div className="panel-body" role="tabpanel" id={`${id}-p-${tab}`} aria-labelledby={`${id}-t-${tab}`}>
        {tab === "alert" && <AlertTab lot={lot} ds={ds} />}
        {tab === "papers" && <Papers lot={lot} ds={ds} onReport={API ? onReport : null} />}
        {tab === "todo" && (
          <>
            <h3>Việc nên làm</h3>
            <ul className="todo">{ADVICE[level].map((a) => <li key={a}>{a}</li>)}</ul>
            <h3>Câu nên hỏi tư vấn viên</h3>
            <ul className="todo todo-q">{QUESTIONS.map((q) => <li key={q}>{q}</li>)}</ul>
          </>
        )}
        {alert && (
          <div className="coverage">
            <div className="coverage-row"><span>Thông tin công khai tìm được</span><strong>{pct(alert.data_coverage)}</strong></div>
            <div className="meter" role="img" aria-label={`Độ phủ dữ liệu ${pct(alert.data_coverage)}`}>
              <span style={{ width: pct(alert.data_coverage) }} />
            </div>
            <p className="muted">Càng ít thông tin, sương quanh nhà càng dày.</p>
          </div>
        )}
      </div>
      </div>

      {asking === "push" || asking === "busy" ? (
        <div className="ask-paid" role="group" aria-labelledby={`${id}-push`}>
          <p id={`${id}-push`}>Bật thông báo để Mai báo ngay khi nơi này có tín hiệu mới? Trình duyệt sẽ hỏi quyền. Máy chủ chỉ giữ địa chỉ nhận thông báo và danh sách nơi bạn theo dõi, không giữ tên hay vị trí của bạn.</p>
          <div className="ask-actions">
            <button className="btn btn-primary" onClick={turnOn} disabled={asking === "busy"} autoFocus>{asking === "busy" ? "Đang bật…" : "Bật thông báo"}</button>
            <button className="btn" onClick={() => setAsking(false)}>Để sau</button>
          </div>
        </div>
      ) : asking && asking !== "paid" ? (
        <div className="ask-paid" role="status"><p>{asking}</p></div>
      ) : asking === "paid" && (
        <div className="ask-paid" role="group" aria-labelledby={`${id}-paid`}>
          <p id={`${id}-paid`}>Bạn đã trả trước cho nơi này chưa? Mai sẽ ưu tiên báo cho nơi bạn đã trả tiền.</p>
          <div className="ask-actions">
            <button className="btn btn-primary" onClick={() => start(true)} autoFocus>Rồi, đã trả</button>
            <button className="btn" onClick={() => start(false)}>Chưa, chỉ theo dõi</button>
          </div>
        </div>
      )}

      <footer className="panel-foot">
        {phone && (
          <button className="btn btn-primary" aria-expanded={open} aria-controls={`${id}-more`} onClick={() => setOpen(!open)}>
            {open ? <ChevronDown size={18} /> : <ChevronUp size={18} />}{open ? "Thu gọn" : "Xem chi tiết"}
          </button>
        )}
        <button className={`btn${following ? " btn-on" : ""}`} aria-pressed={following} aria-expanded={following ? undefined : asking === "paid"}
          onClick={() => (following ? stop() : setAsking(asking === "paid" ? false : "paid"))}>
          {following ? <BellRing size={18} /> : <Bell size={18} />}
          {following ? "Đang theo dõi" : phone ? "Theo dõi" : "Theo dõi nơi này"}
        </button>
        {report}
      </footer>
    </aside>
  );
}

function AlertTab({ lot, ds }: { lot: Lot; ds: Dataset }) {
  const p = lot.place;
  const reasons = (p?.alert ?? lot.entity?.alert)?.reasons ?? [];
  const candidate = p?.match?.method === "candidate" && p.match.entity_id ? ds.byEntity.get(p.match.entity_id) : undefined;
  return (
    <>
      {reasons.length > 0 ? (
        <>
          <h3>Vì sao</h3>
          <ul className="reasons">
            {reasons.map((r) => (
              <li key={r.code + (r.on ?? "")} className={`reason reason-${r.level}`}>
                <MaiIcon level={r.level} size={18} />
                <div>
                  <p>{r.text_vi}</p>
                  {(r.source_url || r.on) && (
                    <p className="reason-meta">
                      {r.on && <span>Ngày {day(r.on)}. </span>}
                      <SourceLink url={r.source_url} name={r.source_name} />
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="calm">Chưa thấy tín hiệu xấu trong các nguồn đã đọc. Tab Giấy tờ ghi rõ đã đọc những gì.</p>
      )}
      {candidate && <Candidate placeId={lot.id} entity={candidate} />}
      {lot.entity && latestFinancials(lot.entity) && <HouseReading entity={lot.entity} />}
    </>
  );
}

function Candidate({ placeId, entity }: { placeId: string; entity: Entity }) {
  const [answers, setAnswers] = useLocal<Record<string, string>>("pho-mai-answers", {});
  const a = answers[placeId];
  return (
    <section className="ask">
      <h3>Nơi này có phải thuộc {entity.legal_name.value}?</h3>
      <p className="muted">Mã số thuế {entity.tax_id}. Tên gần giống nên chưa tự ghép. Cảnh báo của công ty này chưa gắn vào nơi này.</p>
      {a ? (
        <p className="ask-done">Đã ghi câu trả lời “{a}” trên máy này. <button className="link" onClick={() => setAnswers({ ...answers, [placeId]: "" })}>Trả lời lại</button></p>
      ) : (
        <div className="ask-row">
          {["Đúng", "Không phải", "Không biết"].map((x) => (
            <button key={x} className="btn btn-small" onClick={() => setAnswers({ ...answers, [placeId]: x })}>{x}</button>
          ))}
        </div>
      )}
    </section>
  );
}

function HouseReading({ entity }: { entity: Entity }) {
  const s = houseShape(entity);
  const f = latestFinancials(entity)!;
  const lines = [
    `Móng ${s.cracked ? "dày và nứt" : s.debtRatio > 0.5 ? "khá dày" : "mỏng"}: nợ bằng ${pct(s.debtRatio)} tài sản.`,
    s.profit > 0 ? `Đèn mái sáng: năm ${f.period.slice(0, 4)} lãi ${money(s.profit)}.` : `Đèn mái tắt: năm ${f.period.slice(0, 4)} lỗ ${money(-s.profit)}.`,
    s.cashIn ? "Cửa sổ sáng: kinh doanh làm ra tiền mặt." : "Cửa sổ tối: kinh doanh đang hút tiền mặt ra.",
  ];
  return (
    <section className="reading">
      <h3>Đọc ngôi nhà</h3>
      <ul>{lines.map((l) => <li key={l}>{l}</li>)}</ul>
      <div className="stack" role="img" aria-label="Cơ cấu tài sản">
        {LAYERS.map((l) => s.shares[l.key] > 0.005 && (
          <span key={l.key} style={{ flexGrow: s.shares[l.key], background: l.color }} title={`${l.name} ${pct(s.shares[l.key])}`} />
        ))}
      </div>
      <ul className="stack-legend">
        {LAYERS.map((l) => s.shares[l.key] > 0.005 && (
          <li key={l.key}><i style={{ background: l.color }} />{l.name} {pct(s.shares[l.key])}</li>
        ))}
      </ul>
    </section>
  );
}

function Papers({ lot, ds, onReport }: { lot: Lot; ds: Dataset; onReport: (() => void) | null }) {
  const e = lot.entity;
  const p = lot.place;
  const sigs = e ? ds.signals.filter((s) => s.entity_id === e.id) : [];
  const inHanoi = e?.registered_address?.value.includes("Hà Nội");
  const f = latestFinancials(e);
  return (
    <>
      {p && (
        <>
          <h3>Cơ sở trên bản đồ</h3>
          <dl className="facts">
            <Fact label="Tên biển hiệu" value={p.display_name} />
            <Fact label="Địa chỉ" value={p.address} />
            {p.id.startsWith("osm-") && (
              <Fact label="Nguồn">
                <a className="source" href={`https://www.openstreetmap.org/${p.id.replace(/^osm-(\w+)-/, "$1/")}`} target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>
              </Fact>
            )}
          </dl>
        </>
      )}
      <h3>Pháp nhân đứng sau</h3>
      {e ? (
        <dl className="facts">
          <Fact label="Tên đăng ký" value={e.legal_name.value} src={e.legal_name} />
          <Fact label="Mã số thuế" value={e.tax_id} />
          {e.stock_ticker && <Fact label="Mã chứng khoán" value={e.stock_ticker} />}
          <Fact label="Ngày đăng ký lần đầu" value={e.founded_on && day(e.founded_on.value)} src={e.founded_on} />
          <Fact label="Địa chỉ đăng ký" value={e.registered_address?.value} src={e.registered_address} />
          <Fact label="Tình trạng mã số thuế" value={e.tax_status && (TAX_STATUS[e.tax_status.value] ?? e.tax_status.value)} src={e.tax_status} />
          <Fact label="Nợ bảo hiểm xã hội">
            {sigs.length ? (
              <ul className="sig-list">{sigs.map((s) => (
                <li key={s.id}>{s.summary_vi} <SourceLink url={s.source_url} name={s.source_name} date={s.published_at} /></li>
              ))}</ul>
            ) : inHanoi ? "Không có tên trong danh sách nợ BHXH Hà Nội đã đọc." : "Chưa kiểm tra: danh sách chỉ gồm doanh nghiệp ở Hà Nội."}
          </Fact>
        </dl>
      ) : (
        <p className="calm">
          Chưa xác định được công ty đứng sau nơi này, nên chưa đọc được giấy tờ nào.{" "}
          {onReport
            ? <button className="link-btn" onClick={onReport}>Đề nghị thêm nguồn</button>
            : <a href={`${REPO}?title=${encodeURIComponent(`Đề nghị ghép: ${lot.name}`)}`} target="_blank" rel="noopener noreferrer">Đề nghị thêm nguồn</a>}
        </p>
      )}
      {f && (
        <>
          <h3>Báo cáo tài chính {f.period.slice(0, 4)}</h3>
          <p className="muted">{f.consolidated ? "Hợp nhất" : "Riêng"}, đã kiểm toán. Mỗi số có link tới đúng trang.</p>
          <dl className="facts">
            {(Object.keys(METRIC_TEXT) as Metric[]).map((k) => {
              const t = METRIC_TEXT[k]!, v = f[k];
              return (
                <Fact key={k} label={t.name} src={v}>
                  <span className="num">{money(v.value)}</span>
                  <span className="plain">{t.plain}{t.part ? ` Trong nhà: ${t.part.toLowerCase()}.` : ""}</span>
                </Fact>
              );
            })}
          </dl>
        </>
      )}
    </>
  );
}
