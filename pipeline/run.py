"""Chạy toàn bộ pipeline: python -m pipeline.run

shortcut: tín hiệu mới có nợ BHXH (S4) và trạng thái MST (S2); chưa có S3, tin tức (tuần 3 của GIAI-DOAN-1.md mục 14).
"""

from __future__ import annotations

import json
import sys
from collections import Counter
from datetime import date
from pathlib import Path

from pipeline import alerts, changes, export, manual, match, signals
from pipeline.sources import osm, si_debt, tax_status_list

RAW_DIR = Path(__file__).parents[1] / "data" / "raw"


def main(out_root=export.PUBLISHED_DIR, raw_dir=RAW_DIR) -> int:
    try:
        entities = manual.load_entities()
        manual_places = manual.load_places()
        brands = manual.load_brands()
        place_matches = manual.load_place_matches()
        s2_files = manual.load_s2_files(raw_dir=raw_dir)
    except manual.ManualDataError as e:
        print(e, file=sys.stderr)
        print("DỪNG: dữ liệu nhập tay lỗi, không xuất phiên bản mới.", file=sys.stderr)
        return 1

    try:  # file S2 do Hoàng khai báo: đọc lỗi là lỗi nhập, dừng
        s2 = [(f, tax_status_list.parse(f["path"])) for f in s2_files]
    except tax_status_list.TaxStatusParseError as e:
        print(f"DỪNG: file S2 đọc lỗi: {e}", file=sys.stderr)
        return 1
    for f, (code, _) in s2:
        if code != f["status_code"]:
            print(f"DỪNG: {f['path'].name} là danh sách {code}, s2_files.csv khai {f['status_code']}", file=sys.stderr)
            return 1
    entities = signals.apply_tax_status(entities, [(f, rows) for f, (_, rows) in s2])

    try:
        places = osm.to_places(osm.fetch())
        places_note = "OSM mới"
    except RuntimeError as e:
        places = export.load_latest_places(out_root)
        if places is None:
            print(f"DỪNG: {e}; chưa có phiên bản cũ để dùng lại.", file=sys.stderr)
            return 1
        places_note = f"dùng lại phiên bản trước ({e})"

    # Bản cũ đã có kết quả ghép; bỏ đi để ghép lại theo dữ liệu nhập tay mới nhất.
    places = [p for p in places if not p.id.startswith("manual-")] + manual_places
    try:
        places = match.match_all(places, entities, brands, place_matches)
    except ValueError as e:
        print(f"DỪNG: {e}", file=sys.stderr)
        return 1

    sigs, si_checked_on, sig_note = _si_debt_signals(entities, raw_dir, out_root)
    if sigs is None:
        print(f"DỪNG: {sig_note}; chưa có phiên bản cũ để dùng lại.", file=sys.stderr)
        return 1

    prev_signals = export.load_latest_signals(out_root)
    sigs = changes.keep_detected_at(sigs, prev_signals)
    entities, places = alerts.apply(entities, places, sigs, date.today(), si_checked_on)
    diff = changes.diff(entities, places, sigs, export.load_latest_entities(out_root),
                        export.load_latest_places(out_root), prev_signals)
    out = export.export(entities, places, out_root, signals=sigs, changes=diff)
    methods = Counter(p.match.method if p.match else "chưa ghép" for p in places)
    print(f"Đã xuất {out}: {len(entities)} pháp nhân, {len(places)} cơ sở ({places_note}). Ghép: {dict(methods)}")
    print(f"Tín hiệu nợ BHXH: {len(sigs)} ({sig_note}). Thay đổi so với bản trước: {len(diff)}")
    print("Mức cảnh báo cơ sở:", dict(Counter(p.alert.level for p in places)),
          "· pháp nhân:", dict(Counter(e.alert.level for e in entities)))
    return 0


def _si_debt_signals(entities, raw_dir, out_root):
    """Tải và đọc danh sách nợ BHXH mới nhất (đọc cả file mất khoảng 30 phút). Lỗi thì dùng lại tín hiệu cũ."""
    try:
        pdf = si_debt.fetch(raw_dir)
        debt = si_debt.parse(pdf)
        si_debt.check_complete(debt.rows)
        url = json.loads(pdf.with_suffix(".json").read_text(encoding="utf-8"))["source_url"]
        sigs = signals.si_debt_signals(debt, entities, url, date.today())
        return sigs, debt.data_as_of, f"S4 mới, {len(debt.rows)} dòng"
    except Exception as e:  # mạng, trang đổi cấu trúc, file thiếu dòng
        old = export.load_latest_signals(out_root)
        # shortcut: dùng lại thì không biết ngày số liệu cũ, độ phủ không tính "đã kiểm tra nợ BHXH"; ghi ngày vào manifest khi cần.
        return old, None, f"dùng lại phiên bản trước ({type(e).__name__}: {e})"


if __name__ == "__main__":
    sys.exit(main())
