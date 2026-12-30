// Phố 3D. Thông tin chỉ nằm ở ngôi nhà và cây mai trước cửa; đèn lồng, mặt đường chỉ là cảnh.
import { CameraControls, Html, useGLTF, useTexture } from "@react-three/drei";
import { Canvas, type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { Component, type ReactNode, Suspense, memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import CameraControlsImpl from "camera-controls"; // chỉ lấy hằng ACTION; drei đã dùng đúng bản này
import { type City, type Lot, type Skin, houseShape, modelOf } from "./city";
import { latestFinancials } from "./data";

interface Props {
  city: City;
  selectedId: string | null;
  hoveredId: string | null;
  dimmed: Set<string> | null;
  reduced: boolean;
  overview: number;
  lit: boolean; // đã hiểu đủ 6 khái niệm ở màn Học: đèn lồng Phố niêm yết sáng
  onSelect: (id: string | null) => void;
  onHover: (id: string | null) => void;
}

// Góc nhìn cố định kiểu game xây phố: nhìn chéo từ góc trước-phải, chỉ trượt và phóng to.
const AZ = Math.PI / 4, POLAR = 0.86;

export default function Scene(props: Props) {
  const { city, reduced } = props;
  const narrow = innerWidth <= 760;
  const c = cityCenter(city);
  const far = new THREE.Vector3().setFromSphericalCoords(city.size * 2.2, POLAR, AZ).add(c);
  const [gen, setGen] = useState(0); // đổi key để dựng khung vẽ mới khi khung cũ mất hẳn
  const down = useRef<[number, number] | null>(null);
  return (
    <Canvas
      key={gen}
      onCreated={({ gl, invalidate }) => watchContext(gl, invalidate, () => setGen((g) => (g < 3 ? g + 1 : g)))}
      shadows
      dpr={[1, narrow ? 1.5 : 2]}
      // Chỉ vẽ khi có thay đổi (camera, chọn nhà); hoạt ảnh tự xin vẽ tiếp. Phố đứng yên không tốn GPU.
      frameloop="demand"
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      // bắt đầu xa, camera hạ xuống toàn cảnh khi mở trang
      camera={{ fov: 30, near: 1, far: 1200, position: far.toArray() }}
      onPointerDown={(e) => { down.current = [e.clientX, e.clientY]; }}
      onPointerMissed={(e) => {
        props.onHover(null);
        // Bấm chỗ trống thì đóng thẻ, như bản đồ; kéo phố xong nhả chuột thì không.
        const d = down.current;
        if (e.type === "click" && d && Math.hypot(e.clientX - d[0], e.clientY - d[1]) < 6) props.onSelect(null);
      }}
    >
      <fog attach="fog" args={["#EAF0D6", city.size * 1.6, city.size * 3.4]} />
      <hemisphereLight args={["#FFF4DF", "#7FB35C", 1.05]} />
      <directionalLight
        position={[c.x + city.size * 0.45, city.size * 0.9, c.z + city.size * 0.3]}
        target-position={c.toArray()}
        intensity={2}
        color="#FFF0CF"
        castShadow
        shadow-mapSize={narrow ? [1024, 1024] : [2048, 2048]}
        shadow-bias={-0.0005}
        shadow-normalBias={0.04}
        shadow-camera-left={-city.size * 0.75}
        shadow-camera-right={city.size * 0.75}
        shadow-camera-top={city.size * 0.75}
        shadow-camera-bottom={-city.size * 0.75}
        shadow-camera-far={city.size * 3}
      />
      <StaticShadows />
      <Camera {...props} />
      <Ground city={city} labels={!props.selectedId} />
      {city.lots.map((l) => (
        <House
          key={l.id}
          lot={l}
          selected={l.id === props.selectedId}
          hovered={l.id === props.hoveredId}
          dim={props.dimmed ? !props.dimmed.has(l.id) : false}
          reduced={reduced}
          onSelect={props.onSelect}
          onHover={props.onHover}
        />
      ))}
      <Fog lots={city.lots} />
      <Lazy>
        <Trees lots={city.lots} reduced={reduced} />
        <Lanterns city={city} lit={props.lit} />
        <Decor city={city} />
      </Lazy>
      <Burst city={city} selectedId={props.selectedId} reduced={reduced} />
    </Canvas>
  );
}

/**
 * Trình duyệt có thể thu hồi khung vẽ WebGL (laptop đổi GPU, GPU khởi động lại, quá nhiều khung vẽ).
 * Phố chỉ vẽ khi có thay đổi, nên sau khi khôi phục phải tự xin vẽ lại, kể cả bóng đổ; nếu không phố trắng
 * tới lúc người dùng kéo. Quá 2 giây không khôi phục thì dựng khung vẽ mới (tối đa 3 lần).
 */
function watchContext(gl: THREE.WebGLRenderer, invalidate: () => void, remount: () => void) {
  let timer = 0;
  gl.domElement.addEventListener("webglcontextlost", () => { timer = window.setTimeout(remount, 2000); });
  gl.domElement.addEventListener("webglcontextrestored", () => {
    clearTimeout(timer);
    gl.shadowMap.needsUpdate = true;
    invalidate();
  });
}

/** Model tải hỏng (mạng chập chờn) thì bỏ phần đó, không làm sập cả phố; đang tải thì chưa vẽ. */
class Optional extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}
const Lazy = ({ children }: { children: ReactNode }) => <Optional><Suspense fallback={null}>{children}</Suspense></Optional>;

function cityCenter(city: City) {
  const xs = city.blocks.flatMap((b) => [b.x, b.x + b.w]), zs = city.blocks.flatMap((b) => [b.z, b.z + b.d]);
  return new THREE.Vector3((Math.min(...xs) + Math.max(...xs)) / 2, 0, (Math.min(...zs) + Math.max(...zs)) / 2);
}

/** Đèn và phố đứng yên nên bóng không đổi khi camera trượt: chỉ vẽ lại bóng khi có vật đổi chỗ. */
function StaticShadows() {
  const gl = useThree((s) => s.gl);
  useLayoutEffect(() => { gl.shadowMap.autoUpdate = false; gl.shadowMap.needsUpdate = true; }, [gl]);
  return null;
}
/** Báo vẽ lại bóng (và một khung hình) khi deps đổi: model vừa tải xong, nhà mờ đi. */
function useShadowDirty(deps: unknown[]) {
  const { gl, invalidate } = useThree();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { gl.shadowMap.needsUpdate = true; invalidate(); }, deps);
}

const lotTop = (l: Lot) => (l.kind === "listed" && l.entity && latestFinancials(l.entity) ? houseShape(l.entity).foundation + houseShape(l.entity).height + 0.6 : 2.8);

const { ACTION } = CameraControlsImpl;

function Camera({ city, selectedId, overview, reduced }: Props) {
  const ref = useRef<CameraControls>(null);
  const box = useMemo(() => {
    const b = new THREE.Box3();
    for (const k of city.blocks) b.expandByPoint(new THREE.Vector3(k.x, 0, k.z)).expandByPoint(new THREE.Vector3(k.x + k.w, 2.5, k.z + k.d));
    return b;
  }, [city]);
  useEffect(() => {
    // không cho trượt quá xa khỏi phố
    ref.current?.setBoundary(box.clone().expandByVector(new THREE.Vector3(8, 0, 8)));
  }, [box]);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    c.setFocalOffset(0, 0, 0, !reduced);
    c.rotateTo(AZ, POLAR, false);
    // điện thoại dọc: khít theo khối cầu bao phố để không hụt hai bên
    if (innerWidth <= 760) c.fitToSphere(box.getBoundingSphere(new THREE.Sphere()), !reduced);
    else c.fitToBox(box, !reduced, { paddingTop: 4, paddingBottom: 1, paddingLeft: 1, paddingRight: 1 });
  }, [overview, box, reduced]);
  useEffect(() => {
    const c = ref.current, l = city.lots.find((x) => x.id === selectedId);
    if (!c || !l) return;
    const h = lotTop(l);
    const narrow = innerWidth <= 760;
    const d = 30 * Math.max(1, h / 5) * (narrow ? 1.25 : 1);
    const off = new THREE.Vector3().setFromSphericalCoords(d, POLAR, AZ);
    c.setLookAt(l.x + off.x, h / 2 + off.y, l.z + off.z, l.x, h / 2, l.z, !reduced);
    // Thẻ che bên phải (máy tính) hoặc nửa dưới (điện thoại): dời khung nhìn để nhà nằm giữa phần còn thấy.
    const W = innerWidth, H = innerHeight, cam = c.camera as THREE.PerspectiveCamera;
    const viewH = 2 * d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), viewW = viewH * (W / H);
    if (!narrow) c.setFocalOffset(((Math.min(430, W - 32) + 16) / 2 / W) * viewW, 0, 0, !reduced);
    // camera-controls đảo trục y (dương = khung nhìn đi xuống); đưa nhà vào giữa ô tìm kiếm (~70px) và mép thẻ thu gọn (~220px dưới)
    else c.setFocalOffset(0, ((H / 2 - (70 + H - 220) / 2) / H) * viewH, 0, !reduced);
  }, [selectedId, city, reduced]);
  return (
    <CameraControls
      ref={ref}
      makeDefault
      minDistance={12}
      maxDistance={city.size * 2.2}
      minPolarAngle={POLAR}
      maxPolarAngle={POLAR}
      minAzimuthAngle={AZ}
      maxAzimuthAngle={AZ}
      smoothTime={reduced ? 0 : 0.4}
      draggingSmoothTime={reduced ? 0 : 0.12}
      boundaryFriction={0.15}
      dollyToCursor
      // TRUCK của camera-controls 2.10 trượt trên mặt đất như bản đồ (SCREEN_PAN mới là trượt theo màn hình)
      mouseButtons={{ left: ACTION.TRUCK, middle: ACTION.DOLLY, right: ACTION.TRUCK, wheel: ACTION.DOLLY }}
      touches={{ one: ACTION.TOUCH_TRUCK, two: ACTION.TOUCH_DOLLY, three: ACTION.NONE }}
    />
  );
}

const ROAD = 3.4; // bằng khe phố giữa hai khối (city.ts: STREET)
const CURB = new THREE.MeshStandardMaterial({ color: "#D9CFC0", roughness: 1 });
const ASPHALT = new THREE.MeshStandardMaterial({ color: "#7E7A8C", roughness: 0.95 });

const Ground = memo(function Ground({ city, labels }: { city: City; labels: boolean }) {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.02} receiveShadow>
        <planeGeometry args={[city.size * 12, city.size * 12]} />
        <meshStandardMaterial color="#8CC765" roughness={1} />
      </mesh>
      {/* mỗi khối có một vòng đường rộng bằng một con phố; vòng của hai khối cạnh nhau chồng lên nhau thành phố chung */}
      {city.blocks.map((b) => (
        <group key={`road-${b.name}`} position={[b.x + b.w / 2, 0, b.z + b.d / 2]}>
          <mesh position-y={0.01} receiveShadow material={CURB}>
            <boxGeometry args={[b.w + 2 * ROAD + 0.9, 0.06, b.d + 2 * ROAD + 0.9]} />
          </mesh>
          <mesh rotation-x={-Math.PI / 2} position-y={0.045} receiveShadow material={ASPHALT}>
            <planeGeometry args={[b.w + 2 * ROAD, b.d + 2 * ROAD]} />
          </mesh>
        </group>
      ))}
      {city.blocks.map((b) => (
        <group key={b.name}>
          {/* vỉa hè: khối nâng có viền sáng */}
          <mesh position={[b.x + b.w / 2, 0.14, b.z + b.d / 2]} castShadow receiveShadow>
            <boxGeometry args={[b.w + 0.5, 0.28, b.d + 0.5]} />
            <meshStandardMaterial color={b.listed ? "#F3DFA6" : "#E9DFCC"} roughness={0.95} />
          </mesh>
          {labels && <Html position={[b.x + 0.4, 0.3, b.z - 0.6]} className="district-label" zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}>
            {b.name}
          </Html>}
        </group>
      ))}
      <LaneMarks city={city} />
    </group>
  );
});

/** Vạch kẻ đứt đoạn giữa đường, chạy dọc theo mép các khối (bỏ đoạn đè lên khối khác). */
function LaneMarks({ city }: { city: City }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dashes = useMemo(() => {
    const out: [number, number, boolean][] = [];
    const inside = (x: number, z: number) => city.blocks.some((b) => x > b.x - 0.6 && x < b.x + b.w + 0.6 && z > b.z - 0.6 && z < b.z + b.d + 0.6);
    const seen = new Set<string>();
    const push = (x: number, z: number, along: boolean) => {
      const k = `${Math.round(x * 2)}:${Math.round(z * 2)}`;
      if (!inside(x, z) && !seen.has(k)) { seen.add(k); out.push([x, z, along]); }
    };
    for (const b of city.blocks) {
      for (let x = b.x + 0.8; x < b.x + b.w; x += 2.4) { push(x, b.z - 1.7, true); push(x, b.z + b.d + 1.7, true); }
      for (let z = b.z + 0.8; z < b.z + b.d; z += 2.4) { push(b.x - 1.7, z, false); push(b.x + b.w + 1.7, z, false); }
    }
    return out;
  }, [city]);
  useLayoutEffect(() => {
    const m = ref.current; if (!m) return;
    dashes.forEach(([x, z, along], i) => {
      tmp.position.set(x, 0.065, z); tmp.rotation.set(-Math.PI / 2, 0, along ? 0 : Math.PI / 2); tmp.scale.set(1, 1, 1); tmp.updateMatrix();
      m.setMatrixAt(i, tmp.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [dashes]);
  if (!dashes.length) return null;
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, dashes.length]} raycast={() => null} frustumCulled={false}>
      <planeGeometry args={[1.1, 0.16]} />
      <meshStandardMaterial color="#FFF6E0" roughness={1} />
    </instancedMesh>
  );
}

const House = memo(function House({ lot, selected, hovered, dim, reduced, onSelect, onHover }: {
  lot: Lot; selected: boolean; hovered: boolean; dim: boolean; reduced: boolean;
  onSelect: (id: string) => void; onHover: (id: string | null) => void;
}) {
  const full = lot.entity && latestFinancials(lot.entity) ? houseShape(lot.entity) : null;
  const top = lotTop(lot);
  const body = useRef<THREE.Group>(null);
  const pop = useRef(-1); // -2: bắt đầu nảy ở khung hình tới; >= 0: thời điểm bắt đầu
  const { invalidate, gl } = useThree();
  useEffect(() => { if (selected && !reduced) pop.current = -2; invalidate(); }, [selected, hovered, reduced, invalidate]);
  useShadowDirty([dim]);
  useFrame(({ clock }, dt) => {
    const g = body.current; if (!g) return;
    let moving = false;
    // rê chuột hoặc đang chọn: nhà nhấc lên một chút
    const ty = hovered || selected ? 0.32 : 0;
    if (Math.abs(g.position.y - ty) > 0.003) {
      g.position.y = reduced ? ty : THREE.MathUtils.damp(g.position.y, ty, 16, Math.min(dt, 0.05));
      moving = true;
    }
    if (pop.current === -2) pop.current = clock.elapsedTime;
    if (pop.current >= 0) {
      const t = clock.elapsedTime - pop.current;
      // lò xo tắt dần: nén rồi bật, khoảng 0,6 giây
      const k = t < 0.65 ? 0.2 * Math.sin(t * 17) * Math.exp(-t * 6) : 0;
      g.scale.set(1 - k * 0.45, 1 + k, 1 - k * 0.45);
      if (t < 0.65) moving = true; else pop.current = -1;
    }
    if (moving) { gl.shadowMap.needsUpdate = true; invalidate(); }
  });
  const on = {
    onClick: (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (e.delta < 6) onSelect(lot.id); },
    onPointerOver: (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); onHover(lot.id); document.body.style.cursor = "pointer"; },
    onPointerOut: () => { onHover(null); document.body.style.cursor = ""; },
  };
  return (
    <group position={[lot.x, 0.28, lot.z]} {...on}>
      <group scale={dim ? 0.82 : 1}>
        <group ref={body}>
          <Lazy>{full ? <FullHouse shape={full} /> : <PlaceModel lot={lot} />}</Lazy>
        </group>
      </group>
      {(selected || hovered) && (
        <mesh rotation-x={-Math.PI / 2} position-y={0.03}>
          <ringGeometry args={[full ? 2.3 : 1.95, full ? 2.55 : 2.2, 48]} />
          <meshBasicMaterial color={selected ? "#6D4BE5" : "#B7A4F5"} />
        </mesh>
      )}
      {(selected || hovered) && (
        <Html position={[0, top + 0.7, 0]} center className="house-label" zIndexRange={[20, 10]} style={{ pointerEvents: "none" }}>
          {lot.name}
        </Html>
      )}
    </group>
  );
});

const CRACK = new THREE.MeshBasicMaterial({ color: "#3B2E2A" });
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
type Box = [x: number, y: number, z: number, w: number, h: number, d: number, rotZ?: number];

/** Nhiều hộp cùng vật liệu trong một lượt vẽ (cửa sổ, gờ, lan can): mỗi nhà niêm yết vẽ ~12 lượt thay vì ~45. */
function Boxes({ boxes, material, cast = false }: { boxes: Box[]; material: THREE.Material; cast?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current; if (!m) return;
    boxes.forEach(([x, y, z, w, h, d, r = 0], i) => {
      tmp.position.set(x, y, z); tmp.rotation.set(0, 0, r); tmp.scale.set(w, h, d); tmp.updateMatrix();
      m.setMatrixAt(i, tmp.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [boxes]);
  if (!boxes.length) return null;
  return <instancedMesh key={boxes.length} ref={ref} args={[UNIT_BOX, material, boxes.length]} castShadow={cast} receiveShadow />;
}

// Nhà cao tầng Kenney, từ thấp tới cao; mỗi công ty lấy nhà có dáng gần chiều cao số liệu nhất.
// Bỏ skyscraper-e: gần như không có ô kính, không thể hiện được cửa sổ sáng/tối.
const TOWERS = ["building-c", "building-a", "building-g", "building-l", "building-skyscraper-a", "building-m",
  "building-skyscraper-c", "building-skyscraper-b", "building-skyscraper-d"];
const TOWER_W = 2.7;

/**
 * Nhà công ty niêm yết. Chiều cao = tổng tài sản, móng = nợ (nứt khi nợ quá 70%),
 * kính sáng = kinh doanh ra tiền mặt, đèn mái = có lãi. Dùng cả ở màn Học.
 */
export function FullHouse({ shape }: { shape: ReturnType<typeof houseShape> }) {
  const W = TOWER_W;
  const top = shape.foundation + shape.height;
  // eslint-disable-next-line react-hooks/rules-of-hooks -- danh sách cố định, gọi đủ mỗi lần
  const towers = TOWERS.map((n) => useModel("commercial", n));
  const natural = (m: Model) => (m.size.y * W) / Math.max(m.size.x, m.size.z);
  const m = towers.reduce((a, b) => (Math.abs(natural(b) - shape.height) < Math.abs(natural(a) - shape.height) ? b : a));
  const s = W / Math.max(m.size.x, m.size.z), sy = shape.height / m.size.y; // kéo dãn dọc cho khớp đúng số liệu
  const c = m.box.getCenter(new THREE.Vector3());
  const material = useWindows(m.parts[0].material, shape.cashIn);
  useShadowDirty([m, material]);
  const lampOn = shape.profit > 0;
  return (
    <group>
      <mesh position-y={shape.foundation / 2} castShadow receiveShadow>
        <boxGeometry args={[W + 0.6, shape.foundation, W + 0.6]} />
        <meshStandardMaterial color="#A8957A" roughness={1} />
      </mesh>
      {shape.cracked && <Boxes material={CRACK} boxes={[[-0.7, 0.35, 0.5], [-0.25, 0.55, -0.6], [0.25, 0.4, 0.55]].map(([x, yy, r]) =>
        [x, shape.foundation * yy, (W + 0.6) / 2 + 0.01, 0.55, 0.06, 0.02, r] as Box)} />}
      <group position={[-c.x * s, shape.foundation - m.box.min.y * sy, -c.z * s]} scale={[s, sy, s]}>
        {m.parts.map((p, i) => (
          <mesh key={i} geometry={p.geometry} material={p.material === m.parts[0].material ? material : p.material}
            matrix={p.matrix} matrixAutoUpdate={false} castShadow receiveShadow />
        ))}
      </group>
      <mesh position-y={top + 0.4}>
        <sphereGeometry args={[0.28, 20, 14]} />
        {lampOn
          ? <meshStandardMaterial color="#FFE27A" emissive="#FFC52E" emissiveIntensity={Math.min(3.2, 0.9 + shape.margin * 14)} toneMapped={false} />
          : <meshStandardMaterial color="#8C86A0" roughness={0.9} />}
      </mesh>
    </group>
  );
}

const rng = (seed: number) => {
  let a = Math.floor(seed * 4294967296) || 1;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const treeSpot = (l: Lot) => (l.kind === "listed" ? [l.x + 2.05, l.z + 2.05] : [l.x + 1.35, l.z + 1.45]);
const ZERO = new THREE.Quaternion();

/** Cây mai trước cửa, vẽ chung một lượt (instancing): nở = 🟢, nụ = 🟡, trơ cành rụng cánh = 🔴. */
// Cây mai Kenney (tree_default_fall), lá tô theo mức: nở vàng = 🟢, còn nụ xanh = 🟡, héo rụng cánh = 🔴.
const MAI = {
  green: { leaf: "#FFC93C", scale: 1.5 },
  yellow: { leaf: "#9CC45A", scale: 1.3 },
  red: { leaf: "#B3713F", scale: 1.35 },
} as const;

const Trees = memo(function Trees({ lots, reduced }: { lots: Lot[]; reduced: boolean }) {
  const ground = useRef<THREE.InstancedMesh>(null);
  const fall = useRef<THREE.InstancedMesh>(null);
  const built = useMemo(() => {
    const at = { green: [] as THREE.Matrix4[], yellow: [] as THREE.Matrix4[], red: [] as THREE.Matrix4[] };
    const fallen: THREE.Matrix4[] = [];
    const petals: { x: number; z: number; top: number; phase: number; speed: number; sway: number }[] = [];
    for (const l of lots) {
      const r = rng(l.seed);
      const [tx, tz] = treeSpot(l);
      const base = 0.28; // mặt vỉa hè
      at[l.level].push(place(tx, base, tz, MAI[l.level].scale * (l.kind === "listed" ? 1.2 : 1), r() * 6));
      if (l.level !== "red") continue;
      for (let i = 0; i < 7; i++) {
        const a = r() * Math.PI * 2, d = 0.3 + r() * 0.7;
        tmp.position.set(tx + Math.cos(a) * d, base + 0.02, tz + Math.sin(a) * d); tmp.rotation.set(-Math.PI / 2, 0, r() * 3); tmp.scale.set(1, 1, 1);
        tmp.updateMatrix(); fallen.push(tmp.matrix.clone());
      }
      for (let i = 0; i < 6; i++) petals.push({ x: tx + (r() - 0.5) * 1.2, z: tz + (r() - 0.5) * 1.2, top: base + 1.9, phase: r(), speed: 0.12 + r() * 0.1, sway: r() * 6 });
    }
    return { at, fallen, petals };
  }, [lots]);

  useLayoutEffect(() => {
    const g = ground.current, f = fall.current;
    if (g) { built.fallen.forEach((m, i) => g.setMatrixAt(i, m)); g.instanceMatrix.needsUpdate = true; }
    if (f) placePetals(f, built.petals, reduced ? 0.37 : 0);
  }, [built, reduced]);
  useShadowDirty([built]);

  useFrame(({ clock, invalidate }) => {
    if (reduced || !fall.current || !built.petals.length) return;
    placePetals(fall.current, built.petals, clock.elapsedTime);
    invalidate();
  });

  return (
    <group>
      {(["green", "yellow", "red"] as const).map((lv) => (
        <Instanced key={lv} kit="nature" name="tree_default_fall" at={built.at[lv]} recolor={{ leafsFall: MAI[lv].leaf }} />
      ))}
      {built.fallen.length > 0 && (
        <instancedMesh ref={ground} args={[undefined, undefined, built.fallen.length]} frustumCulled={false} raycast={() => null}>
          <planeGeometry args={[0.16, 0.11]} />
          <meshStandardMaterial color="#E8B04A" side={THREE.DoubleSide} roughness={0.9} />
        </instancedMesh>
      )}
      <instancedMesh ref={fall} args={[undefined, undefined, Math.max(1, built.petals.length)]} frustumCulled={false} raycast={() => null}>
        <planeGeometry args={[0.16, 0.11]} />
        <meshStandardMaterial color="#FFC52E" side={THREE.DoubleSide} roughness={0.8} />
      </instancedMesh>
    </group>
  );
});

const tmp = new THREE.Object3D();
function placePetals(mesh: THREE.InstancedMesh, petals: { x: number; z: number; top: number; phase: number; speed: number; sway: number }[], t: number) {
  petals.forEach((p, i) => {
    const k = (p.phase + t * p.speed) % 1;
    tmp.position.set(p.x + Math.sin(k * 6 + p.sway) * 0.25, p.top * (1 - k) + 0.18, p.z + Math.cos(k * 5 + p.sway) * 0.2);
    tmp.rotation.set(k * 9 + p.sway, k * 7, p.sway);
    tmp.updateMatrix();
    mesh.setMatrixAt(i, tmp.matrix);
  });
  if (!petals.length) { tmp.position.set(0, -50, 0); tmp.updateMatrix(); mesh.setMatrixAt(0, tmp.matrix); }
  mesh.instanceMatrix.needsUpdate = true;
}

/** Sương mù: càng ít thông tin công khai, càng nhiều cụm mây quanh nhà. */
const Fog = memo(function Fog({ lots }: { lots: Lot[] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const puffs = useMemo(() => {
    const out: THREE.Matrix4[] = [];
    for (const l of lots) {
      const r = rng(l.seed * 0.7 + 0.1);
      const n = Math.round((1 - l.coverage) * 7);
      for (let i = 0; i < n; i++) {
        const a = (i / Math.max(n, 1)) * Math.PI * 2 + r();
        const d = 1.15 + r() * 0.5, s = 0.4 + r() * 0.3;
        out.push(new THREE.Matrix4().compose(
          new THREE.Vector3(l.x + Math.cos(a) * d, 0.4 + r() * 0.7, l.z + Math.sin(a) * d),
          ZERO, new THREE.Vector3(s * 1.4, s, s * 1.2)));
      }
    }
    return out;
  }, [lots]);
  useLayoutEffect(() => {
    const m = ref.current; if (!m) return;
    puffs.forEach((x, i) => m.setMatrixAt(i, x));
    m.instanceMatrix.needsUpdate = true;
  }, [puffs]);
  if (!puffs.length) return null;
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, puffs.length]} frustumCulled={false} raycast={() => null} renderOrder={2}>
      <icosahedronGeometry args={[1, 2]} />
      {/* gần như không đổ bóng sáng tối, để trông như sương chứ không như bong bóng */}
      <meshLambertMaterial color="#FFFFFF" emissive="#F2EEFA" emissiveIntensity={0.6} transparent opacity={0.42} depthWrite={false} />
    </instancedMesh>
  );
});

/** Đèn lồng quanh Phố niêm yết: chỉ trang trí ngày Tết. */
// Đèn lồng: dáng tròn bầu, treo ở đầu cần đèn đường Kenney.
const LANTERN = new THREE.LatheGeometry(
  [[0.02, -0.24], [0.1, -0.22], [0.19, -0.12], [0.22, 0], [0.19, 0.12], [0.1, 0.22], [0.02, 0.24]].map(([x, y]) => new THREE.Vector2(x, y)), 14);

/** Đèn lồng đỏ dọc Phố niêm yết; sáng rực khi đã hiểu đủ 6 khái niệm ở màn Học. */
const Lanterns = memo(function Lanterns({ city, lit }: { city: City; lit: boolean }) {
  const { box } = useModel("roads", "light-curved");
  const ref = useRef<THREE.InstancedMesh>(null);
  const S = 2.6;
  const { poles, heads } = useMemo(() => {
    // cần đèn chìa theo trục z của model; quay để cần chìa ra phía lòng đường
    const arm = Math.abs(box.max.z) > Math.abs(box.min.z) ? box.max.z : box.min.z;
    const poles: THREE.Matrix4[] = [], heads: THREE.Vector3[] = [];
    for (const b of city.blocks.filter((x) => x.listed)) {
      for (let x = b.x + 1; x <= b.x + b.w - 0.5; x += 5.2) {
        for (const [z, out] of [[b.z - 0.55, -1], [b.z + b.d + 0.55, 1]] as const) {
          const flip = Math.sign(arm) === out ? 0 : Math.PI;
          poles.push(place(x, 0.06, z, S, flip));
          heads.push(new THREE.Vector3(x, box.max.y * S - 0.32, z + out * Math.abs(arm) * S * 0.85));
        }
      }
    }
    return { poles, heads };
  }, [city, box]);
  useLayoutEffect(() => {
    const m = ref.current; if (!m) return;
    heads.forEach((h, i) => { tmp.position.copy(h); tmp.rotation.set(0, 0, 0); tmp.scale.set(1, 1, 1); tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix); });
    m.instanceMatrix.needsUpdate = true;
  }, [heads]);
  useShadowDirty([poles]);
  if (!poles.length) return null;
  return (
    <group>
      <Instanced kit="roads" name="light-curved" at={poles} />
      <instancedMesh ref={ref} args={[LANTERN, undefined, heads.length]} frustumCulled={false} raycast={() => null}>
        <meshStandardMaterial color="#D8342F" emissive={lit ? "#FF6A3D" : "#B0201C"} emissiveIntensity={lit ? 1.8 : 0.35} roughness={0.6} side={THREE.DoubleSide} />
      </instancedMesh>
    </group>
  );
});

/* ---------- Model Kenney (CC0): web/public/models, tạo bằng web/scripts/models.py ---------- */

const MODELS = `${import.meta.env.BASE_URL}models/`;
const KIT_URL = (kit: string) => `${MODELS}${kit}.glb`;
for (const k of ["commercial", "suburban", "roads", "nature"]) useGLTF.preload(KIT_URL(k));

interface Part { geometry: THREE.BufferGeometry; material: THREE.Material; matrix: THREE.Matrix4 }
interface Model { parts: Part[]; size: THREE.Vector3; box: THREE.Box3 }
const modelCache = new WeakMap<THREE.Object3D, Map<string, Model>>();

/** Các mảnh lưới của một model trong bộ, kèm ma trận của nút (hình học đã lượng tử hoá, không nướng ma trận vào). */
function useModel(kit: string, name: string): Model {
  const { scene } = useGLTF(KIT_URL(kit));
  let byName = modelCache.get(scene);
  if (!byName) { byName = new Map(); modelCache.set(scene, byName); }
  let m = byName.get(name);
  if (!m) {
    // Chỉ tìm ở cấp đầu, theo tên gốc trong file: three đổi tên trùng thành "<tên>_1",
    // và nếu scene trùng tên một model thì getObjectByName trả về cả scene.
    const node = scene.children.find((c) => (c.userData.name ?? c.name) === name);
    if (!node) throw new Error(`Thiếu model ${name} trong ${kit}.glb`);
    scene.updateMatrixWorld(true);
    const parts: Part[] = [];
    node.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      // bộ Nature của Kenney để metalness = 1: không có env map thì thành màu tối
      for (const mt of mats as THREE.MeshStandardMaterial[]) {
        if (mt.metalness === 1) mt.metalness = 0;
        if (LEAF[mt.name] && !mt.userData.recolored) { mt.color.set(LEAF[mt.name]); mt.userData.recolored = true; }
      }
      parts.push({ geometry: mesh.geometry, material: mats[0], matrix: mesh.matrixWorld.clone() });
    });
    const box = new THREE.Box3().setFromObject(node);
    m = { parts, size: box.getSize(new THREE.Vector3()), box };
    byName.set(name, m);
  }
  return m;
}

// lá cây Kenney màu ngọc lam, lệch tông với nền cỏ: đổi sang xanh lá ấm
const LEAF: Record<string, string> = { leafsGreen: "#62B84A", leafsDark: "#3F944A", grass: "#78C64F" };

const skinCache = new Map<string, THREE.Material>();
/** Mái theo loại nơi: cùng vật liệu gốc, đổi ảnh colormap. Dùng chung giữa các nhà. */
function useSkin(base: THREE.Material, skin: Skin): THREE.Material {
  const tex = useTexture({ gym: `${MODELS}skin-gym.png`, spa: `${MODELS}skin-spa.png`, lang: `${MODELS}skin-lang.png` });
  if (!skin) return base;
  const key = `${base.uuid}:${skin}`;
  let m = skinCache.get(key);
  if (!m) {
    const b = base as THREE.MeshStandardMaterial, t = b.map!.clone();
    t.source = tex[skin].source; // clone() dùng chung source với ảnh gốc: gán image sẽ đổi cả mái gốc
    t.needsUpdate = true;
    m = b.clone();
    (m as THREE.MeshStandardMaterial).map = t;
    skinCache.set(key, m);
  }
  return m;
}

const windowCache = new Map<string, THREE.Material>();
/** Kính cửa sổ nhà cao tầng: sáng và phát sáng nhẹ khi kinh doanh ra tiền mặt, tối khi hút tiền ra. */
function useWindows(base: THREE.Material, lit: boolean): THREE.Material {
  const tex = useTexture({ lit: `${MODELS}windows-lit.png`, dark: `${MODELS}windows-dark.png`, glow: `${MODELS}windows-glow.png` });
  const key = `${base.uuid}:${lit}`;
  let m = windowCache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (!m) {
    const b = base as THREE.MeshStandardMaterial;
    const map = (src: THREE.Texture) => { const t = b.map!.clone(); t.source = src.source; t.needsUpdate = true; return t; };
    m = b.clone();
    m.map = map(lit ? tex.lit : tex.dark);
    if (lit) { m.emissiveMap = map(tex.glow); m.emissive.set("#FFFFFF"); m.emissiveIntensity = 0.55; }
    windowCache.set(key, m);
  }
  return m;
}

const FOOTPRINT = 2.7; // cạnh lớn nhất của nhà trên một lô 3,6

function PlaceModel({ lot }: { lot: Lot }) {
  const pick = modelOf(lot as Lot & { kind: Exclude<Lot["kind"], "listed"> });
  const { parts, size } = useModel(pick.kit, pick.node);
  const material = useSkin(parts[0].material, pick.skin);
  const s = FOOTPRINT / Math.max(size.x, size.z);
  useShadowDirty([parts, material]);
  return (
    <group scale={s}>
      {parts.map((p, i) => (
        // nhà gồm nhiều lưới (thân, mái, cửa) dùng chung một vật liệu colormap: đổi màu cho tất cả
        <mesh key={i} geometry={p.geometry} material={p.material === parts[0].material ? material : p.material} matrix={p.matrix} matrixAutoUpdate={false} castShadow receiveShadow />
      ))}
    </group>
  );
}

/** Một model vẽ nhiều lần trong một lượt (cây, hoa, đèn). */
/** Một model vẽ nhiều lần trong một lượt (cây, hoa, đèn). recolor: tên vật liệu -> màu mới. */
function Instanced({ kit, name, at, shadow = true, recolor }: {
  kit: string; name: string; at: THREE.Matrix4[]; shadow?: boolean; recolor?: Record<string, string>;
}) {
  const { parts } = useModel(kit, name);
  return <>{parts.map((p, i) => <InstancedPart key={i} part={p} at={at} shadow={shadow} material={tinted(p.material, recolor?.[p.material.name])} />)}</>;
}

const tintCache = new Map<string, THREE.Material>();
function tinted(base: THREE.Material, color?: string): THREE.Material {
  if (!color) return base;
  const key = `${base.uuid}:${color}`;
  let m = tintCache.get(key);
  if (!m) { m = base.clone(); (m as THREE.MeshStandardMaterial).color.set(color); tintCache.set(key, m); }
  return m;
}

function InstancedPart({ part, at, shadow, material }: { part: Part; at: THREE.Matrix4[]; shadow: boolean; material: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current; if (!m) return;
    const x = new THREE.Matrix4();
    at.forEach((a, i) => m.setMatrixAt(i, x.multiplyMatrices(a, part.matrix)));
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [at, part]);
  if (!at.length) return null;
  return <instancedMesh key={at.length} ref={ref} args={[part.geometry, material, at.length]} castShadow={shadow} receiveShadow raycast={() => null} />;
}

const place = (x: number, y: number, z: number, s: number, ry = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s));

const FOREST = ["tree_default", "tree_oak", "tree_fat", "tree_detailed", "tree_pineRoundA", "tree_pineRoundC"];
const SHRUBS = ["plant_bushSmall", "plant_bush", "flower_yellowA", "flower_purpleA", "flower_redA", "grass"];

/** Cảnh quanh nhà: sân cỏ, bụi hoa sau nhà, đèn đường góc khối, rừng cây viền phố. Chỉ trang trí, không mang thông tin. */
const Decor = memo(function Decor({ city }: { city: City }) {
  const d = useMemo(() => {
    const r = rng(0.137);
    const forest = new Map<string, THREE.Matrix4[]>(FOREST.map((n) => [n, []]));
    const shrubs = new Map<string, THREE.Matrix4[]>(SHRUBS.map((n) => [n, []]));
    const yards: THREE.Matrix4[] = [], lamps: THREE.Matrix4[] = [];
    for (const l of city.lots) {
      if (l.kind === "listed") continue;
      yards.push(new THREE.Matrix4().makeTranslation(l.x, 0.3, l.z));
      const rr = rng(l.seed * 0.3 + 0.2);
      // góc sau-trái và sau-phải; góc trước-phải là chỗ cây mai
      for (const [dx, dz] of [[-1.45, -1.45], [1.45, -1.45], [-1.45, 1.4]]) {
        const n = SHRUBS[Math.floor(rr() * SHRUBS.length)];
        shrubs.get(n)!.push(place(l.x + dx + (rr() - 0.5) * 0.3, 0.34, l.z + dz + (rr() - 0.5) * 0.3, 2.4 + rr() * 1.2, rr() * 6));
      }
    }
    for (const b of city.blocks) {
      for (const [x, z] of [[b.x - 0.55, b.z - 0.55], [b.x + b.w + 0.55, b.z - 0.55], [b.x - 0.55, b.z + b.d + 0.55], [b.x + b.w + 0.55, b.z + b.d + 0.55]]) {
        lamps.push(place(x, 0.06, z, 3.2, Math.atan2(b.x + b.w / 2 - x, b.z + b.d / 2 - z)));
      }
    }
    // rừng: dải cây quanh phố, dày dần ra ngoài
    const xs = city.blocks.flatMap((b) => [b.x, b.x + b.w]), zs = city.blocks.flatMap((b) => [b.z, b.z + b.d]);
    const x0 = Math.min(...xs) - 4, x1 = Math.max(...xs) + 4, z0 = Math.min(...zs) - 4, z1 = Math.max(...zs) + 4;
    for (let x = x0 - 26; x < x1 + 26; x += 2.6) {
      for (let z = z0 - 26; z < z1 + 26; z += 2.6) {
        const out = Math.max(x0 - x, x - x1, z0 - z, z - z1); // khoảng cách ra ngoài mép phố
        // trong phố: chỉ trồng ở bãi cỏ trống, cách đường
        const onRoad = city.blocks.some((b) => x > b.x - ROAD - 1.4 && x < b.x + b.w + ROAD + 1.4 && z > b.z - ROAD - 1.4 && z < b.z + b.d + ROAD + 1.4);
        if (out < 0 ? onRoad || r() > 0.4 : r() > Math.min(0.85, 0.25 + out / 14)) continue;
        const n = FOREST[Math.floor(r() * FOREST.length)];
        forest.get(n)!.push(place(x + (r() - 0.5) * 2, 0, z + (r() - 0.5) * 2, 2.2 + r() * 1.6, r() * 6));
      }
    }
    return { forest, shrubs, yards, lamps };
  }, [city]);
  const yardRef = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = yardRef.current; if (!m) return;
    d.yards.forEach((a, i) => m.setMatrixAt(i, a));
    m.instanceMatrix.needsUpdate = true;
  }, [d]);
  useShadowDirty([d]);
  return (
    <group>
      {d.yards.length > 0 && (
        <instancedMesh ref={yardRef} args={[undefined, undefined, d.yards.length]} receiveShadow raycast={() => null} frustumCulled={false}>
          <boxGeometry args={[3.3, 0.05, 3.3]} />
          <meshStandardMaterial color="#A7D77B" roughness={1} />
        </instancedMesh>
      )}
      {[...d.forest].map(([n, at]) => <Instanced key={n} kit="nature" name={n} at={at} />)}
      {[...d.shrubs].map(([n, at]) => <Instanced key={n} kit="nature" name={n} at={at} shadow={false} />)}
      <Instanced kit="roads" name="light-square" at={d.lamps} />
    </group>
  );
});

/** Cánh mai bung ra khi bấm chọn một nhà. */
function Burst({ city, selectedId, reduced }: { city: City; selectedId: string | null; reduced: boolean }) {
  const N = 26;
  const ref = useRef<THREE.InstancedMesh>(null);
  const start = useRef(-1);
  const origin = useRef(new THREE.Vector3());
  const dirs = useMemo(() => {
    const r = rng(0.77);
    return Array.from({ length: N }, () => ({ a: r() * Math.PI * 2, up: 3 + r() * 3, out: 1.5 + r() * 2.2, spin: r() * 10 }));
  }, []);
  const { invalidate } = useThree();
  useLayoutEffect(() => {
    // ẩn hết cánh lúc đầu (ma trận mặc định là đơn vị: sẽ hiện ở gốc toạ độ)
    const m = ref.current; if (!m) return;
    tmp.position.set(0, -50, 0); tmp.scale.setScalar(0); tmp.updateMatrix();
    for (let i = 0; i < N; i++) m.setMatrixAt(i, tmp.matrix);
    m.instanceMatrix.needsUpdate = true;
  }, []);
  useEffect(() => {
    const l = city.lots.find((x) => x.id === selectedId);
    if (!l || reduced) return;
    origin.current.set(l.x, lotTop(l) + 0.3, l.z);
    start.current = -2;
    invalidate();
  }, [selectedId, city, reduced, invalidate]);
  useFrame(({ clock }) => {
    const m = ref.current; if (!m || start.current === -1) return;
    if (start.current === -2) start.current = clock.elapsedTime;
    const t = clock.elapsedTime - start.current, life = 0.9;
    dirs.forEach((p, i) => {
      const k = Math.min(t / life, 1);
      tmp.position.set(
        origin.current.x + Math.cos(p.a) * p.out * t,
        origin.current.y + p.up * t - 6 * t * t,
        origin.current.z + Math.sin(p.a) * p.out * t);
      tmp.rotation.set(p.spin * t, p.spin * 0.7 * t, p.a);
      tmp.scale.setScalar(t >= life ? 0 : 1 - k * k);
      tmp.updateMatrix();
      m.setMatrixAt(i, tmp.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    if (t < life) invalidate(); else start.current = -1;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, N]} frustumCulled={false} raycast={() => null}>
      <planeGeometry args={[0.24, 0.16]} />
      <meshStandardMaterial color="#FFC52E" emissive="#FFB300" emissiveIntensity={0.35} side={THREE.DoubleSide} />
    </instancedMesh>
  );
}
