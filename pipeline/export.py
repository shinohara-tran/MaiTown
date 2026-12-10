"""Ghi data/published/<phiên bản>/ và latest.json (GIAI-DOAN-1.md mục 6.6, docs/decisions/02)."""

from __future__ import annotations

import hashlib
import json
from datetime import date, datetime, timezone
from pathlib import Path

from pydantic import BaseModel

from pipeline.models import Entity, Place, Signal

PUBLISHED_DIR = Path(__file__).parents[1] / "data" / "published"


def _dump(items: list[BaseModel]) -> bytes:
    data = [i.model_dump(mode="json", exclude_none=True) for i in items]
    return json.dumps(data, ensure_ascii=False, indent=1, sort_keys=True).encode("utf-8")


def export(entities: list[Entity], places: list[Place], out_root: Path = PUBLISHED_DIR,
           today: date | None = None, signals: list[Signal] | None = None,
           changes: list[dict] | None = None) -> Path:
    version = f"v{(today or date.today()).isoformat()}"
    out = out_root / version
    out.mkdir(parents=True, exist_ok=True)

    signals = signals or []
    files = {"entities.json": _dump(entities), "places-hanoi.json": _dump(places), "signals.json": _dump(signals)}
    for name, blob in files.items():
        (out / name).write_bytes(blob)

    manifest = {
        "version": version,
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "counts": {"entities": len(entities), "places": len(places), "signals": len(signals)},
        "files": {name: hashlib.sha256(blob).hexdigest() for name, blob in files.items()},
        "attribution": ["© OpenStreetMap contributors (ODbL)"] if any(p.osm_attribution for p in places) else [],
    }
    (out / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")
    # shortcut: chạy lại trong cùng ngày thì ghi đè changes của lần trước trong ngày; gộp khi chạy nhiều lần/ngày.
    (out_root / f"changes-{version[1:]}.json").write_text(
        json.dumps({"version": version, "changes": changes or []}, ensure_ascii=False, indent=1), encoding="utf-8"
    )
    # latest.json ghi sau cùng: web chỉ thấy phiên bản mới khi mọi file đã có.
    (out_root / "latest.json").write_text(
        json.dumps({"version": version, "manifest": f"{version}/manifest.json"}), encoding="utf-8"
    )
    return out


def _load_latest(out_root: Path, name: str, cls):
    latest = out_root / "latest.json"
    if not latest.exists():
        return None
    path = out_root / json.loads(latest.read_text(encoding="utf-8"))["version"] / name
    if not path.exists():  # phiên bản cũ chưa có file này
        return None
    return [cls(**x) for x in json.loads(path.read_text(encoding="utf-8"))]


def load_latest_places(out_root: Path = PUBLISHED_DIR) -> list[Place] | None:
    return _load_latest(out_root, "places-hanoi.json", Place)


def load_latest_entities(out_root: Path = PUBLISHED_DIR) -> list[Entity] | None:
    return _load_latest(out_root, "entities.json", Entity)


def load_latest_signals(out_root: Path = PUBLISHED_DIR) -> list[Signal] | None:
    return _load_latest(out_root, "signals.json", Signal)
