"use client";
import dynamic from "next/dynamic";
import type { WorldData } from "./world/types";

// Le moteur 3D n'est chargé que côté navigateur, dans son propre bloc JS
const Game = dynamic(() => import("./Game"), {
  ssr: false,
  loading: () => <div className="fixed inset-0 flex items-center justify-center" style={{ background: "#0B1D3A", color: "#FFF8E7" }}>Ouverture du village…</div>,
});

export default function GameLoader({ data }: { data: WorldData }) {
  return <Game data={data} />;
}
