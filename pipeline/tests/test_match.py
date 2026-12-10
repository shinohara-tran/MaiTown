"""Test ghép cơ sở – pháp nhân. Tên, mã số thuế đều BỊA."""

from datetime import date

import pytest

from pipeline import manual, match
from pipeline.models import Entity, Place, Sourced

MST_A, MST_B, MST_C = "0100000001", "0100000002", "0100000003"


def _src(value):
    return Sourced(value=value, source_url="https://example.org", source_name="Nguồn giả", checked_at=date(2026, 12, 3))


def _entity(tax_id, name, addr=None):
    return Entity(id=f"mst-{tax_id}", tax_id=tax_id, legal_name=_src(name), entity_type="company",
                  registered_address=_src(addr) if addr else None)


def _place(name, pid="osm-node-1", district=None):
    return Place(id=pid, display_name=name, category="gym", lat=21.0, lon=105.8, district=district)


A = _entity(MST_A, "Công ty TNHH Thể hình Sao Xanh")
B = _entity(MST_B, "Công ty Cổ phần Đào tạo Ngoại ngữ Hoa Sen")
BRAND_A = [("Sao Xanh", MST_A, _src("Sao Xanh"))]


def test_fold_and_core_name():
    assert match.fold("Đào Tạo  Ngoại-Ngữ") == "dao tao ngoai ngu"
    assert match.core_name("Công ty TNHH Thể hình Sao Xanh") == "sao xanh"


def test_auto_only_with_known_brand():
    p = match.match_place(_place("Sao Xanh Fitness"), [A, B], BRAND_A, {})
    assert p.entity_id == f"mst-{MST_A}" and p.match.method == "auto"


def test_same_name_without_brand_is_candidate():
    p = match.match_place(_place("Sao Xanh Fitness"), [A, B], [], {})
    assert p.entity_id is None
    assert p.match.method == "candidate" and p.match.entity_id == f"mst-{MST_A}"
    assert 0.6 <= p.match.confidence < 0.9


def test_district_bonus_never_makes_auto_without_brand():
    a = _entity(MST_A, "Công ty TNHH Thể hình Sao Xanh", "Số 1 Trần Thái Tông, Cầu Giấy, Hà Nội")
    p = match.match_place(_place("Sao Xanh Gym", district="Cầu Giấy"), [a], [], {})
    assert p.match.method == "candidate" and p.match.confidence == 0.9
    assert any("Cầu Giấy" in e for e in p.match.evidence)


def test_tie_blocks_auto():
    twin = _entity(MST_C, "Công ty Cổ phần Sao Xanh Việt Nam")
    p = match.match_place(_place("Sao Xanh Fitness"), [A, twin], BRAND_A, {})
    assert p.entity_id is None and p.match.method == "candidate"
    assert any("điểm gần bằng" in e for e in p.match.evidence)


def test_unrelated_name_not_matched():
    p = match.match_place(_place("Lotus Yoga"), [A, B], BRAND_A, {})
    assert p.entity_id is None and p.match is None


def test_short_names_need_a_shared_word():
    # Ca thật 12/2026: "Hoàn Mỹ Clinic" bị gợi ý là Tập đoàn Hòa Phát vì "hoan" ~ "hoa" = 86%.
    hp = _entity("0900189284", "Công ty Cổ phần Tập đoàn Hòa Phát")
    p = match.match_place(_place("Hoàn Mỹ Clinic"), [hp], [], {})
    assert p.match is None


def test_brand_needs_whole_words():
    # "Sao Xanhh" không được tính là chứa thương hiệu "Sao Xanh"
    p = match.match_place(_place("Sao Xanhh Club"), [A], BRAND_A, {})
    assert p.match is None or p.match.method != "auto"


def test_manual_wins_and_none():
    pl = _place("Sao Xanh Fitness")
    p = match.match_place(pl, [A, B], BRAND_A, {pl.id: MST_B})
    assert p.entity_id == f"mst-{MST_B}" and p.match.method == "manual"
    p = match.match_place(pl, [A, B], BRAND_A, {pl.id: None})
    assert p.entity_id is None and p.match.method == "none"


def test_match_all_rejects_unknown_tax_id():
    with pytest.raises(ValueError):
        match.match_all([_place("x")], [A], [], {"osm-node-1": MST_C})


# ---------- loaders ----------

def _csv(tmp_path, name, columns, rows):
    (tmp_path / name).write_text(",".join(columns) + "\n" + "".join(r + "\n" for r in rows), encoding="utf-8")


def test_load_places(tmp_path):
    good = "manual-1,Sao Xanh Gym,gym,Số 1 phố Giả,Cầu Giấy,21.03,105.79,https://example.org,Ảnh biển hiệu,2026-12-03"
    _csv(tmp_path, "places.csv", manual.PLACE_COLUMNS, [good])
    [p] = manual.load_places(tmp_path)
    assert p.id == "manual-1" and p.source_url == "https://example.org"
    _csv(tmp_path, "places.csv", manual.PLACE_COLUMNS, [good.replace("manual-1", "osm-node-9"),
                                                         good.replace("https://example.org", "")])
    with pytest.raises(manual.ManualDataError) as e:
        manual.load_places(tmp_path)
    assert len(e.value.errors) == 2


def test_load_brands(tmp_path):
    _csv(tmp_path, "brands.csv", manual.BRAND_COLUMNS,
         [f"Sao Xanh,{MST_A},https://example.org,Website giả,,2026-12-03"])
    [(brand, tax_id, src)] = manual.load_brands(tmp_path)
    assert (brand, tax_id) == ("Sao Xanh", MST_A)
    _csv(tmp_path, "brands.csv", manual.BRAND_COLUMNS, ["Sao Xanh,123,https://example.org,Website giả,,2026-12-03"])
    with pytest.raises(manual.ManualDataError):
        manual.load_brands(tmp_path)


def test_load_place_matches(tmp_path):
    _csv(tmp_path, "place_matches.csv", manual.PLACE_MATCH_COLUMNS,
         [f"osm-node-1,{MST_A},Biển hiệu ghi tên công ty,2026-12-03", "osm-node-2,,Không tìm được,2026-12-03"])
    assert manual.load_place_matches(tmp_path) == {"osm-node-1": MST_A, "osm-node-2": None}
    _csv(tmp_path, "place_matches.csv", manual.PLACE_MATCH_COLUMNS,
         [f"osm-node-1,{MST_A},,2026-12-03", f"osm-node-2,{MST_A},a,2026-12-03", f"osm-node-2,{MST_B},b,2026-12-03"])
    with pytest.raises(manual.ManualDataError) as e:
        manual.load_place_matches(tmp_path)
    assert len(e.value.errors) == 2  # thiếu note + ghép hai lần
