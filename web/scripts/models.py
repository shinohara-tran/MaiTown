"""Tạo model cho phố từ các gói Kenney (CC0) đã tải ở data/raw/kenney/.

Chạy tay một lần khi đổi danh sách model:  python -X utf8 web/scripts/models.py
Cần Node (npx tải @gltf-transform/cli). Kết quả ghi vào web/public/models/ và được commit.
Mỗi bộ gộp thành một .glb (một lần tải, một texture), nén meshopt.
"""
import colorsys
import json
import shutil
import struct
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "data/raw/kenney"
OUT = ROOT / "web/public/models"

KITS = {
    # gym và "khác": cửa hàng, nhà phố thương mại
    # gym và "khác": cửa hàng, nhà phố thương mại; công ty niêm yết: nhà cao tầng, chọn theo chiều cao
    "commercial": ("city-kit-commercial/Models/GLB format", [f"building-{c}" for c in "abcdefghlm"]
                   + [f"building-skyscraper-{c}" for c in "abcd"]),
    # spa và trung tâm ngoại ngữ: nhà có mái dốc
    "suburban": ("city-kit-suburban/Models/GLB format", [f"building-type-{c}" for c in "acdfknorst"] + ["planter", "fence-low"]),
    "roads": ("city-kit-roads/Models/GLB format", ["light-square", "light-curved"]),
    "nature": ("nature-kit/Models/GLTF format", [
        "tree_default", "tree_oak", "tree_fat", "tree_detailed", "tree_pineRoundA", "tree_pineRoundC",
        "plant_bushSmall", "plant_bush", "plant_bushDetailed", "flower_yellowA", "flower_purpleA", "flower_redA",
        "grass", "rock_smallA", "rock_smallFlatA",
        "tree_default_fall",  # cây mai trước cửa, lá tô lại theo mức cảnh báo
    ]),
}

# Mái xanh lá của Kenney đổi theo loại nơi (không theo mức cảnh báo).
# Mỗi mái lấy colormap của đúng bộ chứa model (UV hai bộ khác nhau).
SKINS = {"spa": ("suburban", "#F08FB4"), "lang": ("suburban", "#8C6CF2"), "gym": ("commercial", "#5C8FEA")}


def hex_rgb(h: str) -> tuple[float, float, float]:
    return tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))


def reskin(src: Path, dst: Path, target: str) -> int:
    """Đổi các ô màu xanh lá (mái, mái hiên) sang màu đích, giữ độ sáng tương đối."""
    im = Image.open(src).convert("RGBA")
    th, ts, tv = colorsys.rgb_to_hsv(*hex_rgb(target))
    _, _, base_v = colorsys.rgb_to_hsv(*hex_rgb("#61CB8B"))
    px = im.load()
    n = 0
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if 0.25 < h < 0.48 and s > 0.25 and v > 0.2:
                nr, ng, nb = colorsys.hsv_to_rgb(th, ts, min(1, tv * v / base_v))
                px[x, y] = (round(nr * 255), round(ng * 255), round(nb * 255), a)
                n += 1
    im.save(dst, optimize=True)
    return n


# Ô kính cửa sổ của bộ Commercial: hai cột xanh lam (x 256–384, y 128–256 trên ảnh 512).
GLASS = (0.5, 0.25, 0.75, 0.5)  # x0, y0, x1, y1 theo tỉ lệ ảnh
WINDOWS = {"lit": "#FFD36B", "dark": "#3E3A57"}  # cửa sổ sáng khi kinh doanh ra tiền mặt, tối khi hút tiền ra


def windows(src: Path, dst: Path, target: str | None) -> int:
    """Tô vùng kính sang màu đích, giữ độ đậm nhạt. target None: ảnh phát sáng, đen ngoài vùng kính."""
    im = Image.open(src).convert("RGB")
    px = im.load()
    x0, y0, x1, y1 = (round(f * s) for f, s in zip(GLASS, (im.width, im.height, im.width, im.height)))
    th, ts, tv = colorsys.rgb_to_hsv(*hex_rgb(target or "#FFD36B"))
    glow = Image.new("RGB", im.size) if target is None else None
    n = 0
    for y in range(y0, y1):
        for x in range(x0, x1):
            h, s, v = colorsys.rgb_to_hsv(*(c / 255 for c in px[x, y]))
            nr, ng, nb = colorsys.hsv_to_rgb(th, ts, min(1, tv * (0.75 + 0.25 * v)))
            (glow or im).putpixel((x, y), (round(nr * 255), round(ng * 255), round(nb * 255)))
            n += 1
    (glow or im).save(dst, optimize=True)
    return n


def rename_scene(path: Path, name: str) -> None:
    """Scene gộp mang tên model đầu tiên; three sẽ đổi tên nút trùng thành "<tên>_1". Đặt lại tên scene theo bộ."""
    b = path.read_bytes()
    n = struct.unpack("<I", b[12:16])[0]
    doc = json.loads(b[20:20 + n])
    for s in doc["scenes"]:
        s["name"] = name
    js = json.dumps(doc, separators=(",", ":")).encode()
    js += b" " * (-len(js) % 4)
    rest = b[20 + n:]
    path.write_bytes(b[:8] + struct.pack("<I", 12 + 8 + len(js) + len(rest)) + struct.pack("<I", len(js)) + b"JSON" + js + rest)


def cli(*args: str) -> None:
    npx = shutil.which("npx") or "npx"
    subprocess.run([npx, "-y", "@gltf-transform/cli@4.5.1", *args], check=True)


def main() -> None:
    if not RAW.exists():
        sys.exit(f"Thiếu {RAW}: tải các gói Kenney trước (xem docs/decisions/19-model-kenney.md).")
    OUT.mkdir(parents=True, exist_ok=True)
    for kit, (folder, names) in KITS.items():
        src = RAW / folder
        with tempfile.TemporaryDirectory() as tmp:
            t = Path(tmp)
            if (src / "Textures").exists():
                shutil.copytree(src / "Textures", t / "Textures")
            files = []
            for n in names:
                shutil.copy(src / f"{n}.glb", t / f"{n}.glb")
                files.append(str(t / f"{n}.glb"))
            merged = t / "merged.glb"
            cli("merge", *files, str(merged), "--merge-scenes")
            cli("dedup", str(merged), str(merged))
            cli("prune", str(merged), str(merged))
            cli("meshopt", str(merged), str(OUT / f"{kit}.glb"))
        rename_scene(OUT / f"{kit}.glb", f"kit-{kit}")
    for skin, (kit, color) in SKINS.items():
        base = RAW / KITS[kit][0] / "Textures/colormap.png"
        print(skin, reskin(base, OUT / f"skin-{skin}.png", color), "điểm ảnh đổi màu")
    base = RAW / KITS["commercial"][0] / "Textures/colormap.png"
    for name, color in WINDOWS.items():
        print(name, windows(base, OUT / f"windows-{name}.png", color), "điểm ảnh kính")
    windows(base, OUT / "windows-glow.png", None)
    (OUT / "LICENSE.txt").write_text(
        "Model và texture trong thư mục này lấy từ Kenney (kenney.nl): City Kit Commercial 2.1,\n"
        "City Kit Suburban 2.0, City Kit Roads 2.1, Nature Kit. Giấy phép CC0 1.0\n"
        "(https://creativecommons.org/publicdomain/zero/1.0/). skin-*.png là colormap của bộ tương ứng, đổi màu mái;\n"
        "windows-*.png là colormap Commercial đổi màu kính cửa sổ.\n",
        encoding="utf-8")
    total = sum(f.stat().st_size for f in OUT.iterdir())
    print(f"Tổng {total / 1024:.0f} KB")
    assert total < 1024 * 1024, "model vượt 1 MB"


if __name__ == "__main__":
    main()
