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

from pipeline.models import FINANCIAL_METRICS, TAX_ID_RE, Entity, Financials, Place, Sourced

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


PLACE_COLUMNS = ["id", "display_name", "category", "address", "district", "lat", "lon",
                 "source_url", "source_name", "checked_at"]
BRAND_COLUMNS = ["brand", "tax_id", "source_url", "source_name", "published_at", "checked_at"]
PLACE_MATCH_COLUMNS = ["place_id", "tax_id", "note", "checked_at"]


def load_places(manual_dir: Path = MANUAL_DIR) -> list[Place]:
    """Cơ sở OSM thiếu, Hoàng nhập tay (docs/nguon-du-lieu.md mục S6). id dạng manual-<số>."""
    errors, places = [], []
    for lineno, row in _rows(manual_dir / "places.csv", PLACE_COLUMNS):
        try:
            if not row["id"].startswith("manual-"):
                raise ValueError("id phải là manual-<số>")
            _sourced(row | {"published_at": ""}, row["display_name"])  # bắt buộc có nguồn
            places.append(Place(id=row["id"], display_name=row["display_name"], category=row["category"],
                                address=row["address"] or None, district=row["district"] or None,
                                lat=float(row["lat"]), lon=float(row["lon"]), source_url=row["source_url"]))
        except (ValueError, ValidationError) as e:
            errors.append(f"places.csv:{lineno}: {_short(e)}")
    if errors:
        raise ManualDataError(errors)
    return places


def load_brands(manual_dir: Path = MANUAL_DIR) -> list[tuple[str, str, Sourced]]:
    """Thương hiệu → mã số thuế, có nguồn (GIAI-DOAN-1.md mục 8.2). Trả (thương hiệu, tax_id, nguồn)."""
    errors, brands = [], []
    for lineno, row in _rows(manual_dir / "brands.csv", BRAND_COLUMNS):
        try:
            if not TAX_ID_RE.match(row["tax_id"]) or not row["brand"]:
                raise ValueError("thiếu thương hiệu hoặc mã số thuế sai định dạng")
            brands.append((row["brand"], row["tax_id"], _sourced(row, row["brand"])))
        except (ValueError, ValidationError) as e:
            errors.append(f"brands.csv:{lineno}: {_short(e)}")
    if errors:
        raise ManualDataError(errors)
    return brands


def load_place_matches(manual_dir: Path = MANUAL_DIR) -> dict[str, str | None]:
    """Ghép tay, luôn thắng thuật toán. tax_id rỗng = Hoàng xác nhận chưa xác định được pháp nhân."""
    errors, out = [], {}
    for lineno, row in _rows(manual_dir / "place_matches.csv", PLACE_MATCH_COLUMNS):
        try:
            if row["tax_id"] and not TAX_ID_RE.match(row["tax_id"]):
                raise ValueError(f"mã số thuế sai định dạng: {row['tax_id']!r}")
            if not row["note"]:
                raise ValueError("thiếu note (vì sao ghép)")
            date.fromisoformat(row["checked_at"])
            if row["place_id"] in out:
                raise ValueError(f"{row['place_id']} bị ghép hai lần")
            out[row["place_id"]] = row["tax_id"] or None
        except ValueError as e:
            errors.append(f"place_matches.csv:{lineno}: {e}")
    if errors:
        raise ManualDataError(errors)
    return out


S2_FILE_COLUMNS = ["file", "status_code", "tcs", "data_as_of", "source_url", "source_name", "published_at", "checked_at"]


def load_s2_files(manual_dir: Path = MANUAL_DIR, raw_dir: Path | None = None) -> list[dict]:
    """File danh sách MST trạng thái 03/06 (S2) Hoàng đã tải vào data/raw/s2/. Trả dict có 'path' và 'source'."""
    raw_dir = raw_dir or manual_dir.parents[1] / "data" / "raw"
    errors, out = [], []
    for lineno, row in _rows(manual_dir / "s2_files.csv", S2_FILE_COLUMNS):
        try:
            if row["status_code"] not in ("03", "06"):
                raise ValueError(f"status_code phải là 03 hoặc 06: {row['status_code']!r}")
            path = raw_dir / "s2" / row["file"]
            if not path.is_file():
                raise ValueError(f"không thấy file {path}")
            out.append({"path": path, "status_code": row["status_code"],
                        "data_as_of": date.fromisoformat(row["data_as_of"]), "source": _sourced(row, row["tcs"])})
        except (ValueError, ValidationError) as e:
            errors.append(f"s2_files.csv:{lineno}: {_short(e)}")
    if errors:
        raise ManualDataError(errors)
    return out
