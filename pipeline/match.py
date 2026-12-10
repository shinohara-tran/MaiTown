"""Ghép cơ sở (biển hiệu) với pháp nhân (GIAI-DOAN-1.md mục 8).

Thứ tự: ghép tay (place_matches.csv) luôn thắng → thương hiệu đã biết (brands.csv) → giống tên.
Ghép sai là gán cảnh báo nhầm cho một doanh nghiệp, nên chỉ ghép tự động khi có thương hiệu đã biết.
"""

from __future__ import annotations

import re
import unicodedata
from difflib import SequenceMatcher

from pipeline.models import Entity, Match, Place, Sourced

AUTO_THRESHOLD = 0.9  # ≥ 0,9 và có thương hiệu đã biết: ghép tự động
ASK_THRESHOLD = 0.6  # 0,6–0,9: hỏi người dùng; < 0,6: không ghép

# Từ chung không phân biệt được ai với ai (đã bỏ dấu).
GENERIC_WORDS = {
    "gym", "fitness", "yoga", "center", "centre", "club", "clb", "studio", "trung", "tam", "cong", "ty", "tnhh",
    "co", "phan", "cp", "ctcp", "mtv", "mot", "thanh", "vien", "chi", "nhanh", "so", "the", "duc", "hinh",
    "phong", "tap", "spa", "beauty", "salon", "clinic", "tham", "my", "ngu", "ngoai", "english",
    "academy", "dao", "tao", "viet", "nam", "vn", "ha", "noi", "hn", "va", "and", "&", "dich", "vu",
    "thuong", "dau", "tu", "phat", "trien", "tap", "doan", "group", "jsc", "ltd", "co.,ltd",
}


def fold(text: str) -> str:
    """Bỏ dấu, viết thường, chỉ giữ chữ và số (bản có dấu vẫn giữ để hiển thị)."""
    text = unicodedata.normalize("NFD", text.lower().replace("đ", "d"))
    text = "".join(c for c in text if unicodedata.category(c) != "Mn")
    return " ".join(re.findall(r"[a-z0-9]+", text))


def core_name(text: str) -> str:
    return " ".join(w for w in fold(text).split() if w not in GENERIC_WORDS)


def _contains_words(haystack: str, needle: str) -> bool:
    return bool(needle) and f" {needle} " in f" {haystack} "


def score(place: Place, entity: Entity, brands: list[tuple[str, str, Sourced]]) -> tuple[float, list[str], bool]:
    """Trả (điểm 0–1, bằng chứng, có khớp thương hiệu đã biết)."""
    evidence, has_brand, best = [], False, 0.0
    place_core = core_name(place.display_name)

    for brand, tax_id, src in brands:
        if tax_id == entity.tax_id and _contains_words(fold(place.display_name), fold(brand)):
            has_brand, best = True, 0.9
            evidence.append(f"Tên biển hiệu chứa thương hiệu \"{brand}\" của pháp nhân này (nguồn: {src.source_url})")
            break

    entity_core = core_name(entity.legal_name.value)
    # So ký tự trên tên ngắn sai nặng ("hoan" ~ "hoa" = 86%): chỉ tính khi chung ít nhất một từ nguyên vẹn ≥ 3 chữ.
    shared = {w for w in place_core.split() if len(w) >= 3} & set(entity_core.split())
    if shared:
        sim = SequenceMatcher(None, place_core, entity_core).ratio()
        if sim * 0.85 > best:
            best = sim * 0.85
        if sim >= 0.6:
            evidence.append(f"Tên giống tên đăng ký {sim:.0%} (\"{place_core}\" ~ \"{entity_core}\")")

    addr = entity.registered_address.value if entity.registered_address else ""
    if best > 0 and place.district and _contains_words(fold(addr), fold(place.district)):
        best = min(1.0, best + 0.05)
        evidence.append(f"Trụ sở cùng quận/huyện {place.district}")

    return best, evidence, has_brand


def match_place(place: Place, entities: list[Entity], brands, manual: dict[str, str | None]) -> Place:
    if place.id in manual:
        tax_id = manual[place.id]
        if tax_id is None:
            return place.model_copy(update={"entity_id": None,
                                            "match": Match(method="none", confidence=0, evidence=["Ghép tay: chưa xác định được pháp nhân"])})
        eid = f"mst-{tax_id}"
        return place.model_copy(update={"entity_id": eid,
                                        "match": Match(method="manual", entity_id=eid, confidence=1, evidence=["Ghép tay, có kiểm tra"])})

    scored = sorted(((*score(place, e, brands), e) for e in entities), key=lambda x: x[0], reverse=True)
    if not scored or scored[0][0] < ASK_THRESHOLD:
        return place.model_copy(update={"entity_id": None, "match": None})

    best, evidence, has_brand, entity = scored[0]
    # Hai pháp nhân điểm gần bằng nhau thì không được tự chọn.
    tie = len(scored) > 1 and scored[1][0] >= best - 0.05
    if best >= AUTO_THRESHOLD and has_brand and not tie:
        return place.model_copy(update={"entity_id": entity.id, "match": Match(
            method="auto", entity_id=entity.id, confidence=round(best, 2), evidence=evidence)})
    if tie:
        evidence = evidence + [f"Có pháp nhân khác điểm gần bằng: {scored[1][3].legal_name.value}"]
    return place.model_copy(update={"entity_id": None, "match": Match(
        method="candidate", entity_id=entity.id, confidence=round(best, 2), evidence=evidence)})


def match_all(places: list[Place], entities: list[Entity], brands, manual: dict[str, str | None]) -> list[Place]:
    known = {e.tax_id for e in entities}
    missing = [f"{pid} → {t}" for pid, t in manual.items() if t and t not in known]
    if missing:
        raise ValueError(f"place_matches.csv trỏ tới pháp nhân không có trong entity_facts.csv: {missing}")
    return [match_place(p, entities, brands, manual) for p in places]
