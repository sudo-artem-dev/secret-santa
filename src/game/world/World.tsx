"use client";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Sparkles, Stars } from "@react-three/drei";
import * as THREE from "three";
import { Model, InstancedModel, type ModelName } from "../engine/AssetLoader";
import { collisions } from "../engine/CollisionManager";
import { playerPose } from "../engine/CameraController";
import { useGameState } from "../engine/GameState";
import { QUALITY } from "../engine/QualityManager";
import {
  BUILDINGS, CELL, LANTERNS, OUTDOOR, STATIONS, TREE_R, buildingColliders, doorstep, halfDepth, stationWorld, toWorld,
  type BuildingDef, type StationId,
} from "./layout";
import type { WorldData } from "./types";
import { LiveScreen } from "./LiveScreen";

const C = { rouge: "#B3122E", or: "#D4A017", sapin: "#0F5132", creme: "#FFF8E7", nuit: "#0B1D3A" };
const F = 2; // échelle du mobilier Kenney (1 unité ≈ 50 cm)
const Q = Math.PI / 2;

/* ---------- Pseudo-aléatoire déterministe ---------- */
function rng(seed: number) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

/* ---------- Panneau en bois avec texte (texture canvas, aucune police à télécharger) ---------- */
function Sign({ text, width = 3.2, height = 0.7, ...props }: { text: string; width?: number; height?: number } & React.ComponentProps<"group">) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 1024; c.height = Math.round((1024 * height) / width);
    const g = c.getContext("2d")!;
    g.fillStyle = "#6B4423"; g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = C.or; g.lineWidth = 14; g.strokeRect(10, 10, c.width - 20, c.height - 20);
    g.fillStyle = C.creme; g.textAlign = "center"; g.textBaseline = "middle";
    let size = c.height * 0.55;
    g.font = `700 ${size}px Georgia, serif`;
    while (g.measureText(text).width > c.width - 80 && size > 20) { size -= 4; g.font = `700 ${size}px Georgia, serif`; }
    g.fillText(text, c.width / 2, c.height / 2 + 4);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  }, [text, width, height]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <group {...props}>
      <mesh castShadow><boxGeometry args={[width + 0.12, height + 0.12, 0.08]} /><meshStandardMaterial color="#4a2e17" /></mesh>
      <mesh position={[0, 0, 0.045]}><planeGeometry args={[width, height]} /><meshStandardMaterial map={tex} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.25} /></mesh>
    </group>
  );
}

/* ---------- Bâtiment modulaire (cabane Kenney 2 × N cases, à l'échelle humaine) ---------- */
function Hall({ def, children, near }: { def: BuildingDef; children?: React.ReactNode; near: boolean }) {
  const rows = Array.from({ length: def.depth }, (_, j) => j - (def.depth - 1) / 2);
  const D = def.depth / 2;
  const sideWin = (j: number): ModelName => (j % 2 ? "cabin-wall" : "cabin-window-a");
  return (
    <group position={[def.pos[0], 0, def.pos[1]]} rotation={[0, def.rot * Q, 0]}>
      <group scale={CELL}>
        {[-0.5, 0.5].map((x, i) => (
          <group key={x} position={[x, 0, 0]}>
            {rows.map((z, j) => (
              <group key={z} position={[0, 0, z]}>
                {/* façade (+z) et fond (−z) */}
                {j === def.depth - 1 && <Model name={i === 1 ? "cabin-doorway" : "cabin-window-b"} />}
                {j === 0 && <Model name={i === 0 ? "cabin-wall-wreath" : "cabin-wall"} rotation={[0, Math.PI, 0]} />}
                {/* côtés */}
                <Model name={sideWin(j)} rotation={[0, i === 0 ? -Q : Q, 0]} />
                {/* toit : deux pans qui se rejoignent au faîtage central */}
                <Model name={def.id === "maison" && i === 1 && j === 1 ? "cabin-roof-snow-chimney" : "cabin-roof-snow"} position={[0, 1, 0]} rotation={[0, i === 0 ? Math.PI : 0, 0]} />
              </group>
            ))}
            {/* pignons avant / arrière */}
            <Model name="cabin-wall-roof" position={[0, 1, rows[rows.length - 1]]} />
            <Model name="cabin-wall-roof" position={[0, 1, rows[0]]} rotation={[0, Math.PI, 0]} />
            {/* coins */}
            <Model name="cabin-corner" position={[0, 0, rows[rows.length - 1]]} rotation={[0, i === 0 ? 0 : Q, 0]} />
            <Model name="cabin-corner" position={[0, 0, rows[0]]} rotation={[0, i === 0 ? -Q : Math.PI, 0]} />
          </group>
        ))}
      </group>
      {/* plancher et plafond (intérieur) */}
      <mesh rotation={[-Q, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <planeGeometry args={[2 * CELL, def.depth * CELL]} />
        <meshStandardMaterial color="#8B5A3C" roughness={0.9} />
      </mesh>
      <mesh rotation={[Q, 0, 0]} position={[0, CELL - 0.02, 0]}>
        <planeGeometry args={[2 * CELL, def.depth * CELL]} />
        <meshStandardMaterial color="#5C3A22" roughness={1} />
      </mesh>
      {/* enseigne au-dessus de la porte */}
      <Sign text={def.sign} position={[0, CELL * 1.08, D * CELL + 0.55]} width={4.2} height={0.75} />
      <pointLight position={[CELL / 2, 2.2, D * CELL + 1.4]} color="#FFB45A" intensity={near ? 10 : 6} distance={9} decay={2} />
      {/* lumière intérieure chaleureuse, active seulement à proximité */}
      {near && <pointLight position={[0, CELL - 0.6, 0]} color="#FFC27A" intensity={22} distance={14} decay={2} />}
      {near && <pointLight position={[0, CELL - 0.6, -halfDepth(def) + 1.5]} color="#FFC27A" intensity={14} distance={10} decay={2} />}
      {/* l'intérieur ne se charge (et ne se dessine) qu'à l'approche */}
      {near && <Suspense fallback={null}>{children}</Suspense>}
    </group>
  );
}

/** Le bâtiment est-il proche du joueur ? (avec hystérésis, pour charger / libérer les intérieurs) */
function useNear(def: BuildingDef, enter = 24, leave = 32) {
  const [near, setNear] = useState(false);
  useFrame(() => {
    const d = Math.hypot(playerPose.x - def.pos[0], playerPose.z - def.pos[1]);
    if (!near && d < enter) setNear(true);
    else if (near && d > leave) setNear(false);
  });
  return near;
}

const st = (id: StationId) => STATIONS[id].at;

/* ---------- Intérieurs ---------- */

function Desk({ at, rot = 0, children }: { at: readonly [number, number]; rot?: number; children?: React.ReactNode }) {
  return (
    <group position={[at[0], 0, at[1]]} rotation={[0, rot, 0]}>
      <Model name="desk" center scale={F} />
      <group position={[0, 0.38 * F, 0]}>{children}</group>
    </group>
  );
}

function Highlight({ at, y = 1.6, color = C.or, hot = false }: { at: readonly [number, number]; y?: number; color?: string; hot?: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.position.y = y + Math.sin(clock.elapsedTime * 2) * 0.08;
    ref.current.rotation.y = clock.elapsedTime;
  });
  return (
    <group position={[at[0], 0, at[1]]}>
      <mesh ref={ref}><octahedronGeometry args={[0.13]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={2} /></mesh>
      {hot && <Sparkles count={24} scale={[1.6, 1.4, 1.6]} position={[0, 1.2, 0]} size={5} color={color} speed={0.6} />}
    </group>
  );
}

function MaisonInterior({ isAdmin }: { isAdmin: boolean }) {
  return (
    <group>
      <Model name="rugRectangle" center scale={F * 1.3} position={[0, 0.03, -0.5]} />
      <Desk at={st("registre")}>
        <Model name="books" center scale={F * 1.4} position={[-0.25, 0, 0]} />
        <Model name="books" center scale={F} position={[0.35, 0, -0.1]} rotation={[0, 0.4, 0]} />
      </Desk>
      <Model name="lampSquareFloor" center scale={F} position={[-2.4, 0, -5.2]} />
      <Desk at={st("ordinateur")}>
        <Model name="computerScreen" center scale={F} position={[0, 0, -0.18]} />
        <Model name="computerKeyboard" center scale={F} position={[0, 0, 0.12]} />
      </Desk>
      <Model name="chairDesk" center scale={F} position={[1.4, 0, -3.7]} />
      <Model name="chairDesk" center scale={F} position={[-1.3, 0, -3.7]} />
      <Highlight at={st("registre")} y={1.45} />
      <Highlight at={st("ordinateur")} y={1.6} />
      {/* console d'administration contre le mur gauche */}
      <group position={[st("admin")[0], 0, st("admin")[1]]} rotation={[0, Q, 0]}>
        <Model name="sideTable" center scale={F} />
        <Model name="televisionVintage" center scale={F} position={[0, 0.38 * F, 0]} />
      </group>
      <Highlight at={st("admin")} y={1.75} color={isAdmin ? C.or : "#7a8597"} />
      <Model name="bookcaseClosedWide" center scale={F} position={[-2.35, 0, 2.6]} rotation={[0, Q, 0]} />
      <Model name="loungeSofa" center scale={F} position={[2.3, 0, -0.8]} rotation={[0, -Q, 0]} />
      <Model name="pottedPlant" center scale={F} position={[2.4, 0, 1.2]} />
      <Model name="nutcracker" center scale={1.6} position={[st("majordome")[0], 0, st("majordome")[1]]} rotation={[0, -0.6, 0]} />
      <Model name="tree-decorated-snow" scale={1.1} position={[-1.8, 0, 4.4]} />
      <Model name="present-a-cube" scale={1.5} position={[-1.0, 0, 4.9]} />
      <Model name="present-b-round" scale={1.5} position={[-2.4, 0, 3.6]} />
    </group>
  );
}

function FamilleInterior({ members }: { members: number }) {
  const n = Math.min(Math.max(members, 1), 10);
  return (
    <group>
      <Model name="rugRound" center scale={F * 1.3} position={[0, 0.03, -1.2]} />
      <group position={[st("bureau")[0], 0, st("bureau")[1]]}>
        <Model name="tableCloth" center scale={F} />
        <Model name="laptop" center scale={F} position={[0, 0.33 * F, 0]} />
      </group>
      <Model name="chairDesk" center scale={F} position={[-0.9, 0, -2.3]} />
      <Model name="chairDesk" center scale={F} position={[0.9, 0, -2.3]} />
      <Highlight at={st("bureau")} y={1.45} />
      {/* une chaussette par membre, accrochée au mur du fond */}
      {Array.from({ length: n }, (_, i) => (
        <Model key={i} name="sock-red" scale={1.6} position={[(i - (n - 1) / 2) * 0.55, 1.9, -halfDepth(BUILDINGS[1]) + 0.55]} />
      ))}
      <Model name="lights-colored" scale={[5, 1.5, 1.5]} position={[0, 2.5, -halfDepth(BUILDINGS[1]) + 0.5]} />
      <group position={[st("profil")[0], 0, st("profil")[1]]}>
        <Model name="coatRackStanding" center scale={F} position={[0, 0, -0.9]} />
        <Model name="bookcaseOpen" center scale={F} rotation={[0, Q, 0]} />
      </group>
      <Highlight at={st("profil")} y={2} />
      <Model name="loungeChair" center scale={F} position={[2.1, 0, 1.4]} rotation={[0, -Q - 0.4, 0]} />
      <Model name="lampSquareFloor" center scale={F} position={[2.4, 0, 0.1]} />
      <Model name="pottedPlant" center scale={F} position={[-2.4, 0, 3.4]} />
    </group>
  );
}

function Bobbing({ children, speed = 3, amp = 0.06, ...props }: { children: React.ReactNode; speed?: number; amp?: number } & React.ComponentProps<"group">) {
  const ref = useRef<THREE.Group>(null);
  const phase = useMemo(() => (props.position ? (props.position as number[])[0] * 1.7 : 0), [props.position]);
  useFrame(({ clock }) => {
    if (ref.current) { ref.current.position.y = Math.abs(Math.sin(clock.elapsedTime * speed + phase)) * amp; ref.current.rotation.z = Math.sin(clock.elapsedTime * speed + phase) * 0.06; }
  });
  return <group {...props}><group ref={ref}>{children}</group></group>;
}

function ToyTrain({ r = 0.9, at = [0, 0] as [number, number], scale = 1.6 }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (ref.current) ref.current.rotation.y = -clock.elapsedTime * 0.6; });
  return (
    <group position={[at[0], 0.02, at[1]]}>
      <group ref={ref}>
        <Model name="train-locomotive" scale={scale} position={[r, 0, 0]} rotation={[0, -Math.PI / 2, 0]} />
        <Model name="train-wagon" scale={scale} position={[r * Math.cos(0.75), 0, -r * Math.sin(0.75)]} rotation={[0, -Math.PI / 2 + 0.75, 0]} />
      </group>
    </group>
  );
}

/** Radio de l'atelier : joue « Vive le vent » quand on l'allume */
function Radio() {
  const on = useGameState((st) => !!st.toggles.radio);
  const at = STATIONS.radio.at;
  return (
    <group position={[at[0], 0, at[1]]} rotation={[0, -Q, 0]}>
      <Model name="sideTable" center scale={F} />
      <Model name="radio" center scale={F * 1.2} position={[0, 0.38 * F, 0]} />
      <pointLight position={[0, 1.4, 0.4]} color="#ffd36b" intensity={on ? 3 : 0} distance={3} decay={2} />
      {on && <Sparkles count={14} scale={[0.8, 0.8, 0.8]} position={[0, 1.4, 0]} size={6} color="#ffd36b" speed={1.2} />}
    </group>
  );
}

function AtelierInterior() {
  return (
    <group>
      <group position={[st("etabli")[0], 0, st("etabli")[1]]}>
        <Model name="table" center scale={F * 1.3} />
        <Model name="cardboardBoxOpen" center scale={F * 0.9} position={[-0.5, 0.33 * F * 1.3, 0]} />
        <Model name="present-a-rectangle" scale={1.3} position={[0.35, 0.33 * F * 1.3, 0.1]} />
      </group>
      <Radio />
      <Highlight at={st("etabli")} y={1.6} />
      <Bobbing position={[st("lutin")[0], 0, st("lutin")[1]]} rotation={[0, 0.7, 0]}><Model name="gingerbread-man" scale={3.6} /></Bobbing>
      <Bobbing position={[1.9, 0, -0.8]} rotation={[0, -0.9, 0]} speed={4}><Model name="gingerbread-woman" scale={3.4} /></Bobbing>
      <ToyTrain at={[1.1, 2.2]} r={0.9} />
      <Model name="bookcaseOpen" center scale={F} position={[-2.35, 0, -2.2]} rotation={[0, Q, 0]} />
      <Model name="present-b-cube" scale={1.4} position={[-2.3, 0.9, -2.2]} />
      <Model name="cardboardBoxClosed" center scale={F} position={[2.3, 0, -3.6]} />
      <Model name="cardboardBoxClosed" center scale={F} position={[2.3, 0.56, -3.6]} rotation={[0, 0.3, 0]} />
      <Model name="cardboardBoxOpen" center scale={F} position={[2.2, 0, 3.2]} />
      <Model name="candy-cane-red" scale={2.5} position={[-2.2, 0, 3.4]} />
      <Model name="candy-cane-green" scale={2.5} position={[-1.7, 0, 3.6]} />
    </group>
  );
}

function EscapeInterior({ hot }: { hot: boolean }) {
  return (
    <group>
      <Desk at={st("terminal")}>
        <Model name="televisionVintage" center scale={F} position={[0, 0, -0.1]} />
        <Model name="computerKeyboard" center scale={F} position={[0, 0, 0.22]} />
      </Desk>
      <Model name="chairDesk" center scale={F} position={[0, 0, -2.3]} />
      <Highlight at={st("terminal")} y={1.75} color={hot ? C.rouge : C.or} hot={hot} />
      <pointLight position={[0, 1.8, -2.8]} color={hot ? "#ff3b4f" : "#7fb3ff"} intensity={6} distance={5} decay={2} />
      <Model name="bookcaseClosedWide" center scale={F} position={[-2.35, 0, 0]} rotation={[0, Q, 0]} />
      <Model name="bookcaseClosedWide" center scale={F} position={[2.35, 0, 0]} rotation={[0, -Q, 0]} />
      <Model name="lantern-hanging" scale={1.3} position={[0, 2.85, 0.5]} />
      <Model name="rugRectangle" center scale={F} position={[0, 0.03, 0.8]} rotation={[0, Q, 0]} />
      <Model name="present-a-round" scale={1.4} position={[-2, 0, 3.3]} />
    </group>
  );
}

function PosteInterior({ revealed }: { revealed: boolean }) {
  return (
    <group>
      <group position={[st("guichet")[0], 0, st("guichet")[1]]}>
        <Model name="tableCloth" center scale={F * 1.3} />
        <Model name="present-b-rectangle" scale={1.4} position={[-0.4, 0.33 * F * 1.3, 0]} />
        <Model name="books" center scale={F} position={[0.4, 0.33 * F * 1.3, 0]} />
      </group>
      <Highlight at={st("guichet")} y={1.6} color={revealed ? "#5fd38a" : C.or} hot={revealed} />
      <Model name="bookcaseOpen" center scale={F} position={[-2.35, 0, -1.8]} rotation={[0, Q, 0]} />
      <Model name="bookcaseOpen" center scale={F} position={[-2.35, 0, -0.9]} rotation={[0, Q, 0]} />
      <Model name="cardboardBoxClosed" center scale={F} position={[2.2, 0, -3.5]} />
      <Model name="cardboardBoxClosed" center scale={F} position={[2.2, 0, -2.8]} rotation={[0, 0.4, 0]} />
      <Model name="cardboardBoxClosed" center scale={F} position={[2.2, 0.56, -3.2]} rotation={[0, 0.2, 0]} />
      <Model name="sled" scale={2} position={[1.8, 0, 2.6]} rotation={[0, 0.3, 0]} />
      <Model name="present-a-cube" scale={1.5} position={[1.8, 0.75, 2.6]} />
    </group>
  );
}

/* ---------- Extérieur ---------- */

function GrandSapin({ total, lit }: { total: number; lit: number }) {
  const S = 4.4, H = 2.29 * S, R0 = 0.66 * S;
  const on = useGameState((st) => !!st.toggles.sapin);
  const balls = useMemo(() => {
    const n = Math.max(total, 1);
    return Array.from({ length: n }, (_, i) => {
      const y = 1.2 + (i / n) * (H * 0.62);
      const r = R0 * (1 - y / H) + 0.3;
      const a = i * 2.39996;
      return [Math.cos(a) * r, y, Math.sin(a) * r] as [number, number, number];
    });
  }, [total, H, R0]);
  return (
    <group>
      <Model name="tree-decorated-snow" scale={S} />
      {/* une boule d'or par énigme résolue dans la famille */}
      {balls.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.22, 16, 16]} />
          <meshStandardMaterial color={i < lit ? "#F1CF6A" : "#5a0a18"} emissive={i < lit ? C.or : "#000"} emissiveIntensity={i < lit ? 3 : 0} roughness={0.3} />
        </mesh>
      ))}
      <Garland on={on} H={H} R0={R0} />
      <pointLight position={[0, H + 0.3, 0]} color="#FFD36B" intensity={on ? 30 : 2} distance={18} decay={2} />
      <pointLight position={[0, 2.5, 3]} color="#FFB45A" intensity={on ? 14 : 3} distance={12} decay={2} />
      {on && <Sparkles count={60} scale={[6, H, 6]} position={[0, H / 2, 0]} size={5} color={C.or} speed={0.4} />}
      {[0, 1.3, 2.6, 3.9, 5.2].map((a, i) => (
        <Model key={i} name={(["present-a-cube", "present-b-round", "present-a-rectangle", "present-b-cube", "present-a-round"] as const)[i]} scale={2} position={[Math.cos(a) * 2.9, 0, Math.sin(a) * 2.9]} rotation={[0, a, 0]} />
      ))}
    </group>
  );
}

/** Guirlande lumineuse en spirale (InstancedMesh) qui scintille quand le sapin est allumé */
function Garland({ on, H, R0 }: { on: boolean; H: number; R0: number }) {
  const N = 90;
  const ref = useRef<THREE.InstancedMesh>(null);
  const palette = useMemo(() => ["#ff4d5e", "#ffd36b", "#5fd38a", "#6fb6ff", "#ffffff"].map((c) => new THREE.Color(c)), []);
  const dim = useMemo(() => new THREE.Color("#3a3a3a"), []);
  const tmp = useMemo(() => new THREE.Color(), []);
  useLayoutEffect(() => {
    const m = ref.current; if (!m) return;
    const o = new THREE.Object3D();
    for (let i = 0; i < N; i++) {
      const k = i / N, y = 0.9 + k * (H * 0.78), r = R0 * (1 - y / H) + 0.22, a = k * Math.PI * 2 * 6.5;
      o.position.set(Math.cos(a) * r, y, Math.sin(a) * r); o.updateMatrix();
      m.setMatrixAt(i, o.matrix); m.setColorAt(i, dim);
    }
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [H, R0, dim]);
  useFrame(({ clock }) => {
    const m = ref.current; if (!m) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < N; i++) {
      if (!on) { m.setColorAt(i, dim); continue; }
      const tw = 0.55 + 0.45 * Math.max(0, Math.sin(t * 3 + i * 1.7));
      m.setColorAt(i, tmp.copy(palette[i % palette.length]).multiplyScalar(tw * 2.2));
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, N]}>
      <sphereGeometry args={[0.1, 8, 8]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

/** Petit train qui tourne autour du sapin, sur des rails instanciés */
function TreeTrain() {
  const R = 4.3, n = 26;
  const rails = useMemo(() => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return { p: [Math.cos(a) * R, 0.01, Math.sin(a) * R] as [number, number, number], r: Math.PI / 2 - a, s: 2.2 };
  }), []);
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (ref.current) ref.current.rotation.y = -clock.elapsedTime * 0.25; });
  const cars: ModelName[] = ["train-locomotive", "train-wagon", "train-wagon", "train-wagon"];
  return (
    <group>
      <InstancedModel name="trainset-rail-straight" transforms={rails} castShadow={false} />
      <group ref={ref}>
        {cars.map((c, i) => {
          // le groupe tourne dans le sens des angles croissants : la locomotive (avant = +x du modèle) ouvre la marche
          const th = -i * 0.36;
          return <Model key={i} name={c} scale={2.4} position={[Math.cos(th) * R, 0.02, Math.sin(th) * R]} rotation={[0, -Math.PI / 2 - th, 0]} />;
        })}
      </group>
    </group>
  );
}

/** Renne qui fait le tour de la place */
function WanderingReindeer() {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime * 0.12, R = 9.5;
    ref.current.position.set(Math.cos(t) * R, Math.abs(Math.sin(clock.elapsedTime * 5)) * 0.05, Math.sin(t) * R);
    ref.current.rotation.y = -t; // le modèle regarde vers +z : on l'aligne sur sa trajectoire
  });
  return <group ref={ref}><Model name="reindeer" scale={1.8} /></group>;
}

/** Easter egg : le traîneau du Père Noël traverse le ciel (code Konami) */
function SkySleigh() {
  const [run, setRun] = useState(0);
  const ref = useRef<THREE.Group>(null);
  const t0 = useRef(-1);
  useEffect(() => {
    const on = () => { t0.current = -1; setRun((r) => r + 1); };
    window.addEventListener("sss:sleigh", on);
    return () => window.removeEventListener("sss:sleigh", on);
  }, []);
  useFrame(({ clock }) => {
    if (!ref.current || !run) return;
    if (t0.current < 0) t0.current = clock.elapsedTime;
    const k = (clock.elapsedTime - t0.current) / 9;
    ref.current.visible = k < 1;
    const a = -Math.PI / 2 + k * Math.PI * 1.4;
    ref.current.position.set(playerPose.x + Math.cos(a) * 22, 14 + Math.sin(k * Math.PI) * 4, playerPose.z + Math.sin(a) * 22);
    ref.current.rotation.y = Math.PI - a; // l'attelage avance vers −z local
  });
  if (!run) return null;
  return (
    <group ref={ref}>
      {[0, 1, 2].map((i) => <Model key={i} name="reindeer" scale={2} position={[0, 0, -3 - i * 2]} rotation={[0, Math.PI, 0]} />)}
      <Model name="sled" scale={3} position={[0, 0, 2]} />
      <Sparkles count={60} scale={[3, 2, 12]} size={6} color={C.or} speed={1} />
    </group>
  );
}

function Snowfall({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);
  const inside = useGameState((s) => s.zone !== null);
  const [positions, speeds] = useMemo(() => {
    const r = rng(7), p = new Float32Array(count * 3), s = new Float32Array(count);
    for (let i = 0; i < count; i++) { p[i * 3] = (r() - 0.5) * 40; p[i * 3 + 1] = r() * 16; p[i * 3 + 2] = (r() - 0.5) * 40; s[i] = 0.5 + r() * 0.9; }
    return [p, s];
  }, [count]);
  useFrame((state, dt) => {
    const pts = ref.current; if (!pts) return;
    pts.position.set(Math.round(playerPose.x / 40) * 40, 0, Math.round(playerPose.z / 40) * 40);
    const arr = pts.geometry.attributes.position.array as Float32Array, t = state.clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      arr[i * 3 + 1] -= speeds[i] * dt; arr[i * 3] += Math.sin(t + i) * 0.004;
      if (arr[i * 3 + 1] < 0) arr[i * 3 + 1] = 16;
    }
    pts.geometry.attributes.position.needsUpdate = true;
  });
  return (
    <points ref={ref} visible={!inside} frustumCulled={false}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions, 3]} /></bufferGeometry>
      <pointsMaterial color="#ffffff" size={0.09} transparent opacity={0.85} depthWrite={false} />
    </points>
  );
}

/** Chemins en planches enneigées (modèle Kenney répété en InstancedMesh) */
function Paths() {
  const tiles = useMemo(() => {
    const out: { p: [number, number, number]; r: number; s: number }[] = [];
    const seg = (a: [number, number], b: [number, number]) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.6)), r = Math.atan2(b[0] - a[0], b[1] - a[1]);
      for (let i = 0; i <= n; i++) out.push({ p: [a[0] + ((b[0] - a[0]) * i) / n, 0, a[1] + ((b[1] - a[1]) * i) / n], r, s: 1.6 });
    };
    // anneau autour du sapin
    const R = 6.4, n = 26;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; out.push({ p: [Math.cos(a) * R, 0, Math.sin(a) * R], r: -a, s: 1.6 }); }
    // chemins vers chaque porte (en coude pour les bâtiments du sud)
    for (const b of BUILDINGS) {
      const d = doorstep(b, 1.2);
      const ang = Math.atan2(d[1], d[0]);
      const start: [number, number] = [Math.cos(ang) * (R + 1.4), Math.sin(ang) * (R + 1.4)];
      seg(start, d);
    }
    seg([0, R + 1.4], [0, 16]);
    return out;
  }, []);
  return <InstancedModel name="floor-wood-snow" transforms={tiles} castShadow={false} />;
}

function Forest({ count }: { count: number }) {
  const sets = useMemo(() => {
    const r = rng(11);
    const names: ModelName[] = ["tree-snow-a", "tree-snow-b", "tree-snow-c"];
    const by: Record<string, { p: [number, number, number]; r: number; s: number }[]> = {};
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + r() * 0.1, d = 31 + r() * 12;
      (by[names[i % 3]] ??= []).push({ p: [Math.cos(a) * d, 0, Math.sin(a) * d], r: r() * 6, s: 3 + r() * 2.5 });
    }
    // quelques sapins dans le village
    const inner: [number, number][] = [[-9, -12], [9, -12], [-26, 10], [26, 10], [-6, 26], [6, 26], [-28, -14], [28, -14], [-12, -24], [12, -24]];
    inner.forEach(([x, z], i) => (by[names[i % 3]] ??= []).push({ p: [x, 0, z], r: i, s: 2.6 + (i % 3) * 0.4 }));
    return by;
  }, [count]);
  return <>{Object.entries(sets).map(([n, t]) => <InstancedModel key={n} name={n as ModelName} transforms={t} />)}</>;
}

/** Lampadaires des chemins : chacun s'allume / s'éteint avec E (la lumière reste montée, seule l'intensité change,
 *  pour éviter de recompiler les shaders à chaque bascule) */
function Lanterns() {
  const toggles = useGameState((s) => s.toggles);
  return (
    <>
      {LANTERNS.map(([x, z], i) => {
        const on = !!toggles[`lampe-${i}`];
        return (
          <group key={i} position={[x, 0, z]}>
            <Model name="lantern" scale={1.8} />
            {/* halo lumineux autour de la tête du lampadaire quand il est allumé */}
            <mesh position={[0, 2.6, 0]} visible={on}>
              <sphereGeometry args={[0.55, 16, 16]} />
              <meshBasicMaterial color="#FFC46B" transparent opacity={0.2} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
            </mesh>
            <mesh position={[0, 2.6, 0]} visible={on}>
              <sphereGeometry args={[0.3, 16, 16]} />
              <meshBasicMaterial color="#FFE7B0" transparent opacity={0.6} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
            </mesh>
            <pointLight position={[0, 2.3, 0]} color="#FFB45A" intensity={on ? 16 : 0} distance={10} decay={2} />
          </group>
        );
      })}
    </>
  );
}

function Guide() {
  return (
    <group position={[OUTDOOR.guide[0], 0, OUTDOOR.guide[1]]} rotation={[0, 0.5, 0]}>
      <Bobbing speed={2.5} amp={0.05}><Model name="gingerbread-woman" scale={4} /></Bobbing>
      <Highlight at={[0, 0]} y={1.9} />
    </group>
  );
}

function Signpost({ familyName }: { familyName: string | null }) {
  return (
    <group position={[OUTDOOR.panneau[0], 0, OUTDOOR.panneau[1]]} rotation={[0, -0.35, 0]}>
      <mesh position={[0, 1.1, 0]} castShadow><cylinderGeometry args={[0.07, 0.09, 2.2, 8]} /><meshStandardMaterial color="#4a2e17" /></mesh>
      <Sign text="Village du Père Noël" position={[0, 2.05, 0.1]} width={2.6} height={0.5} />
      <Sign text={familyName ?? "Aucune famille"} position={[0, 1.45, 0.1]} width={2.4} height={0.42} />
      <Highlight at={[0, 0]} y={2.6} />
    </group>
  );
}

/* ---------- Collisions statiques ---------- */
export function registerColliders(members: number) {
  void members;
  collisions.reset();
  BUILDINGS.forEach((b) => buildingColliders(b).forEach((c) => collisions.addBox(c)));
  collisions.addCircle({ x: 0, z: 0, r: TREE_R });
  for (const id of Object.keys(STATIONS) as StationId[]) {
    const [x, z] = stationWorld(id);
    collisions.addCircle({ x, z, r: id === "majordome" || id === "lutin" ? 0.35 : 0.75 });
  }
  LANTERNS.forEach(([x, z]) => collisions.addCircle({ x, z, r: 0.3 }));
  collisions.addCircle({ x: OUTDOOR.bonhomme[0], z: OUTDOOR.bonhomme[1], r: 0.9 });
  collisions.addCircle({ x: OUTDOOR.guide[0], z: OUTDOOR.guide[1], r: 0.45 });
  collisions.addCircle({ x: OUTDOOR.panneau[0], z: OUTDOOR.panneau[1], r: 0.3 });
  // sapins du village
  ([[-9, -12], [9, -12], [-26, 10], [26, 10], [-6, 26], [6, 26], [-28, -14], [28, -14], [-12, -24], [12, -24]] as [number, number][]).forEach(([x, z]) => collisions.addCircle({ x, z, r: 1.3 }));
  // mobilier contre les murs (approximation par des cercles)
  const furniture: [string, number, number, number][] = [
    ["maison", 2.3, -0.8, 0.9], ["maison", -2.35, 2.6, 0.7], ["maison", -1.8, 4.4, 0.9],
    ["atelier", -2.35, -2.2, 0.6], ["atelier", 2.3, -3.6, 0.6],
    ["escape", -2.35, 0, 0.6], ["escape", 2.35, 0, 0.6],
    ["poste", -2.35, -1.35, 0.7], ["poste", 2.2, -3.2, 0.7], ["poste", 1.8, 2.6, 0.9],
    ["famille", 2.1, 1.4, 0.7],
  ];
  furniture.forEach(([bid, lx, lz, r]) => {
    const b = BUILDINGS.find((q) => q.id === bid)!;
    const [x, z] = toWorld(b, lx, lz);
    collisions.addCircle({ x, z, r });
  });
}

/* ---------- Scène complète ---------- */
export function World({ data }: { data: WorldData }) {
  const quality = useGameState((s) => s.quality);
  const Qs = QUALITY[quality];
  const f = data.family;
  const nears = {
    maison: useNear(BUILDINGS[0]), famille: useNear(BUILDINGS[1]), atelier: useNear(BUILDINGS[2]),
    escape: useNear(BUILDINGS[3]), poste: useNear(BUILDINGS[4]),
  };
  const fu = (path: string) => (f ? `/familles/${f.id}${path}` : null);
  const top = 0.38 * F; // dessus des bureaux
  return (
    <>
      <color attach="background" args={["#0d2142"]} />
      <fog attach="fog" args={["#132a52", 22, 62]} />
      <Stars radius={90} depth={30} count={quality === "haute" ? 3000 : 1200} factor={4} fade speed={0.4} />
      <hemisphereLight args={["#9db8e8", "#e8eef7", 0.55]} />
      <ambientLight intensity={0.15} />
      <directionalLight position={[-18, 30, 12]} intensity={1.05} color="#c9dbff" castShadow={Qs.shadows}
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-34} shadow-camera-right={34} shadow-camera-top={34} shadow-camera-bottom={-34} shadow-bias={-0.0005} />
      {/* lune */}
      <mesh position={[-40, 38, -60]}><sphereGeometry args={[3.2, 24, 24]} /><meshBasicMaterial color="#FFF3C8" fog={false} /></mesh>

      <mesh rotation={[-Q, 0, 0]} receiveShadow><circleGeometry args={[80, 64]} /><meshStandardMaterial color="#EAF0F7" roughness={1} /></mesh>

      <Paths />
      <Forest count={Qs.forest} />
      <Lanterns />
      <GrandSapin total={f?.members ?? 6} lit={f?.lit ?? 0} />
      <TreeTrain />
      <WanderingReindeer />
      <SkySleigh />
      <Guide />
      <Signpost familyName={f?.name ?? null} />
      <group position={[OUTDOOR.bonhomme[0], 0, OUTDOOR.bonhomme[1]]} rotation={[0, -2.3, 0]}><Model name="snowman-hat" scale={1.7} /></group>

      {/* décor : bancs, rochers, tas de neige, sucres d'orge */}
      <Model name="bench" scale={2} position={[-6.5, 0, 9]} rotation={[0, 0.5, 0]} />
      <Model name="bench" scale={2} position={[6.8, 0, -8.6]} rotation={[0, -2.5, 0]} />
      <Model name="rocks-large" scale={1.6} position={[-30, 0, -2]} />
      <Model name="rocks-large" scale={1.4} position={[24, 0, 24]} rotation={[0, 1, 0]} />
      <Model name="snow-pile" scale={3} position={[-10, 0, 6]} />
      <Model name="snow-pile" scale={3} position={[11, 0, -6]} rotation={[0, 1, 0]} />
      <Model name="sled" scale={2.2} position={[18, 0, 14.5]} rotation={[0, 0.4, 0]} />
      <Model name="reindeer" scale={1.9} position={[18.6, 0, 11.6]} rotation={[0, Math.PI + 0.4, 0]} />
      <Model name="festivus-pole" scale={2} position={[-4.5, 0, -10]} />

      <Hall def={BUILDINGS[0]} near={nears.maison}>
        <MaisonInterior isAdmin={data.user.isAdmin} />
        <LiveScreen building="maison" url="/familles/nouvelle" w={1.9} h={1.15} frame position={[st("registre")[0], 2.05, -6 + 0.47]} />
        <LiveScreen building="maison" url="/familles" w={0.66} h={0.4} position={[st("ordinateur")[0], top + 0.37, st("ordinateur")[1] - 0.17]} />
        {data.user.isAdmin && <LiveScreen building="maison" url="/admin" w={0.42} h={0.33} position={[st("admin")[0] + 0.29, top + 0.27, st("admin")[1] + 0.08]} rotation={[0, Q, 0]} />}
      </Hall>
      <Hall def={BUILDINGS[1]} near={nears.famille}>
        <FamilleInterior members={f?.members ?? 1} />
        <LiveScreen building="famille" url={fu("")} w={0.44} h={0.27} position={[st("bureau")[0], 0.33 * F + 0.2, st("bureau")[1] - 0.12]} rotation={[-0.2, 0, 0]} />
        <LiveScreen building="famille" url={fu("/profil")} w={1.5} h={0.95} frame position={[-3 + 0.47, 1.75, st("profil")[1] + 1.6]} rotation={[0, Q, 0]} />
      </Hall>
      <Hall def={BUILDINGS[2]} near={nears.atelier}>
        <AtelierInterior />
        <LiveScreen building="atelier" url={fu("/enigme")} w={2.2} h={1.3} frame position={[0, 2.0, -4.5 + 0.47]} />
      </Hall>
      <Hall def={BUILDINGS[3]} near={nears.escape}>
        <EscapeInterior hot={f?.escape === "todo"} />
        <LiveScreen building="escape" url={fu("/resoudre")} w={0.42} h={0.33} position={[st("terminal")[0] - 0.08, top + 0.27, st("terminal")[1] - 0.1 + 0.29]} />
        <LiveScreen building="escape" url={fu("/resoudre")} w={2.2} h={1.3} frame position={[0, 2.0, -4.5 + 0.47]} />
      </Hall>
      <Hall def={BUILDINGS[4]} near={nears.poste}>
        <PosteInterior revealed={!!f?.revealed} />
        <LiveScreen building="poste" url={fu("/revelation")} w={2.2} h={1.3} frame position={[0, 2.0, -4.5 + 0.47]} />
      </Hall>

      <Snowfall count={Qs.snow} />
    </>
  );
}
