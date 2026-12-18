import { Check, X } from "lucide-react";
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { houseShape } from "./city";
import { type Entity, latestFinancials } from "./data";
import { CONCEPTS, type Concept, type Question, makeQuestion } from "./quiz";
import { METRIC_TEXT } from "./text";
import { SourceLink } from "./ui";

const HouseView = lazy(() => import("./HouseView"));
const ALL = Object.keys(CONCEPTS) as Concept[];

function next(pool: Entity[], known: string[], last?: Concept): Question | null {
  const fresh = ALL.filter((c) => !known.includes(c) && c !== last);
  const order = [...(fresh.length ? fresh : ALL.filter((c) => c !== last))].sort(() => Math.random() - 0.5);
  for (const c of order) { const q = makeQuestion(c, pool); if (q) return q; }
  return null;
}

export default function Learn({ entities, reduced, known, setKnown, onClose }:
  { entities: Entity[]; reduced: boolean; known: string[]; setKnown: (k: string[]) => void; onClose: () => void }) {
  const pool = useMemo(() => entities.filter((e) => latestFinancials(e)), [entities]);
  const [q, setQ] = useState(() => next(pool, known));
  const [picked, setPicked] = useState<number | null>(null);
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => { head.current?.focus(); }, [q]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !e.defaultPrevented) onClose(); }; // như mọi hộp khác
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!q) return (
    <section className="learn">
      <p className="calm">Chưa có công ty nào có báo cáo tài chính để học.</p>
      <button className="btn" onClick={onClose}>Về phố</button>
    </section>
  );

  const answered = picked !== null;
  const right = picked === q.answer;
  const choose = (i: number) => {
    if (answered) return;
    setPicked(i);
    if (i === q.answer && !known.includes(q.concept)) setKnown([...known, q.concept]);
  };
  const face = !answered ? "suy-nghi" : right ? "mac-dinh-nham" : "mac-dinh";

  return (
    <section className="learn" aria-labelledby="learn-h">
      <header className="learn-head">
        <div>
          <h2 id="learn-h">Học qua ngôi nhà</h2>
          <p className="muted">Mỗi câu một khái niệm. Tên công ty hiện sau khi bạn trả lời.</p>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Đóng màn Học, về phố"><X size={20} /></button>
      </header>

      <ul className="concepts" aria-label="Khái niệm đã hiểu">
        {ALL.map((c) => (
          <li key={c} className={known.includes(c) ? "on" : ""}>
            {known.includes(c) && <Check size={14} aria-hidden="true" />}
            {CONCEPTS[c]}
            <span className="sr-only">{known.includes(c) ? ": đã hiểu" : ": chưa"}</span>
          </li>
        ))}
      </ul>
      <p className="muted small learn-reward" aria-live="polite">
        {ALL.every((c) => known.includes(c))
          ? "Bạn đã hiểu đủ 6 khái niệm. Đèn lồng trên Phố niêm yết đã sáng."
          : `Hiểu đủ 6 khái niệm để thắp đèn lồng trên Phố niêm yết (đã hiểu ${known.length}/6).`}
      </p>

      <div className="learn-body">
        <div className="learn-stage" role="img" aria-label={q.entities.length > 1 ? "Hai ngôi nhà công ty niêm yết đặt cạnh nhau" : "Một ngôi nhà công ty niêm yết"}>
          <Suspense fallback={null}>
            <HouseView shapes={q.entities.map(houseShape)} reduced={reduced} />
          </Suspense>
          {answered && (
            <div className="learn-names">
              {q.entities.map((e) => <span key={e.id}>{e.stock_ticker ?? ""} {e.legal_name.value}</span>)}
            </div>
          )}
        </div>

        <div className="learn-card">
          <div className="learn-q">
            <img src={`./mascot/${face}.webp`} alt="" width={72} height={72} />
            <div>
              <p className="learn-concept">{CONCEPTS[q.concept]}</p>
              <h3 ref={head} tabIndex={-1}>{q.prompt}</h3>
            </div>
          </div>
          <div className="options" role="group" aria-label="Chọn một đáp án">
            {q.options.map((o, i) => (
              <button key={o} className={`option${answered && i === q.answer ? " option-right" : ""}${answered && i === picked && !right ? " option-wrong" : ""}`}
                aria-pressed={picked === i} disabled={answered && i !== picked && i !== q.answer} onClick={() => choose(i)}>
                {o}
              </button>
            ))}
          </div>
          {answered && (
            <div className="explain" aria-live="polite">
              <p className="verdict-line">{right ? "Đúng rồi." : "Chưa đúng, không sao."}</p>
              <p>{q.explain}</p>
              <p className="sources">
                {q.entities.flatMap((e) => q.metrics.map((m) => {
                  const s = latestFinancials(e)![m];
                  return <SourceLink key={e.id + m} url={s.source_url} name={`${METRIC_TEXT[m]?.name ?? m} ${e.stock_ticker ?? ""}`} />;
                }))}
              </p>
              <button className="btn btn-primary" onClick={() => { setPicked(null); setQ(next(pool, known, q.concept)); }}>Câu tiếp</button>
              {known.length === ALL.length && <p className="muted">Bạn đã hiểu cả {ALL.length} khái niệm. Giờ đọc được mọi ngôi nhà trên Phố niêm yết rồi.</p>}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
