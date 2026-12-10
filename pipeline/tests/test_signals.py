"""Test tín hiệu nợ BHXH. Tên đơn vị, mã số thuế, số tiền đều BỊA."""

from datetime import date

from pipeline import signals
from pipeline.models import Entity, Sourced
from pipeline.sources.si_debt import SiDebtList, SiDebtRow

URL = "https://example.org/ds-no-bhxh.pdf"


def _entity(tax_id, name):
    src = Sourced(value=name, source_url="https://example.org", source_name="Nguồn giả", checked_at=date(2026, 12, 3))
    return Entity(id=f"mst-{tax_id}", tax_id=tax_id, legal_name=src, entity_type="company")


def _row(stt, name, amount=1_234_567_890, page=4):
    return SiDebtRow(stt=stt, unit_name=name, si_unit_code=f"TA{stt:04d}", address="Hà Nội", workers=10,
                     amount_vnd=amount, note="", page=page)


def _debt(*rows):
    return SiDebtList(data_as_of=date(2026, 10, 31), extracted_on=date(2026, 11, 5), rows=list(rows))


SAO_XANH = _entity("0100000001", "Công ty Cổ phần Thể hình Sao Xanh")


def test_exact_name_with_abbreviation_matches():
    sigs = signals.si_debt_signals(_debt(_row(7, "CTCP THỂ HÌNH SAO XANH")), [SAO_XANH], URL, date(2026, 12, 10))
    [s] = sigs
    assert s.entity_id == "mst-0100000001" and s.severity == "red" and s.amount == 1_234_567_890
    assert s.source_url == f"{URL}#page=4"
    assert s.published_at == date(2026, 11, 5) and s.expires_at == date(2027, 11, 5)
    assert "1.234.567.890 đồng" in s.summary_vi and "31/10/2026" in s.summary_vi


def test_similar_names_do_not_match():
    debt = _debt(_row(1, "Công ty TNHH Thể hình Sao Xanh"),           # khác loại hình
                 _row(2, "CTCP Thể hình Sao Xanh - Chi nhánh Hà Nội"),  # chi nhánh là đơn vị khác
                 _row(3, "Công ty Cổ phần Thể hình Sao Xanh Việt"))
    assert signals.si_debt_signals(debt, [SAO_XANH], URL, date(2026, 12, 10)) == []


def test_two_entities_same_name_not_guessed():
    twin = _entity("0100000002", "CÔNG TY CỔ PHẦN THỂ HÌNH SAO XANH")
    debt = _debt(_row(1, "Công ty Cổ phần Thể hình Sao Xanh"))
    assert signals.si_debt_signals(debt, [SAO_XANH, twin], URL, date(2026, 12, 10)) == []
