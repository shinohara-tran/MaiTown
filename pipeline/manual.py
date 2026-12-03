"""Đọc dữ liệu nhập tay trong pipeline/manual/ (docs/decisions/09).

Dạng "dài": mỗi dòng là MỘT giá trị kèm nguồn riêng của nó. Dòng nào thiếu nguồn, sai định dạng,
hay ghi một trường không được phép (ví dụ tên người đại diện) thì cả lần chạy dừng, không xuất.
"""

from __future__ import annotations

import csv
from collections import defaultdict
from datetime import date
from pathlib import Path

from pydantic import ValidationError

from pipeline.models import FINANCIAL_METRICS, Entity, Financials, Sourced

MANUAL_DIR = Path(__file__).parent / "manual"

FACT_COLUMNS = ["tax_id", "field", "value", "source_url", "source_name", "published_at", "checked_at"]
FIN_COLUMNS = ["tax_id", "period", "report_type", "consolidated", "metric", "value_vnd",
               "source_url", "source_name", "published_at", "checked_at"]

SOURCED_FIELDS = {"legal_name", "founded_on", "registered_address", "tax_status"}
PLAIN_FIELDS = {"entity_type", "stock_ticker"}  # vẫn phải có nguồn trong CSV, nhưng xuất dạng giá trị thường


class ManualDataError(ValueError):
    def __init__(self, errors: list[str]):
        super().__init__(f"{len(errors)} lỗi dữ liệu nhập tay:\n" + "\n".join(errors))
        self.errors = errors


def _rows(path: Path, columns: list[str]):
    with path.open(encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        if reader.fieldnames != columns:
            raise ManualDataError([f"{path.name}: cột phải đúng {columns}, đang là {reader.fieldnames}"])
        for lineno, row in enumerate(reader, start=2):
            yield lineno, {k: (v or "").strip() for k, v in row.items()}


def _sourced(row: dict, value) -> Sourced:
    return Sourced(
        value=value,
        source_url=row["source_url"],
        source_name=row["source_name"],
        published_at=date.fromisoformat(row["published_at"]) if row["published_at"] else None,
        checked_at=date.fromisoformat(row["checked_at"]),  # bắt buộc: rỗng là lỗi
    )


def _short(e: Exception) -> str:
    if isinstance(e, ValidationError):
        return "; ".join(err["msg"] for err in e.errors())
    return str(e)


def load_entities(manual_dir: Path = MANUAL_DIR) -> list[Entity]:
    errors: list[str] = []
    facts: dict[str, dict] = defaultdict(dict)

    for lineno, row in _rows(manual_dir / "entity_facts.csv", FACT_COLUMNS):
        where = f"entity_facts.csv:{lineno}"
        field = row["field"]
        if field not in SOURCED_FIELDS | PLAIN_FIELDS:
            errors.append(f"{where}: trường không được phép: {field!r}")
            continue
        if field in facts[row["tax_id"]]:
            errors.append(f"{where}: trường {field!r} của {row['tax_id']} bị nhập hai lần")
            continue
        try:
            value = date.fromisoformat(row["value"]) if field == "founded_on" else row["value"]
            source = _sourced(row, value)  # kiểm tra nguồn cả với trường thường
            facts[row["tax_id"]][field] = source if field in SOURCED_FIELDS else value
        except (ValueError, ValidationError) as e:
            errors.append(f"{where}: {_short(e)}")

    financials = load_financials(manual_dir, errors)

    entities = []
    for tax_id, fields in facts.items():
        try:
            entities.append(Entity(id=f"mst-{tax_id}", tax_id=tax_id, financials=financials.pop(tax_id, []), **fields))
        except ValidationError as e:
            errors.append(f"pháp nhân {tax_id}: {_short(e)}")
    for tax_id in financials:
        errors.append(f"financials.csv: {tax_id} có báo cáo tài chính nhưng không có trong entity_facts.csv")

    if errors:
        raise ManualDataError(errors)
    return sorted(entities, key=lambda e: e.id)


def load_financials(manual_dir: Path, errors: list[str]) -> dict[str, list[Financials]]:
    # (tax_id, period, report_type, consolidated) -> {metric: Sourced}
    groups: dict[tuple, dict] = defaultdict(dict)
    for lineno, row in _rows(manual_dir / "financials.csv", FIN_COLUMNS):
        where = f"financials.csv:{lineno}"
        if row["metric"] not in FINANCIAL_METRICS:
            errors.append(f"{where}: chỉ tiêu không biết: {row['metric']!r}")
            continue
        if row["consolidated"] not in ("true", "false"):
            errors.append(f"{where}: consolidated phải là true/false")
            continue
        key = (row["tax_id"], row["period"], row["report_type"], row["consolidated"] == "true")
        if row["metric"] in groups[key]:
            errors.append(f"{where}: {row['metric']} bị nhập hai lần cho {key}")
            continue
        try:
            groups[key][row["metric"]] = _sourced(row, int(row["value_vnd"]))
        except (ValueError, ValidationError) as e:
            errors.append(f"{where}: {_short(e)}")

    out: dict[str, list[Financials]] = defaultdict(list)
    for (tax_id, period, report_type, consolidated), metrics in groups.items():
        missing = sorted(set(FINANCIAL_METRICS) - metrics.keys())
        if missing:
            errors.append(f"financials.csv: {tax_id} kỳ {period} thiếu {missing}")
            continue
        try:
            out[tax_id].append(Financials(period=period, report_type=report_type, consolidated=consolidated, **metrics))
        except ValidationError as e:
            errors.append(f"financials.csv: {tax_id} kỳ {period}: {_short(e)}")
    return out
