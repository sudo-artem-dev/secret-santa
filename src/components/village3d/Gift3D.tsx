"use client";
import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF, Sparkles, ContactShadows } from "@react-three/drei";
import * as THREE from "three";

/** Cadeau Kenney (present-a-cube, CC0) : son couvercle (nœud "lid") s'envole quand open passe à true */
function Present({ open, onOpened }: { open: boolean; onOpened: () => void }) {
  const { scene } = useGLTF("/models/holiday/present-a-cube.glb");
  const obj = useMemo(() => scene.clone(true), [scene]);
  const box = useRef<THREE.Group>(null);
  const t = useRef(0);
  const done = useRef(false);
  useFrame((state, dt) => {
    if (!box.current) return;
    if (!open) {
      // petit tremblement d'impatience
      box.current.rotation.z = Math.sin(state.clock.elapsedTime * 9) * 0.04 * (Math.sin(state.clock.elapsedTime * 1.3) > 0.4 ? 1 : 0);
      box.current.rotation.y += dt * 0.4;
      return;
    }
    t.current += dt;
    box.current.rotation.z = 0;
    const lid = box.current.getObjectByName("lid");
    if (lid) {
      lid.position.y = 0.3 + Math.min(t.current * 1.6, 1.2);
      lid.rotation.x = Math.min(t.current * 2.2, 1.1);
      lid.position.z = Math.min(t.current * 0.6, 0.4);
    }
    if (t.current > 0.7 && !done.current) { done.current = true; onOpened(); }
  });
  return <group ref={box} scale={3.2} position={[0, -0.7, 0]}><primitive object={obj} /></group>;
}

export default function Gift3D({ open, onOpened }: { open: boolean; onOpened: () => void }) {
  return (
    <Canvas dpr={[1, 2]} camera={{ position: [0, 1.4, 4.2], fov: 40 }} style={{ background: "transparent" }}>
      <hemisphereLight args={["#FFF8E7", "#C9A578", 1.1]} />
      <directionalLight position={[3, 5, 4]} intensity={1.5} />
      <Suspense fallback={null}>
        <Present open={open} onOpened={onOpened} />
      </Suspense>
      {open && <Sparkles count={60} scale={[3, 3, 3]} position={[0, 0.8, 0]} size={6} color="#D4A017" speed={1.2} />}
      <ContactShadows position={[0, -0.7, 0]} opacity={0.35} scale={5} blur={2.5} />
    </Canvas>
  );
}

useGLTF.preload("/models/holiday/present-a-cube.glb");
