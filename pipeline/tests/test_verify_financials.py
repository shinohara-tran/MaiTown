import pymupdf

from pipeline.verify_financials import FOUND, MISSING, NO_TEXT, OTHER_PAGE, UNITS, check_value, load_checked, numbers


def test_numbers_reads_separators_and_parentheses():
    assert numbers("Tổng tài sản 53.312.370.717.301 và (1,234,567)") == {53312370717301, -1234567}


def _doc(pages: list[str]) -> pymupdf.Document:
    doc = pymupdf.open()
    for text in pages:
        doc.new_page().insert_text((40, 60), text + " " + "x" * 300)
    return doc


def test_check_value_statuses():
    doc = _doc(["Trang bìa", "Tổng tài sản 1.234.567.890", "Doanh thu 9.876.543"])
    assert check_value(doc, 2, 1234567890) == FOUND
    assert check_value(doc, 3, 1234567890) == OTHER_PAGE
    assert check_value(doc, 3, 9876543000000) == UNITS
    assert check_value(doc, 2, 5555555) == MISSING


def test_scan_without_text():
    doc = pymupdf.open()
    doc.new_page()
    assert check_value(doc, 1, 1) == NO_TEXT


def test_scan_page_inside_text_pdf():
    # PDF có chữ ở thư công bố nhưng trang bảng là ảnh: chỉ có dòng chữ ký số, không có số nào
    doc = _doc(["Công bố thông tin 1.000.000", "Văn bản này được xác thực"])
    assert check_value(doc, 2, 1234567890) == NO_TEXT
    assert check_value(doc, 2, 1000000) == OTHER_PAGE


def test_load_checked(tmp_path):
    p = tmp_path / "c.csv"
    p.write_text("tax_id,period,metric,value_vnd,result,checked_at,note\n0100000000,2025,cash,5,Khớp,2026-12-10,x\n", encoding="utf-8")
    assert load_checked(p)[("0100000000", "2025", "cash")]["value_vnd"] == "5"
