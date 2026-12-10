"""Test đánh giá ghép. Tên, mã số thuế đều BỊA."""

import pytest

from pipeline import evaluate_matching as ev
from pipeline.tests.test_match import BRAND_A, MST_A, MST_B, A, B, _place


def test_counts_auto_candidate_none():
    labeled = [
        (_place("Sao Xanh Gym", "osm-node-1"), MST_A),            # tự ghép đúng nhờ thương hiệu
        (_place("Sao Xanh Fitness", "osm-node-2"), MST_B),        # tự ghép nhưng nhãn nói khác: sai
        (_place("Ngoại ngữ Hoa Sen", "osm-node-3"), MST_B),       # giống tên, không thương hiệu: ứng viên
        (_place("Lotus Yoga", "osm-node-4"), ev.NONE),            # không ghép
    ]
    c = ev.evaluate(labeled, [A, B], BRAND_A)
    assert (c["auto"], c["auto_right"], c["auto_wrong"]) == (2, 1, 1)
    assert (c["candidate"], c["candidate_right"], c["none"]) == (1, 1, 1)
    assert (c["has_entity"], c["has_entity_auto"]) == (3, 1)
    assert "đúng 1 (50%" in ev.report(c)


def test_load_labels_skips_blank_and_rejects_bad(tmp_path):
    head = ",".join(ev.COLUMNS) + "\n"
    p = tmp_path / "l.csv"
    p.write_text(head + "osm-node-1,A,gym,,,21,105,,,\nosm-node-2,B,gym,,,21,105,khong_xac_dinh,,\n", encoding="utf-8")
    assert [lab for _, lab in ev.load_labels(p)] == ["khong_xac_dinh"]
    p.write_text(head + "osm-node-1,A,gym,,,21,105,abc,,\n", encoding="utf-8")
    with pytest.raises(ValueError):
        ev.load_labels(p)
