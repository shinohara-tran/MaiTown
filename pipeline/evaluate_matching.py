"""Đánh giá ghép cơ sở với pháp nhân trên 50 cơ sở gán nhãn tay (GIAI-DOAN-1.md mục 8.4).

python -m pipeline.evaluate_matching            in bảng kết quả (chạy trong CI)
python -m pipeline.evaluate_matching --sample   chọn 50 cơ sở từ bản xuất mới nhất vào file nhãn (chỉ khi file chưa có)

Cột label: mã số thuế đúng, "khong_xac_dinh" nếu đã tìm mà không ra pháp nhân, để trống nếu chưa gán.
Ghép tay (place_matches.csv) không được dùng ở đây: chỉ đo phần máy tự làm.
"""

from __future__ import annotations

import csv
import random
import sys
from pathlib import Path

from pipeline import manual, match
from pipeline.models import Place

LABELS = Path("pipeline/manual/match_labels.csv")
COLUMNS = ["place_id", "display_name", "category", "district", "address", "lat", "lon", "label", "note", "checked_at"]
NONE = "khong_xac_dinh"


def load_labels(path: Path = LABELS) -> list[tuple[Place, str]]:
    """(cơ sở, nhãn) cho các dòng đã gán nhãn."""
    out = []
    with path.open(encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        if reader.fieldnames != COLUMNS:
            raise ValueError(f"{path}: cột phải là {COLUMNS}")
        for i, r in enumerate(reader, start=2):
            label = r["label"].strip()
            if not label:
                continue
            if label != NONE and not manual.TAX_ID_RE.match(label):
                raise ValueError(f"{path}:{i}: nhãn phải là mã số thuế hoặc {NONE}")
            place = Place(id=r["place_id"], display_name=r["display_name"], category=r["category"],
                          district=r["district"] or None, address=r["address"] or None, lat=float(r["lat"]), lon=float(r["lon"]))
            out.append((place, label))
    return out


def evaluate(labeled: list[tuple[Place, str]], entities, brands) -> dict[str, int]:
    places = match.match_all([p for p, _ in labeled], entities, brands, {})
    c = {"labeled": len(labeled), "auto": 0, "auto_right": 0, "auto_wrong": 0, "candidate": 0,
         "candidate_right": 0, "none": 0, "has_entity": 0, "has_entity_auto": 0}
    for p, (_, label) in zip(places, labeled):
        method = p.match.method if p.match else None
        truth = None if label == NONE else f"mst-{label}"
        c["has_entity"] += truth is not None
        if method == "auto":
            c["auto"] += 1
            ok = p.entity_id == truth
            c["auto_right" if ok else "auto_wrong"] += 1
            c["has_entity_auto"] += ok
        elif method == "candidate":
            c["candidate"] += 1
            c["candidate_right"] += p.match.entity_id == truth
        else:
            c["none"] += 1
    return c


def report(c: dict[str, int]) -> str:
    pct = lambda a, b: f"{a / b:.0%}" if b else "chưa có"  # noqa: E731
    return "\n".join([
        f"Cơ sở đã gán nhãn: {c['labeled']}/50",
        f"Ghép tự động: {c['auto']} — đúng {c['auto_right']} ({pct(c['auto_right'], c['auto'])}, mục tiêu ≥ 95%), sai {c['auto_wrong']} (mục tiêu ≈ 0)",
        f"Hỏi người dùng (ứng viên): {c['candidate']} ({pct(c['candidate'], c['labeled'])}), ứng viên đúng {c['candidate_right']}",
        f"Không ghép: {c['none']}",
        f"Cơ sở có pháp nhân thật được ghép tự động đúng: {c['has_entity_auto']}/{c['has_entity']} ({pct(c['has_entity_auto'], c['has_entity'])})",
    ])


def sample(n: int = 50, seed: int = 2026) -> None:
    """Chọn n cơ sở rải đều theo loại từ bản xuất mới nhất; không ghi đè file nhãn đã có."""
    from pipeline import export
    if LABELS.exists():
        raise SystemExit(f"{LABELS} đã có, không ghi đè nhãn.")
    places = sorted(export.load_latest_places(Path("data/published")), key=lambda p: p.id)
    rng = random.Random(seed)
    by_cat: dict[str, list[Place]] = {}
    for p in places:
        by_cat.setdefault(p.category, []).append(p)
    picked: list[Place] = []
    while len(picked) < n and any(by_cat.values()):
        for ps in by_cat.values():
            if ps and len(picked) < n:
                picked.append(ps.pop(rng.randrange(len(ps))))
    with LABELS.open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(COLUMNS)
        for p in sorted(picked, key=lambda p: (p.category, p.display_name)):
            w.writerow([p.id, p.display_name, p.category, p.district or "", p.address or "", p.lat, p.lon, "", "", ""])
    print(f"Đã chọn {len(picked)} cơ sở vào {LABELS}")


def main() -> None:
    if "--sample" in sys.argv:
        sample()
        return
    c = evaluate(load_labels(), manual.load_entities(), manual.load_brands())
    print(report(c))
    if c["auto_wrong"]:
        raise SystemExit("Có cơ sở bị ghép tự động sai.")


if __name__ == "__main__":
    main()
