"""Đối chiếu số liệu báo cáo tài chính nhập tay với trang PDF đã dẫn (GIAI-DOAN-1.md mục 13, "Khớp dữ liệu").

Chạy trên máy có file gốc: python -m pipeline.verify_financials [thư mục PDF] [file kết quả .md]
File gốc tên "<mã CK> 2025.pdf" trong data/raw/bctc/ (không đưa lên GitHub), nên script này không chạy trong CI.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path
from urllib.parse import unquote, urlparse

import pymupdf

from pipeline import manual
from pipeline.models import FINANCIAL_METRICS

NUM = re.compile(r"\(?\d{1,3}(?:[.,]\d{3})+\)?")

FOUND, OTHER_PAGE, UNITS, MISSING, NO_TEXT, NO_FILE = (
    "Khớp", "Sai trang (số có ở trang khác)", "Lệch đơn vị (khớp theo triệu đồng)", "Không thấy", "Bản scan, cần so tay", "Không có file gốc",
)


def numbers(text: str) -> set[int]:
    """Mọi số có dấu tách nghìn trên trang; số trong ngoặc là số âm."""
    out = set()
    for tok in NUM.findall(text):
        n = int(re.sub(r"\D", "", tok))
        out.add(-n if tok.startswith("(") else n)
    return out


def page_of(url: str) -> int | None:
    m = re.search(r"#page=(\d+)", url)
    return int(m.group(1)) if m else None


def check_value(doc: pymupdf.Document, page: int, value: int) -> str:
    texts = [p.get_text() for p in doc]
    if sum(len(t.strip()) for t in texts) < 200 * max(1, len(texts) // 10):
        return NO_TEXT
    sets = [numbers(t) for t in texts]
    i = page - 1
    if 0 <= i < len(sets):
        if value in sets[i]:
            return FOUND
        if round(value / 1e6) in sets[i]:
            return UNITS
    if any(value in s for s in sets):
        return OTHER_PAGE
    if 0 <= i < len(sets) and not sets[i]:
        return NO_TEXT  # trang dẫn tới không có số nào trong lớp chữ: trang ảnh
    return MISSING


def pdf_for(entity, folder: Path) -> Path | None:
    if entity.stock_ticker:
        p = folder / f"{entity.stock_ticker} 2025.pdf"
        return p if p.exists() else None
    # Chưa có dòng stock_ticker: tra link nguồn trong danh sách nguồn BCTC, rồi tìm mã CK trong link.
    src = entity.financials[0].total_assets.source_url.split("#")[0]
    import csv
    with SOURCES.open(encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            if row["url"] == src and (folder / f"{row['ma_ck']} 2025.pdf").exists():
                return folder / f"{row['ma_ck']} 2025.pdf"
    url = unquote(urlparse(src).path).upper()
    for p in sorted(folder.glob("* 2025.pdf")):
        if re.search(rf"\b{re.escape(p.stem.split()[0])}\b", url):
            return p
    return None


SOURCES = Path(__file__).parents[1] / "docs" / "nguon-bctc-2025.csv"
CHECKED = Path("pipeline/manual/financials_checked.csv")
CHECKED_COLUMNS = ["tax_id", "period", "metric", "value_vnd", "result", "checked_at", "note"]


def load_checked(path: Path = CHECKED) -> dict[tuple[str, str, str], dict]:
    """Kết quả so tay (đọc ảnh trang): chỉ còn hiệu lực khi giá trị chưa đổi."""
    import csv
    if not path.exists():
        return {}
    with path.open(encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    if rows and list(rows[0]) != CHECKED_COLUMNS:
        raise ValueError(f"{path}: cột phải là {CHECKED_COLUMNS}")
    return {(r["tax_id"], r["period"], r["metric"]): r for r in rows}


def run(folder: Path, checked: dict | None = None) -> list[tuple[str, str, str, int, str]]:
    checked = load_checked() if checked is None else checked
    rows = []
    for e in manual.load_entities():
        if not e.financials:
            continue
        name = e.stock_ticker if e.stock_ticker else e.legal_name.value
        f = e.financials[0]
        path = pdf_for(e, folder)
        doc = pymupdf.open(path) if path else None
        for metric in FINANCIAL_METRICS:
            src = getattr(f, metric)
            page = page_of(src.source_url)
            status = check_value(doc, page or 0, src.value) if doc else NO_FILE
            hand = checked.get((e.tax_id, f.period, metric))
            if status != FOUND and hand and int(hand["value_vnd"]) == src.value:
                status = f"{hand['result']} (so tay {hand['checked_at']})"
            rows.append((name, metric, str(page or ""), src.value, status))
        if doc:
            doc.close()
    return rows


def report(rows) -> str:
    total = len(rows)
    by: dict[str, int] = {}
    for r in rows:
        by[r[4]] = by.get(r[4], 0) + 1
    lines = [
        "# Kết quả đối chiếu số liệu báo cáo tài chính",
        "",
        "Sinh bởi `python -m pipeline.verify_financials`. Mỗi con số trong `pipeline/manual/financials.csv` được tìm trên đúng trang PDF mà link nguồn dẫn tới.",
        "",
        "- **Tự động:** tìm số trong chữ của trang. Chỉ tin được với PDF có chữ gốc; phần lớn báo cáo là bản scan, có file kèm chữ OCR sai số.",
        "- **So tay:** với số không tự khớp, đọc ảnh trang và ghi kết quả vào `pipeline/manual/financials_checked.csv`. Kết quả so tay mất hiệu lực khi giá trị trong `financials.csv` đổi.",
        "- So với file gốc lưu ở `data/raw/bctc/` (không đưa lên GitHub). Số trang giả định file gốc giống file ở link nguồn.",
        "",
        f"Tổng {total} con số: " + "; ".join(f"{k} {v}" for k, v in sorted(by.items())) + ".",
        "",
        "| Công ty | Chỉ tiêu | Trang | Giá trị (đồng) | Kết quả |",
        "| --- | --- | --- | ---: | --- |",
    ]
    for name, metric, page, value, status in rows:
        if not status.startswith(FOUND):
            lines.append(f"| {name} | `{metric}` | {page} | {value:,} | {status} |".replace(",", "."))
    if all(r[4].startswith(FOUND) for r in rows):
        lines.append("| | | | | Mọi con số đều khớp |")
    return "\n".join(lines) + "\n"


def main() -> None:
    folder = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("data/raw/bctc")
    out = Path(sys.argv[2]) if len(sys.argv) > 2 else Path("docs/ket-qua-khop-du-lieu.md")
    text = report(run(folder))
    out.write_text(text, encoding="utf-8", newline="\n")
    print(next(l for l in text.split("\n") if l.startswith("Tổng")))


if __name__ == "__main__":
    main()
