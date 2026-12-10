// Biểu tượng mức cảnh báo vẽ theo cây mai: nở, nụ, rụng cánh. Luôn đi kèm chữ, không chỉ dùng màu.
import type { ReactNode } from "react";
import type { Level, Sourced } from "./data";
import { LEVEL, day } from "./text";

export function MaiIcon({ level, size = 20 }: { level: Level; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={`mai-icon mai-icon-${level}`}>
      {level === "green" && (
        <g>
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="12" cy="6.6" rx="3.3" ry="4.6" transform={`rotate(${a} 12 12)`} fill="currentColor" />
          ))}
          <circle cx="12" cy="12" r="2.6" fill="#B86A00" />
        </g>
      )}
      {level === "yellow" && (
        <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M12 21v-7" />
          <path d="M12 14c-3.2 0-5-1.8-5-4.6 1.4-0.2 3.6 0.4 5 2" />
          <path d="M12 12.2c0-4 1.6-7.2 3.8-8.4 1.4 2.6 0.6 6.8-3.8 8.4z" fill="currentColor" />
        </g>
      )}
      {level === "red" && (
        <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M4 20c3-2.5 5.5-6 6.5-11M10.5 9c1.5-1.3 3.3-2 5.5-2M8.6 13.4c-1.6-.6-2.8-1.8-3.4-3.4" />
          <ellipse cx="17.5" cy="13" rx="1.9" ry="1.2" transform="rotate(35 17.5 13)" fill="currentColor" />
          <ellipse cx="14.5" cy="19" rx="1.9" ry="1.2" transform="rotate(-25 14.5 19)" fill="currentColor" />
        </g>
      )}
    </svg>
  );
}

export function LevelBadge({ level, big }: { level: Level; big?: boolean }) {
  return (
    <span className={`level level-${level}${big ? " level-big" : ""}`}>
      <MaiIcon level={level} size={big ? 22 : 16} />
      {LEVEL[level].label}
    </span>
  );
}

export function SourceLink({ url, name, date }: { url?: string; name?: string; date?: string }) {
  if (!url) return null;
  const page = url.match(/#page=(\d+)/)?.[1];
  return (
    <a className="source" href={url} target="_blank" rel="noopener noreferrer">
      {name ?? "Nguồn"}
      {page ? `, trang ${page}` : ""}
      {date ? `, ${day(date)}` : ""}
    </a>
  );
}

export function Fact({ label, value, src, children }: { label: string; value?: ReactNode; src?: Sourced<unknown>; children?: ReactNode }) {
  return (
    <div className={`fact${value == null && !children ? " fact-missing" : ""}`}>
      <dt>{label}</dt>
      <dd>
        {value ?? children ?? "Chưa có dữ liệu"}
        {src && <SourceLink url={src.source_url} name={src.source_name} date={src.published_at ?? src.checked_at} />}
      </dd>
    </div>
  );
}
