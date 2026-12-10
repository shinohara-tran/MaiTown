// Bé Mai ở góc màn hình. Quy tắc chuyển động theo HeyMai: nảy khi đổi lời, chớp mắt, cúi khi tin xấu; không lắc, không đỏ.
import { EyeOff } from "lucide-react";
import { useEffect, useState } from "react";
import type { Lot } from "./city";
import type { Level } from "./data";

const FACE: Record<Level | "idle", string> = { idle: "mac-dinh", green: "mac-dinh-nham", yellow: "suy-nghi", red: "lo-lang" };

export function maiLine(lot: Lot | null): string {
  if (!lot) return "Chạm vào một ngôi nhà để xem nơi đó có gì đáng lo. Cây mai trước cửa cho biết mức cảnh báo.";
  const first = (lot.place?.alert ?? lot.entity?.alert)?.reasons[0]?.text_vi;
  if (lot.level === "red") return `Nơi này có tín hiệu đáng lo. ${first ?? ""} Bạn chưa nên trả trước lúc này nhé.`;
  if (lot.level === "yellow") return `${first ?? "Còn thiếu thông tin về nơi này."} Nếu trả trước, chọn gói ngắn thôi.`;
  return "Mình chưa thấy tín hiệu xấu ở đây. Vẫn nên đọc kỹ điều khoản hoàn tiền trước khi ký.";
}

export default function Mai({ level, line, onHide, docked }: { level: Level | null; line: string; onHide: () => void; docked?: boolean }) {
  const [blink, setBlink] = useState(false);
  const face = FACE[level ?? "idle"];
  useEffect(() => {
    if (face !== "mac-dinh" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => { setBlink(true); setTimeout(() => setBlink(false), 140); }, 4200);
    return () => clearInterval(id);
  }, [face]);
  return (
    <div className={`mai${docked ? " mai-docked" : ""}${level === "red" ? " mai-bow" : ""}`}>
      <div className="mai-face" key={line}>
        <img src={`./mascot/${face}.webp`} alt="" width={112} height={112} />
        {blink && <img className="mai-blink" src="./mascot/mac-dinh-chop.webp" alt="" width={112} height={112} />}
      </div>
      <p className="mai-bubble" aria-live="polite" key={`b-${line}`}>{line}</p>
      <button className="mai-hide icon-btn" onClick={onHide} aria-label="Ẩn bé Mai"><EyeOff size={16} /></button>
    </div>
  );
}
