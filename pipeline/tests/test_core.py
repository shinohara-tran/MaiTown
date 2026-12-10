"""Test mô hình, dữ liệu nhập tay, OSM, xuất. Mọi số liệu ở đây là DỮ LIỆU GIẢ, mã số thuế bịa."""

import hashlib
import json
from datetime import date

import pytest
from pydantic import ValidationError

from pipeline import export, manual, run
from pipeline.models import FINANCIAL_METRICS, Entity, Place, Sourced
from pipeline.sources import osm, si_debt

SRC = "https://example.org/bao-cao.pdf#page=12,Nguồn giả,2026-03-30,2026-12-03"
FAKE_MST = "0100000001"


def _src(value):
    return Sourced(value=value, source_url="https://example.org", source_name="Nguồn giả", checked_at=date(2026, 12, 3))


# ---------- models ----------

def test_sourced_requires_http():
    with pytest.raises(ValidationError):
        Sourced(value=1, source_url="ftp://x", source_name="a", checked_at=date(2026, 1, 1))


def test_entity_tax_id_and_id():
    Entity(id=f"mst-{FAKE_MST}", tax_id=FAKE_MST, legal_name=_src("Công ty giả"), entity_type="company")
    Entity(id="mst-0100000001-001", tax_id="0100000001-001", legal_name=_src("Chi nhánh giả"), entity_type="company")
    with pytest.raises(ValidationError):
        Entity(id="mst-123", tax_id="123", legal_name=_src("x"), entity_type="company")
    with pytest.raises(ValidationError):
        Entity(id="sai", tax_id=FAKE_MST, legal_name=_src("x"), entity_type="company")


# ---------- manual ----------

def _write_manual(tmp_path, facts, fins):
    (tmp_path / "entity_facts.csv").write_text(
        ",".join(manual.FACT_COLUMNS) + "\n" + "".join(f + "\n" for f in facts), encoding="utf-8")
    (tmp_path / "financials.csv").write_text(
        ",".join(manual.FIN_COLUMNS) + "\n" + "".join(f + "\n" for f in fins), encoding="utf-8")


def _fin_rows(total=1000, liab=600, equity=400):
    values = {m: 100 for m in FINANCIAL_METRICS} | {"total_assets": total, "total_liabilities": liab, "equity": equity,
                                                    "current_assets": 500}
    return [f"{FAKE_MST},2025,annual_audited,true,{m},{v},{SRC}" for m, v in values.items()]


GOOD_FACTS = [
    f"{FAKE_MST},legal_name,Công ty Cổ phần Giả,{SRC}",
    f"{FAKE_MST},entity_type,listed_company,{SRC}",
    f"{FAKE_MST},stock_ticker,GIA,{SRC}",
    f"{FAKE_MST},founded_on,2010-05-01,{SRC}",
]


def test_manual_loads_entity_with_financials(tmp_path):
    _write_manual(tmp_path, GOOD_FACTS, _fin_rows())
    [e] = manual.load_entities(tmp_path)
    assert e.id == f"mst-{FAKE_MST}"
    assert e.legal_name.value == "Công ty Cổ phần Giả"
    assert e.legal_name.source_url == "https://example.org/bao-cao.pdf#page=12"
    assert e.founded_on.value == date(2010, 5, 1)
    assert e.stock_ticker == "GIA"
    assert e.financials[0].total_assets.value == 1000


@pytest.mark.parametrize("bad_row, message", [
    (f"{FAKE_MST},legal_name,Tên,https://x.org,Nguồn,,", "checked_at"),  # thiếu ngày kiểm tra
    (f"{FAKE_MST},legal_name,Tên,,Nguồn,,2026-12-03", "source_url"),  # thiếu nguồn
    (f"{FAKE_MST},legal_representative,Nguyễn Văn A,{SRC}", "không được phép"),  # trường cấm
])
def test_manual_rejects_bad_fact(tmp_path, bad_row, message):
    _write_manual(tmp_path, [bad_row], [])
    with pytest.raises(manual.ManualDataError) as err:
        manual.load_entities(tmp_path)
    assert any("entity_facts.csv:2" in e for e in err.value.errors)


def test_manual_rejects_unbalanced_and_incomplete_financials(tmp_path):
    _write_manual(tmp_path, GOOD_FACTS, _fin_rows(total=1000, liab=600, equity=300))
    with pytest.raises(manual.ManualDataError, match="≠"):
        manual.load_entities(tmp_path)
    _write_manual(tmp_path, GOOD_FACTS, _fin_rows()[:-1])
    with pytest.raises(manual.ManualDataError, match="thiếu"):
        manual.load_entities(tmp_path)


def test_manual_rejects_orphan_financials(tmp_path):
    _write_manual(tmp_path, [], _fin_rows())
    with pytest.raises(manual.ManualDataError, match="không có trong entity_facts"):
        manual.load_entities(tmp_path)


def test_repo_manual_files_load():
    manual.load_entities()  # file thật trong repo phải luôn hợp lệ


# ---------- osm ----------

@pytest.mark.parametrize("tags, expected", [
    ({"leisure": "fitness_centre"}, "gym"),
    ({"amenity": "language_school"}, "language_center"),
    ({"shop": "beauty", "name": "Spa Giả"}, "beauty_spa"),
    ({"shop": "beauty", "name": "Thẩm mỹ viện Giả"}, "beauty_spa"),
    ({"shop": "beauty", "name": "Tên lạ", "beauty": "nails;skin_care"}, "beauty_spa"),
    ({"shop": "beauty", "name": "Cửa Hàng Mỹ Phẩm Giả"}, None),
    ({"shop": "beauty", "name": "Tiệm Nail Giả", "beauty": "nails"}, None),
    ({"shop": "beauty", "name": "Spa for Pets"}, None),
    ({"shop": "beauty", "name": "Tên lạ"}, None),
])
def test_osm_category(tags, expected):
    assert osm.category(tags) == expected


def test_osm_to_places_skips_unnamed_and_uses_center():
    data = {"elements": [
        {"type": "node", "id": 1, "lat": 21.0, "lon": 105.8, "tags": {"leisure": "fitness_centre", "name": "Gym Giả",
                                                                      "addr:housenumber": "1", "addr:street": "Phố Giả"}},
        {"type": "way", "id": 2, "center": {"lat": 21.1, "lon": 105.9}, "tags": {"amenity": "language_school", "name": "Anh ngữ Giả"}},
        {"type": "node", "id": 3, "lat": 21.0, "lon": 105.8, "tags": {"leisure": "fitness_centre"}},
    ]}
    places = osm.to_places(data)
    assert [p.id for p in places] == ["osm-node-1", "osm-way-2"]
    assert places[0].address == "1 Phố Giả"
    assert places[1].lat == 21.1 and places[1].osm_attribution


# ---------- export + run ----------

def _place():
    return Place(id="osm-node-1", display_name="Gym Giả", category="gym", lat=21.0, lon=105.8, osm_attribution=True)


def test_export_writes_version_latest_and_hashes(tmp_path):
    out = export.export([], [_place()], tmp_path, today=date(2026, 12, 3))
    assert out.name == "v2026-12-03"
    latest = json.loads((tmp_path / "latest.json").read_text(encoding="utf-8"))
    assert latest == {"version": "v2026-12-03", "manifest": "v2026-12-03/manifest.json"}
    manifest = json.loads((out / "manifest.json").read_text(encoding="utf-8"))
    for name, sha in manifest["files"].items():
        assert hashlib.sha256((out / name).read_bytes()).hexdigest() == sha
    assert manifest["attribution"] == ["© OpenStreetMap contributors (ODbL)"]
    assert export.load_latest_places(tmp_path) == [_place()]


def test_run_reuses_previous_places_when_overpass_down(tmp_path, monkeypatch):
    export.export([], [_place()], tmp_path, today=date(2026, 12, 2))

    def down():
        raise RuntimeError("Overpass không trả dữ liệu")
    monkeypatch.setattr(osm, "fetch", down)
    monkeypatch.setattr(manual, "load_s2_files", lambda **kw: [])  # file S2 thật chỉ có trên máy Hoàng
    monkeypatch.setattr(si_debt, "fetch", lambda raw_dir: (_ for _ in ()).throw(RuntimeError("BHXH không vào được")))

    assert run.main(tmp_path, raw_dir=tmp_path / "raw") == 0
    [p] = export.load_latest_places(tmp_path)
    assert p.model_copy(update={"alert": None}) == _place()
    assert p.alert.level == "yellow" and p.alert.reasons[0].code == "entity_not_identified"


def test_financials_reject_wrong_line(tmp_path):
    # nợ ngắn hạn lớn hơn tổng nợ: chép nhầm dòng
    rows = [r.replace(",current_liabilities,100,", ",current_liabilities,700,") for r in _fin_rows()]
    _write_manual(tmp_path, GOOD_FACTS, rows)
    with pytest.raises(manual.ManualDataError, match="310"):
        manual.load_entities(tmp_path)
