"""Test so sánh phiên bản. Dữ liệu BỊA."""

import json
from datetime import date

from pipeline import changes, export
from pipeline.models import Alert, Entity, Place, Signal, Sourced

SRC = Sourced(value="Công ty giả", source_url="https://example.org", source_name="Nguồn giả", checked_at=date(2026, 12, 1))


def _entity(level):
    return Entity(id="mst-0100000001", tax_id="0100000001", legal_name=SRC, entity_type="company",
                  alert=Alert(level=level, data_coverage=0.4))


def _place(level, entity_id="mst-0100000001"):
    return Place(id="osm-node-1", display_name="Gym Giả", category="gym", lat=21.0, lon=105.8,
                 entity_id=entity_id, alert=Alert(level=level, data_coverage=0.4))


def _signal(sid="si-1", detected=date(2026, 12, 10)):
    return Signal(id=sid, entity_id="mst-0100000001", type="social_insurance_debt_listed", severity="red",
                  detected_at=detected, source_url="https://example.org/a.pdf#page=4", source_name="BHXH giả",
                  summary_vi="Có tên trong danh sách nợ BHXH.")


def test_first_run_writes_no_changes():
    assert changes.diff([_entity("red")], [_place("red")], [_signal()], None, None, None) == []


def test_level_change_and_new_signal_reach_entity_and_its_places():
    out = changes.diff([_entity("red")], [_place("red")], [_signal()],
                       [_entity("green")], [_place("green")], [])
    kinds = sorted((c["id"], c["kind"]) for c in out)
    assert kinds == [("mst-0100000001", "level_changed"), ("mst-0100000001", "new_signal"),
                     ("osm-node-1", "level_changed"), ("osm-node-1", "new_signal")]
    assert all(c["to"] == "red" for c in out if c["kind"] == "level_changed")


def test_nothing_new_means_no_changes():
    assert changes.diff([_entity("red")], [_place("red")], [_signal()],
                        [_entity("red")], [_place("red")], [_signal()]) == []


def test_keep_detected_at_from_previous():
    [s] = changes.keep_detected_at([_signal(detected=date(2026, 12, 10))], [_signal(detected=date(2026, 11, 6))])
    assert s.detected_at == date(2026, 11, 6)


def test_export_writes_changes_file(tmp_path):
    export.export([], [], tmp_path, today=date(2026, 12, 10), changes=[{"id": "x", "kind": "new_signal"}])
    data = json.loads((tmp_path / "changes-2026-12-10.json").read_text(encoding="utf-8"))
    assert data == {"version": "v2026-12-10", "changes": [{"id": "x", "kind": "new_signal"}]}
