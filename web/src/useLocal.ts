import { useState } from "react";

/** State lưu trên máy (localStorage). Không gửi đi đâu. */
export function useLocal<T>(key: string, init: T): [T, (v: T) => void] {
  const [v, setV] = useState<T>(() => {
    try { const s = localStorage.getItem(key); return s ? (JSON.parse(s) as T) : init; } catch { return init; }
  });
  return [v, (x: T) => { setV(x); try { localStorage.setItem(key, JSON.stringify(x)); } catch { /* chế độ riêng tư: chỉ giữ trong phiên */ } }];
}
