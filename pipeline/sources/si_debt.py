"""S4: danh sách đơn vị chậm đóng, trốn đóng BHXH, BHYT, BHTN của BHXH TP Hà Nội.

Khảo sát nguồn: docs/nguon-du-lieu.md mục S4.
- File PDF có lớp chữ, bảng có kẻ ô: đọc bằng PyMuPDF find_tables (không dùng regex trên text).
- Danh sách KHÔNG có mã số thuế, chỉ có mã đơn vị BHXH. Ghép pháp nhân làm ở bước sau.
- Trang chỉ giữ bản mới nhất, nên fetch() lưu lại file gốc mỗi lần tải.
"""

from __future__ import annotations

import hashlib
import json
import re
from dataclasses import dataclass
from datetime import date, datetime, timezone
from pathlib import Path
from urllib.parse import quote, urljoin

import pymupdf
import requests

LIST_PAGE_URL = "https://hanoi.baohiemxahoi.gov.vn/Pages/ds-don-vi-cham-dong-bhxh-bhyt-bhtn.aspx"
SOURCE_NAME = "Cổng thông tin điện tử BHXH Thành phố Hà Nội"

EXPECTED_HEADER = ["STT", "Tên đơn vị", "Mã đơn vị", "Địa chỉ", "Số lao động"]

_ATTACHMENT_RE = re.compile(r"""["']([^"']*/Lists/News/Attachments/\d+/[^"']+?\.pdf)["']""", re.IGNORECASE)
_AS_OF_RE = re.compile(r"đến hết\s+(\d{1,2})/(\d{1,2})/(\d{4})")
_EXTRACTED_RE = re.compile(r"lấy ngày\s+(\d{1,2})/(\d{1,2})/(\d{4})")


class SiDebtParseError(ValueError):
    """File không đúng cấu trúc mong đợi. Pipeline phải dừng, không xuất."""


@dataclass(frozen=True)
class SiDebtRow:
    stt: int
    unit_name: str
    si_unit_code: str  # mã đơn vị BHXH, không phải mã số thuế
    address: str
    workers: int | None
    amount_vnd: int
    note: str
    page: int  # trang trong file gốc (từ 1), để người đối chiếu mở đúng chỗ


@dataclass(frozen=True)
class SiDebtList:
    data_as_of: date  # "số liệu tạm tính đến hết ..."
    extracted_on: date | None  # "lấy ngày ..."
    rows: list[SiDebtRow]


def _clean(cell: str | None) -> str:
    return " ".join((cell or "").split())


def _to_date(m: re.Match | None) -> date | None:
    return date(int(m.group(3)), int(m.group(2)), int(m.group(1))) if m else None


def _parse_amount(text: str, stt: int) -> int:
    digits = text.replace(",", "").replace(".", "")
    if not digits.isdigit() or int(digits) <= 0:
        raise SiDebtParseError(f"STT {stt}: số tiền không hợp lệ: {text!r}")
    return int(digits)


def parse(pdf_path: str | Path) -> SiDebtList:
    doc = pymupdf.open(pdf_path)
    first_text = " ".join(doc[0].get_text().split())
    data_as_of = _to_date(_AS_OF_RE.search(first_text))
    if data_as_of is None:
        raise SiDebtParseError("Không thấy dòng 'Số liệu tạm tính đến hết dd/mm/yyyy' ở trang 1")

    rows: list[SiDebtRow] = []
    for pno, page in enumerate(doc, start=1):
        tables = page.find_tables().tables
        if len(tables) != 1:
            raise SiDebtParseError(f"Trang {pno}: thấy {len(tables)} bảng, cần đúng 1")
        table = tables[0].extract()
        if [_clean(c) for c in table[0][:5]] != EXPECTED_HEADER or len(table[0]) != 7:
            raise SiDebtParseError(f"Trang {pno}: tiêu đề bảng khác mẫu D15-TS: {table[0]!r}")

        for raw in table[1:]:
            cells = [_clean(c) for c in raw]
            if cells[0] == "A":  # dòng đánh ký hiệu cột A B C 1 2 3 4
                continue
            if not cells[0]:
                raise SiDebtParseError(f"Trang {pno}: dòng không có STT (dòng bị tách trang?): {cells!r}")
            if not cells[0].isdigit():
                raise SiDebtParseError(f"Trang {pno}: STT không phải số: {cells[0]!r}")
            stt = int(cells[0])
            if rows and stt <= rows[-1].stt:
                raise SiDebtParseError(f"Trang {pno}: STT {stt} không tăng sau {rows[-1].stt}")
            if not cells[1]:
                raise SiDebtParseError(f"STT {stt}: thiếu tên đơn vị")
            rows.append(
                SiDebtRow(
                    stt=stt,
                    unit_name=cells[1],
                    si_unit_code=cells[2],
                    address=cells[3],
                    workers=int(cells[4]) if cells[4].isdigit() else None,
                    amount_vnd=_parse_amount(cells[5], stt),
                    note=cells[6],
                    page=pno,
                )
            )

    return SiDebtList(
        data_as_of=data_as_of,
        extracted_on=_to_date(_EXTRACTED_RE.search(first_text)),
        rows=rows,
    )


def check_complete(rows: list[SiDebtRow]) -> None:
    """Cả file phải có STT liền 1..N. Thiếu dòng nghĩa là đọc sót: dừng."""
    missing = sorted(set(range(1, len(rows) + 1)) - {r.stt for r in rows})
    if missing or (rows and rows[-1].stt != len(rows)):
        raise SiDebtParseError(f"STT không liền mạch, thiếu: {missing[:20]}")


def find_attachment_url(list_page_html: str, base_url: str = LIST_PAGE_URL) -> str:
    links = _ATTACHMENT_RE.findall(list_page_html)
    if not links:
        raise SiDebtParseError("Không thấy link file PDF đính kèm trên trang danh sách")
    # Trang chỉ đăng một bản (bản mới nhất); quote() xử lý dấu cách trong tên file.
    return quote(urljoin(base_url, links[0]), safe=":/%?=&")


def fetch(raw_dir: str | Path, session: requests.Session | None = None) -> Path:
    """Tải bản mới nhất, lưu file gốc + metadata. Không tải lại nếu đã có (theo hash)."""
    http = session or requests.Session()
    page = http.get(LIST_PAGE_URL, timeout=60)
    page.raise_for_status()
    url = find_attachment_url(page.text)

    resp = http.get(url, timeout=300)
    resp.raise_for_status()
    if not resp.content.startswith(b"%PDF"):
        raise SiDebtParseError(f"File tải về không phải PDF: {url}")

    sha = hashlib.sha256(resp.content).hexdigest()
    out_dir = Path(raw_dir) / "si_debt_hanoi"
    out_dir.mkdir(parents=True, exist_ok=True)
    pdf_path = out_dir / f"{sha[:16]}.pdf"
    if not pdf_path.exists():
        pdf_path.write_bytes(resp.content)
        meta = {
            "source_name": SOURCE_NAME,
            "list_page_url": LIST_PAGE_URL,
            "source_url": url,
            "downloaded_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "sha256": sha,
        }
        pdf_path.with_suffix(".json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    return pdf_path
