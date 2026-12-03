"""Ghi data/published/<phiên bản>/ và latest.json (GIAI-DOAN-1.md mục 6.6, docs/decisions/02)."""

from __future__ import annotations

import hashlib
import json
from datetime import date, datetime, timezone
from pathlib import Path

from pydantic import BaseModel

from pipeline.models import Entity, Place

PUBLISHED_DIR = Path(__file__).parents[1] / "data" / "published"


def _dump(items: list[BaseModel]) -> bytes:
    data = [i.model_dump(mode="json", exclude_none=True) for i in items]
    return json.dumps(data, ensure_ascii=False, indent=1, sort_keys=True).encode("utf-8")


def export(entities: list[Entity], places: list[Place], out_root: Path = PUBLISHED_DIR,
           today: date | None = None) -> Path:
    version = f"v{(today or date.today()).isoformat()}"
    out = out_root / version
    out.mkdir(parents=True, exist_ok=True)

    files = {"entities.json": _dump(entities), "places-hanoi.json": _dump(places)}
    for name, blob in files.items():
        (out / name).write_bytes(blob)

    manifest = {
        "version": version,
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "counts": {"entities": len(entities), "places": len(places)},
        "files": {name: hashlib.sha256(blob).hexdigest() for name, blob in files.items()},
        "attribution": ["© OpenStreetMap contributors (ODbL)"] if any(p.osm_attribution for p in places) else [],
    }
    (out / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")
    # latest.json ghi sau cùng: web chỉ thấy phiên bản mới khi mọi file đã có.
    (out_root / "latest.json").write_text(
        json.dumps({"version": version, "manifest": f"{version}/manifest.json"}), encoding="utf-8"
    )
    return out


def load_latest_places(out_root: Path = PUBLISHED_DIR) -> list[Place] | None:
    latest = out_root / "latest.json"
    if not latest.exists():
        return None
    version = json.loads(latest.read_text(encoding="utf-8"))["version"]
    data = json.loads((out_root / version / "places-hanoi.json").read_text(encoding="utf-8"))
    return [Place(**p) for p in data]
