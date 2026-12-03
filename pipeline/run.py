"""Chạy toàn bộ pipeline: python -m pipeline.run

shortcut: chưa có bước ghép pháp nhân, tín hiệu, cảnh báo, changes-*.json (tuần 3 của GIAI-DOAN-1.md mục 14).
"""

from __future__ import annotations

import sys

from pipeline import export, manual
from pipeline.sources import osm


def main(out_root=export.PUBLISHED_DIR) -> int:
    try:
        entities = manual.load_entities()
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

    out = export.export(entities, places, out_root)
    print(f"Đã xuất {out}: {len(entities)} pháp nhân, {len(places)} cơ sở ({places_note}).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
