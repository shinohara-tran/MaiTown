"""S2: danh sách người nộp thuế có mã số thuế trạng thái 03, 06 (Thuế TP Hà Nội).

Khảo sát nguồn: docs/nguon-du-lieu.md mục S2. Bán tự động: Hoàng tải file từ thư mục Drive công khai
(mã QR trên hanoi.gdt.gov.vn) vào data/raw/s2/ và khai báo trong pipeline/manual/s2_files.csv.

Bảng 8 cột: STT · Mã số thuế · Tên · Địa chỉ · 4 cột "Thông tin cá nhân liên quan" (họ tên, chức danh,
4 số cuối giấy tờ, loại giấy tờ). Bốn cột cuối bị bỏ ngay khi đọc, không đi vào bất kỳ đối tượng nào.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path

import pymupdf

from pipeline.models import TAX_ID_RE

EXPECTED_HEADER = ["STT", "Mã số thuế", "Tên người nộp thuế", "Địa chỉ người nộp thuế"]
KEPT_COLUMNS = 4  # STT, MST, tên, địa chỉ; phần còn lại là thông tin cá nhân

# Mã trạng thái theo cơ quan thuế → TaxStatus của Phố Mai
STATUS_BY_CODE = {"03": "closed", "06": "not_at_address"}
STATUS_MEANING = {
    "03": "ngừng hoạt động nhưng chưa hoàn thành thủ tục chấm dứt hiệu lực mã số thuế",
    "06": "không hoạt động tại địa chỉ đã đăng ký",
}
_TITLE_CODE = [
    (re.compile(r"KHÔNG HOẠT ĐỘNG TẠI ĐỊA CHỈ"), "06"),
    (re.compile(r"NGỪNG HOẠT ĐỘNG"), "03"),
]


class TaxStatusParseError(ValueError):
    pass


@dataclass(frozen=True)
class TaxStatusRow:
    stt: int
    tax_id: str
    name: str
    address: str
    page: int


def _clean(cell: str | None) -> str:
    return " ".join((cell or "").split())


def status_code(first_page_text: str) -> str:
    """Đọc mã trạng thái từ tiêu đề trang 1, để đối chiếu với khai báo trong s2_files.csv."""
    text = " ".join(first_page_text.split()).upper()
    for pattern, code in _TITLE_CODE:
        if pattern.search(text):
            return code
    raise TaxStatusParseError("Không nhận ra tiêu đề danh sách 03 hay 06 ở trang 1")


def parse(pdf_path: str | Path) -> tuple[str, list[TaxStatusRow]]:
    doc = pymupdf.open(pdf_path)
    code = status_code(doc[0].get_text())
    rows: list[TaxStatusRow] = []
    for pno, page in enumerate(doc, start=1):
        for table in page.find_tables().tables:
            cells_rows = table.extract()
            if [_clean(c) for c in cells_rows[0][:KEPT_COLUMNS]] != EXPECTED_HEADER:
                raise TaxStatusParseError(f"Trang {pno}: tiêu đề bảng khác mẫu: {cells_rows[0][:KEPT_COLUMNS]!r}")
            for raw in cells_rows[1:]:
                stt_txt, tax_id, name, address = (_clean(c) for c in raw[:KEPT_COLUMNS])  # bỏ cột cá nhân
                if not stt_txt and not tax_id:  # dòng tiêu đề con "Họ và tên / Chức danh…"
                    continue
                if not stt_txt.isdigit():
                    raise TaxStatusParseError(f"Trang {pno}: STT không phải số: {stt_txt!r}")
                stt = int(stt_txt)
                if not TAX_ID_RE.match(tax_id):
                    raise TaxStatusParseError(f"Trang {pno}, STT {stt}: mã số thuế sai định dạng: {tax_id!r}")
                if rows and stt <= rows[-1].stt:
                    raise TaxStatusParseError(f"Trang {pno}: STT {stt} không tăng sau {rows[-1].stt}")
                rows.append(TaxStatusRow(stt=stt, tax_id=tax_id, name=name, address=address, page=pno))
    missing = sorted(set(range(1, len(rows) + 1)) - {r.stt for r in rows})
    if not rows or missing or rows[-1].stt != len(rows):
        raise TaxStatusParseError(f"STT không liền mạch, thiếu: {missing[:20]}")
    return code, rows
