"use client";
import { useRef } from "react";
import { Html } from "@react-three/drei";
import { useGameState } from "../engine/GameState";
import type { BuildingId } from "./layout";

const PX = 1280; // largeur de la page affichée (pixels CSS)

/**
 * Écran 3D qui affiche EN DIRECT la vraie page Next.js (iframe placée en 3D par CSS, comme les bornes
 * du projet de référence). L'écran est un aperçu : on interagit en appuyant sur E, ce qui ouvre la même
 * page en grand. Pour les performances, il ne se charge que lorsque le joueur est dans le bâtiment.
 */
export function LiveScreen({ url, building, w, h, frame = false, ...props }: {
  url: string | null; building: BuildingId; w: number; h: number; frame?: boolean;
} & React.ComponentProps<"group">) {
  const inside = useGameState((s) => s.zone === building);
  const ref = useRef<HTMLIFrameElement>(null);
  const ph = Math.round((PX * h) / w);
  return (
    <group {...props}>
      {frame && (
        <mesh position={[0, 0, -0.04]} castShadow>
          <boxGeometry args={[w + 0.16, h + 0.16, 0.06]} />
          <meshStandardMaterial color="#5C3A22" />
        </mesh>
      )}
      {/* fond de l'écran (visible pendant le chargement ou hors du bâtiment) */}
      <mesh position={[0, 0, -0.004]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial color="#0B1D3A" emissive="#13294F" emissiveIntensity={0.6} />
      </mesh>
      {inside && url && (
        <Html transform occlude="blending" zIndexRange={[8, 0]} scale={(40 * w) / PX} style={{ pointerEvents: "none" }}>
          <iframe
            ref={ref}
            src={url}
            title="Écran"
            tabIndex={-1}
            aria-hidden="true"
            width={PX}
            height={ph}
            onLoad={() => { try { ref.current?.contentWindow?.document.documentElement.classList.add("embed", "screen"); } catch { /* autre origine */ } }}
            style={{ border: 0, width: PX, height: ph, background: "#FFF8E7", pointerEvents: "none", display: "block" }}
          />
        </Html>
      )}
    </group>
  );
}
