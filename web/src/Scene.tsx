// Phố 3D. Thông tin chỉ nằm ở ngôi nhà và cây mai trước cửa; đèn lồng, mặt đường chỉ là cảnh.
import { CameraControls, Html } from "@react-three/drei";
import { Canvas, type ThreeEvent, useFrame } from "@react-three/fiber";
import { memo, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { type City, type Lot, houseShape } from "./city";
import { latestFinancials } from "./data";
import { LAYERS } from "./text";

interface Props {
  city: City;
  selectedId: string | null;
  hoveredId: string | null;
  dimmed: Set<string> | null;
  reduced: boolean;
  overview: number;
  lit: boolean; // đã hiểu đủ 6 khái niệm ở màn Học: đèn lồng Phố niêm yết sáng
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}

export default function Scene(props: Props) {
  const { city, reduced } = props;
  const narrow = innerWidth <= 760;
  return (
    <Canvas
      shadows
      dpr={[1, narrow ? 1.5 : 2]}
      // Chỉ vẽ khi có thay đổi (camera, chọn nhà); cánh mai rơi tự xin vẽ tiếp. Phố đứng yên không tốn GPU.
      frameloop="demand"
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      // bắt đầu cao và xa, camera hạ xuống toàn cảnh khi mở trang
      camera={{ fov: 32, near: 0.5, far: 900, position: reduced ? [city.size * 0.6, city.size * 0.7, city.size * 0.8] : [city.size * 0.2, city.size * 2.2, city.size * 1.6] }}
      onPointerMissed={() => props.onHover(null)}
    >
      <fog attach="fog" args={["#F4E9D2", city.size * 1.7, city.size * 3.6]} />
      <hemisphereLight args={["#FFF5DD", "#CDBDF6", 1.1]} />
      <directionalLight
        position={[city.size * 0.35, city.size * 0.8, city.size * 0.25]}
        intensity={1.7}
        color="#FFF1D0"
        castShadow
        shadow-mapSize={narrow ? [1024, 1024] : [2048, 2048]}
        shadow-bias={-0.0004}
        shadow-camera-left={-city.size * 0.7}
        shadow-camera-right={city.size * 0.7}
        shadow-camera-top={city.size * 0.7}
        shadow-camera-bottom={-city.size * 0.7}
        shadow-camera-far={city.size * 3}
      />
      <Camera {...props} />
      <Ground city={city} labels={!props.selectedId} />
      {city.lots.map((l) => (
        <House
          key={l.id}
          lot={l}
          selected={l.id === props.selectedId}
          hovered={l.id === props.hoveredId}
          dim={props.dimmed ? !props.dimmed.has(l.id) : false}
          onSelect={props.onSelect}
          onHover={props.onHover}
        />
      ))}
      <Trees lots={city.lots} reduced={reduced} />
      <Fog lots={city.lots} />
      <Lanterns city={city} lit={props.lit} />
    </Canvas>
  );
}

function Camera({ city, selectedId, overview, reduced }: Props) {
  const ref = useRef<CameraControls>(null);
  const box = useMemo(() => {
    const b = new THREE.Box3();
    for (const k of city.blocks) b.expandByPoint(new THREE.Vector3(k.x, 0, k.z)).expandByPoint(new THREE.Vector3(k.x + k.w, 2.5, k.z + k.d));
    return b;
  }, [city]);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    c.setFocalOffset(0, 0, 0, !reduced);
    c.rotateTo(0.55, 0.88, !reduced);
    // điện thoại dọc: khít theo khối cầu bao phố để không hụt hai bên
    if (innerWidth <= 760) c.fitToSphere(box.getBoundingSphere(new THREE.Sphere()), !reduced);
    else c.fitToBox(box, !reduced, { paddingTop: 6, paddingBottom: 2, paddingLeft: 1, paddingRight: 1 });
  }, [overview, box, reduced]);
  useEffect(() => {
    const c = ref.current, l = city.lots.find((x) => x.id === selectedId);
    if (!c || !l) return;
    const h = l.entity?.financials?.length ? houseShape(l.entity).height + 1 : 2.5;
    const narrow = innerWidth <= 760;
    const off = new THREE.Vector3(16, 17, 25).multiplyScalar(Math.max(1, h / 4.5) * (narrow ? 1.25 : 1)), d = off.length();
    c.setLookAt(l.x + off.x, h / 2 + off.y, l.z + off.z, l.x, h / 2, l.z, !reduced);
    // Thẻ che bên phải (máy tính) hoặc nửa dưới (điện thoại): dời khung nhìn để nhà nằm giữa phần còn thấy.
    const W = innerWidth, H = innerHeight, cam = c.camera as THREE.PerspectiveCamera;
    const viewH = 2 * d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), viewW = viewH * (W / H);
    if (!narrow) c.setFocalOffset(((Math.min(430, W - 32) + 16) / 2 / W) * viewW, 0, 0, !reduced);
    // camera-controls đảo trục y (dương = khung nhìn đi xuống); đưa nhà vào giữa thanh trên (~200px) và mép thẻ (60% dưới)
    else c.setFocalOffset(0, ((H / 2 - (200 + H * 0.4) / 2) / H) * viewH, 0, !reduced);
  }, [selectedId, city, reduced]);
  return (
    <CameraControls
      ref={ref}
      makeDefault
      minDistance={7}
      maxDistance={city.size * 2}
      minPolarAngle={0.3}
      maxPolarAngle={1.2}
      smoothTime={reduced ? 0 : 0.5}
      dollyToCursor
    />
  );
}

const Ground = memo(function Ground({ city, labels }: { city: City; labels: boolean }) {
  // mặt đường: một tấm phủ quanh mọi khối, khe giữa các khối thành phố
  const road = useMemo(() => {
    const x0 = Math.min(...city.blocks.map((b) => b.x)) - 2.4, x1 = Math.max(...city.blocks.map((b) => b.x + b.w)) + 2.4;
    const z0 = Math.min(...city.blocks.map((b) => b.z)) - 2.4, z1 = Math.max(...city.blocks.map((b) => b.z + b.d)) + 2.4;
    return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 };
  }, [city]);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.02} receiveShadow>
        <planeGeometry args={[city.size * 12, city.size * 12]} />
        <meshStandardMaterial color="#E2D2B2" roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[road.x, -0.005, road.z]} receiveShadow>
        <planeGeometry args={[road.w, road.d]} />
        <meshStandardMaterial color="#B9AEA6" roughness={1} />
      </mesh>
      {city.blocks.map((b) => (
        <group key={b.name}>
          <mesh position={[b.x + b.w / 2, 0.08, b.z + b.d / 2]} receiveShadow>
            <boxGeometry args={[b.w, 0.16, b.d]} />
            <meshStandardMaterial color={b.listed ? "#FFF0BF" : "#FBF6EA"} roughness={0.95} />
          </mesh>
          {labels && <Html position={[b.x + 0.4, 0.2, b.z - 0.5]} className="district-label" zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}>
            {b.name}
          </Html>}
        </group>
      ))}
    </group>
  );
});

const House = memo(function House({ lot, selected, hovered, dim, onSelect, onHover }: {
  lot: Lot; selected: boolean; hovered: boolean; dim: boolean;
  onSelect: (id: string) => void; onHover: (id: string | null) => void;
}) {
  const full = lot.entity && latestFinancials(lot.entity) ? houseShape(lot.entity) : null;
  const top = full ? full.foundation + full.height + 0.6 : lot.kind === "language_center" ? 3.2 : 2.4;
  const on = {
    onClick: (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (e.delta < 6) onSelect(lot.id); },
    onPointerOver: (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); onHover(lot.id); document.body.style.cursor = "pointer"; },
    onPointerOut: () => { onHover(null); document.body.style.cursor = ""; },
  };
  return (
    <group position={[lot.x, 0.16, lot.z]} {...on}>
      <group scale={dim ? 0.82 : 1}>
        {full ? <FullHouse shape={full} /> : <FogHouse kind={lot.kind} />}
      </group>
      {(selected || hovered) && (
        <mesh rotation-x={-Math.PI / 2} position-y={0.02}>
          <ringGeometry args={[full ? 2.3 : 1.85, full ? 2.55 : 2.05, 48]} />
          <meshBasicMaterial color={selected ? "#6D4BE5" : "#B7A4F5"} />
        </mesh>
      )}
      {(selected || hovered) && (
        <Html position={[0, top + 0.4, 0]} center className="house-label" zIndexRange={[20, 10]} style={{ pointerEvents: "none" }}>
          {lot.name}
        </Html>
      )}
    </group>
  );
});

const WINDOW_ON = new THREE.MeshStandardMaterial({ color: "#FFE9A8", emissive: "#FFC94A", emissiveIntensity: 0.9 });
const WINDOW_OFF = new THREE.MeshStandardMaterial({ color: "#4A3F66", roughness: 0.6 });

export function FullHouse({ shape }: { shape: ReturnType<typeof houseShape> }) {
  const W = 2.7;
  let y = shape.foundation;
  const layers = LAYERS.map((l) => {
    const h = shape.height * shape.shares[l.key];
    const at = y; y += h;
    return h > 0.03 ? { ...l, h, at } : null;
  }).filter(Boolean) as ((typeof LAYERS)[number] & { h: number; at: number })[];
  const top = shape.foundation + shape.height;
  const rows: number[] = [];
  for (let wy = shape.foundation + 0.7; wy < top - 0.4; wy += 0.95) rows.push(wy);
  const lampOn = shape.profit > 0;
  return (
    <group>
      <mesh position-y={shape.foundation / 2} castShadow receiveShadow>
        <boxGeometry args={[W + 0.6, shape.foundation, W + 0.6]} />
        <meshStandardMaterial color="#A8957A" roughness={1} />
      </mesh>
      {shape.cracked && [[-0.7, 0.35, 0.5], [-0.25, 0.55, -0.6], [0.25, 0.4, 0.55]].map(([x, yy, r], i) => (
        <mesh key={i} position={[x, shape.foundation * yy, (W + 0.6) / 2 + 0.01]} rotation-z={r}>
          <boxGeometry args={[0.55, 0.06, 0.02]} />
          <meshBasicMaterial color="#3B2E2A" />
        </mesh>
      ))}
      {layers.map((l) => (
        <mesh key={l.key} position-y={l.at + l.h / 2} castShadow receiveShadow>
          <boxGeometry args={[W, l.h, W]} />
          <meshStandardMaterial color={l.color} roughness={0.85} />
        </mesh>
      ))}
      {rows.map((wy) => (
        <mesh key={wy} position={[0, wy, W / 2 + 0.02]} material={shape.cashIn ? WINDOW_ON : WINDOW_OFF}>
          <boxGeometry args={[W * 0.74, 0.32, 0.04]} />
        </mesh>
      ))}
      <mesh position-y={top + 0.09} castShadow>
        <boxGeometry args={[W + 0.25, 0.18, W + 0.25]} />
        <meshStandardMaterial color="#3B2E5A" roughness={0.7} />
      </mesh>
      <mesh position-y={top + 0.5}>
        <sphereGeometry args={[0.3, 20, 14]} />
        {lampOn
          ? <meshStandardMaterial color="#FFE27A" emissive="#FFC52E" emissiveIntensity={Math.min(3.2, 0.9 + shape.margin * 14)} toneMapped={false} />
          : <meshStandardMaterial color="#8C86A0" roughness={0.9} />}
      </mesh>
    </group>
  );
}

const INK = "#4B3C78";

function FogHouse({ kind }: { kind: Lot["kind"] }) {
  const door = (z: number) => (
    <mesh position={[0, 0.42, z]}>
      <boxGeometry args={[0.5, 0.84, 0.06]} />
      <meshStandardMaterial color={INK} />
    </mesh>
  );
  if (kind === "gym") return (
    <group>
      <mesh position-y={0.75} castShadow receiveShadow><boxGeometry args={[2.7, 1.5, 2.1]} /><meshStandardMaterial color="#BFD5F2" roughness={0.9} /></mesh>
      <mesh position-y={1.58} castShadow><boxGeometry args={[2.9, 0.16, 2.3]} /><meshStandardMaterial color={INK} /></mesh>
      <mesh position-y={1.9} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.05, 0.05, 1.2, 8]} /><meshStandardMaterial color="#3B2E5A" /></mesh>
      {[-0.55, 0.55].map((x) => <mesh key={x} position={[x, 1.9, 0]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.24, 0.24, 0.14, 16]} /><meshStandardMaterial color="#3B2E5A" /></mesh>)}
      {door(1.06)}
    </group>
  );
  if (kind === "beauty_spa") return (
    <group>
      <mesh position-y={0.75} castShadow receiveShadow><cylinderGeometry args={[1.15, 1.2, 1.5, 28]} /><meshStandardMaterial color="#FFD9E4" roughness={0.9} /></mesh>
      <mesh position-y={1.5} castShadow><sphereGeometry args={[1.2, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#F5B4C8" roughness={0.8} /></mesh>
      <mesh position-y={2.75}><sphereGeometry args={[0.12, 12, 8]} /><meshStandardMaterial color="#FFD13F" /></mesh>
      {door(1.16)}
    </group>
  );
  return (
    <group>
      <mesh position-y={1} castShadow receiveShadow><boxGeometry args={[2.2, 2, 2.2]} /><meshStandardMaterial color={kind === "language_center" ? "#FCE6C4" : "#E8E1F5"} roughness={0.9} /></mesh>
      <mesh position-y={2.5} rotation-y={Math.PI / 4} castShadow><coneGeometry args={[1.78, 1, 4]} /><meshStandardMaterial color="#6D4BE5" roughness={0.75} flatShading /></mesh>
      {door(1.11)}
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
const Trees = memo(function Trees({ lots, reduced }: { lots: Lot[]; reduced: boolean }) {
  const trunk = useRef<THREE.InstancedMesh>(null);
  const bloom = useRef<THREE.InstancedMesh>(null);
  const fall = useRef<THREE.InstancedMesh>(null);
  const built = useMemo(() => {
    const trunks: THREE.Matrix4[] = [];
    const blooms: { m: THREE.Matrix4; c: string }[] = [];
    const petals: { x: number; z: number; top: number; phase: number; speed: number; sway: number }[] = [];
    const m = (p: number[], s: number[], rz = 0, ry = 0) =>
      new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, rz)), new THREE.Vector3(...s));
    for (const l of lots) {
      const r = rng(l.seed);
      const [tx, tz] = treeSpot(l);
      const base = 0.16;
      trunks.push(m([tx, base + 0.55, tz], [0.09, 1.1, 0.09], (r() - 0.5) * 0.15));
      trunks.push(m([tx - 0.2, base + 1.05, tz], [0.05, 0.62, 0.05], 0.75, r()));
      trunks.push(m([tx + 0.2, base + 1.0, tz + 0.04], [0.05, 0.58, 0.05], -0.8, r()));
      const crown = (n: number, colors: string[], size: [number, number]) => {
        for (let i = 0; i < n; i++) {
          const a = r() * Math.PI * 2, u = r() * 2 - 1, k = Math.cbrt(r());
          const s = size[0] + r() * (size[1] - size[0]);
          blooms.push({
            m: m([tx + Math.cos(a) * Math.sqrt(1 - u * u) * 0.62 * k, base + 1.5 + u * 0.42 * k, tz + Math.sin(a) * Math.sqrt(1 - u * u) * 0.62 * k], [s, s, s], r() * 3, r() * 3),
            c: colors[Math.floor(r() * colors.length)],
          });
        }
      };
      if (l.level === "green") {
        crown(30, ["#FFD13F", "#FFC52E", "#FFE27A", "#FFD13F"], [0.1, 0.15]);
        crown(7, ["#7FB069", "#93C17A"], [0.06, 0.09]);
      } else if (l.level === "yellow") {
        crown(18, ["#8DBF5A", "#A8CF6E", "#7FB069"], [0.06, 0.09]);
        crown(5, ["#FFE27A"], [0.07, 0.09]);
      } else {
        crown(3, ["#D9A441"], [0.07, 0.09]);
        for (let i = 0; i < 7; i++) {
          const a = r() * Math.PI * 2, d = 0.3 + r() * 0.7;
          blooms.push({ m: m([tx + Math.cos(a) * d, base + 0.02, tz + Math.sin(a) * d], [0.1, 0.02, 0.08], 0, r() * 3), c: "#E8B04A" });
        }
        for (let i = 0; i < 6; i++) petals.push({ x: tx + (r() - 0.5) * 1.2, z: tz + (r() - 0.5) * 1.2, top: base + 1.7, phase: r(), speed: 0.12 + r() * 0.1, sway: r() * 6 });
      }
    }
    return { trunks, blooms, petals };
  }, [lots]);

  useLayoutEffect(() => {
    const t = trunk.current, b = bloom.current, f = fall.current;
    if (!t || !b || !f) return;
    built.trunks.forEach((m, i) => t.setMatrixAt(i, m));
    t.instanceMatrix.needsUpdate = true;
    const c = new THREE.Color();
    built.blooms.forEach((x, i) => { b.setMatrixAt(i, x.m); b.setColorAt(i, c.set(x.c)); });
    b.instanceMatrix.needsUpdate = true;
    if (b.instanceColor) b.instanceColor.needsUpdate = true;
    placePetals(f, built.petals, reduced ? 0.37 : 0);
  }, [built, reduced]);

  useFrame(({ clock, invalidate }) => {
    if (reduced || !fall.current || !built.petals.length) return;
    placePetals(fall.current, built.petals, clock.elapsedTime);
    invalidate();
  });

  return (
    <group>
      <instancedMesh ref={trunk} args={[undefined, undefined, built.trunks.length]} castShadow frustumCulled={false} raycast={() => null}>
        <cylinderGeometry args={[1, 1.2, 1, 6]} />
        <meshStandardMaterial color="#7A4A2A" roughness={1} />
      </instancedMesh>
      <instancedMesh ref={bloom} args={[undefined, undefined, built.blooms.length]} castShadow frustumCulled={false} raycast={() => null}>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial roughness={0.7} flatShading />
      </instancedMesh>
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
          new THREE.Vector3(l.x + Math.cos(a) * d, 0.35 + r() * 1.1, l.z + Math.sin(a) * d),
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
      <meshStandardMaterial color="#FFFFFF" transparent opacity={0.55} depthWrite={false} roughness={1} />
    </instancedMesh>
  );
});

/** Đèn lồng quanh Phố niêm yết: chỉ trang trí ngày Tết. */
const Lanterns = memo(function Lanterns({ city, lit }: { city: City; lit: boolean }) {
  const lamp = useRef<THREE.InstancedMesh>(null);
  const pole = useRef<THREE.InstancedMesh>(null);
  const spots = useMemo(() => {
    const out: [number, number][] = [];
    for (const b of city.blocks.filter((x) => x.listed)) {
      for (let x = b.x + 1; x <= b.x + b.w - 0.5; x += 5.2) { out.push([x, b.z - 0.9], [x, b.z + b.d + 0.9]); }
    }
    return out;
  }, [city]);
  useLayoutEffect(() => {
    spots.forEach(([x, z], i) => {
      tmp.position.set(x, 2.3, z); tmp.rotation.set(0, 0, 0); tmp.scale.set(0.3, 0.38, 0.3); tmp.updateMatrix(); lamp.current?.setMatrixAt(i, tmp.matrix);
      tmp.position.set(x, 1.05, z); tmp.scale.set(0.04, 2.1, 0.04); tmp.updateMatrix(); pole.current?.setMatrixAt(i, tmp.matrix);
    });
    if (lamp.current) lamp.current.instanceMatrix.needsUpdate = true;
    if (pole.current) pole.current.instanceMatrix.needsUpdate = true;
  }, [spots]);
  if (!spots.length) return null;
  return (
    <group>
      <instancedMesh ref={lamp} args={[undefined, undefined, spots.length]} frustumCulled={false} raycast={() => null}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshStandardMaterial color="#D8342F" emissive={lit ? "#FF6A3D" : "#B0201C"} emissiveIntensity={lit ? 1.8 : 0.35} roughness={0.6} />
      </instancedMesh>
      <instancedMesh ref={pole} args={[undefined, undefined, spots.length]} frustumCulled={false} raycast={() => null}>
        <cylinderGeometry args={[1, 1, 1, 6]} />
        <meshStandardMaterial color="#5A4636" />
      </instancedMesh>
    </group>
  );
});
