"""Tạo model cho phố từ các gói Kenney (CC0) đã tải ở data/raw/kenney/.

Chạy tay một lần khi đổi danh sách model:  python -X utf8 web/scripts/models.py
Cần Node (npx tải @gltf-transform/cli). Kết quả ghi vào web/public/models/ và được commit.
Mỗi bộ gộp thành một .glb (một lần tải, một texture), nén meshopt.
"""
import colorsys
import shutil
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
    "commercial": ("city-kit-commercial/Models/GLB format", [f"building-{c}" for c in "abcdefgh"]),
    # spa và trung tâm ngoại ngữ: nhà có mái dốc
    "suburban": ("city-kit-suburban/Models/GLB format", [f"building-type-{c}" for c in "acdfknorst"] + ["planter", "fence-low"]),
    "roads": ("city-kit-roads/Models/GLB format", ["light-square", "light-curved"]),
    "nature": ("nature-kit/Models/GLTF format", [
        "tree_default", "tree_oak", "tree_fat", "tree_detailed", "tree_pineRoundA", "tree_pineRoundC",
        "plant_bushSmall", "plant_bush", "plant_bushDetailed", "flower_yellowA", "flower_purpleA", "flower_redA",
        "grass", "rock_smallA", "rock_smallFlatA",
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
    for skin, (kit, color) in SKINS.items():
        base = RAW / KITS[kit][0] / "Textures/colormap.png"
        print(skin, reskin(base, OUT / f"skin-{skin}.png", color), "điểm ảnh đổi màu")
    (OUT / "LICENSE.txt").write_text(
        "Model và texture trong thư mục này lấy từ Kenney (kenney.nl): City Kit Commercial 2.1,\n"
        "City Kit Suburban 2.0, City Kit Roads 2.1, Nature Kit. Giấy phép CC0 1.0\n"
        "(https://creativecommons.org/publicdomain/zero/1.0/). skin-*.png là colormap của bộ tương ứng, đổi màu mái.\n",
        encoding="utf-8")
    total = sum(f.stat().st_size for f in OUT.iterdir())
    print(f"Tổng {total / 1024:.0f} KB")
    assert total < 1024 * 1024, "model vượt 1 MB"


if __name__ == "__main__":
    main()
