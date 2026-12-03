"""Chạy toàn bộ pipeline: python -m pipeline.run

shortcut: chưa có tín hiệu, cảnh báo, độ phủ, changes-*.json (tuần 3 của GIAI-DOAN-1.md mục 14).
"""

from __future__ import annotations

import sys
from collections import Counter

from pipeline import export, manual, match
from pipeline.sources import osm


def main(out_root=export.PUBLISHED_DIR) -> int:
    try:
        entities = manual.load_entities()
        manual_places = manual.load_places()
        brands = manual.load_brands()
        place_matches = manual.load_place_matches()
    except manual.ManualDataError as e:
        print(e, file=sys.stderr)
        print("DỪNG: dữ liệu nhập tay lỗi, không xuất phiên bản mới.", file=sys.stderr)
        return 1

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

    out = export.export(entities, places, out_root)
    methods = Counter(p.match.method if p.match else "chưa ghép" for p in places)
    print(f"Đã xuất {out}: {len(entities)} pháp nhân, {len(places)} cơ sở ({places_note}). Ghép: {dict(methods)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
