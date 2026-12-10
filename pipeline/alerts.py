"""Mức cảnh báo 🟢🟡🔴 và độ phủ dữ liệu (GIAI-DOAN-1.md mục 7, 8.3). Ngưỡng ở pipeline/rules.toml.

Chỉ dựa trên giá trị và tín hiệu có nguồn. Mỗi luật kích hoạt thành một Reason có ngày và nguồn.
shortcut: chưa có luật tin tức (đóng cửa chi nhánh, nợ lương, tranh chấp) và nợ thuế (S3), vì chưa có nguồn;
thêm khi có signals loại *_news, tax_debt_listed.
"""

from __future__ import annotations

import tomllib
from datetime import date, timedelta
from pathlib import Path

from pipeline.models import Alert, Entity, Place, Reason, Signal

RULES = tomllib.loads((Path(__file__).parent / "rules.toml").read_text(encoding="utf-8"))

DEBT_SIGNALS = {"social_insurance_debt_listed": "si_debt_listed", "tax_debt_listed": "tax_debt_listed"}
STATUS_TEXT = {
    "suspended": "Mã số thuế đang tạm ngừng hoạt động",
    "not_at_address": "Mã số thuế ở trạng thái không hoạt động tại địa chỉ đã đăng ký",
    "closed": "Mã số thuế ở trạng thái ngừng hoạt động",
}


def _fresh(d: date | None, today: date, days: int) -> bool:
    return d is not None and today - d <= timedelta(days=days)


def coverage(entity: Entity | None, today: date, si_checked_on: date | None, rules=RULES) -> float:
    """Mục 8.3. Không ghép được pháp nhân thì 0. si_checked_on: ngày số liệu danh sách nợ BHXH Hà Nội đã đọc."""
    if entity is None:
        return 0.0
    w, fresh = rules["coverage"], rules["coverage"]["fresh_days"]
    score = w["matched"]
    if entity.tax_status and _fresh(entity.tax_status.checked_at, today, fresh):
        score += w["tax_status"]
    if entity.founded_on:
        score += w["founded_on"]
    # Danh sách nợ BHXH là của Hà Nội: chỉ tính "đã kiểm tra" cho pháp nhân có trụ sở ở Hà Nội.
    addr = entity.registered_address.value if entity.registered_address else ""
    if "Hà Nội" in addr and _fresh(si_checked_on, today, fresh):
        score += w["si_debt_checked"]
    if entity.entity_type == "listed_company" and entity.financials:
        score += w["financials"]
    return round(score, 2)


def entity_reasons(entity: Entity, signals: list[Signal], today: date, rules=RULES) -> list[Reason]:
    red, yellow = rules["red"], rules["yellow"]
    out: list[Reason] = []
    for s in signals:
        code = DEBT_SIGNALS.get(s.type)
        if (code and s.entity_id == entity.id and _fresh(s.published_at, today, red["debt_list_days"])
                and (s.expires_at is None or s.expires_at >= today)):
            out.append(Reason(code=code, level="red", text_vi=s.summary_vi, on=s.published_at,
                              source_url=s.source_url, source_name=s.source_name))
    ts = entity.tax_status
    if ts and ts.value in red["tax_status"]:
        out.append(Reason(code="tax_status", level="red", text_vi=f"{STATUS_TEXT[ts.value]}.",
                          on=ts.published_at or ts.checked_at, source_url=ts.source_url, source_name=ts.source_name))
    elif ts and not _fresh(ts.checked_at, today, yellow["stale_days"]):
        out.append(Reason(code="data_stale", level="yellow",
                          text_vi=f"Tình trạng mã số thuế kiểm tra lần cuối ngày {ts.checked_at:%d/%m/%Y}, đã hơn "
                                  f"{yellow['stale_days']} ngày.",
                          on=ts.checked_at, source_url=ts.source_url, source_name=ts.source_name))
    fo = entity.founded_on
    if fo and today - fo.value < timedelta(days=yellow["young_entity_days"]):
        out.append(Reason(code="young_entity", level="yellow",
                          text_vi=f"Pháp nhân đăng ký lần đầu ngày {fo.value:%d/%m/%Y}, chưa đủ 12 tháng.",
                          on=fo.value, source_url=fo.source_url, source_name=fo.source_name))
    return out


def _alert(reasons: list[Reason], cov: float) -> Alert:
    level = "red" if any(r.level == "red" for r in reasons) else "yellow" if reasons else "green"
    return Alert(level=level, reasons=reasons, data_coverage=cov)


def _low_coverage(cov: float, rules=RULES) -> list[Reason]:
    if cov >= rules["yellow"]["min_coverage"]:
        return []
    return [Reason(code="low_coverage", level="yellow",
                   text_vi=f"Phố Mai mới kiểm tra được {cov:.0%} thông tin cần thiết về nơi này.")]


def apply(entities: list[Entity], places: list[Place], signals: list[Signal], today: date,
          si_checked_on: date | None, rules=RULES) -> tuple[list[Entity], list[Place]]:
    new_entities, by_id = [], {}
    for e in entities:
        reasons = entity_reasons(e, signals, today, rules)
        cov = coverage(e, today, si_checked_on, rules)
        e = e.model_copy(update={"alert": _alert(reasons + _low_coverage(cov, rules), cov)})
        new_entities.append(e)
        by_id[e.id] = (e, reasons)

    new_places = []
    for p in places:
        if p.entity_id in by_id:
            e, reasons = by_id[p.entity_id]
            cov = e.alert.data_coverage
            reasons = reasons + _low_coverage(cov, rules)
        else:
            # docs/decisions/05: đã có lý do "chưa xác định" thì không thêm lý do "độ phủ thấp"
            cov, reasons = 0.0, [Reason(code="entity_not_identified", level="yellow",
                                        text_vi="Chưa xác định được pháp nhân (công ty) đứng sau nơi này.")]
        new_places.append(p.model_copy(update={"alert": _alert(reasons, cov)}))
    return new_entities, new_places
