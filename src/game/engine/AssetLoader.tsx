"use client";
import { useMemo, useLayoutEffect, useRef } from "react";
import { useGLTF, Clone } from "@react-three/drei";
import * as THREE from "three";

/*
 * Chargement et mise en cache des modèles GLB (Kenney Holiday Kit + Furniture Kit, CC0).
 * useGLTF met chaque fichier en cache : un modèle utilisé 50 fois n'est téléchargé et décodé qu'une fois.
 * Tous les modèles Kenney partagent la même texture « colormap » : un seul matériau par kit sur le GPU.
 */

export const HOLIDAY = [
  "cabin-wall", "cabin-corner", "cabin-doorway", "cabin-window-a", "cabin-window-b", "cabin-window-large", "cabin-wall-wreath",
  "cabin-wall-roof", "cabin-roof-snow", "cabin-roof-snow-chimney", "floor-wood-snow",
  "tree-decorated-snow", "tree-snow-a", "tree-snow-b", "tree-snow-c", "snowman", "snowman-hat", "reindeer", "sled",
  "present-a-cube", "present-a-round", "present-a-rectangle", "present-b-cube", "present-b-round", "present-b-rectangle",
  "lantern", "lantern-hanging", "lights-colored", "lights-red", "lights-green", "rocks-medium", "rocks-large", "snow-pile", "bench",
  "gingerbread-man", "gingerbread-woman", "nutcracker", "wreath-decorated", "candy-cane-red", "candy-cane-green", "sock-red",
  "train-locomotive", "train-wagon", "trainset-rail-straight", "festivus-pole", "snowflake-a",
] as const;
export const FURNITURE = [
  "desk", "computerScreen", "computerKeyboard", "chairDesk", "bookcaseOpen", "bookcaseClosedWide", "rugRectangle", "rugRound",
  "lampSquareFloor", "tableCloth", "table", "cardboardBoxOpen", "cardboardBoxClosed", "televisionVintage", "loungeSofa", "loungeChair",
  "sideTable", "books", "radio", "pottedPlant", "coatRackStanding", "laptop",
] as const;
export type HolidayName = (typeof HOLIDAY)[number];
export type FurnitureName = (typeof FURNITURE)[number];
export type ModelName = HolidayName | FurnitureName;

const isFurniture = (n: string): n is FurnitureName => (FURNITURE as readonly string[]).includes(n);
export const modelUrl = (n: ModelName) => (isFurniture(n) ? `/models/furniture/${n}.glb` : `/models/holiday/${n}.glb`);

/** Modèles de l'extérieur : préchargés pendant l'écran de chargement */
export const EXTERIOR: ModelName[] = [...HOLIDAY];
/** Mobilier des intérieurs : chargé à l'approche d'un bâtiment (puis gardé en cache) */
export const INTERIOR: ModelName[] = [...FURNITURE];

export function preloadExterior() { EXTERIOR.forEach((n) => useGLTF.preload(modelUrl(n))); }

const prepared = new WeakSet<THREE.Object3D>();
function prepare(scene: THREE.Object3D, shadows: boolean) {
  if (prepared.has(scene)) return;
  prepared.add(scene);
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) { m.castShadow = shadows; m.receiveShadow = true; }
  });
}

type ModelProps = { name: ModelName; center?: boolean } & React.ComponentProps<"group">;

/** Instance d'un modèle (graphe partagé, Clone duplique sans recharger). `center` recentre sur l'origine en XZ. */
export function Model({ name, center = false, ...props }: ModelProps) {
  const { scene } = useGLTF(modelUrl(name));
  prepare(scene, true);
  const offset = useMemo(() => {
    if (!center) return [0, 0, 0] as const;
    const b = new THREE.Box3().setFromObject(scene);
    return [-(b.min.x + b.max.x) / 2, 0, -(b.min.z + b.max.z) / 2] as const;
  }, [scene, center]);
  return (
    <group {...props}>
      <Clone object={scene} position={offset as unknown as THREE.Vector3Tuple} />
    </group>
  );
}

/**
 * Le même modèle répété N fois en InstancedMesh : un seul appel de dessin par maillage,
 * quel que soit le nombre d'exemplaires (forêt, rails, flocons…).
 */
export function InstancedModel({ name, transforms, castShadow = true }: {
  name: ModelName; transforms: { p: [number, number, number]; r?: number; s?: number }[]; castShadow?: boolean;
}) {
  const { scene } = useGLTF(modelUrl(name));
  const parts = useMemo(() => {
    scene.updateMatrixWorld(true);
    const out: { geo: THREE.BufferGeometry; mat: THREE.Material | THREE.Material[]; local: THREE.Matrix4 }[] = [];
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) out.push({ geo: m.geometry, mat: m.material, local: m.matrixWorld.clone() });
    });
    return out;
  }, [scene]);
  return (
    <>
      {parts.map((part, k) => (
        <InstancedPart key={k} part={part} transforms={transforms} castShadow={castShadow} />
      ))}
    </>
  );
}

function InstancedPart({ part, transforms, castShadow }: {
  part: { geo: THREE.BufferGeometry; mat: THREE.Material | THREE.Material[]; local: THREE.Matrix4 };
  transforms: { p: [number, number, number]; r?: number; s?: number }[]; castShadow: boolean;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current; if (!mesh) return;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3();
    transforms.forEach((t, i) => {
      q.setFromAxisAngle(up, t.r ?? 0); v.set(...t.p); s.setScalar(t.s ?? 1);
      m.compose(v, q, s).multiply(part.local);
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [transforms, part]);
  return <instancedMesh ref={ref} args={[part.geo, part.mat, transforms.length]} castShadow={castShadow} receiveShadow />;
}
