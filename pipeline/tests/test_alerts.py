"""Test luật cảnh báo và độ phủ. Dữ liệu BỊA."""

from datetime import date

from pipeline import alerts
from pipeline.models import Entity, Match, Place, Signal, Sourced

TODAY = date(2026, 12, 10)


def _src(value, checked=date(2026, 12, 1), published=None):
    return Sourced(value=value, source_url="https://example.org", source_name="Nguồn giả",
                   checked_at=checked, published_at=published)


def _entity(**kw):
    base = dict(id="mst-0100000001", tax_id="0100000001", legal_name=_src("Công ty giả"), entity_type="company",
                registered_address=_src("Số 1 phố Giả, Hà Nội"))
    return Entity(**(base | kw))


def _place(entity_id=None):
    m = Match(method="manual", entity_id=entity_id, confidence=1) if entity_id else None
    return Place(id="osm-node-1", display_name="Gym Giả", category="gym", lat=21.0, lon=105.8,
                 entity_id=entity_id, match=m)


def _si(published, expires=None):
    return Signal(id="si-1", entity_id="mst-0100000001", type="social_insurance_debt_listed", severity="red",
                  amount=1_000_000, published_at=published, detected_at=TODAY, expires_at=expires,
                  source_url="https://example.org/a.pdf#page=4", source_name="BHXH giả", summary_vi="Có tên…")


def _run(entity, sigs=(), si_checked_on=None, place_entity="mst-0100000001"):
    [e], [p] = alerts.apply([entity], [_place(place_entity)], list(sigs), TODAY, si_checked_on)
    return e, p


def test_green_when_well_covered():
    e, p = _run(_entity(tax_status=_src("active"), founded_on=_src(date(2015, 1, 1))), si_checked_on=date(2026, 11, 30))
    assert e.alert.level == "green" and e.alert.reasons == []
    assert e.alert.data_coverage == 0.75 and p.alert == e.alert  # 0,30 + 0,20 + 0,10 + 0,15


def test_debt_signal_red_only_within_12_months():
    e, _ = _run(_entity(), [_si(date(2026, 11, 5))])
    assert e.alert.level == "red" and e.alert.reasons[0].code == "si_debt_listed"
    assert e.alert.reasons[0].source_url.endswith("#page=4")
    e, _ = _run(_entity(), [_si(date(2025, 11, 5))])
    assert "si_debt_listed" not in [r.code for r in e.alert.reasons]


def test_tax_status_red_and_stale_yellow():
    e, _ = _run(_entity(tax_status=_src("not_at_address", published=date(2026, 11, 25))))
    assert e.alert.level == "red" and e.alert.reasons[0].code == "tax_status"
    e, _ = _run(_entity(tax_status=_src("active", checked=date(2026, 8, 1))))
    assert "data_stale" in [r.code for r in e.alert.reasons]


def test_young_entity_yellow():
    e, _ = _run(_entity(founded_on=_src(date(2026, 6, 1))))
    assert e.alert.level == "yellow" and "young_entity" in [r.code for r in e.alert.reasons]


def test_low_coverage_yellow_but_not_twice_for_unmatched_place():
    e, p = _run(_entity(registered_address=None))  # chỉ có "đã ghép": 0,30
    assert [r.code for r in e.alert.reasons] == ["low_coverage"] and e.alert.data_coverage == 0.3
    _, p = _run(_entity(), place_entity=None)
    assert [r.code for r in p.alert.reasons] == ["entity_not_identified"] and p.alert.data_coverage == 0


def test_si_list_counts_only_for_hanoi_entities():
    hcm = _entity(registered_address=_src("10 Tân Trào, TP Hồ Chí Minh"), tax_status=_src("active"))
    e, _ = _run(hcm, si_checked_on=date(2026, 11, 30))
    assert e.alert.data_coverage == 0.5
