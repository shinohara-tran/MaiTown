from datetime import date
from pathlib import Path

import pymupdf
import pytest

from pipeline.sources import si_debt
from pipeline.sources.si_debt import SiDebtParseError, SiDebtRow

FIXTURE = Path(__file__).parents[2] / "data/fixtures/si_debt/bhxh-hanoi-2026-10-trang-1-va-4.pdf"


@pytest.fixture(scope="module")
def parsed():
    return si_debt.parse(FIXTURE)


def test_dates(parsed):
    assert parsed.data_as_of == date(2026, 10, 31)
    assert parsed.extracted_on == date(2026, 11, 5)


def test_row_count_and_order(parsed):
    assert [r.stt for r in parsed.rows] == list(range(1, 9)) + list(range(31, 42))


def test_first_row(parsed):
    assert parsed.rows[0] == SiDebtRow(
        stt=1,
        unit_name="Công ty Cổ phần LILAMA3",
        si_unit_code="TC5522C",
        address="Số 86 đường Tân Xuân, Phường Đông Ngạc, TP Hà Nội",
        workers=36,
        amount_vnd=50_160_238_075,
        note="",
        page=1,
    )


def test_multiline_name_joined(parsed):
    row = next(r for r in parsed.rows if r.stt == 3)
    assert row.unit_name == "Chi nhánh Công ty CP ô tô Xuân Kiên VINAXUKI - NM SX ô tô số 1, Mê Linh, HN"
    assert row.amount_vnd == 27_300_310_424


def test_california_row(parsed):
    row = next(r for r in parsed.rows if r.stt == 37)
    assert row.unit_name == "CÔNG TY TNHH TRUNG TÂM THỂ DỤC THỂ HÌNH & YOGA CALIFORNIA - CHI NHÁNH HÀ NỘI"
    assert row.si_unit_code == "YN0270F"
    assert row.workers == 216
    assert row.amount_vnd == 5_122_282_451
    assert row.page == 2


def test_check_complete_flags_gap(parsed):
    with pytest.raises(SiDebtParseError, match="thiếu"):
        si_debt.check_complete(parsed.rows)  # fixture chỉ có 2 trang nên thiếu 9..30
    si_debt.check_complete(parsed.rows[:8])


def test_bad_amount_rejected():
    with pytest.raises(SiDebtParseError):
        si_debt._parse_amount("0", 1)
    with pytest.raises(SiDebtParseError):
        si_debt._parse_amount("abc", 1)


def test_missing_as_of_rejected(tmp_path):
    doc = pymupdf.open()
    doc.new_page().insert_text((50, 50), "Danh sach khong co ngay")
    path = tmp_path / "x.pdf"
    doc.save(path)
    with pytest.raises(SiDebtParseError, match="đến hết"):
        si_debt.parse(path)


def test_find_attachment_url():
    html = '<a href="/content/tintuc/Lists/News/Attachments/37226/DS DON VI CHAM DONG THANG 10.pdf">Tải</a>'
    assert si_debt.find_attachment_url(html) == (
        "https://hanoi.baohiemxahoi.gov.vn/content/tintuc/Lists/News/Attachments/37226/"
        "DS%20DON%20VI%20CHAM%20DONG%20THANG%2010.pdf"
    )
    with pytest.raises(SiDebtParseError):
        si_debt.find_attachment_url("<html>không có file</html>")
