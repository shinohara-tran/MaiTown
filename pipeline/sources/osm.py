"""S6: cơ sở gym, ngoại ngữ, spa ở Hà Nội từ OpenStreetMap (Overpass API).

Khảo sát: docs/nguon-du-lieu.md mục S6. Dữ liệu © OpenStreetMap contributors, giấy phép ODbL.
"""

from __future__ import annotations

import re
import time

import requests

from pipeline.models import Place

OVERPASS_URL = "https://overpass-api.de/api/interpreter"
USER_AGENT = "pho-mai-pipeline/0.1 (+https://github.com/shinohara-tran/MaiTown)"

QUERY = """
[out:json][timeout:120];
area["ISO3166-2"="VN-HN"]["admin_level"="4"]->.hn;
(
  nwr["leisure"="fitness_centre"](area.hn);
  nwr["leisure"="sports_centre"]["sport"~"fitness|yoga|gym"](area.hn);
  nwr["amenity"="language_school"](area.hn);
  nwr["shop"="beauty"](area.hn);
  nwr["leisure"="spa"](area.hn);
  nwr["amenity"="spa"](area.hn);
);
out tags center;
"""

# shop=beauty lẫn cửa hàng mỹ phẩm, tiệm nail, spa thú cưng: không phải nơi bán gói trả trước.
_PREPAID_BEAUTY_TAGS = {"spa", "skin_care", "aesthetic", "filler", "botox", "massage", "laser_hair_removal"}
_PREPAID_BEAUTY_NAME = re.compile(r"spa|thẩm m[ỹĩ]|clinic|beauty|viện", re.IGNORECASE)
_NOT_PREPAID_NAME = re.compile(r"mỹ phẩm|pet|nail", re.IGNORECASE)


def category(tags: dict) -> str | None:
    if tags.get("leisure") in ("fitness_centre", "sports_centre"):
        return "gym"
    if tags.get("amenity") == "language_school":
        return "language_center"
    if tags.get("leisure") == "spa" or tags.get("amenity") == "spa":
        return "beauty_spa"
    if tags.get("shop") == "beauty":
        beauty = set(tags.get("beauty", "").split(";"))
        name = tags.get("name", "")
        if beauty & _PREPAID_BEAUTY_TAGS:
            return "beauty_spa"
        if _PREPAID_BEAUTY_NAME.search(name) and not _NOT_PREPAID_NAME.search(name):
            return "beauty_spa"
    return None


def _address(tags: dict) -> str | None:
    if "addr:full" in tags:
        return tags["addr:full"]
    parts = [tags.get("addr:housenumber"), tags.get("addr:street")]
    return " ".join(p for p in parts if p) or None


def to_places(overpass_json: dict) -> list[Place]:
    places = []
    for el in overpass_json["elements"]:
        tags = el.get("tags", {})
        name = tags.get("name", "").strip()
        cat = category(tags)
        if not name or cat is None:  # không tên thì người dùng không tìm được, không ghép được
            continue
        lat = el.get("lat", el.get("center", {}).get("lat"))
        lon = el.get("lon", el.get("center", {}).get("lon"))
        if lat is None or lon is None:
            continue
        places.append(
            Place(
                id=f"osm-{el['type']}-{el['id']}",
                display_name=name,
                category=cat,
                address=_address(tags),
                ward=tags.get("addr:subdistrict") or tags.get("addr:ward"),
                district=tags.get("addr:district"),
                lat=lat,
                lon=lon,
                osm_attribution=True,
            )
        )
    return sorted(places, key=lambda p: p.id)


def fetch(retries: int = 4, wait_s: float = 60, session: requests.Session | None = None) -> dict:
    """Overpass hay quá tải (502/429): thử lại, giãn dần. Hết lượt thì ném lỗi để run.py giữ dữ liệu cũ."""
    http = session or requests.Session()
    last = None
    for attempt in range(retries):
        try:
            resp = http.post(OVERPASS_URL, data={"data": QUERY}, headers={"User-Agent": USER_AGENT}, timeout=180)
            if resp.status_code == 200 and resp.headers.get("content-type", "").startswith("application/json"):
                return resp.json()
            last = f"HTTP {resp.status_code}"
        except requests.RequestException as e:
            last = str(e)
        if attempt < retries - 1:
            time.sleep(wait_s * (attempt + 1))
    raise RuntimeError(f"Overpass không trả dữ liệu sau {retries} lần: {last}")
