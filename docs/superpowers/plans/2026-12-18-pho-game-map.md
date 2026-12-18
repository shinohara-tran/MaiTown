# Phố Mai: map kiểu game Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thay hình khối bằng model Kenney CC0, đổi camera sang kiểu game nhìn chéo kéo-trượt, thêm nhấc/nảy/cánh mai khi bấm.

**Architecture:** Model `.glb` đã nén nằm ở `web/public/models/<kit>/` kèm `colormap.png` của từng bộ. `Scene.tsx` nạp bằng `useGLTF`, nhà mỗi nơi là `<Clone>` dùng chung hình học; cây, hoa, hàng rào, đèn vẽ một lượt bằng `InstancedMesh` lấy hình học từ glb. Camera vẫn là `CameraControls`, khoá góc phương vị, chuột trái và một ngón là trượt.

**Tech Stack:** three 0.170, @react-three/fiber 8, @react-three/drei 9 (useGLTF, Clone), maath (easing). Công cụ nén một lần: `npx @gltf-transform/cli` (không vào dependencies).

**Spec:** `docs/superpowers/specs/2026-12-18-pho-game-map-design.md`

## Global Constraints

- Chỉ asset CC0; zip gốc ở `data/raw/kenney/` không commit.
- Không thêm dependency chạy trên trang.
- `frameloop="demand"` giữ nguyên; hoạt ảnh tự `invalidate()` khi đang chạy.
- Giảm chuyển động: không nảy, không cánh mai bung, camera không bay.
- Màu mái theo loại nơi, không theo mức cảnh báo. Cây mai và sương mù giữ nguyên ý nghĩa.

## Review Focus

- Mạng chậm, model chưa tải xong: phố vẫn hiện (Suspense cho từng phần, không trắng cả cảnh).
- Điện thoại một ngón: kéo là trượt, không xoay, không cuộn trang.
- Kéo bản đồ rồi thả trên một nhà: không tính là bấm chọn (giữ ngưỡng `e.delta < 6`).
- Trượt ra ngoài phố: camera bị giới hạn trong khung phố.
- Máy không WebGL: vẫn sang danh sách (không đổi).

---

### Task 1: Chọn, nén, đổi màu model

**Files:**
- Create: `web/scripts/models.mjs` (chạy tay, ghi lại cách tạo asset)
- Create: `web/public/models/{commercial,suburban,roads,nature}/*.glb`, `colormap*.png`, `web/public/models/LICENSE.txt`

- [ ] Chép các model đã chọn, nén meshopt + quantize bằng `npx @gltf-transform/cli optimize --compress meshopt --texture-compress false`.
- [ ] Tạo `colormap-spa.png`, `colormap-lang.png`, `colormap-gym.png` từ colormap gốc: thay ô màu mái xanh `#61cb8b` bằng hồng, tím, xanh dương.
- [ ] Kiểm tra: tổng `web/public/models` dưới 1 MB.

### Task 2: Nhà các nơi bằng model

**Files:** Modify `web/src/Scene.tsx` (thay `FogHouse`), `web/src/city.ts` nếu cần `modelOf(lot)`.

**Interfaces:** `modelOf(lot: Lot): { url: string; skin: "spa" | "lang" | "gym" | null; scale: number }` chọn theo `lot.kind` và `lot.seed`, có test trong `web/tests/city.check.ts`: cùng seed ra cùng model; mọi kind có model.

- [ ] Test `modelOf` ổn định theo seed, rồi cài.
- [ ] `PlaceHouse` dùng `useGLTF(url)` + `<Clone>`, thay material map theo skin.

### Task 3: Map: cỏ, đường, khu đất, trang trí

**Files:** Modify `web/src/Scene.tsx` (`Ground`, thêm `Decor`).

- [ ] Nền cỏ, mặt đường với vạch giữa, khu đất lát đá.
- [ ] Hoa, bụi cây quanh khu đất, đèn đường ở góc khối, rừng cây viền ngoài: instancing, vị trí từ `rng(seed)` để cố định.

### Task 4: Camera kiểu game và tương tác

**Files:** Modify `web/src/Scene.tsx` (`Camera`, `House`), `web/src/styles.css` (gợi ý thao tác).

- [ ] Khoá phương vị `π/4`, cực ~0.85; chuột trái / một ngón = trượt; hai ngón = phóng to; giới hạn khung phố.
- [ ] Rê chuột: nhà nhấc 0.25; bấm: nảy (lò xo tắt dần 0,6 s) + 24 cánh mai bung 0,8 s.
- [ ] Sửa chữ gợi ý: "Kéo để đi dạo phố…".

### Task 5: Kiểm thử

- [ ] `npm test`, `tsc -b`, `vite build`; chạy bộ e2e Playwright; chụp máy tính và điện thoại; ghi quyết định 17.
