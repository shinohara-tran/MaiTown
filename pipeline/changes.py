"""So phiên bản mới với phiên bản trước, cho changes-<ngày>.json (GIAI-DOAN-1.md mục 9 bước 6).

Máy chủ nhỏ đọc file này để gửi thông báo đẩy cho người đang theo dõi một nơi (id cơ sở hoặc id pháp nhân).
Chỉ ghi tín hiệu **mới** và mức cảnh báo **đổi**. Lần chạy đầu (chưa có phiên bản trước) không ghi gì,
để không gửi hàng loạt thông báo "mới" cho mọi nơi.
"""

from __future__ import annotations

from pipeline.models import Entity, Place, Signal

LEVEL_VI = {"red": "🔴 Đừng trả trước lúc này", "yellow": "🟡 Cẩn thận", "green": "🟢 Chưa thấy tín hiệu xấu"}


def keep_detected_at(signals: list[Signal], previous: list[Signal] | None) -> list[Signal]:
    """detected_at là ngày pipeline thấy tín hiệu lần đầu: giữ ngày của phiên bản trước nếu đã có."""
    seen = {s.id: s.detected_at for s in previous or []}
    return [s.model_copy(update={"detected_at": seen[s.id]}) if s.id in seen else s for s in signals]


def diff(entities: list[Entity], places: list[Place], signals: list[Signal],
         prev_entities: list[Entity] | None, prev_places: list[Place] | None,
         prev_signals: list[Signal] | None) -> list[dict]:
    if prev_entities is None and prev_places is None:
        return []
    out: list[dict] = []

    old_level = {x.id: x.alert.level for x in (prev_entities or []) + (prev_places or []) if x.alert}
    for x in entities + places:
        before, after = old_level.get(x.id), x.alert.level if x.alert else None
        # Nơi mới xuất hiện (before None) không tính là "đổi mức".
        if before and after and before != after:
            out.append({"id": x.id, "kind": "level_changed", "from": before, "to": after,
                        "summary_vi": f"Mức cảnh báo đổi từ {LEVEL_VI[before]} sang {LEVEL_VI[after]}."})

    old_ids = {s.id for s in prev_signals or []}
    places_of: dict[str, list[str]] = {}
    for p in places:
        if p.entity_id:
            places_of.setdefault(p.entity_id, []).append(p.id)
    for s in signals:
        if s.id in old_ids:
            continue
        # Người theo dõi cơ sở cũng cần biết tín hiệu của pháp nhân đứng sau cơ sở đó.
        for target in [s.entity_id] + places_of.get(s.entity_id, []):
            out.append({"id": target, "kind": "new_signal", "signal_id": s.id, "severity": s.severity,
                        "summary_vi": s.summary_vi, "source_url": s.source_url})
    return out
