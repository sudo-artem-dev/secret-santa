"use client";
import { Suspense, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls, Html, ContactShadows, Sparkles, useGLTF, Clone } from "@react-three/drei";
import * as THREE from "three";

/*
 * Village 3D — modèles « Holiday Kit » de Kenney (CC0, https://kenney.nl/assets/holiday-kit),
 * assemblés en code (cabanes modulaires). Voir public/models/holiday/LICENSE-kenney.txt et CREDITS.md.
 */

export type Spot3D = { href: string; title: string; sub: string; hot?: boolean };
export type VillageSpots = { maison: Spot3D; sapin: Spot3D; escape: Spot3D; poste: Spot3D };

const C = { rouge: "#B3122E", or: "#D4A017", nuit: "#0B1D3A", kraft: "#C9A578" };
const M = (name: string) => `/models/holiday/${name}.glb`;

const MODELS = [
  "cabin-wall", "cabin-corner", "cabin-doorway", "cabin-window-a", "cabin-window-b", "cabin-wall-wreath",
  "cabin-wall-roof", "cabin-roof-snow", "cabin-roof-snow-chimney", "cabin-door-rotate",
  "tree-decorated-snow", "tree-snow-a", "tree-snow-b", "tree-snow-c", "snowman-hat", "reindeer", "sled",
  "present-a-cube", "present-b-round", "present-a-rectangle", "lantern", "lights-colored", "rocks-medium", "snow-pile", "bench",
] as const;
type ModelName = (typeof MODELS)[number];

/** Instance d'un modèle GLB (le scene graph est partagé, Clone duplique sans recharger) */
function Model({ name, ...props }: { name: ModelName } & React.ComponentProps<"group">) {
  const { scene } = useGLTF(M(name));
  useMemo(() => scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } }), [scene]);
  return <group {...props}><Clone object={scene} /></group>;
}

/* ---------- Cabane modulaire 2 × 1 ---------- */
// Une pièce de mur occupe le bord +z d'une case de 1 × 1 ; une rotation Y l'oriente sur les autres côtés.
const R = { front: 0, right: Math.PI / 2, back: Math.PI, left: -Math.PI / 2 };

function Cabin({ front, chimney = false }: { front: [ModelName, ModelName]; chimney?: boolean }) {
  const cells = [-0.5, 0.5];
  return (
    <group>
      {cells.map((x, i) => (
        <group key={x} position={[x, 0, 0]}>
          <Model name={front[i]} rotation={[0, R.front, 0]} />
          <Model name={i === 0 ? "cabin-window-b" : "cabin-wall"} rotation={[0, R.back, 0]} />
          <Model name={i === 0 ? "cabin-window-a" : "cabin-window-a"} rotation={[0, i === 0 ? R.left : R.right, 0]} />
          {/* pignons */}
          <Model name="cabin-wall-roof" position={[0, 1, 0]} rotation={[0, i === 0 ? R.left : R.right, 0]} />
          {/* coins */}
          <Model name="cabin-corner" rotation={[0, i === 0 ? R.front : R.right, 0]} />
          <Model name="cabin-corner" rotation={[0, i === 0 ? R.left : R.back, 0]} />
          {/* toit (faîtage au centre) */}
          <Model name={chimney && i === 1 ? "cabin-roof-snow-chimney" : "cabin-roof-snow"} position={[0, 1, 0]} rotation={[0, i === 0 ? Math.PI : 0, 0]} />
        </group>
      ))}
    </group>
  );
}

/* ---------- Bâtiment cliquable ---------- */

function Building({ position, rotation = 0, scale = 1, spot, children }: {
  position: [number, number, number]; rotation?: number; scale?: number; spot: Spot3D; children: React.ReactNode;
}) {
  const router = useRouter();
  const ref = useRef<THREE.Group>(null);
  const [hover, setHover] = useState(false);
  useFrame((state, dt) => {
    if (!ref.current) return;
    const s = THREE.MathUtils.damp(ref.current.scale.x, (hover ? 1.06 : 1) * scale, 8, dt);
    ref.current.scale.setScalar(s);
    ref.current.position.y = spot.hot ? Math.abs(Math.sin(state.clock.elapsedTime * 2.2)) * 0.08 : 0;
  });
  const go = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); router.push(spot.href); };
  return (
    <group position={position}>
      <group ref={ref} rotation={[0, rotation, 0]} scale={scale} onClick={go}
        onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = "pointer"; }}
        onPointerOut={() => { setHover(false); document.body.style.cursor = ""; }}>
        {children}
      </group>
      {spot.hot && <Sparkles count={30} scale={[3, 3, 3]} position={[0, 1.5, 0]} size={5} color={C.or} speed={0.6} />}
    </group>
  );
}

/** Le grand sapin (modèle Kenney) + une boule lumineuse par membre, allumée quand l'énigme est résolue */
function GrandSapin({ total, lit }: { total: number; lit: number }) {
  const H = 2.29, R0 = 0.66; // dimensions du modèle tree-decorated-snow
  const balls = useMemo(() => {
    const n = Math.max(total, 1);
    return Array.from({ length: n }, (_, i) => {
      const y = 0.45 + (i / n) * 1.45;
      const r = R0 * (1 - y / H) + 0.04;
      const a = i * 2.39996;
      return [Math.cos(a) * r, y, Math.sin(a) * r] as [number, number, number];
    });
  }, [total]);
  return (
    <group>
      <Model name="tree-decorated-snow" />
      {balls.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.065, 12, 12]} />
          <meshStandardMaterial color={i < lit ? "#F1CF6A" : "#5a0a18"} emissive={i < lit ? C.or : "#000"} emissiveIntensity={i < lit ? 2.5 : 0} roughness={0.3} />
        </mesh>
      ))}

    </group>
  );
}

/* ---------- Neige qui tombe ---------- */
let _seed = 42;
const rnd = () => ((_seed = (_seed * 16807) % 2147483647) / 2147483647);

function Snowfall({ count = 500 }: { count?: number }) {
  const ref = useRef<THREE.Points>(null);
  const [positions, speeds] = useMemo(() => {
    const p = new Float32Array(count * 3), s = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      p[i * 3] = (rnd() - 0.5) * 26; p[i * 3 + 1] = rnd() * 12; p[i * 3 + 2] = (rnd() - 0.5) * 26;
      s[i] = 0.4 + rnd() * 0.8;
    }
    return [p, s];
  }, [count]);
  useFrame((state, dt) => {
    const geo = ref.current?.geometry; if (!geo) return;
    const arr = geo.attributes.position.array as Float32Array, t = state.clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      arr[i * 3 + 1] -= speeds[i] * dt; arr[i * 3] += Math.sin(t + i) * 0.003;
      if (arr[i * 3 + 1] < 0) arr[i * 3 + 1] = 12;
    }
    geo.attributes.position.needsUpdate = true;
  });
  return (
    <points ref={ref}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions, 3]} /></bufferGeometry>
      <pointsMaterial color="#ffffff" size={0.07} transparent opacity={0.9} depthWrite={false} />
    </points>
  );
}

/* ---------- Scène ---------- */

function Scene({ spots, total, lit }: { spots: VillageSpots; total: number; lit: number }) {
  const forest = useMemo(() => {
    const names: ModelName[] = ["tree-snow-a", "tree-snow-b", "tree-snow-c"];
    return Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2 + (i % 3) * 0.15;
      const r = 7 + (i % 4) * 0.6;
      return { name: names[i % 3], p: [Math.cos(a) * r, 0, Math.sin(a) * r] as [number, number, number], s: 1 + ((i * 37) % 10) / 12, rot: i };
    });
  }, []);
  return (
    <>
      {/* sol enneigé + chemins */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[10, 56]} /><meshStandardMaterial color="#EEF2F8" /></mesh>
      {[[-3.6, 2.2], [3.6, 2.2], [0, 4.6]].map(([x, z], i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, -Math.atan2(x, z)]} position={[x / 2, 0.01, z / 2 + 0.3]} receiveShadow>
          <planeGeometry args={[0.7, Math.hypot(x, z)]} /><meshStandardMaterial color={C.kraft} transparent opacity={0.5} />
        </mesh>
      ))}

      <Building position={[0, 0, -1]} scale={2} spot={spots.sapin}><GrandSapin total={total} lit={lit} /></Building>

      <Building position={[-3.8, 0, 2.2]} rotation={0.5} scale={1.5} spot={spots.maison}>
        <Cabin front={["cabin-doorway", "cabin-wall-wreath"]} chimney />
        <Model name="cabin-door-rotate" position={[-0.5, 0, 0]} />
        <Model name="snowman-hat" position={[1.6, 0, 1]} rotation={[0, -0.4, 0]} scale={0.8} />
        <Model name="lights-colored" position={[0, 1, 0.7]} scale={[1.9, 1, 1]} />
      </Building>

      <Building position={[3.8, 0, 2.2]} rotation={-0.5} scale={1.5} spot={spots.escape}>
        <Cabin front={["cabin-window-a", "cabin-doorway"]} />
        <Model name="cabin-door-rotate" position={[0.5, 0, 0]} />
        <Model name="lantern" position={[1.3, 0, 0.9]} scale={0.7} />
        <Model name="lantern" position={[-1.3, 0, 0.9]} scale={0.7} />
        {/* gros cadenas doré au-dessus de la porte */}
        <group position={[0.5, 1.15, 0.72]}>
          <mesh><boxGeometry args={[0.32, 0.26, 0.08]} /><meshStandardMaterial color={C.or} metalness={0.7} roughness={0.3} emissive={C.or} emissiveIntensity={spots.escape.hot ? 0.6 : 0.1} /></mesh>
          <mesh position={[0, 0.17, 0]}><torusGeometry args={[0.1, 0.03, 8, 20, Math.PI]} /><meshStandardMaterial color="#9aa3b2" metalness={0.8} roughness={0.3} /></mesh>
        </group>
      </Building>

      <Building position={[0, 0, 4.6]} scale={1.3} spot={spots.poste}>
        <Cabin front={["cabin-window-b", "cabin-doorway"]} />
        <Model name="cabin-door-rotate" position={[0.5, 0, 0]} />
        <Model name="sled" position={[-1.7, 0, 0.6]} rotation={[0, 0.6, 0]} />
        <Model name="present-a-cube" position={[-1.75, 0.3, 0.55]} />
        <Model name="present-b-round" position={[-1.55, 0.3, 0.8]} scale={0.8} />
        <Model name="reindeer" position={[-2.3, 0, 1.3]} rotation={[0, 0.6, 0]} />
        {/* boîte aux lettres rouge */}
        <group position={[1.5, 0, 0.7]}>
          <mesh position={[0, 0.35, 0]} castShadow><boxGeometry args={[0.28, 0.7, 0.28]} /><meshStandardMaterial color={C.rouge} /></mesh>
          <mesh position={[0, 0.7, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.14, 0.14, 0.28, 16, 1, false, 0, Math.PI]} /><meshStandardMaterial color={C.rouge} side={THREE.DoubleSide} /></mesh>
          <mesh position={[0, 0.5, 0.145]}><planeGeometry args={[0.16, 0.03]} /><meshStandardMaterial color={C.nuit} /></mesh>
        </group>
      </Building>

      {/* décor */}
      {forest.map((t, i) => <Model key={i} name={t.name} position={t.p} scale={t.s} rotation={[0, t.rot, 0]} />)}
      <Model name="present-a-rectangle" position={[1.3, 0, -0.2]} rotation={[0, 0.4, 0]} />
      <Model name="present-a-cube" position={[-1.2, 0, -0.1]} rotation={[0, -0.3, 0]} />
      <Model name="present-b-round" position={[0.9, 0, 0.5]} />
      <Model name="bench" position={[-2, 0, -2.5]} rotation={[0, 0.8, 0]} />
      <Model name="rocks-medium" position={[4.5, 0, -2.5]} />
      <Model name="snow-pile" position={[-5, 0, -1]} />
      <Snowfall />
      <ContactShadows position={[0, 0.02, 0]} opacity={0.35} scale={22} blur={2} far={6} />
    </>
  );
}

function Loader() {
  return <Html center><p style={{ color: "#C9D3E3", fontSize: 15, whiteSpace: "nowrap" }}>Le village se construit…</p></Html>;
}

/** Projette les points d'ancrage 3D en coordonnées écran et place les étiquettes HTML (sans portail React) */
const _v = new THREE.Vector3();
function LabelTracker({ anchors, refs }: { anchors: [number, number, number][]; refs: React.RefObject<(HTMLElement | null)[]> }) {
  const { camera, size } = useThree();
  useFrame(() => {
    anchors.forEach((p, i) => {
      const el = refs.current?.[i];
      if (!el) return;
      _v.set(p[0], p[1], p[2]).project(camera);
      const x = (_v.x * 0.5 + 0.5) * size.width, y = (-_v.y * 0.5 + 0.5) * size.height;
      el.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px)`;
      el.style.opacity = _v.z < 1 ? "1" : "0";
    });
  });
  return null;
}

const LABELS: { key: keyof VillageSpots; anchor: [number, number, number] }[] = [
  { key: "sapin", anchor: [0, 5.3, -1] },
  { key: "maison", anchor: [-3.8, 3.2, 2.2] },
  { key: "escape", anchor: [3.8, 3.2, 2.2] },
  { key: "poste", anchor: [0, 2.7, 4.6] },
];

export default function Village3D({ spots, total, lit }: { spots: VillageSpots; total: number; lit: number }) {
  const router = useRouter();
  const refs = useRef<(HTMLElement | null)[]>([]);
  return (
    <div className="relative h-full w-full overflow-hidden">
      <Canvas shadows dpr={[1, 2]} camera={{ position: [0, 9.5, 15.5], fov: 40 }} style={{ background: "transparent" }}>
        <fog attach="fog" args={[C.nuit, 16, 34]} />
        <hemisphereLight args={["#DCE4EF", "#14305A", 0.9]} />
        <directionalLight position={[6, 12, 5]} intensity={1.6} castShadow shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-11} shadow-camera-right={11} shadow-camera-top={11} shadow-camera-bottom={-11} />
        <Suspense fallback={<Loader />}>
          <Scene spots={spots} total={total} lit={lit} />
        </Suspense>
        <LabelTracker anchors={LABELS.map((l) => l.anchor)} refs={refs} />
        <OrbitControls enablePan={false} minDistance={8} maxDistance={20} minPolarAngle={0.35} maxPolarAngle={1.2}
          autoRotate autoRotateSpeed={0.3} target={[0, 1.2, 1]} />
      </Canvas>
      {LABELS.map((l, i) => {
        const spot = spots[l.key];
        return (
          <a key={l.key} ref={(el) => { refs.current[i] = el; }} href={spot.href}
            onClick={(e) => { e.preventDefault(); router.push(spot.href); }}
            className={`spot ${spot.hot ? "spot-hot" : ""}`}
            style={{ left: 0, top: 0, transform: "translate(-200%, -200%)", whiteSpace: "nowrap", zIndex: 10, transition: "opacity .2s" }}>
            <span><b>{spot.title}</b><small>{spot.sub}</small></span>
          </a>
        );
      })}
    </div>
  );
}

MODELS.forEach((m) => useGLTF.preload(M(m)));
