"""Tạo Signal từ dữ liệu nguồn (GIAI-DOAN-1.md mục 6.5, 7).

S4 (nợ BHXH) không có mã số thuế, nên ghép theo **tên pháp nhân trùng khớp hoàn toàn** sau khi chuẩn hoá.
Không ghép gần đúng: tên giống nhau mà gán nhầm thì cảnh báo đỏ rơi vào doanh nghiệp vô can.
Dòng không ghép được bị bỏ, không xuất ra (docs/decisions/07: có dòng mang tên người).
"""

from __future__ import annotations

import re
from datetime import date, timedelta

from pipeline.match import fold
from pipeline.models import Entity, Signal, Sourced
from pipeline.sources.si_debt import SOURCE_NAME as SI_SOURCE_NAME
from pipeline.sources.si_debt import SiDebtList
from pipeline.sources.tax_status_list import STATUS_BY_CODE, STATUS_MEANING

# Viết tắt hay gặp trong tên đăng ký (đã bỏ dấu).
_ABBREV = [
    (r"\bctcp\b", "cong ty co phan"),
    (r"\bcty\b", "cong ty"),
    (r"\bcp\b", "co phan"),
    (r"\btct\b", "tong cong ty"),
]
VALID_DAYS = 365  # luật 🔴: có tên trong danh sách công bố trong 12 tháng qua


def legal_key(name: str) -> str:
    key = fold(name)
    for pattern, full in _ABBREV:
        key = re.sub(pattern, full, key)
    return key


def _vnd(amount: int) -> str:
    return f"{amount:,}".replace(",", ".")


def si_debt_signals(debt: SiDebtList, entities: list[Entity], source_url: str, today: date) -> list[Signal]:
    # shortcut: detected_at = hôm nay; khi có changes-*.json thì lấy ngày thấy lần đầu từ phiên bản trước.
    by_key: dict[str, list[Entity]] = {}
    for e in entities:
        by_key.setdefault(legal_key(e.legal_name.value), []).append(e)

    published = debt.extracted_on or debt.data_as_of
    out = []
    for row in debt.rows:
        found = by_key.get(legal_key(row.unit_name), [])
        if len(found) != 1:  # không có, hoặc hai pháp nhân cùng tên: không đoán
            continue
        e = found[0]
        out.append(Signal(
            id=f"si-{e.tax_id}-{debt.data_as_of.isoformat()}-{row.stt}",
            entity_id=e.id,
            type="social_insurance_debt_listed",
            severity="red",
            amount=row.amount_vnd,
            published_at=published,
            detected_at=today,
            expires_at=published + timedelta(days=VALID_DAYS),
            source_url=f"{source_url}#page={row.page}",
            source_name=SI_SOURCE_NAME,
            summary_vi=(f"Có tên trong danh sách chậm đóng BHXH, BHYT, BHTN do BHXH TP Hà Nội công bố, "
                        f"số liệu tính đến hết {debt.data_as_of:%d/%m/%Y}, số nợ {_vnd(row.amount_vnd)} đồng."),
        ))
    return out


def apply_tax_status(entities: list[Entity], s2_lists: list[tuple[dict, list]]) -> list[Entity]:
    """Gán tax_status từ danh sách S2, ghép chắc theo mã số thuế.

    s2_lists: (khai báo trong s2_files.csv, các dòng đã đọc). Có tên trong danh sách mới đổi trạng thái;
    không có tên KHÔNG có nghĩa là đang hoạt động (docs/nguon-du-lieu.md mục S2, ràng buộc 4).
    Giá trị nhập tay chỉ bị thay khi danh sách công bố sau ngày Hoàng kiểm tra.
    """
    found: dict[str, Sourced] = {}
    for decl, rows in s2_lists:
        src, code = decl["source"], decl["status_code"]
        for row in rows:
            status = Sourced(
                value=STATUS_BY_CODE[code],
                source_url=f"{src.source_url}#page={row.page}",
                source_name=f"{src.source_name}, STT {row.stt}: {STATUS_MEANING[code]}",
                published_at=src.published_at,
                checked_at=src.checked_at,
            )
            old = found.get(row.tax_id)
            if old is None or (status.published_at or date.min) > (old.published_at or date.min):
                found[row.tax_id] = status

    out = []
    for e in entities:
        new = found.get(e.tax_id)
        cur = e.tax_status
        if new and (cur is None or cur.checked_at <= (new.published_at or new.checked_at)):
            e = e.model_copy(update={"tax_status": new})
        out.append(e)
    return out
