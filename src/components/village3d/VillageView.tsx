"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Box, Map as MapIcon } from "lucide-react";
import type { VillageSpots } from "./Village3D";

const Village3D = dynamic(() => import("./Village3D"), {
  ssr: false,
  loading: () => <p className="flex h-full items-center justify-center" style={{ color: "#C9D3E3" }}>Le village se construit…</p>,
});

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch { return false; }
}

/** Village 3D par défaut ; repli automatique sur le village 2D sans WebGL, bascule mémorisée. */
export default function VillageView({ spots, total, lit, children }: { spots: VillageSpots; total: number; lit: number; children: React.ReactNode }) {
  const [mode, setMode] = useState<"2d" | "3d" | null>(null);
  const [webgl, setWebgl] = useState(true);
  useEffect(() => {
    const ok = hasWebGL();
    const saved = localStorage.getItem("sss:village");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setWebgl(ok);
    setMode(!ok ? "2d" : saved === "2d" || saved === "3d" ? saved : reduce ? "2d" : "3d");
  }, []);
  const choose = (m: "2d" | "3d") => { setMode(m); localStorage.setItem("sss:village", m); };

  return (
    <div className="relative mt-8">
      {webgl && (
        <div role="group" aria-label="Vue du village" className="absolute right-0 top-0 z-30 flex gap-1 rounded-full p-1" style={{ background: "rgba(11,29,58,.7)", border: "1px solid rgba(255,248,231,.2)" }}>
          <button className={`tab ${mode === "3d" ? "on" : ""}`} style={{ color: mode === "3d" ? undefined : "#C9D3E3", padding: "0 14px" }} aria-pressed={mode === "3d"} onClick={() => choose("3d")}>
            <Box size={16} className="mr-1.5 inline" aria-hidden="true" />3D
          </button>
          <button className={`tab ${mode === "2d" ? "on" : ""}`} style={{ color: mode === "2d" ? undefined : "#C9D3E3", padding: "0 14px" }} aria-pressed={mode === "2d"} onClick={() => choose("2d")}>
            <MapIcon size={16} className="mr-1.5 inline" aria-hidden="true" />2D
          </button>
        </div>
      )}
      {mode === "3d" ? (
        <div className="w-full" style={{ height: "min(72vh, 720px)", minHeight: 420 }}>
          <Village3D spots={spots} total={total} lit={lit} />
          <p className="sr-only">Village 3D interactif : fais-le tourner à la souris, clique sur un bâtiment pour y entrer.</p>
        </div>
      ) : mode === "2d" ? children : <div style={{ height: 420 }} />}
      {mode === "3d" && <p className="mt-2 text-center" style={{ fontSize: 13, color: "#AFBBD0" }}>Fais glisser pour tourner autour du village · molette pour zoomer · clique sur un bâtiment</p>}
    </div>
  );
}
