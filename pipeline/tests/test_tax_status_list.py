"""Test S2. PDF dựng trong lúc test, mọi tên, mã số thuế đều BỊA."""

from datetime import date

import pymupdf
import pytest

from pipeline import signals
from pipeline.models import Entity, Sourced
from pipeline.sources import tax_status_list as s2

HEADER = ["STT", "Mã số thuế", "Tên người nộp thuế", "Địa chỉ người nộp thuế",
          "Họ và tên", "Chức danh", "Số giấy tờ", "Loại giấy tờ"]
PERSON = "Nguyễn Văn Giả"


def _pdf(tmp_path, rows, title="DANH SÁCH NGƯỜI NỘP THUẾ KHÔNG HOẠT ĐỘNG TẠI ĐỊA CHỈ ĐÃ ĐĂNG KÝ"):
    cell = lambda tag, xs: "<tr>" + "".join(f"<{tag}>{x}</{tag}>" for x in xs) + "</tr>"
    html = f"<p>{title}</p><table>{cell('th', HEADER)}{''.join(cell('td', r) for r in rows)}</table>"
    doc = pymupdf.open()
    page = doc.new_page(width=842, height=595)
    page.insert_htmlbox(page.rect + (36, 36, -36, -36), html,
                        css="table{border-collapse:collapse} td,th{border:1px solid black;padding:4px}")
    path = tmp_path / "s2.pdf"
    doc.save(path)
    return path


def _row(stt, tax_id, name="Công ty Cổ phần Thể hình Sao Xanh"):
    return [str(stt), tax_id, name, "Số 1 phố Giả", PERSON, "Giám đốc", "0001", "CCCD"]


def test_parse_drops_personal_columns(tmp_path):
    code, rows = s2.parse(_pdf(tmp_path, [_row(1, "0100000001"), _row(2, "0100000009-001", "Chi nhánh Giả")]))
    assert code == "06" and [r.tax_id for r in rows] == ["0100000001", "0100000009-001"]
    assert PERSON not in repr(rows) and "Giám đốc" not in repr(rows)


def test_parse_status_03_title(tmp_path):
    code, _ = s2.parse(_pdf(tmp_path, [_row(1, "0100000001")],
                            title="DANH SÁCH NGƯỜI NỘP THUẾ NGỪNG HOẠT ĐỘNG NHƯNG CHƯA HOÀN THÀNH THỦ TỤC"))
    assert code == "03"


def test_parse_rejects_gap_and_bad_tax_id(tmp_path):
    with pytest.raises(s2.TaxStatusParseError, match="liền mạch"):
        s2.parse(_pdf(tmp_path, [_row(1, "0100000001"), _row(3, "0100000002")]))
    with pytest.raises(s2.TaxStatusParseError, match="sai định dạng"):
        s2.parse(_pdf(tmp_path, [_row(1, "01000")]))


def _src(value, checked, published=None):
    return Sourced(value=value, source_url="https://example.org/s2.pdf", source_name="Nguồn giả",
                   published_at=published, checked_at=checked)


def _entity(tax_id, status=None):
    return Entity(id=f"mst-{tax_id}", tax_id=tax_id, legal_name=_src("Công ty giả", date(2026, 12, 1)),
                  entity_type="company", tax_status=status)


DECL = {"status_code": "06", "source": _src("Thuế cơ sở 1", date(2026, 12, 10), date(2026, 11, 25))}
ROWS = [s2.TaxStatusRow(stt=5, tax_id="0100000001", name="x", address="y", page=3)]


def test_apply_tax_status():
    listed, other = _entity("0100000001"), _entity("0100000002")
    a, b = signals.apply_tax_status([listed, other], [(DECL, ROWS)])
    assert a.tax_status.value == "not_at_address"
    assert a.tax_status.source_url == "https://example.org/s2.pdf#page=3" and "STT 5" in a.tax_status.source_name
    assert b.tax_status is None  # không có tên KHÔNG có nghĩa là đang hoạt động


def test_manual_checked_after_list_wins():
    newer = _entity("0100000001", _src("active", date(2026, 12, 5)))
    [e] = signals.apply_tax_status([newer], [(DECL, ROWS)])
    assert e.tax_status.value == "active"
