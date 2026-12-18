// Luồng D: phiếu đóng góp có nguồn (GIAI-DOAN-1.md mục 4.4). Gửi lên máy chủ, Hoàng duyệt rồi mới nhập vào dữ liệu.
import { useEffect, useId, useRef, useState } from "react";
import { contribute, getConfig } from "./api";

declare global {
  interface Window { turnstile?: { render: (el: HTMLElement, o: Record<string, unknown>) => string; remove: (id: string) => void } }
}

const loadTurnstile = () => new Promise<void>((ok, fail) => {
  if (window.turnstile) return ok();
  const s = document.createElement("script");
  s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  s.async = true;
  s.onload = () => ok();
  s.onerror = () => fail(new Error("Không tải được bước chống spam"));
  document.head.append(s);
});

export type Target = { id: string; name: string } | null;

export default function Contribute({ target, initialName = "", onClose }: { target: Target; initialName?: string; onClose: () => void }) {
  const kind = target ? "report_error" : "add_place";
  const [name, setName] = useState(initialName);
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [sure, setSure] = useState(false);
  const [token, setToken] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "sent" | string>("idle");
  const box = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    let widget = "";
    getConfig().then(async (c) => {
      await loadTurnstile();
      if (box.current && window.turnstile)
        widget = window.turnstile.render(box.current, { sitekey: c.turnstile_site_key, language: "vi", callback: setToken, "expired-callback": () => setToken("") });
    }).catch((e: Error) => setState(e.message));
    return () => { if (widget) window.turnstile?.remove(widget); };
  }, []);

  if (state === "sent") return (
    <div className="method" role="status">
      <h2 id="contrib-h">Đã gửi, đang chờ duyệt</h2>
      <p>Cảm ơn bạn. Phiếu chưa hiện trên phố: Hoàng sẽ mở nguồn bạn gửi, kiểm tra, rồi mới nhập vào dữ liệu ở lần cập nhật sau.</p>
      <button className="btn" onClick={onClose} autoFocus>Đóng</button>
    </div>
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("busy");
    try {
      await contribute({ kind, target_id: target?.id, target_name: target?.name ?? name, source_url: url.trim(), description: text.trim(), confirmed: sure, turnstile_token: token });
      setState("sent");
    } catch (err) { setState((err as Error).message); }
  };

  return (
    <form className="method contrib" onSubmit={submit}>
      <h2 id="contrib-h">{target ? `Báo dữ liệu sai: ${target.name}` : "Đề nghị thêm một nơi"}</h2>
      <p className="muted">Mỗi phiếu cần một link nguồn công khai. Phiếu không hiện công khai; chỉ người duyệt đọc.</p>
      {!target && (
        <label>Tên nơi<input value={name} onChange={(e) => setName(e.target.value)} required maxLength={200} placeholder="Ví dụ: tên biển hiệu và địa chỉ" /></label>
      )}
      <label>Link nguồn
        <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} required maxLength={1000} placeholder="https://" pattern="https?://.+" />
      </label>
      <label htmlFor={`${id}-d`}>{target ? "Thông tin nào sai, đúng phải là gì" : "Nơi này thuộc công ty nào, nguồn ghi gì"}</label>
      <textarea id={`${id}-d`} value={text} onChange={(e) => setText(e.target.value)} required maxLength={500} rows={4} aria-describedby={`${id}-n`} />
      <small id={`${id}-n`} className="muted">{text.length}/500 ký tự</small>
      <label className="check"><input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} required />
        Tôi xác nhận thông tin này có nguồn, không phải ý kiến cá nhân</label>
      <div ref={box} className="turnstile" />
      {state !== "idle" && state !== "busy" && <p className="form-error" role="alert">{state}</p>}
      <div className="ask-actions">
        <button className="btn btn-primary" disabled={state === "busy" || !token}>{state === "busy" ? "Đang gửi…" : "Gửi phiếu"}</button>
        <button type="button" className="btn" onClick={onClose}>Huỷ</button>
      </div>
    </form>
  );
}
