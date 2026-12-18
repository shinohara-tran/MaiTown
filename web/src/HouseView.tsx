// Một hoặc hai ngôi nhà đứng riêng, xoay chậm: dùng cho màn Học.
import { OrbitControls } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useEffect } from "react";
import type { houseShape } from "./city";
import { FullHouse } from "./Scene";

type Shape = ReturnType<typeof houseShape>;

export default function HouseView({ shapes, reduced }: { shapes: Shape[]; reduced: boolean }) {
  const top = Math.max(...shapes.map((s) => s.foundation + s.height));
  const gap = 4.6;
  return (
    <Canvas shadows dpr={[1, 2]} frameloop={reduced ? "demand" : "always"} camera={{ fov: 30 }}>
      <Frame top={top} />
      <hemisphereLight args={["#FFF5DD", "#CDBDF6", 1.1]} />
      <directionalLight position={[8, 16, 6]} intensity={1.6} color="#FFF1D0" castShadow shadow-mapSize={[1024, 1024]} />
      {/* nhà dùng model tải riêng: chưa tải xong thì nền vẫn hiện */}
      <Suspense fallback={null}>
        {shapes.map((s, i) => (
          <group key={i} position={[(i - (shapes.length - 1) / 2) * gap, 0, 0]}>
            <FullHouse shape={s} />
          </group>
        ))}
      </Suspense>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[shapes.length * 3.6, 48]} />
        <meshStandardMaterial color="#F6EEDC" roughness={1} />
      </mesh>
      <OrbitControls target={[0, top / 2, 0]} autoRotate={!reduced} autoRotateSpeed={0.8} enableZoom={false} enablePan={false}
        minPolarAngle={0.5} maxPolarAngle={1.35} />
    </Canvas>
  );
}

/** Đặt lại camera theo chiều cao nhà mỗi câu, giữ nguyên một canvas (mỗi canvas mới tốn một WebGL context). */
function Frame({ top }: { top: number }) {
  const { camera, invalidate } = useThree();
  useEffect(() => { camera.position.set(top * 1.1 + 6, top * 0.75 + 3, top * 1.5 + 9); invalidate(); }, [top, camera, invalidate]);
  return null;
}
